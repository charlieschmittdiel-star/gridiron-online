'use strict';
// More race tracks and different track shapes (Neighborhood, Speedway). Before, every race was on the same big oval. Now the
// gate also offers four more circuits, picked on the events page. The events, fees, prizes and drivers work exactly as
// before; only the shape of the track changes, and the other drivers slow down for the tight corners.
//   Lakeside Oval      the original big oval (long straights, wide corners)
//   Coastal Triangle   a rounded triangle: three long edges, three medium corners
//   Lakeview L         an L-shaped circuit with a tight inside corner and long straights
//   Downtown Circuit   a city circuit: lots of tight corners and short straights
//   Clover Loop        a flowing three-lobed loop with no straights at all: every metre is a bend
// Each circuit is a closed centre line (rounded corners, or a smooth curve), turned so the start line is on a straight
// heading right, and drawn with the same look as the oval (grandstand, kerbs on the bends, start line, grid boxes). Your
// best lap is kept for each track. Wraps rcD, rcS, rcPt, rcCurve, rcKeep, rcMenu, rcGo and rcFinish; the oval is untouched.
// Load it after race3.js.
{const add=[['Career','race4','More race tracks','On by default. The speedway offers five circuits of different shapes (oval, triangle, L, city circuit, clover) and keeps a best lap for each. Off: the oval only.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const RT_W=340;                                   // width of the racing surface (the same as the big oval's)
const RT_BOX={x:4700,y:350,w:4100,h:2100};        // every circuit fits in the big oval's spot on the map (only one race runs at a time)
// ---------- building a closed centre line ----------
// a polygon with rounded corners: V = corners in driving order, R = the radius of each corner
function rtRound(V,R){const pts=[],n=V.length;let first=0;
 for(let i=0;i<n;i++){const P=V[(i+n-1)%n],C=V[i],N=V[(i+1)%n];let ux=P[0]-C[0],uy=P[1]-C[1],vx=N[0]-C[0],vy=N[1]-C[1];const lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);ux/=lu;uy/=lu;vx/=lv;vy/=lv;
  const th=Math.acos(clamp(ux*vx+uy*vy,-1,1));let r=R[i],t=r/Math.tan(th/2);const lim=Math.min(lu,lv)*.48;if(t>lim){t=lim;r=t*Math.tan(th/2)}
  const A=[C[0]+ux*t,C[1]+uy*t],B=[C[0]+vx*t,C[1]+vy*t],bx=ux+vx,by=uy+vy,bl=Math.hypot(bx,by)||1,d=r/Math.sin(th/2),cx=C[0]+bx/bl*d,cy=C[1]+by/bl*d;
  let a0=Math.atan2(A[1]-cy,A[0]-cx),a1=Math.atan2(B[1]-cy,B[0]-cx),da=a1-a0;da=Math.atan2(Math.sin(da),Math.cos(da));const m=Math.max(2,Math.ceil(Math.abs(da)*r/14));
  for(let k=0;k<=m;k++){const a=a0+da*k/m;pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r])}if(i==0)first=m}
 return pts.slice(first).concat(pts.slice(0,first))}      // starts where the first corner ends, so the first straight is at the start
// equal steps along a closed line
function rtResample(pts,ds){const n=pts.length,cum=[0];for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
 const L=cum[n],N=Math.max(40,Math.round(L/ds)),out=[];let j=0;for(let k=0;k<N;k++){const s=L*k/N;while(cum[j+1]<s&&j<n-1)j++;const a=pts[j],b=pts[(j+1)%n],f=(s-cum[j])/((cum[j+1]-cum[j])||1);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}return out}
