import {
  createRestaurantSchema,
  updateRestaurantSchema,
} from './restaurants.schemas.js';

describe('restaurant hours and menu validation', () => {
  it.each([
    { openingTime: '07:00', closingTime: '22:00' },
    { openingTime: '18:00', closingTime: '02:00' },
    { openingTime: null, closingTime: null },
    { openingTime: '07:00:00', closingTime: '22:00:00' },
  ])('accepts paired local opening hours: %j', (hours) => {
    expect(
      createRestaurantSchema.safeParse({
        name: 'Quán',
        slug: 'quan',
        address: 'Sài Gòn',
        ...hours,
      }).success,
    ).toBe(true);
    expect(updateRestaurantSchema.safeParse(hours).success).toBe(true);
  });

  it.each([
    { openingTime: '07:00' },
    { openingTime: '07:00', closingTime: null },
    { openingTime: null, closingTime: '22:00' },
    { openingTime: '24:00', closingTime: '02:00' },
    { openingTime: '07:60', closingTime: '22:00' },
  ])('rejects incomplete or invalid opening hours: %j', (hours) => {
    expect(updateRestaurantSchema.safeParse(hours).success).toBe(false);
  });

  it('keeps hours and menu optional for unrelated patches', () => {
    expect(
      updateRestaurantSchema.parse({ menu: 'https://example.com/menu.png' }),
    ).toEqual({ menu: 'https://example.com/menu.png' });
    expect(updateRestaurantSchema.parse({ menuItems: [] })).toEqual({
      menuItems: [],
    });
  });

  it('supports optional description and price, including a zero price', () => {
    expect(
      updateRestaurantSchema.parse({
        menuItems: [
          { name: '  Phở  ' },
          { name: 'Trà', description: null, price: 0 },
        ],
      }).menuItems,
    ).toEqual([{ name: 'Phở' }, { name: 'Trà', description: null, price: 0 }]);
  });

  it.each([
    { name: '  ', price: 1000 },
    { name: 'Phở', price: -1 },
    { name: 'Phở', price: 0.5 },
    { name: 'Phở', price: 2147483648 },
    { name: 'Phở', price: 50000, restaurantId: 'another-restaurant' },
  ])('rejects invalid menu items and ownership overrides: %j', (item) => {
    expect(
      updateRestaurantSchema.safeParse({ menuItems: [item] }).success,
    ).toBe(false);
  });
});
