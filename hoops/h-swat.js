'use strict';
// Steals that get swatted loose (Hardwood Lab, B13). A successful steal used to pop the ball straight into the
// defender's hands. Now about a third of them (more when he reaches in from further away) are a swipe that knocks the
// ball away instead: it squirts off past the dribbler, and whoever gets to it first has it, so you get a scramble.
// The stats follow what really happens: a steal and a turnover only if the defense comes up with it; if the offense
// recovers it's just a deflection, and if it goes out of bounds off the defender it's the offense's ball.
// Switch: "Steals can be swatted loose" (Defense & CPU). Wraps stealTry and hStep. Load it after h-tw13.js.
{const add=[['On the court','swat','Steals can be swatted loose','Some steals knock the ball away instead of straight into the defender\'s hands: whoever gets to it first has it.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='def');if(c&&!c[2].split(' ').includes('swat'))c[2]+=' swat'}catch(e){}
const SW={base:.32,reach:.1,spd:[11,17]};
{const _st=stealTry;stealTry=function(d,...a){const b0=G&&G.b,h=b0&&b0.st=='held'?b0.h:null;const r=_st.call(this,d,...a);
  try{const b=G&&G.b;if(!r||!h||!feat('swat')||G.drill||G.tut||!b||b.st!='loose'||b.stl!==d)return r;const dd=dist(d,h),pS=SW.base+(dd>2.4?SW.reach:0);if(rnd()>=pS)return r;
   // knocked away: on through the dribbler, off to one side
   let ux=h.x-d.x,uy=h.y-d.y;const l=Math.hypot(ux,uy)||1;ux/=l;uy/=l;const ang=Math.atan2(uy,ux)+(rnd()-.5)*1.6,v=SW.spd[0]+rnd()*(SW.spd[1]-SW.spd[0]);
   Object.assign(b,{x:h.x+ux*.8,y:h.y+uy*.8,z:2.2,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,vz:3+rnd()*3,t:0,stl:null,tgt:null});G.lastTouch=d.t;
   // the steal isn't a steal yet
   bx(d,'stl',-1);bx(h,'tov',-1);G.swat={d,h,k:d.t};say(`Swatted loose by ${d.p.ln}!`,1.2);G.ev.push('bounce')}catch(err){console.error(err)}return r}}
{const _hs=hStep;hStep=function(dt){const r=_hs(dt);try{const S=G&&G.swat;if(S){const b=G.b;
   if(b&&b.st=='held'&&b.h){if(b.h.t===S.k){bx(S.d,'stl');bx(S.h,'tov');say(`Stolen by ${S.d.p.ln}!`,1)}G.swat=null}
   else if(!b||b.st!='loose')G.swat=null}}catch(err){if(G)G.swat=null}return r}}
