'use strict';
// Handling the ball, shots on the move, tougher finishes, fewer whistles, and a few helpers.
//  Shots on the move: shoot while running and the shot fits the run. Running toward the hoop: close = layup (as
//    before), mid range = floater, far = a running shot that is hard to make. Running any other way = a fadeaway
//    that drifts the way you were going.
//  Pick up your dribble (U): a set shooter's shot (a bit better, a slightly wider green window), quicker passes that
//    are harder to pick off, and a ball that's hard to steal. But you can't dribble again: no moving, no dribble moves,
//    only pivot, pass, shoot or pump fake. Hold a direction while you shoot = a fadeaway that way.
//    A pass to someone standing still: he catches it holding the ball (triple threat). Move and he starts dribbling;
//    pick it up again and he can't dribble any more.
//  Poke steal (U on defense): a quick swipe that works well against a ball handler who is standing still, less well
//    against one who's moving (and lunging at a moving man costs you a step), and badly against a picked-up ball.
//  Tougher finishes: layups and dunks depend a lot more on who's in the way, and are easier to block.
//  Closeouts shrink the green: a defender who gets close while your meter fills (from any side) shrinks the window,
//    and the GOOD / EARLY / LATE bands shrink with it instead of stopping at a minimum size.
//  CPU attacks open lanes: when nobody is between a CPU ball handler and the rim, he takes the drive, even over a
//    pass or a shot he would have picked.
//  Fewer fouls: shooting fouls, reach-ins and blocking fouls are called about half as often. The Settings page has a
//    "Foul calls" slider (200% = as before).
//  Ball-chase help: while a loose ball or rebound is in the air near you, your player runs to where it will come
//    down. Push away from it and he lets you go. Its own switch.
//  Settings: shot meter speed and foul calls sliders, and Sandbox mode (every trade goes through, no salary cap).
// Wraps startShot, shotKind, shoot, makeProb, meterWin, meterStep, shMeter, userControls, hKey, catchBall, passTo,
// ballStep, stealTry, startMove, burst, handlerAI, defAI, hStep, drawHUD, keysHTML, setUI, tradeOK, tradeOK2,
// signFA, negOffer. All numbers are in HH.
{const add=[['On the court','runshot','Shots on the move','Shoot while running: toward the hoop you get a layup up close, a floater from mid range, and a hard running shot from far out. Running any other way gives a fadeaway.'],
 ['On the court','pickup','Pick up your dribble','U picks up your dribble: better shots, quicker and safer passes, harder to steal, but you can\'t dribble again. A pass to a man standing still is caught in triple threat.'],
 ['On the court','poke','Poke steal','On defense, U is a quick poke at the ball. It works best on a ball handler standing still.'],
 ['On the court','rimcov','Tougher finishes in traffic','Layups and dunks depend a lot more on who\'s guarding the rim, and are easier to block. Wide open ones are easier.'],
 ['On the court','closeup','Closeouts shrink the green','A defender who closes out on you from any side while the meter fills shrinks the green window.'],
 ['On the court','opendrv','CPU attacks open lanes','A CPU ball handler with an open lane to the rim takes the drive, even over a pass or a jump shot.'],
 ['Controls','chase','Ball-chase help','Your player runs to a loose ball or rebound while it\'s in the air. Push away from it to take over.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const C=id=>FCATS.find(c=>c[0]==id);C('shoot')[2]+=' runshot rimcov closeup';C('move')[2]+=' pickup';C('def')[2]+=' poke opendrv';C('ctl')[2]+=' chase'}catch(e){}
const HH={
 run:{min:6,toward:.55,float:17,runK:.12,runD:.006,fadeV:6},           // ft/s to count as running; share of speed toward the hoop; floater range; running-shot penalty
 pick:{shot:.025,win:1.15,pass:.85,pasK:20,stealK:25,still:3},          // picked-up ball: make chance, green window, pass time, pass and handle boosts; "standing still" speed
 poke:{cd:1,reach:3.3,base:.08,still:.30,stillV:2.5,pick:.45,foul:.04,cpu:.22},
 rim:{open:.05,c25:-.05,c0:-.10,more:-.04,jump:-.03,blk:.08},           // layups and dunks: open, guarded, smothered, each extra man, a defender in the air; extra block chance
 foul:{shot:.65,reach:.55,drive:.55},                                     // share of fouls still called at the default slider setting
 chase:{range:18,blend:.85},close:{min:.5}};
const hhU=e=>!!(G&&!G.auto&&e&&e===G.ctl&&e.t===0);
const hhHas=e=>!!(G&&G.phase=='live'&&G.b.st=='held'&&G.b.h===e);
const hhFx=(e,t,c,d)=>{try{if(typeof mvFx=='function')mvFx(e,t,c,d||.9)}catch(x){}};
const hhMt=()=>clamp(ltNum('hMtSpd',1),.4,2.5),hhFoul=()=>clamp(ltNum('hFoulK',1),0,2);
// ---------- shots on the move ----------
function runIntent(e){const info=shotInfo(e,e.x,e.y);if(info.d<6)return null;
 if(e.hold=='dead'){const mv=moveVec();return mv?{k:'fade',dir:mv}:null}
 const sp=Math.hypot(e.vx||0,e.vy||0);if(sp<HH.run.min)return null;const ux=(info.hx-e.x)/info.d,uy=(25-e.y)/info.d,tw=((e.vx||0)*ux+(e.vy||0)*uy)/sp;
 if(tw>HH.run.toward)return info.d<HH.run.float?{k:'float'}:{k:'runner'};
 return{k:'fade',dir:[e.vx/sp,e.vy/sp]}}
{const _ss=startShot;startShot=function(){const e=G&&G.ctl;
  if(e&&hhU(e)&&hhHas(e)&&!G.meter&&(feat('runshot')||e.hold=='dead'&&feat('pickup'))){const r=runIntent(e);if(r){e.runK=r.k;if(r.k=='fade'){e.fadeReq=1;e.fadeDir=r.dir}}}
  return _ss()}}
{const _sk=shotKind;shotKind=function(e,info){const k=e&&e.runK;if(k&&info.d>=4.6&&!(e.act&&e.act.k=='dunk')){if(k=='float')return'float';if(k=='runner')return'runner';if(k=='fade'&&info.d<30)return'fade'}return _sk(e,info)}}
try{KINDN.runner='Running shot'}catch(e){}
// ---------- the make chance: running shots, a set shooter, layups and dunks in traffic ----------
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);if(!e||!e.p||!G)return r;let p=r.p;
  if(e.kind=='runner')p-=HH.run.runK+Math.max(0,info.d-HH.run.float)*HH.run.runD;
  if(e.hold&&feat('pickup')&&r.typ!='rim'&&r.typ!='dunk'&&G.b.st=='held'&&G.b.h===e)p+=HH.pick.shot;
  if(feat('rimcov')&&(r.typ=='rim'||r.typ=='dunk'||(r.typ=='close'&&info.d<7))){const cd=r.cd,de=r.cdE;let n=0;onT(opp(e.t)).forEach(d=>{if(!(d.stun>0)&&dist(d,e)<4)n++});
   let a=cd>6?HH.rim.open:cd>4?0:cd>2.5?HH.rim.c25:HH.rim.c0;if(n>1)a+=HH.rim.more*(n-1);
   if(de&&cd<4){if((de.z||0)>.5||de.hu>0)a+=HH.rim.jump;a-=(ftOf(de.p)-ftOf(e.p))*.03+((de.p.sk.blk||60)-60)*.0015}
   if(r.typ=='dunk')a*=.75;if(r.typ=='close')a*=.5;p+=a}
  r.p=clamp(p,r.p<.02?r.p:.02,.97);return r}}
