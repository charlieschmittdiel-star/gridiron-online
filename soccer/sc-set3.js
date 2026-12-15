'use strict';
// Easy set pieces (Pitch Lab), Dec 9 list. Free kicks, corners, throw-ins, goal kicks and penalties you take yourself
// get a new way of taking them, built to be easier to pass, cross and shoot from:
//  - No more steering a target around with W/A/S/D. Every option is laid out for you: your teammates, five spots in
//    the box (near post, six-yard box, far post, penalty spot, edge of the box) and, for a free kick in range, three
//    spots in the goal (near post, middle, far post). W/A/S/D (or the arrows) jump to the next option in that
//    direction and Tab cycles through them all. The name of the one you have picked shows next to it.
//  - A dotted line shows where the ball will go before you hit it: along the ground for a pass, an arc for a cross,
//    and for a shot the curl round or the dip over the wall.
//  - Pass (Space) plays it to feet (or throws it), R crosses it onto the pick, Q drives it in low, and Shoot (Right
//    Shift) shoots at the picked spot in the goal: tap for a placed curler, hold for more pace. The height takes care of
//    itself: up and over the wall and down under the bar, or bent round the end of the wall for a low one (Q). Only
//    holding right to the end risks blazing it over.
//  - Set-piece deliveries are much more accurate than before, and the man you pick attacks the ball harder.
//  - Penalties: W/S (or the arrows) jump between five spots across the goal, hold Shoot for power and let go. Shots
//    are more accurate, and only a full-power one can fly over.
// Wraps spAimInit, spStep, spKey, spDo, spShoot, spHUD, penFC, fcPenStep, penKey, penGo, penHUD, moveVec and
// ballStep. Load it after sc-play3.js (sc-set.js does the rest of the set-piece work).
{const add=[['Set pieces','sp3','Easy set pieces','Your free kicks, corners, throw-ins and goal kicks: W/A/S/D or Tab jump between your teammates, spots in the box and spots in the goal, a dotted line shows where it will go, and deliveries and shots are far more accurate. Needs "Aim your set pieces".'],
 ['Set pieces','pen3','Easy penalties','W/S jump between five spots across the goal, hold Shoot for power and let go. More accurate, and only a full-power penalty can go over. Needs "FC-style penalties".']];
 add.forEach(a=>{if(!HFEATS.some(f=>f[1]==a[1]))HFEATS.push(a)})}
