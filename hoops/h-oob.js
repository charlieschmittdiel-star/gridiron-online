'use strict';
// B2: out of bounds, last touch and inbounds.
// What was wrong:
//  - a defender who poked the ball or deflected a pass out of bounds got the ball (it should go to the offense,
//    since the defender touched it last), and a blocked shot that went out went to the defense too
//  - the shot clock always reset to 24 after the ball went out, even when the offense kept it
//  - a ball handler could be shoved out of bounds by the "players don't overlap" push and lose the ball, or grab a
//    loose ball with a foot out and be called out instantly
//  - after a score or a whistle, the point guard teleported to a spot with the ball
// What happens now:
//  - last touch is tracked properly (steals, deflections, blocks, rim misses), and the right team gets the ball
//  - shot clock: same team keeps it -> keeps the time left (14 if the shot hit the rim); other team -> 24
//  - the ball handler is held inside the lines unless he really walks out
//  - inbounds are automatic and smooth: a teammate walks to the line, waits a beat, and passes it in to the best
//    open teammate (press Pass or Shoot to throw it in right away). Game and shot clocks wait for the inbound.
{const add=[['On the court','inb2','Real inbounds','After a score or a whistle a teammate inbounds the ball from the line with a pass. Off: the point guard just appears with the ball.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const OOBC={walk:1.5,wait:.4,max:2.6,line:.35};   // inbound timing (seconds) and how far inside the line a ball handler is held
const inbOK=()=>feat('inb2')&&G&&!G.drill&&!G.tut&&!G.viewer&&!G.rp;
// ---------- last touch and the right team after the ball goes out ----------
{const _bs=ballStep;ballStep=function(dt){const was=G.b;
  if(was&&was.st=='inb')return;                          // the inbounder has it; handled below
  let lt=null,stl;
  if(was&&was.st=='loose'){if(was.lt==null)was.lt=was.stl?was.stl.t:was.reb!=null?was.reb:G.lastTouch;lt=was.lt;stl=was.stl;was.stl=null;G.lastTouch=lt}
  const poss=G.poss,shot=G.shot,ph=G.phase;
  try{_bs(dt)}finally{if(was&&stl&&G.b===was)was.stl=stl}
  // a blocked shot: the blocker touched it last
  if(G.b!==was&&G.b&&G.b.st=='loose'&&was&&was.st=='shot'&&was.blk)G.b.lt=was.blk.t;
  // it just went out: remember who keeps it and what the shot clock should say
  if(lt!=null&&ph=='live'&&G.phase=='dead'&&G.b===was){const k=opp(lt),rim=was.reb!=null&&was.lt===was.reb;G.oobNext={k,shot:k===poss?(rim?Math.max(14,Math.min(24,shot)):Math.max(2,shot)):24};say(k===poss?'Out of bounds, still your ball':'Out of bounds',1)}
  // grabbed a loose ball with a foot out: he's in, not out (the referee gives him that)
  if(G.b&&G.b.st=='held'&&was&&was.st!='held')oobHold(G.b.h,true)}}
{const _gb=giveBall;giveBall=function(k,where,reset){const o=G.oobNext;G.oobNext=null;
  if(o&&o.k===k&&where=='side'&&reset==null&&feat('shotclk'))reset=o.shot;
  const before=G.ent.map(e=>[e.x,e.y]);_gb(k,where,reset);
  if(!inbOK()||(where!='base'&&where!='side')||G.phase!='live'||G.b.st!='held')return;
  // put everyone back where they were (no teleport) and start an inbound instead
  G.ent.forEach((e,i)=>{if(before[i]){e.x=before[i][0];e.y=before[i][1]}});inbStart(k,where)}}
// ---------- the ball handler stays inside the lines ----------
function oobHold(h,force){if(!h)return;const L=OOBC.line;const ox=h.x<L||h.x>CW-L,oy=h.y<L||h.y>CH-L;if(!ox&&!oy)return;
 // a player who is really walking out (not pushed) still steps out
 if(!force&&h===G.ctl&&!G.auto&&h.walkOut>.45)return;
 if(ox){h.x=clamp(h.x,L,CW-L);if((h.x<47)===(h.vx<0))h.vx=0}if(oy){h.y=clamp(h.y,L,CH-L);if((h.y<25)===(h.vy<0))h.vy=0}}
{const _ma=moveAll;moveAll=function(dt,slow){_ma(dt,slow);if(!G||G.phase!='live')return;const b=G.b;
  if(b.st=='held'){const h=b.h;
   // how long the user has been pushing toward the line he is standing on
   if(h===G.ctl){const mv=typeof moveVec=='function'?moveVec():null,L=1.2;const out=mv&&((h.x<L&&mv[0]<-.5)||(h.x>CW-L&&mv[0]>.5)||(h.y<L&&mv[1]<-.5)||(h.y>CH-L&&mv[1]>.5));h.walkOut=out?(h.walkOut||0)+dt:0}
   oobHold(h,false)}
  if(b.st=='inb'&&b.e){const e=b.e;if(b.at){e.x=b.sx;e.y=b.sy;e.vx=e.vy=0}}}}
// ---------- inbounds ----------
function inbStart(k,where){const s=G.dir[k],T=onT(k),r0=G.b.h,px=G.b.x,py=G.b.y;let sx,sy;   // px,py: where the old code put the ball
 if(where=='base'){sx=s>0?-1.3:CW+1.3;sy=py<25?21:29}
 else{sy=py<25?-1.3:CH+1.3;sx=clamp(px,10,CW-10)}
 // the inbounder: the closest teammate who is not the point guard (and not you in career mode)
 const me=typeof CAREER=='function'&&CAREER()&&G.ctl&&G.ctl.t===k?G.ctl:null;
 const c=T.filter(e=>e!==r0&&e!==me&&!e.fouledOut).sort((a,b)=>Math.hypot(a.x-sx,a.y-sy)-Math.hypot(b.x-sx,b.y-sy));const e=c[0]||r0;
 G.b={st:'inb',e,k,rcv:e===r0?null:r0,x:e.x,y:e.y,z:3,t:0,sx,sy,at:0,w:0,where};G.poss=k;G.lastTouch=k;
 if(k===0&&!G.auto&&G.ctl===e){G.ctl=r0!==e?r0:G.ctl}
 if(k===1&&G.ctl2===e&&r0&&r0!==e)G.ctl2=r0}
// where the receiver goes to get it
function inbSpot(b){const s=G.dir[b.k];if(b.where=='base')return[b.sx+s*9,b.sy<25?16:34];return[clamp(b.sx-s*4,6,CW-6),b.sy<0?9:CH-9]}
function inbReceiver(b){const e=b.e,T=onT(b.k).filter(r=>r!==e&&!r.fouledOut);let best=null,bs=-1e9;
 T.forEach(r=>{const d=dist(r,e),o=Math.min(openness(r),10),risk=passRisk(e,r);let sc=o*.9-risk*14-Math.max(0,d-14)*.25+(r===b.rcv?3:0)+(POS.indexOf(r.p.pos)<2?1.5:0);
  if(b.k===0&&!G.auto&&r===G.ctl||b.k===1&&r===G.ctl2)sc+=2.5;if(d>42)sc-=20;if(sc>bs){bs=sc;best=r}});return best}
function inbThrow(){const b=G.b;if(!b||b.st!='inb'||!b.at)return false;const e=b.e,r=inbReceiver(b);if(!r)return false;
 G.b={st:'held',h:e,x:e.x,y:e.y,z:3};passTo(e,r);if(G.b.st=='pass'){G.b.inb=1;G.asst=null;
  // inbound passes are rarely picked off: most defenders can't jump this one
  onT(opp(b.k)).forEach(d=>{if(rnd()<.8)d.cd.ic=G.b.T+.2});return true}
 G.b={st:'held',h:r,x:r.x,y:r.y,z:3};setCtl();return true}
function inbStep(dt){const b=G.b,e=b.e;b.t+=dt;
 if(!b.at){const d=Math.hypot(b.sx-e.x,b.sy-e.y);if(d<.6||b.t>OOBC.walk){b.at=1;e.x=b.sx;e.y=b.sy;e.vx=e.vy=0;const hx=hoopX(G.dir[b.k]);e.fa=Math.atan2(25-e.y,(b.where=='base'?hx:e.x)-e.x)}}
 else{b.w+=dt;if(b.w>=OOBC.wait&&(b.k!==0&&!twoUp()||G.auto||b.w>=OOBC.wait+.25||b.t>OOBC.max))inbThrow()}
 if(G.b===b){const f=Math.cos(e.fa||0)>=0?1:-1;b.x=e.x+f*.5;b.y=e.y+.2;b.z=3.4+(e.z||0)}}
{const _o=offAI;offAI=function(e,dt){const b=G.b;if(b&&b.st=='inb'&&inbOK()){if(e===b.e){if(!b.at)return seek(e,b.sx,b.sy,1);e.tx=0;e.ty=0;return}
   if(e===b.rcv){const [x,y]=inbSpot(b);return seek(e,x,y,1)}}return _o(e,dt)}}
{const _uc=userControls;userControls=function(e,dt){const b=G&&G.b;if(b&&b.st=='inb'&&e===b.e){offAI(e,dt);return true}return _uc(e,dt)}}
// the clocks wait while the ball is being inbounded
// the passing-lane cooldown (cd.ic) was never counted down, so every defender got one try at a pick per game.
// Count it down so the inbound protection above (and passing lanes in general) wear off.
{const _st=hStep;hStep=function(dt){_st(dt);if(G&&G.ent)G.ent.forEach(e=>{const c=e.cd;if(!c||!(c.ic>0))return;if(c.ic===.5&&!c.icN){c.ic=1.3;c.icN=1}c.ic-=dt;if(c.ic<=0)c.icN=0})}}   // one look per 1.3 s per defender
{const _st=hStep;hStep=function(dt){if(!G||!G.b||G.b.st!='inb')return _st(dt);const c=G.clk,s=G.shot;_st(dt);if(G&&G.phase=='live'){G.clk=c;G.shot=s}
  if(G&&G.phase=='live'&&G.b.st=='inb'){if(!inbOK()){const e=G.b.e;G.b={st:'held',h:e,x:e.x,y:e.y,z:3};setCtl();return}inbStep(dt)}}}
// Pass or Shoot throws it in right away
{const _hk=hKey;hKey=function(code,down){if(down&&G&&G.live&&!G.paused&&G.phase=='live'&&G.b&&G.b.st=='inb'&&G.b.k===0){if(code=='KeyE'||code=='Space'||code=='KeyQ'){if(G.b.at)G.b.w=99;return}}return _hk(code,down)}}
// the inbounder holds the ball in his hands while he walks to the line
{const _db=drawBall;drawBall=function(){const b=G&&G.b;if(b&&b.st=='inb'&&b.e){const e=b.e;b.h=e;b.st='held';try{return _db()}finally{b.st='inb';delete b.h}}return _db()}}
