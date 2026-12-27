import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { Roles } from '../common/decorators';
import { Role } from '../common/roles';
import { CreatePhoneBookEntryDto, UpdatePhoneBookEntryDto } from './phone-book.dto';
import { PhoneBookService } from './phone-book.service';

@Controller('phone-book')
export class PhoneBookController {
  constructor(private readonly phoneBook: PhoneBookService) {}

  @Get()
  @Roles(Role.Admin)
  findAll() {
    return this.phoneBook.findAll();
  }

  @Post()
  @Roles(Role.Admin)
  create(@Body() dto: CreatePhoneBookEntryDto) {
    return this.phoneBook.create(dto);
  }

  @Patch(':id')
  @Roles(Role.Admin)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePhoneBookEntryDto,
  ) {
    return this.phoneBook.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.Admin)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.phoneBook.remove(id);
  }
}
