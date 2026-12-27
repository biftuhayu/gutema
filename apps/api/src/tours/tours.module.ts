import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { Transaction } from '../finance/transaction.entity';
import { Resource } from '../resources/resource.entity';
import { ResourceLocationsService } from '../resources/resource-locations.controller';
import { ResourceTablesService, RESOURCE_TABLES, ResourceTableName } from '../resources/resource-tables.service';
import { ResourcesModule } from '../resources/resources.module';
import { User } from '../users/user.entity';
import { Tour } from './tour.entity';
import { TourResource } from './tour-resource.entity';
import { CreateTourDto, UpdateTourDto } from './tours.dto';
import { ResidenceCoordinates } from './residence-coordinates.entity';
import { ResidenceCoordinatesController, ResidenceCoordinatesService } from './residence-coordinates.controller';
import { VisitedPlace } from './visited-place.entity';
import { VisitedPlacesController, VisitedPlacesService } from './visited-places.controller';

type TourWithResources = Tour & { resources: Resource[] };
type TourResourceLink = { resourceTable: ResourceTableName; resourcesId: number };

const TOUR_RESOURCE_TABLES = Object.values(RESOURCE_TABLES).filter(
  (table) => table !== RESOURCE_TABLES.home,
) as ResourceTableName[];

@Injectable()
export class ToursService extends CrudService<Tour> {
  constructor(
    @InjectRepository(Tour) repo: Repository<Tour>,
    @InjectRepository(Transaction) private tx: Repository<Transaction>,
    @InjectRepository(TourResource) private resourceLinks: Repository<TourResource>,
    @InjectRepository(User) private users: Repository<User>,
    private readonly resources: ResourceTablesService,
    private readonly resourceLocations: ResourceLocationsService,
  ) {
    super(repo);
  }

  async list(userId: number, role: string) {
    const tours = role === Role.Admin
      ? await this.repo.find({ order: { startDate: 'DESC' } })
      : await this.repo.find({ where: { createdById: userId }, order: { startDate: 'DESC' } });
    if (tours.length === 0) return [];
    const hydrated = await this.attachResources(tours);
    const creatorIds = [...new Set(tours
      .map((tour) => tour.createdById)
      .filter((id): id is number => id != null))];
    const creators = creatorIds.length > 0
      ? await this.users.find({ where: { id: In(creatorIds) }, select: { id: true, name: true } })
      : [];
    const creatorNames = new Map(creators.map((creator) => [creator.id, creator.name]));
    const withCreatorNames = hydrated.map((tour) => ({
      ...tour,
      createdByName: tour.createdById == null ? null : creatorNames.get(tour.createdById) ?? null,
    }));
    if (role === Role.Admin) return withCreatorNames;
    const owned = new Set((await this.resourceLocations.ownedNames(userId)).map((name) => name.toLowerCase()));
    return withCreatorNames.map((tour) => ({
      ...tour,
      resources: tour.resources.filter((resource) => owned.has(resource.location?.trim().toLowerCase() ?? '')),
    }));
  }

  private async resolveResources(resourceIds: number[] | undefined, userId: number, role: string): Promise<TourResourceLink[] | undefined> {
    if (resourceIds === undefined) return undefined;
    const links: TourResourceLink[] = [];
    for (const id of [...new Set(resourceIds)]) {
      const found = await this.resources.findById(id, TOUR_RESOURCE_TABLES);
      if (!found) throw new NotFoundException('One or more resources were not found.');
      if (role !== Role.Admin) {
        await this.resourceLocations.assertCanUseLocation(found.resource.location, userId, role);
      }
      links.push({ resourceTable: found.table, resourcesId: id });
    }
    return links;
  }

  private async attachResources(tours: Tour[]): Promise<TourWithResources[]> {
    if (tours.length === 0) return [];
    const links = await this.resourceLinks.findBy({ toursId: In(tours.map((tour) => tour.id)) });
    const tables = [...new Set(links.map((link) => link.resourceTable))];
    const resourcesByKey = new Map<string, Resource>();
    for (const table of tables) {
      for (const resource of await this.resources.list(table)) {
        resourcesByKey.set(`${table}:${resource.id}`, resource);
      }
    }
    const linksByTour = new Map<number, TourResource[]>();
    for (const link of links) {
      const items = linksByTour.get(link.toursId) ?? [];
      items.push(link);
      linksByTour.set(link.toursId, items);
    }
    return tours.map((tour) => ({
      ...tour,
      resources: (linksByTour.get(tour.id) ?? []).map((link) => {
        const resource = resourcesByKey.get(`${link.resourceTable}:${link.resourcesId}`);
        if (!resource) throw new NotFoundException('A linked resource could not be found.');
        return resource;
      }),
    }));
  }