// a finished track: positions, headings, how curved, where the start line is
function rtMake(def){let pts=def.shape=='clover'?(()=>{const o=[];for(let i=0;i<2400;i++){const t=i/2400*Math.PI*2,r=def.r0+def.r1*Math.cos(3*t);o.push([def.ax*r*Math.cos(t),def.ay*r*Math.sin(t)])}return o})():rtRound(def.V,def.R);
 pts=rtResample(pts,24);const N0=pts.length;
 // turn it so the start line (700 units along the first straight) points right, then centre it in the box (scaled down if it does not fit)
 const s0i=Math.round(700/(rtLen(pts)/N0)),a=pts[s0i],b=pts[(s0i+1)%N0],h0=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(-h0),s=Math.sin(-h0);let q=pts.map(p=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c]);
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;q.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
 const mg=RT_W/2+130,k=Math.min(1,(RT_BOX.w-2*mg)/(x1-x0),(RT_BOX.h-2*mg)/(y1-y0)),cx=(x0+x1)/2,cy=(y0+y1)/2,BX=RT_BOX.x+RT_BOX.w/2,BY=RT_BOX.y+RT_BOX.h/2;
 q=q.map(p=>[BX+(p[0]-cx)*k,BY+(p[1]-cy)*k]);const N=q.length,L=rtLen(q),ds=L/N,px=q.map(p=>p[0]),py=q.map(p=>p[1]),hx=[],hy=[],hd=[];
 for(let i=0;i<N;i++){const j=(i+1)%N,dx=px[j]-px[i],dy=py[j]-py[i],m=Math.hypot(dx,dy)||1;hx.push(dx/m);hy.push(dy/m);hd.push(Math.atan2(dy,dx))}
 // bends: where the heading changes by more than about .3 radian over roughly 300 units
 const span=Math.max(1,Math.round(150/ds)),cf=[];for(let i=0;i<N;i++){let da=hd[(i+span)%N]-hd[((i-span)%N+N)%N];da=Math.atan2(Math.sin(da),Math.cos(da));cf.push(Math.abs(da)>.3)}
 // the tightest bend (radius of curvature)
 let rmin=1e9;for(let i=0;i<N;i++){let da=hd[(i+3)%N]-hd[i];da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)>1e-4)rmin=Math.min(rmin,3*ds/Math.abs(da))}
 return{key:def.key,n:def.n,d:def.d,N,L,ds,px,py,hx,hy,hd,cf,k,rmin,s0:700,Rc:clamp(def.cr||rmin,160,900),box:{x:RT_BOX.x,y:RT_BOX.y,w:RT_BOX.w,h:RT_BOX.h,cx:BX,cy:BY}}}
function rtLen(p){let L=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];L+=Math.hypot(b[0]-a[0],b[1]-a[1])}return L}
// ---------- the circuits ----------
// the first corner listed is where the first straight starts: the car drives from corner 0 toward corner 1 on the start straight
const RT_DEF=[
 {key:'tri',n:'Coastal Triangle',d:'A rounded triangle: three long edges and three medium corners.',
  V:[[-1750,-800],[1750,-800],[0,850]],R:[460,460,520],begin:0,cr:460},
 {key:'ell',n:'Lakeview L',d:'An L-shaped circuit with a tight inside corner at the bottom of the hill and long straights.',
  V:[[-1700,-780],[1700,-780],[1700,40],[100,40],[100,790],[-1700,790]],R:[360,360,320,280,360,360],begin:0,cr:320},
 {key:'city',n:'Downtown Circuit',d:'A street circuit: tight corners, short straights and a double hairpin-style kink at the end of the main straight.',
  V:[[-1500,-760],[1100,-760],[1700,-420],[1700,60],[950,60],[600,500],[-200,800],[-1000,800],[-1150,330],[-1750,330]],R:[250,240,250,230,230,240,260,230,240,250],begin:0,cr:240},
 {key:'clv',n:'Clover Loop',d:'A flowing three-lobed loop with no straights: the whole lap is bends.',
  shape:'clover',r0:560,r1:100,ax:2.0,ay:1.3,startAt:0,cr:300}];
