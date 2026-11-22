import type { Role as UserRole } from '@app/types';

export const Role = {
  Admin: 'admin',
  Operator: 'operator',
} as const satisfies Record<string, UserRole>;

export type Role = UserRole;
