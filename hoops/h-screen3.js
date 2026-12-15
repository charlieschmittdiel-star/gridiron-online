'use strict';
// Screens are a body, not a freeze (Hardwood Lab, B14). With "Real screens", a defender who ran into a set screener
// used to be stunned and "bitten" for a moment (he froze in place, and you did too when you were the defender), and
// his speed was cut in half on every frame of contact. Now a screen only takes up space: for the first moments after
// the screener plants, he's a bigger obstacle (a wider hitbox), so the defender has to go around him, the long way;
// after that he's his normal size until the screen ends. Nobody is frozen or slowed: the defender keeps all of his
// speed along the screener's edge, he just can't go through. The ball handler still comes off it open, because the
// defender has further to go. Sharp defenders still go over the top. Always on with "Real screens".
// Wraps moveAll (instead of the screen wall in h-screen2.js). Load it after h-screen2.js.
const SC3={big:3.5,bigT:1.4,wall:2.5};
{const _ma=moveAll;moveAll=function(dt,slow){if(typeof sc2On!='function'||!sc2On())return _ma(dt,slow);
  const w0=SC2.wall;SC2.wall=0;let r;try{r=_ma(dt,slow)}finally{SC2.wall=w0}   // switch off the old wall (and its stun)
  try{G.ent.forEach(sc=>{const S=sc.scr2;if(!S||S.ph!='set')return;const R=S.t<SC3.bigT?SC3.big:SC3.wall;
    onT(opp(sc.t)).forEach(d=>{const dx=d.x-sc.x,dy=d.y-sc.y,l=Math.hypot(dx,dy)||.01;if(l>=R)return;
     // out to the screener's edge; only the part of his run that goes into the screener is taken away
     const ux=dx/l,uy=dy/l;d.x=sc.x+ux*R;d.y=sc.y+uy*R;const vin=d.vx*-ux+d.vy*-uy;if(vin>0){d.vx+=ux*vin;d.vy+=uy*vin}
     if((d===S.d||d.man===S.f)&&!S.hit){S.hit=1;G.ev.push('screen');if(typeof sc2User=='function'&&sc2User(d))say('Screened!',.8)}})})}catch(err){console.error(err)}
  return r}}
// the base game also froze ("bit") any defender who came within 2 ft of a screener or a roller: with real screens on,
// that freeze is gone too (a defender who reads the screen still switches, as before)
{const _st=hStep;hStep=function(dt){if(typeof sc2On!='function'||!sc2On()||!G||!G.ent)return _st(dt);const pre=new Map();G.ent.forEach(d=>pre.set(d,d.bite||0));
  const r=_st(dt);try{if(G&&G.ent)G.ent.forEach(d=>{const b0=pre.get(d);if(b0==null||d.bite!==.55||b0>=.55)return;
    if(G.ent.some(sc=>sc.t!==d.t&&(sc.scr>0||sc.roll>0)&&dist(sc,d)<2.6))d.bite=b0})}catch(err){}return r}}
// the screen ring shows the bigger body while it lasts
{const _dp=drawPlayer;drawPlayer=function(e){_dp(e);try{const S=e.scr2;if(!S||S.ph!='set'||S.t>=SC3.bigT||typeof sc2On!='function'||!sc2On()||G.auto&&!G.viewer)return;
  const q=P(e.x,e.y,0),q2=P(e.x+SC3.big,e.y,0),rx=Math.abs(q2[0]-q[0]);CX.save();CX.globalAlpha=.35*(1-S.t/SC3.bigT)+.1;CX.strokeStyle='#facc15';CX.lineWidth=2;CX.setLineDash([4,4]);
  CX.beginPath();CX.ellipse(q[0],q[1],rx,rx*.45,0,0,7);CX.stroke();CX.restore()}catch(err){}}}
