import { PrismaClient } from '@prisma/client';

export function createPrismaClient() {
  if (!process.env.DATABASE_URL?.trim()) return null;
  return new PrismaClient();
}
