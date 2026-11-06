import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../common/roles';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @Column() name: string;
  @Column({ select: false }) passwordHash: string;
  @Column({ type: 'enum', enum: Role, default: Role.Operator }) role: Role;
  @Column({ default: true }) active: boolean;
  @CreateDateColumn() createdAt: Date;
}
