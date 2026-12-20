import express from 'express';
import { AUTH_COOKIE, clearCookieOptions, cookieOptions, hashPassword, requireAuth, signSession, verifyPassword } from './auth.js';
import { SAMPLE_JOBS, SAMPLE_USER, findSampleJob } from './data.js';
import { compareSkills } from './skillGap.js';
console.log('UPDATED APP.JS LOADED');
const jobInclude = { requiredSkills: { include: { skill: true } } };

function serializeJob(job) {
  const links = job.requiredSkills ?? [];
  const alternativeGroups = new Map();

  for (const link of links) {
    if (link.alternativeGroup && link.requirementType !== 'nice_to_have') {
      const group = alternativeGroups.get(link.alternativeGroup) ?? [];
      group.push(link.skill.name);
      alternativeGroups.set(link.alternativeGroup, group);
    }
  }

  const skillAlternatives = [...alternativeGroups.values()].map((group) => group.sort());

  const requiredSkills = links
    .filter(({ requirementType, alternativeGroup }) =>
      (!requirementType || requirementType === 'required') && !alternativeGroup
    )
    .map(({ skill }) => skill.name);

  return {
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    isSample: job.isSample,
    description: job.description ?? null,
    experienceRequirements: job.experienceRequirements ?? null,
    sourceUrl: job.sourceUrl ?? null,
    dateCollected: job.dateCollected ?? null,
    sourceRestrictions: job.sourceRestrictions ?? null,
    requiredSkills: [...requiredSkills, ...skillAlternatives.map((group) => group.join(' or '))],
    skillAlternatives,
    niceToHaveSkills: links
      .filter(({ requirementType }) => requirementType === 'nice_to_have')
      .map(({ skill }) => skill.name),
  };
}
function serializeUser(user) {
  return {
    id: user.id,
    displayName: user.displayName,
    isSample: user.isSample,
    skills: (user.skills ?? []).map(({ skill, evidenceNote, selfReported }) => ({
      name: skill.name,
      evidence: evidenceNote ?? 'No evidence note provided',
      selfReported,
    })),
  };
}

function isPrismaError(error) {
  return (typeof error?.code === 'string' && error.code.startsWith('P'))
    || (typeof error?.name === 'string' && error.name.startsWith('Prisma'));
}

