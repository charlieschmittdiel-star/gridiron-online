'use strict';
// Pace, the shot meter and how hard shooting is.
//  Slower game: the whole game runs a bit slower when you play (movement, passes, the ball in the air, and the game
//    and shot clocks with them, so scores per quarter stay the same). Sims and "sim the rest" run as before.
//  Quick meter, slow game: the shot meter now fills on real time and quicker than before (about 0.7 s, it used to be
//    slowed down with everything else to about 1.3 s), while the rest of the game slows down harder the moment you
//    start your shot. After you let go it speeds most of the way back up: only a slight slow-mo while the ball is in
//    the air, then full speed.
//  Closing out shrinks the green: if a defender gets into guarding position on you while the meter is filling (close
//    and in front of you, between you and the rim), the green window shrinks right then and stays small for that shot.
//    (Before, only where defenders stood when you started the shot counted.)
//  Tougher shooting: your own shots lose most of the scoring boost that was added for games you play, PERFECT and
//    GOOD releases add less, and the green window is a little narrower. CPU shots and simmed games are unchanged.
// Wraps hStep, meterStep, makeProb, meterWin and drawHUD. All numbers are in PACE.
{const add=[['On the court','pace2','Slower game','The game moves a bit slower when you play: players, passes and the clocks. Sims are not affected.'],
 ['On the court','meter2','Quick meter, slow game','The shot meter fills quickly while the rest of the game slows down. A defender who gets in front of you while it fills shrinks the green window.'],
 ['On the court','shot3','Tougher shooting','Your own shots go in less often, and perfect and good releases add less. CPU shots are unchanged.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='shoot');if(c)c[2]+=' meter2 shot3';const m=FCATS.find(c=>c[0]=='move');if(m)m[2]+=' pace2'}catch(e){}
const PACE={
 game:.85,          // the game runs at this speed when you play (1 = as before)
 meterSlow:.35,     // how fast the rest of the game runs while your shot meter fills (was .55)
 flightSlow:.7,     // after you let go: only slightly slow while the ball is in the air (was .38)
 flightK:.5,        // ...for this share of the flight, then back to full speed
 meterK:1,          // the meter fills at MT (.72 s) of real time times this; it is no longer slowed down with the game
 closeD:4.2,        // a defender this close (feet) and in front of you is in guarding position
 closeShrink:.85,   // ...and the green window shrinks to this share of what being guarded that tightly gives
 userK:-.06,        // your own shots: change to the make chance (cancels most of the +.075 boost from h-tune.js)
 perfQ:.07,goodQ:.02, // what a PERFECT / GOOD release adds (were .10 / .035)
 winK:.9            // green window width
};
const paceOn=()=>feat('pace2')&&G&&!G.auto&&!G.viewer;
function paceK(){return paceOn()?PACE.game:1}
// ---------- a slower game ----------
{const _st=hStep;hStep=function(dt){return _st(dt*paceK())}}
// ---------- the meter fills on real time, the game slows down harder ----------
const m2On=()=>feat('meter2')&&G&&!G.auto;
if(typeof SLOW!='undefined'){const base=SLOW.meter;Object.defineProperty(SLOW,'meter',{get:()=>feat('meter2')?PACE.meterSlow:base,configurable:true});
 // ease into the slow-down almost at once (it used to take about a tenth of a second)
 const fl=SLOW.flight,fk=SLOW.flightK;Object.defineProperty(SLOW,'flight',{get:()=>feat('meter2')?PACE.flightSlow:fl,configurable:true});Object.defineProperty(SLOW,'flightK',{get:()=>feat('meter2')?PACE.flightK:fk,configurable:true});
 const ein=SLOW.easeIn;Object.defineProperty(SLOW,'easeIn',{get:()=>feat('meter2')?.05:ein,configurable:true})}
{const _ms=meterStep;meterStep=function(dt){if(!m2On()||!G.meter)return _ms(dt);const m=G.meter;
  // h-slow.js shrinks this step by the slow-motion factor; undo that so the meter keeps real time
  const ts=typeof SM!='undefined'&&SM.ts>0?SM.ts:1;const r=_ms(dt*(m.close?1:PACE.meterK)/ts);
  if(G.meter===m)try{closeCheck(m)}catch(e){}return r}}
// ---------- a defender getting into guarding position while the meter fills ----------
function guarding(e){const hx=hoopX(G.dir[e.t]),ux=hx-e.x,uy=25-e.y,l=Math.hypot(ux,uy)||1;
 return onT(opp(e.t)).some(d=>{const dx=d.x-e.x,dy=d.y-e.y,dd=Math.hypot(dx,dy);if(dd>PACE.closeD)return false;return dd<2.4||(dx*ux+dy*uy)/((dd||1)*l)>.35})}
function closeCheck(m){if(!feat('openmt'))return;if(G.mwM!==m){G.mwM=m;G.mwCap=null}
 const e=m.e;if(!guarding(e))return;const f=openF(e)*PACE.closeShrink;
 if(G.mwCap==null||f<G.mwCap-.01){const first=G.mwCap==null&&(G.mwF||1)>f+.05;G.mwCap=f;if(first&&typeof mvFx=='function')mvFx(e,'CONTESTED','#fb923c',.8)}
 if(G.mwF==null||G.mwF>G.mwCap)G.mwF=G.mwCap}
// (the window is read from G.mwF at release too, so it stays small once a defender got there)
{const _mw=meterWin;meterWin=function(p,k){const w=_mw(p,k);return k!='ft'&&G&&!G.auto&&feat('shot3')?w*PACE.winK:w}}
// ---------- tougher shooting (your own shots only) ----------
if(typeof SHT!='undefined'){const g=SHT.G,p0=g[0][2],g0=g[1][2];Object.defineProperty(g[0],2,{get:()=>feat('shot3')?PACE.perfQ:p0,configurable:true});Object.defineProperty(g[1],2,{get:()=>feat('shot3')?PACE.goodQ:g0,configurable:true})}
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);if(!feat('shot3')||!G||G.auto||!e||!e.p)return r;
  // only the player you control, and couch Player 2's (CPU teammates shoot as before)
  if(!userE(e)||info.d>40)return r;r.p=clamp(r.p+PACE.userK,.02,.95);return r}}
