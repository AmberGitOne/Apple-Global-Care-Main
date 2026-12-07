import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';

// Usage: @Roles(Role.ADMIN, Role.DADMIN) above a controller method, paired
// with RolesGuard (registered globally in app.module.ts).
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
