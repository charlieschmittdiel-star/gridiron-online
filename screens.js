'use strict';
// Gridiron Lab: screens, and blockers on edge runs (F7).
//
// SCREENS (WR Screen, RB Screen, and any play you draw with the editor's "Screen" route)
//  1) Easier to throw. Your aim snaps onto the screen man (the sling shows it), a short pull toward him throws instead of
//     pump-faking (and tapping him throws it), the ball is more accurate, and a ball that lands near him with nobody
//     on top of him is caught. He also waits at his spot instead of drifting out of bounds. The CPU quarterback throws the
//     screen as soon as the man is turned around.
//  2) Blockers block at once. Every other receiver (and the back and tight end) goes straight to a defender in the screen
//     lane at the snap; no more running a route and then sprinting downfield past everyone.
//  3) More run than pass. When you throw, the guards and center nearest the screen let their rusher go and get out in front;
//     (they let go at the throw, or about two thirds of a second in), and the second the man catches it the whole play turns into a run: everybody blocks downfield in run-blocking mode.
//     (It is still a completion for the stats.)
// EDGE RUNS (jet sweep, tosses, outside zone)
//  4) The blockers know where the play is going. At the snap and every few tenths after, each blocker is matched to the
//     defender who is the biggest danger to the runner's path (the closest blocker who can get there in time takes him),
//     so the receivers, tight end, back and the linemen on the play side go to the edge and block instead of all piling
//     onto the nearest man. The runner's path is drawn up the same way for screens, so this is shared logic.
//  5) The jet sweep man keeps his momentum: see the end of this file.
// Switches: "Better screens" (scr3) and "Edge-run blockers" (edge2). Loaded after plays4.js; wraps snap, step, aimT, pump,
// accSc, resolve, cpuQB and cpuRun, so the original code stays as it was.
{const add=[['Playbook','scr3','Better screens','Screens are easier to throw (aim snaps to the screen man, short pulls and taps throw), the other receivers block at once, and the play turns into a run when he catches it.'],
 ['Playbook','edge2','Edge-run blockers','On the jet sweep, tosses and outside zone, every blocker is sent to the defender who is the biggest danger to the runner, and the jet sweep man keeps his speed around the edge.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}

const scMe=()=>G.poss=='U'&&typeof qbIsMe=='function'&&qbIsMe()&&!(typeof autoMode=='function'&&autoMode());
const scLive=()=>!!(P&&P.scx&&G.phase=='play'&&!P.over&&!P.kr);

// ---------- which plays are screens, which are edge runs ----------
// a screen: the play's name says so, or a receiver has the editor's "Screen" route (2 back, 4 over). The screen men are the
// eligible receivers whose route ends behind the line.
function scDetect(){
 if(!P||P.kr||G.phase!='play')return null;const pf=P.pf||{},trick=pf.pa||pf.rpo||pf.opt||pf.flea||pf.hbp||pf.rev||pf.wrp||pf.hkl;if(trick)return null;
 const O=P.off,L=P.L,d=G.dir,pl=(typeof allP=='function'&&allP()[P.name])||null;
 if(!P.run){
  const named=/screen/i.test(P.name||''),tg=[];
  O.forEach((r,i)=>{if(i<1||i>5||!r.route||!r.route.length)return;const w=r.route[r.route.length-1],e=pl&&pl.p&&pl.p[i]&&pl.p[i][2],
    ed=!!(e&&e.length==1&&Math.abs(e[0][0]+2)<.01&&Math.abs(Math.abs(e[0][1])-4)<.01);
   if((named||ed)&&(L-w[0])*d>=1.2)tg.push(r)});
  if(!tg.length)return null;
  const sp=tg.map(r=>r.route[r.route.length-1]),y=sp.reduce((a,w)=>a+w[1],0)/sp.length,out=y<26.5?-1:1;
  return{kind:'screen',tg,out,t0:P.t,thrown:0,rel:0,crew:[],tt:null,asg:0}}
 // an edge run: the jet sweep (the motion man), or a back who lines up well off center (toss, outside zone)
 const h=O[P.ho||5];if(!h||h===O[0])return null;
 if(P.jet&&P.jet.j)return{kind:'edge',side:P.jet.dir,jet:1,asg:0};
 const off=h.sy-26.5;if(Math.abs(off)>=4.4)return{kind:'edge',side:off<0?-1:1,jet:0,asg:0};
 return null}

// ---------- the runner's path, and which defenders threaten it ----------
// points the runner will pass through, each with the time he gets there (seconds from now)
function scPath(S){
 const d=G.dir,L=P.L,O=P.off,b=P.b,pts=[];
 if(S.kind=='screen'){
  const T=S.tg[0],sp=(T&&T.spd||7)*.92,A=S.thrown&&b.st=='carry'?b.c:T,t0=S.thrown?(b.st=='carry'?0:Math.max(0,(b.T||.4)-(b.t||0))):Math.max(.35,.7-(P.t-S.t0));
  const ax=A.x,ay=A.y,ey=clamp(ay+S.out*2.5,2,51);
  pts.push([ax,ay,t0]);[3,6,10,14,18].forEach(k=>{const x=ax+d*k,y=clamp(ay+S.out*(1+k*.15),2,51);pts.push([x,y,t0+Math.hypot(x-ax,y-ay)/sp])});
  return pts}
 const c=b.st=='carry'?b.c:(S.jet?P.jet.j:O[P.ho||5]),sp=(c.spd||7)*.95,side=S.side,ey=clamp(26.5+side*19,5,48),t0=b.st=='carry'?0:(S.jet?.2:Math.max(.1,.5-P.t));
 const ax=c.x,ay=c.y;pts.push([ax,ay,t0]);
 for(const f of[.33,.66,1]){const x=ax+(L+d*1.5-ax)*f,y=ay+(ey-ay)*f;pts.push([x,y,t0+Math.hypot(x-ax,y-ay)/sp])}
 let px=L+d*1.5,py=ey,tt=pts[pts.length-1][2];
 for(const k of[3,6,10,14]){const x=L+d*(1.5+k),y=clamp(ey+side*k*.1,2,51);tt+=Math.hypot(x-px,y-py)/sp;px=x;py=y;pts.push([x,y,tt])}
 return pts}
// how many seconds the defender has to spare getting to the path (small = dangerous)
function scMargin(p,pts){let m=9;const sp=Math.max(3,(p.spd||6)*.92);for(const q of pts){const e=Math.hypot(p.x-q[0],p.y-q[1])/sp-q[2];if(e<m)m=e}return m}

// ---------- matching blockers to defenders ----------
// Threats first (smallest margin): each takes the free blocker who gets there soonest. A blocker already locked up stays on his man.
function scAssign(S,crew){
 const D=P.def,pts=scPath(S),used=new Set(),own=new Map();
 // a blitz: the back (and the tight end against a big blitz) stay home to pick up the extra rushers until the ball is thrown
 if(S.kind=='screen'&&!S.thrown){const n=D.filter(p=>p.rush).length;crew=crew.filter(o=>!((o.i==5&&n>=5)||(o.i==4&&n>=6)))}
 crew.forEach(o=>{if(o.eng&&o.eng.eng===o){used.add(o);used.add(o.eng)}});
 // edge runs: the men on the line of scrimmage are always somebody's job (the runner is right behind them), whatever the path says
 const dlf=p=>S.kind=='edge'&&(p.x-P.L)*G.dir<3.5;
 const thr=D.filter(p=>!p.fall&&!p.gone&&!used.has(p)&&!p.eng).map(p=>({p,m:dlf(p)?Math.min(scMargin(p,pts),-1)-(p.i<4?40:20):scMargin(p,pts)})).filter(a=>a.m<1.25).sort((a,b)=>a.m-b.m);   // (the line first, so the linebackers don't pull the guards off the men in front of them)
 const free=crew.filter(o=>!used.has(o)&&!o.fall&&!o.gone);
 thr.forEach(({p,m})=>{let bo=null,bc=1e9;
  free.forEach(o=>{if(own.has(o))return;const ol=o.i>=6,wr=o.i>=1&&o.i<=3,dl=p.i<4,ta=Math.max(0,dist(o,p)-1.3)/(o.spd*.95);
   // linemen block the men near them; receivers and backs take the ones out in space; nobody takes a man he can't reach in time
   let c=ta+(ol&&dist(o,p)>7?2.2:0)+(ol&&dl&&S.kind=='screen'&&S.thrown&&o.sbRel?1.4:0)+(wr&&dl?3:0)+(o.i==5&&dl?1.2:0)+(ta>Math.max(m,S.kind=='edge'&&(p.x-P.L)*G.dir<3.5?9:m)+1.8?4:0);
   if(o.sbt===p)c-=.6;if(c<bc){bc=c;bo=o}});
  if(bo&&bc<7){own.set(bo,p)}});
 // sticky: a blocker keeps his man unless someone better came along
 own.forEach((p,o)=>{o.sbt=p;o.tg=p;o.blk=D.indexOf(p)});
 free.forEach(o=>{if(!own.has(o)){o.sbt=null;if(o.i<4){o.lead=null}}});
 S.pts=pts;S.asg=P.t}

// Defenders are poor at shedding a block (the engine uses their pass-rush rating), which is fine for linemen but makes a
// receiver's block last for ages. Corners, linebackers and safeties blocked by a receiver, tight end or back get a shed bonus.
let SCR_SHED=14,SCR_CREWN=2,SCR_HOLD=[1.8,3.6],SCR_REL=.45;   // shed bonus, how many linemen get out on a screen, how long a downfield block lasts (s), when they release if you haven't thrown yet (s)
{const _rr=RR;RR=function(t){const v=_rr(t);try{const o=t&&t.eng;if(SCR_SHED&&o&&o.i>=1&&o.i<=5&&P&&P.scx&&t.i>=4)return v+SCR_SHED}catch(e){}return v}}
// ---------- the move-and-block for receivers the engine doesn't treat as blockers (the three wideouts) ----------
function scDrive(o,t,dt,hole){
 const d=G.dir,oo=BR(o)-bPen(o);t.mt-=dt;let hit=0;
 if(t.mt<=0){t.mt=1.1+rnd()*.6;t.mv=['bull','swim','rip','spin'][rnd()*4|0];o.mv=['anchor','punch','slide'][rnd()*3|0];t.ml=o.ml=.7;
  hit=rnd()<clamp(.14+(RR(t)-oo)/100-(t.mv=='bull'&&o.mv=='anchor'?.15:0)-(t.mv=='swim'&&o.mv=='punch'?.12:0)-(t.mv=='rip'&&o.mv=='slide'?.12:0)-(t.mv=='spin'?.06:0),.05,.7)}
 if(hit){o.eng=t.eng=null;t.cool=.8;o.cool=.5;o.rt=0;t.boost=.4;if(t.mv!='bull'){o.fa+=Math.PI*.8;o.stun=.3}return}
 const adv=clamp(NF(.55,.68)+(oo-RS(t))/60+(P.t<.7?.35:0),-.25,1.2),lat=Math.sign(t.y-hole)||0;
 t.x=clamp(t.x+d*adv*3.2*dt,.5,119.5);t.y=clamp(t.y+lat*Math.abs(adv)*1.6*dt,.4,52.6);o.x=t.x-d*1.1;o.y=t.y-lat*.4}
function scMini(o,dt,S){
 const d=G.dir,b=P.b,c=b.st=='carry'?b.c:(S.kind=='screen'?S.tg[0]:(S.jet?P.jet.j:P.off[P.ho||5]));
 if(o.eng){if(o.eng.eng!==o){o.eng=null}else{scDrive(o,o.eng,dt,c.y);return}}
 const t=o.sbt;
 if(t&&!t.fall&&!t.gone&&!(t.eng&&t.eng!==o)){const k=Math.hypot(c.x-t.x,c.y-t.y)||1;
  mv(o,t.x+(c.x-t.x)/k*1.3,t.y+(c.y-t.y)/k*1.3,o.spd*(P.t<1?1.35:1.1),dt);
  if(dist(o,t)<1.6&&!t.eng&&o.cool<=0&&t.cool<=0){o.eng=t;t.eng=o;t.mt=.8}}
 else{ // nobody to take: get out in front of the runner
  const ly=clamp(c.y+(o.y<c.y?-1:1)*4,2,51),lx=c.x+d*5;mv(o,lx,ly,o.spd,dt)}}

// ---------- the play loop ----------
{const _sn=snap;snap=function(...a){const was=G&&G.phase,r=_sn.apply(this,a);
  try{if(was=='pre'&&G.phase=='play'&&P&&!P.kr){
   const on=feat('scr3')||feat('edge2'),S=on?scDetect():null;
   if(S&&((S.kind=='screen'&&feat('scr3'))||(S.kind=='edge'&&feat('edge2')))){P.scx=S;const O=P.off;
    if(S.kind=='screen'){
     // everybody who isn't the screen man blocks: no routes, no decoys
     S.bl=O.slice(1,6).filter(o=>!S.tg.includes(o));S.bl.forEach(o=>{o.route=[];o.ri=0});
     S.spot=S.tg[0].route[S.tg[0].route.length-1];
     if(scMe())G.msg=`Screen! Throw to #${O.indexOf(S.tg[0])} (pull toward him, tap him or press ${O.indexOf(S.tg[0])}). Blockers are going to the lane.`;
     scAssign(S,S.bl)}
    else{
     // edge run: the receivers don't run routes, they block; the whole offense is matched to the defense
     const c=S.jet?P.jet.j:O[P.ho||5];S.bl=O.filter((o,i)=>i>0&&o!==c);S.bl.forEach(o=>{if(o.i>=1&&o.i<=5&&o!==c){o.route=[];o.ri=0}});
     scAssign(S,S.bl)}}}}catch(e){console.error(e)}return r}}

{const _st=step;step=function(dt,...a){
  const S=P&&P.scx,on=S&&G.phase=='play'&&!P.over&&!P.kr;let sv=null;
  try{if(on){const b=P.b,O=P.off;
   if(S.kind=='screen'){
    // the ball went up: the screen-side linemen let their man go and get out in front
    if(b.st=='air'&&!S.thrown){S.thrown=1;S.tt=P.t}
    // (against a blitz they wait for the throw: nobody leaves the quarterback with extra rushers coming)
    if(!S.rel&&(S.thrown||(P.t>=SCR_REL&&P.def.filter(p=>p.rush).length<=4))){S.rel=1;const sy=S.spot?S.spot[1]:26.5,ol=O.slice(7,10).sort((p,q)=>Math.abs(p.y-sy)-Math.abs(q.y-sy)).slice(0,(P.L-S.spot[0])*G.dir>=4.5?SCR_CREWN:Math.min(1,SCR_CREWN));   // a deep catch (the back) needs both; a quick one at the line only one
     ol.forEach(o=>{o.sbRel=1;if(o.eng){const t=o.eng;o.eng=null;if(t.eng===o)t.eng=null;t.cool=.5;o.cool=.25}});S.crew=ol;S.asg=-9}
    if(b.st=='carry'&&!P.scr){P.scr=1;S.run=1;b.c.fa=G.dir>0?0:Math.PI;   // he catches it and turns up the field in one motion
     if(scMe()&&G.msg&&/^Screen/.test(G.msg))G.msg='Caught it! Follow your blockers.'}}
   else if(b.st=='carry'&&!P.scr)P.scr=1;   // an edge run is a "run with blockers out front" the moment the runner has the ball
   // match the blockers again every few tenths
   if(S.kind=='edge'&&b.st=='carry'&&!S.hc){S.hc=1;S.asg=-9}   // the handoff happened: match up again with everybody where they really are
   if(P.t-S.asg>(S.kind=='edge'&&P.t<1.2?.1:.28)||S.asg<0){const crew=S.kind=='screen'?S.bl.concat(S.crew||[]):S.bl;scAssign(S,crew.filter(o=>o!==(b.st=='carry'?b.c:null)))}
   // hold the assigned target against the engine's own re-targeting
   (S.kind=='screen'?S.bl.concat(S.crew||[]):S.bl).forEach(o=>{if(o.sbt)o.rt=Math.max(o.rt||0,.3)});
   // a downfield block doesn't last forever: after a couple of seconds the defender works free (and the blocker goes for the next man)
   (S.kind=='screen'?S.bl.concat(S.crew||[]):S.bl).forEach(o=>{const t=o.eng;
    if(!t||t.eng!==o||o.i<1||t.i<4&&o.i>5){o.hk=0;return}
    o.hk=(o.hk||0)+dt;if(o.hk>(o.hmax||(o.hmax=SCR_HOLD[0]+rnd()*(SCR_HOLD[1]-SCR_HOLD[0])))){o.hk=0;o.hmax=0;o.eng=null;t.eng=null;t.cool=.8;o.cool=.6;t.boost=.4;o.rt=0;o.sbt=null}});
   sv=[];
   // the three wideouts aren't blockers to the engine (until the run starts): save where they are so it can't run them away
   if(!P.scr){S.bl.forEach(o=>{if(o.i>=1&&o.i<=3)sv.push([o,o.x,o.y,o.vx,o.vy,o.fa])})}
   if(S.kind=='screen'){const T=S.tg;T.forEach(r=>{if(b.st=='qb'||(b.st=='air'&&b.tgt!==r))sv.push([r,r.x,r.y,0,0,null,1])})}}}catch(e){console.error(e)}
  const r=_st.call(this,dt,...a);
  try{if(on&&G.phase=='play'&&!P.over&&sv){
   sv.forEach(([o,x,y,vx,vy,fa,hold])=>{
    if(hold){ // the screen man finishes his route and then waits for the ball, facing the quarterback
     if(o.ri>=o.route.length&&!(P.b.st=='air'&&P.b.tgt===o)&&P.b.st!='carry'){o.x=x;o.y=y;o.vx=o.vy=0;const q=P.off[0];if(q)face(o,Math.atan2(q.y-o.y,q.x-o.x),6,dt)}
     return}
    if(P.scr)return;o.x=x;o.y=y;o.vx=vx;o.vy=vy;scMini(o,dt,S)})}}catch(e){console.error(e)}
  return r}}

// ---------- 1) throwing screens ----------
// the aim: near the screen man (or pointed at him), it snaps right onto where he'll be
{const _at=aimT;aimT=function(){const t=_at();try{const S=P&&P.scx;S&&(S.snap=null);
  if(!S||S.kind!='screen'||!feat('scr3')||!P.aim||!scMe()||P.b.st!='qb')return t;
  const q=P.off[0],ux=t[0]-q.x,uy=t[1]-q.y;let best=null,bd=1e9;
  S.tg.forEach(r=>{const dd=dist(q,r),T=Math.max(.3,dd/thr(q,dd)),lx=r.x+(r.vx||0)*T,ly=r.y+(r.vy||0)*T,e=Math.hypot(lx-t[0],ly-t[1]),
   cs=((lx-q.x)*ux+(ly-q.y)*uy)/((Math.hypot(lx-q.x,ly-q.y)||1)*(Math.hypot(ux,uy)||1));
   if((e<10||(cs>.8&&Math.hypot(ux,uy)>.8))&&e<bd){bd=e;best=[lx,ly,r]}});
  if(!best)return t;S.snap=best[2];return[clamp(best[0],1,119),clamp(best[1],1,52)]}catch(e){return t}}}
// a short pull toward him, or a tap on him, throws it (it used to be a pump fake)
addEventListener('pointerup',()=>{try{const S=P&&P.scx,a=P&&P.aim;if(S)S.up=null;
  if(!S||S.kind!='screen'||!feat('scr3')||!a||!scMe()||G.phase!='play'||P.b.st!='qb')return;
  const m=Math.hypot(a.a[0]-a.c[0],a.a[1]-a.c[1])/S_PX;if(m>=2)return;
  const q=P.off[0];let pick=null;
  if(m>=.7){const t=aimT();if(S.snap)pick=S.snap;else{const ux=t[0]-q.x,uy=t[1]-q.y;S.tg.forEach(r=>{const vx=r.x-q.x,vy=r.y-q.y,cs=(vx*ux+vy*uy)/((Math.hypot(vx,vy)||1)*(Math.hypot(ux,uy)||1));if(cs>.7)pick=r})}}
  else{const f=typeof unproj=='function'?unproj(a.a[0],a.a[1]):null;if(f)S.tg.forEach(r=>{if(Math.hypot(r.x-f[0],r.y-f[1])<3.5)pick=r})}
  if(pick)S.up=pick}catch(e){}},true);
const S_PX=10;   // game.js's S: pixels per yard
{const _pu=pump;pump=function(...a){try{const S=P&&P.scx;if(S&&S.up&&P.b.st=='qb'&&!P.scr&&!P.run){const r=S.up;S.up=null;return throwTo(r)}}catch(e){}return _pu.apply(this,a)}}
// the pass itself: much tighter, because it's a flip to a man standing still
{const _ac=accSc;accSc=function(q,dd,tx,ty,pr){const sc=_ac(q,dd,tx,ty,pr);try{const S=P&&P.scx;if(S&&S.kind=='screen'&&feat('scr3')&&P.b.st=='qb'&&S.tg.some(r=>Math.hypot(r.x-tx,r.y-ty)<4.5))return sc*.35}catch(e){}return sc}}
// a ball that lands near him with no defender on top of him is hauled in (the old chance of a tip or a drop was too harsh for a flip)
{const _rs=resolve;resolve=function(...a){try{const S=P&&P.scx,b=P.b,r=b.tgt;
   if(S&&S.kind=='screen'&&feat('scr3')&&b.st=='air'&&r&&S.tg.includes(r)&&!r.fall){const l={x:b.tx,y:b.ty},m=Math.min(99,...P.def.filter(p=>!p.fall&&!p.gone).map(p=>dist(p,r)));
    if(dist(r,l)<2.6&&m>=1.5){b.tx=r.x;b.ty=r.y}}}catch(e){}return _rs.apply(this,a)}}
// the CPU quarterback throws the screen as soon as the man has turned around (a little later on lower difficulties)
{const _cq=cpuQB;cpuQB=function(dt,...a){try{const S=P&&P.scx;if(S&&S.kind=='screen'&&feat('scr3')&&P.b.st=='qb'&&!P.scr&&!(G.poss=='U'&&scMe())){
   const T=S.tg.map(r=>({r,s:Math.min(99,...P.def.filter(p=>!p.fall&&!p.gone&&!(p.rush&&!p.eng&&dist(p,P.off[0])<9)).map(p=>dist(p,r)))})).sort((x,y)=>y.s-x.s)[0],iq=cpuT(P.off[0].t)?IQ():.8;
   if(T)P.look=T.r;   // his eyes go straight to the screen man (the "look before you throw" rule needs that)
   const ready=T&&T.r.ri>=T.r.route.length&&P.t>=.95+(1-iq)*.2;
   const rush=P.def.some(p=>p.rush&&!p.eng&&dist(p,P.off[0])<4.5);
   if(T&&(ready||(rush&&P.t>.8&&dist(P.off[0],T.r)<14)))return throwTo(T.r)}}catch(e){console.error(e)}return _cq.call(this,dt,...a)}}

// ---------- 5) the jet sweep man keeps his momentum and goes around the defense ----------
// He used to stop dead the moment he had the ball if you weren't pressing a direction, and the CPU back ran a flat line
// and then turned. Now, from the handoff until he is clear of the line (or about two seconds), he steers himself around the
// edge: out to the sideline until he is outside the defender who is contain, then up the field, away from anybody close.
// Press a direction and you steer, but for the first moments your stick is blended with the sweep so he can't turn on a dime.
const scJetWin=c=>{const J=P&&P.jet;return !!(J&&J.j===c&&J.ht!=null&&G.phase=='play'&&!P.over&&P.b.st=='carry'&&P.b.c===c&&feat('edge2')&&P.t-J.ht<2.8&&(c.x-P.L)*G.dir<7)};
function scJetSteer(c){
 const d=G.dir,L=P.L,side=P.jet.dir,D=P.def,ey=clamp(26.5+side*19,5,48);let around=true;
 D.forEach(p=>{if(p.fall||p.gone||p.eng)return;if((p.x-c.x)*d>-1&&(p.y-c.y)*side>-1.5&&dist(p,c)<9)around=false});
 const tx=around?c.x+d*10:L+d*1.5,ty=around?c.y+side*1.5:ey,ad=Math.atan2(ty-c.y,(tx-c.x)*d),sp=Math.hypot(c.vx||0,c.vy||0),ac=sp>1?Math.atan2(c.vy,c.vx*d):ad;
 let best=[d,0],bs=-1e9;
 for(let a=-1.5;a<=1.51;a+=.25){const fx=Math.cos(a)*d,fy=Math.sin(a);let clr=99;
  for(const s of[2.5,5,8]){const x=c.x+fx*s,y=c.y+fy*s;if(y<1.5||y>51.5){clr=Math.min(clr,0);continue}D.forEach(p=>{if(p.fall||p.gone)return;const e=Math.hypot(p.x-x,p.y-y)-(p.eng?-1.5:0)-s*.15;if(e<clr)clr=e})}
  const sc=Math.min(clr,7)*.55+Math.cos(a-ad)*3+Math.cos(a-ac)*1.4;if(sc>bs){bs=sc;best=[fx,fy]}}
 return best}
{const _in=inp;inp=function(...a){const r=_in.apply(this,a);
  try{const J=P&&P.jet,c=J&&J.j;if(c&&G.poss=='U'&&scJetWin(c)&&(!CAR()||(c.pid===R.me&&!(typeof autoMode=='function'&&autoMode())))&&!(typeof dforce=='function'&&dforce())){
   const v=scJetSteer(c);if(!r[2])return[v[0],v[1],1];
   const k=clamp(.3-(P.t-J.ht)*.5,0,.3),x=r[0]*(1-k)+v[0]*k,y=r[1]*(1-k)+v[1]*k,m=Math.hypot(x,y)||1;return[x/m,y/m,1]}}catch(e){}return r}}
// the CPU's (and your coach's) jet man runs the same arc
{const _cr=cpuRun;cpuRun=function(c,dt,...a){try{if(scJetWin(c)){const v=scJetSteer(c),iq=cpuT(c.t)?IQ():.75;mv(c,c.x+v[0]*6,c.y+v[1]*6,c.spd*.97,dt);
   const n=P.def.reduce((p,q)=>dist(q,c)<dist(p,c)?q:p);if(!n.eng&&dist(n,c)<2.6&&rnd()<dt*(.6+iq*1.8))aiMove(c,n,iq);return}}catch(e){console.error(e)}return _cr.call(this,c,dt,...a)}}
// he takes the handoff already facing where he is going (no speed lost turning to face it)
{const _st=step;step=function(dt,...a){const r=_st.call(this,dt,...a);try{const J=P&&P.jet;if(J&&J.j&&J.ht!=null&&!J.mom&&G.phase=='play'&&P.b.st=='carry'&&P.b.c===J.j&&feat('edge2')){J.mom=1;const c=J.j;if(Math.hypot(c.vx||0,c.vy||0)>1)c.fa=Math.atan2(c.vy,c.vx)}}catch(e){}return r}}
