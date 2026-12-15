'use strict';
// Match play fixes (Pitch Lab), Dec 9 list. Each part has its own switch.
//  - Real ball spin ("Real ball spin", Graphics & screen): every kick puts its own spin on the ball. Lofted passes and
//    crosses carry backspin and sidespin, crosses and long balls bend in the air (they still land where they were
//    aimed), driven shots get topspin, headers and deflections tumble. The ball's panels turn about the right axis,
//    so in the air it spins instead of just rotating, and on the ground it rolls.
//  - Defensive line ("Hold a defensive line", Defense & CPU): when the other team has the ball the back four hold one
//    flat line at a sensible depth (about the edge of the box when the ball is near, higher when it is further away)
//    instead of sinking onto the goal line. Midfielders who drop back step onto that line and fill the gaps, and one
//    drops in if a defender is stranded up the pitch or sent off. Nobody else sits between the line and the keeper.
//  - Sharper keepers ("Sharper keepers"): keepers react about twice as fast, dive quicker and further, shuffle across
//    quicker when the ball is near, always react to a shot on target, and save the ones they can comfortably reach.
//  - Smooth ball control ("Smooth ball control", Movement & dribbling): the ball no longer jumps to a player's feet.
//    When someone takes control, or a tackle or a keeper's catch moves it, it travels there over a split second, and
//    after a tackle or a block nobody can trap the loose ball in the same instant.
//  - Charge before the ball arrives ("Charge before the ball arrives", Shooting & passing): when a pass is coming to
//    you or you are running onto a loose ball, hold Shoot, Pass or Through ball to charge it. Let go before the ball
//    gets there for a first-time shot or pass on your first touch, or keep holding and it carries on as a normal
//    charge once you have it. R (cross) works the same way.
//  - Call for the ball ("Call for the ball", Career): Q or Tab, or the Call for ball button, asks the man on the ball
//    for it. He passes to you unless you are covered (then he waits a moment for you to get free), a clearly better
//    pass is on, or he has a good shot himself.
// Wraps passTo, shoot, ballStep, hStep, homeSpot, gkAI, gkCanReach, tackle, hKey, autoSwitch, drawBall, drawPlayer,
// drawHUD and callForBall, and replaces the ball's spin drawing (bl2Spin). Load it after sc-coach.js and labcar2.js.
{const add=[['Presentation','spin3','Real ball spin','Every kick puts spin on the ball: backspin and sidespin on lofted balls, topspin on driven shots. Crosses and long balls bend in the air but still land where they were aimed.'],
 ['FC-style play','line3','Hold a defensive line','Defenders hold one flat line at a sensible depth instead of sinking onto the goal line, and midfielders who drop back step onto it.'],
 ['FC-style play','gk3','Sharper keepers','Keepers react faster, dive quicker and further, shuffle across quicker and save what they can comfortably reach.'],
 ['Match feel','touch3','Smooth ball control','The ball travels to a player\'s feet when he takes control instead of jumping there, and nobody can trap a loose ball the instant after a tackle or block.'],
 ['FC-style play','pre3','Charge before the ball arrives','Hold Shoot or Pass while a pass is coming to you (or you run onto a loose ball). Let go early for a first-time shot or pass, or keep holding to carry on charging.'],
 ['Career','call3','Call for the ball','Q, Tab or the button asks for the ball. Teammates pass unless you are covered, a better pass is on, or they want to shoot.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{[['look','spin3'],['def','line3'],['def','gk3'],['move','touch3'],['att','pre3'],['career','call3']].forEach(([id,k])=>{const c=FCATS.find(x=>x[0]==id);if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
const P3FT=CanvasRenderingContext2D.prototype.fillText;   // draw text without the key-name swap
const p3Live=()=>!!(G&&G.phase=='live'&&!G.tut&&!G.drill&&!G.rp&&!G.viewer);

// ===================================================================== ball spin =====================================
let P3SID=0;
// w = angular velocity in pitch coordinates [x, y, up] (radians a second)
function p3Spin(b,w){b.spin={id:++P3SID,w}}
// spin for a ball that has just been struck: top > 0 is topspin (< 0 backspin), side > 0 bends it to the left of travel
function p3KickSpin(b,top,side){const sp=Math.hypot(b.vx,b.vy);if(sp<.4){p3Spin(b,[0,0,side]);return}const ux=b.vx/sp,uy=b.vy/sp;p3Spin(b,[-uy*top,ux*top,side])}
// a bend that still finishes where the ball was aimed: bulge B metres to the side q at the halfway point
function p3Curl(b,B,T,qx,qy){if(!(T>.25)||!B)return;const w0=4*B/T,a=-8*B/(T*T);b.vx+=qx*w0;b.vy+=qy*w0;b._cu={ax:qx*a,ay:qy*a,T,k:b.kind,t0:b.t||0}}
// how long a ball in the air stays up
const p3Air=b=>(b.vz+Math.sqrt(Math.max(0,b.vz*b.vz+2*9.8*Math.max(0,b.z))))/9.8;
{const _pt=passTo;passTo=function(e,r,lead,kind){const b=G&&G.b,was=b&&b.own===e;const r0=_pt(e,r,lead,kind);
  try{if(!was||!feat('spin3')||b.own||b.from!==e)return r0;const sp=Math.hypot(b.vx,b.vy),air=b.vz>0||b.z>.15;
   if(!air){p3KickSpin(b,0,(rnd()-.5)*2);b._cuReq=null;return r0}
   const cross=b.kind=='cross',skill=((cross?e.p.sk.crs:e.p.sk.lpa)||60)/100;
   // which way it bends: crosses mostly swing in toward goal, long balls either way
   const s=G.dir[e.t],gx=goalX(s),ux=b.vx/(sp||1),uy=b.vy/(sp||1),lx=-uy,ly=ux;let toward=Math.sign((gx-(b.x+b.vx))*lx+(34-(b.y+b.vy))*ly)||1;
   const sw=cross?(rnd()<.7?toward:-toward):(rnd()<.5?1:-1);
   p3KickSpin(b,-(9+rnd()*6),sw*(cross?7+skill*6:3+rnd()*3));
   b._cuReq={B:-sw*(cross?.9+skill*1.3:.4+rnd()*.7),lx,ly}}catch(err){console.error(err)}return r0}}
{const _sh=shoot;shoot=function(e,power,aimY){const b=G&&G.b;const r=_sh(e,power,aimY);try{if(feat('spin3')&&b&&b.kind=='shot'&&b.from===e&&!b.own){const p=power==null?.75:power;p3KickSpin(b,6+p*14,(rnd()-.5)*8)}}catch(err){}return r}}
// replaces the spin drawing in sc-ball2.js (the old one carried the dribble's roll into the air)
{const _bs=bl2Spin;bl2Spin=function(b){if(!feat('spin3'))return _bs(b);
  const st=b._bl||(b._bl={M:[1,0,0,0,1,0,0,0,1],x:b.x,y:b.y,z:b.z,w:[0,0,0],t:G&&G._ac||0,sid:0});if(!st.w||st.w.length<3)st.w=[0,0,0];
  const now=G&&G._ac||0,dt=Math.max(0,Math.min(.1,now-st.t));st.t=now;const dx=b.x-st.x,dy=b.y-st.y,dz=b.z-st.z;st.x=b.x;st.y=b.y;st.z=b.z;
  if(b.spin&&b.spin.id!==st.sid){st.sid=b.spin.id;st.w=b.spin.w.slice()}
  if(Math.hypot(dx,dy,dz)>4||dt<=0)return st;
  if(b.own&&b.own.pos=='GK'){st.w=[0,0,0];return st}
  const d=Math.hypot(dx,dy),air=b.z>.06||b.vz>.5;let ang=0,ax=0,ay=0,az=0;
  if(!air&&!b.own&&d>1e-4){// on the ground: it rolls, and any sidespin dies away fast
   const rx=-dy/d,ry=dx/d,roll=d/.2;st.w=[rx*roll/dt,ry*roll/dt,st.w[2]*Math.pow(.05,dt)];}
  else if(b.own&&d>1e-4){const rx=-dy/d,ry=dx/d,roll=d/.2;st.w=[rx*roll/dt,ry*roll/dt,0]}
  else if(air){const k=Math.pow(.8,dt);st.w=st.w.map(v=>v*k)}
  else{const k=Math.pow(.2,dt);st.w=st.w.map(v=>v*k)}
  const W=Math.hypot(st.w[0],st.w[1],st.w[2]);if(W>.05){ax=st.w[0]/W;ay=st.w[1]/W;az=st.w[2]/W;ang=Math.min(.38,W*dt);st.M=bl2Rot(st.M,ax,ay,az,ang)}
  return st}}

// ===================================================================== keepers ======================================
const gk3React=gk=>.07+(1-(gk.p.sk.div||60)/100)*.08,gk3Arm=gk=>1+(gk.p.sk.div||60)/100*.5,gk3V=gk=>6.4+(gk.p.sk.div||60)*.032;
const GK3=()=>feat('gk3')&&p3Live();
{const _ga=gkAI;gkAI=function(e,dt){if(!GK3())return _ga(e,dt);
  try{if(e.dive){const d=e.dive;if(d.y0==null)d.y0=e.y;d.t+=dt;e.act={k:'dive',t:.1};e.tx=0;e.ty=0;e.vx*=.5;e.vy*=.5;
    if(d.t>gk3React(e)){const ty=clamp(d.ty,GY0-.9,GY1+.9),gap=ty-e.y;let want=Math.max(0,Math.abs(gap)-gk3Arm(e)*.35);if(d.lim!=null)want=Math.min(want,Math.max(0,d.lim-Math.abs(e.y-d.y0)));
     if(want>0)e.y+=Math.sign(gap)*Math.min(gk3V(e)*dt,want)}
    if(d.t>d.T+.55)e.dive=null;return}
   const r=_ga(e,dt);const own=goalX(-G.dir[e.t]);if(Math.abs(G.b.x-own)<38&&G.b.own!==e){e.tx=(e.tx||0)*1.25;e.ty=(e.ty||0)*1.25}return r}
  catch(err){console.error(err);return _ga(e,dt)}}}
{const _cr=gkCanReach;gkCanReach=function(gk,x,y,z){if(!feat('gk3'))return _cr(gk,x,y,z);const diving=gk.dive&&gk.dive.t>gk3React(gk),arm=diving?gk3Arm(gk):.8,top=diving?2.3:2.55,dx=Math.abs(x-gk.x),dy=Math.abs(y-gk.y);
  return z<=top+.05&&Math.hypot(dx*.8,dy)<=arm+.3}}
// the moment a shot is struck: the keeper always reacts to one on target, and saves what he can comfortably reach
// where the ball will be when it reaches the keeper (he may be off his line), and when
function gk3Cross(b,gk,T){const cu=b._cu,at=t=>[b.x+b.vx*t+(cu?cu.ax*t*t/2:0),b.y+b.vy*t+(cu?cu.ay*t*t/2:0)];let tc=T;
 if(Math.abs(b.vx)>1){const t=(gk.x-b.x)/b.vx;if(t>0&&t<T)tc=t}const p=at(tc);return{tc,x:p[0],y:p[1]}}
function gk3Shot(b){const S=b.shot;S._g3=1;const gk=S.gk;if(!gk||gk.off||!S.onT||S.blocked||S.pen)return;
 const T0=S.T||.8,C=gk3Cross(b,gk,T0),T=C.tc,tx=C.x,ty=C.y,dy=Math.abs(ty-gk.y),reach=gk3Arm(gk)+gk3V(gk)*Math.max(0,T-gk3React(gk));
 if(S.goal&&!S.fk&&dy<gk3Arm(gk)*.8&&Math.abs(tx-gk.x)<2.5&&rnd()<.3+((gk.p.sk.han||60)-60)/300){S.goal=false;gk.dive={ty,T,t:0};return}
 if(S.goal){gk.dive={ty,T,t:0,lim:Math.max(0,dy-gk3Arm(gk)-.2)};return}
 if(!gk.dive)gk.dive={ty,T,t:0}}

// ===================================================================== ball control =================================
const T3=()=>feat('touch3');
{const _tk=tackle;tackle=function(d,slide){if(!d)return false;   // nobody to tackle with (e.g. your career player is off the pitch)
  const b=G&&G.b,h=b&&b.own;const r=_tk(d,slide);try{if(T3()&&h&&b&&!b.own&&G.phase=='live')b._kn=.2}catch(err){}return r}}
{const _bs=ballStep;ballStep=function(dt){const b=G.b;
  try{if(b.kind=='shot'&&b.shot&&feat('gk3')&&p3Live()){if(!b.shot._g3)gk3Shot(b);
    // a keeper off his line: the save (or not) happens as the ball goes past him, not on the goal line behind him
    const S=b.shot,gk=S.gk;if(S.onT&&!S.goal&&!S.pen&&!S.blocked&&gk&&!gk.off&&!S._g3x&&Math.abs(b.vx)>1){const t0=b.t||0,nx=b.x+b.vx*dt;
     if((b.x-gk.x)*(nx-gk.x)<=0&&t0+dt<S.T*.92){S._g3x=1;if(gkCanReach(gk,nx,b.y+b.vy*dt,Math.max(0,b.z+b.vz*dt)))S.T=Math.max(.05,(t0+dt*.5)/.92)}}}}catch(err){console.error(err)}
  // a bend: turn the deferred request into a real curve once we know the flight
  try{if(b._cuReq&&!b.own){const q=b._cuReq;b._cuReq=null;if(b.vz>0||b.z>.15)p3Curl(b,q.B,p3Air(b),q.lx,q.ly)}
   const c=b._cu;if(c){if(b.own||b.kind!==c.k||(b.t||0)-c.t0>=c.T||b.z<=0&&b.vz<=0&&(b.t||0)-c.t0>.1)b._cu=null;else{b.vx+=c.ax*dt;b.vy+=c.ay*dt}}}catch(err){b._cu=null}
  const k0=b.kind,sid=b.spin&&b.spin.id,lt0=b.lt,own0=b.own;let sv=null;
  if(b._kn>0){b._kn-=dt;if(!b.own&&T3()){sv=G.ent.map(e=>e.stun);G.ent.forEach(e=>{e.stun=Math.max(e.stun||0,.31)})}}
  try{return _bs(dt)}finally{if(sv)G.ent.forEach((e,i)=>{e.stun=sv[i]});
   try{if(T3()&&k0=='shot'&&b.kind=='loose'&&!b.own)b._kn=.12;
    // a header or deflection: it tumbles
    if(feat('spin3')&&!b.own&&!own0&&b.lt!==lt0&&(b.spin&&b.spin.id)===sid&&Math.hypot(b.vx,b.vy,b.vz)>3)p3Spin(b,[(rnd()-.5)*24,(rnd()-.5)*24,(rnd()-.5)*12])}catch(err){}}}}
// where the ball is drawn: it slides to its new spot instead of jumping there
function p3Track(dt){const b=G.b,o=G._p3o||(G._p3o={x:0,y:0,z:0}),pr=G._p3b;
 if(!T3()||G.phase!='live'||G.rp){o.x=o.y=o.z=0;G._p3b={x:b.x,y:b.y,z:b.z,v:0};return}
 if(pr){const d=Math.hypot(b.x-pr.x,b.y-pr.y),exp=Math.max(Math.hypot(b.vx,b.vy),pr.v)*dt*1.6+.2;
  if((d>exp||b.own&&pr.z-b.z>.45)&&d<7){o.x+=pr.x-b.x;o.y+=pr.y-b.y;o.z=Math.max(o.z,pr.z-b.z)}}
 const k=Math.exp(-dt/.07);o.x*=k;o.y*=k;o.z*=k;if(Math.hypot(o.x,o.y)>6){o.x=o.y=0}
 G._p3b={x:b.x,y:b.y,z:b.z,v:Math.hypot(b.vx,b.vy)}}
{const _db=drawBall;drawBall=function(){const b=G&&G.b,o=G&&G._p3o;if(!b||!o||!T3()||G.rp||Math.abs(o.x)+Math.abs(o.y)+o.z<.02)return _db();
  const sv=[b.x,b.y,b.z];b.x+=o.x;b.y+=o.y;b.z=Math.max(0,b.z+o.z);try{return _db()}finally{b.x=sv[0];b.y=sv[1];b.z=sv[2]}}}

// ===================================================================== the defensive line ===========================
const MID3=e=>e.pos=='CM'||e.pos=='DM'||e.pos=='AM';
function p3LinePlan(k){const fr=G._ac||0;G._l3=G._l3||{};const C=G._l3[k];if(C&&C.fr===fr)return C;
 const out={fr,slot:new Map(),L:0,on:false};G._l3[k]=out;const b=G.b,c=b.own;if(!c||c.t===k)return out;
 const s=G.dir[k],own=goalX(-s),bx0=clamp((b.x-own)*s,0,PL),iq=IQ(k),tm=tacMod(k),dep=e=>(e.x-own)*s;
 // depth of the line (metres from our goal line): high up the pitch with the ball far away, the edge of the box when
 // it gets close, around the penalty spot when the ball is in the box
 let L=bx0>=32?clamp(bx0-15+tm.line*.6,15,44):bx0>=17?11+(bx0-17)/15*4:clamp(bx0*.35+4.5,6,11);L-=(1-iq)*2.5;
 if(!feat('offside')){const deep=onT(opp(k)).filter(a=>!a.off&&a.pos!='GK'&&Math.abs(a.y-34)<22).map(dep);if(deep.length)L=Math.min(L,Math.min(...deep)-1.5)}
 L=Math.max(L,bx0<6?4:6);
 const T=onT(k).filter(e=>!e.off&&e.pos!='GK');
 const line=T.filter(e=>(e.pos=='CB'||e.pos=='FB')&&dep(e)<bx0+14);
 // midfielders who have dropped back join the line
 T.forEach(e=>{if(!line.includes(e)&&MID3(e)&&dep(e)<L+4.5&&line.length<6)line.push(e)});
 // a defender stranded up the pitch or sent off: the deepest midfielder drops in
 if(line.length<4&&bx0<55){const m=T.filter(e=>!line.includes(e)&&(MID3(e)||e.pos=='WG')).sort((a,x)=>dep(a)-dep(x));while(line.length<4&&m.length)line.push(m.shift())}
 if(!line.length)return out;
 // across the pitch: keep left-to-right order, squeeze toward the ball, keep a gap between neighbours
 const n=line.length,gap=bx0<35?7.5:9,cy=clamp(34+(b.y-34)*.45,8+gap*(n-1)/2,PW-8-gap*(n-1)/2);
 line.sort((a,x)=>a.y-x.y).forEach((e,i)=>{let y=cy+(i-(n-1)/2)*gap;const wob=(1-iq)*2*Math.sin((G._ac||0)*.37+e.i*1.7);out.slot.set(e,[L+wob,clamp(y,3,PW-3)])});
 out.L=L;out.on=true;return out}
{const _hs=homeSpot;homeSpot=function(e){const r=_hs(e);try{if(!feat('line3')||!p3Live()||e.pos=='GK')return r;const k=e.t,c=G.b.own;if(!c||c.t===k)return r;
  const P=p3LinePlan(k);if(!P.on)return r;const s=G.dir[k],own=goalX(-s),m=P.slot.get(e);if(m)return[own+s*m[0],m[1]];
  // everyone else stays in front of the line
  let X=(r[0]-own)*s;const minX=P.L+(e.pos=='ST'||e.pos=='WG'?11:5);if(X<minX)X=minX;return[own+s*X,r[1]]}catch(err){return r}}}

// ===================================================================== charging before the ball arrives ============
const PRE3=()=>feat('pre3');
// is a pass (or a loose ball) on its way to him, or is he running onto it?
function p3Coming(e){const b=G&&G.b;if(!e||!b||b.own||G.phase!='live'||e.off)return false;if(b.kind=='shot'&&b.shot)return false;if(b.to===e)return true;if(b.from===e&&(b.t||0)<.6)return false;
 const sp=Math.hypot(b.vx,b.vy),d=dist(e,b);if(d>24)return false;
 if(sp>1.5){const t=((e.x-b.x)*b.vx+(e.y-b.y)*b.vy)/(sp*sp);if(t>0&&t<2.2){const px=b.x+b.vx*t,py=b.y+b.vy*t;if(Math.hypot(px-e.x,py-e.y)<2.6)return true}}
 const ev=Math.hypot(e.vx,e.vy);if(d<8&&ev>1.5&&((b.x-e.x)*e.vx+(b.y-e.y)*e.vy)/(d*ev)>.6)return true;return d<2.2}
const P3K={Space:'shot',KeyE:'pass',KeyQ:'through',KeyR:'cross'};
const P3NAME={shot:'SHOT',pass:'PASS',through:'THROUGH',cross:'CROSS'};
function p3Fire(P,e){const hold=P.down;
 if(P.k=='shot'){startShot();const m=G.meter;if(!m)return;m.t=Math.min(P.t,(typeof PT=='number'?PT:.85));if(!hold){releaseShot();say('First-time shot!',.7)}return}
 if(P.k=='cross'){userPass('cross');return}
 const kind=P.k=='through'?'through':null;
 if(feat('fcpass')&&typeof fcPassGo=='function'){if(hold){G.pm={k:kind,t:P.t,e};return}fcPassGo(kind,Math.min(1,P.t/PMT));say('First-time pass',.6);return}
 userPass(kind)}
{const _hk=hKey;hKey=function(code,down){try{if(PRE3()&&P3K[code]&&G&&G.live&&!G.paused&&G.phase=='live'&&!G.auto&&!G.ctl2&&!G.tut&&!G.drill&&!G.rp&&!(typeof koCheck=='function'&&koCheck())){const e=G.ctl,P=G.p3pre;
   if(P&&P.e===e){if(down&&P.code!==code){P.code=code;P.k=P3K[code];P.down=1;P.t=0;return}if(!down&&P.code===code&&P.down){P.down=0;return}if(down)return}
   else if(down&&e&&!G.b.own&&p3Coming(e)){G.p3pre={code,k:P3K[code],t:0,down:1,e,age:0};return}}}catch(err){console.error(err)}return _hk(code,down)}}
// don't switch you away from the man a pass is on its way to (or while you charge)
{const _as=autoSwitch;autoSwitch=function(dt){if(G&&G.p3pre)return;try{const b=G&&G.b;if(PRE3()&&b&&!b.own&&b.to&&b.to===G.ctl&&b.from&&b.from.t===G.ctl.t&&b.kind!='shot')return}catch(err){}return _as(dt)}}

// ===================================================================== calling for the ball (career) ===============
const CALL3=()=>feat('call3')&&typeof CAREER=='function'&&CAREER();
{const _cf=callForBall;callForBall=function(){if(!CALL3())return _cf();const e=myEnt(),b=G&&G.b;if(!e||!b||G.phase!='live'||G.auto)return;
  if(!b.own||b.own.t!==e.t||b.own===e)return;if(G.p3call&&G.p3call.h===b.own)return;G.callT=1.5;G.p3call={t:0,e,h:b.own,next:.18+(1-IQ(e.t))*.15,said:''};say('Here! Pass it!',.8)}}
function p3CallScore(h,r){const s=G.dir[h.t],prog=((r.x-h.x)*s)/25,open=Math.min(...onT(opp(h.t)).filter(o=>!o.off).map(o=>dist(o,r)));return prog*1.1+Math.min(open,8)/8*.5-laneRisk(h,r)*1.8+shotQuality(r).xg*4}
function p3CallStep(dt){const C=G.p3call;if(!C)return;C.t+=dt;const b=G.b,h=b.own,me=C.e;
 if(G.phase!='live'||!h||h!==C.h||me.off||C.t>2.6){if(C.t>2.6&&!C.said)say('No pass this time',.8);G.p3call=null;return}
 if(C.t<C.next)return;C.next=C.t+.25;
 const tell=t=>{if(C.said!==t){C.said=t;say(t,.9)}};
 if(dist(h,me)>48)return tell('Too far away');
 if(feat('offside')&&isOff(me))return tell('You are offside');
 // he has a good chance himself: let him shoot
 const q=shotQuality(h);if(q.d<26&&q.xg>.1&&q.xg>shotQuality(me).xg*1.25){G.p3call=null;h.cd.dec=0;say(`${h.p.ln} goes for goal`,.9);return}
 // a clearly better pass is on
 const bp=bestPass(h),mine=p3CallScore(h,me);if(bp&&bp.r!==me&&bp.sc>mine+.8){G.p3call=null;h.cd.dec=0;passTo(h,bp.r,.45,bp.kind);say(`${h.p.ln} finds ${bp.r.p.ln}`,.9);return}
 // covered: wait a moment for you to get free
 const O=onT(opp(h.t)).filter(o=>!o.off&&o.pos!='GK'),near=O.length?Math.min(...O.map(o=>dist(o,me))):9;if(near<1.5||laneRisk(h,me)>.9)return tell('You are covered');
 const d=dist(h,me),s=G.dir[h.t],ahead=(me.x-h.x)*s,runs=(me.vx*s)>3;
 G.p3call=null;passTo(h,me,.5,d>32?'long':runs&&ahead>6&&d>14?'through':null);G.ctl=me}

// ===================================================================== the step and the drawing =====================
{const _st=hStep;hStep=function(dt){try{if(G&&G.p3call&&G.live&&!G.paused)p3CallStep(dt)}catch(err){console.error(err);G.p3call=null}
  const r=_st(dt);
  try{if(G&&G.b){p3Track(dt);const P=G.p3pre;if(P){P.age+=dt;if(P.down)P.t+=dt;const e=P.e,b=G.b;
     if(G.phase!='live'||G.auto||P.age>3.2||e.off||b.own&&b.own!==e||b.kind=='shot'&&b.shot||!b.own&&G.ctl!==e)G.p3pre=null;
     else if(b.own===e){G.p3pre=null;p3Fire(P,e)}}}}catch(err){console.error(err);if(G)G.p3pre=null}return r}}
{const _dp=drawPlayer;drawPlayer=function(e){_dp(e);try{if(!G||G.auto||G.rp)return;const Q=G.p3pre;
  if(Q&&Q.e===e){const [gx,gy]=P(e.x,e.y,0),w=Math.max(46,S*2.6),h=7,y=gy+Math.max(10,S*.55),f=Q.k=='shot'?Math.min(1,Q.t/(typeof PT=='number'?PT:.85)):Math.min(1,Q.t/(typeof PMT=='number'?PMT:.9));
   CX.fillStyle='rgba(0,0,0,.65)';CX.fillRect(gx-w/2-2,y-2,w+4,h+4);CX.fillStyle=Q.k=='shot'?'#fb923c':Q.k=='cross'?'#a78bfa':'#facc15';CX.fillRect(gx-w/2,y,w*(Q.k=='cross'?1:f),h);
   CX.font='800 10px system-ui';CX.textAlign='center';CX.textBaseline='top';CX.fillStyle='#fff';P3FT.call(CX,`${P3NAME[Q.k]}${Q.down?'':' · first touch'}`,gx,y+h+3)}
  const C=G.p3call;if(C&&C.e===e){const [gx,gy]=P(e.x,e.y,0),y=gy-1.8*S*HZ-S*1.2,t=performance.now()/1000,r=Math.max(9,S*.45)*(1+.08*Math.sin(t*10));
   CX.fillStyle='#38bdf8';CX.beginPath();CX.arc(gx,y,r,0,7);CX.fill();CX.fillStyle='#0b1220';CX.font=`900 ${Math.round(r*1.3)}px system-ui`;CX.textAlign='center';CX.textBaseline='middle';P3FT.call(CX,'!',gx,y+1)}}catch(err){}}}
// the Call for ball button (career, when a teammate has the ball)
function p3CallBtn(){let bt=$('p3call');const show=!!(CALL3()&&G&&!G.auto&&!G.paused&&G.phase=='live'&&!G.rp&&typeof myEnt=='function'&&myEnt()&&G.b.own&&G.b.own.t===0&&G.b.own!==myEnt());
 if(!bt){if(!show)return;const w=$('gamewrap');if(!w)return;bt=document.createElement('button');bt.id='p3call';bt.type='button';bt.textContent='📣 Call for ball (Q)';
  bt.style.cssText='position:absolute;right:14px;bottom:66px;z-index:6;padding:9px 14px;border-radius:10px;border:2px solid #38bdf8;background:rgba(15,23,42,.88);color:#e0f2fe;font:800 14px system-ui;cursor:pointer';
  bt.onmousedown=ev=>{ev.preventDefault();ev.stopPropagation()};bt.onclick=ev=>{ev.preventDefault();ev.stopPropagation();try{callForBall()}catch(err){console.error(err)}};w.appendChild(bt)}
 const on=G&&G.p3call;bt.hidden=!show;bt.style.borderColor=on?'#facc15':'#38bdf8'}
{const _dh=drawHUD;drawHUD=function(){const r=_dh();try{p3CallBtn()}catch(err){}return r}}
