'use strict';
// Dec 13 list (Hardwood Lab). Everything wraps what's there; load it after h-tw10.js. The numbers are in T13.
//  1. The AI makes you pay (CPU team and your AI teammates):
//     - a defender who's slowed (beaten by a move, caught on a screen, lunged at a steal) or in the air (bit on a
//       pump fake, jumped to contest) gets attacked: the ball handler drives right past him, or takes the open shot
//       if the man was only slowed and he's a shooter
//     - a teammate whose man is slowed or in the air cuts to the rim, and the ball handler finds him
//     - a wide-open teammate with a better look gets the ball (counting slowed / airborne defenders as out of the play)
//     - on defense, a ball handler who's slowed or stuck in the air holding the ball gets jumped for a steal
//  2. Steals: the defender reaches toward the ball (not away from it while he's sliding or running), the ball pops
//     into his hands on the side he's facing, and once he has it he turns up the floor instead of backpedaling the
//     wrong way.
//  3. Mismatches: teams go after size and overall advantages. A player guarded by someone much shorter posts him up;
//     one guarded by a much worse player takes him one on one; the ball handler feeds whoever has the best
//     mismatch, and a bigger or better lineup leans into it (more post-ups and drives, fewer threes).
{const add=[['On the court','exploit','CPU makes you pay','The AI attacks defenders who are slowed or in the air, finds the open man, and jumps on a slowed ball handler.'],
 ['On the court','mismatch','Mismatch hunting','Teams post up smaller defenders, isolate weaker ones and feed whoever has the best mismatch.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const T13={
 x:{cd:.18,airZ:.25,near:7,gap:4,drv:1.35,open:5,wide:8,epGain:.08,shotEP:.95,hold:.35,stlR:4.5,stlRate:2.2,cut:10},
 mm:{ht:3,ovr:6,post:[6,16],postT:[1,2.2],postCD:5,iso:[8,28],isoCD:2.5,feed:1.6,team:[1.5,4]}
};
const t13On=k=>feat(k)&&G&&G.phase=='live'&&!G.drill&&!G.viewer;
const t13U=e=>typeof userE=='function'?userE(e):!!(G&&!G.auto&&(e===G.ctl||(G.ctl2&&e===G.ctl2)));
// ---------- 1. making them pay ----------
const t13Slow=x=>(x.slow10>0)||(x.stun>0)||(x.bite>0);
const t13Air=x=>(x.z||0)>T13.x.airZ||((x.z||0)>0&&(x.vz||0)>0);
const t13Weak=x=>!!x&&(t13Slow(x)||t13Air(x));
// who's guarding him: his man, or the closest defender
function t13Guard(r){const D=onT(opp(r.t));return D.find(d=>d.man===r)||D.slice().sort((a,c)=>dist(a,r)-dist(c,r))[0]}
// how open he is when slowed / airborne defenders count as a few feet farther away
function t13Open(r){let m=99;onT(opp(r.t)).forEach(d=>{const v=dist(d,r)+(t13Weak(d)?T13.x.gap:0);if(v<m)m=v});return m}
function t13EP(r){const info=shotInfo(r,r.x,r.y),mp=makeProb(r,info,0);return{ep:mp.p*(info.three?3:2),info}}
// defenders (not slowed or in the air) between him and the rim
function t13Lane(e){const s=G.dir[e.t],hx=hoopX(s);return onT(opp(e.t)).filter(x=>{if(t13Weak(x))return false;const u=(x.x-e.x)*s;if(u<-1||u>Math.abs(hx-e.x)+2)return false;
 const ly=e.y+(25-e.y)*clamp(u/Math.max(1,Math.abs(hx-e.x)),0,1);return Math.abs(x.y-ly)<4.5}).length}
function t13Busy(e){return !!(e.mv||e.euro||e.dkGo||e.pst>0||e.pst13>0||(G.meter&&G.meter.e===e)||(e.act&&['shot','gather','lay','dunk','fake','pass'].includes(e.act.k)))}
function t13Pay(e,dt){const b=G.b,s=G.dir[e.t],hx=hoopX(s),iq=IQ(e.t),X=T13.x;if(Math.abs(e.x-hx)>40||t13Busy(e))return false;
 if(b._h13!==e){b._h13=e;b._t13=0}else b._t13+=dt;
 e.cd.x13=(e.cd.x13||0)-dt;if(e.cd.x13>0)return false;e.cd.x13=X.cd;
 const me=t13EP(e),g=t13Guard(e);
 // his own man is slowed or in the air: go right by him (or take the open shot if he was only slowed)
 if(g&&t13Weak(g)&&dist(g,e)<X.near&&!(e.drv>0)){
  if(!t13Air(g)&&t13Open(e)>=X.open&&me.info.d<25&&me.ep>=X.shotEP&&me.info.d>8&&rnd()<.45+.45*iq){e.cd.dec=.3;shoot(e,gauss()*.04);return true}
  if(!e.hold&&me.info.d>4.5&&me.info.d<32&&t13Lane(e)<=1&&rnd()<.55+.4*iq){e.drv=X.drv;e.back=0;return true}}
 if(b._t13<X.hold)return false;
 // a teammate whose man is slowed / in the air, or who is just wide open with a better look
 let best=null,bs=-9;onT(e.t).forEach(r=>{if(r===e||t13Air(r))return;const risk=passRisk(e,r);if(risk>.28)return;const o=t13Open(r);
  const gr=t13Guard(r),beat=t13Weak(gr)&&o>=X.open,wide=o>=X.wide;if(!beat&&!wide)return;const q=t13EP(r);if(q.info.d>26)return;
  const sc=q.ep+(beat?.12:0)+(r.cut>0?.15:0)+Math.min(o,12)*.02-risk;if(sc>bs){bs=sc;best={r,q,beat}}});
 if(best&&best.q.ep>=Math.max(.9,me.ep+(best.beat?0:X.epGain))&&rnd()<.5+.45*iq){e.cd.dec=.3;e.drv=0;passTo(e,best.r);return true}
 return false}
{const _h=handlerAI;handlerAI=function(e,dt){try{if(t13On('exploit')&&!t13U(e)&&G.b.st=='held'&&G.b.h===e&&t13Pay(e,dt))return}catch(err){console.error(err)}return _h(e,dt)}}
// off the ball: when his man is slowed or in the air, cut to the rim
{const _o=offAI;offAI=function(e,dt){const r=_o(e,dt);try{if(!t13On('exploit')||t13U(e))return r;const b=G.b;if(b.st!='held'||b.h.t!==e.t||b.h===e)return r;
  if(e.scr>0||e.roll>0||e.cut>0||e.pst>0||e.pst13>0)return r;const s=G.dir[e.t],hx=hoopX(s);if(Math.abs(b.h.x-hx)>40||Math.hypot(e.x-hx,e.y-25)<T13.x.cut)return r;
  const g=t13Guard(e);if(g&&t13Weak(g)&&!(e.cd.c13>0)&&rnd()<.5+.45*IQ(e.t)){e.cut=1.1;e.cd.c13=1.5;e.ofs=null;if(typeof aiFx=='function')aiFx(e,'CUT')}
  if(e.cd.c13>0)e.cd.c13-=dt}catch(err){}return r}}
// on defense: a slowed ball handler, or one stuck in the air with the ball, gets jumped
{const _d=defAI;defAI=function(e,dt){try{if(t13On('exploit')&&!t13U(e)&&G.b.st=='held'&&G.b.h.t!==e.t&&!t13Weak(e)){const h=G.b.h;
   const shooting=G.meter&&G.meter.e===h||h.act&&['shot','gather','lay','dunk'].includes(h.act.k);
   if(!shooting&&(t13Slow(h)||t13Air(h)||h.hitT>0)&&dist(e,h)<T13.x.stlR){const near=onT(e.t).filter(x=>!t13U(x)&&!t13Weak(x)).sort((a,c)=>dist(a,h)-dist(c,h))[0];
    if(near===e||e.man===h){seek(e,h.x,h.y,1.05);if(dist(e,h)<3.2&&rnd()<dt*T13.x.stlRate*IQ(e.t))stealTry(e);return}}}}catch(err){console.error(err)}return _d(e,dt)}}
// ---------- 2. steals: turn toward the ball, then up the floor ----------
// The figure faces left or right by cos(fa), and fa follows the way he moves, so a defender sliding or running away
// from the ball reached (and scooped the ball) behind his back, and a defender who stole it while retreating kept
// facing his own basket. Now: while reaching he faces the ball; while a stolen ball pops into his hands he faces it;
// when he gets it he turns toward the basket he's now attacking and stops drifting backward.
const T13S={reach:.5,turn:.35,drift:.3};
function t13FaceTo(e,x,y){const dx=x-e.x,dy=y-e.y;if(Math.hypot(dx,dy)<.05)return;
 // straight up or down the screen: keep the side he already faces
 const side=Math.abs(dx)<.25?(Math.cos(e.fa||0)>=0?.25:-.25):dx;e.fa=Math.atan2(dy,side)}
function t13FaceUp(e){const s=G.dir[e.t];e.fa=Math.atan2((e.vy||0)*.15,s)}
{const _ma=moveAll;moveAll=function(dt,slow){const r=_ma(dt,slow);try{if(!G||!G.ent)return r;const b=G.b;
  G.ent.forEach(e=>{
   if(e.t13up>0){e.t13up-=dt;if(b.st=='held'&&b.h===e&&Math.cos(e.fa||0)*G.dir[e.t]<0&&Math.hypot(e.vx||0,e.vy||0)<topSpd(e)*.6)t13FaceUp(e);return}
   if(b.st=='loose'&&b.scoop&&b.scoop.d===e)return t13FaceTo(e,b.x,b.y);
   if(e.act&&e.act.k=='reach'&&e.act.t<T13S.reach){if(b.st=='held'&&b.h&&b.h.t!==e.t)t13FaceTo(e,b.x,b.y);else if(b.st=='loose'&&b.stl===e)t13FaceTo(e,b.x,b.y)}})}catch(err){console.error(err)}return r}}
// the moment he comes up with it (a steal, a strip or a picked-off pass)
{const _st=hStep;hStep=function(dt){const b0=G&&G.b;const r=_st(dt);try{const b=G&&G.b;if(!b||b===b0||!b0||b.st!='held'||!b.h)return r;const h=b.h;
  const stole=(b0.st=='loose'&&(b0.stl===h||(b0.scoop&&b0.scoop.d===h)))||(b0.st=='pass'&&b0.fr&&b0.fr.t!==h.t);if(!stole)return r;
  const s=G.dir[h.t];if((h.vx||0)*s<0)h.vx*=T13S.drift;t13FaceUp(h);h.t13up=T13S.turn}catch(err){console.error(err)}return r}}
// ---------- 3. mismatches: go after size and overall advantages ----------
// post: inches taller than his defender; iso: overall rating above him. A switch onto a smaller or worse man is the
// usual way one shows up, but a small lineup against a big one makes them too.
function t13MM(r){const g=t13Guard(r);if(!g)return null;const M=T13.mm,ht=(r.p.ht||0)-(g.p.ht||0),ov=ovr(r.p)-ovr(g.p);
 const post=ht>=M.ht?(ht-2)*.1+((r.p.sk.post||50)-55)*.006:0,iso=ov>=M.ovr?(ov-4)*.035:0;return{g,ht,ov,post:Math.max(0,post),iso:Math.max(0,iso),sc:Math.max(post,iso,0)}}
// how much bigger / better this five is than the five guarding it (0 = not at all, 1 = a lot)
function t13Lean(k){const A=onT(k),B=onT(opp(k));if(!A.length||!B.length)return{size:0,ovr:0};const av=(L,f)=>L.reduce((a,e)=>a+f(e.p),0)/L.length,M=T13.mm;
 return{size:clamp((av(A,p=>p.ht||0)-av(B,p=>p.ht||0)-M.team[0])/(M.team[1]-M.team[0]),0,1),ovr:clamp((av(A,ovr)-av(B,ovr)-2)/6,0,1)}}
// a bigger lineup plays inside (fewer threes), a better one attacks
{const _om=offMod;offMod=function(k){const om=_om(k);try{if(!feat('mismatch')||!G||!G.ent||G.phase!='live'||G.drill)return om;const L=t13Lean(k);if(!L.size&&!L.ovr)return om;
  return Object.assign({},om,{three:(om.three||1)*(1-.12*L.size),drive:(om.drive||1)*(1+.12*L.ovr+.06*L.size)})}catch(err){return om}}}
// backing a smaller man down: step in toward the rim, then shoot over him (or kick it out if they double)
function t13Post(e,dt){const s=G.dir[e.t],hx=hoopX(s),d=Math.hypot(e.x-hx,e.y-25);e.pst13-=dt;
 const dbl=onT(opp(e.t)).filter(x=>dist(x,e)<4&&!t13Weak(x)).length>=2;
 if(dbl&&rnd()<dt*3*IQ(e.t)){e.pst13=0;if(passBest(e,-.4))return}
 if(d<6.5||e.pst13<=0||G.shot<2.5){e.pst13=0;e.act={k:'shot',t:0};return shoot(e,gauss()*.04)}
 seek(e,hx-s*3.5,25+(e.y-25)*.6,.4)}
function t13Hunt(e,dt){const b=G.b,s=G.dir[e.t],hx=hoopX(s),d=Math.hypot(e.x-hx,e.y-25),iq=IQ(e.t),M=T13.mm;if(Math.abs(e.x-hx)>40)return false;
 if(b._h14!==e){b._h14=e;b._t14=0}else b._t14+=dt;
 if(e.pst>0||e.drv>0||e.mv||e.euro||e.dkGo||(G.meter&&G.meter.e===e)||e.act&&['shot','gather','lay','dunk','fake','pass'].includes(e.act.k))return false;
 e.cd.m14=(e.cd.m14||0)-dt;e.cd.p13=(e.cd.p13||0)-dt;e.cd.i13=(e.cd.i13||0)-dt;if(e.cd.m14>0)return false;e.cd.m14=.3;
 const L=t13Lean(e.t),me=t13MM(e);
 // he has the mismatch: post the little man / take the worse man one on one
 if(me&&me.post>0&&d>M.post[0]&&d<M.post[1]&&e.cd.p13<=0&&G.shot>5&&rnd()<(.35+.4*iq)*(1+L.size*.5)*Math.min(1,me.post*3)){
  e.cd.p13=M.postCD;e.pst13=M.postT[0]+rnd()*(M.postT[1]-M.postT[0]);if(e.hold=='live')e.hold=null;if(typeof aiFx=='function')aiFx(e,'POST UP');return true}
 if(me&&me.iso>0&&!e.hold&&d>M.iso[0]&&d<M.iso[1]&&e.cd.i13<=0&&t13Lane(e)<=1&&rnd()<(.25+.35*iq)*(1+L.ovr*.5)*Math.min(1,me.iso*4)){
  e.cd.i13=M.isoCD;e.drv=1.4;return true}
 // a teammate has a better one: get him the ball
 if(b._t14<.4)return false;const mine=me?me.sc:0;let best=null,bs=.12;
 onT(e.t).forEach(r=>{if(r===e||t13Air(r))return;const m=t13MM(r);if(!m||m.sc<mine+.1)return;const dr=Math.hypot(r.x-hx,r.y-25);if(m.post>=m.iso&&dr>14)return;if(dr>27)return;
  const risk=passRisk(e,r);if(risk>.3)return;const sc=m.sc-risk;if(sc>bs){bs=sc;best=r}});
 if(best&&rnd()<.3*M.feed*iq*(1+Math.max(L.size,L.ovr)*.5)){passTo(e,best);return true}
 return false}
{const _h=handlerAI;handlerAI=function(e,dt){try{if(feat('mismatch')&&G.phase=='live'&&!G.drill&&!t13U(e)&&G.b.st=='held'&&G.b.h===e){
   if(e.pst13>0){t13Post(e,dt);return}if(t13Hunt(e,dt))return}else if(e.pst13>0)e.pst13=0}catch(err){console.error(err)}return _h(e,dt)}}
// off the ball: a man with a size mismatch goes to the block on his side and calls for it
{const _o=offAI;offAI=function(e,dt){const r=_o(e,dt);try{if(e.pst13>0&&!(G.b.st=='held'&&G.b.h===e))e.pst13=0;if(!feat('mismatch')||G.phase!='live'||G.drill||t13U(e))return r;const b=G.b;
  if(b.st!='held'||b.h.t!==e.t||b.h===e||e.scr>0||e.roll>0||e.cut>0||e.pst>0)return r;const s=G.dir[e.t],hx=hoopX(s);if(Math.abs(b.h.x-hx)>40)return r;
  e.cd.o14=(e.cd.o14||0)-dt;if(e.cd.o14<=0){e.cd.o14=.5;const m=t13MM(e);e.blk14=m&&m.post>.15&&Math.hypot(e.x-hx,e.y-25)<24&&rnd()<.4+.5*IQ(e.t)?(e.y<25?18:32):0}
  if(e.blk14)seek(e,hx-s*7,e.blk14,.85)}catch(err){}return r}}
