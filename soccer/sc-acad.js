'use strict';
// Pitch Lab: the youth academy. Your club has an academy with a level (1 to 5) that you can upgrade. Every new season it
// brings in a group of youngsters; you choose who to promote to the first team and who to release. How good they are
// is set by the academy level and stays consistent: a level 3 academy always produces players around the same overall
// and potential, with only a small spread. Manager mode only (career mode keeps the old intake).
// This file wraps existing functions and leaves the originals alone. Load it last.
{const add=[['Franchise','academy','Youth academy','Your club runs an academy with its own level. Each season it brings in youngsters you can promote to the first team or release. The higher the level, the better they are. Off: two random youngsters join your first team every season, like before.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='office');if(c&&!c[2].split(' ').includes('academy'))c[2]+=' academy'}catch(e){}

// [name, overall, potential, new players a season, cost to reach this level (€M)]
const ACAD_L=[null,['Basic',48,64,2,0],['Decent',52,70,2,6],['Good',56,76,3,12],['Excellent',60,81,3,20],['Elite',64,86,4,30]];
const ACAD_MAX=12,ACAD_OUT=19;   // most youngsters the academy holds; the age they leave if not promoted
const acadOn=()=>!!R&&!(typeof CAREER=='function'&&CAREER())&&feat('academy');
// a club's academy starts better if the club is strong
function acadStartLv(){const L=R.t.map((_,i)=>i).sort((a,b)=>teamOvr(b)-teamOvr(a)),r=L.indexOf(0);return r<5?3:r<13?2:1}
function acadGet(){const T=R.t[0];if(!T.acad){T.acad={lv:acadStartLv(),kids:[]};acadIntake(1)}return T.acad}
// the director (Coaching staff page) still adds potential on top of the level, as before
const acadDir=()=>feat('staff')&&R.staff&&R.staff.youth>1?(R.staff.youth-1)*3:0;
// move every rating by the same amount until the overall (or potential) lands on the target
function acadFit(p,ovrT,potT){for(let i=0;i<4;i++){const d=ovrT-ovr(p);if(!d)break;SK.forEach(k=>{p.sk[k]=clamp(p.sk[k]+d,20,97)})}
 SK.forEach(k=>{p.mx[k]=Math.max(p.mx[k],p.sk[k])});
 for(let i=0;i<4;i++){const d=potT-pot(p);if(!d)break;SK.forEach(k=>{p.mx[k]=clamp(p.mx[k]+d,p.sk[k],99)})}}
function acadKid(lv){const L=ACAD_L[lv],p=mkPlayer(pick(POS),ri(15,16),45,20,-1);acadFit(p,L[1]+ri(-2,2),Math.max(L[1]+6,L[2]+ri(-3,3)+acadDir()));p.sal=.2;p.acad=1;return p}
function acadIntake(quiet){const A=R.t[0].acad,n=Math.min(ACAD_L[A.lv][3],ACAD_MAX-A.kids.length);for(let i=0;i<n;i++)A.kids.push(acadKid(A.lv));
 if(!quiet&&n>0)addNews(`Academy: ${n} new youngster${n>1?'s':''} join${n>1?'':'s'} your academy.`,1)}
// a season in the academy: a year older, better training at a better academy, and the oldest leave
function acadSeason(){const A=acadGet(),gone=[];
 A.kids.forEach(p=>{p.age++;const d=3.4+(A.lv-3)*.4;SK.forEach(k=>{p.sk[k]=clamp(Math.round(p.sk[k]+d+gauss()*1),20,Math.max(p.sk[k],p.mx[k]))})});
 A.kids=A.kids.filter(p=>{if(p.age>=ACAD_OUT){gone.push(p.n);return false}return true});
 if(gone.length)addNews(`Academy: ${gone.join(', ')} ${gone.length>1?'were':'was'} not promoted and ${gone.length>1?'leave':'leaves'} the academy.`,1);
 acadIntake()}
{const _ns=newSeason;newSeason=function(...a){const r=_ns.apply(this,a);try{if(acadOn()){acadSeason();hSave()}}catch(e){console.error(e)}return r}}

// ---------- actions ----------
const acadFind=id=>acadGet().kids.find(p=>p.id===id);
function acadPromote(id){const A=acadGet(),p=acadFind(id);if(!p)return;if(teamPl(0).length>=26)return toast('Your squad is full (26). Sell or release someone first.');
 A.kids=A.kids.filter(q=>q!==p);p.tid=0;p.sal=.2;p.exp=R.season+3;p.acad=1;fixNum(p,0);R.pl.push(p);R.xi[0]=null;
 addNews(`Academy: ${p.pos} ${p.n} (${p.age}) is promoted to the first team.`,1);hSave();closeModal();toast(`${p.n} joins the first team.`);acadUI()}
function acadRelease(id,sure){const A=acadGet(),p=acadFind(id);if(!p)return;
 if(!sure)return modal(`<h2>Release ${esc(p.n)}?</h2><p>He leaves the academy for good.</p>${B(`acadRelease(${id},1)`,'Release','danger')}`);
 A.kids=A.kids.filter(q=>q!==p);hSave();closeModal();acadUI()}
function acadUp(){const A=acadGet();if(A.lv>=5)return;const c=ACAD_L[A.lv+1][4];if(R.cash<c)return toast('Not enough money.');
 R.cash=Math.round((R.cash-c)*10)/10;A.lv++;addNews(`The academy is upgraded to level ${A.lv} (${ACAD_L[A.lv][0]}).`,1);hSave();acadUI()}

// ---------- pages ----------
const acadBest=p=>SK.filter(k=>p.pos=='GK'?SG.gk[1].includes(k):!SG.gk[1].includes(k)).sort((a,b)=>p.sk[b]-p.sk[a]).slice(0,2).map(k=>SN[k]).join(', ');
function acadView(id){const p=acadFind(id);if(!p)return;const groups=Object.keys(SG).filter(g=>p.pos=='GK'||g!='gk');
 const grp=groups.map(gk=>{const [gn,ks]=SG[gk];return`<div class="grp"><div class="gh"><b>${gn}</b></div>${ks.map(k=>`<div class="rt" title="${esc(SD[k])}"><span>${SN[k]}</span><i><em style="width:${p.sk[k]}%"></em><u style="left:${p.mx[k]}%"></u></i><b>${p.sk[k]}</b></div>`).join('')}</div>`}).join('');
 modal(`<div class="ph"><div><h2>${esc(p.n)}</h2><p>${POSN[p.pos]} · ${p.age} · ${p.ht} cm · ${p.ft=='L'?'left':'right'} foot · Academy</p></div><div class="ov">${ovrPill(ovr(p))}<small>potential ${pot(p)}</small></div></div>
 <div class="grps">${grp}</div><div class="row">${B(`acadPromote(${p.id})`,'Promote to the first team','big')}${B(`acadRelease(${p.id})`,'Release','danger')}</div>`)}
function acadUI(){if(!acadOn())return homeUI();PAGE='acad';const A=acadGet(),L=ACAD_L[A.lv],nx=A.lv<5?ACAD_L[A.lv+1]:null,n=teamPl(0).length,dir=acadDir();
 const kids=A.kids.slice().sort((a,b)=>pot(b)-pot(a));
 shell(`<div class="head"><h1>Youth academy</h1><p>Level ${A.lv}: <b>${L[0]}</b> ${'★'.repeat(A.lv)}${'☆'.repeat(5-A.lv)} · ${money(R.cash)} to spend · ${n}/26 in the first team</p>
 <p>Your youngsters come up at about <b>${L[1]}</b> overall with about <b>${L[2]+dir}</b> potential${dir?' (the academy director adds '+dir+')':''}. ${L[3]} new ones arrive every season.</p>
 <div class="row">${nx?B('acadUp()',`Upgrade to level ${A.lv+1} (${nx[0]}): ${money(nx[4])}`,'big'+(R.cash>=nx[4]?'':' off')):'<b>The best academy there is.</b>'}</div></div>
 <div class="card"><h3>Academy players</h3><table class="t"><tr><th>Name</th><th>Pos</th><th>Age</th><th>Ovr</th><th>Pot</th><th>Best at</th><th></th></tr>
 ${kids.map(p=>`<tr><td><a href="#" onclick="acadView(${p.id});return false">${esc(p.n)}</a>${p.age>=ACAD_OUT-1?' <span class="inj">last season</span>':''}</td><td>${p.pos}</td><td>${p.age}</td><td>${ovrPill(ovr(p))}</td><td>${pot(p)}</td><td><small>${acadBest(p)}</small></td><td>${B(`acadPromote(${p.id})`,'Promote','xs'+(n<26?'':' off'))}${B(`acadRelease(${p.id})`,'Release','xs')}</td></tr>`).join('')||'<tr><td colspan="7">The academy is empty. New youngsters arrive at the start of next season.</td></tr>'}</table>
 <p class="small">Academy players improve every season (faster at a better academy). Anyone still here at ${ACAD_OUT} leaves. Promoted players sign a 3-season youth contract.</p></div>
 <div class="card"><h3>Academy levels</h3><table class="t"><tr><th>Level</th><th></th><th>Overall</th><th>Potential</th><th>New each season</th><th>Cost</th></tr>
 ${ACAD_L.slice(1).map((l,i)=>`<tr${i+1===A.lv?' class="sel"':''}><td>${i+1}</td><td>${l[0]}</td><td>about ${l[1]}</td><td>about ${l[2]}</td><td>${l[3]}</td><td>${i+1<=A.lv?'-':money(l[4])}</td></tr>`).join('')}</table></div>`)}
// the Academy button sits under Squad in the menu
{if(!NAV.some(x=>x[0]=='acad')){const i=NAV.findIndex(x=>x[0]=='squad');NAV.splice(i<0?NAV.length:i+1,0,['acad','Academy','acadUI()'])}}
{const _no=navOK;navOK=function(k){if(k=='acad')return acadOn();return _no(k)}}
