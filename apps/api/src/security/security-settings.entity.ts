import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('security_settings')
export class SecuritySettings {
  @PrimaryColumn({ type: 'int' })
  id: number;

  @Column({ type: 'int', default: 30 })
  inactivityTimeoutMinutes: number;

  @Column({ type: 'int', default: 5 })
  failedLoginLimit: number;

  @Column({ type: 'int', default: 5 })
  permanentLockoutLimit: number;

  @Column({ type: 'int', default: 15 })
  lockoutDurationMinutes: number;

  @Column({ type: 'int', default: 3 })
  maxBrowserSessions: number;

  @Column({ type: 'int', default: 12 })
  minimumPasswordLength: number;

  @Column({ type: 'int', default: 5 })
  passwordHistoryCount: number;

  @Column({ type: 'boolean', default: true })
  passwordRequiresUppercase: boolean;

  @Column({ type: 'boolean', default: true })
  passwordRequiresLowercase: boolean;

  @Column({ type: 'boolean', default: true })
  passwordRequiresNumber: boolean;

  @Column({ type: 'boolean', default: true })
  passwordRequiresSymbol: boolean;

  @Column({ type: 'int', default: 20 })
  signInRateLimitAttempts: number;

  @Column({ type: 'int', default: 15 })
  signInRateLimitWindowMinutes: number;

  @Column({ type: 'boolean', default: false })
  requireMfaForAdmins: boolean;
}
