import { useEffect, useState } from 'react';
import { useAuth, apiRequest } from './auth.jsx';

const SAMPLE_USER_ID = 'sample-user-1';

async function requestJson(path, options = {}) {
  const response = await fetch(path, options);
  let body = {};
  try {
    body = await response.json();
  } catch {
    // Keep the API error message below useful even if a server returns no JSON.
  }
  if (!response.ok) {
    throw new Error(body?.error?.message ?? `The request failed (${response.status}).`);
  }
  return body;
}

function normalizeSkill(value) {
  return value.trim().toLocaleLowerCase('en-IN');
}

export default function SkillGapAnalysis() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [profile, setProfile] = useState(null);
  const [dataSource, setDataSource] = useState('sample');
  const [selectedJobId, setSelectedJobId] = useState('job-hbspl-data-analyst-fresher');
  const [dataReady, setDataReady] = useState(false);
  const [dataError, setDataError] = useState('');
  const [result, setResult] = useState(null);
  const [analysisError, setAnalysisError] = useState('');
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      requestJson('/api/jobs'),
      user ? apiRequest('/api/profile').then(r => ({ source: 'database', user: r.user, skills: r.user.skills })) : requestJson(`/api/users/${SAMPLE_USER_ID}/skills`),
    ])
      .then(([jobsResponse, profileResponse]) => {
        if (!active) return;
        setJobs(jobsResponse.items ?? []);
        setProfile(profileResponse);
        setDataSource(jobsResponse.source ?? profileResponse.source ?? 'sample');
        if (jobsResponse.items?.length && !jobsResponse.items.some((job) => job.id === selectedJobId)) {
          setSelectedJobId(jobsResponse.items[0].id);
        }
        setDataReady(true);
      })
      .catch((error) => {
        if (active) setDataError(error.message || 'Could not load the job data from the API.');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!dataReady || !selectedJobId) return undefined;
    const controller = new AbortController();
    setLoadingAnalysis(true);
    setAnalysisError('');
    requestJson('/api/skill-gaps/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(user ? { jobId: selectedJobId } : { userId: SAMPLE_USER_ID, jobId: selectedJobId }),
      signal: controller.signal,
    })
      .then((response) => setResult(response))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setAnalysisError(error.message || 'Could not compare the selected posting.');
          setResult(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAnalysis(false);
      });
    return () => controller.abort();
  }, [dataReady, selectedJobId]);

  const matched = new Set((result?.matchedSkills ?? []).map(normalizeSkill));
  const evidenceBySkill = new Map((result?.userSkills ?? []).map((skill) => [normalizeSkill(skill.name), skill.evidence]));
  const matchedEvidenceByRequirement = new Map((result?.matchedSkillEvidence ?? []).map((item) => [normalizeSkill(item.requirement), item]));

  return <>
    <div className="pageheading">
      <span className="eyebrow">SKILL GAP ANALYSIS</span>
      <h1>Compare profile evidence with role needs</h1>
      <p>The API compares your saved skills when signed in, or clearly labeled sample skills otherwise. Missing evidence is not assumed to mean missing ability.</p>
    </div>
    <div className="inline-alert" role="note">
      {user ? 'Your authenticated profile and saved skills' : dataSource === 'database' ? 'MySQL-backed verified postings and demo profile' : 'Verified job postings and demo profile'} · transparent, exact-name rule comparison · no resume parsing or ML prediction.
    </div>

    {dataError && <div className="api-error" role="alert">
      <b>Could not connect to the jobs API.</b>
      <span>{dataError}</span>
      <small>Start the backend with <code>pnpm dev:api</code>, then reload this page.</small>
    </div>}

    {!dataError && <div className="two-col">
      <section className="card">
        <div className="cardhead">
          <div><span className="eyebrow">ROLE REQUIREMENTS</span><h3>{result?.job?.title ?? 'Choose a verified posting'}</h3></div>
          <select
            aria-label="Verified target posting"
            value={selectedJobId}
            onChange={(event) => setSelectedJobId(event.target.value)}
            disabled={!jobs.length}
          >
            {jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}
          </select>
        </div>
        <p className="muted">Job details are paraphrased from the source-linked postings. The unsigned-in learner profile is illustrative; the exact-name comparison is rule-based, not ML.</p>
        {result?.job?.sourceUrl && <p className="citation"><a href={result.job.sourceUrl} target="_blank" rel="noreferrer">Open original job posting</a> · Collected {String(result.job.dateCollected).slice(0, 10)}. Source reuse terms were not identified.</p>}
        {loadingAnalysis && <p className="api-status" aria-live="polite">Comparing saved skills…</p>}
        {analysisError && <div className="api-error compact" role="alert">{analysisError}</div>}
        {result && !loadingAnalysis && <>
          <div className="api-summary">
            <span>Rule-based evidence coverage</span>
            <b>{result.comparison.coveragePercentage}%</b>
            <small>{result.comparison.matchedCount} of {result.comparison.requiredSkillCount} required skills have matching profile evidence. This is not a person-level score.</small>
          </div>
          {result.requiredSkills.map((skill) => {
            const isMatched = matched.has(normalizeSkill(skill));
            const alternativeEvidence = matchedEvidenceByRequirement.get(normalizeSkill(skill));
            const matchedEvidence = evidenceBySkill.get(normalizeSkill(skill))
              ?? (alternativeEvidence ? `${alternativeEvidence.matchedSkill}${alternativeEvidence.evidence ? ` · ${alternativeEvidence.evidence}` : ''}` : 'Listed in profile');
            return <div className="skillline" key={skill}>
              <span className={isMatched ? 'check' : 'question'}>{isMatched ? '✓' : '?'}</span>
              <b>{skill}</b>
              <span className="evidence">{isMatched ? matchedEvidence : 'No profile evidence'}</span>
            </div>;
          })}
          <p className="api-method"><b>Method:</b> {result.method}. {result.interpretation}</p>
        </>}
        {!dataReady && !dataError && <p className="api-status" aria-live="polite">Loading roles and profile evidence…</p>}
      </section>

      <aside className="card explanation">
        <span className="eyebrow">PROFILE EVIDENCE</span>
        <h3>{profile?.user?.displayName ?? 'Sample candidate'}</h3>
        <p>{user ? 'These are skills saved to your account. They are self-reported and not verified qualifications.' : 'The sample user-skills endpoint provides illustrative entries, not a stored account.'}</p>
        <div className="evidence-list">
          {(profile?.skills ?? []).map((skill) => <div className="evidence-row" key={skill.name}>
            <b>{skill.name}</b><span>{skill.evidence}</span>
          </div>)}
        </div>
        <div className="note">An unlisted skill is treated only as “no evidence provided.” Ask the learner to confirm or add evidence before interpreting a gap.</div>
      </aside>
    </div>}
  </>;
}
