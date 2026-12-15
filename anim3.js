'use strict';
// Quick tackle, throw and catch animations that decide what happens, each with its own switch on the Game features page.
// Tackles: the game picks a tackle from the angle, speed, size and strength of both players (form tackle, driven back,
//   falls forward, knocked sideways, ankle trip, dragged down from behind, blindside sack). The ball is spotted where the
//   carrier lands, so falling forward gains yards, getting driven back loses them, and a side hit can knock him out of bounds.
// Throws: the QB's throwing motion depends on the moment (quick flick, step-up throw, deep wind-up, sidearm under pressure,
//   fadeaway, throw on the run, jump pass). Each one changes how fast and how accurately the ball comes out, and where the
//   QB ends up. The slingshot pull-back throw is unchanged: the game just picks the motion.
// Catches: in stride, over the shoulder, turn-around, high-point leap, lunging reach or a body catch. The receiver moves to
//   where the ball actually is, and the catch decides whether he keeps running at full speed or has to stop and restart.
// Everything is short (about a quarter to half a second). Both teams get the same animations at every difficulty.
// This file wraps functions from game.js, ragdoll.js, render.js and others and leaves the originals alone. Load it late.
{const add=[['On the field','tkanim','Tackle animations','Different tackles (driven back, falling forward, side hits, ankle trips) decide where the runner goes down, and the ball is spotted there.'],
 ['On the field','thanim','Throwing animations','The QB throws differently depending on the moment (flick, step-up, deep wind-up, sidearm, fadeaway, on the run, jump pass). Each changes the ball\'s speed and accuracy and where the QB ends up.'],
 ['On the field','ctanim','Catching animations','Receivers catch in stride, over the shoulder, turning back, leaping or lunging. The catch moves them to the ball and decides if they keep running or have to stop.']];
 let prev='tackle2';add.forEach(a=>{if(!FEATS.some(f=>f[1]==a[1])){let i=FEATS.findIndex(f=>f[1]==prev);if(i<0)FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)}prev=a[1]})}
const A3={tk:0,th:0,ct:0};                     // counters for the self-check
const a3E=t=>{t=clamp(t,0,1);return 1-Math.pow(1-t,2.4)};
const a3Str=p=>DS2()?fs(p,'pow'):(p&&p.sk&&p.sk.str!=null?p.sk.str:(p&&p.o)||60);
const a3Line=p=>(p.s=='O'&&p.i>5)||(p.s=='D'&&p.i<4);
const a3Mass=p=>a3Line(p)?1.35:(p.s=='D'&&p.i>=4&&p.i<=6)?1.15:1;
const a3On=k=>typeof feat=='function'&&feat(k)&&G&&!G.drill;
const a3V=p=>p&&p._mv&&p._mvP===P?p._mv:[p.vx||0,p.vy||0];       // how fast a player really moved last frame
function a3Unit(x,y,fx,fy){const m=Math.hypot(x,y);return m>.01?[x/m,y/m]:[fx,fy]}

