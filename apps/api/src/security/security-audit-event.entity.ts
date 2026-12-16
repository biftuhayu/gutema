import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('security_audit_events')
@Index('IDX_security_audit_events_created', ['createdAt'])
@Index('IDX_security_audit_events_target', ['targetUserId', 'createdAt'])
@Index('IDX_security_audit_events_session', ['sessionId', 'eventType'])
export class SecurityAuditEvent {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int', nullable: true })
  actorUserId: number | null;

  @Column({ type: 'int', nullable: true })
  targetUserId: number | null;

  @Column({ type: 'varchar', length: 80 })
  eventType: string;

  @Column({ type: 'char', length: 64, nullable: true })
  ipHash: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sessionId: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  details: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
