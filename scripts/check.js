'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const workflow=read('.github/workflows/recon.yml');
for(const marker of ['workflow_dispatch:','subfinder','dnsx','httpx','actions/upload-artifact@v4','actions/download-artifact@v4','inputs.authorized','resolved.txt','services.txt'])assert.ok(workflow.includes(marker),`Missing workflow feature: ${marker}`);
const cfg=JSON.parse(read('public/targets.json'));
assert.ok(cfg.targets.length,'At least one target is required');
for(const t of cfg.targets){assert.ok(t.name&&t.domain&&Array.isArray(t.scopes));for(const scope of t.scopes)assert.ok(fs.existsSync(path.join(root,'targets',t.name,t.domain,scope,'README.md')),`Missing scope tree directory: ${t.name}/${t.domain}/${scope}`);}
for(const p of ['public/index.html','public/styles.css','public/app.js','.github/workflows/pages.yml'])assert.ok(fs.existsSync(path.join(root,p)),`Missing ${p}`);
console.log('BBX checks passed: GitHub Actions pipeline, Pages app, and target tree are present.');
