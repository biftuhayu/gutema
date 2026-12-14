import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('security_settings')
export class SecuritySettings {
  @PrimaryColumn({ type: 'int' })
  id: number;

  @Column({ type: 'int', default: 30 })
  inactivityTimeoutMinutes: number;

  @Column({ type: 'int', default: 5 })
  failedLoginLimit: number;

  @Column({ type: 'int', default: 15 })
  lockoutDurationMinutes: number;

  @Column({ type: 'int', default: 3 })
  maxBrowserSessions: number;

  @Column({ type: 'int', default: 12 })
  minimumPasswordLength: number;
}
