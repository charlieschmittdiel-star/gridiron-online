'use strict';
// Team play and keepers (Pitch Lab). Each part has its own switch (Defense & CPU).
//  - Whole-team attacking ("Defense and midfield join the attack"): when a team has the ball in the other half, the
//    midfield pushes up behind the forwards (to the edge of the box), the full-backs push on and overlap down the
//    wings, and the centre-backs step up toward halfway, so the team attacks as a unit instead of leaving a 40 m gap.
//    Midfielders also make late runs into the box and full-backs bomb on past the winger now and then.
//  - Real keepers ("Keepers have real reach"): a save only happens if the keeper can actually get a hand to the ball:
//    he needs a moment to react, dives at a real speed across his goal, and can stretch about an arm's length past
//    his body. Shots he can't reach go in, even ones that were going to be "saved" (this also means a keeper who dives
//    the wrong way at a penalty can't save it). In return he moves quicker: faster on his feet when setting his position
//    and quicker to get going.
//  - Breakaway defending ("Close down breakaways"): when an attacker is through with nobody goal-side of him, the
//    nearest defenders who can still get there (the left and right defenders first) run to cut across his path to goal
//    instead of chasing him down the sides. The first gets in front of him, the second covers behind.
// Wraps homeSpot, teamAI, gkAI, topSpd, moveAll and ballStep, and leaves the originals alone. Load it after sc-ai3.js.
{const add=[['FC-style play','ai4','Defense and midfield join the attack','When your team has the ball in their half, midfielders push up to support, full-backs overlap and centre-backs step up, for both teams.'],
 ['FC-style play','gk2','Keepers have real reach','Keepers only save what they can actually reach: a short reaction, a real dive speed and an arm\'s length of stretch. They move quicker on their feet in return.'],
 ['FC-style play','brk2','Close down breakaways','When an attacker is through on goal, the nearest defenders who can get there cut across his path to goal instead of running along the sides.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='def');['ai4','gk2','brk2'].forEach(k=>{if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
const A4on=k=>feat(k)&&G&&!G.tut&&!G.drill&&G.phase=='live';
// ---------- whole-team attacking ----------
{const _hs=homeSpot;homeSpot=function(e){const r=_hs(e);try{if(!A4on('ai4')||e.pos=='GK')return r;const k=e.t,b=G.b,c=b.own;if(!c||c.t!==k)return r;
  const s=G.dir[k],own=goalX(-s),bx0=(b.x-own)*s;if(bx0<45)return r;let X=(r[0]-own)*s,Y=r[1];const tm=tacMod(k),push=clamp((bx0-45)/40,0,1);
  if(e.pos=='CB')X=Math.max(X,Math.min(bx0-30+tm.line*.5,56)*push+X*(1-push));
  else if(e.pos=='FB'){X=Math.max(X,Math.min(bx0-14+tm.line*.5,84)*push+X*(1-push));const side=Math.sign(Y-34)||1;Y=34+side*Math.max(Math.abs(Y-34),26*push+Math.abs(Y-34)*(1-push))}
  else if(e.pos=='CM'||e.pos=='DM'||e.pos=='AM'){X=Math.max(X,Math.min(bx0-9+(e.hx-.4)*22+tm.line*.4,88)*push+X*(1-push))}
  X=Math.min(X,100);if(!isFinite(X))return r;return[own+s*X,clamp(Y,2,PW-2)]}catch(err){return r}}}
{const _ta=teamAI;teamAI=function(e,dt){try{if(A4on('ai4')&&e.pos!='GK'&&!(e===G.ctl&&!G.auto)){const b=G.b,c=b.own,k=e.t;
   if(c&&c.t===k&&c!==e&&!(e.run>0)&&!(e.cd.run>0)){const s=G.dir[k],cf=(c.x-goalX(-s))*s,iq=IQ(k);
    // a late run into the box from midfield
    if((e.pos=='CM'||e.pos=='AM')&&cf>58&&(e.x-c.x)*s<8&&rnd()<dt*.35*iq){e.run=1.8;e.cd.run=5}
    // an overlap: the full-back on the ball's side goes past the man on the ball
    else if(e.pos=='FB'&&cf>50&&Math.sign(e.y-34)===Math.sign(c.y-34)&&Math.abs(c.y-34)>12&&(e.x-c.x)*s<0&&rnd()<dt*.3*iq){e.run=1.6;e.cd.run=5;e.ovl=1.6}}
   if(e.ovl>0){e.ovl-=dt;const c2=G.b.own;if(c2&&c2.t===k&&c2!==e){const s=G.dir[k];return seek(e,c2.x+s*9,clamp(e.y+(e.y<34?-1:1)*2,2,PW-2),1.1)}e.ovl=0}}}catch(err){console.error(err)}return _ta(e,dt)}}
// ---------- breakaway defending ----------
// is the man on the ball through with nobody goal-side of him? (worked out once per frame per team)
function brkPlan(k){const fr=G._ac||0;G._brk=G._brk||{};const C=G._brk[k];if(C&&C.fr===fr)return C.p;const out={fr,p:null};G._brk[k]=out;
 const c=G.b.own;if(!c||c.t===k||c.pos=='GK')return null;const s=G.dir[k],own=goalX(-s),gx=own,gy=34,dx=gx-c.x,dy=gy-c.y,L=Math.hypot(dx,dy);if(L>55||L<7)return null;
 const ux=dx/L,uy=dy/L,sp=Math.hypot(c.vx,c.vy),toward=(c.vx*ux+c.vy*uy);if(toward<1.5)return null;
 const D=onT(k).filter(d=>!d.off&&d.pos!='GK');
 const cover=D.some(d=>{const a=(d.x-c.x)*ux+(d.y-c.y)*uy,p=Math.abs((d.x-c.x)*-uy+(d.y-c.y)*ux);return a>.5&&a<L&&p<Math.max(2.5,a*.32)});if(cover)return null;
 // who can get across his path first: walk along the line to goal
 const v=Math.max(5.5,sp),cand=[];D.forEach(d=>{if(d===G.ctl&&!G.auto&&d.t===0)return;const ds=topSpd(d)*1.15;
  for(let u=2;u<L-2;u+=1){const px=c.x+ux*u,py=c.y+uy*u,ta=u/v,td=Math.max(0,Math.hypot(px-d.x,py-d.y)-.8)/ds;if(td<ta-.05){cand.push({d,u,px,py,back:d.pos=='CB'||d.pos=='FB'});break}}});
 cand.sort((a,b)=>(a.back===b.back?0:a.back?-1:1)*4+(a.u-b.u));
 const pick=cand.slice(0,2);if(pick[1]){// the second covers a little behind the first, on the other side of the line
  const p=pick[1],side=Math.sign((p.d.x-c.x)*-uy+(p.d.y-c.y)*ux)||1,u=Math.min(L-2,pick[0].u+3);p.px=c.x+ux*u-uy*side*1.6;p.py=c.y+uy*u+ux*side*1.6}
 out.p=pick.length?{c,m:new Map(pick.map(x=>[x.d,x]))}:null;return out.p}
{const _ta=teamAI;teamAI=function(e,dt){try{if(A4on('brk2')&&e.pos!='GK'&&!(e===G.ctl&&!G.auto)){const b=G.b,c=b.own;if(c&&c.t!==e.t){const P=brkPlan(e.t),m=P&&P.m.get(e);
    if(m){seek(e,m.px,m.py,1.15);if(dist(e,c)<1.7&&rnd()<dt*2.2*(.5+IQ(e.t)*.5))tackle(e,false);return}}}}catch(err){console.error(err)}return _ta(e,dt)}}
// ---------- keepers: real reach, quicker feet ----------
const gkReact=gk=>.15+(1-(gk.p.sk.div||60)/100)*.14,gkArm=gk=>.9+(gk.p.sk.div||60)/100*.45,gkDiveV=gk=>4.4+(gk.p.sk.div||60)*.022;
{const _ga=gkAI;gkAI=function(e,dt){if(!A4on('gk2')||!e.dive)return _ga(e,dt);try{const d=e.dive;d.t+=dt;e.act={k:'dive',t:.1};e.tx=0;e.ty=0;
   if(d.t>gkReact(e)){const ty=clamp(d.ty,GY0-.8,GY1+.8),gap=ty-e.y,want=Math.max(0,Math.abs(gap)-gkArm(e)*.45),st=gkDiveV(e)*dt;if(want>0)e.y+=Math.sign(gap)*Math.min(st,want)}
   if(d.t>d.T+.6)e.dive=null;return}catch(err){console.error(err);return _ga(e,dt)}}}
{const _ts=topSpd;topSpd=function(e){const v=_ts(e);try{if(e.pos=='GK'&&feat('gk2')&&G&&G.b.own!==e)return v*1.25}catch(err){}return v}}
{const _mvA=moveAll;moveAll=function(dt,slow){try{if(!slow&&feat('gk2')&&G&&G.ent)G.ent.forEach(e=>{if(e.pos!='GK'||e.off||e.stun>0||e.dive||e._lin)return;
   // keepers get going quicker: a steady, sharp change of speed
   const dvx=(e.tx||0)-e.vx,dvy=(e.ty||0)-e.vy,dl=Math.hypot(dvx,dvy),st=24*dt;if(dl<1e-6)return;if(dl<=st){e.vx=e.tx||0;e.vy=e.ty||0}else{e.vx+=dvx/dl*st;e.vy+=dvy/dl*st}e.tx=e.vx;e.ty=e.vy})}catch(err){}return _mvA(dt,slow)}}
// just before the game hands a keeper a save, check he can really get a hand to it; if not, it goes in
function gkCanReach(gk,x,y,z){const diving=gk.dive&&gk.dive.t>gkReact(gk),arm=diving?gkArm(gk):.72,top=diving?2.25:2.5,dx=Math.abs(x-gk.x),dy=Math.abs(y-gk.y);
 return z<=top+.05&&Math.hypot(dx*.8,dy)<=arm+.25}
{const _bs=ballStep;ballStep=function(dt){try{const b=G.b,S=b.shot;if(A4on('gk2')&&S&&S.onT&&!S.goal&&S.gk&&!S.gk.off&&!S.blocked&&(b.t||0)+dt>=S.T*.92&&(b.t||0)<S.T*.92+dt){
    const x=b.x+b.vx*dt,y=b.y+b.vy*dt,z=Math.max(0,b.z+b.vz*dt);if(!gkCanReach(S.gk,x,y,z)){S.goal=true;S.gk.dive=S.gk.dive||{ty:y,T:S.T,t:0}}}}catch(err){console.error(err)}return _bs(dt)}}