export function createApp({ prisma = null } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));
  app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin === 'http://localhost:3000') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  next();
});

  const unavailable = (res) => res.status(503).json({ error: { code: 'database_required', message: 'Account features require the configured MySQL database and current migrations.' } });
  const safeUser = (user) => ({ id: user.id, displayName: user.displayName, email: user.email, phone: user.phone, location: user.location, careerInterests: user.careerInterests, isSample: user.isSample, skills: (user.skills ?? []).map(({ id, skill, evidenceNote, selfReported }) => ({ id, skillId: skill.id, name: skill.name, evidence: evidenceNote ?? '', selfReported })) });
  const validEmail = (email) => typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const validText = (value, max = 100) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;
  const authUserInclude = { skills: { include: { skill: true } } };
  const dbError = (error) => { if (error?.code === 'P2002') return true; throw error; };

  app.post('/api/auth/register', async (req, res, next) => {
    try {
      if (!prisma) return unavailable(res);
      const { displayName, email, password } = req.body ?? {};
      if (!validText(displayName, 80) || !validEmail(email) || typeof password !== 'string' || password.length < 12 || password.length > 128) {
        return res.status(400).json({ error: { code: 'invalid_registration', message: 'Provide a name (1–80 characters), valid email, and password (12–128 characters).' } });
      }
      const normalizedEmail = email.trim().toLowerCase();
      const passwordHash = await hashPassword(password);
      try {
        const user = await prisma.user.create({ data: { displayName: displayName.trim(), email: normalizedEmail, passwordHash }, include: authUserInclude });
        res.cookie(AUTH_COOKIE, signSession(user), cookieOptions());
        return res.status(201).json({ user: safeUser(user) });
      } catch (error) { if (dbError(error)) return res.status(409).json({ error: { code: 'email_unavailable', message: 'Unable to create an account with those details.' } }); }
    } catch (error) { return next(error); }
  });
  app.post('/api/auth/login', async (req, res, next) => {
    try {
      if (!prisma) return unavailable(res);
      const { email, password } = req.body ?? {};
      if (!validEmail(email) || typeof password !== 'string' || password.length > 128) return res.status(400).json({ error: { code: 'invalid_credentials', message: 'Email or password is incorrect.' } });
      const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() }, include: authUserInclude });
      if (!user?.passwordHash || !await verifyPassword(password, user.passwordHash)) return res.status(401).json({ error: { code: 'invalid_credentials', message: 'Email or password is incorrect.' } });
      res.cookie(AUTH_COOKIE, signSession(user), cookieOptions());
      return res.json({ user: safeUser(user) });
    } catch (error) { return next(error); }
  });
  app.post('/api/auth/logout', (_req, res) => res.clearCookie(AUTH_COOKIE, clearCookieOptions()).json({ ok: true }));
  app.get('/api/auth/me', requireAuth, async (req, res, next) => {
    try { const user = await prisma?.user.findUnique({ where: { id: req.userId }, include: authUserInclude }); if (!user) return res.status(401).json({ error: { code: 'unauthorized', message: 'Please sign in to continue.' } }); return res.json({ user: safeUser(user) }); }
    catch (error) { return next(error); }
  });
  app.get('/api/profile', requireAuth, async (req, res, next) => {
    try { const user = await prisma?.user.findUnique({ where: { id: req.userId }, include: authUserInclude }); if (!user) return res.status(404).json({ error: { code: 'user_not_found', message: 'Profile not found.' } }); return res.json({ user: safeUser(user) }); }
    catch (error) { return next(error); }
  });
  app.patch('/api/profile', requireAuth, async (req, res, next) => {
    try {
      if (!prisma) return unavailable(res);
      const { displayName, phone, location, careerInterests } = req.body ?? {};
      if (!validText(displayName, 80) || ![phone, location, careerInterests].every((v) => v === undefined || (typeof v === 'string' && v.trim().length <= 120))) return res.status(400).json({ error: { code: 'invalid_profile', message: 'Name is required (up to 80 characters); optional profile fields must be at most 120 characters.' } });
      const data = { displayName: displayName.trim() };
      for (const key of ['phone', 'location', 'careerInterests']) if (req.body[key] !== undefined) data[key] = req.body[key].trim() || null;
      const user = await prisma.user.update({ where: { id: req.userId }, data, include: authUserInclude });
      return res.json({ user: safeUser(user) });
    } catch (error) { return next(error); }
  });
  app.post('/api/profile/skills', requireAuth, async (req, res, next) => {
    try {
      if (!prisma) return unavailable(res);
      const { name, evidence, selfReported = true } = req.body ?? {};
      if (!validText(name, 80) || (evidence !== undefined && (typeof evidence !== 'string' || evidence.length > 500)) || typeof selfReported !== 'boolean') return res.status(400).json({ error: { code: 'invalid_skill', message: 'Provide a skill name (1–80 characters), optional evidence up to 500 characters, and a boolean selfReported value.' } });
      const skill = await prisma.skill.upsert({ where: { name: name.trim() }, update: {}, create: { name: name.trim() } });
      const link = await prisma.userSkill.upsert({ where: { userId_skillId: { userId: req.userId, skillId: skill.id } }, update: { evidenceNote: evidence?.trim() || null, selfReported }, create: { userId: req.userId, skillId: skill.id, evidenceNote: evidence?.trim() || null, selfReported }, include: { skill: true } });
      return res.status(201).json({ skill: { id: link.id, skillId: skill.id, name: skill.name, evidence: link.evidenceNote ?? '', selfReported: link.selfReported } });
    } catch (error) { return next(error); }
  });
  app.patch('/api/profile/skills/:skillId', requireAuth, async (req, res, next) => {
    try {
      if (!prisma) return unavailable(res);
      const { name, evidence, selfReported } = req.body ?? {};
      if ((name !== undefined && !validText(name, 80)) || (evidence !== undefined && (typeof evidence !== 'string' || evidence.length > 500)) || (selfReported !== undefined && typeof selfReported !== 'boolean')) return res.status(400).json({ error: { code: 'invalid_skill', message: 'Check the skill name, evidence (up to 500 characters), and selfReported value.' } });
      const current = await prisma.userSkill.findFirst({ where: { id: req.params.skillId, userId: req.userId } });
      if (!current) return res.status(404).json({ error: { code: 'skill_not_found', message: 'Skill not found in this profile.' } });
      const skill = name === undefined ? null : await prisma.skill.upsert({ where: { name: name.trim() }, update: {}, create: { name: name.trim() } });
      const link = await prisma.userSkill.update({ where: { id: current.id }, data: { ...(skill ? { skillId: skill.id } : {}), ...(evidence !== undefined ? { evidenceNote: evidence.trim() || null } : {}), ...(selfReported !== undefined ? { selfReported } : {}) }, include: { skill: true } });
      return res.json({ skill: { id: link.id, skillId: link.skill.id, name: link.skill.name, evidence: link.evidenceNote ?? '', selfReported: link.selfReported } });
    } catch (error) { return next(error); }
  });
  app.delete('/api/profile/skills/:skillId', requireAuth, async (req, res, next) => {
    try {
      if (!prisma) return unavailable(res);
      const result = await prisma.userSkill.deleteMany({ where: { id: req.params.skillId, userId: req.userId } });
      if (!result.count) return res.status(404).json({ error: { code: 'skill_not_found', message: 'Skill not found in this profile.' } });
      return res.status(204).end();
    } catch (error) { return next(error); }
  });

  app.get('/api/health', async (_req, res) => {
    if (!prisma) {
      return res.json({ status: 'ok', dataMode: 'in-memory sample data', databaseConnected: false });
    }
    try {
      await prisma.$queryRaw`SELECT 1`;
      return res.json({ status: 'ok', dataMode: 'MySQL database', databaseConnected: true });
    } catch {
      return res.status(503).json({
        status: 'error',
        dataMode: 'MySQL database',
        databaseConnected: false,
        error: { code: 'database_unavailable', message: 'MySQL is configured but could not be reached. Check the local MySQL service and backend/.env.' },
      });
    }
  });

  app.get('/api/jobs', async (_req, res) => {
    if (!prisma) return res.json({ source: 'sample', items: SAMPLE_JOBS });
    const jobs = await prisma.job.findMany({ include: jobInclude, orderBy: { createdAt: 'asc' } });
    return res.json({ source: 'database', items: jobs.map(serializeJob) });
  });
