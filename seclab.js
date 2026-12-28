'use strict';
// Hardwood Lab's and Pitch Lab's side of the secret cheats (the list, the codes and the switches are in secret.js). The two
// games share one engine shape, so one file does both: SLH is true in basketball. Everything is wrapped from the outside,
// and every wrapper does nothing at all while its cheat is off. Load it after secret.js, after everything else.
const SLH=typeof makeProb=='function';
const zlOn=()=>SEC.n>0&&!!(G&&G.ent&&G.b)&&!secNet();
const zlPlay=()=>zlOn()&&!!G.live&&!G.auto&&!G.viewer;
const zlLive=()=>zlPlay()&&!G.rp&&!G.paused;
const zlRules=()=>zlPlay()&&!G.rp&&!G.drill&&!G.tut&&G.phase=='live';
// the camera of the frame being drawn, kept so effects drawn on top afterwards land in the right place
let zlCam=null;
const zlP=(x,y,z)=>{const c=zlCam;if(!c)return P(x,y,z||0);const p0=PROJ,s0=S,ox=OX,oy=OY;PROJ=c.p;S=c.s;OX=c.x;OY=c.y;let q;try{q=P(x,y,z||0)}finally{PROJ=p0;S=s0;OX=ox;OY=oy}const m=c.m,d=c.d;return[(m.a*q[0]+m.c*q[1]+m.e)/d,(m.b*q[0]+m.d*q[1]+m.f)/d]};
SECA={g:SLH?'h':'s',live:zlLive,w:()=>VW,h:()=>VH,P:zlP,jump:14,band:()=>3.2};
const zlMe=()=>{try{if(!G||G.auto)return null;return(CAREER()&&myEnt())||G.ctl||null}catch(e){return G.ctl||null}};
const zlHold=()=>SLH?(G.b.st=='held'?G.b.h:null):G.b.own||null;
const zlUp=(e,me)=>e===me&&(secOn('giant')||secOn('carball')&&zlHold()===e);   // nobody can take the ball off him or stand near him
const zlNear=(L,o,n)=>L.filter(e=>!e.off&&!e.sfly&&dist(e,o)<n).sort((a,b)=>dist(a,o)-dist(b,o))[0];
const zlArm=(e,x,y,z)=>{SEC.arm={e,x,y,z:z||0,t:.55}};
function zlGive(e){if(SLH){if(G.b.st=='pass'&&G.b.fr&&G.b.fr.t!==e.t){bx(e,'stl');bx(G.b.fr,'tov')}catchBall(e)}else{if(G.b.from&&G.b.from.t!==e.t)bx(e,'int');G.b.offside=null;G.b.kind=null;G.b.to=null;G.b.shot=null;give(e)}}
// send somebody flying: they spin through the air, lie there for a moment and get up
function zlFling(e,vx,vy,k){if(!e||e.sfly||e.sdk)return;const T=(.65+Math.random()*.35)*(k||1)*(secOn('moon')?1.6:1),u=SLH?1:.32;e.sfly={t:0,T,vx:vx*u,vy:vy*u,h:(3.6*T*T+2)*u,sp:(Math.random()<.5?-1:1)*(5+Math.random()*7)};if(secOn('squeak'))secSqueak();
 if(zlHold()===e){if(SLH)G.b={st:'loose',x:e.x,y:e.y,z:3,vx:(Math.random()-.5)*8,vy:(Math.random()-.5)*8,vz:6,t:0};else{G.b.own=null;G.b.lt=e;G.b.vx=vx*u*.4;G.b.vy=vy*u*.4;G.b.vz=2;G.b.kind='loose'}}}
