export function parseTokenTtlMs(value: string, variableName: string): number {
  const ttl = Number(value);
  if (!Number.isSafeInteger(ttl) || ttl <= 0) {
    throw new Error(
      `${variableName} must be a positive integer in milliseconds`,
    );
  }
  return ttl;
}
