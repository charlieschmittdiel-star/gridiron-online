'use strict';
// Ball carrier brains (football): the CPU's runners, your AI teammates and anyone else the game steers with the ball.
//  - Holes: several times a second he looks at every way he could run and takes the one with the most daylight, going by
//    where each defender is heading, not just where he is. A man being blocked, stunned or fooled, one a blocker is about
//    to reach, and one he can run over all leave more room, so he follows his blocks into the hole.
//  - Moves: he watches the tackler who will get to him first. A smaller man in front of him gets run over; a bigger one
//    gets juked, away from his momentum and toward open grass; a hit stick or a dive gets hurdled; from the side it's a
//    stiff arm or a spin.
// How well he sees it comes from the difficulty (CPU) and his carrier vision. Nothing here changes ratings, speed or how
// often a move works. cpuRun (ai.js) and aiMove2 (moves.js) hand over to this file while the switch is on, so
// everything built on top of them (jet sweeps, counters, designed runs, return lanes, player 2) still goes first.
{const add=[['Smarter CPU','bcbrain','Smarter ball carriers','CPU runners and your AI teammates look for the hole, follow their blocks, juke tacklers toward open space and truck defenders smaller than them. Better on higher difficulties and with better carrier vision.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]=='run');if(c&&!c[2].split(' ').includes('bcbrain'))c[2]+=' bcbrain'}catch(e){}}
const BB={ROOM:1.2,UP:2,KEEP:.8,LEAD:.35,LATE:2,REACH:1.25};
// ROOM/UP/KEEP: what daylight, going forward and holding his line are worth. LEAD: how far he reads where a defender is
// heading. LATE: yards of extra room per second a defender will be held up. REACH: a tackler's reach (yards).
// how big a player is: the same body his picture on the field has (position, plus a little per player and his strength)
function bbSize(p){const r=p.pid&&typeof mRec=='function'?mRec(p.pid):null,g=r?r.g:(typeof MGRP!='undefined'&&MGRP[p.pos])||p.pos;return typeof mBody=='function'?mBody(g,p.pid||p.i+1,p.sk).w:1}
// how a head-on hit would go. Above 0 = lower the shoulder: only against a man smaller than him who isn't a lot stronger
function bbEdge(c,p){const z=bbSize(c)-bbSize(p),e=z*8+clamp((RK(c).str-RK(p).str)/60,-.4,.4);return z>0?e:Math.min(e,-.05)}
const bbVis=(c,iq)=>clamp(iq+((DS2()?fs(c,'cvi'):RK(c).awr)-68)/140,.1,1);
const bbUp=p=>!p.fall&&!p.gone&&!(p.dvd>0);
// how long until a free defender can do anything about the runner (stunned, fooled, just missed, or about to be blocked)
function bbLate(p,c,O){let t=.12+Math.max(p.stun>0?p.stun*.75:0,p.bite>0?p.bite:0,p.cool>0?p.cool*.6:0);
 if(O.some(o=>o!==c&&!o.eng&&!o.fall&&o.tg===p&&dist(o,p)<3.2&&dist(o,c)<dist(p,c)+1))t+=.55;return t}
// how much daylight there is along that way (yards to the closest man; blocked men count for less)
function bbRoom(c,a,F,E,sp){const fx=Math.cos(a)*G.dir,fy=Math.sin(a);let r=8;for(const s of[2.5,5,8]){const x=c.x+fx*s,y=c.y+fy*s;if(y<1||y>52.3)return 0;
  const t=s/sp*BB.LEAD;for(const f of F)r=Math.min(r,Math.hypot(f.p.x+(f.p.vx||0)*t-x,f.p.y+(f.p.vy||0)*t-y)-s*.15+f.late*BB.LATE+(f.beat>.55?1:0));for(const p of E)r=Math.min(r,Math.hypot(p.x-x,p.y-y)+1.5-s*.15)}return r}
function bbRun(c,dt){const iq=c.t=='C'?IQ():.75,d=G.dir,vis=bbVis(c,iq),B=c.bb&&c.bb.P===P?c.bb:(c.bb={P,t:0,a:null,w:null,ok:0});
 bbMove(c,iq);B.t-=dt;
 if(B.a==null||B.t<=0){B.t=.07+(1-vis)*.2;
  const v=Math.hypot(c.vx||0,c.vy||0),cur=v>1?clamp(Math.atan2(c.vy,c.vx*d),-1.8,1.8):0,D=P.def.filter(bbUp),E=D.filter(p=>p.eng),sp=c.spd*.93;
  const F=D.filter(p=>!p.eng&&dist(p,c)<26).map(p=>{const e=bbEdge(c,p);return{p,late:bbLate(p,c,P.off),beat:clamp(.3+e*.25,.05,.75)}});
  // out of time and behind: get out of bounds
  const trail=c.t=='C'&&G.sc[1]<G.sc[0]&&((G.q>=4&&G.clk<=150)||(G.q==2&&G.clk<=40))&&!P.kr&&iq>.4;
  let best=0,bs=-1e9;for(let a=-1.5;a<=1.51;a+=.15){let s=bbRoom(c,a,F,E,sp)*BB.ROOM+Math.cos(a-cur)*BB.KEEP+Math.cos(a)*BB.UP+(rnd()-.5)*(1-vis)*6;
   if(trail)s+=(c.y<26.5?-1:1)*Math.sin(a)*3*iq;if(s>bs){bs=s;best=a}}
  B.a=best}
 mv(c,c.x+Math.cos(B.a)*d*6,c.y+Math.sin(B.a)*6,c.spd*.93,dt)}
// ---------- moves ----------
// The tackler who gets there first: how long until contact, how close he is, and where he is coming from (1 = dead ahead, -1 = behind)
function bbThreat(c){const v=Math.hypot(c.vx||0,c.vy||0),ux=v>.5?c.vx/v:Math.cos(c.fa||0),uy=v>.5?c.vy/v:Math.sin(c.fa||0);let best=null;
 P.def.forEach(p=>{if(p.eng||!bbUp(p)||p.bite>0||p.stun>.15||p.cool>.35)return;const rx=p.x-c.x,ry=p.y-c.y,dd=Math.hypot(rx,ry);if(dd>6||dd<.01)return;
  const wx=(p.vx||0)-(c.vx||0),wy=(p.vy||0)-(c.vy||0),cl=-(rx*wx+ry*wy)/dd;if(cl<.5&&dd>1.8)return;
  const t=Math.max(0,dd-BB.REACH)/Math.max(cl,1),w2=wx*wx+wy*wy||1,tm=clamp(-(rx*wx+ry*wy)/w2,0,1),miss=Math.hypot(rx+wx*tm,ry+wy*tm);if(miss>2&&dd>2)return;   // he is going to run past
  if(!best||t<best.t)best={p,t,dd,front:(rx*ux+ry*uy)/dd,ux,uy}});return best}
// which way to juke: +1 or -1 (juke's own sides), and how much room there is over there
function bbSide(c,T){const qx=-T.uy,qy=T.ux,o=[1,-1].map(s=>{const x=c.x+qx*s*2.2+T.ux*2,y=c.y+qy*s*2.2+T.uy*2;let r=6;if(y<1.6||y>51.7)return{s,r:-9,m:-9};
  P.def.forEach(p=>{if(p===T.p||!bbUp(p))return;r=Math.min(r,Math.hypot(p.x+(p.eng?0:(p.vx||0)*.35)-x,p.y+(p.eng?0:(p.vy||0)*.35)-y))});
  const at=((T.p.x-c.x)*qx+(T.p.y-c.y)*qy)*s,mo=((T.p.vx||0)*qx+(T.p.vy||0)*qy)*s;   // where the tackler is, and which way he is moving
  return{s,m:r,r:r-clamp(at,-1.5,1.5)*1.2-clamp(mo,-5,5)*.3}});return o[0].r>o[1].r?o[0]:o[1]}
function bbMove(c,iq){if((c.mc||0)>0||(c.jc||0)>0||(c.jk||0)>0)return;const T=bbThreat(c);if(!T||T.t>.5)return;const B=c.bb||(c.bb={P,t:0,a:null});
 // one look per tackler: does he see him coming and react in time?
 if(B.w!==T.p){B.w=T.p;B.ok=rnd()<.15+.6*bbVis(c,iq)}if(!B.ok)return;
 const k0=G.msg,go=f=>{f();B.w=null;B.t=0;if(c.t=='U')G.msg=k0},p=T.p,e=bbEdge(c,p);
 if(T.front>.45){
  if((p.hs>0||p.dv)&&T.t<.3)return go(()=>cmove(c,'hurdle'));
  if(e>0){if(T.t<.22)go(()=>cmove(c,'truck'));return}               // smaller than him: lower the shoulder, right at contact
  const S=bbSide(c,T);if(T.dd>3.1)return;if(S.m>.6)return go(()=>juke(c,S.s)); // bigger: make him miss where there is room
  if(T.dd<2.3)go(()=>cmove(c,'spin'));return}           // no room on either side
 if(T.t>.18)return;
 if(T.front>-.35){if(e>-.6&&typeof stiffArm=='function'&&typeof feat=='function'&&feat('stiff'))return go(()=>stiffArm(c));return go(()=>cmove(c,'spin'))}}
