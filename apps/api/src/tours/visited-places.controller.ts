import { BadRequestException, Body, Controller, Delete, Get, Injectable, InternalServerErrorException, NotFoundException, OnModuleInit, Param, ParseIntPipe, Patch, Post, Req } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { In, IsNull, Repository } from 'typeorm';
import { Type } from 'class-transformer';
import type { VisitedPlaceCoordinate, VisitedPlaceTransportMethod } from '@app/types';
import { User } from '../users/user.entity';
import { VisitedPlace } from './visited-place.entity';

class VisitedPlaceCoordinateDto {
  @IsOptional() @IsNumber() @Min(-90) @Max(90) latitude?: number | null;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) longitude?: number | null;
  @IsOptional() @IsString() @MaxLength(160) name?: string | null;
  @IsOptional() @IsBoolean() stayedOvernight?: boolean;
  @IsOptional() @IsArray() @IsIn([
    'foot',
    'car',
    'plane',
    'ship',
    'train',
    'horse',
    'trucks',
    'jet',
    'helicopter',
    'naval_defense',
    'others',
  ], { each: true }) transportMethods?: VisitedPlaceTransportMethod[] | null;
  @IsOptional() @IsObject() transportMethodCounts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
}

class VisitedPlaceDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) name?: string;
  @IsOptional() @IsString() @MaxLength(255) location?: string | null;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) latitude?: number | null;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) longitude?: number | null;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => VisitedPlaceCoordinateDto)
  coordinates?: VisitedPlaceCoordinateDto[] | null;
  @IsOptional() @IsBoolean() stayedOvernight?: boolean;
  @IsOptional() @IsArray() @IsIn([
    'foot',
    'car',
    'plane',
    'ship',
    'train',
    'horse',
    'trucks',
    'jet',
    'helicopter',
    'naval_defense',
    'others',
  ], { each: true }) transportMethods?: VisitedPlaceTransportMethod[] | null;
  @IsOptional() @IsObject() transportMethodCounts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null;
  @IsOptional() @IsString() description?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({ strict: true }) startDate?: string | null;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({ strict: true }) endDate?: string | null;
  @IsOptional() @IsArray() @IsString({ each: true }) @MaxLength(160, { each: true }) connectedResidenceNames?: string[];
  @IsOptional() @IsArray() @IsInt({ each: true }) linkedPlaceIds?: number[];
}

