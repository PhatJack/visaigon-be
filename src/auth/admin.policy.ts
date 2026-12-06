import { Policy } from '@nestjs/authorization';
import type { AuthUser } from './auth.types.js';

@Policy()
export class AdminPolicy {
  admin(user: AuthUser | null) {
    return user?.role === 'admin';
  }
}