try{const c=FCATS.find(x=>x[0]=='set');['sp3','pen3'].forEach(k=>{if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
const SP3=()=>feat('sp3')&&feat('spaim')&&feat('sp2');
const S3FT=CanvasRenderingContext2D.prototype.fillText;
// the key names for the scheme in use (Shift to shoot is the default)
function keyNames3(){return feat('shiftsh')?{sh:'Right Shift',pa:'Space',sp:'Left Shift',shs:'R Shift',pas:'Space'}:{sh:'Space',pa:'E',sp:'Left Shift',shs:'Space',pas:'E'}}
const s3On=sp=>!!(sp&&SP3()&&sp.user&&sp.placed&&sp.s3&&G&&G.sp===sp);

// ---------- the options ----------
function s3Targets(sp){const k=sp.k,s=G.dir[k],gx=goalX(s),e=sp.e,T=[];
 const lim=sp.kind=='throw'?spMaxThrow(e)+2:sp.kind=='gk'?80:66,boxy=sp.kind=='corner'||sp.kind=='fk'&&(sp.direct||sp.cross);
 onT(k).forEach(r=>{if(r.off||r===e||(r.pos=='GK'&&sp.kind!='throw'))return;const d=Math.hypot(r.x-sp.x,r.y-sp.y);if(d<3||d>lim)return;
  // at corners and crossing free kicks the spots in the box stand in for the men in it
  const p=sp.pos.get(r)||[r.x,r.y];if(boxy&&Math.abs(gx-p[0])<16.5&&Math.abs(p[1]-34)<20.2)return;T.push({k:'mate',e:r,name:r.p.ln})});
 const thr=sp.kind=='throw'&&Math.abs(gx-sp.x)<32;
 if(boxy||thr){const side=sp.y<34?-1:1;
  [['Near post',5.5,side*3.2],['Six-yard box',5.2,-side*.4],['Far post',6,-side*3.8],['Penalty spot',11,0],['Edge of the box',17.5,-side*2.5]].forEach(([n,dx,dy])=>{const x=gx-s*dx,y=34+dy;
   if(thr&&Math.hypot(x-sp.x,y-sp.y)>spMaxThrow(e)+1)return;if(sp.kind=='fk'&&Math.abs(gx-sp.x)<dx+3)return;T.push({k:'zone',x,y,name:n})})}
 if(sp.kind=='fk'&&spCanShoot(sp)){const np=sp.npY!=null?sp.npY:(sp.y<34?GY0:GY1),fp=np===GY0?GY1:GY0;
  T.push({k:'goal',x:gx,y:np+(np<34?.6:-.6),name:'Goal: near post'},{k:'goal',x:gx,y:34,name:'Goal: middle'},{k:'goal',x:gx,y:fp+(fp<34?.6:-.6),name:'Goal: far post'})}
 return T}
const s3Pos=t=>t.k=='mate'?[t.e.x,t.e.y]:[t.x,t.y];
function s3Start(sp){const T=s3Targets(sp);if(!T.length)return null;let i=0;const f=n=>T.findIndex(t=>t.name==n);
 if(sp.kind=='fk'&&sp.direct)i=f('Goal: far post');else if(sp.kind=='corner'||sp.kind=='fk'&&sp.cross)i=f('Penalty spot');
 else{const r=spCpuTarget(sp);i=T.findIndex(t=>t.k=='mate'&&t.e===r)}
 return{tg:T,i:Math.max(0,i),hold:null,flash:0}}
// jump to the next option in a direction (pitch coordinates)
function s3Nav(sp,d){const S3=sp.s3,c=s3Pos(S3.tg[S3.i]);let best=-1,bs=1e9;
 S3.tg.forEach((t,j)=>{if(j===S3.i)return;const p=s3Pos(t),vx=p[0]-c[0],vy=p[1]-c[1],l=Math.hypot(vx,vy);if(l<.4)return;const cs=(vx*d[0]+vy*d[1])/l;if(cs<.3)return;const sc=l*(1.7-cs);if(sc<bs){bs=sc;best=j}});
 if(best>=0)S3.i=best;else S3.flash=.35}
function s3Cycle(sp){const S3=sp.s3,b=G.b;const order=S3.tg.map((t,j)=>{const p=s3Pos(t);return[Math.atan2(p[1]-b.y,p[0]-b.x),j]}).sort((a,c)=>a[0]-c[0]).map(a=>a[1]);S3.i=order[(order.indexOf(S3.i)+1)%order.length]}
// a teammate who will attack a spot
function s3Runner(sp,x,y){let r=null,bd=9;onT(sp.k).forEach(m=>{if(m.off||m===sp.e||m.pos=='GK')return;const d=Math.hypot(m.x-x,m.y-y);if(d<bd){bd=d;r=m}});return r}

// ---------- the free kick shot: over or round the wall ----------
// the path for a shot at (gx, ty) arriving tz high at speed v; B = bend (metres to the side halfway), g = dip
function s3Plan(sp,x,y,ty,tz,v,low,fk){const s=G.dir[sp.k],gx=goalX(s),D=Math.hypot(gx-x,ty-y),ux=(gx-x)/D,uy=(ty-y)/D,nx=-uy,ny=ux,T=D/v;
 let B=0;{const side=Math.sign((ty-34)*ny+0)||(rnd()<.5?1:-1);B=side*(low?.5:.6+fk/100*.8)}
 const P={D,ux,uy,nx,ny,T,v,B,tw:0,f:0,off:99,np:0,g:0,vz:0,zw:0,inWall:false,blk:false,ty,tz};const wc=sp.wallC;
 if(wc&&sp.wall&&sp.wall.length){const dn=ux*wc.ux+uy*wc.uy;if(dn>.2){const a=((wc.x-x)*wc.ux+(wc.y-y)*wc.uy)/dn;if(a>0&&a<D){P.f=a/D;P.tw=a/v;P.np=nx*wc.px+ny*wc.py;P.off=(x+ux*a-wc.x)*wc.px+(y+uy*a-wc.y)*wc.py}}}
 const bendAt=B0=>P.off+4*B0*P.f*(1-P.f)*P.np;
 if(P.tw>0){const span=wc.half+.35;
  if(low){// bend it round the nearer end of the wall
   if(Math.abs(bendAt(B))<span&&Math.abs(P.np)>.2){const k=4*P.f*(1-P.f)*P.np,b1=(span+.2-P.off)/k,b2=(-span-.2-P.off)/k;B=Math.abs(b1)<Math.abs(b2)?b1:b2;B=clamp(B,-3.6,3.6)}
   P.inWall=Math.abs(bendAt(B))<span}
  else P.inWall=Math.abs(bendAt(B))<span+.6}
 P.B=B;
 // the height: up over the wall and down under the bar
 const z0=.12,zt=tz-z0;let vz=(zt+4.9*T*T)/T,g=0;
 if(P.tw>0&&P.inWall){const zww=(low?.9:2.35)-z0,tw=P.tw;if(!low){g=2*(zww/tw-zt/T)/(T-tw);if(g>9.8){g=Math.min(g,52);vz=zww/tw+g/2*tw;P.tz=z0+vz*T-g/2*T*T}else g=0}}
 P.g=g;P.vz=vz;const gg=g||9.8;P.zw=P.tw>0?z0+vz*P.tw-gg/2*P.tw*P.tw:0;P.blk=P.tw>0&&P.inWall&&P.zw<2.15;return P}
function s3Shoot(sp,e,ay,low,pw){const k=e.t,s=G.dir[k],gx=goalX(s),gk=gkOf(opp(k)),b=G.b,x=sp.x,y=sp.y,sk=e.p.sk;
 const fk=Math.min(99,(sk.lng||50)*.55+(sk.crs||50)*.25+(sk.fin||50)*.2+16),D0=Math.hypot(gx-x,ay-y);
 const sig=(1.3-fk/100)*(.45+D0/32)*(1+Math.max(0,pw-.85)*3)*(feat('fatigue')?1.1-(G.st[e.p.id]||100)/1000:1);
 const ty=ay+gauss()*sig*.7,top=!low,tz0=top?(Math.abs(ay-34)<1.5?1.7:1.85)+Math.max(0,pw-.9)*4.5:.3,tz=clamp(tz0+gauss()*sig*.22,.06,6);
 const v=(low?21+pw*9:17+pw*10)+((sk.lng||50)-60)*.03;const P=s3Plan(sp,x,y,ty,tz,v,low,fk);
 // the wall: does it get through?
 let blk=null;if(P.tw>0){const offW=P.off+4*P.B*P.f*(1-P.f)*P.np+gauss()*.3*sig,zw=P.zw+gauss()*.12*(1+sig),wx=x+P.ux*P.D*P.f,wy=y+P.uy*P.D*P.f;
  if(Math.abs(offW)<sp.wallC.half+.15&&zw<2.12)blk=sp.wall.slice().sort((a,c)=>Math.hypot(a.x-wx,a.y-wy)-Math.hypot(c.x-wx,c.y-wy))[0]}
 let fty=P.ty,ftz=P.tz,on=!blk&&fty>GY0+.12&&fty<GY1-.12&&ftz<GH-.11;
 if(!blk&&!on&&Math.abs(fty-34)<GW/2+.15&&ftz<GH+.15){if(ftz>=GH-.11)ftz=GH+.25;else fty=fty<34?GY0-.35:GY1+.35}
 let goal=false;if(on){if(!gk)goal=true;else{const dy=Math.abs(fty-gk.y),nearS=sp.npY!=null&&Math.sign(fty-34)===Math.sign(sp.npY-34)&&Math.abs(fty-34)>1.2,ps=clamp(1.6-.3*dy+(nearS?.25:0)-(top&&ftz>1.5?.12:0)+((gk.p.sk.div||60)-70)/220-Math.max(0,v-25)*.025-(Math.abs(P.B)>1.5?.05:0),.12,.95);goal=rnd()>ps}}
 const T=P.T,w0=4*P.B/T,a=-8*P.B/(T*T);
 Object.assign(b,{own:null,lt:e,from:e,to:null,t:0,z:.12,pc:null,offside:null,kind:'shot',g:0,fkBlk:null,land:null,_cuReq:null});
 b.vx=P.ux*v+P.nx*w0;b.vy=P.uy*v+P.ny*w0;b._cu={ax:P.nx*a,ay:P.ny*a,T,k:'shot',t0:0};
 if(blk){const tw=P.tw,zb=clamp(P.zw,.3,1.9);b.vz=(zb-.12+4.9*tw*tw)/Math.max(.05,tw);b.fkBlk={t:tw,e:blk};b.shot={e,goal:false,onT:false,T,gk,fk:1}}
 else{b.vz=P.g?P.vz:(ftz-.12+4.9*T*T)/T;if(P.g)b.g=P.g;b.shot={e,goal,onT:on,T,gk,fk:1,s3:1}}
 try{if(typeof p3KickSpin=='function')p3KickSpin(b,top?9:13,-Math.sign(P.B||1)*(6+Math.abs(P.B)*5))}catch(x){}
 bx(e,'sh');if(on)bx(e,'sot');try{const xg=clamp(.11-D0*.0025,.02,.09);(G.shots=G.shots||[]).push({k,x:s>0?x:PL-x,y:s>0?y:PW-y,xg,S:b.shot,m:Math.floor(clkMin()),n:e.p.ln});G.xg=G.xg||[0,0];G.xg[k]+=xg}catch(x){}
 if(gk)gk.dive=on&&!goal?{ty:fty,T,t:0}:goal&&rnd()<.8?{ty:fty,T,t:0,lim:Math.max(0,Math.abs(fty-gk.y)-1.7)}:null;
 sp.wall.forEach(w=>{w.act={k:'head',t:0}});e.act={k:'shoot',t:0};G.ev.push('shot')}
// a free kick's (and the computer's penalties') result is worked out when it is struck, keeper included: the reach check
// at the line trusts it, so a keeper who was given the save makes it
{const _cr=gkCanReach;gkCanReach=function(gk,x,y,z){try{const S=G&&G.b&&G.b.shot;if(S&&S.gk===gk&&(S.fk&&S.s3||S.pen&&!S.user3))return true}catch(err){}return _cr(gk,x,y,z)}}
{const _ss=spShoot;spShoot=function(sp,e,ay,pw){if(!sp||!sp._s3)return _ss(sp,e,ay,pw);const o=sp._s3;sp._s3=null;try{return s3Shoot(sp,e,o.ty,o.low,o.pw)}catch(err){console.error(err);return _ss(sp,e,ay,pw)}}}

// ---------- taking it ----------
function s3Go(sp,how,pw){if(!s3On(sp)||sp.t<sp.ready)return;const t=sp.s3.tg[sp.s3.i];if(!t)return;const [x,y]=s3Pos(t),s=G.dir[sp.k];
 if(t.k=='goal'||how=='shot'&&spCanShoot(sp)){const g=t.k=='goal'?t:sp.s3.tg.find(q=>q.name=='Goal: far post')||t;sp._s3={ty:g.y,low:how=='driven'||how=='pass',pw:pw==null?.5:pw};return spDo(sp,{t:'shot',ay:g.y,pw:sp._s3.pw})}
 if(how=='shot')how='cross';
 if(t.k=='mate'){if(how=='pass')return spDo(sp,{t:'feet',r:t.e});return spDo(sp,{t:how=='driven'?'driven':'loft',x:x+s*.6,y,r:t.e})}
 const r=s3Runner(sp,x,y);return spDo(sp,{t:how=='cross'?'loft':'driven',x,y,r})}
function s3Release(sp){const S3=sp.s3;if(!S3||!S3.hold)return;const pw=clamp(S3.hold.t/SP_PT,.2,1);S3.hold=null;s3Go(sp,'shot',pw)}
// deliveries from a set piece you take are much more accurate, and the man it is for attacks it harder
{const _sd=spDo;spDo=function(sp,a){if(!sp||!s3On(sp)||!a||a.t=='shot')return _sd(sp,a);const e=sp.e,sk=e.p.sk,keys=['shp','lpa','crs','str','kic'],sv={};
  keys.forEach(k=>{sv[k]=sk[k];if(sk[k]!=null)sk[k]=Math.min(99,sk[k]+22)});let r;try{r=_sd(sp,a)}finally{keys.forEach(k=>{sk[k]=sv[k]})}
  try{const b=G.b;if(!b.own&&b.to&&b.to.t===sp.k&&(b.kind=='cross'||b.kind=='long'||b.kind=='throw'))b._s3as={r:b.to,k:b.kind}}catch(err){}return r}}
{const _bs=ballStep;ballStep=function(dt){const b=G.b,A=b._s3as;if(!A)return _bs(dt);if(b.own||b.kind!==A.k||A.r.off){b._s3as=null;return _bs(dt)}
  const sk=A.r.p.sk,h=sk.hd,st=sk.str,c=sk.ctl;sk.hd=Math.min(99,(h||50)+14);sk.str=Math.min(99,(st||50)+8);sk.ctl=Math.min(99,(c||50)+10);try{return _bs(dt)}finally{sk.hd=h;sk.str=st;sk.ctl=c}}}
{const _ai=spAimInit;spAimInit=function(sp){_ai(sp);try{sp.s3=SP3()?s3Start(sp):null}catch(err){console.error(err);sp.s3=null}}}
{const _mv=moveVec;moveVec=function(){if(G&&G._s3mv)return null;return _mv()}}
{const _st=spStep;spStep=function(dt){const sp=G.sp,on=s3On(sp);if(on)G._s3mv=1;try{_st(dt)}finally{G._s3mv=0}
  try{if(on&&G.sp===sp){const S3=sp.s3;if(S3.flash>0)S3.flash-=dt;if(S3.hold){S3.hold.t+=dt;if(S3.hold.t>=SP_PT+.25)s3Release(sp)}}}catch(err){console.error(err)}}}
const S3DIR={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
{const _sk=spKey;spKey=function(code,down){const sp=G.sp;if(!s3On(sp))return _sk(code,down);if(sp.t<sp.ready)return;
  if(S3DIR[code]){if(down)s3Nav(sp,S3DIR[code]);return}
  if(code=='Tab'){if(down)s3Cycle(sp);return}
  if(code=='Space'){if(spCanShoot(sp)){if(down&&!sp.s3.hold)sp.s3.hold={t:0};else if(!down&&sp.s3.hold)s3Release(sp);return}if(down)s3Go(sp,'cross');return}
  if(!down)return;if(code=='KeyE')s3Go(sp,'pass');else if(code=='KeyR')s3Go(sp,'cross');else if(code=='KeyQ')s3Go(sp,'driven')}}

// ---------- on screen ----------
function s3Text(t,x,y,col,font,al){CX.font=font||'700 12px system-ui';CX.textAlign=al||'center';CX.textBaseline='middle';const w=CX.measureText(t).width;
 CX.fillStyle='rgba(15,23,42,.85)';const x0=al=='left'?x-6:al=='right'?x-w-6:x-w/2-6;CX.fillRect(x0,y-10,w+12,20);CX.fillStyle=col||'#fff';S3FT.call(CX,t,x,y)}
function s3Banner(lines,y){CX.save();CX.font='700 14px system-ui';CX.textAlign='center';CX.textBaseline='middle';const W=Math.min(VW-20,Math.max(...lines.map(l=>CX.measureText(l).width))+34);
 CX.fillStyle='rgba(15,23,42,.9)';CX.fillRect(VW/2-W/2,y-16,W,22*lines.length+10);lines.forEach((l,i)=>{CX.fillStyle=i?'#e2e8f0':'#fde68a';CX.font=i?'600 13px system-ui':'800 14px system-ui';S3FT.call(CX,l,VW/2,y+i*22,VW-40)});CX.restore()}
// the ball's path, as points [x, y, height]
function s3Path(sp,t,how,pw){const b=G.b,[tx,ty]=s3Pos(t),pts=[];const d=Math.hypot(tx-b.x,ty-b.y),s=G.dir[sp.k];
 if(t.k=='goal'||how=='shot'){const e=sp.e,sk=e.p.sk,fk=Math.min(99,(sk.lng||50)*.55+(sk.crs||50)*.25+(sk.fin||50)*.2+16),low=how=='driven'||how=='pass',p=pw==null?.5:pw;
  const tz=low?.3:(Math.abs(ty-34)<1.5?1.7:1.85),v=(low?21+p*9:17+p*10)+((sk.lng||50)-60)*.03,P=s3Plan(sp,sp.x,sp.y,ty,tz,v,low,fk),g=P.g||9.8,w0=4*P.B/P.T,a=-8*P.B/(P.T*P.T);
  for(let i=0;i<=24;i++){const tt=P.T*i/24,lat=w0*tt+a*tt*tt/2;pts.push([sp.x+P.ux*P.v*tt+P.nx*lat,sp.y+P.uy*P.v*tt+P.ny*lat,Math.max(0,.12+P.vz*tt-g/2*tt*tt)])}
  return{pts,blk:P.blk}}
 if(how=='pass'&&sp.kind!='throw'){pts.push([b.x,b.y,0],[tx,ty,0]);return{pts}}
 const h0=sp.kind=='throw'?2:0,H=how=='driven'?clamp(d*.06,.7,2):clamp(d*.17,2.4,9),bend=how=='cross'&&d>14?(sp.kind=='corner'?1.4:1):0,ux=(tx-b.x)/(d||1),uy=(ty-b.y)/(d||1),lx=-uy,ly=ux,
  sw=Math.sign((goalX(s)-(b.x+tx)/2)*lx+(34-(b.y+ty)/2)*ly)||1;
 for(let i=0;i<=20;i++){const f=i/20,lat=-sw*bend*4*f*(1-f);pts.push([b.x+(tx-b.x)*f+lx*lat,b.y+(ty-b.y)*f+ly*lat,h0*(1-f)+4*H*f*(1-f)])}return{pts}}
function s3Draw(pts,col,dash){CX.save();CX.setLineDash(dash||[5,5]);CX.strokeStyle='rgba(15,23,42,.7)';CX.lineWidth=5;CX.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1],p[2]);i?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1])});CX.stroke();
 CX.strokeStyle=col;CX.lineWidth=2.5;CX.stroke();CX.setLineDash([]);const L=pts[pts.length-1],q=P(L[0],L[1],L[2]);CX.fillStyle=col;CX.beginPath();CX.arc(q[0],q[1],4,0,7);CX.fill();CX.restore()}
