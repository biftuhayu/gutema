import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Role } from '../common/roles';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @Column() name: string;
  @Column({ select: false }) passwordHash: string;
  @Column({ type: 'longblob', nullable: true, select: false }) profilePhoto: Buffer | null;
  @Column({ type: 'varchar', length: 32, nullable: true, select: false }) profilePhotoMimeType: string | null;
  @Column({ type: 'enum', enum: Role, default: Role.Operator }) role: Role;
  @Column({ default: true }) active: boolean;
  @Column({ default: false }) permanentlyLocked: boolean;
  @Column({ default: false }) mustChangePassword: boolean;
  @Column({ type: 'boolean', default: false }) mfaEnabled: boolean;
  @Column({ type: 'varchar', length: 512, nullable: true, select: false })
  mfaSecretCiphertext: string | null;
  @Column({ type: 'varchar', length: 512, nullable: true, select: false })
  mfaPendingSecretCiphertext: string | null;
  @Column({ type: 'text', nullable: true, select: false })
  mfaRecoveryCodeHashes: string | null;
  @Column({ type: 'int', nullable: true, select: false })
  mfaLastUsedStep: number | null;
  @Column({ type: 'int', default: 0, select: false }) failedLoginAttempts: number;
  @Column({ type: 'datetime', nullable: true, select: false }) lockedUntil: Date | null;
  @CreateDateColumn() createdAt: Date;
}
