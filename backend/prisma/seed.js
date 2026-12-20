import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { VERIFIED_JOBS, SAMPLE_USER } from '../src/data.js';
import { verifyExpectedDatabase } from '../scripts/database-preflight.js';

if (!process.env.DATABASE_URL?.trim()) {
  console.error('DATABASE_URL is missing. No sample records were written. Configure backend/.env locally first.');
  process.exit(1);
}

const prisma = new PrismaClient();

async function createIfMissing(model, where, data) {
  const existing = await model.findUnique({ where });
  if (existing) return false;
  await model.create({ data });
  return true;
}

try {
  await verifyExpectedDatabase(prisma);

  await createIfMissing(prisma.user, { id: SAMPLE_USER.id }, {
    id: SAMPLE_USER.id,
    displayName: SAMPLE_USER.displayName,
    isSample: true,
  });

  for (const { name, evidence } of SAMPLE_USER.skills) {
    await createIfMissing(prisma.skill, { name }, { name });
    const skill = await prisma.skill.findUnique({ where: { name } });
    await createIfMissing(prisma.userSkill, {
      userId_skillId: { userId: SAMPLE_USER.id, skillId: skill.id },
    }, {
      userId: SAMPLE_USER.id,
      skillId: skill.id,
      evidenceNote: evidence,
      selfReported: true,
    });
  }

  for (const verifiedJob of VERIFIED_JOBS) {
    await createIfMissing(prisma.job, { id: verifiedJob.id }, {
      id: verifiedJob.id,
      title: verifiedJob.title,
      company: verifiedJob.company,
      location: verifiedJob.location,
      description: verifiedJob.description,
      experienceRequirements: verifiedJob.experienceRequirements,
      sourceUrl: verifiedJob.sourceUrl,
      dateCollected: new Date(`${verifiedJob.dateCollected}T00:00:00.000Z`),
      sourceRestrictions: verifiedJob.sourceRestrictions,
      isSample: false,
    });

    for (const { name, requirementType, alternativeGroup } of [
      ...verifiedJob.requiredSkills.map((name) => ({ name, requirementType: 'required', alternativeGroup: null })),
      ...verifiedJob.skillAlternatives.flatMap((group, index) => group.map((name) => ({ name, requirementType: 'required', alternativeGroup: `alternative-${index + 1}` }))),
      ...verifiedJob.niceToHaveSkills.map((name) => ({ name, requirementType: 'nice_to_have', alternativeGroup: null })),
    ]) {
      await createIfMissing(prisma.skill, { name }, { name });
      const skill = await prisma.skill.findUnique({ where: { name } });
      await createIfMissing(prisma.jobSkill, {
        jobId_skillId: { jobId: verifiedJob.id, skillId: skill.id },
      }, {
        jobId: verifiedJob.id,
        skillId: skill.id,
        importance: 1,
        requirementType,
        alternativeGroup,
      });
    }
  }

  console.log('Sample profile and verified job postings are present. Existing records were left unchanged.');
} catch (error) {
  if (error?.code === 'UNEXPECTED_DATABASE') {
    console.error('The connection selected a database other than empowering_workforce. No sample data was written.');
  } else {
    const code = typeof error?.code === 'string' ? ` (Prisma code ${error.code})` : '';
    console.error(`Sample seed did not complete${code}. Check that MySQL is reachable and migrations have been applied. Credentials were not displayed.`);
  }
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
