'use strict';
// Gridiron Lab: player development, take 2 (F1).
// - Offseason growth follows an age curve: young guys grow, primes plateau, vets slide (speed goes first, smarts last),
//   with some luck so not everybody improves. Growth slows down near a player's ceiling and for players who are already
//   very good.
// - The weekly growth (Player development page) uses the same rules, for every team.
// - Training points: the next +1 costs more the better the player already is (and the older he is), and each player can
//   only take a few training boosts per season.
// - CPU teams keep up: each offseason their coaches work with their young players (more on higher difficulties), they
//   hire coordinators like you do, and draft classes are a little deeper so the league doesn't slowly run dry.
// Loaded after league.js, menus2.js, stats2.js and gm.js. Wraps progress, devWeek, trn, dsTrain, pp, teamR, setup,
// draftStart, newSeason and staff; the original code stays as it was.
// Switch: set DV_ON to 0 to go back to the old development.
const DV_ON=1;
const DV_CAP=3;        // training boosts per player per season
const DV_DRAFT=4;      // how much deeper draft classes are (rating points)
const DV_AI_STAFF=1;   // CPU teams hire coordinators too

// ---------- the age curve ----------
// average change per rating per offseason, before the ceiling and "already good" brakes
function dvAge(a,k){let v=a<=21?2.6:a<=23?2:a<=25?1.25:a<=27?.5:a<=29?0:a<=31?-.9:a<=33?-1.8:-2.8;
 if(k=='spd'&&a>=28)v-=.6+(a-28)*.15;   // speed fades first
 if(k=='awr'&&a>=26&&a<=33)v+=.7;        // smarts keep coming
 return v}
// how much of a gain actually lands: less near his ceiling, less for players who are already very good
function dvBrake(p,k){const s=p.sk[k],room=p.mx[k]-s;return clamp(room/8,0,1)*clamp(1-(s-68)/50,.35,1)}
const dvRound=v=>Math.floor(v+rnd());   // 1.3 -> 1 most of the time, 2 now and then
// ---------- training point costs ----------
function dvCost(p,k){const v=k?p.sk[k]:ovr(p);let c=v<60?1:v<68?2:v<75?3:v<82?4:v<88?6:8;if(p.age>=30)c+=2;else if(p.age>=27)c+=1;return c}
function dvUsed(p){return p.trS&&p.trS[0]===R.season?p.trS[1]:0}
function dvUse(p){p.trS=[R.season,dvUsed(p)+1]}
const dvLeft=p=>Math.max(0,DV_CAP-dvUsed(p));
// your coaching budget (Finances page) speeds up or slows down weekly growth: +/-12% a star from the default two
const dvCoachX=p=>{try{return p.tid===0&&feat('fin')&&!CAR()&&R.fin&&R.fin.bud?1+(R.fin.bud.coach-2)*.12:1}catch(e){return 1}};

