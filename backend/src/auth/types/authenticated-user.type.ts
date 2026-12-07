import { Role, Department } from '@prisma/client';

// Shape of the JWT payload / req.user after JwtStrategy.validate() runs.
export interface AuthenticatedUser {
  sub: string; // user id
  email: string;
  name: string;
  initials: string;
  role: Role;
  department: Department | null;
}