// shoot: extra blocks at the rim, fewer shooting fouls, and clearing the shot-on-the-move state
{const _s=shoot;shoot=function(e,q){if(!G||!e)return _s(e,q);const ct=G.ct&&G.ct.e===e?G.ct:null,was=G.b&&G.b.st;
  const go=()=>!G.drill&&feat('fouls')&&was=='held'&&G.b.h===e&&rnd()>=HH.foul.shot*hhFoul()?noFouls(()=>_s(e,q)):_s(e,q);
  try{const r=go();const b=G.b;
   if(feat('rimcov')&&was=='held'&&b&&b.st=='shot'&&b.sh===e&&(b.typ=='rim'||b.typ=='dunk')&&!b.blk&&!b.foul){let best=null,bd=99;
    onT(opp(e.t)).forEach(d=>{if(d.stun>0)return;let dd=dist(d,e);if(ct){const o=ct.defs.find(x=>x.d===d);if(o)dd=Math.max(dd,o.dd)}if(dd<bd){bd=dd;best=d}});
    if(best&&bd<4){const bp=HH.rim.blk*Math.pow((best.p.sk.blk||55)/60,1.5)*(1+(ftOf(best.p)-ftOf(e.p))*.3+((best.p.sk.vert||60)-60)/150)*((best.z||0)>.3?1.5:1)*(bd<2.5?1.3:1)*(b.typ=='dunk'?.7:1);
     if(rnd()<clamp(bp,0,.4)){b.blk=best;b.make=false;b.fx=null}}}
   return r}finally{e.runK=null;e.fadeDir=null}}}
