import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePhoneBookEntryDto, UpdatePhoneBookEntryDto } from './phone-book.dto';
import { PhoneBookEntry } from './phone-book.entity';

@Injectable()
export class PhoneBookService {
  constructor(
    @InjectRepository(PhoneBookEntry)
    private readonly entries: Repository<PhoneBookEntry>,
  ) {}

  findAll(): Promise<PhoneBookEntry[]> {
    return this.entries.find({ order: { name: 'ASC', id: 'ASC' } });
  }

  create(dto: CreatePhoneBookEntryDto): Promise<PhoneBookEntry> {
    return this.entries.save(this.entries.create({
      phone: dto.phone.trim(),
      name: dto.name.trim(),
      group: dto.group,
      remark: dto.remark?.trim() || null,
    }));
  }

  async update(id: number, dto: UpdatePhoneBookEntryDto): Promise<PhoneBookEntry> {
    const entry = await this.entries.findOneBy({ id });
    if (!entry) throw new NotFoundException('Phone-book entry not found.');

    if (dto.phone !== undefined) entry.phone = dto.phone.trim();
    if (dto.name !== undefined) entry.name = dto.name.trim();
    if (dto.group !== undefined) entry.group = dto.group;
    if (dto.remark !== undefined) entry.remark = dto.remark?.trim() || null;
    return this.entries.save(entry);
  }

  async remove(id: number): Promise<{ deleted: true }> {
    const result = await this.entries.delete(id);
    if (!result.affected) throw new NotFoundException('Phone-book entry not found.');
    return { deleted: true };
  }
}