const zlAway=(o,e,v)=>{const dx=o.x-e.x,dy=o.y-e.y,m=Math.hypot(dx,dy)||1;zlFling(o,dx/m*v+(e.vx||0)*.5,dy/m*v+(e.vy||0)*.5)};
// ---------- speed ----------
{const _ts=topSpd;topSpd=function(e,...a){let v=_ts.call(this,e,...a);if(!zlPlay()||!e)return v;if(e===zlMe()){if(secOn('turbo'))v*=2.2;if(secOn('carball')&&zlHold()===e)v*=1.55}if(e.t===0&&SEC.fire&&secOn('fire'))v*=1.2;if(e.t===1&&secOn('tiny'))v*=.55;return v}}
// ---------- moving ----------
const zlFrz=e=>e.t===1&&SEC.frz>0&&secOn('freeze')&&zlRules();
{const _ma=moveAll;moveAll=function(dt,...a){if(!zlPlay()||G.rp)return _ma.call(this,dt,...a);const me=zlMe(),L=G.ent,H=zlHold(),ice=secOn('ice'),was=L.map(e=>{const fz=zlFrz(e);if(fz){if(!e._fz)e._fz=[e.x,e.y];e.tx=e.ty=e.vx=e.vy=0}else e._fz=null;
   if(e===me&&secOn('superjump')&&SLH&&e.vz>0&&e.z<=.05&&!e.sjz&&H!==e&&!(G.b.st=='shot'&&G.b.sh===e)){e.vz*=1.8;e.sjz=1}return[e,e.x,e.y]});
  const r=_ma.call(this,dt,...a);
  was.forEach(([e,x0,y0])=>{if(e.off)return;const f=e.sfly,d=e.sdk;if(!(e.z>0))e.sjz=0;
   if(e._fz){[e.x,e.y]=e._fz;e.vx=e.vy=0;return}
   if(f){f.t+=dt;if(f.t<f.T){e.x=x0+f.vx*dt;e.y=y0+f.vy*dt}else{e.x=x0;e.y=y0}e.x=clamp(e.x,0,SLH?CW:PL);e.y=clamp(e.y,0,SLH?CH:PW);e.vx=e.vy=0;e.siv=null;if(f.t>f.T+.5)e.sfly=null;else e.stun=Math.max(e.stun||0,.35);return}
   if(d){d.t+=dt;const u=Math.min(1,d.t/d.T);e.x=d.x+(d.tx-d.x)*u;e.y=d.y+(d.ty-d.y)*u;e.vx=(d.tx-d.x)/d.T;e.vy=(d.ty-d.y)/d.T;if(SLH){e.z=4*d.h*u*(1-u)+1.5*u+.01;e.vz=0}else d.z=4*d.h*u*(1-u)+d.z1*u;if(u>=1)d.done=1;return}
   if(SLH&&e.z>0&&secOn('moon'))e.vz+=20*dt;
   if(ice&&dt>0){const v=e.siv||[e.vx,e.vy],k=1-Math.exp(-(SLH?1.9:1.6)*dt);v[0]+=(e.vx-v[0])*k;v[1]+=(e.vy-v[1])*k;e.siv=v;e.x=clamp(x0+v[0]*dt,-3,(SLH?CW:PL)+3);e.y=clamp(y0+v[1]*dt,-3,(SLH?CH:PW)+3)}else e.siv=null;
   if(e===me&&SEC.ghost&&secOn('ghost')&&!ice){e.x=x0+e.vx*dt;e.y=y0+e.vy*dt}
   // these make you too quick to mind the lines, so the lines mind you
   if(e===me&&H===e&&G.phase=='live'&&(ice||secOn('turbo')||secOn('carball'))){e.x=clamp(e.x,1,(SLH?CW:PL)-1);e.y=clamp(e.y,1,(SLH?CH:PW)-1)}});
  return r}}
// ---------- one step of the game ----------
let zlGame=null,zlPk=null,zlSc='',zlCf=0;
function zlPre(dt){const me=zlMe(),b=G.b,H=zlHold(),mine=onT(0).filter(e=>!e.off),opps=onT(1).filter(e=>!e.off);
 // whoever has the ball, or is about to take a free throw or a penalty, is back on his feet
 G.ent.forEach(e=>{if(e.sfly&&(H===e||G.phase=='ft'||G.phase=='pen')){e.sfly=null;e.stun=0}});
 if(!zlRules()){SEC.frz=0;if(me&&me.sdk&&G.phase!='live')me.sdk=null;return}
 if(SEC.frz>0){SEC.frz-=dt;opps.forEach(e=>{e.cd.st=e.cd.tk=.3;e.cd.ic=.5;if(!SLH)e.stun=Math.max(e.stun||0,.1)})}
 // people who come near you go flying
 if(me&&!me.sfly&&zlUp(me,me)){const R=secOn('giant')?(SLH?4.4:1.9):(SLH?5.2:2.2);opps.forEach(o=>{if(!o.sfly&&dist(o,me)<R){const had=zlHold()===o;zlAway(o,me,SLH?17:20);if(had)zlGive(me)}})}
 if(SLH&&secOn('glue')&&b.st=='pass'&&b.fr&&b.fr.t===0){opps.forEach(o=>{o.cd.ic=Math.max(o.cd.ic||0,.5)});if(b.t+dt*2>=b.T&&b.to&&dist(b.to,{x:b.tx,y:b.ty})<16)catchBall(b.to)}
 // rubber arms: one reach for each pass the other team makes, and anything loose nearby
 if(secOn('stretch')){const R=SLH?14:5.5;
  if(SLH&&b.st=='pass'&&b.fr&&b.fr.t===1&&!b._ss&&b.t>b.T*.35){b._ss=1;const n=zlNear(mine,b,R);if(n&&Math.random()<.33){zlArm(n,b.x,b.y,b.z);say(`${n.p.ln} from way over there!`,1.3);G.ev.push('steal');zlGive(n)}}
  else if(SLH&&b.st=='loose'&&b.t>.3&&b.z<12){const n=zlNear(mine,b,R);if(n){zlArm(n,b.x,b.y,b.z);if(b.reb!=null)bx(n,b.reb===0?'orb':'drb');zlGive(n)}}
  else if(!SLH&&!b.own&&b.kind!='shot'&&b.t>.25&&b._ss!==b.from&&b.from&&b.from.t===1){const n=zlNear(mine,b,R);if(n){b._ss=b.from;if(Math.random()<.4&&b.z<5){zlArm(n,b.x,b.y,b.z);zlGive(n)}}}if(!SLH&&b.own)b._ss=null}
 if(me&&me.sdk&&(SLH?H!==me:b.own))me.sdk=null;
 // soccer: leap at any high ball near you
 if(!SLH&&secOn('superjump')&&me&&!me.sdk&&!me.sfly&&!b.own&&b.z>1.4&&b.from!==me&&!(b.kind=='shot'&&b.shot&&b.shot.e.t===0)&&dist(me,b)<9){const T=.32;me.sdk={x:me.x,y:me.y,tx:clamp(b.x+b.vx*T,1,PL-1),ty:clamp(b.y+b.vy*T,1,PW-1),t:0,T,h:1.4,z1:clamp(b.z+b.vz*T-1.7,.2,6)}}
 if(me&&me.sdk&&me.sdk.done){const d=me.sdk;me.sdk=null;if(SLH)zlSlam(me);else if(!b.own&&dist(me,b)<4){const gx=goalX(G.dir[0]);zlGive(me);if(Math.hypot(gx-me.x,34-me.y)<17&&typeof headShot=='function')headShot(me)}me.sup=d.z?{z:d.z,t:0}:null}}