function s3HUD(sp){const S3=sp.s3,t=S3.tg[S3.i],K=keyNames3(),s=G.dir[sp.k],gx=goalX(s);if(!t)return;CX.save();
 // every option
 S3.tg.forEach((o,j)=>{if(j===S3.i)return;const [x,y]=s3Pos(o);if(o.k=='mate')spRing(x,y,.8,'rgba(56,189,248,.75)',1.6);
  else if(o.k=='zone'){CX.setLineDash([3,3]);spRing(x,y,1.1,'rgba(250,204,21,.7)',1.6);CX.setLineDash([])}
  else{const q=P(gx,y,1.2);CX.strokeStyle='rgba(250,204,21,.8)';CX.lineWidth=2;CX.beginPath();CX.arc(q[0],q[1],6,0,7);CX.stroke()}});
 // what will happen: the main option for this pick
 const canSh=spCanShoot(sp),hold=S3.hold?Math.min(1,S3.hold.t/SP_PT):null,main=t.k=='goal'?'shot':t.k=='zone'?'cross':Math.hypot(t.e.x-sp.x,t.e.y-sp.y)>30&&sp.kind!='throw'?'cross':'pass';
 const pa=s3Path(sp,t,main,hold);s3Draw(pa.pts,main=='shot'?'#fb923c':main=='cross'?'#facc15':'#38bdf8');
 const [x,y]=s3Pos(t);if(t.k=='goal'){const q=P(gx,y,1.2);CX.strokeStyle='#fb923c';CX.lineWidth=3;CX.beginPath();CX.arc(q[0],q[1],10,0,7);CX.stroke()}else spRing(x,y,t.k=='mate'?1:1.3,'#facc15',3,t.k=='zone');
 const lq=P(x,y,t.k=='goal'?2.9:2.4);s3Text(t.name+(pa.blk?' · into the wall!':''),lq[0],lq[1]-8,pa.blk?'#fca5a5':S3.flash>0?'#fde68a':'#fff','800 13px system-ui');
 if(S3.hold)spBar(sp.e,hold,.88);
 // the keys
 if(sp.t>=sp.ready){const what={corner:'Corner',throw:'Throw-in',gk:'Goal kick',fk:'Free kick'}[sp.kind],acts=[];
  acts.push(`${K.pas}: ${sp.kind=='throw'?'throw to feet':t.k=='goal'?'low shot':'pass'}`);acts.push(`R: ${sp.kind=='throw'?'long throw':t.k=='goal'?'curler':'cross'}`);acts.push(`Q: ${t.k=='goal'?'low driven shot':'driven ball'}`);
  if(canSh)acts.push(`${K.shs}: shoot (tap = placed, hold = harder)`);
  s3Banner([`${what} · W/A/S/D or Tab: pick a target`,acts.join('  ·  ')],118)}
 CX.restore()}
{const _sh=spHUD;spHUD=function(){const sp=G&&G.sp;if(!s3On(sp))return _sh();try{s3HUD(sp)}catch(err){console.error(err);_sh()}}}

