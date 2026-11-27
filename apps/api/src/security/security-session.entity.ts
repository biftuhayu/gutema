import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('security_sessions')
export class SecuritySession {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'datetime' })
  lastActivityAt: Date;

  @Column({ type: 'datetime' })
  expiresAt: Date;
}
