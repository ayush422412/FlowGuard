export function getAuthConfig(values = process.env) {
  const secret = values.JWT_SECRET;
  const expiresIn = values.JWT_EXPIRES_IN ?? '1h';
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('Invalid authentication configuration: JWT_SECRET must contain at least 32 characters');
  }
  if (!/^\d+(s|m|h|d)$/.test(expiresIn)) {
    throw new Error('Invalid authentication configuration: JWT_EXPIRES_IN must look like 15m, 1h, or 30d');
  }
  return { secret, expiresIn };
}
