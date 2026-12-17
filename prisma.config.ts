import { config } from 'dotenv';
import { defineConfig as ormConfig, postgres18, postgresDriver } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

// Load env for CLI/config without printing secrets. Backend keeps DATABASE_URL.
config({ path: '.env', quiet: true });
config({ path: 'backend/.env', override: false, quiet: true });

function repairDatabaseUrl(url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    new URL(url);
    return url;
  } catch {
    // fall through to repair
  }
  const m = url.match(/^(postgres(?:ql)?:\/\/)(.+)$/);
  if (!m) return url;
  const rest = m[2];
  const at = rest.lastIndexOf('@');
  if (at === -1) return url;
  const userinfo = rest.slice(0, at);
  const hostPart = rest.slice(at + 1);
  const colon = userinfo.indexOf(':');
  if (colon === -1) return url;
  const user = userinfo.slice(0, colon);
  const pass = userinfo.slice(colon + 1);
  return `${m[1]}${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${hostPart}`;
}

export default definePrismaConfig({
  skills: {
    agents: ["claude", "cursor", "agents", "devin", "opencode"],
  },
  orm: ormConfig({
    contract: {
      path: './backend/src/prisma/contract.prisma',
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    db: { connection: repairDatabaseUrl(process.env['DATABASE_URL']) },
    migrations: {
      dir: './backend/prisma/migrations',
    },
  }),
});
