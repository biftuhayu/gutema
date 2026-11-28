import { PartialType } from '@nestjs/mapped-types';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PHONE_BOOK_GROUPS, type PhoneBookGroup } from '@app/types';

const phoneBookGroupValues = PHONE_BOOK_GROUPS.map(({ value }) => value);

export class CreatePhoneBookEntryDto {
  @IsString() @MinLength(1) @MaxLength(40) phone: string;
  @IsString() @MinLength(1) @MaxLength(255) name: string;
  @IsIn(phoneBookGroupValues) group: PhoneBookGroup;
  @IsOptional() @IsString() @MaxLength(2000) remark?: string | null;
}

export class UpdatePhoneBookEntryDto extends PartialType(CreatePhoneBookEntryDto) {}