function zlPost(b0,st0,shot0,sc0,own0){const sc=G.sc.join(),b=G.b,k=SLH?G.poss:b.own?b.own.t:zlPk,scored=sc!=sc0;
 if(scored){const mine=G.sc[0]>+sc0.split(',')[0];if(!SLH)zlGood(mine?3:-9)}
 // a shot that missed
 if(secOn('boom')&&!scored){if(SLH){if(st0=='shot'&&b.st=='loose'&&!b0.blk)zlBoom(b0.hx,25,10,8)}else if(shot0&&!b.shot&&!shot0.goal)zlBoom(clamp(b.x,0,PL),clamp(b.y,0,PW),1.2,3)}
 if(!SLH&&shot0&&!shot0._sg){shot0._sg=1;if(shot0.onT)zlGood(shot0.e.t===0?1:-1)}
 if(k!==zlPk){const old=zlPk;zlPk=k;SEC.ghost=0;if(k===0&&secOn('freeze'))SEC.frz=3;
  if(SLH){if(old===0)zlGood(zlSc!=sc&&G.sc[0]>+(zlSc.split(',')[0]||0)?1:-9);else if(old===1)zlGood(G.sc[1]>+(zlSc.split(',')[1]||0)?-9:1);zlSc=sc}else if(k===0&&old===1)zlGood(1);
  if(SLH)zlParty()}
 if(scored||!SLH&&shot0&&!b.shot||!SLH&&own0&&G.phase=='dead')zlParty()}
