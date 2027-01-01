'use strict';
// Run game (football). Handoffs used to get about 2 yards: the back ran into his own quarterback and pushed him down the
// field, then got stuck on the backs of his own linemen (bump.js). On inside runs the receivers ran their routes instead of
// blocking, every safety and corner charged the ball the instant it was handed off, and the back started from a standstill.
//  0) The quarterback gets out of the way after a handoff, and the back slips past him and past his own blockers.
//  1) Receivers block on inside runs. Once the back has the ball everybody without it blocks (edge runs already did this,
//     see screens.js). On an RPO they wait until it can't be thrown any more. A block in space doesn't last forever.
//  2) Defenders have to see that it's a run. For a moment after the handoff a corner stays with his man and a safety sits
//     where he is (linebackers hardly wait). Awareness, a smarter CPU and a run-stopping call make that shorter, and anyone the
//     runner gets close to plays him right away. A right guess (dguess.js) skips it.
//  3) Pursuit angles (tackle2.js) are less perfect near the line on inside runs.
//  4) The back takes the ball on the move, so Momentum running (more.js) doesn't start him from zero.
//  5) A back the CPU runs hits the hole. He used to run sideways behind the line until the safeties got there.
// The same for both sides and online. Designed quarterback runs count too (QB Draw,
// Power, Keeper). Passes, kicks, sneaks, scrambles and trick plays are left as they were. Everything that can be tuned is in RGC.
// Wraps step, mv, bumpSkip, angAim, tackleMod, RR and bbRoom (carbrain.js). Load it after dguess.js.
{const add=[['On the field','rungame','Better run game','On handoffs the receivers block, corners and safeties need a moment to see that it is a run, and the back hits the hole at speed.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{t2Cat('run','rungame')}catch(e){}
const RGC={
 read:{CB:.45,S:.3,LB:.15},   // seconds after the handoff before they come up, for an average player
 aware:.006,            // ... less for every point of awareness over 60
 iq:.25,                // ... and this share less for the smartest CPU
 stop:.6,               // ... times this when the defense called a run stopper
 edge:.3,               // ... times this on an edge run (they see that one coming, and its blocks were good already)
 near:5,                // yards: closer than this to the runner nobody waits
 ang:.9,                // how much of the pursuit angle they get on an inside run (1 = all of it) ...
 far:5,                 // ... until the back is this many yards past the line
 sure:1.45,             // past that, tackles on him are this much surer (game.js makes every tackle on a handoff 20% harder, and he is in the open now)
 squeeze:.8,            // his speed in traffic right behind his blocks (share; it is .65 for everybody else)
 go:.75,                // the back's speed as he takes the ball (share of his top speed)
 way:[.8,1.25],         // how far to the side a CPU back looks behind the line: up the middle, and to his side on an edge run (radians)
 side:9,                // ... and how much he dislikes going wider than that
 hold:[1.6,3.2],        // how long a receiver or back holds a block on a linebacker or defensive back (seconds)
 shed:12};              // how much better those get off his block (rating points)

// the handoff being played right now: {t: when, c: the back}, or null
function rgRun(){const R0=P&&P.rg;return R0&&G.phase=='play'&&!P.over&&!P.kr&&P.run&&P.b.st=='carry'&&P.b.c===R0.c?R0:null}
const rgTrick=f=>!!(f&&(f.flea||f.hbp||f.rev||f.wrp||f.hkl));
function rgStart(){const b=P.b,c=b.c;if(!feat('rungame')||G.drill||!P.run||P.kr||P.kk||b.st!='carry'||!c||c===P.off[0]&&!(P.pf2&&P.pf2.qbk)||!P.off.includes(c)||rgTrick(P.pf))return;
 P.rg={t:P.t,c,go:0};const edge=P.scx&&P.scx.kind=='edge',stop=(edge?RGC.edge:1)*(/blitz|goal|all out|run/i.test(P.dpn||'')?RGC.stop:1);
 P.def.forEach(p=>{const s=RGC.read[p.pos];p.rgT=0;if(!s||p.rush)return;
  const aw=DS2()?fs(p,'prc'):(p.sk&&p.sk.awr)||60;p.rgT=P.t+Math.max(.08,(s-(aw-60)*RGC.aware)*(cpuT(p.t)?1+RGC.iq*(.5-IQ())*2:1)*stop*(.8+.4*rnd()))})}
// still reading it? (not the man somebody is steering, and not when they guessed the run)
function rgReads(p,c){return P.t<p.rgT&&!p.eng&&!p.fall&&!p.gone&&!(p.bite>0)&&!(p.stun>0)&&!ctlD(p)&&!(P.rpoR&&!P.rpoR.done&&P.rpoR.d===p)&&dist(p,c)>RGC.near}

{const _st=step;step=function(dt,...a){let sv=null;
 try{if(P&&G.phase=='play'&&!P.over&&P.b){if(P.b.st=='carry'&&!P.rgS){P.rgS=1;rgStart()}
  const S=rgRun();if(S){const d=G.dir,c=S.c,q=P.off[0];
   // the quarterback steps away from the back's side (unless he is yours and you are moving him)
   if(q!==c&&P.t-S.t<.7&&!q.eng&&!q.fall&&!(CAR()&&typeof careerMe=='function'&&careerMe()===q)){if(!S.qs)S.qs=Math.abs(q.y-c.y)>.3?Math.sign(q.y-c.y):offUp();mv(q,q.x-d*.8,clamp(q.y+S.qs*2,1,52),3.2,dt)}
   if(!P.scr&&(!(P.pf&&P.pf.rpo)||P.t>1.1||(c.x-P.L)*d>0))P.scr=1;   // (from here on the game treats it like a run with blockers out front)
   if(!P.scx)P.off.forEach((o,i)=>{const t=o.eng;if(i<1||i>5||!t||t.eng!==o||t.i<4){o.rgH=0;return}
    o.rgH=(o.rgH||0)+dt;if(!o.rgM)o.rgM=RGC.hold[0]+rnd()*(RGC.hold[1]-RGC.hold[0]);
    if(o.rgH>o.rgM){o.rgH=o.rgM=0;o.eng=t.eng=null;t.cool=.6;o.cool=.6;o.rt=0}});
   if(!(typeof dgAhead=='function'&&dgAhead()))sv=P.def.filter(p=>rgReads(p,c)).map(p=>[p,p.x,p.y])}}}catch(e){console.error(e)}
 const P0=P,r=_st.call(this,dt,...a);
 try{if(sv&&P===P0&&rgRun())sv.forEach(([p,x,y])=>{if(p.eng||p.fall||p.gone)return;p.x=x;p.y=y;const m=p.cover;
  // a corner stays with his man, everybody else shuffles over a little
  if(m&&!m.fall&&!m.eng)mv(p,m.x+m.vx*.2+G.dir*1.5,m.y,p.spd*.8,dt);else mv(p,x,y+clamp(P.rg.c.y-y,-4,4),p.spd*.3,dt)})}catch(e){console.error(e)}return r}}
// he takes it on the move
{const _mv=mv;mv=function(p,...a){const S=P&&P.rg;if(S&&p===S.c&&!S.go&&P.b.c===p){S.go=1;if(P.t-S.t<.6)p.cs=Math.max(p.cs||0,Math.hypot(p.vx||0,p.vy||0),p.spd*RGC.go)}
 if(S&&p===S.c&&p.drag<RGC.squeeze&&rgRun())p.drag=RGC.squeeze;return _mv.call(this,p,...a)}}
{const _bs=bumpSkip;bumpSkip=function(a,b,...x){if(a.s=='O'&&b.s=='O'){const S=rgRun();if(S&&(a===S.c||b===S.c))return true}return _bs.call(this,a,b,...x)}}
{const _aa=angAim;angAim=function(p,tx,ty,...a){const t=_aa.call(this,p,tx,ty,...a);if(!t)return t;const S=rgRun();return !S||P.scx||(S.c.x-P.L)*G.dir>RGC.far?t:[tx+(t[0]-tx)*RGC.ang,ty+(t[1]-ty)*RGC.ang]}}
{const _tm=tackleMod;tackleMod=function(p,h,...a){const m=_tm.call(this,p,h,...a),S=rgRun();return S&&h===S.c&&(h.x-P.L)*G.dir>RGC.far?m*RGC.sure:m}}
{const _rr=RR;RR=function(t,...a){const v=_rr.call(this,t,...a),o=t&&t.eng;return o&&t.i>=4&&o.i>=1&&o.i<=5&&!P.scx&&rgRun()?v+RGC.shed:v}}
// behind the line a CPU back looks for a hole in front of him, not one across the field
{const _br=bbRoom;bbRoom=function(c,a,...x){const r=_br.call(this,c,a,...x),S=rgRun();if(!S||c!==S.c||(c.x-P.L)*G.dir>.8)return r;
 const e=P.scx&&P.scx.kind=='edge'?P.scx.side:0,w=!e?RGC.way[0]:a*e>0?RGC.way[1]:.4;return r-Math.max(0,Math.abs(a)-w)*RGC.side}}