const RT={on:false,cur:null,tracks:{}};
RT_DEF.forEach(def=>{try{const t=rtMake(def);RT.tracks[def.key]=t}catch(e){console.error('race track '+def.key,e)}});
// ---------- asking the geometry questions ----------
// the nearest point on the centre line: its distance round the lap (s) and how far to the left of the driving direction you are (lat)
function rtNear(T,x,y){const N=T.N,px=T.px,py=T.py;let bi=0,bd=1e18;for(let i=0;i<N;i++){const dx=x-px[i],dy=y-py[i],d=dx*dx+dy*dy;if(d<bd){bd=d;bi=i}}
 let best=null;for(const i of[(bi+N-1)%N,bi]){const j=(i+1)%N,ax=px[i],ay=py[i],bx=px[j]-ax,by=py[j]-ay,l2=bx*bx+by*by||1,f=clamp(((x-ax)*bx+(y-ay)*by)/l2,0,1),cx=ax+bx*f,cy=ay+by*f,d=(x-cx)*(x-cx)+(y-cy)*(y-cy);
  if(!best||d<best.d2)best={d2:d,i,f,cx,cy}}
 const i=best.i,nx=T.hy[i],ny=-T.hx[i];return{s:(i+best.f)*T.ds,lat:(x-best.cx)*nx+(y-best.cy)*ny,cx:best.cx,cy:best.cy,i}}
const _rcD=rcD,_rcS=rcS,_rcPt=rcPt,_rcCurve=rcCurve,_rcKeep=rcKeep;
rcD=function(x,y){const T=RT.on&&RT.cur;if(!T)return _rcD(x,y);return SPW.Rm+rtNear(T,x,y).lat};
rcS=function(x,y){const T=RT.on&&RT.cur;if(!T)return _rcS(x,y);return rtNear(T,x,y).s};
rcPt=function(s,off){const T=RT.on&&RT.cur;if(!T)return _rcPt(s,off);const N=T.N;s=((s%T.L)+T.L)%T.L;const f=s/T.ds,i=Math.floor(f)%N,j=(i+1)%N,u=f-Math.floor(f),nx=T.hy[i],ny=-T.hx[i],o=off||0;
 return[T.px[i]+(T.px[j]-T.px[i])*u+nx*o,T.py[i]+(T.py[j]-T.py[i])*u+ny*o,T.hd[i]]};
