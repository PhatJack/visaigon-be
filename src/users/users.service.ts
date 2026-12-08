import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { UsersRepository } from './users.repository.js';
import type { AdminUsersQuery, UpdateUserRole } from './users.schemas.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly context: AuthenticationContext,
  ) {}

  async listAdmin(query: AdminUsersQuery) {
    const { items, total } = await this.users.listAdmin(query);
    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async updateRole(id: string, { role }: UpdateUserRole) {
    if (id === this.context.requireUser().id && role !== 'admin') {
      throw new ForbiddenException('Cannot demote your own account');
    }
    const user = await this.users.updateRole(id, role);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async me() {
    const user = await this.users.findById(this.context.requireUser().id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async myProfile() {
    const user = await this.me();
    return { user, stats: await this.users.profileStats(user.id) };
  }

  async publicProfile(id: string) {
    const user = await this.users.findPublicById(id);
    if (!user) throw new NotFoundException('Profile not found');
    return { user, stats: await this.users.profileStats(user.id) };
  }

  async updateProfile(changes: {
    displayName?: string;
    avatarUrl?: string | null;
    bio?: string | null;
  }) {
    const user = await this.users.updateProfile(
      this.context.requireUser().id,
      changes,
    );
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
