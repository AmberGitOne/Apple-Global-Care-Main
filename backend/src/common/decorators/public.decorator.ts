import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Usage: @Public() above a controller/route to skip the global JwtAuthGuard
// (e.g. login, register, health check).
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
