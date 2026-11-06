import { SetMetadata } from '@nestjs/common';
import { Role } from './roles';

export const IS_PUBLIC = 'isPublic';
/** Skip the login requirement for a route (everything else is protected by default). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const ROLES_KEY = 'roles';
/** Limit a route to these roles. Without it, any logged-in user may call it. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
