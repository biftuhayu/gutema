import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import {
  CreateDnsAddressDto,
  ReorderDnsAddressRecordsDto,
  UpdateDnsAddressDto,
} from './dns-address.dto';
import { DnsAddressService } from './dns-address.service';

@Controller('dns-address')
@Roles(Role.Admin)
export class DnsAddressController {
  constructor(private readonly dnsAddress: DnsAddressService) {}

  @Get()
  findAll(@Query('category') category?: string) {
    return this.dnsAddress.findAll(category);
  }

  @Get(':id/secret')
  @Header('Cache-Control', 'private, no-store, no-cache, max-age=0')
  @Header('Pragma', 'no-cache')
  revealSecret(@Param('id', ParseIntPipe) id: number) {
    return this.dnsAddress.revealSecret(id);
  }

  @Post()
  create(@Body() dto: CreateDnsAddressDto) {
    return this.dnsAddress.create(dto);
  }

  @Patch('order')
  updateOrder(@Body() dto: ReorderDnsAddressRecordsDto) {
    return this.dnsAddress.updateOrder(dto.category, dto.ids);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDnsAddressDto,
  ) {
    return this.dnsAddress.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.dnsAddress.remove(id);
  }
}
