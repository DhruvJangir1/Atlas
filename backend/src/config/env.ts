import 'dotenv/config';

function requireEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function parsePort(value: string | undefined): number {
  const port = Number(value ?? '3000');

  if (!Number.isInteger(port) || port <= 0) {
    throw new Error('PORT must be a positive integer');
  }

  return port;
}

function parseOrigins(value: string | undefined): string[] {
  return (value ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const isProduction = process.env.NODE_ENV === 'production';

export const env = {
  port: parsePort(process.env.PORT),
  isProduction,
  webOrigins: parseOrigins(
    process.env.ALLOWED_ORIGINS ?? process.env.WEB_ORIGIN,
  ),
  clerkSecretKey: requireEnv('CLERK_SECRET_KEY'),
  clerkAuthorizedParties: parseOrigins(process.env.CLERK_AUTHORIZED_PARTIES),
  databaseUrl: requireEnv('DATABASE_URL'),
  sessionCookie: {
    name: process.env.ATLAS_SESSION_COOKIE_NAME ?? 'atlas_session',
    domain: process.env.ATLAS_SESSION_COOKIE_DOMAIN,
    secure: isProduction,
    sameSite: isProduction ? ('none' as const) : ('lax' as const),
  },
} as const;
