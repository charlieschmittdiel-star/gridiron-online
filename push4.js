'use strict';
// Dec 10 list: the tush push is less effective when the defense stacks the box.
// "Stacked" = more than the four linemen close to the line and in front of the pile when the ball is snapped.
// 4 = no change, 5 = half the penalty, 6 or more = the full penalty: the pile (and the QB's own legs) gains ground
// about a third as fast, and he is easier to bring down.
// Wraps step and tackleMod. Load it after pe2.js.
const P4={SLOW:.65,TKL:1.1,LATE:.6};
function push4Count(){const q=P.off[0],d=G.dir;return P.def.filter(p=>(p.x-P.L)*d<2.75&&Math.abs(p.y-q.y)<8).length}
const push4Stack=()=>clamp(((P&&P.box4||4)-4)/2,0,1);
{const _st=step;step=function(dt,...a){
  if(!P||!P.pf2||!P.pf2.tush||G.phase!='play')return _st.call(this,dt,...a);
  if(P.box4==null)P.box4=push4Count();
  const q=pe2Push(),x0=q&&q.x,d=G.dir,r=_st.call(this,dt,...a);
  if(q){const gain=(q.x-x0)*d;if(gain>0)q.x=x0+d*gain*(1-P4.SLOW*push4Stack())}
  return r}}
{const _tm=tackleMod;tackleMod=function(p,h,...a){let m=_tm.call(this,p,h,...a);
  if(h&&P&&P.pf2&&P.pf2.tush&&pe2Push()===h)m*=1+push4Stack()*(P.t<1.2?P4.TKL:P4.LATE);return m}}
