'use strict';
// Height and leaping in shot contests (Hardwood Lab, B18). A contest used to count mostly how close the defender was,
// plus a flat bonus for being in the air; height only mattered on shots inside 6 ft and jumping ability not at all.
// Now, for any shot with a defender close enough to contest (inside about 5 ft):
//  - height counts a lot: every inch the defender has on the shooter makes the shot harder (and a shorter defender
//    bothers a taller shooter less), at every range;
//  - jumping counts: a defender who is in the air contests by how good a leaper he is (his vertical rating and how
//    high he actually got), so great leapers are great contesters, and a good leaper who stays down still gets a
//    hand up better than a poor one.
// The closer he is, the more both count. Total contest effect is capped so a shot is never hopeless.
// Switch: "Height and leaping in contests" (Defense & CPU). Wraps makeProb. Load it near the end.
{const add=[['On the court','hcont','Height and leaping in contests','Taller defenders and better leapers contest shots much better, at every range. In the air, how high he gets counts.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='def');if(c&&!c[2].split(' ').includes('hcont'))c[2]+=' hcont'}catch(e){}
// per foot of height difference (6 inches taller = about 6% harder up close); leaping per vertical point and foot of jump
const HC={range:5,ht:.12,htIn:.06,vAir:.0016,air:.02,zK:.012,vGround:.0006,min:-.22,max:.08};
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);try{if(!feat('hcont')||!r||!r.cdE||!(r.cd<HC.range)||!e||!e.p||r.typ=='dunk')return r;const D=r.cdE,cl=clamp((HC.range-r.cd)/3.5,0,1);
   const htd=ftOf(D.p)-ftOf(e.p),vert=D.p.sk.vert||55,air=(D.z||0)>.3;let a=-htd*(info.d<6?HC.htIn:HC.ht);   // inside 6 ft the old code already counts some height
   if(air)a-=HC.air+(vert-50)*HC.vAir+Math.min(3.5,D.z||0)*HC.zK;else a-=(vert-60)*HC.vGround;
   r.p=clamp(r.p+clamp(a*cl,HC.min,HC.max),.02,.97)}catch(err){}return r}}
