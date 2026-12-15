'use strict';
// Player and club history (Hardwood Lab, N13). Retired players used to vanish from the save. Now:
//  - Every player who retires (with at least 3 seasons) is remembered with his career: seasons, games, totals,
//    awards, titles and the team he played for most. He gets a place in history:
//      Legend (a Hall of Fame career), Great, or, for a long career (8+ seasons) below that, Club servant (mostly
//      for one team), Journeyman (four or more teams) or Role player.
//  - Every team has a history: titles, last title, winning seasons, all-time record and a label: Dynasty (3+ titles
//    in the last 6 seasons), History of winning, Contender, Long-suffering or Building. Each team's biggest legend
//    (or, while he's still playing, its longest-serving player) is its club icon.
//  - The History page shows all of it: Legends and Greats, Role players and journeymen, Clubs, and the active
//    players already on a legendary path.
// Nothing here changes how games are played. College has its own program prestige; this works there too (players
// who leave college count as retiring from it). Wraps newSeason and histUI. Load it after h-sim.js and h-fran.js.
const LGH={min:3,legend:205,great:155,roleSeasons:8,keep:180,aw:{'All-Star':1.5,'All-Star MVP':2,'MVP':14,'Defensive Player of the Year':6,'Rookie of the Year':2,'Sixth Man of the Year':2,'Champion':4,'Player of the Year':14,'Freshman of the Year':2,'Finals MVP':5}};
// a career from the season rows (p.car) plus, for active players, this season so far
function lgCareer(p,live){const rows=(p.car||[]).filter(r=>r&&r[1]>=0).map(r=>({s:r[0],t:r[1],ss:r.slice(2)}));if(live&&p.ss&&p.ss[SI.gp]>0&&p.tid>=0)rows.push({s:R.season,t:p.tid,ss:p.ss});
 const tot={gp:0,pts:0,reb:0,ast:0,stl:0,blk:0},by={};let seasons=0;rows.forEach(r=>{const g=r.ss[SI.gp]||0;if(!g)return;seasons++;tot.gp+=g;tot.pts+=r.ss[SI.pts]||0;tot.reb+=(r.ss[SI.orb]||0)+(r.ss[SI.drb]||0);tot.ast+=r.ss[SI.ast]||0;tot.stl+=r.ss[SI.stl]||0;tot.blk+=r.ss[SI.blk]||0;by[r.t]=(by[r.t]||0)+g});
 const teams=Object.keys(by).map(Number).sort((a,b)=>by[b]-by[a]),main=teams.length?teams[0]:null,loyal=main!=null&&tot.gp?by[main]/tot.gp:0;
 const awc={};(p.aw||[]).forEach(a=>{const k=String(a).replace(/^\d+\s+/,'');awc[k]=(awc[k]||0)+1});
 const g=Math.max(1,tot.gp),impact=tot.pts/g+1.2*tot.reb/g+1.5*tot.ast/g+2.5*(tot.stl+tot.blk)/g;
 let score=impact*Math.pow(seasons,.85)/2.2;for(const k in awc)if(LGH.aw[k])score+=LGH.aw[k]*awc[k];
 const s0=rows.length?Math.min(...rows.map(r=>r.s)):R.season,s1=rows.length?Math.max(...rows.map(r=>r.s)):R.season;
 return{n:p.n,pos:p.pos,id:p.id,s0,s1,seasons,tot,main,teams:teams.length,loyal:+loyal.toFixed(2),awc,impact:+impact.toFixed(1),score:Math.round(score)}}
function lgTier(c){if(c.score>=LGH.legend||(c.awc['MVP']||c.awc['Player of the Year']||0)>=2)return'Legend';if(c.score>=LGH.great)return'Great';
 if(c.seasons>=LGH.roleSeasons)return c.teams>=4&&c.loyal<.5?'Journeyman':c.loyal>=.6?'Club servant':'Role player';return null}
// remember the players who leave the league this offseason
{const _ns=newSeason;newSeason=function(...a){const before=new Map((R.pl||[]).map(p=>[p.id,p]));const r=_ns.apply(this,a);
  try{const now=new Set(R.pl.map(p=>p.id));R.legacy=R.legacy||[];before.forEach((p,id)=>{if(now.has(id))return;const c=lgCareer(p,false);if(c.seasons<LGH.min)return;c.tier=lgTier(c);if(!c.tier&&c.score<LGH.great*.6)return;c.ret=R.season;R.legacy.push(c)});
   // keep the save small: the best careers and the role players
   if(R.legacy.length>LGH.keep){R.legacy.sort((a,b)=>b.score-a.score);const keep=R.legacy.filter(c=>c.tier=='Legend'||c.tier=='Great').concat(R.legacy.filter(c=>c.tier&&c.tier!='Legend'&&c.tier!='Great').slice(0,60));R.legacy=keep.slice(0,LGH.keep)}}catch(err){console.error(err)}return r}}