if(DV_ON){
 // ---------- offseason growth (every player in the league runs through this in newSeason) ----------
 progress=function(p){const a=p.age,form=gauss()*.8;   // form: a breakout year, a normal one, or a flat one
  ST.forEach(k=>{const s=p.sk[k];let d=dvAge(a,k)+form+gauss()*1.1;if(d>0)d*=dvBrake(p,k);
   p.sk[k]=clamp(s+dvRound(d),25,Math.max(s,p.mx[k]));
   if(a>=30)p.mx[k]=Math.max(p.sk[k],p.mx[k]-(rnd()*2|0))})};
 // ---------- weekly growth (all teams) ----------
 devWeek=function(){const gains=[];R.pl.forEach(p=>{if(p.tid<0||p.age>26||p.inj)return;const k0=devPick(p);if(!k0)return;
   p.dxp=(p.dxp||0)+(p.age<=23?1:.6)*Math.max(.25,dvBrake(p,k0))*dvCoachX(p);if(p.dxp<DEVN)return;p.dxp-=DEVN;p.sk[k0]++;
   if(p.tid===0)gains.push(`${p.n} +1 ${k0=='skl'?(SKN[p.g]||'skill').toLowerCase():({spd:'speed',str:'strength',awr:'awareness'})[k0]}`)});
  if(gains.length)addNews(`Development: ${gains.slice(0,4).join(', ')}${gains.length>4?` and ${gains.length-4} more`:''}.`)};
 // ---------- training points ----------
 {const _trn=trn;trn=function(id,k){const p=R.pl.find(q=>q.id==id);
  if(!p||p.tid!==0||!ST.includes(k)||p.sk[k]>=p.mx[k])return _trn(id,k);
  const c=dvCost(p,k);if(!dvLeft(p)){VW.dvMsg=`${p.n} has had all ${DV_CAP} of his training boosts this season. Rest up, champ.`;return pp(id)}
  if(R.pts<c){VW.dvMsg=`The next +1 for ${p.n} costs ${c} training points. You have ${R.pts}.`;return pp(id)}
  const v=p.sk[k];R.pts-=c-1;_trn(id,k);
  if(p.sk[k]>v){dvUse(p);VW.dvMsg=`+1 for ${p.n} (${c} point${c==1?'':'s'}).`;save();pp(id)}else{R.pts+=c-1;save()}}}
 if(typeof dsTrain=='function'){const _dt=dsTrain;dsTrain=function(id,gk){const p=R.pl.find(q=>q.id==id);
  if(!p||p.tid!==0)return _dt(id,gk);const c=dvCost(p);
  if(!dvLeft(p)){VW.dsMsg=`${p.n} has had all ${DV_CAP} of his training boosts this season.`;return pp(id)}
  if(R.pts<c){VW.dsMsg=`Training ${p.n} costs ${c} points right now. You have ${R.pts}.`;return pp(id)}
  const b=R.pts;R.pts-=c-1;_dt(id,gk);if(R.pts<b-(c-1)){dvUse(p);save()}else{R.pts+=c-1;save();pp(id)}}}
 // the player page says what training costs now
 {const _pp=pp;pp=function(id,...a){const r=_pp(id,...a);try{const p=R.pl.find(q=>q.id==id),m=$('modal');if(!p||p.tid!==0||CAR()||!m)return r;
  m.querySelectorAll('.rbar').forEach(el=>{const mm=(el.getAttribute('onclick')||'').match(/'(\w+)'\)/);if(!mm||!ST.includes(mm[1]))return;const k=mm[1],c=dvCost(p,k),ok=p.sk[k]<p.mx[k]&&dvLeft(p)&&R.pts>=c;
   el.classList.toggle('can',ok);el.title=p.sk[k]>=p.mx[k]?'At his ceiling':!dvLeft(p)?'No training boosts left this season':`Tap to train (${c} point${c==1?'':'s'})`});
  const at=m.querySelector('.rbars')||[...m.querySelectorAll('h3')].find(x=>/^Ratings/.test(x.textContent));
  if(at&&!m.querySelector('.dv2n'))at.insertAdjacentHTML('afterend',`<p class="small dv2n">${VW.dvMsg?`<b class="w">${esc(VW.dvMsg)}</b> `:''}Training: the next +1 costs about ${dvCost(p)} point${dvCost(p)==1?'':'s'} (more for stars and vets). Boosts left this season: ${dvLeft(p)} of ${DV_CAP}. You have ${R.pts} points.</p>`);
  VW.dvMsg=null}catch(e){console.error(e)}return r}}
 // ---------- deeper draft classes ----------
 {const _ds=draftStart;draftStart=function(...a){const r=_ds.apply(this,a);try{R.pl.forEach(p=>{if(p.tid!==-2||p.dv2)return;p.dv2=1;const b=DV_DRAFT+Math.round(gauss()*1.5);
   ST.forEach(k=>{p.sk[k]=clamp(p.sk[k]+b,25,90);p.mx[k]=clamp(Math.max(p.mx[k]+b,p.sk[k]),p.sk[k],99)});if(typeof dsInit=='function'&&p.ds)try{dsInit(p);p.dsg=p.g}catch(e){}})}catch(e){console.error(e)}return r}}
}

