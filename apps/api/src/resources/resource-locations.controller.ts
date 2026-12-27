import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Injectable,
  NotFoundException,
  OnModuleInit,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import {
  CreateResourceLocationDto,
  DeleteResourceLocationDto,
  MoveResourceLocationDto,
  RenameResourceLocationDto,
} from './resource-locations.dto';
import { ResourceLocationEntry, ResourceLocationSettings } from './resource-location-settings.entity';
import { User } from '../users/user.entity';
import { ResourceTablesService } from './resource-tables.service';

@Injectable()
export class ResourceLocationsService implements OnModuleInit {
  constructor(
    @InjectRepository(ResourceLocationSettings)
    private readonly settings: Repository<ResourceLocationSettings>,
    private readonly resources: ResourceTablesService,
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async onModuleInit() {
    const users = await this.users.find();
    const settings = await this.settings.findOneBy({ id: 1 });
    if (!settings) {
      const names = ['Asanti'];
      for (const location of await this.resources.distinctLocations()) {
        const name = location?.trim();
        if (name && !names.some((item) => item.toLowerCase() === name.toLowerCase())) {
          names.push(name);
        }
      }
      await this.settings.save(this.settings.create({
        id: 1,
        locations: names.map((name) => ({ name, ownerId: this.findOwner(name, users) })),
      }));
      return;
    }

    const normalized = this.normalizeLocations(settings.locations, users);
    if (JSON.stringify(normalized) !== JSON.stringify(settings.locations)) {
      settings.locations = normalized;
      await this.settings.save(settings);
    }
  }

  async list(userId: number, role: string) {
    const settings = await this.getSettings();
    const users = await this.users.find();
    const owners = new Map(users.map((user) => [user.id, user.name]));
    return settings.locations
      .filter((location) => role === Role.Admin || location.ownerId === userId)
      .map((location) => ({
        ...location,
        ownerName: location.ownerId ? owners.get(location.ownerId) ?? null : null,
      }));
  }

  async listAll() {
    const settings = await this.getSettings();
    const users = await this.users.find();
    const owners = new Map(users.map((user) => [user.id, user.name]));
    return settings.locations.map((location) => ({
      ...location,
      ownerName: location.ownerId ? owners.get(location.ownerId) ?? null : null,
    }));
  }

  async transferOptions() {
    const activeUserIds = new Set(
      (await this.users.find({ where: { active: true } })).map((user) => user.id),
    );
    const destinations = (await this.listAll()).filter(
      (location) => location.ownerId !== null && activeUserIds.has(location.ownerId),
    );
    if (!destinations.some((location) => location.name.trim().toLowerCase() === 'home')) {
      destinations.push({ name: 'Home', ownerId: null, ownerName: null });
    }
    return destinations;
  }

  async add(dto: CreateResourceLocationDto) {
    const name = this.cleanName(dto.name);
    const settings = await this.getSettings();
    this.assertUnique(settings.locations, name);
    settings.locations.push({ name, ownerId: await this.resolveOwner(dto.ownerId) });
    await this.settings.save(settings);
    return settings.locations;
  }

  async rename(dto: RenameResourceLocationDto) {
    const currentName = this.cleanName(dto.currentName);
    const name = this.cleanName(dto.name);
    const settings = await this.getSettings();
    const index = settings.locations.findIndex(
      (location) => location.name.toLowerCase() === currentName.toLowerCase(),
    );
    if (index < 0) throw new NotFoundException('Resource location not found.');
    this.assertUnique(settings.locations, name, index);
    const current = settings.locations[index];
    const updated: ResourceLocationEntry = {
      name,
      ownerId: dto.ownerId === undefined ? current.ownerId : await this.resolveOwner(dto.ownerId),
    };

    await this.settings.manager.transaction(async (manager) => {
      await this.resources.renameLocation(manager, current.name, name);
      settings.locations[index] = updated;
      await manager.getRepository(ResourceLocationSettings).save(settings);
    });
    return settings.locations;
  }

  async remove(dto: DeleteResourceLocationDto) {
    const name = this.cleanName(dto.name);
    const settings = await this.getSettings();
    const index = settings.locations.findIndex(
      (location) => location.name.toLowerCase() === name.toLowerCase(),
    );
    if (index < 0) throw new NotFoundException('Resource location not found.');

    const storedName = settings.locations[index].name;
    const assignedGoods = await this.resources.countAtLocation(storedName);
    if (assignedGoods > 0) {
      throw new BadRequestException(
        'This location still has goods. Move or delete those goods before removing the location.',
      );
    }

    settings.locations.splice(index, 1);
    await this.settings.save(settings);
    return settings.locations;
  }

  async move(dto: MoveResourceLocationDto) {
    const name = this.cleanName(dto.name);
    const settings = await this.getSettings();
    const index = settings.locations.findIndex(
      (location) => location.name.toLowerCase() === name.toLowerCase(),
    );
    if (index < 0) throw new NotFoundException('Resource location not found.');

    const targetIndex = dto.direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= settings.locations.length) {
      return settings.locations;
    }

    [settings.locations[index], settings.locations[targetIndex]] =
      [settings.locations[targetIndex], settings.locations[index]];
    await this.settings.save(settings);
    return settings.locations;
  }

