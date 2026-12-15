'use strict';
// Player and club history (Pitch Lab, N13). Retired players used to vanish from the save. Now:
//  - Every player who retires (with at least 3 seasons) is remembered with his career: seasons, appearances, goals,
//    assists, clean sheets, average match rating, honours and the club he played for most. He gets a place in
//    history: Legend, Great, or, for a long career (8+ seasons) below that, Club servant (mostly one club),
//    Journeyman (four or more clubs) or Squad player.
//  - Every club has a history: league titles, last title, top-four finishes, all-time record and a label: Dynasty
//    (3+ titles in the last 6 seasons), History of winning, Contender, Long-suffering or Building. Each club's
//    biggest legend (or, while he's still playing, its longest-serving player) is its club icon.
//  - The History page shows all of it, plus the active players already on a legendary path.
// Nothing here changes how matches are played. Wraps newSeason and histUI. Load it after s-sim.js and sc-fran.js.
const LGS={min:3,legend:150,great:105,roleSeasons:8,keep:180,aw:{'Player of the Season':14,'Golden Boot':7,'Golden Glove':6,'Young Player of the Season':2,'Champion':4,'Cup winner':2,'Player of the Month':.5,'Division 2 champion':1}};
function lgCareer(p,live){const rows=(p.car||[]).filter(r=>r&&r[1]>=0).map(r=>({s:r[0],t:r[1],ss:r.slice(2)}));if(live&&p.ss&&p.ss[SI.gp]>0&&p.tid>=0)rows.push({s:R.season,t:p.tid,ss:p.ss});
 const tot={gp:0,g:0,a:0,cs:0,rat:0},by={};let seasons=0;rows.forEach(r=>{const g=r.ss[SI.gp]||0;if(!g)return;seasons++;tot.gp+=g;tot.g+=r.ss[SI.g]||0;tot.a+=r.ss[SI.a]||0;tot.cs+=r.ss[SI.cs]||0;tot.rat+=r.ss[SI.rat]||0;by[r.t]=(by[r.t]||0)+g});
 const teams=Object.keys(by).map(Number).sort((a,b)=>by[b]-by[a]),main=teams.length?teams[0]:null,loyal=main!=null&&tot.gp?by[main]/tot.gp:0;
 const awc={};(p.aw||[]).forEach(a=>{const k=String(a).replace(/^\d+\s+/,'');awc[k]=(awc[k]||0)+1});
 const g=Math.max(1,tot.gp),avg=tot.rat/g,gk=p.pos=='GK',impact=Math.max(0,avg-5.8)*10+(gk?tot.cs/g*8:tot.g/g*12+tot.a/g*7);
 let score=impact*Math.pow(seasons,.85);for(const k in awc)if(LGS.aw[k])score+=LGS.aw[k]*awc[k];
 const s0=rows.length?Math.min(...rows.map(r=>r.s)):R.season,s1=rows.length?Math.max(...rows.map(r=>r.s)):R.season;
 return{n:p.n,pos:p.pos,id:p.id,s0,s1,seasons,tot,avg:+avg.toFixed(2),main,teams:teams.length,loyal:+loyal.toFixed(2),awc,impact:+impact.toFixed(1),score:Math.round(score)}}
function lgTier(c){if(c.score>=LGS.legend||(c.awc['Player of the Season']||0)>=2)return'Legend';if(c.score>=LGS.great)return'Great';
 if(c.seasons>=LGS.roleSeasons)return c.teams>=4&&c.loyal<.5?'Journeyman':c.loyal>=.6?'Club servant':'Squad player';return null}
{const _ns=newSeason;newSeason=function(...a){const before=new Map((R.pl||[]).map(p=>[p.id,p]));const r=_ns.apply(this,a);
  try{const now=new Set(R.pl.map(p=>p.id));R.legacy=R.legacy||[];before.forEach((p,id)=>{if(now.has(id))return;const c=lgCareer(p,false);if(c.seasons<LGS.min)return;c.tier=lgTier(c);if(!c.tier)return;c.ret=R.season;R.legacy.push(c)});
   if(R.legacy.length>LGS.keep){R.legacy.sort((a,b)=>b.score-a.score);const top=R.legacy.filter(c=>c.tier=='Legend'||c.tier=='Great');R.legacy=top.concat(R.legacy.filter(c=>!top.includes(c)).slice(0,60)).slice(0,LGS.keep)}}catch(err){console.error(err)}return r}}
