import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

process.env.APP_JWT_SECRET = 'test-only-secret-with-more-than-32-characters';
let user = null; let skillLink = null; let skill = null;
const prisma = {
 user: {
  create: async ({data}) => { user={id:'auth-user-1',...data,isSample:false,phone:null,location:null,careerInterests:null,skills:[]}; return user; },
  findUnique: async ({where}) => user?.id===where.id || user?.email===where.email ? {...user,skills:skillLink?[{...skillLink,skill}]:[]} : null,
  update: async ({data}) => { user={...user,...data}; return {...user,skills:skillLink?[{...skillLink,skill}]:[]}; },
 },
 skill: { upsert: async ({where,create}) => { skill ||= {id:'skill-1',name:where.name||create.name}; skill={...skill,name:where.name||create.name}; return skill; } },
 userSkill: {
  upsert: async ({create,update}) => { skillLink={id:'link-1',...create,...update}; return {...skillLink,skill}; },
  findFirst: async ({where}) => where.userId===user?.id&&where.id===skillLink?.id?skillLink:null,
  update: async ({data}) => {skillLink={...skillLink,...data};return {...skillLink,skill};},
  deleteMany: async ({where}) => {if(where.userId===user?.id&&where.id===skillLink?.id){skillLink=null;return {count:1}}return {count:0}},
 },
 job: { findUnique: async ({where}) => where.id==='job-1'?{id:'job-1',title:'Analyst',isSample:false,requiredSkills:[{skill:{name:'SQL'}},{skill:{name:'Python'}}]}:null },
};
async function withServer(run){user=null;skillLink=null;skill=null;const server=createApp({prisma}).listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));try{await run(`http://127.0.0.1:${server.address().port}`)}finally{await new Promise(r=>server.close(r))}}
const json=(method,body,cookie)=>({method,headers:{'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)});
test('registration hashes passwords, sets an HttpOnly cookie and never returns the hash',async()=>withServer(async base=>{const r=await fetch(base+'/api/auth/register',json('POST',{displayName:'A User',email:'A@Example.com',password:'long-secure-password'}));const body=await r.json();assert.equal(r.status,201);assert.notEqual(user.passwordHash,'long-secure-password');assert.equal(body.user.email,'a@example.com');assert.equal('passwordHash' in body.user,false);assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.match(r.headers.get('set-cookie'),/ew_session=/);assert.equal(body.user.id,'auth-user-1')}));
test('registration validates fields and login uses a generic failure response',async()=>withServer(async base=>{let r=await fetch(base+'/api/auth/register',json('POST',{displayName:'',email:'bad',password:'short'}));assert.equal(r.status,400);await fetch(base+'/api/auth/register',json('POST',{displayName:'A User',email:'a@example.com',password:'long-secure-password'}));r=await fetch(base+'/api/auth/login',json('POST',{email:'a@example.com',password:'wrong-password'}));assert.equal(r.status,401);assert.equal((await r.json()).error.message,'Email or password is incorrect.')}));
test('profile and skill CRUD require auth, enforce ownership and support saved-skills analysis',async()=>withServer(async base=>{let r=await fetch(base+'/api/profile');assert.equal(r.status,401);r=await fetch(base+'/api/auth/register',json('POST',{displayName:'A User',email:'a@example.com',password:'long-secure-password'}));const cookie=r.headers.get('set-cookie').split(';')[0];r=await fetch(base+'/api/profile',json('PATCH',{displayName:'Updated',location:'Delhi'},cookie));assert.equal(r.status,200);assert.equal((await r.json()).user.location,'Delhi');r=await fetch(base+'/api/profile/skills',json('POST',{name:'SQL',evidence:'Class project'},cookie));assert.equal(r.status,201);const added=(await r.json()).skill;assert.equal(added.name,'SQL');r=await fetch(base+'/api/profile/skills/'+added.id,json('PATCH',{name:'SQL Advanced'},cookie));assert.equal((await r.json()).skill.name,'SQL Advanced');r=await fetch(base+'/api/skill-gaps/analyze',json('POST',{userId:'victim',jobId:'job-1'},cookie));assert.equal(r.status,200);const gap=await r.json();assert.equal(gap.user.id,'auth-user-1');assert.deepEqual(gap.requiredSkills,['SQL','Python']);r=await fetch(base+'/api/profile/skills/link-1',{method:'DELETE',headers:{cookie}});assert.equal(r.status,204);r=await fetch(base+'/api/profile/skills/link-1',{method:'DELETE',headers:{cookie}});assert.equal(r.status,404)}));
test('database-backed user-skill reads and analysis deny unauthenticated requests',async()=>withServer(async base=>{let r=await fetch(base+'/api/users/auth-user-1/skills');assert.equal(r.status,401);r=await fetch(base+'/api/skill-gaps/analyze',json('POST',{userId:'auth-user-1',jobId:'job-1'}));assert.equal(r.status,401)}));