console.log('REGISTERING JOB ROUTE');
  app.get('/api/jobs/:jobId', async (req, res) => {
    if (!prisma) {
      const job = findSampleJob(req.params.jobId);
      if (!job) {
        return res.status(404).json({ error: { code: 'job_not_found', message: 'No sample job exists with that id.' } });
      }
      return res.json({ source: 'sample', item: job });
    }

    const job = await prisma.job.findUnique({ where: { id: req.params.jobId }, include: jobInclude });
    if (!job) {
      return res.status(404).json({ error: { code: 'job_not_found', message: 'No job exists with that id.' } });
    }
    return res.json({ source: 'database', item: serializeJob(job) });
  });

// Saved jobs: list jobs saved by the signed-in user
app.get('/api/saved-jobs', requireAuth, async (req, res, next) => {
  try {
    const savedRows = await prisma.savedJob.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
    });

    const jobIds = savedRows.map((row) => row.jobId);

    if (jobIds.length === 0) {
      return res.json({ source: 'database', items: [] });
    }

    const jobs = await prisma.job.findMany({
      where: { id: { in: jobIds } },
      include: jobInclude,
    });

    const jobsById = new Map(jobs.map((job) => [job.id, job]));

    const items = jobIds
      .map((id) => jobsById.get(id))
      .filter(Boolean)
      .map(serializeJob);

    return res.json({ source: 'database', items });
  } catch (error) {
    return next(error);
  }
});

