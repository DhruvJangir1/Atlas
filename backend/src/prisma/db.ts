import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

import type { Contract } from './contract';

const contractJson = require('./contract.json') as unknown;

export const contract = contractFromJson<Contract>(contractJson as Contract);
export const db = postgres({
  contract,
  url: process.env['DATABASE_URL'],
});
