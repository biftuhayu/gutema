import { Column, Entity, PrimaryColumn } from 'typeorm';

export type AuthChallengePurpose = 'mfa-login' | 'mfa-setup';

@Entity('auth_challenges')
export class AuthChallenge {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Column({ type: 'int' })
  userId: number;

  @Column({ type: 'varchar', length: 16 })
  purpose: AuthChallengePurpose;

  @Column({ type: 'datetime' })
  expiresAt: Date;

  @Column({ type: 'datetime', nullable: true })
  consumedAt: Date | null;
}
