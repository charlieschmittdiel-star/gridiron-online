'use strict';
// Harder difficulties (football): two levels above Legend.
//  - Hall of Fame and GOAT: the CPU makes the smart call (almost) every time (play calls, clock, 4th downs, reads).
//  - CPU pass rushers: their moves (bull, swim, rip, spin) beat your blockers more often, they try moves more often,
//    they read your blocker's counter, and they burst to the QB after winning.
//  - CPU cornerbacks: they react to the throw sooner, stay with receivers through their cuts, mirror man coverage
//    tighter, close on the ball faster (GOAT) and bite on head fakes less.
//  - CPU quarterback: under heavy pressure he gets rid of it (open man or throw it away) instead of taking the sack,
//    and he checks off a throw into a defender sitting in the lane when someone else is wide open.
// Nothing here changes player ratings. Rookie to Legend play exactly as before.
// Wraps RR, step, throwAt, cutLag, wrMove, cpuQB and throwTo, so the original code stays intact.
// All the numbers are in HXD: 0 = Legend and below, up to 1 = GOAT.
DIFFS.push(
 {n:'Hall of Fame',iq:.98,x:.5,d:'The CPU nearly always makes the smart call. Its pass rushers win with their moves more often, its cornerbacks react quicker, and its QB avoids sacks and bad throws.'},
 {n:'GOAT',iq:1,x:1,d:'The toughest CPU. Every call is the smart one, its pass rush moves are deadly, its cornerbacks jump on routes and throws, and its QB rarely makes a mistake.'});
const HXD={
 rush:{rate:.4,rr:12,read:12,burst:.3},        // move tries per second (+40%), rush rating bonus, counter read, burst after a win (s)
 cb:{react:.35,cut:.7,mirror:.8,burst:.8,fake:.5}, // quicker on the throw (-35%), cut lag (/1.7), man mirroring, chance to close, head fakes shrugged off
 qb:{panic:2.2,open:2.6,lane:1.3,better:2.5}};    // yards: rusher close, receiver open enough, defender in lane, how much more open the check-off is
const hxS=()=>{try{if(typeof sfHardX=='function'){const v=sfHardX();if(v!=null)return v}const e=DIFFS[R&&R.diff!=null?R.diff:1];return e&&e.x||0}catch(e){return 0}};   // pickup football sets its own level (sfb3.js)
// only in real games against the CPU (not practice, tutorials, drills or two-player)
const hxOn=()=>hxS()>0&&G&&(G.live||G.drill&&G.drill.street)&&P&&!G.tut&&!G.prac&&(!G.drill||!!G.drill.street)&&!(typeof p2on=='function'&&p2on());   // pickup football counts (N12)
const hxCB=p=>p&&p.t=='C'&&p.pos=='CB';

// Trades: the new levels trade as tough as Legend (the trade margin list only had four levels).
{const _te=tradeEval;tradeEval=function(...a){const d=R.diff;if(d<=3)return _te.apply(this,a);R.diff=3;try{return _te.apply(this,a)}finally{R.diff=d}}}

// ---------- pass rush ----------
let HXR=0;   // set while a pass play is being stepped on a harder level
const hxCounter=(t,o)=>(t.mv=='bull'&&o.mv=='anchor')||(t.mv=='swim'&&o.mv=='punch')||(t.mv=='rip'&&o.mv=='slide');
{const _rr=RR;RR=function(t){const v=_rr(t);if(!HXR||!t||t.t!='C'||!t.eng)return v;
  // a move just picked this frame (the blocker guessed his counter): a smart rusher sees it and changes up
  const fresh=t.ml>.69&&t.mt>1&&t.eng.mv;return v+HXD.rush.rr*HXR+(fresh&&hxCounter(t,t.eng)?HXD.rush.read*HXR:0)}}

// ---------- step: rush timing, burst after a win, corners mirroring and closing ----------
{const _st=step;step=function(dt,...a){
  if(!hxOn()||G.phase!='play'||G.poss!='U'||P.kr)return _st.call(this,dt,...a);
  const s=hxS(),b=P.b,pass=!P.run&&b&&b.st=='qb',was=[];
  try{P.def.forEach(t=>{if(t.t=='C'&&t.eng){was.push(t);if(pass)t.mt-=dt*HXD.rush.rate*s}})}catch(e){}
  HXR=pass?s:0;let r;try{r=_st.call(this,dt,...a)}finally{HXR=0}
  try{if(pass)was.forEach(t=>{if(!t.eng&&t.cool>.7)t.boost=Math.max(t.boost||0,.4+HXD.rush.burst*s)});
   const bb=P.b;P.def.forEach(p=>{if(!hxCB(p)||p.eng||p.fall)return;
    // man coverage: keeps a tighter read on his man (the target point catches up faster)
    if(p.cover&&p.cx!=null&&bb.st=='qb'){const v=p.cover,k=Math.min(1,dt*(2.5+MC(p)*.04)*.75*HXD.cb.mirror*s);p.cx+=(v.x-p.cx)*k;p.cy+=(v.y-p.cy)*k}
    // ball in the air near him: a quick corner drives on it
    if(bb.st=='air'&&p.hxB&&bb.t>p.rt&&Math.hypot(p.x-bb.tx,p.y-bb.ty)<16)p.boost=Math.max(p.boost||0,dt*1.01)})}catch(e){console.error(e)}
  return r}}