rcCurve=function(s){const T=RT.on&&RT.cur;if(!T)return _rcCurve(s);s=((s%T.L)+T.L)%T.L;return T.cf[Math.floor(s/T.ds)%T.N]};
rcKeep=function(o){const T=RT.on&&RT.cur;if(!T)return _rcKeep(o);const n=rtNear(T,o.x,o.y),m=RT_W/2-20;if(Math.abs(n.lat)>m){const l=clamp(n.lat,-m,m),nx=T.hy[n.i],ny=-T.hx[n.i];o.x=n.cx+nx*l;o.y=n.cy+ny*l;o.v*=.97}};
// ---------- drawing a circuit (once, for the race) ----------
function rtDraw(g){const T=RT.cur,{x,y,w,h}=T.box,sd={v:7},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,F=(c,a,b,ww,hh)=>{g.fillStyle=c;g.fillRect(a,b,ww,hh)},N=T.N;
 const off=(i,o)=>[T.px[i]+T.hy[i]*o,T.py[i]-T.hx[i]*o],line=(o,from,to)=>{g.beginPath();for(let k=from;k<=to;k++){const p=off(((k%N)+N)%N,o);k==from?g.moveTo(p[0],p[1]):g.lineTo(p[0],p[1])}};
 F('#00000050',x+10,y+12,w,h);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();F('#4f9a43',x,y,w,h);
 // grass: lighter and darker patches, and trees well away from the track
 for(let i=0;i<500;i++){const px=x+r()*w,py=y+r()*h;g.fillStyle=r()<.5?'#559f48':'#4a9040';g.beginPath();g.ellipse(px,py,40+r()*90,24+r()*50,r()*3,0,7);g.fill()}
 for(let i=0;i<900;i++){const px=x+30+r()*(w-60),py=y+30+r()*(h-60),n=rtNear(T,px,py);if(Math.abs(n.lat)<RT_W/2+190)continue;F('#00000030',px-4,py+7,18,5);g.fillStyle=r()<.5?'#2f7d32':'#3b8f3f';g.beginPath();g.arc(px+4,py+2,10+r()*6,0,7);g.fill()}
 g.strokeStyle='#374151';g.lineWidth=8;g.strokeRect(x+4,y+4,w-8,h-8);
 g.lineJoin='round';g.lineCap='round';
 // grandstands along both sides of the start straight, full of people
 const cols=['#ef4444','#f59e0b','#22c55e','#3b82f6','#a855f7','#f8fafc','#111827','#ec4899','#14b8a6','#facc15'],sk=['#f1c27d','#e0ac69','#c68642','#8d5524','#5c3a1e','#ffdbac'],a0=Math.round((T.s0-650)/T.ds),a1=Math.round((T.s0+650)/T.ds);
 [1,-1].forEach(sg=>{line(sg*(RT_W/2+235),a0,a1);g.strokeStyle='#6b7280';g.lineWidth=230;g.stroke();line(sg*(RT_W/2+235),a0,a1);g.strokeStyle='#9ca3af';g.lineWidth=3;g.setLineDash&&g.setLineDash([2,60]);g.stroke();g.setLineDash&&g.setLineDash([])});
 for(let i=0;i<5200;i++){const i2=a0+Math.floor(r()*(a1-a0)),sg=r()<.5?1:-1,o=sg*(RT_W/2+130+r()*210),p=off(((i2%N)+N)%N,o);g.fillStyle=cols[(r()*cols.length)|0];g.fillRect(p[0]-3,p[1]-2,6,5);g.fillStyle=sk[(r()*sk.length)|0];g.fillRect(p[0]-1.5,p[1]-4.5,3,3)}
 // runoff, the track, its edges and the kerbs on the bends
 line(0,0,N);g.closePath();g.strokeStyle='#8b8f96';g.lineWidth=RT_W+80;g.stroke();
 line(0,0,N);g.closePath();g.strokeStyle='#2f3338';g.lineWidth=RT_W;g.stroke();
 for(let i=0;i<1700;i++){const s=r()*T.L,p=rcPt(s,(r()-.5)*(RT_W-20));F('#363a40',p[0],p[1],3,2)}
 for(let i=0;i<N;i++){if(!T.cf[i])continue;[1,-1].forEach(sg=>{const p=off(i,sg*(RT_W/2-5)),q=off((i+1)%N,sg*(RT_W/2-5));g.strokeStyle=(i>>1)%2?'#f8fafc':'#dc2626';g.lineWidth=8;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()})}
 [1,-1].forEach(sg=>{line(sg*RT_W/2,0,N);g.closePath();g.strokeStyle='#e5e7eb';g.lineWidth=4;g.stroke()});
 line(0,0,N);g.closePath();g.strokeStyle='#f8fafc55';g.lineWidth=2;g.setLineDash&&g.setLineDash([26,26]);g.stroke();g.setLineDash&&g.setLineDash([]);
 // start / finish line and the grid boxes (the start is on a straight heading right)
 const sp=rcPt(T.s0,0);for(let i=0;i<10;i++)for(let j=0;j<2;j++)F((i+j)%2?'#f8fafc':'#111827',sp[0]-6+j*6,sp[1]-RT_W/2+i*RT_W/10,6,RT_W/10);
 for(let k=0;k<6;k++){const p=rcPt(T.s0-70-Math.floor(k/2)*80,(k%2?1:-1)*36);g.strokeStyle='#f8fafcaa';g.lineWidth=2;g.strokeRect(p[0]-26,p[1]-16,52,32)}
 // the name on the grass, big and faint, inside the circuit's widest open patch
 g.fillStyle='#ffffff30';g.font='900 78px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';
 let bx=T.box.cx,by=T.box.cy,bd=-1;for(let i=0;i<60;i++){const px=x+300+r()*(w-600),py=y+300+r()*(h-600),d=Math.abs(rtNear(T,px,py).lat);if(d>bd){bd=d;bx=px;by=py}}
 g.fillText(T.n.toUpperCase(),bx,by);g.restore()}
