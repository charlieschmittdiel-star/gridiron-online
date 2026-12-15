'use strict';
// Keepers and long shots (Pitch Lab), Dec 10 list.
//  - A keeper who catches the ball comes out of his dive (he used to hang in the air with it when you took control of
//    him) and has to stay inside his own box while it is in his hands.
//  - Shots from far out are much less accurate, and the keeper moves across to save the ones he has time to reach.
//    A keeper caught well off his line can still be beaten.
// Wraps give, shoot, gkAI and moveAll. Load it last.
// ---------- catching ----------
const gk4Box=e=>{const own=goalX(-G.dir[e.t]),s=G.dir[e.t];return{x0:Math.min(own,own+s*16),x1:Math.max(own,own+s*16),y0:14.2,y1:53.8}};
const gk4In=(B,o)=>o.x>=B.x0-.6&&o.x<=B.x1+.6&&o.y>=B.y0-.6&&o.y<=B.y1+.6;
{const _gv=give;give=function(e){const b=G&&G.b,from=b&&b.from,kind=b&&b.kind;const r=_gv(e);
  try{if(e&&e.pos=='GK'){e.dive=null;e.rush=0;e.z=0;if(e.act&&e.act.k=='dive')e.act=null;
    // in his hands: a save, a cross or anything off an opponent, collected inside the box (not a pass back to his feet)
    e._hands=gk4In(gk4Box(e),e)&&(!from||from.t!==e.t||kind=='shot'||kind=='loose')?1:0}}catch(err){console.error(err)}return r}}
function gk4Hold(){const b=G&&G.b;if(!b)return;G.ent.forEach(e=>{if(e._hands&&(b.own!==e||e.off))e._hands=0});const e=b.own;if(!e||!e._hands)return;
 const B=gk4Box(e);if(e.x<B.x0||e.x>B.x1){e.x=clamp(e.x,B.x0,B.x1);e.vx=0}if(e.y<B.y0||e.y>B.y1){e.y=clamp(e.y,B.y0,B.y1);e.vy=0}
 b.x=clamp(b.x,Math.max(.1,B.x0),Math.min(PL-.1,B.x1));b.y=clamp(b.y,B.y0,B.y1)}
{const _mv=moveAll;moveAll=function(dt,slow){const r=_mv(dt,slow);try{gk4Hold()}catch(err){}return r}}
{const _bs=ballStep;ballStep=function(dt){const r=_bs(dt);try{gk4Hold()}catch(err){}return r}}
// ---------- long shots ----------
const GK4_NEAR=24;   // metres: closer than this nothing changes
// how far across goal a keeper can get with T seconds to see it coming
const gk4Range=(gk,T)=>1.6+(gk.p.sk.div||60)/100+Math.max(0,T-.35)*5.2;
{const _sh=shoot;shoot=function(e,power,aimY){const b=G&&G.b,had=b&&b.own===e;const r=_sh(e,power,aimY);
  try{const S=had&&G.b.shot;if(!S||S.e!==e||S.pen||S.fk||S.blocked)return r;const s=G.dir[e.t],gx=goalX(s),d=Math.hypot(gx-e.x,34-e.y);if(d<=GK4_NEAR)return r;
   const far=d-GK4_NEAR,sk=e.p.sk.lng||60,T=S.T||d/28;
   // the longer the shot, the more it sprays (a good long-range shooter sprays less)
   const sig=far*.17*clamp(1.5-sk/130,.6,1.2);
   let ty=e.y+b.vy*T+gauss()*sig,tz=Math.max(.1,(b.vz/.98)*T-4.9*T*T+Math.abs(gauss())*sig*.3);
   const on=S.onT&&ty>GY0+.12&&ty<GY1-.12&&tz<GH-.12;
   if(S.onT!==on)bx(e,'sot',on?1:-1);
   // a shot that was never going in on target stays that way
   if(!S.onT&&ty>GY0&&ty<GY1&&tz<GH)ty=ty<34?GY0-.4:GY1+.4;
   b.vy=(ty-e.y)/T;b.vz=(tz+4.9*T*T)/T*.98;S.onT=on;if(!on)S.goal=false;
   const gk=S.gk;if(!gk||gk.off)return r;gk.dive=null;
   const out=Math.abs(gk.x-gx),range=gk4Range(gk,T)-Math.max(0,out-6)*.55;
   if(on){S.goal=Math.abs(ty-gk.y)>range;S.long4={ty,gk}}else S.long4={ty:clamp(ty,GY0-1,GY1+1),gk};
   S._g3=1}catch(err){console.error(err)}return r}}
// while a long shot is on its way the keeper runs across and back toward his line, then dives at the end
{const _ga=gkAI;gkAI=function(e,dt){try{const b=G.b,S=b.shot;
   if(S&&S.long4&&S.long4.gk===e&&!e.dive&&!b.own){const left=S.T-(b.t||0),gx=goalX(-G.dir[e.t]),L=S.long4;
    if(left>.5){seek(e,gx+G.dir[e.t]*1,clamp(L.ty,GY0+.3,GY1-.3),1.15);return}
    if(S.onT&&left>0){e.dive={ty:L.ty,T:Math.max(.2,left),t:.15};if(S.goal)e.dive.lim=Math.max(0,Math.abs(L.ty-e.y)-1.6)}}}catch(err){console.error(err)}return _ga(e,dt)}}
// a long ball drops out of the sky: if he has got across to it he can leap or back-pedal to it
{const _cr=gkCanReach;gkCanReach=function(gk,x,y,z){try{const S=G&&G.b&&G.b.shot;if(S&&S.long4&&S.long4.gk===gk&&!S.goal&&Math.abs(y-gk.y)<=2.2&&z<=3.4)return true}catch(err){}return _cr(gk,x,y,z)}}