// ---------- corners: reacting to the throw ----------
{const _ta=throwAt;throwAt=function(...a){const was=P&&P.b&&P.b.st;const r=_ta.apply(this,a);
  try{if(was=='qb'&&P.b.st=='air'&&hxOn()&&G.poss=='U'){const s=hxS();P.def.forEach(p=>{if(!hxCB(p))return;p.rt*=1-HXD.cb.react*s;p.hxB=rnd()<HXD.cb.burst*s})}}catch(e){console.error(e)}return r}}
// after a receiver's cut his corner keeps going the old way for a shorter beat
{const _cl=cutLag;cutLag=function(p,v){if(!v||!(v.brk>0)||!hxCB(p)||!hxOn())return _cl(p,v);const k=1+HXD.cb.cut*hxS(),b=v.brk;v.brk=.55-(.55-b)*k;try{return _cl(p,v)}finally{v.brk=b}}}
// head fakes: a sharp corner often doesn't bite
{const _wm=wrMove;wrMove=function(r,m,...a){const pre=m=='fake'&&hxOn()&&G.poss=='U'?P.def.map(p=>p.bite):null;const out=_wm.call(this,r,m,...a);
  try{if(pre){const s=hxS();P.def.forEach((p,i)=>{if(hxCB(p)&&p.bite>0&&!(pre[i]>0)&&rnd()<HXD.cb.fake*s)p.bite=0})}}catch(e){console.error(e)}return out}}

// ---------- CPU quarterback decisions ----------
// how open a receiver will be when the ball gets there (yards to the nearest defender who isn't rushing or blocked)
function hxOpen(qb,r){const dd=dist(qb,r),t=dd/thr(qb,dd),cx=r.x+r.vx*t,cy=r.y+r.vy*t;let o=99;
 P.def.forEach(p=>{if(p.eng||(p.rush&&dist(p,qb)<8))return;o=Math.min(o,Math.hypot(p.x-cx,p.y-cy)-p.spd*Math.max(0,t-.35)*.6)});return{o,cx,cy}}
const hxReads=()=>P.off.slice(1,6).filter(r=>r.route&&r.route.length&&!r.eng);
const hxCpuQB=()=>hxOn()&&G.poss=='C'&&G.phase=='play'&&P.off[0].t=='C'&&P.b.st=='qb'&&!P.run&&!P.kr;
// heavy pressure: hit the open man or throw it away, don't eat the sack
{const _cq=cpuQB;cpuQB=function(dt,...a){
  try{if(hxCpuQB()&&P.t>.8){const qb=P.off[0],s=hxS(),th=P.def.filter(p=>p.rush&&!p.eng).reduce((m,p)=>Math.min(m,dist(p,qb)),99);
   if(th<HXD.qb.panic&&rnd()<dt*8*s){const best=hxReads().map(r=>({r,o:hxOpen(qb,r).o})).sort((x,y)=>y.o-x.o)[0];
    if(best&&best.o>=HXD.qb.open)return throwTo(best.r);return throwAway()}}}catch(e){console.error(e)}
  return _cq.call(this,dt,...a)}}
// a defender sitting in the throwing lane: check down to a wide-open receiver instead
let HXT=0;
{const _tt=throwTo;throwTo=function(r,...a){
  try{if(!HXT&&r&&hxCpuQB()){const qb=P.off[0],s=hxS(),me=hxOpen(qb,r);
    const lane=P.def.some(p=>{if(p.eng||p.rush)return false;const ax=me.cx-qb.x,ay=me.cy-qb.y,l2=ax*ax+ay*ay||1,w=clamp(((p.x-qb.x)*ax+(p.y-qb.y)*ay)/l2,.25,.95);
     return Math.hypot(qb.x+ax*w-p.x,qb.y+ay*w-p.y)<HXD.qb.lane});
    if(lane&&rnd()<s){const alt=hxReads().filter(q=>q!==r).map(q=>({q,o:hxOpen(qb,q).o})).sort((x,y)=>y.o-x.o)[0];
     if(alt&&alt.o>=Math.max(me.o,0)+HXD.qb.better){HXT=1;try{return _tt.call(this,alt.q,...a)}finally{HXT=0}}}}}catch(e){console.error(e)}
  return _tt.call(this,r,...a)}}
