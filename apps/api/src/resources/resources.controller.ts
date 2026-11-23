import { Body, Controller, Delete, Get, Injectable, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { Resource } from './resource.entity';
import { ResourceLocationsService } from './resource-locations.controller';
import { CreateResourceDto, UpdateResourceDto } from './resources.dto';

@Injectable()
export class ResourcesService extends CrudService<Resource> {
  constructor(
    @InjectRepository(Resource) repo: Repository<Resource>,
    private readonly locations: ResourceLocationsService,
  ) {
    super(repo);
  }

  listForUser(userId: number, role: string) {
    if (role === Role.Admin) return this.findAll({ order: { createdAt: 'DESC' } });
    return this.locations.ownedNames(userId).then(async (names) => {
      const ownedNames = names.map((name) => name.trim().toLowerCase());
      const query = this.repo
        .createQueryBuilder('resource')
        .where(
          '(resource.location IS NULL OR TRIM(resource.location) = \'\') AND resource.createdById = :userId',
          { userId },
        )
        .orderBy('resource.createdAt', 'DESC');
      if (ownedNames.length) {
        query.orWhere('LOWER(TRIM(resource.location)) IN (:...ownedNames)', {
          ownedNames,
        });
      }
      return query.getMany();
    });
  }

  async oneForUser(id: number, userId: number, role: string) {
    const resource = await this.findOne(id);
    await this.locations.assertCanUseLocation(resource.location, userId, role);
    return resource;
  }

  async createForUser(dto: CreateResourceDto, userId: number, role: string) {
    await this.locations.assertCanUseLocation(dto.location, userId, role);
    return this.create({ ...dto, createdById: userId });
  }

  async updateForUser(id: number, dto: UpdateResourceDto, userId: number, role: string) {
    const resource = await this.findOne(id);
    await this.locations.assertCanUseLocation(resource.location, userId, role);
    const nextLocation = dto.location === undefined ? resource.location : dto.location;
    await this.locations.assertCanUseLocation(nextLocation, userId, role);
    return this.update(id, dto);
  }
}

@Controller('resources')
export class ResourcesController {
  constructor(private svc: ResourcesService) {}
  @Get() list(@Req() req: any) { return this.svc.listForUser(req.user.id, req.user.role); }
  @Get(':id') one(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.svc.oneForUser(id, req.user.id, req.user.role);
  }
  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreateResourceDto, @Req() req: any) {
    return this.svc.createForUser(dto, req.user.id, req.user.role);
  }
  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateResourceDto, @Req() req: any) {
    return this.svc.updateForUser(id, dto, req.user.id, req.user.role);
  }
  @Delete(':id') @Roles(Role.Admin) remove(@Param('id', ParseIntPipe) id: number) { return this.svc.remove(id); }
}
