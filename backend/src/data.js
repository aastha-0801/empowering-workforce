
export const SAMPLE_USER = Object.freeze({
  id: 'sample-user-1',
  displayName: 'Sample candidate',
  isSample: true,
  skills: Object.freeze([
    Object.freeze({ name: 'SQL', evidence: 'Sample profile entry' }),
    Object.freeze({ name: 'Excel', evidence: 'Sample profile entry' }),
    Object.freeze({ name: 'Communication', evidence: 'Sample profile entry' }),
  ]),
});

export const SAMPLE_JOBS = Object.freeze([
  Object.freeze({
    id: 'job-analyst',
    title: 'Junior Data Analyst',
    company: 'Northstar Analytics',
    location: 'Bengaluru · Hybrid',
    isSample: true,
    requiredSkills: Object.freeze(['SQL', 'Excel', 'Python', 'Data visualisation']),
  }),
  Object.freeze({
    id: 'job-frontend',
    title: 'Frontend Developer Trainee',
    company: 'PixelCraft Labs',
    location: 'Delhi NCR · On-site',
    isSample: true,
    requiredSkills: Object.freeze(['JavaScript', 'React', 'CSS']),
  }),
  Object.freeze({
    id: 'job-database',
    title: 'Database Developer Intern',
    company: 'CloudBridge Tech',
    location: 'Remote · India',
    isSample: true,
    requiredSkills: Object.freeze(['PostgreSQL', 'SQL', 'Data modelling']),
  }),
  Object.freeze({
    id: 'job-business',
    title: 'Business Development Associate',
    company: 'Elevate Digital',
    location: 'Noida · Hybrid',
    isSample: true,
    requiredSkills: Object.freeze(['Communication', 'CRM', 'Research']),
  }),
]);

export const VERIFIED_JOBS = Object.freeze([
  Object.freeze({
    id: 'job-hbspl-data-analyst-fresher',
    title: 'Data Analyst – Fresher',
    company: 'HBSPL',
    location: 'Bangalore, India (the posting also lists Bangalore and Chennai)',
    isSample: false,
    description: 'Collect, clean, organize, analyze, and interpret datasets; identify trends; create dashboards, visualizations, and reports; collaborate with business teams and communicate findings. Paraphrased from the employer posting.',
    experienceRequirements: 'Fresher (0–1 year); graduates and postgraduates are eligible.',
    sourceUrl: 'https://hbspl.in/jobs/data-analyst-fresher/',
    dateCollected: '2026-11-25',
    sourceRestrictions: 'No open data license identified. Public access does not itself grant republication rights. Recheck terms before redistribution.',
    requiredSkills: Object.freeze(['Excel', 'SQL', 'Data Visualization', 'Data Interpretation']),
    skillAlternatives: Object.freeze([Object.freeze(['Power BI', 'Tableau'])]),
    niceToHaveSkills: Object.freeze([]),
  }),
  Object.freeze({
    id: 'job-aiprise-frontend-software-engineer-i',
    title: 'Software Engineer I, Frontend (Bangalore, India)',
    company: 'AiPrise',
    location: 'Bengaluru, Karnataka, India (on-site)',
    isSample: false,
    description: 'Build and maintain a React-based customer onboarding experience with identity-document and camera flows; maintain web and mobile SDK integrations; improve reliability and performance; collaborate with product, design, and backend colleagues. Paraphrased from the posting.',
    experienceRequirements: '0–2 years building and shipping web products in production.',
    sourceUrl: 'https://jobs.ashbyhq.com/aiprise/4994f7fc-b974-420f-9823-32d6c493f5c2',
    dateCollected: '2026-11-25',
    sourceRestrictions: 'No open data or reuse license identified. Public access does not itself grant republication rights. Recheck terms before redistribution.',
    requiredSkills: Object.freeze(['JavaScript', 'TypeScript', 'React', 'HTML', 'CSS', 'Mobile-browser behavior and camera permissions', 'Data Structures and Algorithms']),
    skillAlternatives: Object.freeze([]),
    niceToHaveSkills: Object.freeze(['Flutter or React Native', 'SDK/library development', 'Camera/video/document scanning', 'Python or Node.js backend experience']),
  }),
]);

export function findSampleJob(jobId) {
  return SAMPLE_JOBS.find((job) => job.id === jobId)
    ?? VERIFIED_JOBS.find((job) => job.id === jobId);
}