@Injectable()
export class VisitedPlacesService implements OnModuleInit {
  constructor(
    @InjectRepository(VisitedPlace) private readonly repo: Repository<VisitedPlace>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async onModuleInit() {
    if (!(await this.repo.exist({ where: { userId: IsNull() } }))) return;
    const legacyOwner = await this.users.findOne({
      where: { email: 'gutema@gutema.et', active: true },
    });
    if (!legacyOwner) {
      throw new InternalServerErrorException(
        'Cannot assign legacy visited places because gutema@gutema.et is not an active account.',
      );
    }
    await this.repo.update({ userId: IsNull() }, { userId: legacyOwner.id });
  }

  list(userId: number) {
    return this.repo.createQueryBuilder('place')
      .leftJoinAndSelect('place.linkedPlaces', 'linkedPlaces', 'linkedPlaces.userId = :userId', { userId })
      .leftJoinAndSelect('place.linkedFrom', 'linkedFrom', 'linkedFrom.userId = :userId', { userId })
      .where('place.userId = :userId', { userId })
      .orderBy('CASE WHEN place.startDate IS NULL THEN 1 ELSE 0 END', 'ASC')
      .addOrderBy('place.startDate', 'DESC')
      .addOrderBy('place.name', 'ASC')
      .getMany();
  }

  private validateCoordinates(latitude: number | null | undefined, longitude: number | null | undefined) {
    if ((latitude == null) !== (longitude == null)) {
      throw new BadRequestException('Enter both GPS coordinates or leave both blank.');
    }
  }

  private validateVisitedDateRange(startDate: string | null | undefined, endDate: string | null | undefined) {
    if (startDate == null && endDate == null) return;
    if (!startDate || !endDate) {
      throw new BadRequestException('Enter both a start date and an end date, or leave both blank.');
    }
    if (startDate > endDate) {
      throw new BadRequestException('The start date must be on or before the end date.');
    }
  }

  private normalizeCoordinates(
    coordinates: VisitedPlaceCoordinateDto[] | null | undefined,
    fallbackLatitude: number | null | undefined,
    fallbackLongitude: number | null | undefined,
  ): VisitedPlaceCoordinate[] | null {
    const points = coordinates === undefined
      ? fallbackLatitude != null && fallbackLongitude != null
        ? [{ latitude: fallbackLatitude, longitude: fallbackLongitude }]
        : []
      : coordinates ?? [];
    const normalized: VisitedPlaceCoordinate[] = [];

    points.forEach((point) => {
      const { latitude, longitude } = point;
      if (latitude == null && longitude == null) return;
      if (latitude == null || longitude == null) {
        throw new BadRequestException('Enter both latitude and longitude for every coordinate.');
      }
      if (
        !Number.isFinite(latitude)
        || latitude < -90
        || latitude > 90
        || !Number.isFinite(longitude)
        || longitude < -180
        || longitude > 180
      ) {
        throw new BadRequestException('One or more coordinates are outside the valid range.');
      }
      const name = typeof point.name === 'string' ? point.name.trim() : '';
      const transportMethods = [...new Set(point.transportMethods ?? [])];
      const transportMethodCounts = this.normalizeTransportMethodCounts(
        transportMethods,
        point.transportMethodCounts,
      );
      normalized.push({
        latitude,
        longitude,
        ...(name ? { name } : {}),
        ...(point.stayedOvernight !== undefined ? { stayedOvernight: point.stayedOvernight } : {}),
        ...(transportMethods.length > 0 ? { transportMethods, transportMethodCounts } : {}),
      });
    });

    return normalized.length > 0 ? normalized : null;
  }

  private normalizeTransportMethodCounts(
    methods: VisitedPlaceTransportMethod[] | null | undefined,
    counts?: Partial<Record<VisitedPlaceTransportMethod, number>> | null,
  ) {
    const selectedMethods = [...new Set(methods ?? [])];
    const unknownMethods = Object.keys(counts ?? {}).filter((method) => !selectedMethods.includes(method as VisitedPlaceTransportMethod));
    if (unknownMethods.length > 0) {
      throw new BadRequestException('Transport frequencies can only be set for selected methods.');
    }

    const normalized: Partial<Record<VisitedPlaceTransportMethod, number>> = {};
    for (const method of selectedMethods) {
      const count = counts && Object.prototype.hasOwnProperty.call(counts, method)
        ? counts[method]
        : 1;
      if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 1) {
        throw new BadRequestException('Transport frequency must be a positive whole number.');
      }
      normalized[method] = count;
    }
    return selectedMethods.length > 0 ? normalized : null;
  }

  private async setLinks(place: VisitedPlace, linkedPlaceIds: number[], userId: number) {
    const ids = [...new Set(linkedPlaceIds)].filter((id) => id !== place.id);
    const linkedPlaces = ids.length ? await this.repo.findBy({ id: In(ids), userId }) : [];
    if (linkedPlaces.length !== ids.length) {
      throw new BadRequestException('One or more linked places could not be found.');
    }

    const previousIds = (place.linkedPlaces ?? []).map(({ id }) => id);
    const added = ids.filter((id) => !previousIds.includes(id));
    const removed = previousIds.filter((id) => !ids.includes(id));
    await this.repo.createQueryBuilder().relation(VisitedPlace, 'linkedPlaces')
      .of(place.id).addAndRemove(ids, previousIds);
    for (const id of added) {
      await this.repo.createQueryBuilder().relation(VisitedPlace, 'linkedPlaces').of(id).add(place.id);
    }
    for (const id of removed) {
      await this.repo.createQueryBuilder().relation(VisitedPlace, 'linkedPlaces').of(id).remove(place.id);
    }
  }

