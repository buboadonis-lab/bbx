'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tree=document.querySelector('#tree'),selection=document.querySelector('#selection');
let cfg={repository:'buboadonis-lab/bbx',branch:'main',targets:[]},selected=null;
function pathFor(t,s){return `targets/${t.name}/${t.domain}/${s}`;}
function renderTree(){
 const targets=cfg.targets||[];document.querySelector('#targetCount').textContent=targets.length||'';
 tree.innerHTML=targets.length?targets.map((t,ti)=>`<div class="tree-node"><div class="tree-line"><span class="tree-mark">${ti===targets.length-1?'└':'├'}</span><span class="tree-folder">▸</span><strong>${esc(t.name)}</strong></div><div class="tree-indent"><div class="tree-line"><span class="tree-mark">├</span><span class="tree-folder">▸</span><span>${esc(t.domain)}</span></div><div class="tree-indent">${t.scopes.map((s,si)=>`<div class="tree-line"><span class="tree-mark">${si===t.scopes.length-1?'└':'├'}</span><span class="tree-folder">▸</span><button class="tree-select ${selected&&selected.path===pathFor(t,s)?'selected':''}" data-target="${ti}" data-scope="${esc(s)}">${esc(s)}</button></div>`).join('')}</div></div></div>`).join(''):'<p class="tree-note">No targets configured yet. Add target folders under <code>targets/</code> and update <code>targets.json</code>.</p>';
 tree.querySelectorAll('[data-target]').forEach(btn=>btn.onclick=()=>{const t=cfg.targets[Number(btn.dataset.target)];selected={target:t,scope:btn.dataset.scope,path:pathFor(t,btn.dataset.scope)};renderTree();renderSelection();});
}
function renderSelection(){if(!selected){selection.innerHTML='<div class="empty"><span class="empty-icon">↖</span><h2>Select a scope</h2><p>Choose a domain or scope folder to see its available workflows.</p></div>';return;}
 const {target:t,scope:s,path}=selected,repo=`https://github.com/${cfg.repository}`,workflow=`${repo}/actions/workflows/recon.yml`,folder=`${repo}/tree/${encodeURIComponent(cfg.branch)}/${path}`;
 selection.innerHTML=`<div class="selection-path">${esc(t.name)} / ${esc(t.domain)} / ${esc(s)}</div><h2>${esc(s)}</h2><p class="scope-copy">This scope is tracked in <code>${esc(path)}/</code>. Launch the GitHub Actions recon workflow to enumerate subdomains, resolve DNS, and probe HTTP services. Scan only assets authorized by the program.</p><div class="scope-actions"><a class="button primary" href="${esc(workflow)}" target="_blank" rel="noreferrer">Open recon workflow ↗</a><a class="button" href="${esc(folder)}" target="_blank" rel="noreferrer">Browse scope files ↗</a></div><div class="files"><h3>Workflow output files</h3><div class="file-row">▤ subdomains.txt <span>subfinder</span></div><div class="file-row">▤ resolved.txt <span>dnsx</span></div><div class="file-row">▤ services.txt <span>httpx</span></div></div>`;
}
async function init(){try{cfg={...cfg,...await fetch('targets.json').then(r=>{if(!r.ok)throw Error();return r.json();})};}catch{}const repo=`https://github.com/${cfg.repository}`;document.querySelector('#repoLink').href=repo;document.querySelector('#actionsLink').href=`${repo}/actions`;renderTree();renderSelection();}
init();