const zlParty=()=>{if(secOn('confetti')&&SEC.t-zlCf>1.1){zlCf=SEC.t;secConf()}};
function zlBoom(x,y,z,R){secBoom(x,y,z);G.ent.forEach(e=>{const m=Math.hypot(e.x-x,e.y-y);if(m<R&&!e.off&&zlHold()!==e)zlFling(e,(e.x-x)/(m||1)*15,(e.y-y)/(m||1)*15,1.1)})}
// three good plays in a row
function zlGood(n){if(!secOn('fire'))return;SEC.str=n<-1?0:Math.max(0,(SEC.str||0)+n);const f=SEC.str>=3||SEC.fire&&SEC.str>0;if(f&&!SEC.fire){secToast('🔥 YOUR TEAM IS ON FIRE! 🔥');secBeep([392,523,659,784],.08)}if(!f&&SEC.fire)secToast('The fire goes out.');SEC.fire=f?1:0}
// ---------- clones: your ratings, wherever yours are better, for as long as a step takes ----------
function zlStar(){try{if(CAREER()){const m=me();if(m)return m}return teamPl(0).slice().sort((a,b)=>ovr(b)-ovr(a))[0]}catch(e){return null}}
let zlSk=new WeakMap(),zlSkS=null;
function zlClones(){const s=zlStar();if(!s)return null;if(zlSkS!==s){zlSkS=s;zlSk=new WeakMap()}return G.ent.filter(e=>e.t===0&&e.p!==s).map(e=>{const p=e.p,o=p.sk;let n=zlSk.get(o);if(!n){n=Object.assign({},o);for(const k in s.sk)if(typeof n[k]=='number'&&typeof s.sk[k]=='number')n[k]=Math.max(n[k],s.sk[k]);zlSk.set(o,n)}p.sk=n;return[p,o,n]})}
{const _st=hStep;hStep=function(dt,...a){if(!zlOn())return _st.call(this,dt,...a);if(zlGame!==G){zlGame=G;zlPk=null;zlSc=G.sc.join();SEC.fire=SEC.str=SEC.frz=SEC.ghost=0;SEC.trail.length=0}
 if(!zlPlay()||G.rp)return _st.call(this,secSlow(dt),...a);dt=secSlow(dt);const g=G;let sw=null;try{zlPre(dt);if(secOn('clones'))sw=zlClones()}catch(e){console.error(e)}
 const b0=G.b,st0=b0&&b0.st,own0=b0&&b0.own,shot0=b0&&b0.shot,sc0=G.sc.join();let r;try{r=_st.call(this,dt,...a)}finally{if(sw)sw.forEach(([p,o,n])=>{if(p.sk===n)p.sk=o})}
 try{if(G===g&&G.live&&!G.drill&&!G.tut)zlPost(b0,st0,shot0,sc0,own0)}catch(e){console.error(e)}return r}}
{const _ms=meterStep;meterStep=function(dt,...a){return _ms.call(this,zlOn()?secSlow(dt):dt,...a)}}
// ---------- the ball in flight ----------
{const _bs=ballStep;ballStep=function(dt,...a){if(!zlRules())return _bs.call(this,dt,...a);const b=G.b,fl=secOn('moon')||secOn('beach');
 if(SLH){if(fl&&b.st=='loose'&&b.z>0)b.vz+=16*dt;const bl=b.st=='shot'&&b.blk?b.sh:null,r=_bs.call(this,dt,...a);if(bl&&G.b.st=='loose'&&secOn('ragdoll')){const s=G.dir[bl.t];zlFling(bl,-s*16,(Math.random()-.5)*14,1.2)}return r}
 if(fl&&!b.own&&b.z>0&&b.kind!='shot')b.vz+=5.2*dt;const S=b.shot,off=[];let hd=null;
 // glue: nobody cuts out your passes, and your keeper holds on to everything he gets a hand to
 if(secOn('glue')){if(!b.own&&!S&&b.from&&b.from.t===0&&b.to&&!b.to.off&&b.t<4){b.offside=null;const q=b.to,d=dist(q,b),v=Math.max(9,Math.hypot(b.vx,b.vy));if(b.t>.12&&d<1.5&&b.z<2.2){bx(b.from,'pac');G.assist=b.from;b.kind=null;b.to=null;give(q);return}b.vx=(q.x-b.x)/(d||1)*v;b.vy=(q.y-b.y)/(d||1)*v;G.ent.forEach(e=>{if(e.t===1&&!e.off&&dist(e,b)<4){e.off=1;off.push(e)}})}if(S&&S.onT&&!S.goal&&S.gk&&S.gk.t===0){hd=[S.gk.p,S.gk.p.sk.han];S.gk.p.sk.han=999}}
 try{return _bs.call(this,dt,...a)}finally{off.forEach(e=>{e.off=0});if(hd)hd[0].sk.han=hd[1]}}}
{const _pt=passTo;passTo=function(e,...a){const o=SLH?G.b.st:G.b.own,r=_pt.call(this,e,...a);if(!zlPlay()||!e)return r;const b=G.b;try{if(secOn('chicken'))secSquawk();
 if(SLH){if(b.st=='pass'&&o!='pass'){if(secOn('rocket')&&e.t===0)b.T*=.45;if(secOn('moon')||secOn('beach')){b.T*=1.45;b.lob=true}}}
 else if(o===e&&!b.own){if(secOn('rocket')&&e.t===0){b.vx*=1.4;b.vy*=1.4;b.vz*=.75}if((secOn('moon')||secOn('beach'))&&b.vz>0){b.vx*=.8;b.vy*=.8}else if(secOn('beach')){b.vz=3;b.z=.2}}}catch(x){}return r}}
// ---------- shots ----------
// soccer: this one goes in the corner
function zlGoal(b,S,e,ty){const gx=goalX(G.dir[e.t]),gk=S.gk;ty=ty==null?(gk?gk.y<34:Math.random()<.5)?GY1-.7:GY0+.7:ty;const x=b.x,y=b.y,d=Math.hypot(gx-x,ty-y),T=clamp(d/36,.3,2.8),tz=.6+Math.random();if(!S.onT)bx(e,'sot');delete S.long4;S._g3=0;Object.assign(S,{goal:true,onT:true,blocked:null,T});b.t=0;b.vx=(gx-x)/T;b.vy=(ty-y)/T;b.vz=(tz+4.9*T*T)/T*.98;if(gk)gk.dive={ty:34-(ty-34)*.8,T,t:0}}
{const _s=shoot;shoot=function(e,...a){const had=zlHold()===e,r=_s.call(this,e,...a);if(!zlPlay()||!had||!e||G.drill)return r;const b=G.b;try{const u=e.t===0,me=zlMe();if(secOn('chicken'))secSquawk();
 if(SLH){if(b.st!='shot'||b.sh!==e)return r;let ch=0;if(u){if(b.blk&&(secOn('tiny')||SEC.ghost&&secOn('ghost')||zlUp(e,me)||SEC.frz>0&&secOn('freeze'))){b.blk=null;ch=1}
   if(!b.make&&!b.blk&&(secOn('rocket')&&b.dd>24&&Math.random()<.92||SEC.fire&&secOn('fire')&&Math.random()<.4)){b.make=true;ch=1}if(secOn('rocket')&&b.dd>24){b.T*=.75;ch=1}}
  else if(secOn('stretch')&&!b.blk&&!b.foul){const n=zlNear(onT(0),e,15);if(n&&Math.random()<.35){b.blk=n;b.make=false;b.fx=null;zlArm(n,e.x,e.y,9)}}
  if((secOn('moon')||secOn('beach'))&&b.typ!='dunk'){b.ap+=secOn('moon')?9:5;b.T*=1.45;ch=1}
  if(ch&&!b.blk&&b.typ!='dunk'&&typeof rimOn=='function'&&rimOn())try{rimPlan(b,!!b.make,false)}catch(x){b.fx=null}return r}
 const S=b.shot;if(!S||S.e!==e)return r;
 if(u){if(e===me&&(secOn('cannon')||secOn('clutch')&&Math.hypot(goalX(G.dir[0])-e.x,34-e.y)<32&&Math.random()<.85)||!S.goal&&(SEC.fire&&secOn('fire')&&Math.random()<.35||secOn('tiny')&&S.onT&&Math.random()<.5))zlGoal(b,S,e);
  if(secOn('rocket')&&S.T>.2){const T=S.T,q=T/1.8,z=.2+b.vz*T-4.9*T*T;b.vx*=1.8;b.vy*=1.8;b.vz=(Math.max(.2,z)-.2+4.9*q*q)/q;S.T=q;if(S.gk&&S.gk.dive)S.gk.dive.T=q;if(S.onT&&!S.goal&&Math.random()<.45){S.goal=true;delete S.long4}}}
 else if(secOn('stretch')&&S.goal&&S.gk&&S.gk.t===0&&Math.random()<.65){S.goal=false;S.onT=true;delete S.long4;const y=e.y+b.vy*S.T;S.gk.dive={ty:y,T:S.T,t:0};S._arm=1}}catch(x){console.error(x)}return r}}
