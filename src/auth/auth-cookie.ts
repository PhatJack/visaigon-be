export const ACCESS_TOKEN_COOKIE = 'vsg_access_token';
export const REFRESH_TOKEN_COOKIE = 'vsg_refresh_token';

function getCookie(
  cookieHeader: string | undefined,
  name: string,
): string | null {
  if (!cookieHeader) return null;

  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  if (!cookie) return null;

  const value = cookie.slice(name.length + 1);
  try {
    return decodeURIComponent(value) || null;
  } catch {
    return null;
  }
}

export function getAccessTokenCookie(cookieHeader?: string): string | null {
  return getCookie(cookieHeader, ACCESS_TOKEN_COOKIE);
}

export function getRefreshTokenCookie(cookieHeader?: string): string | null {
  return getCookie(cookieHeader, REFRESH_TOKEN_COOKIE);
}
