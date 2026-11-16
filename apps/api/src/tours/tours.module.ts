import { Body, Controller, Delete, Get, Injectable, Module, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrudService } from '../common/crud.service';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { Transaction } from '../finance/transaction.entity';
import { Resource } from '../resources/resource.entity';
import { Tour } from './tour.entity';
import { CreateTourDto, UpdateTourDto } from './tours.dto';
import { VisitedPlace } from './visited-place.entity';
import { VisitedPlacesController, VisitedPlacesService } from './visited-places.controller';

@Injectable()
export class ToursService extends CrudService<Tour> {
  constructor(
    @InjectRepository(Tour) repo: Repository<Tour>,
    @InjectRepository(Transaction) private tx: Repository<Transaction>,
  ) {
    super(repo);
  }

  list() {
    return this.repo.find({ relations: ['resources'], order: { startDate: 'DESC' } });
  }

  private split(dto: CreateTourDto | UpdateTourDto) {
    const { resourceIds, ...rest } = dto;
    const resources = resourceIds ? resourceIds.map((id) => ({ id }) as Resource) : undefined;
    return { ...rest, ...(resources ? { resources } : {}) };
  }

  createTour(dto: CreateTourDto, createdById: number) {
    return this.create({ ...this.split(dto), createdById });
  }

  async updateTour(id: number, dto: UpdateTourDto) {
    const tour = await this.findOne(id, ['resources']);
    await this.repo.save(this.repo.merge(tour, this.split(dto)));
    return this.findOne(id, ['resources']);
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
}

@Controller('tours')
export class ToursController {
  constructor(private svc: ToursService) {}
  @Get() list() { return this.svc.list(); }
  @Get(':id') one(@Param('id', ParseIntPipe) id: number) { return this.svc.findOne(id, ['resources']); }
  @Get(':id/money') money(@Param('id', ParseIntPipe) id: number) { return this.svc.money(id); }
  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: CreateTourDto, @Req() req: any) { return this.svc.createTour(dto, req.user.id); }
  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTourDto) { return this.svc.updateTour(id, dto); }
  @Delete(':id') @Roles(Role.Admin) remove(@Param('id', ParseIntPipe) id: number) { return this.svc.remove(id); }
}

@Module({
  imports: [TypeOrmModule.forFeature([Tour, Transaction, Resource, VisitedPlace])],
  controllers: [ToursController, VisitedPlacesController],
  providers: [ToursService, VisitedPlacesService],
})
export class ToursModule {}