// ---------- fewer fouls ----------
{const _st=stealTry;stealTry=function(d){const b=G&&G.b;if(!G||G.drill||!feat('fouls')||!b||b.st!='held')return _st(d);const h=b.h;
  const run=()=>rnd()>=HH.foul.reach*hhFoul()?noFouls(()=>_st(d)):_st(d);
  // a picked-up ball is hard to steal: run it with better handles for him
  if(h&&h.hold&&feat('pickup')){const sk=h.p.sk,o=sk.han;sk.han=o+HH.pick.stealK;try{return run()}finally{sk.han=o}}return run()}}
{const _h=handlerAI;handlerAI=function(e,dt){if(!G||G.drill||!feat('fouls'))return _h(e,dt);return rnd()>=HH.foul.drive*hhFoul()?noFouls(()=>_h(e,dt)):_h(e,dt)}}
// ---------- the CPU takes an open lane ----------
{const _h=handlerAI;handlerAI=function(e,dt){try{if(!feat('opendrv')||(typeof userE=='function'&&userE(e))||!hhHas(e)||e.drv>0||e.mv||e.back>0||e.euro||e.dkGo)return _h(e,dt);
  const s=G.dir[e.t],hx=hoopX(s),d=Math.hypot(e.x-hx,e.y-25);if(d<7||d>30||Math.abs(e.x-hx)>40||G.meter&&G.meter.e===e)return _h(e,dt);
  e.cd.od=(e.cd.od||0)-dt;if(e.cd.od>0)return _h(e,dt);e.cd.od=.25;
  const lane=onT(opp(e.t)).filter(x=>{if(x.stun>0)return false;const u=(x.x-e.x)*s;if(u<-1||u>Math.abs(hx-e.x)+2)return false;const ly=e.y+(25-e.y)*clamp(u/Math.max(1,Math.abs(hx-e.x)),0,1);return Math.abs(x.y-ly)<4.5}).length;
  const m=e.man,beat=!m||(m.x-e.x)*s<0||dist(m,e)>5||m.stun>0||m.bite>0;
  if(lane===0&&beat&&rnd()<.55+.4*IQ(e.t))e.drv=1.6}catch(err){}return _h(e,dt)}}
