import { UnauthorizedException } from '@nestjs/common';
import { FavouritesService } from './favourites.service.js';

describe('FavouritesService.status', () => {
  it.each([true, false])(
    'returns isFavourite=%s for the authenticated user',
    async (isFavourite) => {
      const repository = { exists: vi.fn().mockResolvedValue(isFavourite) };
      const context = { requireUser: () => ({ id: 'current-user' }) };
      const service = new FavouritesService(
        repository as never,
        context as never,
      );

      await expect(service.status('restaurant-id')).resolves.toEqual({
        isFavourite,
      });
      expect(repository.exists).toHaveBeenCalledWith(
        'current-user',
        'restaurant-id',
      );
    },
  );

  it('requires authentication before querying favourites', async () => {
    const repository = { exists: vi.fn() };
    const context = {
      requireUser: () => {
        throw new UnauthorizedException();
      },
    };
    const service = new FavouritesService(
      repository as never,
      context as never,
    );

    await expect(service.status('restaurant-id')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(repository.exists).not.toHaveBeenCalled();
  });
});
