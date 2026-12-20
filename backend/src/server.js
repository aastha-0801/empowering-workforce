import 'dotenv/config';
import { createApp } from './app.js';
import { createPrismaClient } from './prisma.js';

const port = Number(process.env.API_PORT ?? 4001);
const host = process.env.HOST ?? '0.0.0.0';

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('API_PORT must be an integer between 1 and 65535.');
}

const prisma = createPrismaClient();
const server = createApp({ prisma }).listen(port, host, () => {
  const mode = prisma ? 'MySQL database mode' : 'in-memory sample mode';
  console.log(`Empowering Workforce API listening on ${host}:${port} (${mode})`);
});

server.on('error', (error) => {
  console.error('Unable to start the API server:', error.message);
  process.exitCode = 1;
});

async function shutdown() {
  server.close();
  if (prisma) await prisma.$disconnect();
}

process.once('SIGINT', () => { void shutdown(); });
process.once('SIGTERM', () => { void shutdown(); });
