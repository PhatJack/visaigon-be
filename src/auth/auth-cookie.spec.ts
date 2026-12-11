import { getAccessTokenCookie, getRefreshTokenCookie } from './auth-cookie.js';

describe('getAccessTokenCookie', () => {
  it('reads the access token among other cookies', () => {
    expect(
      getAccessTokenCookie(
        'theme=light; adt_access_token=token.value; lang=vi',
      ),
    ).toBe('token.value');
  });

  it('returns null when the cookie is absent or malformed', () => {
    expect(getAccessTokenCookie('theme=light')).toBeNull();
    expect(getAccessTokenCookie('adt_access_token=%E0%A4%A')).toBeNull();
  });
});

describe('getRefreshTokenCookie', () => {
  it('reads the refresh token from the auth cookies', () => {
    expect(
      getRefreshTokenCookie(
        'theme=light; adt_refresh_token=refresh.value; lang=vi',
      ),
    ).toBe('refresh.value');
  });

  it('returns null when the refresh token is absent or malformed', () => {
    expect(getRefreshTokenCookie('theme=light')).toBeNull();
    expect(getRefreshTokenCookie('adt_refresh_token=%E0%A4%A')).toBeNull();
  });
});