// ---------------------------------------------------------------- tackles
// Pick a tackle and work out where the ball carrier ends up (dx, dy in yards from where he was hit).
function tkPick(p,h){const qb=P&&h===P.off[0]&&P.b.st=='qb',HV=a3V(h),PV=a3V(p),hv=Math.hypot(HV[0],HV[1]),pv=Math.hypot(PV[0],PV[1]);
 const hu=a3Unit(HV[0],HV[1],Math.cos(h.fa||0),Math.sin(h.fa||0)),a=a3Unit(h.x-p.x,h.y-p.y,-hu[0],-hu[1]);
 const rel=-(hu[0]*a[0]+hu[1]*a[1]);                 // 1 = hit head-on, -1 = hit from behind, 0 = from the side
 const hit=a3Mass(p)*(pv+2)*(1+(a3Str(p)-60)/120)+(p.hs>0?6:0),drv=a3Mass(h)*(hv+1)*(1+(a3Str(h)-60)/120)+(h.trk>0?5:0),r=hit/Math.max(.5,drv);
 const j=.85+rnd()*.3;let ty,dx=0,dy=0,T,lag=0,spin=0;
 if(qb){if(rel<-.3&&!(p.hs>0)){ty='blind';const k=(.4+rnd()*.4);dx=hu[0]*k;dy=hu[1]*k;T=.3;spin=1}
  else if(p.hs>0||r>1.3){ty='drive';const k=Math.min(1.8,.7+(r-1.3)*.6+(p.hs>0?.5:0))*j;dx=a[0]*k;dy=a[1]*k;T=.4;lag=.16}
  else{ty='wrap';const k=(.2+rnd()*.3);dx=a[0]*k;dy=a[1]*k;T=.3}}
 else if(rel<-.35){if(p.an&&p.an.k=='dive'||p.dv||rnd()<.45){ty='trip';const k=Math.min(3,1+hv*.18)*j;dx=hu[0]*k;dy=hu[1]*k;T=.38;lag=.1}
  else{ty='drag';const k=Math.min(1.8,.5+hv*.11)*j;dx=hu[0]*k;dy=hu[1]*k;T=.42;lag=.18}}
 else if(rel<.45){ty='side';const k=(.6+hit/(hit+drv)*1.6+(p.hs>0?.6:0))*j,f=Math.min(1.2,hv*.08);dx=a[0]*k+hu[0]*f;dy=a[1]*k+hu[1]*f;T=.32;spin=p.hs>0||hv>6?1:0}
 else if(r>1.35){ty='drive';const k=Math.min(p.hs>0?2.5:2.2,.6+(r-1.35)*1.2+(p.hs>0?.5:0))*j;dx=a[0]*k;dy=a[1]*k;T=.42;lag=.18}
 else if(r<.75){ty='fall';const k=Math.min(2.5,.8+(.75-r)*2.5)*j;dx=hu[0]*k;dy=hu[1]*k;T=.36;lag=.06}
 else{ty='form';const k=(.75-r)*.8+(rnd()-.5)*.3;dx=hu[0]*k;dy=hu[1]*k;T=.3}
 // returns: never pushed back toward your own goal by the animation (forward progress)
 if(P.kr){const along=dx*hu[0]+dy*hu[1];if(along<0){dx-=along*hu[0];dy-=along*hu[1]}}
 return{ty,dx,dy,T,lag,spin,a,hu}}
{const _rt=ragTackle;ragTackle=function(p,h){const hm=h&&h.fall&&h.fall.a3;
 if(hm&&P&&P.over){if(p.fall)return;const ex=hm.x0+hm.dx,ey=hm.y0+hm.dy,a=a3Unit(ex-p.x,ey-p.y,hm.dvx,hm.dvy);   // a second defender piles on
  p.fall={t:0,lag:.1,dur:.3,vx:a[0]*3,vy:a[1]*3,a3:{x0:p.x,y0:p.y,dx:ex-a[0]*.7-p.x,dy:ey-a[1]*.7-p.y,T:hm.T,dvx:a[0],dvy:a[1]}};FALLS.push(p);return}
 if(!a3On('tkanim')||!P||P.over){_rt(p,h);return}
 const x0=h.x,y0=h.y,k=tkPick(p,h);_rt(p,h);if(!h.fall||!p.fall)return;
 let ex=clamp(x0+k.dx,.5,119.5),ey=clamp(y0+k.dy,.4,52.6);const back=k.ty=='drive'||k.ty=='side'||k.ty=='wrap',dv=back?k.a:a3Unit(k.dx,k.dy,k.hu[0],k.hu[1]);
 h.fall.lag=k.lag;h.fall.dur=Math.max(.16,k.T-k.lag);h.fall.vx=dv[0]*3;h.fall.vy=dv[1]*3;
 h.fall.a3={x0,y0,dx:ex-x0,dy:ey-y0,T:k.T,dvx:dv[0],dvy:dv[1],spin:k.spin,fa0:h.fa};
 const tx=ex-k.a[0]*.6,ty=ey-k.a[1]*.6;p.fall.wrap=null;p.fall.lag=Math.min(.12,k.lag+.04);p.fall.dur=Math.max(.18,k.T-.02);p.fall.vx=dv[0]*3;p.fall.vy=dv[1]*3;
 p.fall.a3={x0:p.x,y0:p.y,dx:tx-p.x,dy:ty-p.y,T:k.T*1.05,dvx:dv[0],dvy:dv[1]};
 if(P.gang&&P.gang.fall){P.gang.fall.vx=dv[0]*2;P.gang.fall.vy=dv[1]*2}
 P.xtra=0;P.tkType=null;P.tk3={ty:k.ty,x:ex,y:ey,x0,y0,t:P.t,h,p};A3.tk++}}
{const _ps=postStep;postStep=function(dt){_ps(dt);if(!P)return;
 P.off.concat(P.def).forEach(p=>{const f=p.fall,m=f&&f.a3;if(!m)return;const e=a3E(f.t/m.T);p.x=clamp(m.x0+m.dx*e,.5,119.5);p.y=clamp(m.y0+m.dy*e,.4,52.6);f.vx=m.dvx*3;f.vy=m.dvy*3;
  if(m.spin&&m.fa0!=null)p.fa=m.fa0+Math.PI*e})}}
