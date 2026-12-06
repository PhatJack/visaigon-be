import { Module } from '@nestjs/common';
import { AdminPolicy } from './admin.policy.js';

@Module({ providers: [AdminPolicy], exports: [AdminPolicy] })
export class AdminPolicyModule {}
