'use strict';
// Arrow-key moves go the way you're moving, not the way the screen points.
// Before: the arrow away from the basket always stepped back straight along the court (a fixed screen direction),
// up/down always crossed over straight up or down the screen, and so on, whatever direction you were dribbling.
// Now, while you're moving, each arrow is read relative to the direction you're going:
//  toward-the-basket arrow = burst forward, the way you're heading
//  away-from-the-basket arrow = step-back, straight back opposite the way you're going
//  up / down arrows = crossover to your left / right of the way you're going (up = the side that's "up" when you
//   attack the basket head-on)
//  off the ball and on defense, the quick cut / slide is turned the same way.
// Standing still (or barely moving), the arrows work as before.
// Tapping up / down again right after a crossover reads it from the way you were going before the first one, not from
// the sideways swing, so up-up keeps going up and up-down comes back down (it used to turn a quarter turn each tap).
// Wraps arrowMove and mvVel / mvDir (so a crossover started with an arrow swings across your path).
{const add=[['Controls','arrows2','Arrow moves follow your direction','While you move, the arrow keys are read from the way you\'re going: the back arrow steps back opposite your direction, the side arrows cross over left or right of it, forward bursts the way you\'re heading. Standing still they work as before.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='ctl');if(c)c[2]+=' arrows2'}catch(e){}
const ARW={minSp:3,chain:.5};   // ft/s: slower than this, the arrows use screen directions as before · s: how long a crossover keeps its heading
let MVFR=null;
if(typeof mvDir=='function'){const _md=mvDir;mvDir=function(e){const r=_md(e);if(MVFR&&MVFR.e===e)return[MVFR.f[0],MVFR.f[1],r[2]];return r}}
if(typeof mvVel=='function'){const _mv=mvVel;mvVel=function(e){if(!(e.mv&&e.mv.fr))return _mv(e);const o=MVFR;MVFR={e,f:e.mv.fr};try{return _mv(e)}finally{MVFR=o}}}
if(typeof arrowMove=='function'){const _am=arrowMove;arrowMove=function(code){const e=G&&G.ctl,d=typeof ARK!='undefined'?ARK[code]:null;
  if(!feat('arrows2')||!e||!d||G.phase!='live')return _am(code);const sp=Math.hypot(e.vx||0,e.vy||0);
  const toward=Math.sign(hoopX(G.dir[0])-e.x)||G.dir[0],now=G._cbk||0;      // G._cbk: the game clock h-combo.js keeps
  const cr=!!d[1]&&G.poss===0&&G.b.st=='held'&&G.b.h===e,p=cr&&e._arH&&now-e._arH.at<=ARW.chain?e._arH:null;
  // the heading this crossover is read from (standing still: straight at the basket, which is the screen's directions)
  const fx=p?p.x:sp<ARW.minSp?toward:e.vx/sp,fy=p?p.y:sp<ARW.minSp?0:e.vy/sp;if(cr)e._arH={x:fx,y:fy,at:now};
  if(!p&&sp<ARW.minSp)return _am(code);
  // turn a screen-direction vector from "attacking the basket head-on" to "the way he's going"
  const th=Math.atan2(fy,fx)-Math.atan2(0,toward),c=Math.cos(th),s=Math.sin(th),rot=(x,y)=>[x*c-y*s,x*s+y*c];
  const has=G.poss===0&&G.b.st=='held'&&G.b.h===e,d0=e.dash,mv0=e.mv;_am(code);
  const nd=e.dash&&e.dash!==d0?e.dash:null,nm=e.mv&&e.mv!==mv0?e.mv:null;
  if(has&&d[0]===toward){if(nd){const m=Math.hypot(nd.x,nd.y);nd.x=fx*m;nd.y=fy*m}}                      // burst: the way he's heading
  else if(has&&d[0]){if(nd){const m=Math.hypot(nd.x,nd.y);nd.x=-fx*m;nd.y=-fy*m}}                        // step-back: straight back
  else if(has&&d[1]){const side=d[1]*toward;if(nm&&nm.k=='cross'){nm.side=side;nm.fr=[fx,fy]}
   if(nd){const v=topSpd(e),px=-fy*side,py=fx*side;nd.x=px*v*1.2+fx*sp*.3;nd.y=py*v*1.2+fy*sp*.3}}         // crossover across his path
  else if(nd){[nd.x,nd.y]=rot(nd.x,nd.y)}}}                                                                // cuts and defensive slides
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('arrows2')||!feat('arrows'))return h;return h+`<p class="small">While you're moving, the arrow keys follow your direction: the back arrow steps back opposite the way you're going, up/down cross over to either side of your path, and the arrow toward the basket bursts the way you're heading.</p>`}}