// ---------- picking up the dribble ----------
function pickUp(){const e=G&&G.ctl;if(!feat('pickup')||!hhU(e)||!hhHas(e)||e.hold||e.mv||e.euro||e.dkGo||(G.meter&&G.meter.e===e))return;
 e.hold='dead';e.vx*=.3;e.vy*=.3;hhFx(e,'PICKED UP · no dribble','#fbbf24',1)}
// who the pass went to and whether he was standing still when it was thrown
{const _p=passTo;passTo=function(e,r,lob){const was=G&&G.b&&G.b.st,hold=e&&e.hold;const out=_p(e,r,lob);try{const b=G.b;if(was=='held'&&b.st=='pass'&&b.fr===e){b.rs=Math.hypot(r.vx||0,r.vy||0);
   if(hold&&feat('pickup')){b.T*=HH.pick.pass;b.pk=1}}}catch(x){}return out}}
{const _cb=catchBall;catchBall=function(r){const b=G&&G.b,still=b&&b.st=='pass'&&b.to===r&&b.rs!=null&&b.rs<HH.pick.still;_cb(r);
  try{if(feat('pickup')&&still&&hhU(r)&&hhHas(r)){r.hold='live';hhFx(r,'TRIPLE THREAT','#93c5fd',.8)}}catch(x){}}}
// a pass thrown from a picked-up ball: harder to pick off (the passer counts as a better passer while it's in the air)
{const _bs=ballStep;ballStep=function(dt){const b=G&&G.b;let fr=null,o=0;if(b&&b.st=='pass'&&b.pk&&b.fr&&b.fr.p){fr=b.fr.p.sk;o=fr.pas;fr.pas=o+HH.pick.pasK}
  try{_bs(dt)}finally{if(fr)fr.pas=o}
  // the ball sits in his hands instead of bouncing
  const n=G&&G.b;if(n&&n.st=='held'&&n.h&&n.h.hold){const h=n.h;n.x=h.x+Math.cos(h.fa||0)*.55;n.y=h.y+Math.sin(h.fa||0)*.35;n.z=ftOf(h.p)*.62}}}
{const _mw=meterWin;meterWin=function(p,k){const w=_mw(p,k);return k!='ft'&&G&&G.meter&&G.meter.e&&G.meter.e.hold&&feat('pickup')?w*HH.pick.win:w}}
// no dribble moves once it's picked up; a move from triple threat starts the dribble
if(typeof startMove=='function'){const _sm=startMove;startMove=function(e,k){if(e&&e.hold=='dead'&&feat('pickup')){if(hhU(e))hhFx(e,'NO DRIBBLE','#fbbf24',.7);return false}if(e&&e.hold=='live')e.hold=null;return _sm(e,k)}}
if(typeof burst=='function'){const _bu=burst;burst=function(e){if(e&&e.hold=='dead'&&feat('pickup')){hhFx(e,'NO DRIBBLE','#fbbf24',.7);return}if(e&&e.hold=='live')e.hold=null;return _bu(e)}}
// ---------- poke steal ----------
function poke(d){if(!feat('poke')||!d||!G||G.phase!='live')return false;const b=G.b;if(b.st!='held'||b.h.t===d.t)return false;
 if((d.cd.pk||0)>0){if(hhU(d)||d===G.ctl)hhFx(d,'COOLDOWN','#64748b',.5);return false}d.cd.pk=HH.poke.cd;d.act={k:'reach',t:0};
 const h=b.h,dd=dist(d,h);if(dd>HH.poke.reach){if(d===G.ctl)hhFx(d,'TOO FAR','#94a3b8',.6);return false}
 const sp=Math.hypot(h.vx||0,h.vy||0),still=sp<HH.poke.stillV;
 let p=HH.poke.base+(d.p.sk.stl-h.p.sk.han)/250-(dd-2)*.04+(still?HH.poke.still:-.04*Math.min(1,(sp-HH.poke.stillV)/8));
 if(h.hold)p*=HH.poke.pick;if(h.mv)p*=.5;p=clamp(p,.02,.6);
 if(rnd()<p){bx(d,'stl');bx(h,'tov');say(`Poked away by ${d.p.ln}!`,1.4);G.ev.push('steal');h.hold=null;hhFx(d,'POKED IT','#4ade80',1);
  G.b={st:'loose',x:h.x,y:h.y,z:2,vx:(d.x-h.x)*2+(rnd()-.5)*4,vy:(d.y-h.y)*2+(rnd()-.5)*4,vz:2,t:0,stl:d};return true}
 if(!still){d.stun=Math.max(d.stun||0,.3);d.bite=Math.max(d.bite||0,.25)}   // lunging at a man on the move costs a step
 if(feat('fouls')&&!G.drill&&rnd()<HH.poke.foul*hhFoul()*(still?.6:1.3)){foulOn(d,h);say(`Reach-in: ${d.p.ln} slapped ${h.p.ln}'s arm`,2);try{if(typeof foulHit=='function')foulHit(d,h,false)}catch(x){}
  if(G.tf[d.t]>=5){ftStart(h,2);return true}deadBall(.8,()=>giveBall(h.t,'side',Math.max(G.shot,14)));return true}
 if(d===G.ctl)hhFx(d,still?'MISSED':'MISSED · LOST A STEP','#f87171',.8);return false}