  async createTour(dto: CreateTourDto, createdById: number, role: string) {
    const { resourceIds, ...rest } = dto;
    const links = await this.resolveResources(resourceIds, createdById, role);
    const tour = await this.repo.manager.transaction(async (manager) => {
      const created = await manager.getRepository(Tour).save({ ...rest, createdById });
      if (links?.length) {
        await manager.getRepository(TourResource).save(
          links.map((link) => ({ ...link, toursId: created.id })),
        );
      }
      return created;
    });
    return this.oneForUser(tour.id, createdById, role);
  }

  async oneForUser(id: number, userId: number, role: string) {
    const tour = await this.repo.findOneBy({ id });
    if (!tour) throw new NotFoundException();
    if (role !== Role.Admin && tour.createdById !== userId) throw new NotFoundException();
    const [hydrated] = await this.attachResources([tour]);
    if (role === Role.Admin) return hydrated;
    const owned = new Set((await this.resourceLocations.ownedNames(userId)).map((name) => name.toLowerCase()));
    return {
      ...hydrated,
      resources: hydrated.resources.filter((resource) => owned.has(resource.location?.trim().toLowerCase() ?? '')),
    };
  }

  async updateTour(id: number, dto: UpdateTourDto, userId: number, role: string) {
    const { resourceIds, ...rest } = dto;
    const links = await this.resolveResources(resourceIds, userId, role);
    await this.repo.manager.transaction(async (manager) => {
      const repository = manager.getRepository(Tour);
      const tour = await repository.findOneBy({ id });
      if (!tour) throw new NotFoundException();
      await repository.save({ ...tour, ...rest });
      if (links !== undefined) {
        const linkRepository = manager.getRepository(TourResource);
        await linkRepository.delete({ toursId: id });
        if (links.length) {
          await linkRepository.save(links.map((link) => ({ ...link, toursId: id })));
        }
      }
    });
    return this.oneForUser(id, userId, role);
  }

  /** Money in, money out and profit for one tour. */
  async money(id: number, userId: number, role: string) {
    await this.oneForUser(id, userId, role);
    const rows = await this.tx
      .createQueryBuilder('t')
      .select('t.type', 'type')
      .addSelect('SUM(t.amount)', 'total')
      .where('t.tourId = :id', { id })
      .groupBy('t.type')
      .getRawMany();
    const sum = (type: string) => Number(rows.find((r) => r.type === type)?.total ?? 0);
    return { income: sum('income'), expense: sum('expense'), profit: sum('income') - sum('expense') };
  }

  async moneySummary(userId: number, role: string) {
    const query = this.tx
      .createQueryBuilder('t')
      .select('t.tourId', 'tourId')
      .addSelect('t.type', 'type')
      .addSelect('SUM(t.amount)', 'total')
      .where('t.tourId IS NOT NULL')
      .groupBy('t.tourId')
      .addGroupBy('t.type');
    if (role !== Role.Admin) {
      query.innerJoin(Tour, 'tour', 'tour.id = t.tourId')
        .andWhere('tour.createdById = :userId', { userId });
    }
    const rows = await query.getRawMany<{ tourId: number | string; type: string; total: string | null }>();
    const totals = new Map<number, { income: number; expense: number }>();
    for (const row of rows) {
      const tourId = Number(row.tourId);
      const total = totals.get(tourId) ?? { income: 0, expense: 0 };
      if (row.type === 'income') total.income = Number(row.total);
      if (row.type === 'expense') total.expense = Number(row.total);
      totals.set(tourId, total);
    }
    return [...totals].map(([tourId, total]) => ({
      tourId,
      ...total,
      profit: total.income - total.expense,
    }));
  }
}

@Controller('tours')
export class ToursController {
  constructor(private svc: ToursService) {}
  @Get() list(@Req() req: any) { return this.svc.list(req.user.id, req.user.role); }
  @Get('money-summary') moneySummary(@Req() req: any) { return this.svc.moneySummary(req.user.id, req.user.role); }
  @Get(':id') one(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.svc.oneForUser(id, req.user.id, req.user.role);
  }
  @Get(':id/money') money(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.svc.money(id, req.user.id, req.user.role);
  }
  @Post() @Roles(Role.Admin)
  create(@Body() dto: CreateTourDto, @Req() req: any) {
    return this.svc.createTour(dto, req.user.id, req.user.role);
  }
  @Patch(':id') @Roles(Role.Admin)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTourDto, @Req() req: any) {
    return this.svc.updateTour(id, dto, req.user.id, req.user.role);
  }
  @Delete(':id') @Roles(Role.Admin) remove(@Param('id', ParseIntPipe) id: number) { return this.svc.remove(id); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Tour, Transaction, TourResource, VisitedPlace, ResidenceCoordinates, User]), ResourcesModule],
  controllers: [ToursController, VisitedPlacesController, ResidenceCoordinatesController],
  providers: [ToursService, VisitedPlacesService, ResidenceCoordinatesService],
})
export class ToursModule {}