const TKTXT={drive:'driven back',fall:'falls forward',side:'knocked sideways',trip:'tripped up at the ankles',drag:'dragged down from behind',blind:'blindsided',form:'wrapped up',wrap:'wrapped up'};
{const _ep=endPlay;endPlay=function(k,x){const t3=P&&!P.over&&P.tk3&&P.tk3.t===P.t&&(k=='tackle'||k=='sack')&&a3On('tkanim')?P.tk3:null;if(P)P.tk3=null;
 if(!t3)return _ep(k,x);
 const d=G.dir,gl=d>0?110:10,own=d>0?10:110,x0=t3.x0;let nx=t3.x;
 if(!P.kr&&(x0-own)*d>0&&(nx-own)*d<=0)nx=own+d*.3;      // the animation alone never causes a safety
 if(!P.oob&&(t3.y<.8||t3.y>52.2)&&k=='tackle'){P.oob=1}
 let kk=k;if(k=='tackle'&&!P.kr&&(nx-gl)*d>=0&&(x0-gl)*d<0)kk='td';
 _ep(kk,nx);
 try{const ch=Math.round((nx-x0)*d);if(P.over&&!P.kr&&!/^FLAG/.test(G.msg||'')){
  if(kk=='td')G.msg='Fell forward over the goal line! '+G.msg;
  else if(P.oob&&t3.ty=='side')G.msg+=' (knocked out of bounds)';
  else if(t3.ty=='drive'&&ch<=-1)G.msg+=` (driven back ${-ch})`;
  else if((t3.ty=='fall'||t3.ty=='trip'||t3.ty=='drag')&&ch>=1)G.msg+=` (fell forward ${ch})`}
  if(typeof feat=='function'&&feat('pbp')&&typeof xLog=='function'&&TKTXT[t3.ty])xLog(`${xNm(t3.h)} ${TKTXT[t3.ty]}${t3.p?' by '+xNm(t3.p):''}.`)}catch(e){}}}

// ---------------------------------------------------------------- throws
const THTY={flick:{T:.9,err:0,d:.22,step:.2},set:{T:.97,err:-.12,d:.3,step:.5},deep:{T:.95,err:-.1,d:.36,step:.7},
 side:{T:.92,err:.18,d:.24,step:.4},fade:{T:1.08,err:.1,d:.32,step:.8},run:{T:1,err:0,d:.3,step:1},jump:{T:1,err:.06,d:.4,step:0}};
