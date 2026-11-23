import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { Transaction } from '../finance/transaction.entity';
import { Resource } from '../resources/resource.entity';
import { ResourceLocationsService } from '../resources/resource-locations.controller';
import { ResourcesModule } from '../resources/resources.module';
import { Tour } from './tour.entity';
import { CreateTourDto, UpdateTourDto } from './tours.dto';
import { VisitedPlace } from './visited-place.entity';
import { VisitedPlacesController, VisitedPlacesService } from './visited-places.controller';

@Injectable()
export class ToursService extends CrudService<Tour> {
  constructor(
    @InjectRepository(Tour) repo: Repository<Tour>,
    @InjectRepository(Transaction) private tx: Repository<Transaction>,
    @InjectRepository(Resource) private resources: Repository<Resource>,
    private readonly resourceLocations: ResourceLocationsService,
  ) {
    super(repo);
  }

  async list(userId: number, role: string) {
    const tours = await this.repo.find({ relations: ['resources'], order: { startDate: 'DESC' } });
    if (role === Role.Admin) return tours;
    const owned = new Set((await this.resourceLocations.ownedNames(userId)).map((name) => name.toLowerCase()));
    return tours.map((tour) => ({
      ...tour,
      resources: tour.resources.filter((resource) => owned.has(resource.location?.trim().toLowerCase() ?? '')),
    }));
  }

  private async assertResourcesOwned(resourceIds: number[] | undefined, userId: number, role: string) {
    if (role === Role.Admin || resourceIds === undefined) return;
    const ids = [...new Set(resourceIds)];
    if (ids.length === 0) return;
    const resources = await this.resources.findBy({ id: In(ids) });
    if (resources.length !== ids.length) throw new NotFoundException('One or more resources were not found.');
    for (const resource of resources) {
      await this.resourceLocations.assertCanUseLocation(resource.location, userId, role);
    }
  }

  private split(dto: CreateTourDto | UpdateTourDto) {
    const { resourceIds, ...rest } = dto;
    const resources = resourceIds ? resourceIds.map((id) => ({ id }) as Resource) : undefined;
    return { ...rest, ...(resources ? { resources } : {}) };
  }

  async createTour(dto: CreateTourDto, createdById: number, role: string) {
    await this.assertResourcesOwned(dto.resourceIds, createdById, role);
    return this.create({ ...this.split(dto), createdById });
  }

  async oneForUser(id: number, userId: number, role: string) {
    const tour = await this.findOne(id, ['resources']);
    if (role === Role.Admin) return tour;
    const owned = new Set((await this.resourceLocations.ownedNames(userId)).map((name) => name.toLowerCase()));
    return {
      ...tour,
      resources: tour.resources.filter((resource) => owned.has(resource.location?.trim().toLowerCase() ?? '')),
    };
  }

  async updateTour(id: number, dto: UpdateTourDto, userId: number, role: string) {
    await this.assertResourcesOwned(dto.resourceIds, userId, role);
    const tour = await this.findOne(id, ['resources']);
    await this.repo.save(this.repo.merge(tour, this.split(dto)));
    return this.oneForUser(id, userId, role);
  }

  /** Money in, money out and profit for one tour. */
  async money(id: number) {
    await this.findOne(id);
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

  async moneySummary() {
    const rows = await this.tx
      .createQueryBuilder('t')
      .select('t.tourId', 'tourId')
      .addSelect('t.type', 'type')
      .addSelect('SUM(t.amount)', 'total')
      .where('t.tourId IS NOT NULL')
      .groupBy('t.tourId')
      .addGroupBy('t.type')
      .getRawMany<{ tourId: number | string; type: string; total: string | null }>();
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
  @Get('money-summary') moneySummary() { return this.svc.moneySummary(); }
  @Get(':id') one(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.svc.oneForUser(id, req.user.id, req.user.role);
  }
  @Get(':id/money') money(@Param('id', ParseIntPipe) id: number) { return this.svc.money(id); }
  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreateTourDto, @Req() req: any) {
    return this.svc.createTour(dto, req.user.id, req.user.role);
  }
  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTourDto, @Req() req: any) {
    return this.svc.updateTour(id, dto, req.user.id, req.user.role);
  }
  @Delete(':id') @Roles(Role.Admin) remove(@Param('id', ParseIntPipe) id: number) { return this.svc.remove(id); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Tour, Transaction, Resource, VisitedPlace]), ResourcesModule],
  controllers: [ToursController, VisitedPlacesController],
  providers: [ToursService, VisitedPlacesService],
})
export class ToursModule {}
