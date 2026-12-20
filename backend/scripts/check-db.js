import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { verifyExpectedDatabase } from './database-preflight.js';

if (!process.env.DATABASE_URL?.trim()) {
  console.error('DATABASE_URL is missing. Create backend/.env from the root .env.example and set it locally.');
  process.exitCode = 1;
} else {
  const prisma = new PrismaClient();
  try {
    const databaseName = await verifyExpectedDatabase(prisma);
    console.log(`MySQL connection verified and selected the expected database: ${databaseName}.`);
  } catch (error) {
    if (error?.code === 'UNEXPECTED_DATABASE') {
      console.error('The connection selected a database other than empowering_workforce. No changes were made.');
      process.exitCode = 1;
    } else {
    const code = typeof error?.code === 'string' ? ` (Prisma code ${error.code})` : '';
    console.error(`MySQL connection check failed${code}. Verify that MySQL is running, the database exists, and backend/.env is correct. Credentials were not displayed.`);
    process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}
