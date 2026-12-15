'use strict';
// Pick up your dribble, the full version (Dec 13). Builds on the pick-up in h-hand.js. Load it last.
//  Button: U (keyboard), the "Pick up" touch button, or clicking the right stick on a controller.
//  The ball gets picked up when: you press U, you pump fake (G or double tap), or a pass reaches you while you're
//    standing still (moving when the ball arrives = you catch it on the run and start dribbling).
//  Not dribbled yet since you got it (triple threat): push a direction and you start dribbling.
//  Already dribbled: you can't dribble again. A direction now makes you LEAN that way instead of pivoting; shoot while
//    leaning (or holding the direction) and it's a fadeaway that way.
//  Ball in your hands: much harder to steal (half of all reaches just bounce off, and your handles count as far better
//    for the rest), pokes work even less, and your jump shots go in more often with a wider green window.
//  The defender knows you can't drive any more: he gets right up on you (about 2 ft instead of 3) with a hand up.
//  Shooting off the dribble has a short gather first (the meter waits a moment before it fills). With the ball
//    already in your hands there's no wait. Layups and dunks have no gather.
// Wraps pickUp, catchBall, userControls, startShot, meterStep, releaseShot, stealTry, defAI, ballStep, poseOf, hStep,
// keysHTML. Turned on and off with the "Pick up your dribble" switch. All numbers are in HP.
const HP={
 delay:.18,                                  // seconds of gather before the meter fills, off the dribble
 still:3,                                    // ft/s: slower than this when the ball arrives = standing still
 leanK:9,leanBall:.6,leanMin:.35,           // how fast the lean follows the stick; how far out the ball goes (ft); lean needed for a fadeaway
 steal:{han:40,whiff:.5},poke:.2,           // picked-up ball: handles boost vs steals, share of reaches that just miss; poke chance multiplier
 shot:.06,win:1.3,                           // picked-up ball: make chance added, green window size
 def:{gap:1.9,pdK:.01,min:1.4,max:2.4,k:1.05,hand:24}}; // tight defense on a dead ball: gap (ft), better perimeter D gets closer, speed, hand up inside this range
const hpOn=()=>feat('pickup');
// the picked-up numbers in h-hand.js
try{HH.pick.shot=HP.shot;HH.pick.win=HP.win;HH.poke.pick=HP.poke}catch(e){}
try{const f=HFEATS.find(x=>x[1]=='pickup');if(f)f[3]='U (or the right stick on a controller) picks up your dribble. Pump fakes and a pass to a man standing still do too. Before you dribble you can still go; after, you can only lean, pass or shoot. Better shots, very hard to steal, but your man gets right up on you.'}catch(e){}
// controller: right stick click
try{if(typeof PADMAP!='undefined'&&!PADMAP[11])PADMAP[11]='KeyU'}catch(e){}
// picking it up: a dead ball if he has dribbled since he got it, triple threat if he hasn't
function hpPick(e,msg){e.hold=e.pkDrib?'dead':'live';
 if(e.hold=='dead')hhFx(e,msg||'PICKED UP · no dribble','#fbbf24',1);else hhFx(e,'TRIPLE THREAT · can still drive','#93c5fd',.9)}
pickUp=function(){const e=G&&G.ctl;if(!hpOn()||!hhU(e)||!hhHas(e)||e.hold||e.mv||e.euro||e.dkGo||(G.meter&&G.meter.e===e))return;
 e.vx*=.3;e.vy*=.3;hpPick(e)};
// a pass to a man who is standing still when it gets there (h-hand.js checks his speed when it's thrown)
{const _cb=catchBall;catchBall=function(r){const b=G&&G.b,pass=!!(b&&b.st=='pass'&&b.to===r),sp=r?Math.hypot(r.vx||0,r.vy||0):99;_cb(r);
  try{if(hpOn()&&pass&&sp<HP.still&&hhU(r)&&hhHas(r)&&!r.hold){r.hold='live';r.pkDrib=false;hhFx(r,'TRIPLE THREAT','#93c5fd',.8)}}catch(x){}}}
// has he dribbled since he got it? and a pump fake picks the ball up
let HPH=null;
{const _st=hStep;hStep=function(dt){_st(dt);try{if(!G||!G.ent)return;const b=G.b;
  if(b.st!='held'||!b.h)HPH=null;else{const h=b.h;if(h!==HPH){HPH=h;h.pkDrib=false}
   if(!h.hold)h.pkDrib=true;
   if(hpOn()&&G.phase=='live'&&!h.hold&&hhU(h)&&h.act&&h.act.k=='fake'){h.vx*=.3;h.vy*=.3;hpPick(h,'PUMP FAKE · picked up')}}
  G.ent.forEach(e=>{if(e.pkLean&&!(e.hold=='dead'&&hhHas(e)))e.pkLean=null})}catch(err){console.error(err)}}}
// a dead ball: the stick leans him that way (no stepping, no pivot turn)
{const _uc=userControls;userControls=function(e,dt){const fa=e&&e.fa;const r=_uc(e,dt);
  try{if(hpOn()&&G&&!G.auto&&e&&e.hold=='dead'&&hhHas(e)&&!(G.meter&&G.meter.e===e)){const mv=moveVec();e.tx=0;e.ty=0;if(fa!=null)e.fa=fa;
    const L=e.pkLean||(e.pkLean={x:0,y:0}),k=Math.min(1,dt*HP.leanK);L.x+=((mv?mv[0]:0)-L.x)*k;L.y+=((mv?mv[1]:0)-L.y)*k;return true}}catch(x){}return r}}
