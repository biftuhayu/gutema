import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('edir_names')
export class EdirName {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) name: string;
  @CreateDateColumn() createdAt: Date;
}
