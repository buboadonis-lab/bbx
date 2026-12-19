'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
fs.mkdirSync(DATA, { recursive: true });
const jobs = new Map();
const stages = ['subfinder', 'dnsx', 'httpx'];
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon'};
function json(res, status, body) { res.writeHead(status, {'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*'}); res.end(JSON.stringify(body)); }
function body(req) { return new Promise((resolve,reject)=>{let s=''; req.on('data',c=>{s+=c;if(s.length>1e6)req.destroy();});req.on('end',()=>{try{resolve(JSON.parse(s||'{}'));}catch(e){reject(e);}});req.on('error',reject);}); }
function safeDomain(s) { return typeof s==='string' && s.length<=253 && /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/.test(s); }
function load() { try { return JSON.parse(fs.readFileSync(path.join(DATA,'targets.json'),'utf8')); } catch { return []; } }
function save(list) { fs.writeFileSync(path.join(DATA,'targets.json'),JSON.stringify(list,null,2)); }
function logStage(target, stage, lines, meta={}) { const p=path.join(DATA,`${target.id}-${stage}.json`); const record={stage, target:target.domain, updatedAt:new Date().toISOString(), lines, ...meta}; fs.writeFileSync(p,JSON.stringify(record,null,2)); target.stages[stage]={...record, lines}; save(load().map(t=>t.id===target.id?target:t)); return record; }
function runStage(target, stage, inputLines=[]) {
  const id=crypto.randomUUID(); const job={id,stage,targetId:target.id,target:target.domain,status:'running',startedAt:new Date().toISOString(),lines:[],error:null}; jobs.set(id,job);
  const cmd=stage==='subfinder'?'subfinder':stage==='dnsx'?'dnsx':'httpx';
  const args=stage==='subfinder'?['-silent','-d',target.domain]:stage==='dnsx'?['-silent','-a','-resp-only']:['-silent','-status-code','-title','-tech-detect','-follow-redirects'];
  const finish=(status,error=null)=>{if(job.status!=='running')return;job.status=status;job.error=error;job.finishedAt=new Date().toISOString();logStage(target,stage,job.lines,{status,error,jobId:id});};
  try {
    const child=spawn(cmd,args,{stdio:['pipe','pipe','pipe'],shell:false,env:{...process.env}});
    job.process=child;
    if(stage!=='subfinder') child.stdin.end(inputLines.join('\n')+(inputLines.length?'\n':'')); else child.stdin.end();
    let err=''; child.stdout.setEncoding('utf8'); child.stdout.on('data',data=>{for(const raw of data.split(/\r?\n/)){const line=raw.trim();if(line&&!job.lines.includes(line))job.lines.push(line);}});
    child.stderr.setEncoding('utf8'); child.stderr.on('data',d=>{err=(err+d).slice(-4000);});
    child.on('error',e=>finish('unavailable',`${cmd} is not installed or could not start. ${e.message}`));
    child.on('close',code=>finish(code===0?'complete':'error',code===0?null:(err.trim()||`${cmd} exited with code ${code}`)));
  } catch(e) { finish('error',e.message); }
  return job;
}
function readStage(t,stage){try{return JSON.parse(fs.readFileSync(path.join(DATA,`${t.id}-${stage}.json`),'utf8'));}catch{return {stage,lines:[],status:'idle'};}}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='OPTIONS'){res.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,DELETE,OPTIONS','access-control-allow-headers':'content-type'});return res.end();}
  try {
    if(url.pathname==='/api/health')return json(res,200,{ok:true,tools:Object.fromEntries(stages.map(s=>[s,hasTool(s)]))});
    if(url.pathname==='/api/targets'&&req.method==='GET')return json(res,200,{targets:load()});
    if(url.pathname==='/api/targets'&&req.method==='POST'){
      const b=await body(req); const domain=String(b.domain||'').toLowerCase().trim(); if(!safeDomain(domain))return json(res,400,{error:'Enter a valid domain, such as example.com.'});
      const list=load();if(list.some(t=>t.domain===domain))return json(res,409,{error:'That domain is already in your workspace.'});
      const t={id:crypto.randomUUID(),domain,name:String(b.name||domain).slice(0,80),createdAt:new Date().toISOString(),stages:{}};list.unshift(t);save(list);return json(res,201,{target:t});
    }
    const match=url.pathname.match(/^\/api\/targets\/([\w-]+)(?:\/(run|stage))?$/);
    if(match){const [,id,action]=match; const list=load();const t=list.find(x=>x.id===id);if(!t)return json(res,404,{error:'Target not found.'});
      if(req.method==='DELETE'&&!action){save(list.filter(x=>x.id!==id));for(const s of stages)try{fs.unlinkSync(path.join(DATA,`${id}-${s}.json`));}catch{}return json(res,200,{ok:true});}
      if(action==='stage'&&req.method==='GET'){const stage=url.searchParams.get('name');if(!stages.includes(stage))return json(res,400,{error:'Unknown stage.'});return json(res,200,{stage:readStage(t,stage)});}
      if(action==='run'&&req.method==='POST'){const b=await body(req);const stage=b.stage;if(!stages.includes(stage))return json(res,400,{error:'Unknown stage.'});if([...jobs.values()].some(j=>j.targetId===id&&j.stage===stage&&j.status==='running'))return json(res,409,{error:'This stage is already running.'});let input=[];
        if(stage==='dnsx')input=readStage(t,'subfinder').lines||[];if(stage==='httpx')input=readStage(t,'dnsx').lines||[];
        if(stage!=='subfinder'&&!input.length)return json(res,400,{error:`Run ${stage==='dnsx'?'subfinder':'dnsx'} first — there are no inputs for this stage yet.`});
        return json(res,202,{job:runStage(t,stage,input)});}
    }
    if(url.pathname==='/api/jobs'&&req.method==='GET')return json(res,200,{jobs:[...jobs.values()].map(({process,...j})=>j)});
    const file=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname.slice(1));const resolved=path.resolve(ROOT,'public',file);if(!resolved.startsWith(path.join(ROOT,'public')+path.sep))return json(res,403,{error:'Forbidden'});
    fs.readFile(resolved,(e,data)=>{if(e){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'content-type':mime[path.extname(resolved)]||'application/octet-stream','cache-control':'no-cache'});res.end(data);});
  }catch(e){json(res,500,{error:e.message||'Internal server error'});}
});
function hasTool(cmd){try{require('node:child_process').execFileSync('which',[cmd],{stdio:'ignore'});return true;}catch{return false;}}
server.listen(PORT,HOST,()=>console.log(`BBX ready on http://${HOST}:${PORT}`));