// Save a job for the signed-in user
app.post('/api/saved-jobs', requireAuth, async (req, res, next) => {
  try {
    const jobId = typeof req.body?.jobId === 'string'
      ? req.body.jobId.trim()
      : '';

    if (!jobId) {
      return res.status(400).json({
        error: { code: 'invalid_job_id', message: 'A valid job ID is required.' },
      });
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });

    if (!job || job.isSample) {
      return res.status(404).json({
        error: { code: 'job_not_found', message: 'This public job was not found.' },
      });
    }

    await prisma.savedJob.upsert({
      where: {
        userId_jobId: {
          userId: req.userId,
          jobId,
        },
      },
      update: {},
      create: {
        userId: req.userId,
        jobId,
      },
    });

    return res.status(201).json({ saved: true, jobId });
  } catch (error) {
    return next(error);
  }
});

// Remove a saved job
app.delete('/api/saved-jobs/:jobId', requireAuth, async (req, res, next) => {
  try {
    await prisma.savedJob.deleteMany({
      where: {
        userId: req.userId,
        jobId: req.params.jobId,
      },
    });

    return res.json({ saved: false, jobId: req.params.jobId });
  } catch (error) {
    return next(error);
  }
});

  
app.get('/api/users/:userId/skills', async (req, res) => {
  // Allow public access only to the predefined sample profile.
  if (req.params.userId === SAMPLE_USER.id) {
    return res.json({
      source: 'sample',
      user: {
        id: SAMPLE_USER.id,
        displayName: SAMPLE_USER.displayName,
        isSample: true,
      },
      skills: SAMPLE_USER.skills,
    });
  }

  // All other profiles require authentication.
  if (prisma) {
    try {
      const token = req.headers.cookie
        ?.split(';')
        .map(v => v.trim())
        .find(v => v.startsWith(`${AUTH_COOKIE}=`))
        ?.slice(AUTH_COOKIE.length + 1);

      const userId = token
        ? (await import('./auth.js')).verifySession(decodeURIComponent(token))
        : null;

      if (!userId || userId !== req.params.userId) {
        return res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'Please sign in to view this profile.',
          },
        });
      }
    } catch {
      return res.status(401).json({
        error: {
          code: 'unauthorized',
          message: 'Please sign in to view this profile.',
        },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.params.userId },
      include: { skills: { include: { skill: true } } },
    });

    if (!user) {
      return res.status(404).json({
        error: {
          code: 'user_not_found',
          message: 'No user exists with that id.',
        },
      });
    }

    const serialized = serializeUser(user);

    return res.json({
      source: 'database',
      user: {
        id: serialized.id,
        displayName: serialized.displayName,
        isSample: serialized.isSample,
      },
      skills: serialized.skills,
    });
  }

  return res.status(404).json({
    error: {
      code: 'user_not_found',
      message: 'No sample user exists with that id.',
    },
  });
});


 

 
app.post('/api/skill-gaps/analyze', async (req, res) => {
  const { userId: submittedUserId, jobId } = req.body ?? {};

  if (typeof jobId !== 'string' || !jobId.trim()) {
    return res.status(400).json({
      error: {
        code: 'invalid_request',
        message: 'Provide a non-empty jobId.',
      },
    });
  }

  // Sample mode without a database
  if (!prisma) {
    if (submittedUserId !== SAMPLE_USER.id) {
      return res.status(404).json({
        error: {
          code: 'user_not_found',
          message: 'No sample user exists with that id.',
        },
      });
    }

    const job = findSampleJob(jobId.trim());

    if (!job) {
      return res.status(404).json({
        error: {
          code: 'job_not_found',
          message: 'No sample job exists with that id.',
        },
      });
    }

    return res.json({
      source: 'sample',
      user: {
        id: SAMPLE_USER.id,
        displayName: SAMPLE_USER.displayName,
        isSample: true,
      },
      job: { id: job.id, title: job.title, isSample: true },
      requiredSkills: job.requiredSkills,
      userSkills: SAMPLE_USER.skills,
      ...compareSkills(SAMPLE_USER.skills, job.requiredSkills, job.skillAlternatives ?? []),
    });
  }

  // Check whether the visitor is signed in
  let authenticatedUserId = null;

  try {
    const token = req.headers.cookie
      ?.split(';')
      .map(v => v.trim())
      .find(v => v.startsWith(`${AUTH_COOKIE}=`))
      ?.slice(AUTH_COOKIE.length + 1);

    authenticatedUserId = token
      ? (await import('./auth.js')).verifySession(decodeURIComponent(token))
      : null;
  } catch {
    authenticatedUserId = null;
  }

  // Allow guests to access only the sample profile
  if (!authenticatedUserId) {
    if (submittedUserId !== SAMPLE_USER.id) {
      return res.status(401).json({
        error: {
          code: 'unauthorized',
          message: 'Please sign in to analyse your saved skills.',
        },
      });
    }

    const job = await prisma.job.findUnique({
      where: { id: jobId.trim() },
      include: jobInclude,
    });

    if (!job) {
      return res.status(404).json({
        error: {
          code: 'job_not_found',
          message: 'No sample job exists with that id.',
        },
      });
    }

    const serializedJob = serializeJob(job);

    return res.json({
      source: 'database',
      user: {
        id: SAMPLE_USER.id,
        displayName: SAMPLE_USER.displayName,
        isSample: true,
      },
      job: {
        id: serializedJob.id,
        title: serializedJob.title,
        isSample: true,
      },
      requiredSkills: serializedJob.requiredSkills,
      userSkills: SAMPLE_USER.skills,
      ...compareSkills(SAMPLE_USER.skills, serializedJob.requiredSkills, serializedJob.skillAlternatives ?? []),
    });
  }

  // Signed-in users use their own saved skills
  const [user, job] = await Promise.all([
    prisma.user.findUnique({
      where: { id: authenticatedUserId },
      include: { skills: { include: { skill: true } } },
    }),
    prisma.job.findUnique({
      where: { id: jobId.trim() },
      include: jobInclude,
    }),
  ]);

  if (!user) {
    return res.status(404).json({
      error: {
        code: 'user_not_found',
        message: 'No user exists with that id.',
      },
    });
  }

  if (!job) {
    return res.status(404).json({
      error: {
        code: 'job_not_found',
        message: 'No job exists with that id.',
      },
    });
  }

  const serializedUser = serializeUser(user);
  const serializedJob = serializeJob(job);

  return res.json({
    source: 'database',
    user: {
      id: serializedUser.id,
      displayName: serializedUser.displayName,
      isSample: serializedUser.isSample,
    },
    job: {
      id: serializedJob.id,
      title: serializedJob.title,
      isSample: serializedJob.isSample,
    },
    requiredSkills: serializedJob.requiredSkills,
    userSkills: serializedUser.skills,
    ...compareSkills(serializedUser.skills, serializedJob.requiredSkills, serializedJob.skillAlternatives ?? []),
  });
});

console.log('REGISTERING API 404');
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'api_route_not_found', message: 'API route not found.' } });
  });

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'Route not found.' } });
  });

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'invalid_json', message: 'Request body must contain valid JSON.' } });
    }
    if (error?.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'payload_too_large', message: 'Request body exceeds the 32 KB limit.' } });
    }
    if (isPrismaError(error)) {
      return res.status(503).json({
        error: {
          code: 'database_unavailable',
          message: 'The database request failed. Check MySQL, DATABASE_URL, and whether migrations have been applied.',
        },
      });
    }
    return res.status(500).json({ error: { code: 'internal_error', message: 'An unexpected server error occurred.' } });
  });

  return app;
}
