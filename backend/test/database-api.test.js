import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { signSession } from '../src/auth.js';
process.env.APP_JWT_SECRET = 'test-only-secret-with-more-than-32-characters';

const sampleJobRecord = {
  id: 'db-job-1',
  title: 'Database Analyst',
  company: 'Example Co',
  location: 'Remote',
  isSample: true,
  requiredSkills: [
    { skill: { name: 'SQL' } },
    { skill: { name: 'Python' } },
  ],
};

const sampleUserRecord = {
  id: 'db-user-1',
  displayName: 'Database Sample Candidate',
  isSample: true,
  skills: [
    { skill: { name: 'SQL' }, evidenceNote: 'Sample profile entry', selfReported: true },
  ],
};

function makePrisma(overrides = {}) {
  return {
    $queryRaw: async () => [{ 1: 1 }],
    job: {
      findMany: async () => [sampleJobRecord],
      findUnique: async ({ where }) => where.id === sampleJobRecord.id ? sampleJobRecord : null,
    },
    user: {
      findUnique: async ({ where }) => where.id === sampleUserRecord.id ? sampleUserRecord : null,
    },
    ...overrides,
  };
}

async function withServer(app, run) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('MySQL-configured API health verifies the database connection', async () => {
  await withServer(createApp({ prisma: makePrisma() }), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: 'ok',
      dataMode: 'MySQL database',
      databaseConnected: true,
    });
  });
});

test('jobs, user skills, and gap analysis use persistent Prisma query results', async () => {
  const prisma = makePrisma();
  const cookie = `ew_session=${signSession({ id: 'db-user-1' })}`;
  await withServer(createApp({ prisma }), async (baseUrl) => {
    const jobsResponse = await fetch(`${baseUrl}/api/jobs`);
    const jobs = await jobsResponse.json();
    assert.equal(jobsResponse.status, 200);
    assert.equal(jobs.source, 'database');
    assert.deepEqual(jobs.items[0].requiredSkills, ['SQL', 'Python']);

    const skillsResponse = await fetch(`${baseUrl}/api/users/db-user-1/skills`, { headers: { cookie } });
    const skills = await skillsResponse.json();
    assert.equal(skillsResponse.status, 200);
    assert.equal(skills.source, 'database');
    assert.equal(skills.skills[0].evidence, 'Sample profile entry');

    const analysisResponse = await fetch(`${baseUrl}/api/skill-gaps/analyze`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ userId: 'some-other-user', jobId: 'db-job-1' }),
    });
    const analysis = await analysisResponse.json();
    assert.equal(analysisResponse.status, 200);
    assert.equal(analysis.source, 'database');
    assert.deepEqual(analysis.matchedSkills, ['SQL']);
    assert.deepEqual(analysis.requirementsWithoutProfileEvidence, ['Python']);
    assert.equal(analysis.comparison.coveragePercentage, 50);
  });
});

test('Prisma connection failures return a safe JSON 503 without leaking details', async () => {
  const unavailablePrisma = makePrisma({
    job: {
      findMany: async () => {
        const error = new Error('private connection string must not be returned');
        error.code = 'P1001';
        throw error;
      },
    },
  });
  await withServer(createApp({ prisma: unavailablePrisma }), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/jobs`);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.error.code, 'database_unavailable');
    assert.doesNotMatch(JSON.stringify(body), /private connection string/);
  });
});

test('health reports a safe 503 when configured MySQL is unreachable', async () => {
  const unavailablePrisma = makePrisma({
    $queryRaw: async () => {
      const error = new Error('private connection string must not be returned');
      error.code = 'P1001';
      throw error;
    },
  });
  await withServer(createApp({ prisma: unavailablePrisma }), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.databaseConnected, false);
    assert.equal(body.error.code, 'database_unavailable');
    assert.doesNotMatch(JSON.stringify(body), /private connection string/);
  });
});
