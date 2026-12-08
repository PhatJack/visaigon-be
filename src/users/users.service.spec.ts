import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service.js';

describe('UsersService admin', () => {
  const repository = { listAdmin: vi.fn(), updateRole: vi.fn() };
  const service = new UsersService(
    repository as never,
    { requireUser: () => ({ id: 'self' }) } as never,
  );
  beforeEach(() => vi.resetAllMocks());
  it('returns real pagination metadata even beyond the last page', async () => {
    repository.listAdmin.mockResolvedValue({ items: [], total: 11 });
    const query = { page: 4, limit: 10, search: 'jack', role: 'user' as const };
    await expect(service.listAdmin(query)).resolves.toEqual({
      items: [],
      meta: { page: 4, limit: 10, total: 11, totalPages: 2 },
    });
    expect(repository.listAdmin).toHaveBeenCalledWith(query);
  });
  it('prevents self demotion before updating', async () => {
    await expect(
      service.updateRole('self', { role: 'user' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.updateRole).not.toHaveBeenCalled();
  });
  it('updates other users and returns 404 when absent', async () => {
    repository.updateRole
      .mockResolvedValueOnce({ id: 'other', role: 'admin' })
      .mockResolvedValueOnce(null);
    await expect(
      service.updateRole('other', { role: 'admin' }),
    ).resolves.toEqual({ id: 'other', role: 'admin' });
    await expect(
      service.updateRole('missing', { role: 'user' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('UsersService profile', () => {
  const repository = {
    findById: vi.fn(),
    findPublicById: vi.fn(),
    profileStats: vi.fn(),
    updateProfile: vi.fn(),
  };
  const service = new UsersService(
    repository as never,
    { requireUser: () => ({ id: 'self' }) } as never,
  );
  beforeEach(() => vi.resetAllMocks());

  it('returns the current user and counts scoped to that user', async () => {
    repository.findById.mockResolvedValue({ id: 'self', bio: 'Mê phở' });
    repository.profileStats.mockResolvedValue({
      favouriteCount: 3,
      reviewCount: 2,
    });
    await expect(service.myProfile()).resolves.toEqual({
      user: { id: 'self', bio: 'Mê phở' },
      stats: { favouriteCount: 3, reviewCount: 2 },
    });
    expect(repository.profileStats).toHaveBeenCalledWith('self');
  });

  it('keeps the public profile free of email and reports missing users', async () => {
    repository.findPublicById
      .mockResolvedValueOnce({ id: 'other', bio: 'Mê ăn' })
      .mockResolvedValueOnce(null);
    repository.profileStats.mockResolvedValue({
      favouriteCount: 1,
      reviewCount: 0,
    });
    await expect(service.publicProfile('other')).resolves.toEqual({
      user: { id: 'other', bio: 'Mê ăn' },
      stats: { favouriteCount: 1, reviewCount: 0 },
    });
    await expect(service.publicProfile('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates only the signed-in profile', async () => {
    repository.updateProfile.mockResolvedValue({ id: 'self', bio: 'Mê phở' });
    await service.updateProfile({ bio: 'Mê phở' });
    expect(repository.updateProfile).toHaveBeenCalledWith('self', {
      bio: 'Mê phở',
    });
  });
});
