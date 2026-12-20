const EXPECTED_DATABASE = 'empowering_workforce';

export async function verifyExpectedDatabase(prisma) {
  const rows = await prisma.$queryRaw`SELECT DATABASE() AS databaseName`;
  if (rows?.[0]?.databaseName !== EXPECTED_DATABASE) {
    const error = new Error('The selected database does not match the expected project database.');
    error.code = 'UNEXPECTED_DATABASE';
    throw error;
  }
  return EXPECTED_DATABASE;
}