function thPick(q,tx,ty){const dd=Math.hypot(tx-q.x,ty-q.y),tu=a3Unit(tx-q.x,ty-q.y,G.dir,0),QV=a3V(q),qs=Math.hypot(QV[0],QV[1]);
 let near=null,nd=99;P.def.forEach(p=>{if(p.fall||p.gone)return;const e=dist(p,q);if(e<nd){nd=e;near=p}});
 const inFront=near?((near.x-q.x)*tu[0]+(near.y-q.y)*tu[1])/Math.max(.1,nd):0,mv=qs>.5?(QV[0]*tu[0]+QV[1]*tu[1])/qs:0;
 if(nd<1.8&&inFront>.5&&dd<18)return{ty:'jump',near};
 if(nd<2.4)return{ty:'side',near};
 if(qs>3.5)return{ty:'run'};
 if((qs>1.5&&mv<-.3)||(nd<3.2&&inFront>.3))return{ty:'fade',near};
 if(dd<9)return{ty:'flick'};
 if(dd>=30&&nd>3.5)return{ty:'deep'};
 return{ty:'set'}}
function thTarget(b){const T=b.T;let tg=null,m=99;P.off.forEach((r,i)=>{if(i==0||(i>5&&!(r.route&&r.route.length)))return;const e=Math.hypot(r.x+(r.vx||0)*T*.5-b.tx,r.y+(r.vy||0)*T*.5-b.ty)/(r.spd||6);if(e<T+.9&&e<m){m=e;tg=r}});return tg}
{const _ta=throwAt;throwAt=function(tx,ty){const on=typeof feat=='function'&&feat('thanim')&&P&&P.b&&P.b.st=='qb'&&!P.scr&&!P.run,q=P&&P.off[0];
 const pk=on?thPick(q,tx,ty):null,QV=q?a3V(q):[0,0];_ta(tx,ty);if(!pk||P.b.st!='air')return;const b=P.b,c=THTY[pk.ty];
 try{const dd=Math.hypot(tx-q.x,ty-q.y);b.T=Math.max(.25,b.T*c.T);
  let nx=tx+(b.tx-tx)*(1+c.err),ny=ty+(b.ty-ty)*(1+c.err);if(c.err>0){const e=c.err*(.5+dd*.06),an=rnd()*Math.PI*2;nx+=Math.cos(an)*e*rnd();ny+=Math.sin(an)*e*rnd()}
  b.tx=clamp(nx,1,119);b.ty=clamp(ny,1,52);if(!b.tgt||c.err!=0)b.tgt=thTarget(b)||b.tgt;
  const tu=a3Unit(tx-q.x,ty-q.y,G.dir,0);let sx=0,sy=0;
  if(pk.ty=='set'||pk.ty=='deep'||pk.ty=='flick'){sx=tu[0]*c.step;sy=tu[1]*c.step}
  else if(pk.ty=='fade'){sx=-tu[0]*c.step;sy=-tu[1]*c.step}
  else if(pk.ty=='side'&&pk.near){const a=a3Unit(q.x-pk.near.x,q.y-pk.near.y,-tu[0],-tu[1]);sx=a[0]*c.step;sy=a[1]*c.step}
  else if(pk.ty=='run'){const v=a3Unit(QV[0],QV[1],tu[0],tu[1]);sx=v[0]*c.step;sy=v[1]*c.step}
  q.tw3={t:0,T:c.d,dx:sx,dy:sy,P};q.an={k:'th3',ty:pk.ty,t:0,d:c.d};P.th3=pk.ty;A3.th++}catch(e){console.error(e)}}}

