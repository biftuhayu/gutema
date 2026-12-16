import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('login_rate_limits')
@Index('IDX_login_rate_limits_window', ['windowStartedAt'])
export class LoginRateLimit {
  @PrimaryColumn({ type: 'char', length: 64 })
  ipHash: string;

  @Column({ type: 'datetime' })
  windowStartedAt: Date;

  @Column({ type: 'int', default: 0 })
  attempts: number;
}