// the CPU pokes at you when you stand still with the ball
{const _d=defAI;defAI=function(e,dt){const r=_d(e,dt);try{if(!feat('poke')||!G||G.auto||G.phase!='live')return r;const b=G.b;if(b.st!='held'||b.h.t===e.t||b.h!==G.ctl||e.man!==b.h||(typeof userE=='function'&&userE(e)))return r;
  const h=b.h;if(Math.hypot(h.vx||0,h.vy||0)<HH.poke.stillV&&dist(e,h)<3&&rnd()<dt*HH.poke.cpu*IQ(e.t)*(e.p.sk.stl/65))poke(e)}catch(err){}return r}}
// ---------- ball-chase help ----------
function landSpot(b,e){let x=b.x,y=b.y,z=b.z||0,vx=b.vx||0,vy=b.vy||0,vz=b.vz||0;const reach=ftOf(e.p)+1.3,dt=1/30;
 for(let i=0;i<60;i++){if(z<=reach&&(vz<=0||z<=1))return[x,y];x+=vx*dt;y+=vy*dt;z+=vz*dt;vz-=32*dt;if(z<=0){z=0;vz=-vz*.55;if(vz<1.5)vz=0;vx*=.86;vy*=.86}}return[x,y]}
// ---------- your player: fadeaway drift, a picked-up ball, chasing the ball ----------
{const _uc=userControls;userControls=function(e,dt){if(!G||G.auto)return _uc(e,dt);
  // a fadeaway on the move drifts the way he was going
  if(G.meter&&G.meter.e===e&&e.fadeReq&&e.fadeDir){e.tx=e.fadeDir[0]*HH.run.fadeV;e.ty=e.fadeDir[1]*HH.run.fadeV;return true}
  if(e.hold&&hhHas(e)&&feat('pickup')&&!(G.meter&&G.meter.e===e)){const mv=moveVec();
   if(e.hold=='live'&&mv){e.hold=null}                                       // he starts his dribble
   else{e.tx=0;e.ty=0;if(mv)e.fa=Math.atan2(mv[1],mv[0]);return true}}        // pivot only
  if(feat('chase')&&G.b.st=='loose'&&G.phase=='live'){const [lx,ly]=landSpot(G.b,e),dx=lx-e.x,dy=ly-e.y,dd=Math.hypot(dx,dy);
   if(dd<HH.chase.range&&dd>.3){const mv=moveVec();let ux=dx/dd,uy=dy/dd;
    if(!mv||(mv[0]*dx+mv[1]*dy)/dd>-.3){if(mv){const bx2=mv[0]+ux*HH.chase.blend,by2=mv[1]+uy*HH.chase.blend,l=Math.hypot(bx2,by2)||1;ux=bx2/l;uy=by2/l}
     const v=topSpd(e)*(e.spr?1.15:1);e.tx=ux*v;e.ty=uy*v;G.ctlInput=!!mv;return true}}}
  return _uc(e,dt)}}