// shooting: a gather off the dribble, none with the ball in his hands; leaning = a fadeaway
{const _ss=startShot;startShot=function(){const e=G&&G.ctl,ok=!!(hpOn()&&e&&hhU(e)&&hhHas(e)&&!G.meter),drib=ok&&!e.hold;let set=false;
  if(ok&&e.hold=='dead'&&!moveVec()&&e.pkLean){const L=e.pkLean,l=Math.hypot(L.x,L.y);
   if(l>HP.leanMin&&shotInfo(e,e.x,e.y).d>=6){e.runK='fade';e.fadeReq=1;e.fadeDir=[L.x/l,L.y/l];set=true}}
  const r=_ss();
  try{const m=G.meter;
   if(set&&!(m&&m.e===e)&&G.b.st=='held'&&G.b.h===e){e.runK=null;e.fadeReq=0;e.fadeDir=null}      // no shot after all
   if(drib&&m&&m.e===e&&!m.close&&HP.delay>0)m.pkDl=HP.delay}catch(x){}return r}}
// the meter waits during the gather (everything else in the meter step keeps going)
{const _ms=meterStep;meterStep=function(dt){const m=G&&G.meter;if(!(m&&m.pkDl>0))return _ms(dt);m.pkDl-=dt;const t0=m.t;const r=_ms(dt);if(G.meter===m)m.t=t0;return r}}
// let go during the gather: no shot (rather than a brick)
{const _rs=releaseShot;releaseShot=function(){const m=G&&G.meter;if(!(m&&m.pkDl>0))return _rs();const e=m.e;G.meter=null;
  if(e){if(e.act&&e.act.k=='gather')e.act=null;e.runK=null;e.fadeReq=0;e.fadeDir=null;if(G.ct&&G.ct.e===e)G.ct=null;hhFx(e,'TOO QUICK','#94a3b8',.6)}}}
// a ball in his hands is very hard to steal
{const _st=stealTry;stealTry=function(d,...a){const b=G&&G.b,h=b&&b.st=='held'?b.h:null;
  if(!hpOn()||!h||!h.hold||!d||h.t===d.t)return _st(d,...a);
  if(!((d.cd.st||0)>0)&&dist(d,h)<=3.4&&rnd()<HP.steal.whiff){d.cd.st=.9;d.act={k:'reach',t:0};if(d===G.ctl)hhFx(d,'BALL PROTECTED','#94a3b8',.7);return false}
  const sk=h.p.sk,o=sk.han;sk.han=o+HP.steal.han;try{return _st(d,...a)}finally{sk.han=o}}}
// his defender knows he can't drive: right up on him with a hand up
{const _d=defAI;defAI=function(e,dt){const r=_d(e,dt);try{if(!hpOn()||!G||G.auto||G.phase!='live')return r;const b=G.b,m=e.man;
  if(b.st!='held'||!m||b.h!==m||m.t===e.t||m.hold!='dead'||(typeof userE=='function'&&userE(e)))return r;
  if(e.stun>0||e.bite>0||(e.z||0)>.3||(G.meter&&G.meter.e===m))return r;
  const hx=hoopX(G.dir[opp(e.t)]),ux=hx-m.x,uy=25-m.y,l=Math.hypot(ux,uy)||1,gap=clamp(HP.def.gap-((e.p.sk.pd||60)-60)*HP.def.pdK,HP.def.min,HP.def.max);
  seek(e,m.x+ux/l*gap,m.y+uy/l*gap,HP.def.k);
  if(dist(e,m)<4&&shotInfo(m,m.x,m.y).d<HP.def.hand)e.hu=Math.max(e.hu||0,.3)}catch(err){}return r}}
// the lean: the ball goes out the way he leans, and his shoulders and hands go with it
{const _bs=ballStep;ballStep=function(dt){const r=_bs(dt);try{const b=G&&G.b,h=b&&b.st=='held'?b.h:null;if(h&&h.hold=='dead'&&h.pkLean){b.x+=h.pkLean.x*HP.leanBall;b.y+=h.pkLean.y*HP.leanBall}}catch(x){}return r}}
{const _po=poseOf;poseOf=function(e,o){const P0=_po(e,o);try{const L=e&&e.hold=='dead'&&e.pkLean;if(L&&hhHeldPose(e)){const mag=Math.hypot(L.x,L.y);if(mag>.05){
   P0.lean+=L.x*.06*o.H;P0.c+=mag*.02*o.H;const dx=L.x*HP.leanBall*S;['L','R'].forEach(s=>{const h=P0.hand[s];if(h)P0.hand[s]=[h[0]+dx,h[1]]})}}}catch(x){}return P0}}
// the controls page
{const _kh=keysHTML;keysHTML=function(){const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;let h=_kh();if(!hpOn())return h;
  h=h.replace('Pick up your dribble (better shot and pass, harder to steal, no more dribbling)','Pick up your dribble (better shot and pass, very hard to steal; after a dribble you can\'t dribble again). Controller: click the right stick');
  return h+`<table class="t"><tr><th colspan="2">Ball in your hands</th></tr>${r('Pump fakes and catching a pass while standing still also pick it up','G / double tap')}${r('Before your first dribble: start dribbling','Direction')}${r('After dribbling: lean (shoot while leaning = fadeaway)','Direction')}${r('Shots off the dribble have a short gather; none with the ball in your hands','Space')}</table>`}}
