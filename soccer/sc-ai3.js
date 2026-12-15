'use strict';
// Sharper AI (Pitch Lab), on top of the Smarter AI switch. Both teams' computer players (your teammates and the other
// team) now:
//  - pick their shots: no more hopeful shots from 30 m. A player only shoots from distance if he has the long-shot
//    skill and a clear sight of goal, and he squares it to a teammate in a much better spot instead of being greedy.
//    (Late in a match a team that is losing gets more desperate.)
//  - track back: players caught up the pitch when the ball is lost sprint back into position instead of jogging.
//  - defend the box: when the ball is out wide near their goal, defenders pick up the runners in the box goal-side.
//  - screen passes: the second defender stands in the lane to the most dangerous pass instead of just following the ball.
//  - press at the right moment: the nearest defender steps in hard when the man on the ball has his back to goal or has
//    just taken a heavy touch, and holds off (jockeys) otherwise.
//  - keepers come and claim crosses dropping into the six-yard box when they can get there first.
// Difficulty (the other team only, as always) now really changes how well they play: Amateur teams take bad shots,
// lunge in from too far, lose their shape and jog back; Legendary teams almost never do, play quicker and press at the
// right moment. Your own teammates play like Professional. Ratings never change: only decisions do.
// Switch: "Sharper AI" (Defense & CPU). It wraps carrierAI, teamAI, gkAI, homeSpot, shoot and give, and leaves the
// originals alone. Load it after sc-ai2.js, sc-real.js and sc-feel.js (here: after sc-anim.js).
{const add=[['FC-style play','ai3','Sharper AI','Better shot selection (no silly long shots), recovery runs, marking runners in the box, screening passing lanes, smart pressing, keepers claiming crosses, and a difficulty that really changes how well the other team plays.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='def');if(c&&!/\bai3\b/.test(c[2]))c[2]=c[2].replace('ai2','ai2 ai3')}catch(e){}
const AI3=()=>feat('ai3')&&G&&!G.tut&&!G.drill;
const A3X={};   // parts can be switched off one by one for testing: A3X.shot, A3X.quick, A3X.press, A3X.mark, A3X.screen, A3X.recov, A3X.line, A3X.gk, A3X.crowd = 1
// how sharp a team is: 0 = Legendary .. 1 = Amateur (your teammates sit at about .3, like Professional)
function a3m(k){return clamp((.98-IQ(k))/.53,0,1)}
const a3user=e=>e===G.ctl&&!G.auto;
// ---------- shot selection ----------
function a3late(k){return G.half==2&&clkMin()>78&&G.sc[k]<G.sc[opp(k)]}
function a3ShotOK(e){const q=shotQuality(e),m=a3m(e.t),k=e.t,s=G.dir[k],gx=goalX(s),late=a3late(k);
 // a weaker team sometimes takes the bad shot anyway
 if(rnd()<.06+.4*m*m)return true;
 const lng=e.p.sk.lng||50,clear=!onT(opp(k)).some(o=>!o.off&&o.pos!='GK'&&(o.x-e.x)*s>0&&Math.abs(o.x-e.x)<q.d&&Math.abs(o.y-(e.y+(34-e.y)*Math.abs(o.x-e.x)/Math.max(1,q.d)))<1.4);
 let maxD=23+(lng>=72?3:0)+(lng>=80?3:0)+(clear?2:0)+(late?5:0)-(q.pres?2:0);if(q.d>maxD)return false;
 if(q.d>18&&q.xg<(late?.022:.032))return false;
 // a teammate in a much better spot, with a safe pass to him: square it
 if(!late&&q.d>9){const T=onT(k).filter(r=>r!==e&&!r.off&&r.pos!='GK'&&!isOff(r)&&dist(r,e)>3&&dist(r,e)<22);for(const r of T){const xr=shotQuality(r).xg;if(xr>q.xg*2.2&&xr>.12&&laneRisk(e,r)<.35&&rnd()>m*.6){e._sq=r;return false}}}
 return true}
{const _ca=carrierAI;carrierAI=function(e,dt){if(!AI3()||G.phase!='live'||e.set)return _ca(e,dt);G._a3c=e;try{if(!A3X.crowd&&e.pos!='GK'&&(e.cd.dec||0)>0){const s=G.dir[e.t],O=onT(opp(e.t)).filter(o=>!o.off&&o.pos!='GK'),near=O.filter(o=>dist(o,e)<4).length,ahead=O.filter(o=>dist(o,e)<3.2&&(o.x-e.x)*s>-.5).length;
   // surrounded (or walking into two men): look up and move it on now instead of dribbling on
   if((near>=3||ahead>=2)&&rnd()<.35+.6*(1-a3m(e.t)))e.cd.dec=0}return _ca(e,dt)}finally{G._a3c=null}}}
{const _sh=shoot;shoot=function(e,power,aimY){try{if(AI3()&&!A3X.shot&&G._a3c===e&&G.phase=='live'&&!G.pen&&G.b.own===e&&!a3user(e)){
   if(!a3ShotOK(e)){const sq=e._sq;e._sq=null;if(sq&&G.b.own===e){e.cd.dec=.3;return passTo(e,sq,.35)}const t=bestPass(e);e.cd.dec=.22;if(t&&t.sc>-.25)return passTo(e,t.r,.45,t.kind);
    const s=G.dir[e.t];return dribble(e,1/60,(e.x-goalX(-s))*s)}}}catch(err){console.error(err)}return _sh(e,power,aimY)}}
// ---------- quicker play for sharp teams, slower reactions for weak ones ----------
{const _gv=give;give=function(e){_gv(e);try{if(!AI3()||G.phase!='live'||!e||!e.cd||e.pos=='GK')return;e._rcv=G._ac||0;if(e.t===0&&!G.auto||A3X.quick)return;const m=a3m(e.t);
  if(e.cd.dec>.35)e.cd.dec*=.78+.38*m;e.cd.dec+=m*.22*rnd()}catch(err){}}}
// ---------- where the box defenders stand when the ball is out wide ----------
// worked out once per frame per team: each attacker in the box gets the nearest free defender
function a3Marks(k){const fr=G._ac||0;G._a3mk=G._a3mk||{};const C=G._a3mk[k];if(C&&C.fr===fr)return C.m;const m=new Map();G._a3mk[k]={fr,m};const b=G.b,c=b.own;if(!c||c.t===k)return m;
 const s=G.dir[k],own=goalX(-s),dx=Math.abs(c.x-own);if(dx>32)return m;
 const A=onT(c.t).filter(a=>!a.off&&a!==c&&a.pos!='GK'&&Math.abs(a.x-own)<19&&Math.abs(a.y-34)<17).sort((a,x)=>Math.abs(a.x-own)-Math.abs(x.x-own));
 const D=onT(k).filter(d=>!d.off&&d.pos!='GK'&&(d.pos=='CB'||d.pos=='FB'||d.pos=='CM'));
 A.forEach(a=>{let best=null,bd=14;D.forEach(d=>{if([...m.keys()].includes(d))return;const dd=dist(d,a);if(dd<bd){bd=dd;best=d}});if(best)m.set(best,a)});return m}
// ---------- off the ball ----------
{const _ta=teamAI;teamAI=function(e,dt){if(!AI3()||e.pos=='GK'||G.phase!='live')return _ta(e,dt);const b=G.b,k=e.t,c=b.own;
  if(b.own===e||(!c&&b.to===e)||a3user(e))return _ta(e,dt);
  const r=_ta(e,dt);try{const s=G.dir[k],own=goalX(-s),m=a3m(k);
   if(c&&c.t!==k){// we are defending
    const D=onT(k).filter(x=>x.pos!='GK'&&!x.off).sort((a,x)=>dist(a,c)-dist(x,c)),i=D.indexOf(e),jk=G._a3jk||(G._a3jk={});
    if(i===0){const dd=dist(e,c),back=Math.cos(c.fa-Math.atan2(0,G.dir[c.t]))<-.3,heavy=(G._ac-(c._rcv||-9))<.35;
     // the right moment: back to goal or a heavy first touch, close enough to win it
     if(!A3X.press&&(back||heavy)&&dd<2.2&&!((c.cd.beat||0)>0)&&rnd()<dt*(1.2+2.6*(1-m))){seek(e,c.x,c.y,1.1);tackle(e,false)}
     // a weak defender dives in from too far away and is left on the floor
     else if(!A3X.press&&dd>1.7&&dd<2.6&&rnd()<dt*.9*m*m){tackle(e,false);e.stun=Math.max(e.stun||0,.35+.3*m)}
     return r}
    // box marking: pick up a runner in the box, goal-side
    const mk=A3X.mark?null:a3Marks(k).get(e);if(mk&&i>1){const ux=own-mk.x,uy=34-mk.y,l=Math.hypot(ux,uy)||1,gap=.9+m*1.6;return seek(e,mk.x+ux/l*gap,mk.y+uy/l*gap,1.02-m*.15)}
    // screen the most dangerous pass near our goal
    if(!A3X.screen&&i===1&&Math.abs(c.x-own)<38&&m<.6){let best=null,bv=-1;onT(c.t).forEach(a=>{if(a===c||a.off||a.pos=='GK')return;const v=shotQuality(a).xg*3+Math.max(0,(a.x-c.x)*G.dir[c.t])/20-dist(a,c)/60;if(v>bv){bv=v;best=a}});
     if(best){const f=.38;return seek(e,c.x+(best.x-c.x)*f,c.y+(best.y-c.y)*f,1)}}
    // recovery runs: caught up the pitch, get back goal-side
    const ahead=(e.x-c.x)*s;if(!A3X.recov&&i>1&&ahead>2){const [hx,hy]=homeSpot(e);if(Math.hypot(hx-e.x,hy-e.y)>6)return seek(e,hx,hy,clamp(1.12-.32*m,.78,1.12))}}
   else if(!A3X.recov&&!c&&b.from&&b.from.t!==k&&b.kind!='shot'){// a loose ball the other team played: same recovery
    const ahead=(e.x-b.x)*s,[hx,hy]=homeSpot(e);if(ahead>8&&Math.hypot(hx-e.x,hy-e.y)>10&&b.to!==e)return seek(e,hx,hy,clamp(1.05-.3*m,.75,1.05))}}catch(err){console.error(err)}return r}}
// a weak team's back line does not hold its shape: defenders drift out of line now and then
{const _hs=homeSpot;homeSpot=function(e){const r=_hs(e);try{if(!AI3()||A3X.line||!G||G.phase!='live'||e.pos=='GK')return r;const m=a3m(e.t);if(m<.4)return r;const c=G.b.own;if(!c||c.t===e.t)return r;
  if(e.pos!='CB'&&e.pos!='FB')return r;const t=G._ac||0,n=Math.sin(t*.37+e.i*1.7)*Math.sin(t*.13+e.i);return[r[0]-G.dir[e.t]*n*4.5*m,r[1]]}catch(err){return r}}}
// ---------- keepers claim crosses ----------
{const _ga=gkAI;gkAI=function(e,dt){try{if(AI3()&&!A3X.gk&&G.phase=='live'&&!e.dive&&G.b.own!==e){const b=G.b,k=e.t,own=goalX(-G.dir[k]);
   if(!b.own&&b.kind=='cross'&&b.from&&b.from.t!==k&&b.land&&Math.abs(b.land.x-own)<6.5&&Math.abs(b.land.y-34)<9){
    if(b._gkc==null)b._gkc=rnd()<.25+.7*(1-a3m(k))?1:0;
    if(b._gkc){const L=b.land,tl=Math.max(0,L.T-(b.t||0)),tg=Math.hypot(L.x-e.x,L.y-e.y)/(topSpd(e)*1.05);if(tg<tl+.25)return seek(e,L.x,L.y,1.1)}}}}catch(err){console.error(err)}return _ga(e,dt)}}
{const _pt=passTo;passTo=function(e,r,lead,kind){const r0=_pt(e,r,lead,kind);try{if(G&&G.b)G.b._gkc=null}catch(err){}return r0}}