  async ownedNames(userId: number) {
    const settings = await this.getSettings();
    return settings.locations
      .filter((location) => location.ownerId === userId)
      .map((location) => location.name);
  }

  async assertCanUseLocation(location: string | null | undefined, userId: number, role: string) {
    if (role === Role.Admin) return;
    if (!location) throw new ForbiddenException('Assign this resource to a location you own.');
    const owned = await this.ownedNames(userId);
    if (!owned.some((name) => name.toLowerCase() === location.trim().toLowerCase())) {
      throw new ForbiddenException('You can only access resources in locations assigned to your account.');
    }
  }

  async assertCanMoveToLocation(location: string | null | undefined, role: string) {
    if (role === Role.Admin) return;
    if (!location) throw new BadRequestException('Choose a destination location.');
    if (location.trim().toLowerCase() === 'home') return;
    const settings = await this.getSettings();
    const destination = settings.locations.find(
      (item) => item.name.toLowerCase() === location.trim().toLowerCase(),
    );
    if (!destination?.ownerId) {
      throw new BadRequestException('Choose a location assigned to an active user.');
    }
    const owner = await this.users.findOneBy({ id: destination.ownerId });
    if (!owner?.active) {
      throw new BadRequestException('Choose a location assigned to an active user.');
    }
  }

  private async getSettings() {
    const settings = await this.settings.findOneBy({ id: 1 });
    if (!settings) throw new NotFoundException('Resource location settings are not initialized.');
    return settings;
  }

  private normalizeLocations(value: unknown, users: User[]): ResourceLocationEntry[] {
    if (!Array.isArray(value)) throw new Error('Stored resource locations must be a list.');
    const normalized: ResourceLocationEntry[] = [];
    const names = new Set<string>();
    for (const entry of value) {
      let name: string;
      let ownerId: number | null;
      if (typeof entry === 'string') {
        name = this.cleanName(entry);
        ownerId = this.findOwner(name, users);
      } else if (entry && typeof entry === 'object' && 'name' in entry && typeof entry.name === 'string') {
        name = this.cleanName(entry.name);
        const candidate = 'ownerId' in entry ? entry.ownerId : undefined;
        if (candidate === undefined) ownerId = this.findOwner(name, users);
        else if (candidate === null) ownerId = null;
        else if (typeof candidate === 'number' && users.some((user) => user.id === candidate)) ownerId = candidate;
        else ownerId = null;
      } else {
        throw new Error('Stored resource location entries are invalid.');
      }

      const key = name.toLowerCase();
      if (!names.has(key)) {
        names.add(key);
        normalized.push({ name, ownerId });
      }
    }
    return normalized;
  }

  private findOwner(name: string, users: User[]) {
    const normalizedName = name.trim().toLowerCase();
    const matches = users.filter((user) =>
      user.name.trim().toLowerCase() === normalizedName
      || user.name.trim().toLowerCase().startsWith(`${normalizedName} `)
      || user.email.trim().toLowerCase() === normalizedName
      || user.email.trim().toLowerCase().split('@')[0] === normalizedName,
    );
    return matches.length === 1 ? matches[0].id : null;
  }

  private async resolveOwner(ownerId?: number | null) {
    if (ownerId == null) return null;
    const owner = await this.users.findOneBy({ id: ownerId });
    if (!owner || !owner.active) {
      throw new BadRequestException('Choose an active user as the location owner.');
    }
    return owner.id;
  }

  private cleanName(value: string) {
    const name = value.trim().replace(/\s+/g, ' ');
    if (!name) throw new BadRequestException('Location name is required.');
    return name;
  }

  private assertUnique(locations: ResourceLocationEntry[], name: string, ignoreIndex = -1) {
    if (locations.some((item, index) => index !== ignoreIndex && item.name.toLowerCase() === name.toLowerCase())) {
      throw new BadRequestException('A location with this name already exists.');
    }
  }
}

@Controller('resource-locations')
export class ResourceLocationsController {
  constructor(private readonly service: ResourceLocationsService) {}

  @Get()
  list(@Req() req: any) {
    return this.service.list(req.user.id, req.user.role);
  }

  @Get('manage')
  @Roles(Role.Admin)
  listAll() {
    return this.service.listAll();
  }

  @Get('transfer-options')
  @Roles(Role.Admin, Role.Operator)
  transferOptions() {
    return this.service.transferOptions();
  }

  @Post()
  @Roles(Role.Admin)
  add(@Body() dto: CreateResourceLocationDto) {
    return this.service.add(dto);
  }

  @Patch()
  @Roles(Role.Admin)
  rename(@Body() dto: RenameResourceLocationDto) {
    return this.service.rename(dto);
  }

  @Patch('move')
  @Roles(Role.Admin)
  move(@Body() dto: MoveResourceLocationDto) {
    return this.service.move(dto);
  }

  @Delete()
  @Roles(Role.Admin)
  remove(@Body() dto: DeleteResourceLocationDto) {
    return this.service.remove(dto);
  }
}
