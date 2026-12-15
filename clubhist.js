'use strict';
// Club history for the whole league (football, N13). Football already keeps a Hall of Fame, a ring of honor and a
// dynasty record for your own team; the other teams had no history beyond the champion's name. Now:
//  - at the end of every season each team's record is saved (from this update on),
//  - the Awards & history page has a Clubs table: titles (counted from every season already played), last title,
//    winning seasons and all-time record (from the seasons recorded), and a label: Dynasty (3+ titles in the last
//    6 seasons), History of winning, Contender (winning records the last three seasons), Long-suffering or Building,
//    plus each team's most decorated player still in the league (most championship rings, then games).
// Nothing here changes how games are played. Wraps finishSeason and historyUI. Load it after league.js and modes.js.
{const _fs=finishSeason;finishSeason=function(...a){try{R.clubRec=R.clubRec||[];R.clubRec.push({s:R.season,r:T_().map(t=>[t.n,t.w||0,t.l||0])});if(R.clubRec.length>40)R.clubRec.shift()}catch(e){console.error(e)}return _fs.apply(this,a)}}
function chClub(i){const T=T_()[i],n=T.n,H=R.hist||[],C=R.clubRec||[];let titles=0,last=null,recent=0;
 H.forEach((h,j)=>{if(h.champ===n){titles++;last=h.s;if(j>=H.length-6)recent++}});
 let ws=0,ns=0,w=0,l=0;const recs=C.map(c=>c.r.find(x=>x[0]===n)).filter(Boolean);recs.forEach(x=>{ns++;w+=x[1];l+=x[2];if(x[1]>x[2])ws++});
 const last3=recs.length>=3&&recs.slice(-3).every(x=>x[1]>x[2]);
 let label='Building';if(recent>=3)label='Dynasty';else if(titles>=2||(ns>=3&&ws/ns>=.65))label='History of winning';else if(last3)label='Contender';else if(H.length>=5&&!titles&&ns>=3&&ws/ns<=.3)label='Long-suffering';
 let icon=null;try{const P=(R.pl||[]).filter(p=>p.tid===i);if(P.length){const rings=p=>(p.aw||[]).filter(a=>/champion|ring|super/i.test(String(a))).length,games=p=>(p.car||[]).reduce((s,r)=>s+(r[2]||0),0);
  const best=P.slice().sort((a,b)=>rings(b)-rings(a)||games(b)-games(a))[0];if(best&&((best.car||[]).length>=3||rings(best)))icon=`${best.n||((best.fn||'')+' '+(best.ln||'')).trim()}`}}catch(e){}
 return{i,n,titles,last,ws,ns,w,l,label,icon}}
{const _hu=historyUI;historyUI=function(...a){const r=_hu.apply(this,a);try{const m=$('modal');if(!m||!T_)return r;const L=T_().map((t,i)=>chClub(i)).sort((a,b)=>b.titles-a.titles||(b.w-b.l)-(a.w-a.l));
  m.insertAdjacentHTML('beforeend',`<h3>Clubs</h3><p class="small">Titles count every season played. Records and winning seasons count from when club records started being kept.</p><table><tr><th>Team</th><th>History</th><th>Titles</th><th>Last title</th><th>Winning seasons</th><th>Record</th><th>Most decorated</th></tr>${L.map(c=>`<tr${c.i===0?' class="good"':''}><td>${esc(c.n)}</td><td>${c.label}</td><td>${c.titles}</td><td>${c.last||'—'}</td><td>${c.ns?`${c.ws} of ${c.ns}`:'—'}</td><td>${c.ns?`${c.w}-${c.l}`:'—'}</td><td>${c.icon?esc(c.icon):'—'}</td></tr>`).join('')}</table>`)}catch(err){console.error(err)}return r}}
