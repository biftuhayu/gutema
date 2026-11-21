import { BadRequestException, Body, Controller, Delete, Get, Injectable, NotFoundException, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsArray, IsEnum, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { In, Repository } from 'typeorm';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { VisitedDatePrecision, VisitedPlace } from './visited-place.entity';

class VisitedPlaceDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) name?: string;
  @IsOptional() @IsString() @MaxLength(255) location?: string | null;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) latitude?: number | null;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) longitude?: number | null;
  @IsOptional() @IsString() description?: string | null;
  @IsOptional() @IsString() @MaxLength(10) visitedDate?: string | null;
  @IsOptional() @IsEnum(VisitedDatePrecision) visitedDatePrecision?: VisitedDatePrecision | null;
  @IsOptional() @IsArray() @IsInt({ each: true }) linkedPlaceIds?: number[];
}

@Injectable()
export class VisitedPlacesService {
  constructor(@InjectRepository(VisitedPlace) private readonly repo: Repository<VisitedPlace>) {}

  list() {
    return this.repo.find({
      relations: { linkedPlaces: true, linkedFrom: true },
      order: { name: 'ASC' },
    });
  }

  private validateCoordinates(latitude: number | null | undefined, longitude: number | null | undefined) {
    if ((latitude == null) !== (longitude == null)) {
      throw new BadRequestException('Enter both GPS coordinates or leave both blank.');
    }
  }

  private validateVisitedDate(date: string | null | undefined, precision: VisitedDatePrecision | null | undefined) {
    if (date == null && precision == null) return;
    if (!date || !precision) {
      throw new BadRequestException('Enter a date and choose its precision, or clear both fields.');
    }

    const patterns: Record<VisitedDatePrecision, RegExp> = {
      [VisitedDatePrecision.Day]: /^\d{4}-\d{2}-\d{2}$/,
      [VisitedDatePrecision.Month]: /^\d{4}-\d{2}$/,
      [VisitedDatePrecision.Year]: /^\d{4}$/,
    };
    if (!patterns[precision].test(date)) {
      throw new BadRequestException('Enter a valid date for the selected precision.');
    }

    const [yearText, monthText, dayText] = date.split('-');
    const year = Number(yearText);
    const month = monthText ? Number(monthText) : undefined;
    const day = dayText ? Number(dayText) : undefined;
    if (year < 1 || (month !== undefined && (month < 1 || month > 12))) {
      throw new BadRequestException('Enter a valid date for the selected precision.');
    }
    if (month !== undefined && day !== undefined) {
      const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const lastDay = month === 2 ? (leapYear ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31;
      if (day < 1 || day > lastDay) {
        throw new BadRequestException('Enter a valid date for the selected precision.');
      }
    }
  }

  private async setLinks(place: VisitedPlace, linkedPlaceIds: number[]) {
    const ids = [...new Set(linkedPlaceIds)].filter((id) => id !== place.id);
    const linkedPlaces = ids.length ? await this.repo.findBy({ id: In(ids) }) : [];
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

  async create(dto: VisitedPlaceDto) {
    this.validateCoordinates(dto.latitude, dto.longitude);
    this.validateVisitedDate(dto.visitedDate, dto.visitedDatePrecision);
    const { linkedPlaceIds = [], ...fields } = dto;
    const ids = [...new Set(linkedPlaceIds)];
    const linkedPlaces = ids.length ? await this.repo.findBy({ id: In(ids) }) : [];
    if (linkedPlaces.length !== ids.length) {
      throw new BadRequestException('One or more linked places could not be found.');
    }
    const place = await this.repo.save(this.repo.create(fields));
    await this.setLinks(place, ids);
    return this.repo.findOneOrFail({
      where: { id: place.id },
      relations: { linkedPlaces: true, linkedFrom: true },
    });
  }

  async update(id: number, dto: VisitedPlaceDto) {
    const place = await this.repo.findOne({
      where: { id },
      relations: { linkedPlaces: true },
    });
    if (!place) throw new NotFoundException('Visited place not found.');
    const latitude = dto.latitude === undefined ? place.latitude : dto.latitude;
    const longitude = dto.longitude === undefined ? place.longitude : dto.longitude;
    this.validateCoordinates(latitude, longitude);
    this.validateVisitedDate(dto.visitedDate, dto.visitedDatePrecision);
    const { linkedPlaceIds, ...fields } = dto;
    this.repo.merge(place, fields);
    const saved = await this.repo.save(place);
    if (linkedPlaceIds !== undefined) await this.setLinks(saved, linkedPlaceIds);
    return this.repo.findOneOrFail({
      where: { id },
      relations: { linkedPlaces: true, linkedFrom: true },
    });
  }

  async remove(id: number) {
    const place = await this.repo.findOne({ where: { id }, relations: { linkedPlaces: true } });
    if (!place) throw new NotFoundException('Visited place not found.');
    await this.setLinks(place, []);
    await this.repo.remove(place);
    return { deleted: true };
  }
}

@Controller('visited-places')
export class VisitedPlacesController {
  constructor(private readonly service: VisitedPlacesService) {}

  @Get() list() {
    return this.service.list();
  }

  @Post() @Roles(Role.Admin, Role.Operator)
  create(@Body() dto: VisitedPlaceDto) {
    return this.service.create(dto);
  }

  @Patch(':id') @Roles(Role.Admin, Role.Operator)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: VisitedPlaceDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id') @Roles(Role.Admin)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