// ---------------------------------------------------------------- catches
const CTTY={stride:{T:.15,keep:1,stop:0},shoulder:{T:.16,keep:.9,stop:0},turn:{T:.2,keep:0,stop:.15},high:{T:.32,keep:0,stop:.05},lunge:{T:.22,keep:.35,stop:.25},body:{T:.18,keep:.3,stop:.1}};
const CTTXT={high:'high-pointed it!',lunge:'great reach!',turn:'back shoulder!',shoulder:'over the shoulder!'};
function ctPick(r,l,b){const RV=a3V(r),rv=Math.hypot(RV[0],RV[1]),ru=a3Unit(RV[0],RV[1],Math.cos(r.fa||0),Math.sin(r.fa||0)),rd=dist(r,l);
 const off=a3Unit(l.x-r.x,l.y-r.y,ru[0],ru[1]),ahead=rd<.3?1:off[0]*ru[0]+off[1]*ru[1],fl=a3Unit(b.tx-b.sx,b.ty-b.sy,ru[0],ru[1]),fdot=fl[0]*ru[0]+fl[1]*ru[1];
 let m=99;P.def.forEach(p=>{if(p.fall||p.gone)return;const e=dist(p,l);if(e<m)m=e});const thrown=Math.hypot(b.tx-b.sx,b.ty-b.sy);
 if(m<1.1||(m<1.5&&thrown>18&&rd<1))return'high';
 if(rd>1.3)return'lunge';
 if(rv>2&&ahead<-.4)return'turn';
 if(thrown>22&&fdot>.6&&rv>3)return'shoulder';
 if(rv>3&&ahead>-.2)return'stride';
 return'body'}
{const _rs=resolve;resolve=function(){const b=P.b,r=b.tgt,l={x:b.tx,y:b.ty},on=typeof feat=='function'&&feat('ctanim');
 const ty=on&&r&&!r.fall?ctPick(r,l,b):null;_rs();
 if(!ty||P.over||P.b.st!='carry'||P.b.c!==r||r.fall||(r.an&&(r.an.k=='dive'||r.an.k=='toetap')))return;
 try{const c=CTTY[ty],RV=a3V(r);
  r.c3={t:0,T:c.T,x0:r.x,y0:r.y,x1:clamp(l.x,.6,119.4),y1:clamp(l.y,.5,52.5),keep:c.keep,stop:c.stop,vx:RV[0],vy:RV[1],ty,P};
  r.an={k:'c3',ty,t:0,d:c.T+.12};if(ty=='turn')r.fa=Math.atan2(b.sy-r.y,b.sx-r.x);
  if(CTTXT[ty]){r.ml=.8;r.mv=CTTXT[ty]}P.ct3=ty;A3.ct++}catch(e){console.error(e)}}}

// ---------------------------------------------------------------- per-frame: QB follow-through, receiver catch moves
{const _st=step;step=function(dt){const pl=P?P.off.concat(P.def):[],ox=pl.map(p=>p.x),oy=pl.map(p=>p.y);_st(dt);if(!P||G.phase!='play')return;try{
 pl.forEach((p,i)=>{if(dt>0){const k=p._mv&&p._mvP===P?.5:1,vx=(p.x-ox[i])/dt,vy=(p.y-oy[i])/dt;p._mv=k<1?[p._mv[0]*(1-k)+vx*k,p._mv[1]*(1-k)+vy*k]:[vx,vy];p._mvP=P}});
 const q=P.off[0],w=q&&q.tw3;if(w){if(w.P!==P||P.over)q.tw3=null;else{const e0=a3E(w.t/w.T);w.t+=dt;const e1=a3E(w.t/w.T);q.x=clamp(q.x+w.dx*(e1-e0),.5,119.5);q.y=clamp(q.y+w.dy*(e1-e0),.4,52.6);
  if(q.an&&q.an.k=='th3'&&q.an.ty=='jump'){q.jzA=1;q.jz=Math.sin(Math.PI*clamp(w.t/w.T,0,1))*.55}if(w.t>=w.T)q.tw3=null}}
 P.off.concat(P.def).forEach(r=>{const c=r.c3;if(!c)return;if(c.P!==P||P.over||r.fall){r.c3=null;return}c.t+=dt;const e=a3E(c.t/c.T);
  r.x=c.x0+(c.x1-c.x0)*e;r.y=c.y0+(c.y1-c.y0)*e;if(c.ty=='high'){r.jzA=1;r.jz=Math.sin(Math.PI*clamp(c.t/c.T,0,1))*.75}
  const b=P.b;if(b.c===r){b.x=r.x;b.y=r.y}
  if(c.t>=c.T){r.c3=null;r.vx=c.vx*c.keep;r.vy=c.vy*c.keep;if(c.stop>0)r.stun=Math.max(r.stun||0,c.stop);if(c.ty=='high'){r.jz=0}}
  else{r.vx=(c.x1-c.x0)/c.T;r.vy=(c.y1-c.y0)/c.T}})}catch(e){console.error(e)}}}
{const _sn=snap;snap=function(){const was=G.phase;_sn();if(was!='play'&&G.phase=='play'&&P){P.off.concat(P.def).forEach(p=>{p.c3=null;p.tw3=null})}}}

