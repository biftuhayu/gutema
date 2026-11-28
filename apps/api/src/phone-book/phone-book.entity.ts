import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { PhoneBookGroup } from '@app/types';

@Entity({ name: 'phone_book' })
export class PhoneBookEntry {
  @PrimaryGeneratedColumn() id: number;
  @Column({ type: 'varchar', length: 40 }) phone: string;
  @Column({ type: 'varchar', length: 255 }) name: string;
  @Column({ name: 'contact_group', type: 'varchar', length: 32, default: 'other' }) group: PhoneBookGroup;
  @Column({ type: 'text', nullable: true }) remark: string | null;
}
