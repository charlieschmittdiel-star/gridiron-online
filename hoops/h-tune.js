'use strict';
// B11: scoring and pace tuning (plus the passing-lane balance it depends on).
// Before: CPU-vs-CPU games were fine, but games you play came out at about 24-29 points a team with 4-minute
// quarters (about 75-85 over a full 48), with a lot of dead time and long possessions.
// The interception fix in h-oob.js (passing lanes used to switch off after one try per defender) made passes
// very risky, so this file also sets how often a defender in the lane actually gets a look at a pass.
// All numbers are in TUNE so they're easy to adjust.
{const add=[['On the court','tune','Scoring and pace tuning','Games score like real basketball for the quarter length you pick (about 80-110 a team over a full 48 minutes): quicker dead balls, a bit more pace and fairer passing lanes.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const TUNE={
 laneLook:.25,      // chance a defender in the passing lane gets a real look at a pass (plus a bit for good stealers)
 lobLook:.6,        // lobs are harder to jump (times the above)
 deadK:.6,          // dead-ball pauses are this long compared to before
 shotK:.04,         // small boost to every make chance in games you play (the defense got better at contesting in other files)
 openK:.035,        // extra for an open look (nearest defender 6+ ft away)
 autoK:.4,          // CPU-vs-CPU ("sim the rest") already scored right, so it only gets this share of the two boosts above
 paceK:1.04         // players move this much faster (more possessions per minute)
};
const tuneOn=()=>feat('tune');
// ---------- passing lanes ----------
// (a pass right out of the passer's hands is hard to jump: a quarter of the usual chance)
{const _bs=ballStep;ballStep=function(dt){const b=G.b;if(tuneOn()&&b&&b.st=='pass'&&b.z<8&&b.fr){b.lk=b.lk||new Set();
   const kn=Math.min(1,(b.t+dt)/b.T),nx=b.sx+(b.tx-b.sx)*kn,ny=b.sy+(b.ty-b.sy)*kn;   // where the ball will be after this step
   onT(opp(b.fr.t)).forEach(d=>{if(b.lk.has(d)||(d.cd.ic>0))return;if(Math.hypot(d.x-b.x,d.y-b.y)>=1.8&&Math.hypot(d.x-nx,d.y-ny)>=1.8)return;b.lk.add(d);
    const k=b.t/(b.T||1),ch=clamp(TUNE.laneLook+(d.p.sk.stl-60)*.008,.15,.6)*(b.lob?TUNE.lobLook:1)*(k<.22?.25:1);if(rnd()>=ch)d.cd.ic=Math.max(.15,b.T-b.t+.15)})}
  return _bs(dt)}}
// smart pass (E): weigh the passing lane much more, so the obvious pass isn't the one that gets picked
{const _sp=smartPass;smartPass=function(lob){if(!tuneOn())return _sp(lob);const e=G.ctl,b=G.b;if(!e||b.st!='held'||b.h!==e)return;const mv=moveVec();
  // only consider passes with a clean lane if there are any; then the direction you're pushing and who's open
  const all=onT(e.t).filter(r=>r!==e).map(r=>({r,risk:passRisk(e,r)}));const safe=all.filter(o=>o.risk<.22);const L=safe.length?safe:all;let best=null,bs=-1e9;
  L.forEach(({r,risk})=>{const dx=r.x-e.x,dy=r.y-e.y,d=Math.hypot(dx,dy)||1;let s=Math.min(openness(r),12)*1.2-risk*30-d*.05;if(mv)s+=((dx*mv[0]+dy*mv[1])/d)*8;
   if(lob){const hx=hoopX(G.dir[e.t]);s+=-Math.hypot(r.x-hx,r.y-25)*.6}if(s>bs){bs=s;best=r}});
  if(best)passTo(e,best,lob)}}
// ---------- quicker dead balls ----------
{const _db=deadBall;deadBall=function(t,fn){return _db(t*(tuneOn()?TUNE.deadK:1),fn)}}
// ---------- make chances ----------
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);if(!tuneOn()||!e||!e.p||info.d>30)return r;const f=G&&G.auto?TUNE.autoK:1;let p=r.p+TUNE.shotK*f;if(r.cd>=6)p+=TUNE.openK*f;r.p=clamp(p,.02,.97);return r}}
// ---------- pace ----------
{const _ts=topSpd;topSpd=function(e){const v=_ts(e);return tuneOn()?v*TUNE.paceK:v}}
