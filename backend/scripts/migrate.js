import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { verifyExpectedDatabase } from './database-preflight.js';

if (!process.env.DATABASE_URL?.trim()) {
  console.error('DATABASE_URL is missing. No migration was run. Configure backend/.env locally first.');
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const databaseName = await verifyExpectedDatabase(prisma);
  console.log(`MySQL connection verified for ${databaseName}; applying committed Prisma migrations.`);
} catch (error) {
  if (error?.code === 'UNEXPECTED_DATABASE') {
    console.error('The connection selected a database other than empowering_workforce. No migration was run.');
  } else {
    const code = typeof error?.code === 'string' ? ` (Prisma code ${error.code})` : '';
    console.error(`MySQL connection check failed${code}. No migration was run. Verify MySQL and backend/.env; credentials were not displayed.`);
  }
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

if (process.exitCode !== 1) {
  const prismaCli = fileURLToPath(new URL('../node_modules/prisma/build/index.js', import.meta.url));
  const result = spawnSync(process.execPath, [
    prismaCli,
    'migrate',
    'deploy',
    '--schema',
    'prisma/schema.prisma',
  ], { cwd: process.cwd(), env: process.env, stdio: 'inherit' });

  if (result.error) {
    console.error('Could not start Prisma migrate deploy. Run the backend command from the project root with dependencies installed.');
    process.exitCode = 1;
  } else {
    process.exitCode = result.status ?? 1;
  }
}
