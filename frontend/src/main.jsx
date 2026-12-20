import React,{useState,useEffect} from 'react';
import{createRoot}from'react-dom/client';
import{Activity,ArrowDownRight,ArrowRight,Bookmark,BriefcaseBusiness,ChevronDown,Compass,FileText,GraduationCap,LayoutDashboard,Menu,Search,ShieldCheck,Sparkles,Target,UserRound,Waypoints,X}from'lucide-react';
import'./styles.css';
import SkillGapAnalysis from './SkillGapAnalysis.jsx';
import { AuthPage, AuthProvider, ProfilePage, useAuth, apiRequest } from './auth.jsx';
const jobs=[{title:'Junior Data Analyst',company:'Northstar Analytics',place:'Bengaluru · Hybrid',skills:['SQL','Excel','Python'],type:'Full-time',salary:'₹4–7 LPA'},{title:'Frontend Developer Trainee',company:'PixelCraft Labs',place:'Delhi NCR · On-site',skills:['JavaScript','React','CSS'],type:'Full-time',salary:'₹3–5 LPA'},{title:'Database Developer Intern',company:'CloudBridge Tech',place:'Remote · India',skills:['PostgreSQL','SQL','Data modelling'],type:'Internship',salary:'₹15–25k / month'},{title:'Business Development Associate',company:'Elevate Digital',place:'Noida · Hybrid',skills:['Communication','CRM','Research'],type:'Full-time',salary:'₹3.5–6 LPA'}];
const paths=[{title:'Python for Data Analysis',meta:'Beginner · 4 weeks · Sample resource',skills:['Python','Data analysis'],why:'Illustrative resource concept for a target-role skill gap.'},{title:'Data Visualisation Fundamentals',meta:'Beginner · 3 weeks · Sample resource',skills:['Data visualisation','Charts'],why:'Illustrative resource concept; no course provider is linked.'},{title:'SQL Query Practice',meta:'Intermediate · 2 weeks · Sample resource',skills:['SQL'],why:'Practice idea shown as sample content, not a verified course.'}];
const nav=[['Dashboard','/',LayoutDashboard],['Resume Analysis','/resume-analysis',FileText],['Job Explorer','/jobs',Compass],['Skill Gap Analysis','/skill-gaps',Target],['Mismatch Framework','/mismatch',Waypoints],['Learning Pathways','/learning-paths',GraduationCap],['User Profile','/profile',UserRound],['Saved Jobs','/saved-jobs',Bookmark],['Sign in','/login',UserRound],['Create account','/register',UserRound]];
function App(){const auth=useAuth();const [dbJobs, setDbJobs] = useState([]);

useEffect(() => {
  fetch('http://localhost:4001/api/jobs')
    .then(response => response.json())
    .then(data => {
      if (data.source === 'database' && Array.isArray(data.items)) {
        setDbJobs(data.items.map(job => ({
          ...job,
          place: job.location,
          skills: job.requiredSkills ?? [],
          type: job.isSample ? 'Sample listing' : 'Verified public posting',
          salary: 'Not specified'
        })));
      }
    })
    .catch(error => console.error('Jobs API error:', error));
}, []);const[path,setPath]=useState(location.pathname),[query,setQuery]=useState(''),[saved,setSaved]=useState([]),[menu,setMenu]=useState(false);
useEffect(() => {
  if (!auth.ready) return;

  if (!auth.user) {
    setSaved([]);
    return;
  }

  let active = true;

  apiRequest('/api/saved-jobs')
    .then(data => {
      if (active) {
        setSaved((data.items || []).map(job => job.id));
      }
    })
    .catch(error => console.error('Saved jobs API error:', error));

  return () => {
    active = false;
  };
}, [auth.ready, auth.user?.id]);
const go=p=>{history.pushState({},'',p);setPath(p);setMenu(false)};onpopstate=()=>setPath(location.pathname);const page=nav.find(n=>n[1]===path)?.[0]||'Dashboard';const filtered=dbJobs.filter(j=>!j.isSample&&(j.title+j.company+j.skills.join(' ')).toLowerCase().includes(query.toLowerCase()));return <div className="app"><aside className={menu?'sidebar show':'sidebar'}><div className="brand"><span className="brandmark"><Waypoints size={22}/></span><span><b>Empowering</b><small>WORKFORCE 2.0</small></span><button className="close" onClick={()=>setMenu(false)}><X/></button></div><p className="navcaption">CAREER WORKSPACE</p>{nav.map(([n,p,I])=><button key={p} className={'navitem '+(page===n?'active':'')} onClick={()=>go(p)}><I size={17}/>{n}{n==='Saved Jobs'&&saved.length>0&&<i>{saved.length}</i>}</button>)}<div className="sidebar-note"><ShieldCheck size={17}/><b>Research prototype</b><p>Demo content is labeled. No trained ML prediction is presented.</p></div><div className="credit"><span className="avatar">AB</span><div><b>Aastha Bounthiyal</b><small>with Divyanshi Rawat</small></div></div></aside>{menu&&<button className="scrim" onClick={()=>setMenu(false)} aria-label="Close navigation"/>}<main><header className="topbar"><button className="hamb" onClick={()=>setMenu(true)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><span className="sample-pill"><i/> Sample workspace</span><button className="profile-chip" onClick={()=>go(auth.user?'/profile':'/login')}><span>{(auth.user?.displayName||'AB').slice(0,2).toUpperCase()}</span> {auth.user?.displayName||'Sign in'} <ChevronDown size={15}/></button></div></header><div className="content"><div className="statusline"><span className="eyebrow">EMPOWERING WORKFORCE · ACADEMIC PROTOTYPE</span><span className="tag">Sample + Public Postings</span></div>{path==='/'?<Dashboard go={go} saved={saved} toggle={toggle} jobs={dbJobs.filter(j=>!j.isSample)}/>:path==='/jobs'?<Jobs query={query} setQuery={setQuery} jobs={filtered} saved={saved} toggle={toggle}/>:path==='/skill-gaps'?<SkillGapAnalysis/>:path==='/mismatch'?<Mismatch/>:path==='/learning-paths'?<Learning/>:path==='/profile'?<ProfilePage/>:path==='/login'?<AuthPage mode="login" go={go}/>:path==='/register'?<AuthPage mode="register" go={go}/>:path==='/saved-jobs'?<Saved saved={dbJobs.filter(j=>saved.includes(j.id))} toggle={toggle} go={go}/>:<Resume/>}<footer className="footer"><span>Empowering Workforce 2.0 · Academic prototype</span><span>Contributors: Aastha Bounthiyal · Divyanshi Rawat</span></footer></div></main></div>;
async function toggle(job) {
  if (!auth.user) {
    go('/login');
    return;
  }

  const alreadySaved = saved.includes(job.id);

  try {
    if (alreadySaved) {
      await apiRequest(`/api/saved-jobs/${encodeURIComponent(job.id)}`, {
        method: 'DELETE',
      });
      setSaved(current => current.filter(id => id !== job.id));
    } else {
      await apiRequest('/api/saved-jobs', {
        method: 'POST',
        body: JSON.stringify({ jobId: job.id }),
      });
      setSaved(current => [...current, job.id]);
    }
  } catch (error) {
    console.error('Save job error:', error);
    window.alert(error.message);
  }
}
}
function Dashboard({go,saved,toggle,jobs}) {return <><section className="hero"><div><span className="hero-over">CAREER CLARITY, ONE STEP AT A TIME</span><h1>Build toward a role<br/><em>that fits your skills.</em></h1><p>Explore roles, understand the evidence in your profile, and plan practical learning steps. Explore job opportunities from the connected job database and review skill evidence transparently.</p><div className="hero-actions"><button className="primary" onClick={()=>go('/skill-gaps')}>Review skill evidence <ArrowRight size={16}/></button><button className="secondary" onClick={()=>go('/jobs')}>Explore all jobs</button></div></div><div className="hero-art"><div className="orbit orbit1"/><div className="orbit orbit2"/><span className="orb-center"><Sparkles size={27}/></span><span className="orbit-label l1">Skills</span><span className="orbit-label l2">Target role</span><span className="orbit-label l3">Learning</span></div><div className="hero-foot">A transparent workflow · No hiring guarantees</div></section><div className="page-title"><div><span className="eyebrow">YOUR OVERVIEW</span><h2>Career workspace</h2></div><span className="sample-label">Live job database overview</span></div><section className="metric-grid"><Metric icon={<BriefcaseBusiness/>} label="Job opportunities" value={jobs.length.toString().padStart(2,'0')} note="Available database listings"/><Metric icon={<Target/>} label="Skill evidence" value="—" note="View Skill Gap Analysis for details"/><Metric icon={<GraduationCap/>} label="Learning concepts" value="—" note="Illustrative ideas, not verified courses"/><Metric icon={<Bookmark/>} label="Saved jobs" value={saved.length.toString().padStart(2,'0')} note="Stored in your account"/></section><section className="split"><div className="card"><div className="cardhead"><div><span className="eyebrow">EXPLORE</span><h3>Latest job opportunities</h3></div><button className="textbtn" onClick={()=>go('/jobs')}>All jobs <ArrowRight size={15}/></button></div>{jobs.slice(0,3).map(j=><Job key={j.title} job={j} saved={saved.includes(j.id)} toggle={toggle}/>)}</div><div className="card evidence-card"><div className="cardhead"><div><span className="eyebrow">EVIDENCE BEFORE SCORES</span><h3>Profile snapshot</h3></div><span className="soft-icon"><Activity/></span></div><p className="muted">Your saved profile details and skill evidence can be reviewed here.</p>
<div className="target-row"><span>Profile status</span><b>View your profile</b></div>
<div className="evidence-row"><span>Skill evidence</span><b>Not shown on dashboard</b></div>
<div className="evidence-row"><span>Target role</span><b>Not confirmed</b></div><div className="note">“No evidence provided” does not mean a person lacks that skill.</div><button className="outline full" onClick={()=>go('/skill-gaps')}>View evidence details <ArrowRight size={15}/></button></div></section><section className="bottom-promo"><div><span className="eyebrow">THE PROPOSED METHOD</span><h3>From skill evidence to a learning next step</h3><p>Normalize skills → compare role requirements → explain gaps → rank relevant learning resources.</p></div><button className="secondary" onClick={()=>go('/mismatch')}>View framework preview <ArrowRight size={15}/></button></section></>}
function Metric({icon,label,value,note}){return <div className="metric"><span className="metricicon">{icon}</span><span className="metriclabel">{label}</span><b>{value}</b><small>{note}</small></div>}
function Jobs({query,setQuery,jobs,saved,toggle}){return <><Heading eyebrow="JOB EXPLORER" title="Explore job opportunities" desc="Explore public job postings and illustrative sample listings. Check the original source for current availability."/><div className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search job title, company or skill"/><span>{jobs.length} listings</span></div><div className="notice"><i/> Listings include verified public postings and illustrative sample jobs. Check the employer source for current availability.</div><div className="card list-card">{jobs.map(j=><Job key={j.title} job={j} saved={saved.includes(j.id)} toggle={toggle}/>)}</div>{jobs.length===0&&<div className="empty">No sample roles match that search. Try another keyword.</div>}</>}
function Job({job,saved,toggle}){return <article className="job"><div className="company-mark">{job.company.slice(0,1)}</div><div className="jobmain"><div className="jobtitle"><h3>{job.title}</h3>{job.isSample
  ? <span className="sample-mini">SAMPLE</span>
  : <span className="sample-mini">PUBLIC POSTING</span>}</div><p>{job.company} <span>·</span> {job.place}</p><div className="job-meta"><span>{job.type}</span><span>{job.salary}</span></div><div className="skill-tags">{job.skills.map(x=><i key={x}>{x}</i>)}</div></div><button className={'save '+(saved?'is-saved':'')} onClick={()=>toggle(job)} aria-label={saved?'Unsave job':'Save job'}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button></article>}
function Heading({eyebrow,title,desc}){return <div className="pageheading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{desc}</p></div>}
function Mismatch(){return <><Heading eyebrow="MISMATCH PREDICTION" title="Proposed framework preview" desc="A future service may estimate profile-to-role alignment after validated data, model code, and evaluation are available."/><div className="framework-banner"><span className="framework-icon"><Waypoints size={24}/></span><div><b>No trained model is connected</b><p>This page shows the project method, not a prediction. No match percentage, confidence, or classification is generated.</p></div><span className="status-chip">Design stage</span></div><div className="flow">{[['01','Normalize skills','Map synonyms to shared skill identifiers.'],['02','Build comparison features','Use weighted skill coverage and evidence quality.'],['03','Evaluate baseline','Compare transparent similarity methods against reviewed examples.'],['04','Consider ML only with labels','Train and evaluate a classifier only when permitted, representative labels exist.']].map(([n,t,d])=><article key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p></article>)}</div><section className="card"><span className="eyebrow">JAVASCRIPT-ONLY EXPLORATION</span><h3>Candidate methods to investigate later</h3><div className="method-grid"><div><b>Set overlap / weighted coverage</b><p>Clear baseline for canonical skills; not ML.</p></div><div><b>TF-IDF + cosine similarity</b><p>Text retrieval baseline; similarity is not probability or proof of competence.</p></div><div><b>TensorFlow.js</b><p>Potential JavaScript ML toolkit if labelled data justifies a trained model.</p></div></div><p className="citation">No libraries are installed for prediction in this frontend phase.</p></section></>}
function Learning(){return <><Heading eyebrow="PERSONALISED LEARNING PATHWAYS" title="Illustrative reskilling ideas" desc="Examples show how a future recommendation could connect a confirmed skill gap to a learning action. Resources below are concepts, not verified courses."/><div className="notice"><i/> Sample learning concepts · no course provider, availability, or completion is verified.</div><div className="path-list">{paths.map((p,i)=><article className="card path-card" key={p.title}><span className="pathnum">0{i+1}</span><div><span className="sample-mini">SAMPLE CONCEPT</span><h3>{p.title}</h3><p>{p.meta}</p><div className="skill-tags">{p.skills.map(s=><i key={s}>{s}</i>)}</div><small>{p.why}</small></div><ArrowDownRight className="path-arrow"/></article>)}</div><section className="card"><span className="eyebrow">PROPOSED RANKING SIGNALS</span><p className="muted">Gap relevance · prerequisites · learner level · duration · access preference. A future recommendation should say which confirmed gap it addresses and why.</p></section></>}

function Saved({saved,toggle,go}){return <><Heading eyebrow="SAVED JOBS" title="Your shortlist" desc="Public job postings saved to your account."/><div className="notice"><i/> Saved jobs are stored in your account.</div><div className="card list-card">{saved.length?saved.map(j=><Job key={j.title} job={j} saved toggle={toggle}/>):<div className="empty">No saved jobs yet. Save a public posting from Job Explorer. Save a sample role from Job Explorer.<br/><button className="textbtn" onClick={()=>go('/jobs')}>Explore all jobs <ArrowRight size={15}/></button></div>}</div></>}
function Resume(){return <><Heading eyebrow="RESUME ANALYSIS" title="Prepare a resume for review" desc="The screen is a UI placeholder for a future secure upload and analysis workflow."/><div className="two-col"><section className="card upload-card"><span className="upload-icon"><FileText size={25}/></span><h3>Resume analysis interface</h3><p>Selecting or uploading a file is not enabled in this frontend-only stage.</p><button className="primary" disabled>Upload & analyse — not connected</button><small>Do not use real personal documents in this prototype.</small></section><section className="card explanation"><span className="eyebrow">FUTURE ANALYSIS OUTPUT</span><h3>What a transparent review could show</h3><ul><li>Sections detected and parsing warnings</li><li>Skills mentioned with source evidence</li><li>Possible missing evidence, not assumed ability</li><li>Clear method/version and limitations</li></ul><p className="muted">No resume score or analysis is generated here.</p></section></div></>}
createRoot(document.getElementById('root')).render(<AuthProvider><App/></AuthProvider>);
