import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthenticationContext } from '@nestjs/authentication';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly context: AuthenticationContext,
  ) {}

  async me() {
    const user = await this.users.findById(this.context.requireUser().id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(changes: {
    displayName?: string;
    avatarUrl?: string | null;
  }) {
    const user = await this.users.updateProfile(
      this.context.requireUser().id,
      changes,
    );
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}
