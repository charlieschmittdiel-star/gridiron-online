'use strict';
// Three-pointers (Hardwood Lab, B12).
//  - Where the shot starts decides it: a shot started inside the arc is a two even if the shooter drifts back behind
//    the line before he lets it go (a fadeaway on the move used to carry him out and turn it into a three). The spot
//    where you start the shot counts, like the feet at take-off in real basketball. Always on (a rule fix).
//  - Easier to get your threes: if you start a jump shot with your toe just inside the line (up to about a foot and
//    a half), your shooter slides back behind it first and it's a three. And players without the ball who are
//    spotting up just inside the line drift out behind it, so passes to them are threes too (both teams).
//    Switch: "Find the three-point line" (On the court).
// Wraps startShot, shoot, shotInfo, offAI and hStep. Load it after h-pickup.js and h-fade.js.
{const add=[['On the court','find3','Find the three-point line','Start a jumper with your toe just inside the arc and your shooter slides back behind it. Players spotting up just inside the line drift out behind it.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='court'||x[0]=='move');if(c&&!c[2].split(' ').includes('find3'))c[2]+=' find3'}catch(e){}
const T3K={toe:1.5,band:2.6,out:.9,push:5};
// how far outside (+) or inside (-) the three-point line a spot is, and the way out
function t3Gap(e,x,y){const s=G.dir[e.t],hx=hoopX(s),corner=Math.abs(x-hx)<14&&(y<3||y>47||Math.abs(y-25)>G3C-T3K.band);
 if(corner){const gy=Math.abs(y-25)-G3C;return{gap:gy,ux:0,uy:Math.sign(y-25)||1}}
 const d=Math.hypot(x-hx,y-25)||1;return{gap:d-G3,ux:(x-hx)/d,uy:(y-25)/d}}
// shotInfo during a shot: three or not goes by where the shot started
{const _si=shotInfo;shotInfo=function(e,x,y){const r=_si(e,x,y);try{if(e&&e._t3in&&e.sh0&&r.three){const s=_si(e,e.sh0.x,e.sh0.y);if(!s.three){r.three=false;r.corner=false}}}catch(err){}return r}}
{const _sh=shoot;shoot=function(e,q){if(e)e._t3in=1;try{return _sh(e,q)}finally{if(e){e._t3in=0;e.sh0=null}}}}
{const _ss=startShot;startShot=function(){const e=G&&G.ctl,b=G&&G.b;let slide=null;
  try{if(e&&b&&b.st=='held'&&b.h===e&&!G.meter&&G.phase=='live'){const info=shotInfo(e,e.x,e.y);
    // the toe-on-the-line slide: a jumper (not a drive) started just inside the arc
    if(feat('find3')&&!info.three&&info.d>12){const g=t3Gap(e,e.x,e.y),sp=Math.hypot(e.vx||0,e.vy||0),toward=sp?-((e.vx||0)*g.ux+(e.vy||0)*g.uy)/sp:0;
     if(g.gap<0&&g.gap>-T3K.toe&&toward<.5){const m=-g.gap+.35;slide={x:clamp(e.x+g.ux*m,.5,CW-.5),y:clamp(e.y+g.uy*m,.5,CH-.5),t:.16}}}}}catch(err){console.error(err)}
  const r=_ss();
  try{if(e&&G.meter&&G.meter.e===e){if(slide){e.t3s=slide;e.sh0={x:slide.x,y:slide.y}}else e.sh0={x:e.x,y:e.y}}}catch(err){}return r}}
// the slide itself, and forget the start spot once the shot is gone
{const _st=hStep;hStep=function(dt){const r=_st(dt);try{if(G&&G.ent)G.ent.forEach(e=>{const s=e.t3s;if(s){s.t-=dt;const k=s.t<=0?1:Math.min(1,dt/(s.t+dt));e.x+=(s.x-e.x)*k;e.y+=(s.y-e.y)*k;if(s.t<=0)e.t3s=null}
   if(e.sh0&&!(G.meter&&G.meter.e===e)&&!(G.b.st=='held'&&G.b.h===e))e.sh0=null})}catch(err){}return r}}
// spot-up shooters drift out behind the line (off the ball, not when cutting to the rim or setting a screen)
{const _o=offAI;offAI=function(e,dt){const r=_o(e,dt);try{if(!feat('find3')||!G||G.phase!='live'||!e||e.scr>0||e.cut>0)return r;const b=G.b;if(b.st=='held'&&b.h===e||b.st=='inb')return r;if(e===G.ctl&&!G.auto)return r;
   const tx=e.tx||0,ty=e.ty||0,nx=e.x+tx*.4,ny=e.y+ty*.4,g=t3Gap(e,nx,ny);if(g.gap<0&&g.gap>-T3K.band){const sp=Math.hypot(tx,ty);
    // heading in toward the rim on purpose (a cut or a drive): leave him alone
    if(sp>4&&-(tx*g.ux+ty*g.uy)/sp>.6)return r;const need=-g.gap+T3K.out;e.tx=tx*.4+g.ux*Math.min(T3K.push,need*3);e.ty=ty*.4+g.uy*Math.min(T3K.push,need*3)}}catch(err){}return r}}
