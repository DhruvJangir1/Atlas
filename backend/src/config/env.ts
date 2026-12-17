import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function parsePort(value: string | undefined): number {
  if (!value?.trim()) {
    throw new Error('Missing required environment variable: PORT');
  }

  const port = Number(value);

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error('PORT must be a positive integer');
  }

  return port;
}

function parseOrigins(name: string, value: string): string[] {
  const origins = value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error(`Environment variable ${name} must contain at least one origin`);
  }

  return origins;
}

const nodeEnv = requireEnv('NODE_ENV');
const isProduction = nodeEnv === 'production';

export const env = {
  port: parsePort(process.env.PORT),
  isProduction,
  webOrigins: parseOrigins('ALLOWED_ORIGINS', requireEnv('ALLOWED_ORIGINS')),
  clerkSecretKey: requireEnv('CLERK_SECRET_KEY'),
  clerkAuthorizedParties: parseOrigins(
    'CLERK_AUTHORIZED_PARTIES',
    requireEnv('CLERK_AUTHORIZED_PARTIES'),
  ),
  databaseUrl: requireEnv('DATABASE_URL'),
  sessionCookie: {
    name: requireEnv('ATLAS_SESSION_COOKIE_NAME'),
    domain: process.env.ATLAS_SESSION_COOKIE_DOMAIN,
    secure: isProduction,
    sameSite: isProduction ? ('none' as const) : ('lax' as const),
  },
} as const;