// ---------- penalties ----------
const PEN3=()=>feat('pen3')&&feat('pen2');
const PEN3Y=[GY0+.6,34-1.9,34,34+1.9,GY1-.6];
const p3User=pn=>!!(pn&&pn.fc&&PEN3()&&pn.user=='shoot');
{const _pf=penFC;penFC=function(pn){const r=_pf(pn);try{if(p3User(pn)){pn.s3i=2;pn.ay=PEN3Y[2]}}catch(err){}return r}}
{const _ps=fcPenStep;fcPenStep=function(dt){const pn=G.pen;if(!p3User(pn)||pn.st!='wait')return _ps(dt);if(pn.s3i==null)pn.s3i=2;try{return _ps(dt)}finally{pn.ay=PEN3Y[pn.s3i]}}}
{const _pk=penKey;penKey=function(code,down){const pn=G.pen;if(p3User(pn)&&pn.st=='wait'&&(code=='KeyW'||code=='ArrowUp'||code=='KeyS'||code=='ArrowDown')){if(down&&!pn.hold){if(pn.s3i==null)pn.s3i=2;pn.s3i=clamp(pn.s3i+(code=='KeyW'||code=='ArrowUp'?-1:1),0,4);pn.ay=PEN3Y[pn.s3i]}return}return _pk(code,down)}}
{const _pg=penGo;penGo=function(){const pn=G.pen;if(!p3User(pn))return _pg();const e=pn.e,sk=e.p.sk;const a=sk.fin,c=sk.ctl;
  try{if(pn.hold){const fr=pn.hold.t/PEN_PT;if(fr<.93)pn.hold.t=Math.min(pn.hold.t,.84*PEN_PT)}sk.fin=Math.min(99,(a||60)+8);sk.ctl=Math.min(99,(c||60)+8);return _pg()}finally{sk.fin=a;sk.ctl=c;try{if(G.b.shot&&G.b.shot.pen)G.b.shot.user3=1}catch(err){}}}}
{const _ph=penHUD;penHUD=function(){const pn=G&&G.pen;if(!p3User(pn)||pn.st!='wait')return _ph();try{const e=pn.e,s=G.dir[e.t],gx=goalX(s),K=keyNames3(),by=G.so?182:124;CX.save();
   PEN3Y.forEach((y,i)=>{const q=P(gx,y,1);CX.strokeStyle=i===pn.s3i?'#fb923c':'rgba(250,204,21,.7)';CX.lineWidth=i===pn.s3i?3.5:2;CX.beginPath();CX.arc(q[0],q[1],i===pn.s3i?11:6,0,7);CX.stroke()});
   const pw=pn.hold?Math.min(1,pn.hold.t/PEN_PT):0;if(pn.hold)spBar(e,pw,.93);
   if(pn.wait<=0)s3Banner(['Penalty',`W/S: pick a spot  ·  hold ${K.sh}: power, let go to shoot  ·  only a full bar can fly over`],by);CX.restore()}catch(err){console.error(err);_ph()}}}