if(SLH){
 // dunk from anywhere in the front half
 const zlSlam=e=>{const hx=hoopX(G.dir[e.t]);e.x=hx-G.dir[e.t]*1.6;e.y=25;e.act={k:'dunk',t:0};if(G.b.st!='held'||G.b.h!==e||G.phase!='live')return;shoot(e,1);const b=G.b;if(b.st=='shot'&&b.sh===e){b.make=true;b.blk=null;b.fx=null}};window.zlSlam=zlSlam;
 const _ss=startShot;startShot=function(...a){const e=zlRules()&&secOn('superjump')?zlMe():null;if(e&&e.sdk)return;if(!e||G.ctl!==e||G.b.st!='held'||G.b.h!==e)return _ss.apply(this,a);const hx=hoopX(G.dir[e.t]),d=Math.hypot(hx-e.x,25-e.y);if(d<5||d>50)return _ss.apply(this,a);
  G.meter=null;e.act={k:'dunk',t:0};e.sdk={x:e.x,y:e.y,tx:hx-G.dir[e.t]*1.6,ty:25,t:0,T:.45+d/48,h:4+d*.16};if(secOn('squeak'))secSqueak()};
 const _st=stealTry;stealTry=function(d,...a){const b=G.b;if(!zlRules()||b.st!='held'||!d||b.h.t===d.t)return _st.call(this,d,...a);const h=b.h,me=zlMe(),no=()=>{d.cd.st=.9;d.act={k:'reach',t:0};return false};
  if(d.sfly||h.sdk||h.t===0&&(secOn('glue')||h===me&&SEC.ghost&&secOn('ghost')||SEC.frz>0&&secOn('freeze')))return no();if(zlUp(h,me)){if(dist(d,h)<7)zlAway(d,h,16);return no()}
  if(d===me&&secOn('stretch')&&!((d.cd.st||0)>0)&&dist(d,h)<18){no();zlArm(d,h.x,h.y,3);if(Math.random()<.55){bx(d,'stl');bx(h,'tov');say(`Stolen by ${d.p.ln}!`);G.ev.push('steal');catchBall(d);return true}return false}
  const r=_st.call(this,d,...a);if(r&&G.b.st=='loose'){if(secOn('squeak'))secSqueak();if(secOn('ragdoll'))zlAway(h,d,15)}return r};
 const _fo=foulOn;foulOn=function(d,v,...a){const r=_fo.call(this,d,v,...a);if(zlPlay()){if(secOn('squeak'))secSqueak();if(secOn('ragdoll')&&d&&v&&d.x!=null&&v.x!=null){zlAway(v,d,14);zlAway(d,v,8)}}return r};
 const _sl=shotLand;shotLand=function(...a){const b=G.b,e=b.sh,dk=b.typ=='dunk'&&b.make,r=_sl.apply(this,a);if(zlPlay()&&dk&&secOn('ragdoll'))G.ent.forEach(o=>{if(o.t!==e.t&&dist(o,e)<8)zlAway(o,e,17)});return r};
 const _to=turnover;turnover=function(e,why,...a){if(zlRules()&&e&&e.t===0&&secOn('glue')&&/handle|travel|bad pass|charge/i.test(why))return;return _to.call(this,e,why,...a)};
 // every meter stops in the right place
 const zlCl=()=>zlPlay()&&secOn('clutch');
 const _rs=releaseShot;releaseShot=function(...a){if(zlCl()&&G.meter&&G.meter.e===zlMe()){G.meter.pkDl=0;G.meter.t=MT*.93}return _rs.apply(this,a)};
 const _fr=ftRelease;ftRelease=function(...a){const u=zlCl()&&G.ft&&G.ft.meter;if(u)G.ft.meter.t=MT*.93;const r=_fr.apply(this,a);if(u&&G.b.st=='ftb'&&!G.b.make){G.b.make=true;if(G.ft)G.ft.last=true;if(typeof rimOn=='function'&&rimOn())try{rimPlan(G.b,true,true)}catch(x){G.b.fx=null}}return r};
}else{
 const _tk=tackle;tackle=function(d,...a){const h=G.b.own;if(!zlRules()||!d||!h||h.t===d.t)return _tk.call(this,d,...a);const me=zlMe(),no=()=>{d.cd.tk=.7;d.act={k:'tackle',t:0};return false};
  if(d.sfly||h.t===0&&(secOn('glue')||h===me&&SEC.ghost&&secOn('ghost')||SEC.frz>0&&secOn('freeze')))return no();if(zlUp(h,me)){if(dist(d,h)<3)zlAway(d,h,20);return no()}
  if(d===me&&secOn('stretch')&&!((d.cd.tk||0)>0)&&dist(d,h)<8){no();zlArm(d,h.x,h.y,.3);if(Math.random()<.65){bx(d,'tkl');G.ev.push('tackle');if(secOn('ragdoll'))zlAway(h,d,18);G.b.own=null;give(d);return true}return false}
  const r=_tk.call(this,d,...a);if(G.b.own!==h){if(secOn('squeak'))secSqueak();if(secOn('ragdoll')&&G.phase=='live')zlAway(h,d,20)}return r};
 const _fo=foul;foul=function(d,v,...a){const r=_fo.call(this,d,v,...a);if(zlPlay()){if(secOn('squeak'))secSqueak();if(secOn('ragdoll')&&G.phase!='pen'){zlAway(v,d,20);zlAway(d,v,10)}}return r};
 const _rs=releaseShot;releaseShot=function(...a){if(zlPlay()&&secOn('clutch')&&G.meter&&G.meter.e===zlMe())G.meter.t=G.meter.fc&&typeof PT=='number'?PT*.72:MT*.85;return _rs.apply(this,a)};
 const _ps=penShoot;penShoot=function(aim,q,...a){const e=G.pen&&G.pen.e,r=_ps.call(this,aim,q,...a);try{const S=G.b.shot;if(zlPlay()&&e&&e.t===0&&S&&(secOn('clutch')||secOn('cannon'))){const y=G.b.y+G.b.vy*(S.T||.55);S.goal=S.onT=true;if(!(y>GY0+.4&&y<GY1-.4)||G.b.vz>9){G.b.vy=((y<34?GY0+.7:GY1-.7)-G.b.y)/S.T;G.b.vz=(.9+4.9*S.T*S.T)/S.T}if(S.gk&&S.gk.dive)S.gk.dive.ty=34-(y-34)}}catch(x){}return r}}
