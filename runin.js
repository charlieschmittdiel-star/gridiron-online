'use strict';
// Running to the line (football). Builds on tempo.js (Tempo: no huddle and chew clock).
//  - While you call a play, your offense runs from where the last play ended to its spots at the line of scrimmage:
//      No huddle: a sprint.   Normal: a run.   Chew clock: a jog.
//    (The tempo you picked before the play, the same one that sets the walk-up time.)
//  - It is only a picture. The time that comes off the clock was worked out in tempo.js when the last play ended and
//    nothing here changes it. Players really are at their spots the whole time.
//  - The moment you call a play (or audible) the animation stops and everyone is at the spots, the usual pre-snap screen.
// Only for your offense in real games, on the same plays tempo.js adds a walk-up to (not after kickoffs, punts or scores).
// Wraps setup, applyPlay, draw and pose. The speeds are in RIN_SPD (yards per second).
{const a=['Presentation','runin','Running to the line','While you call a play, your offense runs to its spots at the line: a sprint in no huddle, a run in normal tempo and a jog on chew clock. It is only a picture: the time off the clock doesn\'t change. Calling a play skips it.'];
 if(!FEATS.some(f=>f[1]==a[1])){let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)}}
try{if(typeof pclCat=='function')pclCat('look','runin')}catch(e){}
const RIN_SPD={nh:9.5,n:6.5,cc:3.8},   // yards per second: sprint, run, jog
 RIN_CAP=9;                             // nobody takes longer than this to get there (seconds)
let RIN=null;

// where everyone was when the last play ended, and who has to go where
{const _su=setup;setup=function(...a){const old=P&&P.off?P.off.map(p=>[p.x,p.y]):null;RIN=null;
  const r=_su.apply(this,a);
  try{if(feat('runin')&&old&&P&&P.wk&&P.off&&old.length==P.off.length&&G.phase=='pre'){
    const base=RIN_SPD[P.wk.t]||RIN_SPD.n;
    const list=P.off.map((p,i)=>{const o=old[i],dist=Math.hypot(p.x-o[0],p.y-o[1]);
     // a little different pace for each player, and anyone far away speeds up so he gets there within the cap
     const sp=Math.max(base*(.93+((i*7)%5)*.035),dist/RIN_CAP);return{p,x0:o[0],y0:o[1],dist,sp}}).filter(e=>e.dist>.8);
    if(list.length)RIN={t:0,last:0,list}}}catch(e){console.error(e)}
  return r}}
// calling a play (or an audible) skips it
{const _ap=applyPlay;applyPlay=function(...a){RIN=null;return _ap.apply(this,a)}}

// draw everyone partway there: positions, speed and facing are only changed while the picture is drawn
{const _dr=draw;draw=function(...a){
  if(!RIN)return _dr.apply(this,a);
  const now=performance.now()/1000;
  if(!G||!P||G.phase!='pre'||G.ch){RIN=null;return _dr.apply(this,a)}
  const still=G.paused||!$('modal').hidden;
  if(!still)RIN.t+=Math.min(.05,RIN.last?now-RIN.last:0);RIN.last=now;
  const sv=[];let live=0;
  RIN.list.forEach(e=>{const p=e.p,f=Math.min(1,RIN.t*e.sp/e.dist);if(f>=1)return;live++;
   const tx=p.x,ty=p.y,vx=(tx-e.x0)/e.dist*e.sp,vy=(ty-e.y0)/e.dist*e.sp;
   sv.push([p,p.x,p.y,p.vx,p.vy,p.fa]);
   p.x=e.x0+(tx-e.x0)*f;p.y=e.y0+(ty-e.y0)*f;p.vx=vx;p.vy=vy;if(Math.abs(vx)>.3)p.fa=vx>0?0:Math.PI;p.rin=1});
  if(!live){RIN=null;return _dr.apply(this,a)}
  try{return _dr.apply(this,a)}
  finally{sv.forEach(([p,x,y,vx,vy,fa])=>{p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.fa=fa;p.rin=0})}}}
// a running pose for them (before the snap the game only draws a stance)
{const _ps=pose;pose=function(p,t,line){const o=_ps.apply(this,arguments);
  try{if(p&&p.rin&&o&&o.F&&o.A){const sp=Math.hypot(p.vx||0,p.vy||0),w=t*(5+Math.min(sp,9)*.95)+p.i*1.7,amp=Math.min(1,sp/7);
    for(let j=0;j<2;j++){const a=w+j*Math.PI,s=Math.sin(a),lf=Math.max(0,Math.cos(a)),s2=-s;
     o.F[j]=[s*(1.2+amp),lf*(.8+1.1*amp)];
     if(o.ball!==j)o.A[j]=[[s2*(.5+.6*amp)+.3,6.9+Math.max(0,s2)*.5*amp],[s2*(1+amp)+.9,5.9+Math.max(0,s2)*1.6*amp]]}
    o.d=Math.abs(Math.sin(w))*.32*amp;o.l=Math.max(.45,Math.min(1.3,.45+sp*.08))}}catch(e){}
  return o}}
