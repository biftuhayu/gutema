import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { BadRequestException, Body, Controller, Get, Injectable, Param, ParseIntPipe, Put, Req } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { Repository } from 'typeorm';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { ResidenceCoordinates } from './residence-coordinates.entity';

class ResidencePeriodDto {
  @IsString() @MinLength(2) @MaxLength(160) placeName: string;
  @IsInt() @Min(1900) @Max(9999) fromYear: number;
  @IsOptional() @IsInt() @Min(1900) @Max(9999) toYear: number | null;
  @IsNumber() @Min(-90) @Max(90) latitude: number;
  @IsNumber() @Min(-180) @Max(180) longitude: number;
  @IsOptional() @IsNumber() @Min(0) tripDistancePerYearKm: number | null;
}

class SaveResidenceCoordinatesDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => ResidencePeriodDto)
  periods: ResidencePeriodDto[];
}

@Injectable()
class ResidenceCoordinatesService {
  constructor(
    @InjectRepository(ResidenceCoordinates)
    private readonly repository: Repository<ResidenceCoordinates>,
  ) {}

  async get(userId: number) {
    const saved = await this.repository.findOneBy({ userId });
    return { periods: saved?.periods ?? null };
  }

  async save(userId: number, input: SaveResidenceCoordinatesDto) {
    const periods = input.periods
      .map((period) => ({
        ...period,
        placeName: period.placeName.trim(),
        toYear: period.toYear ?? null,
        tripDistancePerYearKm: period.tripDistancePerYearKm ?? null,
      }))
      .sort((a, b) => a.fromYear - b.fromYear);

    periods.forEach((period, index) => {
      if (period.placeName.length < 2) {
        throw new BadRequestException('Enter a place name with at least two characters.');
      }
      if (period.toYear !== null && period.toYear !== undefined && period.toYear < period.fromYear) {
        throw new BadRequestException('Residence end years must be on or after their start year.');
      }
      const previous = periods[index - 1];
      if (previous && (previous.toYear == null || previous.toYear >= period.fromYear)) {
        throw new BadRequestException('Residence year ranges cannot overlap.');
      }
    });

    const saved = await this.repository.save(this.repository.create({ userId, periods }));
    return { periods: saved.periods };
  }
}

@Controller('residence-coordinates')
export class ResidenceCoordinatesController {
  constructor(private readonly service: ResidenceCoordinatesService) {}

  @Get()
  get(@Req() req: { user: { id: number } }) {
    return this.service.get(req.user.id);
  }

  @Get(':userId')
  @Roles(Role.Admin)
  getForUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.service.get(userId);
  }

  @Put()
  save(
    @Req() req: { user: { id: number } },
    @Body() input: SaveResidenceCoordinatesDto,
  ) {
    return this.service.save(req.user.id, input);
  }

  @Put(':userId')
  @Roles(Role.Admin)
  saveForUser(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() input: SaveResidenceCoordinatesDto,
  ) {
    return this.service.save(userId, input);
  }
}

export { ResidenceCoordinatesService };
