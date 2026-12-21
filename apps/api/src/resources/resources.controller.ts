import { Body, Controller, Delete, Get, Injectable, InternalServerErrorException, NotFoundException, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { Resource } from './resource.entity';
import { ResourceDisposal } from './resource-disposal.entity';
import { ResourceLocationsService } from './resource-locations.controller';
import { CreateResourceDto, SetResourceDisposalDto, UpdateResourceDto } from './resources.dto';
import { RESOURCE_TABLES, ResourceTableName, ResourceTablesService } from './resource-tables.service';

@Injectable()
export class ResourcesService {
  constructor(
    private readonly locations: ResourceLocationsService,
    private readonly tables: ResourceTablesService,
    @InjectRepository(ResourceDisposal)
    private readonly disposals: Repository<ResourceDisposal>,
  ) {}

  async listForUser(userId: number, role: string): Promise<Resource[]> {
    if (role === Role.Admin) return this.withoutDisposal(await this.tables.listBusinessTables());
    const table = await this.tables.tableForUser(userId);
    const ownedNames = new Set(
      (await this.locations.ownedNames(userId)).map((name) => name.trim().toLowerCase()),
    );
    const tables = new Set<ResourceTableName>([RESOURCE_TABLES.shared]);
    if (table && table !== RESOURCE_TABLES.home) tables.add(table);
    const resources = (await Promise.all([...tables].map((resourceTable) => this.tables.list(resourceTable)))).flat();
    return this.withoutDisposal(resources.filter((resource) =>
      ownedNames.has(resource.location?.trim().toLowerCase() ?? ''),
    ));
  }

  async listHome() {
    return this.withoutDisposal(await this.tables.list(RESOURCE_TABLES.home));
  }

  async listDisposal(): Promise<Resource[]> {
    const markers = await this.disposals.find({ order: { createdAt: 'DESC' } });
    const markersWithTables = markers.map((marker) => {
      const table = Object.values(RESOURCE_TABLES).find((candidate) => candidate === marker.resourceTable);
      if (!table) {
        throw new InternalServerErrorException('A disposal record references an unknown resource table.');
      }
      return { marker, table };
    });
    const idsByTable = new Map<ResourceTableName, Set<number>>();
    for (const { marker, table } of markersWithTables) {
      const ids = idsByTable.get(table) ?? new Set<number>();
      ids.add(marker.resourceId);
      idsByTable.set(table, ids);
    }

    const resourcesByKey = new Map<string, Resource>();
    await Promise.all(
      [...idsByTable].map(async ([table, ids]) => {
        const resources = await this.tables.findByIds(table, [...ids]);
        for (const resource of resources) {
          resourcesByKey.set(`${table}:${resource.id}`, resource);
        }
      }),
    );

    return markersWithTables.flatMap(({ marker, table }) => {
      const resource = resourcesByKey.get(`${table}:${marker.resourceId}`);
      return resource ? [resource] : [];
    });
  }

  async setDisposal(id: number, userId: number, dispose: boolean) {
    const found = await this.tables.findById(id, Object.values(RESOURCE_TABLES));
    if (!found) throw new NotFoundException('Resource not found.');

    if (dispose) {
      await this.disposals.upsert({
        resourceTable: found.table,
        resourceId: id,
        markedById: userId,
      }, ['resourceTable', 'resourceId']);
    } else {
      await this.disposals.delete({ resourceId: id });
    }
    return { ok: true };
  }

  async listTourOptions(userId: number) {
    return this.withoutDisposal(
      await this.tables.listTourResources(userId, await this.locations.ownedNames(userId)),
    );
  }

  async oneForUser(id: number, userId: number, role: string) {
    const allowedTables: ResourceTableName[] = role === Role.Admin
      ? Object.values(RESOURCE_TABLES)
      : [RESOURCE_TABLES.shared, await this.tables.tableForUser(userId)].filter(
        (table): table is ResourceTableName => table !== null,
      );
    const found = await this.tables.findById(id, allowedTables);
    if (!found) throw new NotFoundException('Resource not found.');
    await this.locations.assertCanUseLocation(found.resource.location, userId, role);
    return found.resource;
  }

  async createForUser(dto: CreateResourceDto, userId: number, role: string) {
    await this.locations.assertCanUseLocation(dto.location, userId, role);
    const table = await this.tables.tableForLocation(dto.location);
    return this.tables.create(table, dto, userId);
  }

  async updateForUser(id: number, dto: UpdateResourceDto, userId: number, role: string) {
    const found = await this.findAccessible(id, userId, role);
    const statusOnlyUpdate = dto.status !== undefined
      && dto.location === undefined
      && dto.name === undefined
      && dto.type === undefined
      && dto.quantity === undefined
      && dto.unit === undefined
      && dto.color === undefined
      && dto.date === undefined
      && dto.costPerDay === undefined
      && dto.purchaseAmount === undefined
      && dto.notes === undefined;
    if (!statusOnlyUpdate || found.table === RESOURCE_TABLES.shared) {
      await this.locations.assertCanUseLocation(found.resource.location, userId, role);
    }
    const nextLocation = dto.location === undefined ? found.resource.location : dto.location;
    if (dto.location !== undefined) {
      await this.locations.assertCanMoveToLocation(nextLocation, role);
    }
    const targetTable = dto.location === undefined
      ? found.table
      : await this.tables.tableForLocation(nextLocation);
    const updated = await this.tables.update(found.table, id, found.resource, dto, targetTable);
    if (found.table !== targetTable) {
      await this.disposals.update(
        { resourceTable: found.table, resourceId: id },
        { resourceTable: targetTable },
      );
    }
    return updated;
  }

  async remove(id: number) {
    const found = await this.tables.findById(id, Object.values(RESOURCE_TABLES));
    if (!found) throw new NotFoundException('Resource not found.');
    await this.tables.remove(found.table, id);
    await this.disposals.delete({ resourceId: id });
    return { ok: true };
  }

  private async withoutDisposal(resources: Resource[]): Promise<Resource[]> {
    const markers = await this.disposals.find({ select: ['resourceId'] });
    const disposedIds = new Set(markers.map((marker) => marker.resourceId));
    return resources.filter((resource) => !disposedIds.has(resource.id));
  }

  private async findAccessible(id: number, userId: number, role: string) {
    const allowedTables: ResourceTableName[] = role === Role.Admin
      ? Object.values(RESOURCE_TABLES)
      : [RESOURCE_TABLES.shared, await this.tables.tableForUser(userId)].filter(
        (table): table is ResourceTableName => table !== null,
      );
    const found = await this.tables.findById(id, allowedTables);
    if (!found) throw new NotFoundException('Resource not found.');
    return found;
  }
}

@Controller('resources')
export class ResourcesController {
  constructor(private svc: ResourcesService) {}

  @Get('home')
  @Roles(Role.Admin, Role.Operator)
  home() { return this.svc.listHome(); }

  @Get('disposal')
  @Roles(Role.Admin)
  disposal() { return this.svc.listDisposal(); }

  @Get('tour-options')
  tourOptions(@Req() req: any) {
    return this.svc.listTourOptions(req.user.id);
  }

  @Get()
  list(@Req() req: any) { return this.svc.listForUser(req.user.id, req.user.role); }

  @Get(':id')
  one(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.svc.oneForUser(id, req.user.id, req.user.role);
  }

  @Post()
  @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreateResourceDto, @Req() req: any) {
    return this.svc.createForUser(dto, req.user.id, req.user.role);
  }

  @Patch(':id')
  @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateResourceDto, @Req() req: any) {
    return this.svc.updateForUser(id, dto, req.user.id, req.user.role);
  }

  @Patch(':id/disposal')
  @Roles(Role.Admin)
  setDisposal(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetResourceDisposalDto,
    @Req() req: any,
  ) {
    return this.svc.setDisposal(id, req.user.id, dto.dispose);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  remove(@Param('id', ParseIntPipe) id: number) { return this.svc.remove(id); }
}