  private findForUser(id: number, userId: number, includeRelations = false) {
    const query = this.repo.createQueryBuilder('place')
      .where('place.id = :id AND place.userId = :userId', { id, userId });
    if (includeRelations) {
      query
        .leftJoinAndSelect('place.linkedPlaces', 'linkedPlaces', 'linkedPlaces.userId = :userId')
        .leftJoinAndSelect('place.linkedFrom', 'linkedFrom', 'linkedFrom.userId = :userId');
    }
    return query.getOne();
  }

  async create(dto: VisitedPlaceDto, userId: number) {
    this.validateCoordinates(dto.latitude, dto.longitude);
    this.validateVisitedDateRange(dto.startDate, dto.endDate);
    const { linkedPlaceIds = [], ...fields } = dto;
    const ids = [...new Set(linkedPlaceIds)];
    const linkedPlaces = ids.length ? await this.repo.findBy({ id: In(ids), userId }) : [];
    if (linkedPlaces.length !== ids.length) {
      throw new BadRequestException('One or more linked places could not be found.');
    }
    const coordinates = this.normalizeCoordinates(fields.coordinates, fields.latitude, fields.longitude);
    const firstCoordinate = coordinates?.[0];
    const place = await this.repo.save(this.repo.create({
      ...fields,
      userId,
      coordinates,
      latitude: firstCoordinate?.latitude ?? null,
      longitude: firstCoordinate?.longitude ?? null,
      transportMethodCounts: this.normalizeTransportMethodCounts(fields.transportMethods, fields.transportMethodCounts),
    }));
    await this.setLinks(place, ids, userId);
    return this.findForUser(place.id, userId, true);
  }

  async update(id: number, dto: VisitedPlaceDto, userId: number) {
    const place = await this.findForUser(id, userId, true);
    if (!place) throw new NotFoundException('Visited place not found.');
    const latitude = dto.latitude === undefined ? place.latitude : dto.latitude;
    const longitude = dto.longitude === undefined ? place.longitude : dto.longitude;
    this.validateCoordinates(latitude, longitude);
    const startDate = dto.startDate === undefined ? place.startDate : dto.startDate;
    const endDate = dto.endDate === undefined ? place.endDate : dto.endDate;
    this.validateVisitedDateRange(startDate, endDate);
    const { linkedPlaceIds, ...fields } = dto;
    const coordinatesInput = dto.coordinates !== undefined
      ? dto.coordinates
      : dto.latitude !== undefined || dto.longitude !== undefined
        ? latitude == null || longitude == null ? [] : [{ latitude, longitude }]
        : place.coordinates ?? undefined;
    const coordinates = this.normalizeCoordinates(coordinatesInput, latitude, longitude);
    const firstCoordinate = coordinates?.[0];
    const transportMethods = dto.transportMethods === undefined ? place.transportMethods : dto.transportMethods;
    const transportMethodCounts = dto.transportMethodCounts === undefined
      ? dto.transportMethods === undefined ? place.transportMethodCounts : null
      : dto.transportMethodCounts;
    this.repo.merge(place, {
      ...fields,
      coordinates,
      latitude: firstCoordinate?.latitude ?? null,
      longitude: firstCoordinate?.longitude ?? null,
      transportMethodCounts: this.normalizeTransportMethodCounts(transportMethods, transportMethodCounts),
    });
    const saved = await this.repo.save(place);
    if (linkedPlaceIds !== undefined) await this.setLinks(saved, linkedPlaceIds, userId);
    return this.findForUser(id, userId, true);
  }

  async remove(id: number, userId: number) {
    const place = await this.findForUser(id, userId, true);
    if (!place) throw new NotFoundException('Visited place not found.');
    await this.setLinks(place, [], userId);
    await this.repo.remove(place);
    return { deleted: true };
  }
}

@Controller('visited-places')
export class VisitedPlacesController {
  constructor(private readonly service: VisitedPlacesService) {}

  @Get() list(@Req() req: { user: { id: number } }) {
    return this.service.list(req.user.id);
  }

  @Post()
  create(@Body() dto: VisitedPlaceDto, @Req() req: { user: { id: number } }) {
    return this.service.create(dto, req.user.id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VisitedPlaceDto,
    @Req() req: { user: { id: number } },
  ) {
    return this.service.update(id, dto, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: { user: { id: number } }) {
    return this.service.remove(id, req.user.id);
  }
}