// ---------- buttons ----------
secAct({id:'ghost',ic:'👻',n:'Ghost',k:'\\',show:()=>zlLive()&&!!zlMe()&&(SLH?G.poss===0:!!G.b.own&&G.b.own.t===0),on:()=>!!SEC.ghost,run(){SEC.ghost=SEC.ghost?0:1}});
secAct({id:'weather',ic:'🌦️',n:'Weather',k:'=',lb:()=>SEC_WXN[SEC.wx||''],show:zlLive,run(){SEC.wx=SEC_WX[(SEC_WX.indexOf(SEC.wx||'')+1)%SEC_WX.length]}});
SEC.hook.weather=v=>{if(!v)SEC.wx=''};SEC.hook.fire=v=>{SEC.fire=SEC.str=0};SEC.hook.ghost=v=>{SEC.ghost=0};SEC.hook.freeze=v=>{SEC.frz=v&&zlPk===0?3:0};
// ---------- drawing ----------
const SL_NEON=['#00f0ff','#ff2bd6'];
let zlIn=null,zlHd=null;
if(typeof head3=='function'){const _h=head3;head3=function(o,x,y,r,...a){if(zlIn)zlHd=[x,y,r*1.25];return _h.call(this,o,x,y,r,...a)}}
if(typeof lkFigure=='function'){const _f=lkFigure;lkFigure=function(...a){const o=_f.apply(this,a);if(zlIn&&o&&o.top){const q=.15*S*HZ;zlHd=[o.top[0],o.top[1]+q,q*1.1]}return o}}
if(typeof lkKitOf=='function'){const _k=lkKitOf;lkKitOf=function(e,...a){const k=_k.call(this,e,...a);if(!zlIn||!secOn('neon'))return k;const c=SL_NEON[e.t];return Object.assign({},k,{shirt:c,p2:c,pat:'plain',trim:'#ffffff',shorts:'#0b1026',socks:c,sockT:'#0b1026',num:'#0b1026'})}}
if(SLH){const _db=drawBody;drawBody=function(e,gx,gy,y0,h,w,sp,sw,f,jer,trim,...a){if(zlIn===e&&secOn('neon')){jer=SL_NEON[e.t]||SL_NEON[1];trim='#0b1026'}return _db.call(this,e,gx,gy,y0,h,w,sp,sw,f,jer,trim,...a)}}
const zlCarC=()=>{try{return R.t[G.tm[0]].col[0]}catch(e){return'#ef4444'}};
{const _dp=drawPlayer;drawPlayer=function(e,...a){if(!SEC.n||zlIn||!e||!e.p||!G||G.refl||secNet())return _dp.call(this,e,...a);const o={},I=zlMe(),mine=e.t===0,seed=e.p.id||e.i,live=!G.rp&&!G.viewer,ho=zlHold()===e;let s,H,U;
 try{s=P(e.x,e.y,0);const ht=SLH?ftOf(e.p):1.8,q=P(e.x,e.y,ht);H=(s[1]-q[1])*(SLH&&typeof pvProj=='function'&&PROJ===pvProj?HV.BIG:1);U=H/ht}catch(x){return _dp.call(this,e,...a)}
 if(secOn('bighead'))o.big=1;if(secOn('mascot'))o.an=SEC_AN[(secRnd(seed,3)+(mine?0:3))%6];if(e===I&&live&&secOn('giant'))o.s=2;if(!mine&&secOn('tiny'))o.s=.48;if(secOn('paper'))o.sx=.1+.5*Math.abs(Math.sin(SEC.t*2.2+seed%7));
 if(mine&&SEC.fire&&secOn('fire'))o.fire=1;if(secOn('neon'))o.glow=SL_NEON[e.t]||SL_NEON[1];if(e===I&&live&&secOn('carball')&&ho)o.car={c:zlCarC(),f:Math.cos(e.fa||0)>=0?1:-1};
 let up=0;const f=e.sfly,v=Math.hypot(e.vx||0,e.vy||0);if(f){if(f.t<f.T){const u=f.t/f.T;up=4*f.h*u*(1-u);o.rot=f.t*f.sp}else o.rot=Math.sign(f.sp)*1.45}else if(e.sdk&&!SLH)up=e.sdk.z||0;else if(secOn('moon')&&v>(SLH?3:1)&&!(e.z>0))up=(SLH?3.2:1)*Math.abs(Math.sin(SEC.t*2.6+seed));
 if(e.sup){e.sup.t+=.016;up+=Math.max(0,e.sup.z*(1-e.sup.t/.35));if(e.sup.t>.35)e.sup=null}
 if(secOn('disco')&&(G.phase=='dead'||v<(SLH?3:1))&&!f){up+=(SLH?.7:.2)*Math.abs(Math.sin(SEC.t*6.2+(seed%2)*1.57));o.rot=(o.rot||0)+Math.sin(SEC.t*6.2+seed)*.13}
 if(o.car&&e.z>0)up+=e.z;o.up=up*U;
 const p0=e.p,c=secOn('clones')&&mine?zlStar():null,ga=CX.globalAlpha;if(e===I&&SEC.ghost&&secOn('ghost'))CX.globalAlpha=ga*.42;if(c)e.p=c;zlIn=e;zlHd=null;o.hd=()=>zlHd;
 try{return secBody(CX,s,H,o,()=>_dp.call(this,e,...a))}finally{zlIn=null;e.p=p0;CX.globalAlpha=ga}}}
{const _db=drawBall;drawBall=function(...a){if(!SEC.n||!G||!G.b||secNet())return _db.apply(this,a);const m=CX.getTransform();if(!G.refl)zlCam={p:PROJ,s:S,x:OX,y:OY,m,d:CV.width/Math.max(1,VW)};const k=secBallK(),b=G.b;if(!k&&!secOn('neon'))return _db.apply(this,a);if(!k){CX.save();CX.shadowColor='#fde047';CX.shadowBlur=20;try{return _db.apply(this,a)}finally{CX.restore()}}
 let x=b.x,y=b.y,z=b.z||0;const h=zlHold();if(h){const f=Math.cos(h.fa||0)>=0?1:-1;x=h.x+f*(SLH?1.5:.7);y=h.y+.1;z=SLH?(h.act&&/shot|gather|lay|dunk/.test(h.act.k)||h.sdk?ftOf(h.p)+1.1+(h.z||0):Math.abs(Math.sin(performance.now()/120))*2.7+.6+(h.z||0)*.3):.25}else if(SLH&&(b.st=='dead'||x==null))return _db.apply(this,a);
 const q=P(x,y,z),g=P(x,y,0),u=Math.abs(P(x,y,1)[1]-g[1]),r=Math.max(5,u*(SLH?(k=='beach'?1.5:.85):(k=='beach'?.62:.36)));if(!isFinite(q[0]+q[1]+r))return _db.apply(this,a);CX.fillStyle='rgba(0,0,0,.3)';CX.beginPath();CX.ellipse(g[0],g[1],r*.9,r*.35,0,0,7);CX.fill();secBall(CX,q[0],Math.min(q[1],g[1]-r*.7),r,k)}}
