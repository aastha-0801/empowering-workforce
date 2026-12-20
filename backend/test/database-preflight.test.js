import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyExpectedDatabase } from '../scripts/database-preflight.js';

test('database preflight accepts the expected MySQL schema', async () => {
  const prisma = { $queryRaw: async () => [{ databaseName: 'empowering_workforce' }] };
  assert.equal(await verifyExpectedDatabase(prisma), 'empowering_workforce');
});

test('database preflight rejects a different or missing schema', async () => {
  for (const rows of [[{ databaseName: 'other_database' }], [{ databaseName: null }], []]) {
    const prisma = { $queryRaw: async () => rows };
    await assert.rejects(verifyExpectedDatabase(prisma), { code: 'UNEXPECTED_DATABASE' });
  }
});