// ---------- keys ----------
const HH_DRIB=['KeyR','KeyJ','KeyK','KeyL','KeyB','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
{const _k=hKey;hKey=function(code,down){if(!G||!G.live||G.paused||G.phase!='live')return _k(code,down);const e=G.ctl,off=G.poss===0;
  if(code=='KeyU'){if(down&&e){if(off)pickUp();else poke(e)}return}
  if(off&&e&&hhHas(e)&&e.hold=='dead'&&feat('pickup')){
   if(HH_DRIB.includes(code)){if(down)hhFx(e,'NO DRIBBLE','#fbbf24',.7);return}
   if(code=='KeyZ'){if(down&&!G.meter){e.fadeReq=1;startShot();if(!(G.meter&&G.meter.e===e))e.fadeReq=0}else if(!down&&G.meter&&G.meter.e===e)releaseShot();return}
   if(code=='KeyI'&&down&&typeof mvDir=='function'&&mvDir(e)[2]>4.4){hhFx(e,'NO DRIBBLE','#fbbf24',.7);return}}
  if(off&&e&&hhHas(e)&&e.hold=='live'&&down&&HH_DRIB.includes(code))e.hold=null;   // a dribble move from triple threat
  return _k(code,down)}}
if(typeof legend=='function'){const _lg=legend;legend=function(){_lg();try{if(!feat('legend')||!LEGEND||G.auto||(feat('touch')&&('ontouchstart' in window||navigator.maxTouchPoints>0)))return;const e=G.ctl;if(!e||G.phase=='ft')return;
  const off=G.poss===0,has=off&&hhHas(e);let t=null;if(has&&feat('pickup'))t=e.hold=='dead'?'U  picked up: pass, shoot, lean':'U  pick up dribble';else if(!off&&feat('poke'))t='U  poke steal (best vs still)';if(!t)return;
  CX.font='800 11px system-ui,sans-serif';const w=212,x=VW-w-10,y=VH-48+4;CX.fillStyle='rgba(15,23,42,.72)';CX.fillRect(x,y,w,18);CX.textAlign='left';CX.textBaseline='middle';CX.fillStyle='#fde047';CX.fillText(t,x+10,y+9)}catch(x){}}}
try{if(typeof TCH2!='undefined'&&!TCH2.some(t=>t[0]=='KeyU'))TCH2.push(['KeyU','Pick up','Poke'])}catch(e){}
// ---------- closeouts shrink the green, and the meter speed slider ----------
{const _ms=meterStep;meterStep=function(dt){const m=G&&G.meter,k=hhMt();const r=_ms(dt*k);
  try{if(m&&G.meter===m&&feat('closeup')&&feat('openmt')&&!G.auto){const e=m.e,f=openF(e),near=onT(opp(e.t)).some(d=>dist(d,e)<4.6);
    if(m.f0==null)m.f0=G.mwF||1;if(near&&(m.fmin==null||f<m.fmin))m.fmin=f;
    if(m.fmin!=null&&m.fmin<(G.mwF||1)){G.mwF=m.fmin;if(!m.cu&&m.f0-m.fmin>.12){m.cu=1;hhFx(e,'CLOSED OUT','#fb923c',.8)}}}}catch(err){}return r}}
// the GOOD / EARLY / LATE / WAY bands had a minimum size, so a closeout stopped shrinking them; now they shrink too
const hhFl=()=>feat('closeup')&&G&&!G.auto&&G.mwF&&G.mwF<1?Math.max(HH.close.min,G.mwF):1;
if(typeof SHT!='undefined')SHT.G.forEach((g,i)=>{if(i>3)return;const f0=g[5];Object.defineProperty(g,5,{get:()=>f0*hhFl(),configurable:true})});
if(typeof shMeter=='function')shMeter=function(){const mt=G.meter,lm=G.lastMeter&&G.lastMeter.t>0?G.lastMeter:null;if(!(mt||lm)||!G.ctl||G.ft)return;const e=mt?mt.e:G.ctl;if(!e||!e.p)return;
 const [gx,gy]=P(e.x,e.y,0),h=ftOf(e.p)*S*HZ,x=gx+S*1.8,y=gy-h-6,H=h*.95,v=mt?Math.min(1.3,mt.t/MT):lm.v,w=Math.max(.012,meterWin(e.p,mt?mt.k:'mid')*(mt&&mt.close?1.15:1));if(!isFinite(x)||!isFinite(y)||H<4)return;
 const fl=hhFl(),Y=t=>y+H*(1-t/1.3);CX.fillStyle='rgba(15,23,42,.9)';CX.fillRect(x-2,y-2,12,H+4);
 const gw=Math.max(w*1.5,.06*fl),pw=Math.max(w*.6,.018*fl);CX.fillStyle='rgba(163,230,53,.45)';CX.fillRect(x,Y(.93+gw),8,Y(.93-gw)-Y(.93+gw));CX.fillStyle='#22c55e';CX.fillRect(x,Y(.93+pw),8,Math.max(2,Y(.93-pw)-Y(.93+pw)));
 const f=Math.min(1.3,v);CX.fillStyle=mt?'rgba(248,250,252,.95)':(G.relFx&&G.relFx.col||'#f8fafc');CX.fillRect(x+2,Y(f),4,y+H-Y(f));CX.fillStyle='#fff';CX.fillRect(x-3,Y(f)-1,14,2)};
// ---------- housekeeping each step ----------
{const _st=hStep;hStep=function(dt){_st(dt);if(!G||!G.ent)return;const b=G.b;
  G.ent.forEach(e=>{if(e.cd&&e.cd.pk>0)e.cd.pk-=dt;if(e.hold&&!(b.st=='held'&&b.h===e))e.hold=null;if(e.runK&&!(G.meter&&G.meter.e===e))e.runK=null;if(e.fadeDir&&!(G.meter&&G.meter.e===e))e.fadeDir=null})}}
// the picked-up ball is held at the chest in both hands (no dribble bounce)
const hhHeldPose=e=>!!(e&&e.hold&&hhHas(e)&&!(e.act&&['shot','lay','dunk','gather','pass','fake'].includes(e.act.k)));
if(typeof m3BallZ=='function'){const _bz=m3BallZ;m3BallZ=function(e){return hhHeldPose(e)?ftOf(e.p)*.68:_bz(e)}}
let HHBZ=null;const hhBZ=e=>ftOf(e.p)*.32+1.1;
{const _db=drawBall;drawBall=function(){const b=G&&G.b,h=b&&b.st=='held'?b.h:null;if(!hhHeldPose(h))return _db();const a=h.act,z=h.z;h.act={k:'gather',t:.3};h.z=(z||0)-hhBZ(h);HHBZ=h;try{return _db()}finally{h.act=a;h.z=z;HHBZ=null}}}
// (the broadcast view works out the height itself)
if(typeof pvZ=='function'){const _pz=pvZ;pvZ=function(e){const r=_pz(e);return e&&e===HHBZ?r-hhBZ(e):r}}
{const _po=poseOf;poseOf=function(e,o){const P0=_po(e,o);try{if(hhHeldPose(e)&&typeof m3BallZ=='function'){const face=o.face,bx0=o.gx+face*.7*S,by=o.y0-m3BallZ(e)*S*HZ;
   P0.hand.L=[bx0-.045*o.H,by+.02*o.H];P0.hand.R=[bx0+.045*o.H,by+.02*o.H];P0.c=.02*o.H}}catch(x){}return P0}}
// a tag over your player while the ball is picked up
{const _dh=drawHUD;drawHUD=function(){_dh();try{const e=G&&G.ctl;if(!e||!e.hold||G.rp||G.auto||!hhHas(e))return;const [gx,gy]=P(e.x,e.y,0);if(!isFinite(gx))return;
  const h=ftOf(e.p)*S*HZ*(PROJ&&typeof HV!='undefined'?HV.BIG*1.1:1),t=e.hold=='dead'?'PICKED UP':'TRIPLE THREAT',y=gy+S*1.4;CX.font='800 10px system-ui,sans-serif';CX.textAlign='center';CX.textBaseline='middle';
  const w=CX.measureText(t).width+12;CX.fillStyle='rgba(15,23,42,.8)';CX.fillRect(gx-w/2,y-8,w,16);CX.fillStyle=e.hold=='dead'?'#fbbf24':'#93c5fd';CX.fillText(t,gx,y)}catch(x){}}}
{const _kh=keysHTML;keysHTML=function(){const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;return _kh()+`<div class="cols"><table class="t"><tr><th colspan="2">Ball handling</th></tr>${r('Pick up your dribble (better shot and pass, harder to steal, no more dribbling)','U')}${r('Fadeaway with the ball picked up: hold a direction and shoot','Direction + Space')}${r('Shoot while running: floater toward the hoop, fadeaway any other way','Run + Space')}</table>
 <table class="t"><tr><th colspan="2">Defense</th></tr>${r('Poke steal (best on a man standing still)','U')}</table></div>`}}
// ---------- settings: sliders and Sandbox mode ----------
{const _su=setUI;setUI=function(){_su();try{const m=$('mainpg');if(!m)return;m.insertAdjacentHTML('beforeend',`<div class="card lt-card"><h3>Timing and calls</h3>
  ${ltSlider('hMtSpd','Shot meter speed',.5,2,.05,1,'How fast the shot, layup and free throw meters fill. Lower is slower and easier to time.',['Slower','Faster'])}
  ${ltSlider('hCtrW','Move timing windows',.5,2,.05,1,'How long the timing window is for reading dribble moves on defense (the arrow counters), for you and the CPU. Higher is easier.',['Shorter','Longer'])}
  ${ltSlider('hFoulK','Foul calls',0,2,.05,1,'100% is the new normal (about half the fouls of before). 200% calls fouls like before; 0% calls none.',['None','More'])}</div>
  <div class="card lt-card"><h3>Cheats</h3>${ltSbxHTML('hSave','Every trade goes through (CPU teams always say yes) and the salary cap is ignored for your trades and signings. Only for this league.')}</div>`)}catch(e){}}}
// Sandbox mode: trades always work (roster sizes still count) and the cap doesn't stop your signings
['tradeOK','tradeOK2'].forEach(n=>{const f=window[n];if(typeof f!='function')return;window[n]=function(...a){const r=f.apply(this,a);if(r===true||!ltSbx())return r;return/too few|too many|roster/i.test(r)?r:true}});
// (salaries are set to 0 only for the moment the cap is checked; any save during that moment waits until they're back)
let HHDEF=0,HHPEND=0;{const _hs=hSave;hSave=function(...a){if(HHDEF){HHPEND=1;return}return _hs.apply(this,a)}}
function hhNoCap(fn){if(!ltSbx())return fn();const mine=teamPl(0),sv=mine.map(p=>[p,p.sal]);mine.forEach(p=>p.sal=0);HHDEF=1;HHPEND=0;
 try{return fn()}finally{sv.forEach(([p,s])=>{if(p.sal===0)p.sal=s});HHDEF=0;if(HHPEND){HHPEND=0;hSave()}}}
['signFA','negOffer'].forEach(n=>{const f=window[n];if(typeof f!='function')return;window[n]=function(...a){return hhNoCap(()=>f.apply(this,a))}});