// a team's history
function lgClub(t){const H=R.hist||[];let titles=0,last=null,ws=0,ns=0,w=0,l=0,recent=0;
 H.forEach((h,i)=>{if(h.champ===t){titles++;last=h.s;if(i>=H.length-6)recent++}const rr=h.rec&&h.rec[t];if(rr){ns++;w+=rr[0];l+=rr[1];if(rr[0]>rr[1])ws++}});
 const last3=H.slice(-3).every(h=>h.rec&&h.rec[t]&&h.rec[t][0]>h.rec[t][1])&&H.length>=3;
 let label='Building';if(recent>=3)label='Dynasty';else if(titles>=2||(ns>=3&&ws/ns>=.65))label='History of winning';else if(last3)label='Contender';else if(H.length>=5&&!titles&&ns&&ws/ns<=.3)label='Long-suffering';
 const leg=(R.legacy||[]).filter(c=>c.main===t).sort((a,b)=>b.score-a.score)[0];let icon=leg?{n:leg.n,how:leg.tier}:null;
 if(!icon){const act=(R.pl||[]).filter(p=>p.tid===t).map(p=>({p,n:(p.car||[]).filter(r=>r[1]===t).length})).sort((a,b)=>b.n-a.n)[0];if(act&&act.n>=3)icon={n:act.p.n,how:`${act.n} seasons here`}}
 return{t,titles,last,ws,ns,w,l,label,icon}}
const lgPg=(c,k)=>c.tot.gp?(c.tot[k]/c.tot.gp).toFixed(1):'0.0';
const lgAw=c=>Object.keys(c.awc).filter(k=>LGH.aw[k]).map(k=>`${c.awc[k]}x ${k}`).join(', ')||'—';
const lgTeam=t=>t!=null&&R.t[t]?esc(R.t[t].ab||R.t[t].n):'—';
function lgHTML(){const L=(R.legacy||[]).slice().sort((a,b)=>b.score-a.score),top=L.filter(c=>c.tier=='Legend'||c.tier=='Great'),role=L.filter(c=>c.tier&&c.tier!='Legend'&&c.tier!='Great');
 const act=(R.pl||[]).filter(p=>p.tid>=0).map(p=>lgCareer(p,true)).filter(c=>c.seasons>=2).sort((a,b)=>b.score-a.score).slice(0,8);
 const row=c=>`<tr><td><b>${esc(c.n)}</b></td><td>${c.tier?`<span class="pill">${c.tier}</span>`:''}</td><td>${c.pos}</td><td>${c.s0}-${c.s1}</td><td>${lgTeam(c.main)}</td><td class="num">${c.seasons}</td><td class="num">${c.tot.gp}</td><td class="num">${lgPg(c,'pts')} / ${lgPg(c,'reb')} / ${lgPg(c,'ast')}</td><td class="small">${lgAw(c)}</td></tr>`;
 const head=`<tr><th>Player</th><th></th><th>Pos</th><th>Years</th><th>Team</th><th class="num">Seasons</th><th class="num">Games</th><th class="num">Pts / Reb / Ast</th><th>Honours</th></tr>`;
 const clubs=R.t.map((x,i)=>lgClub(i)).sort((a,b)=>b.titles-a.titles||(b.w/(b.w+b.l||1))-(a.w/(a.w+a.l||1)));
 return`<div class="card"><h3>Legends and greats</h3>${top.length?`<table class="t">${head}${top.slice(0,40).map(row).join('')}</table>`:'<p class="small">No one has retired with a great career yet. Retired players with at least 3 seasons are remembered here.</p>'}</div>
 <div class="card"><h3>On a legendary path (still playing)</h3><table class="t">${head}${act.map(c=>{c.tier=lgTier(c)||'';return row(c)}).join('')}</table></div>
 <div class="card"><h3>Role players, club servants and journeymen</h3>${role.length?`<table class="t">${head}${role.slice(0,30).map(row).join('')}</table>`:'<p class="small">Long careers (8+ seasons) doing the job show up here when they retire.</p>'}</div>
 <div class="card"><h3>Clubs</h3><table class="t"><tr><th>Team</th><th>History</th><th class="num">Titles</th><th>Last title</th><th class="num">Winning seasons</th><th class="num">All-time</th><th>Club icon</th></tr>${clubs.map(c=>`<tr${c.t===0?' class="good"':''}><td>${esc(R.t[c.t].n)}</td><td><span class="pill">${c.label}</span></td><td class="num">${c.titles}</td><td>${c.last||'—'}</td><td class="num">${c.ws} of ${c.ns}</td><td class="num">${c.w}-${c.l}</td><td>${c.icon?`${esc(c.icon.n)} <span class="small">(${esc(c.icon.how)})</span>`:'—'}</td></tr>`).join('')}</table></div>`}
{const _hu=histUI;histUI=function(...a){const r=_hu.apply(this,a);try{const m=document.querySelector('.main')||$('mainpg');if(m)m.insertAdjacentHTML('beforeend',lgHTML())}catch(err){console.error(err)}return r}}