// ---------------------------------------------------------------- drawing: arm and body positions
{const _po=pose;pose=function(p,t,line){const s=_po(p,t,line),an=p.an&&p.an.t<p.an.d?p.an:null;if(!an||(an.k!='th3'&&an.k!='c3'))return s;
 const r=an.t/an.d,A=s.A;
 if(an.k=='th3'){const ty=an.ty;s.ball=-1;
  if(ty=='flick'){if(r<.25){A[1]=[[.4,8.6],[-.3,9.6]]}else{const k=(r-.25)/.75;A[1]=[[1.4,8.8],[2.8,9.4-k*1.6]];s.l=.3}A[0]=[[.6,7.2],[1,6.4]]}
  else if(ty=='set'||ty=='run'){if(r<.35){A[1]=[[-.7,9.6],[-1.8,11]];A[0]=[[1.2,8.4],[2.2,8.8]];s.l=ty=='run'?.4:-.3}else{const k=(r-.35)/.65;A[1]=[[1.4,9.6-k*1.6],[2.7,10.4-k*4]];A[0]=[[.4,7],[.6,5.8]];s.l=(ty=='run'?.6:.4)+k*.8}}
  else if(ty=='deep'){if(r<.45){A[1]=[[-1,9.8],[-2.4,11.4]];A[0]=[[1.4,8.8],[2.6,9.6]];s.l=-.8}else{const k=(r-.45)/.55;A[1]=[[1.5,9.8-k*2],[2.9,11-k*5]];A[0]=[[.4,7],[.4,5.6]];s.l=-.2+k*1.6}}
  else if(ty=='side'){if(r<.3){A[1]=[[-1,7.6],[-2.5,7.8]];s.l=-.2}else{const k=(r-.3)/.7;A[1]=[[1.2,7.8],[2.9,7.6-k*.8]];s.l=.5}A[0]=[[1,7.4],[2,7]];s.d=.6}
  else if(ty=='fade'){A[1]=r<.35?[[-.6,9.8],[-1.6,11.2]]:[[1.2,10],[2.4,11.4]];A[0]=[[-.4,8],[-1.2,7.4]];s.l=-.9}
  else if(ty=='jump'){A[1]=r<.4?[[-.4,10.4],[-1.2,11.8]]:[[1,11],[2.3,12.4]];A[0]=[[.8,9.4],[1.4,10.4]];s.F=[[.4,.8],[-.3,.6]];s.d=0}}
 else{const ty=an.ty;s.ball=1;                       // the ball is already caught: keep it in his hands
  if(ty=='stride'){A[1]=[[1.2,8],[2.6,8.4]];A[0]=[[1,7.8],[2.4,8.1]]}
  else if(ty=='shoulder'){A[1]=[[.4,10],[-.6,11.6]];A[0]=[[0,9.8],[-.9,11.2]]}
  else if(ty=='turn'){A[1]=[[1.2,8.2],[2.6,8.8]];A[0]=[[1,8],[2.4,8.4]];s.l=-.4}
  else if(ty=='high'){A[1]=[[1,10.8],[1.4,13.1]];A[0]=[[.4,10.9],[.7,13.3]];s.F=[[.5,.9],[-.4,.5]]}
  else if(ty=='lunge'){A[1]=[[1.6,7],[3.4,6.6]];A[0]=[[1.4,6.8],[3.2,6.3]];s.l=1.6;s.F=[[1.6,0],[-1.6,0]]}
  else{A[1]=[[.9,6.8],[.4,7.6]];A[0]=[[.7,6.6],[.3,7.3]];s.d=.4}
  if(r>.6&&ty!='lunge'){A[1]=[[-.1,6.5],[.9,7]];s.ball=1}}
 return s}}
