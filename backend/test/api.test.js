import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { compareSkills } from '../src/skillGap.js';

let server;
let baseUrl;

before(async () => {
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('health describes sample-only mode and no database connection', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'ok',
    dataMode: 'in-memory sample data',
    databaseConnected: false,
  });
});

test('jobs endpoint returns clearly marked sample listings', async () => {
  const response = await fetch(`${baseUrl}/api/jobs`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.source, 'sample');
  assert.equal(body.items.length, 4);
  assert.ok(body.items.every((job) => job.isSample));
});

test('user skills endpoint returns sample evidence only', async () => {
  const response = await fetch(`${baseUrl}/api/users/sample-user-1/skills`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.source, 'sample');
  assert.equal(body.user.isSample, true);
  assert.deepEqual(body.skills.map((skill) => skill.name), ['SQL', 'Excel', 'Communication']);
});

test('skill gap endpoint returns transparent rule-based comparison, not an ML score', async () => {
  const response = await fetch(`${baseUrl}/api/skill-gaps/analyze`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ userId: 'sample-user-1', jobId: 'job-analyst' }),
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.source, 'sample');
  assert.equal(body.method, 'Trimmed, case-insensitive exact skill-name comparison');
  assert.deepEqual(body.matchedSkills, ['SQL', 'Excel']);
  assert.deepEqual(body.requirementsWithoutProfileEvidence, ['Python', 'Data visualisation']);
  assert.equal(body.comparison.coveragePercentage, 50);
  assert.match(body.interpretation, /not proof that the person lacks/i);
  assert.match(body.interpretation, /not an ML prediction/i);
});

test('comparison is whitespace-trimmed and case-insensitive', () => {
  const result = compareSkills([{ name: ' javascript ' }], ['JavaScript', 'React']);
  assert.deepEqual(result.matchedSkills, ['JavaScript']);
  assert.deepEqual(result.requirementsWithoutProfileEvidence, ['React']);
  assert.equal(result.comparison.coveragePercentage, 50);
});

test('malformed analysis input returns a useful 400 error', async () => {
  const response = await fetch(`${baseUrl}/api/skill-gaps/analyze`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ userId: 'sample-user-1' }),
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'invalid_request');
});

test('unknown sample ids return 404 errors', async () => {
  const response = await fetch(`${baseUrl}/api/users/not-a-sample-user/skills`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, 'user_not_found');
});

test('malformed JSON returns a safe 400 error', async () => {
  const response = await fetch(`${baseUrl}/api/skill-gaps/analyze`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{not valid json',
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'invalid_json');
});

test('unknown API routes return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/not-a-route`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, 'api_route_not_found');
});