// ---------- CPU teams: offseason coaching and their own coordinators ----------
// Each CPU team's coaches give some of their players a few boosts (like your training points, capped the same way).
function dvAiCamp(){const iq=IQ(),per=Math.round(1+2*iq);   // Rookie 1, Pro 2, All-Pro and Legend 3 boosts a player
 for(let t=T0();t<32;t++){const pl=teamPl(t).filter(p=>p.age<=29&&ST.some(k=>p.sk[k]<p.mx[k])).sort((a,b)=>ovr(b,1)-ovr(a,1)).slice(0,20);
  pl.forEach(p=>{for(let i=0;i<per;i++){if(rnd()>.75)continue;const ks=ST.filter(k=>p.sk[k]<p.mx[k]);if(!ks.length)break;const k=ks.sort((a,b)=>WT[p.g][ST.indexOf(b)]-WT[p.g][ST.indexOf(a)])[rnd()<.6?0:(rnd()*ks.length|0)];p.sk[k]++}})}}
function dvStaffInit(){if(!R||!DV_AI_STAFF)return;if(Array.isArray(R.cst)&&R.cst.length==32)return;const iq=IQ(),lv=()=>clamp(Math.round(.6+2.2*iq+gauss()*.9),0,5);R.cst=[...Array(32)].map(()=>({oc:lv(),dc:lv()}))}
function dvStaffSeason(){if(!DV_AI_STAFF)return;dvStaffInit();const T=R.lg.t,iq=IQ();
 R.cst.forEach((c,i)=>{if(i===0)return;const t=T[i],g=t.w+t.l+t.t,wp=g?(t.w+.5*t.t)/g:.5;
  ['oc','dc'].forEach(k=>{if(wp<.35&&rnd()<.5)c[k]=clamp(Math.round(.6+2.2*iq+gauss()*1.1),0,5);   // a bad year: new coordinator
   else if(rnd()<.25)c[k]=clamp(c[k]+(rnd()<.55?1:-1),0,5)})})}   // coaches get better (or poached)
const dvStaff=t=>DV_AI_STAFF&&R&&Array.isArray(R.cst)&&R.cst[t]&&t!==0?R.cst[t]:null;
{const _tr=teamR;teamR=function(tid){const r=_tr(tid);try{const c=dvStaff(tid);if(c)return r+(c.oc+c.dc)*.5}catch(e){}return r}}
// in your games the CPU's coordinators add to their players the same way yours do (+2 per level)
{const _su=setup;setup=function(...a){const r=_su.apply(this,a);try{const c=G&&G.opp&&dvStaff(G.opp.i);if(c&&P&&!G.chal&&!G.olf&&!G.prac&&!G.tut&&!G.drill)P.off.concat(P.def).forEach(p=>{if(p.t=='C')p.o+=2*(p.s=='O'?c.oc:c.dc)})}catch(e){console.error(e)}return r}}
{const _ns=newSeason;newSeason=function(...a){const ran=!R.aged;const r=_ns.apply(this,a);try{if(DV_ON&&ran)dvAiCamp();dvStaffSeason();R.lg.t.forEach((t,i)=>{t.r=Math.round(teamR(i))});save()}catch(e){console.error(e)}return r}}
// your coaching staff page shows how the league's coordinators stack up
if(typeof staff=='function'){const _sf=staff;staff=function(...a){const r=_sf.apply(this,a);try{if(!DV_AI_STAFF||!R.cst)return r;const c=R.cst.slice(1),av=k=>(c.reduce((s,x)=>s+x[k],0)/c.length).toFixed(1),h=$('modal').querySelector('h1');
  if(h)h.insertAdjacentHTML('afterend',`<p class="small dim">Around the league, CPU coordinators average level ${av('oc')} on offense and ${av('dc')} on defense. They get +2 per level in games too.</p>`)}catch(e){}return r}}
try{dvStaffInit()}catch(e){console.error(e)}