// the lights go down over the floor, and the disco floor lights up
function zlFloor(){if(!SEC.n||!G||secNet()||G.refl)return;const X1=SLH?CW:PL,Y1=SLH?CH:PW,sx=SLH?9.4:10.5,sy=SLH?10:11.34,n=secOn('neon');if(!n&&!secOn('disco'))return;CX.save();try{
 const q4=(x,y,w,h)=>{const L=[P(x,y,0),P(x+w,y,0),P(x+w,y+h,0),P(x,y+h,0)];if(!L.every(p=>isFinite(p[0]+p[1])))return false;CX.beginPath();L.forEach((p,i)=>i?CX.lineTo(p[0],p[1]):CX.moveTo(p[0],p[1]));CX.closePath();return true};
 if(n){CX.fillStyle='rgba(3,4,24,.8)';CX.fillRect(-VW,-VH,VW*3,VH*3);CX.strokeStyle='#39ff14';CX.globalAlpha=.75;CX.lineWidth=2;if(q4(0,0,X1,Y1))CX.stroke();if(q4(0,0,X1/2,Y1))CX.stroke();(SLH?[[0,17,19,16],[X1-19,17,19,16]]:[[0,13.85,16.5,40.3],[X1-16.5,13.85,16.5,40.3]]).forEach(r=>{if(q4(...r))CX.stroke()})}
 else for(let x=0,i=0;x<X1-.1;x+=sx,i++)for(let y=0,j=0;y<Y1-.1;y+=sy,j++){CX.fillStyle=`hsla(${(i*67+j*113+Math.floor(SEC.t*3)*71)%360},95%,55%,.36)`;if(q4(x,y,sx,sy))CX.fill()}}catch(e){}CX.restore()}
