'use strict';
// A 2-3 zone that really plays zone (Hardwood Lab). The zone code in h-court.js moved defenders to their spots, but
// the defense layers added after it (stay in front of your man, deny the passing lane, sprint out at your man when he
// catches it, help on drives, transition pick-ups) all work from each defender's man, and they ran on top of the
// zone. So a "2-3 zone" mostly played man to man: whoever was guarding the ball handler chased him all over the floor,
// the others denied their men, and during every pass the whole team snapped back to man.
// Now, while a team is in its 2-3 zone and the other team has the ball (or a pass is in the air to them):
//  - two guards up top, two wings and a center in the middle at the rim. The whole zone slides toward the ball, and
//    the guards step out further when the ball is out high.
//  - one defender takes the ball: the one whose area it's in. He keeps it until the ball is clearly in someone
//    else's area, so the two guards don't flip back and forth on the ball at the top of the key. He stays between
//    the ball and the rim with a hand up and jumps to contest the shot.
//  - when a pass goes out, the defender whose area it's going to closes out on the catch with a hand up, and the
//    rest of the zone rotates for where the ball will be, not where it was.
//  - a drive into the paint: the two nearest defenders collapse on it.
//  - away from the ball, a defender shades toward the player sitting in his area instead of standing on an empty spot.
// Shots, rebounds and loose balls are unchanged (everyone finds a body to box out, as before). Your own defender is
// still yours while you move him. Always on (a fix) whenever "2-3 zone" is the defense call. Wraps defAI. Load it late.
const ZN={spots:[[18,-7],[18,7],[8,-14],[8,14],[4,0]],shG:.38,shF:.3,keep:3,guardR:28,paint:14,shade:.32,shadeR:9};
function znOn(e){try{if(!G||G.phase!='live'||!feat('plays'))return false;if(e===G.ctl&&G.ctlInput)return false;const b=G.b;
  if(!defMod(e.t).zone)return false;
  if(b.st=='held')return !!b.h&&b.h.t!==e.t;
  if(b.st=='pass')return !!b.to&&b.to.t!==e.t;return false}catch(err){return false}}
// the ball, or where a pass is headed
function znBall(){const b=G.b;return b.st=='pass'?{x:b.tx,y:b.ty,r:b.to}:{x:b.h.x,y:b.h.y,r:b.h}}
// this defender's spot in the zone: guards (by position) up top, then wings, then the center
function znSpot(e,k,ball){const D=onT(k).slice().sort((a,c)=>POS.indexOf(a.p.pos)-POS.indexOf(c.p.pos)),i=Math.max(0,D.indexOf(e)),s=G.dir[opp(k)],hx=hoopX(s);
 const base=ZN.spots[Math.min(i,4)],out=Math.abs(ball.x-hx),by=clamp(ball.y-25,-22,22),top=i<2;
 const dep=base[0]+(top?clamp(out-20,0,8)*.45:0),lat=base[1]+by*(top?ZN.shG:ZN.shF);
 return[hx-s*dep,clamp(25+lat,3,47)]}
// who takes the ball: the defender whose spot is nearest it, kept until another spot is clearly nearer
function znOnBall(k,ball){const D=onT(k).filter(x=>!(x.fouledOut||x.hurt));if(!D.length)return null;const ds=x=>{const p=znSpot(x,k,ball);return Math.hypot(p[0]-ball.x,p[1]-ball.y)};
 const best=D.reduce((a,c)=>ds(c)<ds(a)?c:a,D[0]);G.znB=G.znB||[null,null];const cur=G.znB[k];
 if(cur&&D.includes(cur)&&ds(cur)<=ds(best)+ZN.keep)return cur;G.znB[k]=best;return best}
function znAI(e,dt){const b=G.b,k=e.t,s=G.dir[opp(k)],hx=hoopX(s),ball=znBall(),h=ball.r,dh=Math.hypot(ball.x-hx,ball.y-25),DM=defMod(k),iq=IQ(k);
 const ux=hx-ball.x,uy=25-ball.y,l=Math.hypot(ux,uy)||1;
 if(e.bite>0){e.bite-=dt;return}
 const onB=dh<ZN.guardR?znOnBall(k,ball):null;
 // a pass is on its way: the man in that area closes out on the catch
 if(b.st=='pass'){if(onB===e){e.hu=.8;return seek(e,ball.x+ux/l*2.6,ball.y+uy/l*2.6,1.1)}}
 else{
  // a drive into the paint: the two nearest collapse on it
  if(dh<ZN.paint){const two=onT(k).slice().sort((a,c)=>dist(a,h)-dist(c,h)).slice(0,2);if(two.includes(e)){e.hu=.3;return seek(e,h.x+ux/l*2.2,h.y+uy/l*2.2,1)}}
  // the ball: stay between it and the rim, hand up, contest the shot
  if(onB===e){const d=(3.1-(e.p.sk.pd-60)*.02)*(DM.ball||1);seek(e,h.x+ux/l*d,h.y+uy/l*d,1);
   const info=shotInfo(h,h.x,h.y);if(info.d<26)e.hu=Math.max(e.hu||0,.3);
   if(((h.act&&(h.act.k=='gather'||h.act.k=='shot'))||(G.meter&&G.meter.e===h))&&dist(e,h)<5&&(e.z||0)<=0&&!(e.cd&&e.cd.jp>0)&&rnd()<.5+.5*iq){e.vz=8+(e.p.sk.vert||60)*.05;e.z=.01;e.act={k:'jump',t:0};if(e.cd)e.cd.jp=1.3}
   if(dist(e,h)<3&&rnd()<dt*.08*(e.p.sk.stl/65)*(DM.stl||1))stealTry(e);return}}
 // everyone else: hold the spot, shading toward whoever is sitting in the area
 const sp=znSpot(e,k,ball);let tx=sp[0],ty=sp[1];
 const near=onT(opp(k)).filter(o=>o!==h&&Math.hypot(o.x-sp[0],o.y-sp[1])<ZN.shadeR).sort((a,c)=>Math.hypot(a.x-sp[0],a.y-sp[1])-Math.hypot(c.x-sp[0],c.y-sp[1]))[0];
 if(near){tx+=(near.x-sp[0])*ZN.shade;ty+=(near.y-sp[1])*ZN.shade}
 return seek(e,tx,ty,.92)}
{const _d=defAI;defAI=function(e,dt){if(znOn(e)){try{return znAI(e,dt)}catch(err){console.error(err)}}return _d(e,dt)}}
