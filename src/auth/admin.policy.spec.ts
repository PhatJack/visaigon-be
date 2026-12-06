import { AdminPolicy } from './admin.policy.js';

describe('AdminPolicy', () => {
  const policy = new AdminPolicy();

  it('allows admins only', () => {
    expect(policy.admin({ role: 'admin' } as never)).toBe(true);
    expect(policy.admin({ role: 'user' } as never)).toBe(false);
    expect(policy.admin(null)).toBe(false);
  });
});