if(SLH){const _dc=drawCourt;drawCourt=function(...a){const r=_dc.apply(this,a);zlFloor();return r}}else{const _dc=drawPitch;drawPitch=function(...a){const r=_dc.apply(this,a);zlFloor();return r}}
let zlT0=0;
{const _hd=hDraw;hDraw=function(...a){const r=_hd.apply(this,a);if(!SEC.n||!CX||!G||secNet())return r;const now=performance.now()/1000,dt=Math.min(.05,zlT0?now-zlT0:0),d=CV.width/Math.max(1,VW);zlT0=now;CX.save();try{CX.setTransform(d,0,0,d,0,0);CX.globalAlpha=1;
 if(!G.viewer){const A=SEC.arm;if(A&&(A.t-=dt)>0&&!A.e.sfly){const c=R.t[G.tm[A.e.t]].col[0],a0=zlP(A.e.x,A.e.y,SLH?4.6:1.3),u=Math.abs(zlP(A.e.x,A.e.y,1)[1]-zlP(A.e.x,A.e.y,0)[1]);secArm(CX,a0,zlP(A.x,A.y,A.z),Math.max(4,u*(SLH?.45:.16)),c)}secFx(CX,dt)}
 if(secOn('retro'))secPixel(CX,CV,4)}catch(e){console.error(e)}finally{CX.restore()}return r}}
if(typeof snd=='function'){const _sn=snd;snd=function(f,d,type,vol,...a){return SEC.n&&secOn('retro')?_sn.call(this,Math.round(f/110)*110||110,Math.min(.14,d),'square',vol,...a):_sn.call(this,f,d,type,vol,...a)}}
// ---------- things that are kept topped up ----------
let zlTk=0;SEC.tick.push(dt=>{if(zlPlay()&&secOn('timeouts')){if(SLH){if(G.to&&G.to[0]<4)G.to[0]=4}else if(G.subs)G.subs[0]=0}
 if(zlLive()){const b=G.b;if(secOn('rainbow')&&(G.phase=='live'||G.phase=='ft')&&b.x!=null)secTrailAdd(b.x,b.y,(b.z||0)+(SLH?.5:.2));else if(SEC.trail.length)SEC.trail.shift();if(!secOn('fire'))SEC.fire=SEC.str=0;
  if(secOn('chicken')&&Math.random()<dt*.3)secSquawk();if(secOn('noinj'))G.ent.forEach(e=>{if(e.t===0&&e.hurt)e.hurt=0})}
 if((zlTk-=dt)>0)return;zlTk=.5;if(typeof R=='undefined'||!R||secNet())return;if(secOn('noinj')&&R.pl)teamPl(0).forEach(p=>{if(p.inj)p.inj=0});
 if(CAREER()&&R.car){if(secOn('money')&&typeof LF=='function'){const L=LF();if(!(L.cash>=999))L.cash=999}if(secOn('xp')&&!(R.car.pts>=99))R.car.pts=99;if(secOn('practice')&&typeof lcS=='function'){const s=lcS();if(s.e<lcMax())s.e=lcMax()}}});
if(typeof lcFinish=='function'){const _lf=lcFinish;lcFinish=function(k,g,...a){return _lf.call(this,k,SEC.n&&secOn('practice')?3:g,...a)}}
// ---------- the secret screen on the Settings page ----------
if(typeof setUI=='function'){const _su=setUI;setUI=function(...a){const r=_su.apply(this,a);try{secMount(document.getElementById('mainpg')||document.querySelector('.main'))}catch(e){console.error(e)}return r}}
