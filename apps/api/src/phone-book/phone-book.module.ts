import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PhoneBookController } from './phone-book.controller';
import { PhoneBookEntry } from './phone-book.entity';
import { PhoneBookService } from './phone-book.service';

@Module({
  imports: [TypeOrmModule.forFeature([PhoneBookEntry])],
  controllers: [PhoneBookController],
  providers: [PhoneBookService],
})
export class PhoneBookModule {}