// a club's history (top-flight finishes from the season tables)
function lgClub(t){const H=R.hist||[];let titles=0,last=null,top4=0,ns=0,w=0,d=0,l=0,recent=0,low=0;
 H.forEach((h,i)=>{if(h.champ===t){titles++;last=h.s;if(i>=H.length-6)recent++}const tb=h.table||[],pos=tb.indexOf(t);if(pos>=0){ns++;if(pos<4)top4++;if(pos>=tb.length/2)low++}const rr=h.rec&&h.rec[t];if(rr){w+=rr[0];d+=rr[1];l+=rr[2]}});
 const last3=H.length>=3&&H.slice(-3).every(h=>(h.table||[]).indexOf(t)>=0&&(h.table||[]).indexOf(t)<4);
 let label='Building';if(recent>=3)label='Dynasty';else if(titles>=2||(ns>=3&&top4/ns>=.6))label='History of winning';else if(last3)label='Contender';else if(H.length>=5&&!titles&&(!ns||low/Math.max(1,ns)>=.7))label='Long-suffering';
 const leg=(R.legacy||[]).filter(c=>c.main===t).sort((a,b)=>b.score-a.score)[0];let icon=leg?{n:leg.n,how:leg.tier}:null;
 if(!icon){const act=(R.pl||[]).filter(p=>p.tid===t).map(p=>({p,n:(p.car||[]).filter(r=>r[1]===t).length})).sort((a,b)=>b.n-a.n)[0];if(act&&act.n>=3)icon={n:act.p.n,how:`${act.n} seasons here`}}
 return{t,titles,last,top4,ns,w,d,l,label,icon}}
const lgAw=c=>Object.keys(c.awc).filter(k=>LGS.aw[k]&&k!='Player of the Month').map(k=>`${c.awc[k]}x ${k}`).join(', ')||'—';
const lgTeam=t=>t!=null&&R.t[t]?esc(R.t[t].ab||R.t[t].n):'—';
function lgHTML(){const L=(R.legacy||[]).slice().sort((a,b)=>b.score-a.score),top=L.filter(c=>c.tier=='Legend'||c.tier=='Great'),role=L.filter(c=>c.tier&&c.tier!='Legend'&&c.tier!='Great');
 const act=(R.pl||[]).filter(p=>p.tid>=0).map(p=>lgCareer(p,true)).filter(c=>c.seasons>=2).sort((a,b)=>b.score-a.score).slice(0,8);
 const row=c=>`<tr><td><b>${esc(c.n)}</b></td><td>${c.tier?`<span class="pill">${c.tier}</span>`:''}</td><td>${c.pos}</td><td>${c.s0}-${c.s1}</td><td>${lgTeam(c.main)}</td><td class="num">${c.tot.gp}</td><td class="num">${c.pos=='GK'?`${c.tot.cs} CS`:`${c.tot.g} G / ${c.tot.a} A`}</td><td class="num">${c.avg.toFixed(2)}</td><td class="small">${lgAw(c)}</td></tr>`;
 const head=`<tr><th>Player</th><th></th><th>Pos</th><th>Years</th><th>Club</th><th class="num">Apps</th><th class="num">Goals / assists</th><th class="num">Avg rating</th><th>Honours</th></tr>`;
 const clubs=R.t.map((x,i)=>lgClub(i)).sort((a,b)=>b.titles-a.titles||b.top4-a.top4||(b.w*3+b.d)-(a.w*3+a.d));
 return`<div class="card"><h3>Legends and greats</h3>${top.length?`<table class="t">${head}${top.slice(0,40).map(row).join('')}</table>`:'<p class="small">No one has retired with a great career yet. Retired players with at least 3 seasons are remembered here.</p>'}</div>
 <div class="card"><h3>On a legendary path (still playing)</h3><table class="t">${head}${act.map(c=>{c.tier=lgTier(c)||'';return row(c)}).join('')}</table></div>
 <div class="card"><h3>Club servants, journeymen and squad players</h3>${role.length?`<table class="t">${head}${role.slice(0,30).map(row).join('')}</table>`:'<p class="small">Long careers (8+ seasons) show up here when they retire.</p>'}</div>
 <div class="card"><h3>Clubs</h3><table class="t"><tr><th>Club</th><th>History</th><th class="num">Titles</th><th>Last title</th><th class="num">Top-four finishes</th><th class="num">All-time W-D-L</th><th>Club icon</th></tr>${clubs.map(c=>`<tr${c.t===0?' class="good"':''}><td>${esc(R.t[c.t].n)}</td><td><span class="pill">${c.label}</span></td><td class="num">${c.titles}</td><td>${c.last||'—'}</td><td class="num">${c.top4} of ${c.ns}</td><td class="num">${c.w}-${c.d}-${c.l}</td><td>${c.icon?`${esc(c.icon.n)} <span class="small">(${esc(c.icon.how)})</span>`:'—'}</td></tr>`).join('')}</table></div>`}
{const _hu=histUI;histUI=function(...a){const r=_hu.apply(this,a);try{const m=document.querySelector('.main')||$('mainpg');if(m)m.insertAdjacentHTML('beforeend',lgHTML())}catch(err){console.error(err)}return r}}
