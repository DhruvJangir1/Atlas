// scripts/api-base.test.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const expected = process.env.EXPECTED_API_BASE_URL;
assert.ok(expected, 'EXPECTED_API_BASE_URL must be set to the Render backend service URL');

const bundleFiles = readdirSync('dist/assets').filter((name) => name.endsWith('.js'));
assert.ok(bundleFiles.length > 0, 'No built JS bundle found; run npm run build first');
const bundle = bundleFiles
  .map((name) => readFileSync(join('dist/assets', name), 'utf8'))
  .join('\n');

test('built frontend does not target localhost or a deploy hook', () => {
  assert.doesNotMatch(bundle, /localhost:\d+/);
  assert.doesNotMatch(bundle, /api\.render\.com\/deploy/);
});

test('built frontend targets the expected Render service URL', () => {
  assert.ok(bundle.includes(expected.replace(/\/$/, '')), `bundle does not contain ${expected}`);
});