// ---------- running a race on it ----------
// puts the chosen circuit into the big track's numbers; the oval just restores them
const RT_OVAL=Object.assign({},RC2.big||{});
function rtSelect(key){const T=RT.tracks[key],B=RC2.big;if(!B)return;
 if(!T||!feat('race4')){RT.on=false;RT.cur=null;Object.assign(B,RT_OVAL);RC2.draw=null;if(RC2.reset)RC2.reset();RC2.unstick=null;return}
 RT.cur=T;RT.on=true;const Rm=T.Rc;Object.assign(B,{x:T.box.x,y:T.box.y,w:T.box.w,h:T.box.h,cx:T.box.cx,cy:T.box.cy,Ls:0,Rm,Ro:Rm+RT_W/2,Ri:Rm-RT_W/2,L:T.L,s0:T.s0});
 RC2.draw=rtDraw;if(RC2.reset)RC2.reset();
 RC2.unstick=C=>{if(!RT.on||!RT.cur)return false;const T2=RT.cur;let n=rtNear(T2,C.x,C.y);
  for(let i=0;i<90&&!hdCarFree(C.x,C.y,C.a);i++){const dx=n.cx-C.x,dy=n.cy-C.y,m=Math.hypot(dx,dy)||1;C.x+=dx/m*Math.min(4,m);C.y+=dy/m*Math.min(4,m);n=rtNear(T2,C.x,C.y)}
  {const t=T2.hd[n.i],da=Math.atan2(Math.sin(C.a-t),Math.cos(C.a-t));C.a=Math.abs(da)>Math.PI*.7?t+Math.PI:t}
  for(let i=0;i<90&&!hdCarFree(C.x,C.y,C.a);i++){const p=rcPt(rtNear(T2,C.x,C.y).s,0);C.x+=(p[0]-C.x)*.15;C.y+=(p[1]-C.y)*.15}
  C.slip=0;if(HD.drive){HD.me.x=C.x;HD.me.y=C.y;HD.me.a=C.a}return true}}
const rtKey=()=>{const h=HDS();return feat('race4')&&h.rtrack&&(h.rtrack=='oval'||RT.tracks[h.rtrack])?h.rtrack:'oval'};
{const _go=rcGo;rcGo=function(...a){try{rtSelect(rtKey())}catch(e){console.error(e)}
  return _go.apply(this,a)}}
// the best lap is kept for each track
{const _fin=rcFinish;rcFinish=function(...a){const Q=HD&&HD.rc,key=RT.on&&RT.cur?RT.cur.key:'oval';let s=null,keep;
  try{if(Q){s=RCS()[Q.e.k];keep=s.best;s.bt=s.bt&&typeof s.bt=='object'?s.bt:{};s.best=s.bt[key]||(key=='oval'?keep:0)}}catch(e){}
  try{return _fin.apply(this,a)}finally{try{if(s){s.bt[key]=s.best;s.best=key=='oval'?s.best:keep}RT.on=false}catch(e){}}}}
// the events page: pick the track
function rcTrack(k){const h=HDS();h.rtrack=k;save();rcMenu()}
{const _rm=rcMenu;rcMenu=function(note,...a){const r=_rm.call(this,note,...a);try{if(!feat('race4')||!HD)return r;const body=document.querySelector('#hdpan .hdpb');if(!body)return r;const cur=rtKey();
  const row=(k,n,d)=>hdRow(`${n}${cur==k?' <span class="good small">· your track</span>':''}`,d,'',cur==k?'<span class="good">Selected</span>':hdBtn(`rcTrack('${k}')`,'Pick'),cur==k?'own':'');
  const RS=RCS();const bests=k=>RACES.map(e=>{const s=RS[e.k],b=k=='oval'?s.best:(s.bt&&s.bt[k]);return b?rcT(b):''}).filter(Boolean);
  const list=[['oval','Lakeside Oval','The original: long straights and wide, fast corners.']].concat(RT_DEF.filter(d=>RT.tracks[d.key]).map(d=>[d.key,d.n,d.d])).map(([k,n,d])=>row(k,n,d+(bests(k).length?` Best lap ${bests(k).sort()[0]}.`:'')));
  const evs=[...body.children].find(c=>c.tagName=='H3'&&/Events/.test(c.textContent));const html=`<h3>Track</h3>${list.join('')}`;if(evs)evs.insertAdjacentHTML('beforebegin',html);else body.insertAdjacentHTML('beforeend',html)}catch(e){console.error(e)}return r}}
