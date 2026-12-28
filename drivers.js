'use strict';
// The other drivers of the Neighborhood. Every street is cut into lanes, every crossing into the paths a car can take
// through it (straight on, left, right, round the roundabout), and each driver picks a way at every crossing. They
//  - keep to the speed limit, slow down for bends, and keep their distance
//  - stop at red (and at yellow, when they still can), turn left only when nobody comes the other way
//  - stop at stop signs: whoever came first goes first, and side streets wait for a gap
//  - give way to cars already in the roundabout, and to people on a crosswalk
//  - never drive into a crossing they can't get out of
//  - go around a car that's parked in their lane (or you, if you just stand there), once the other side is free
//  - pull over to the right and stop for a police car with its lights on, then carry on when it's gone
// The map is far too big to fill, so the cars stay round you: one that's left far behind comes back on a street ahead
// (drStream).
// Traffic lights and stop signs only count while the 'trules' switch is on (trules.js); without them everybody treats a
// crossing as an all-way stop. rdRoute() finds the way along the streets for the police and the tow truck.
// What a car looks like, and hitting one, is in traffic.js. Load this after hwy.js and before brains.js and police.js.
const DRC={n:100,n0:70,far:2350,new0:1250,new1:2050,max:.25,acc:170,brake:290,lat:250,room:12,time:.72,ev:340};     // cars (n0: with 'Busy city' off); a car further away than `far` comes back between new0 and new1 from you; at most `max` cars for every place on the street; speeding up and braking; grip in bends; room and seconds to the car in front; how far off they hear a siren (further when it comes fast)
const DRV={lanes:[],used:[],inn:[],ev:[],obj:[],t:0};
const drV=mph=>mph*6;                                 // mph -> map units a second (see hdMph)
// ---------- the lanes ----------
function drLane(p,mph,o){const L=rdLine(p,Object.assign({k:'seg',mph,nx:[],c:[],id:DRV.lanes.length},o||{}));DRV.lanes.push(L);
 // the speed for every 20 units: the limit, less in a bend, and early enough to brake for it
 const n=Math.max(2,Math.ceil(L.len/20)+1),v=[];for(let i=0;i<n;i++)v.push(Math.min(drV(mph),Math.sqrt(DRC.lat*rdRad(L,Math.min(L.len,i*20)))));
 for(let i=n-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]*v[i+1]+2*200*20));L.v=v;return L}
const drCap=(L,s)=>L.v[clamp(Math.round(s/20),0,L.v.length-1)];
{ // the highways: two lanes each way
 const H1=typeof HWY!='undefined'?HWY[0]:null,H9=typeof HWY!='undefined'?HWY[1]:null,hl=(H,a,b,n,sd,o)=>drLane(hwLanePts(H,a,b,n,sd),65,Object.assign({hw:n,H},o||{})),
  pair=(H,a,b,sd,o)=>{const x=hl(H,a,b,1,sd,o),y=hl(H,a,b,2,sd,o);x.par=y;y.par=x;return[x,y]};
 const w={};if(H1){w.h1e=pair(H1,0,H1.L,1);w.h1w=pair(H1,H1.L,0,-1);w.h9e=pair(H9,0,H9.L,1);w.h9w=pair(H9,H9.L,0,-1)}
 // the streets, from crossing to crossing, one lane each way
 const arm=(q,g)=>Object.values(q.I.arm).find(A=>A.R.x.includes(q)&&A.g==g);
 RDS.forEach(R=>{const st=[null].concat(R.x,null),L=st.length;for(let i=1;i<L;i++){const a=st[i-1],b=st[i],A=a&&arm(a,1),B=b&&arm(b,-1);if(a&&!A||b&&!B)continue;const s0=a?a.s+A.b:0,s1=b?b.s-B.b:R.len;if(s1-s0<4)continue;
   if(!a&&R.k!='coast'&&R.p[0][0]>0&&R.p[0][1]>(R.ct&&typeof GC_Y0!='undefined'?GC_Y0:0))continue;                                       // this end is a crossing already
   const e=!a&&!b,f=drLane(rdOff(R,s0,s1,R.hw/2).p,R.mph,{R}),r=drLane(rdOff(R,s1,s0,R.hw/2).p,R.mph,{R});if(e)continue;
   if(b){f.I=b.I;f.A=B;B.in=f;B.out=r}if(a){r.I=a.I;r.A=A;A.in=r;A.out=f}
   if(!a){if(R.k=='coast'&&w.h9e){w.h9e.forEach(q=>{q.nx=[f];q.mg=q.par});r.nx=w.h9w.slice()}else{f.in=1;r.out=1}}
   if(!b){const j=R.k=='main'?[w.h1e,w.h1w]:R.k=='south'?[w.h1w,w.h1e]:R.k=='lake'?[w.h9e,w.h9w]:null;if(j&&j[0]){f.nx=j[0].slice();j[1].forEach(q=>{q.nx=[r];q.mg=q.par})}else{f.out=1;r.in=1}}}});
 if(w.h9e&&!RDK.coast)w.h9e.forEach(q=>q.out=1)}
// ---------- the paths through a crossing ----------
const drU=(A,inn)=>{const[x,y]=RD_DIR[A.d];return inn?[-x,-y]:[x,y]};
function drTurn(P,u,X,v,D1,D2,Q){const p=[P],a=[X[0]-u[0]*D1,X[1]-u[1]*D1],b=[X[0]+v[0]*D2,X[1]+v[1]*D2],c=[a[0]+v[0]*D2,a[1]+v[1]*D2];if(Math.hypot(a[0]-P[0],a[1]-P[1])>2)p.push(a);
 for(let i=1;i<12;i++){const t=i/12*Math.PI/2;p.push([c[0]+u[0]*D1*Math.sin(t)-v[0]*D2*Math.cos(t),c[1]+u[1]*D1*Math.sin(t)-v[1]*D2*Math.cos(t)])}
 if(Math.hypot(b[0]-Q[0],b[1]-Q[1])>2)p.push(b);p.push(Q);return p}
function drBez(a,u,b,v,k,n){const o=[],c=[a[0]+u[0]*k,a[1]+u[1]*k],d=[b[0]-v[0]*k,b[1]-v[1]*k];for(let i=0;i<=n;i++){const t=i/n,q=1-t;o.push([0,1].map(j=>q*q*q*a[j]+3*q*q*t*c[j]+3*q*t*t*d[j]+t*t*t*b[j]))}return o}
// from where to where along each two paths meet. In the roundabout they can meet twice
function drCf(I){I.con.forEach(a=>Object.defineProperty(a,'cf',{value:new Map(),configurable:true}));I.con.forEach(a=>{const S=[];for(let s=0;s<=a.len;s+=6)S.push(rdAt(a,s));I.con.forEach(b=>{if(a===b)return;const out=[];let f=null,gap=0;for(let t=0;t<=b.len;t+=6){const q=rdAt(b,t);let hit=0;S.forEach((p,i)=>{const c=Math.cos(p[2]-q[2]);if(Math.hypot(p[0]-q[0],p[1]-q[1])>=(c>.7?25:37))return;if(f&&Math.abs(i*6-(f.a0+f.a1)/2)>(f.a1-f.a0)/2+40&&I.k=='round')return;hit=1;if(!f){f={a0:1e9,a1:-1,b0:t,b1:t,n:0,m:0};out.push(f)}f.n++;if(c>.7)f.m++;f.a0=Math.min(f.a0,i*6);f.a1=Math.max(f.a1,i*6);f.b1=t});if(hit)gap=0;else if(f&&++gap>2)f=null}
   out.forEach(q=>q.same=q.m>q.n*.6?1:0);if(out.length)a.cf.set(b,out)})});}
RD_X.forEach(I=>{const arms=Object.values(I.arm).filter(A=>A.in&&A.out);I.con=[];I.inn=[];
 arms.forEach(A=>arms.forEach(B=>{if(A===B)return;const u=drU(A,1),v=drU(B,0),P=A.in.p[A.in.p.length-1],Q=B.out.p[0],cr=u[0]*v[1]-u[1]*v[0],turn=Math.abs(cr)<.5?'S':cr>0?'R':'L';let p;
  if(I.k=='round'){const rr=(RD_RB.r+RD_RB.isl+9)/2,ta=Math.atan2(-u[1],-u[0]),tb=Math.atan2(v[1],v[0]),dl=.72;let a0=ta-dl,a1=tb+dl;while(a1>a0-.05)a1-=2*Math.PI;while(a1<a0-2*Math.PI)a1+=2*Math.PI;
   const pt=a=>[I.x+Math.cos(a)*rr,I.y+Math.sin(a)*rr],tn=a=>[Math.sin(a),-Math.cos(a)],o=turn=='R'?a0-a1<.05||a0-a1>5:0;
   if(o)p=drBez(P,u,Q,v,52,14);else{p=drBez(P,u,pt(a0),tn(a0),30,8);const n=Math.max(1,Math.ceil((a0-a1)/.12));for(let i=1;i<n;i++)p.push(pt(a0+(a1-a0)*i/n));p=p.concat(drBez(pt(a1),tn(a1),Q,v,30,8))}}
  else if(turn=='S')p=Math.abs((Q[0]-P[0])*u[1]-(Q[1]-P[1])*u[0])<.5?[P,Q]:drBez(P,u,Q,v,60,12);
  else{const f=(Q[0]-P[0])*u[0]+(Q[1]-P[1])*u[1],g=(Q[0]-P[0])*v[0]+(Q[1]-P[1])*v[1],X=[P[0]+u[0]*f,P[1]+u[1]*f],ra=turn=='R'?RD_CR+B.hw/2:f-9,rb=turn=='R'?RD_CR+A.hw/2:g-9;p=drTurn(P,u,X,v,Math.min(ra,f-1),Math.min(rb,g-1),Q)}
  const C=drLane(p,Math.min(A.R.mph,B.R.mph)+(turn=='S'?0:5),{k:'con',I,A,B,turn,from:A.in});C.nx=[B.out];A.in.nx.push(C);I.con.push(C)}));
 // which paths get in each other's way (worked out when the first car needs it)
 I.con.forEach(a=>Object.defineProperty(a,'cf',{configurable:true,get(){drCf(I);return a.cf}}));
 // who a driver on this path gives way to while the others are still on their way
 I.con.forEach(a=>{a.pri=arms.filter(B=>{if(B===a.A||I.k=='all'||I.k=='round')return false;const opp=RD_DIR[B.d][0]==-RD_DIR[a.A.d][0]&&RD_DIR[B.d][1]==-RD_DIR[a.A.d][1];return I.k=='side'&&a.A.ctl=='stop'?!B.ctl:a.turn=='L'&&opp}).map(B=>B.in)})});
DRV.lanes.forEach(L=>{L.seg=L.k=='seg'});
// two crossings close together: the piece of street between them is too short to wait on. `fr`: the paths that lead onto it
DRV.lanes.forEach(L=>{L.sh=L.seg&&L.A&&L.len<60?1:0;if(L.sh)L.fr=DRV.lanes.filter(q=>!q.seg&&q.nx[0]===L)});
const DR_SEG=DRV.lanes.filter(L=>L.seg),DR_IN=DR_SEG.filter(L=>L.in);
// ---------- finding the way along the streets (police, tow truck) ----------
const DR_NET=(()=>{const L=RDS.map(R=>({R,hw:R.hw,x:R.x.map(q=>({n:q.I,s:q.s}))})),E={};['main','south','lake'].forEach(k=>{E[k]={};L[RDS.indexOf(RDK[k])].x.push({n:E[k],s:RDK[k].len})});if(RDK.coast){E.coast={};L[RDS.indexOf(RDK.coast)].x.push({n:E.coast,s:0})}
 if(typeof HWY!='undefined')HWY.forEach(H=>{const p=[];for(let s=0;;s+=30){const q=hwAt(H,Math.min(s,H.L));p.push([q[0],q[1]]);if(s>=H.L)break}const R=rdLine(p,{k:H.k,hw:HW_FULL,H});L.push({R,hw:HW_FULL,x:H.k=='h1'?[{n:E.main,s:0},{n:E.south,s:R.len}]:[{n:E.lake,s:0}].concat(E.coast?[{n:E.coast,s:R.len}]:[])})});return L})();
function rdNear(x,y){let b=null;DR_NET.forEach(N=>{const p=rdProj(N.R,x,y),d=Math.max(0,p.d-N.hw);if(!b||d<b.d-.01||d<b.d+.01&&p.d<b.p.d)b={N,p,d}});return b}
// the way from a to b ([x, y] each) as points, keeping `off` right of the middle of the street (on a highway: in a lane)
function rdRoute(a,b,off,o){const A=rdNear(a[0],a[1]),B=rdNear(b[0],b[1]),D=new Map(),via=new Map(),done=new Set(),S={},T={},go=(u,v,w,N,s0,s1)=>{const d=D.get(u)+w;if(!(D.get(v)<=d)){D.set(v,d);via.set(v,{u,N,s0,s1})}};D.set(S,0);
 const at=N=>N.x.concat(N===B.N?[{n:T,s:B.p.s}]:[]);
 for(;;){let u=null,m=1e12;D.forEach((d,k)=>{if(!done.has(k)&&d<m){m=d;u=k}});if(!u||u===T)break;done.add(u);
  if(u===S)at(A.N).forEach(q=>go(u,q.n,Math.abs(q.s-A.p.s),A.N,A.p.s,q.s));else DR_NET.forEach(N=>N.x.forEach(p=>{if(p.n===u)at(N).forEach(q=>{if(q!==p&&q.n!==u)go(u,q.n,Math.abs(q.s-p.s),N,p.s,q.s)})}))}
 const seg=[];for(let u=T;via.has(u);u=via.get(u).u)seg.unshift(via.get(u));const P=[];
 seg.forEach((q,i)=>{const L=Math.abs(q.s1-q.s0),g=Math.sign(q.s1-q.s0),cut=k=>{const n=seg[k];return n&&n.N!==q.N&&n.N.R.H===undefined&&q.N.R.H===undefined?Math.min(q.N.hw+30,L*.45):0};if(L<2)return;const r=rdOff(q.N.R,q.s0+g*cut(i-1),q.s1-g*cut(i+1),q.N.R.H?57:off==null?q.N.hw/2:off).p;
  // round the island, not over it
  const l=P[P.length-1],f=r[0];if(l){const m=[(l[0]+f[0])/2,(l[1]+f[1])/2],R0=RD_RB,rr=88;if(Math.hypot(l[0]-R0.x,l[1]-R0.y)<200&&Math.hypot(f[0]-R0.x,f[1]-R0.y)<200)drRing(P,l,f,rr)}r.forEach(p=>P.push(p))});
 // a street that runs straight through the roundabout still goes round it
 const O=[];P.forEach((p,i)=>{const q=P[i-1];if(q&&Math.hypot(q[0]-RD_RB.x,q[1]-RD_RB.y)>84&&Math.hypot(p[0]-RD_RB.x,p[1]-RD_RB.y)>84){const dx=p[0]-q[0],dy=p[1]-q[1],l=Math.hypot(dx,dy)||1,u=((RD_RB.x-q[0])*dx+(RD_RB.y-q[1])*dy)/l;if(u>0&&u<l&&Math.abs((RD_RB.x-q[0])*dy-(RD_RB.y-q[1])*dx)/l<78){const k=x=>[q[0]+dx/l*x,q[1]+dy/l*x],e=Math.max(0,u-118),f=Math.min(l,u+118);O.push(k(e));drRing(O,k(e),k(f),88);O.push(k(f))}}O.push(p)});
 const F=[a.slice()].concat(O.filter(p=>Math.hypot(p[0]-RD_RB.x,p[1]-RD_RB.y)>70),[b.slice()]);if(o)o.len=D.get(T);return F}
// points round the roundabout, the way the traffic goes
function drRing(P,a,b,r){const c=RD_RB;let t0=Math.atan2(a[1]-c.y,a[0]-c.x)-.5,t1=Math.atan2(b[1]-c.y,b[0]-c.x)+.5;while(t1>t0+.6)t1-=2*Math.PI;while(t1<t0-2*Math.PI+.6)t1+=2*Math.PI;const n=Math.max(0,Math.ceil((t0-t1)/.35));for(let i=0;i<=n;i++){if(t1>t0)break;const t=t0+(t1-t0)*(n?i/n:0);P.push([c.x+Math.cos(t)*r,c.y+Math.sin(t)*r])}}
// ---------- one driver ----------
// pick the way at the next crossing: mostly straight on. Trucks never turn off, the bus stays on the wide streets
function drPick(t,L){const N=L.nx;if(!N.length)return null;if(N.length==1)return N[0];const w=N.map(n=>n.seg?(t.kind=='semi'?n.hw==2?1:0:n.hw==1?.65:.35):n.turn=='S'&&!(t.kind=='bus'&&n.nx[0].I&&n.nx[0].I.k=='all')?1:t.kind=='semi'||t.kind=='bus'&&(n.nx[0].R.hw<40||n.nx[0].I&&n.nx[0].I.k=='all')?.001:n.turn=='R'?.5:.42);let r=rnd()*w.reduce((a,b)=>a+b,0);for(let i=0;i<N.length;i++){r-=w[i];if(r<=0)return N[i]}return N[0]}
// where it goes next. When a short piece follows the crossing, it decides about the crossing after that too (nn),
// and only goes when both are free, so nobody gets stuck in between
function drGo(t,n){t.nx=n;const S=n&&!n.seg?n.nx[0]:null;t.nn=S&&S.sh?drPick(t,S):null}
const drNx=(t,L)=>L.seg?t.nn&&t.nn.from===L?t.nn:null:L.nx[0];
// how far it is to the start of a path
const drTo=(o,C)=>o.L.len-o.s+(o.L===C.from?0:o.L.seg?o.nx.len+C.from.len:C.from.len);
// give up the right to drive into the crossing (and the one right behind it)
function drOff(t){[t.go,t.go2].forEach(C=>{if(C){const q=C.I.inn,i=q.indexOf(t);if(i>=0)q.splice(i,1)}});t.go=t.go2=null}
// a new car for a lane (no bus on the small streets)
function drNew(i,L,s){let t=tfMake(i,L,s);for(let k=0;k<20&&t.kind=='bus'&&L.R&&(L.R.hw<40||L.I&&L.I.k=='all');k++)t=tfMake(i,L,s);return t}
function drPut(t,L,s){t.L=L;t.pv=null;t.s=s;t.lo=t.loT=0;t.go=t.go2=null;t.arr=0;t.tm=0;t.wait=0;t.yl=0;t.away=0;t.out=0;t.f=t.kind=='bus'?.86:t.kind=='semi'?.88:.9+rnd()*.13;drGo(t,drPick(t,L));t.v=drCap(L,s)*t.f*.8;tfPlace(t);return t}
// a car stands on two points of its path, like on its axles, so long ones swing round a corner the way they should
function drPos(t,s){let L=t.L;if(s<0){const P=t.pv;if(P&&P.len+s>0)return rdAt(P,P.len+s,t.lo);const q=rdAt(L,0,t.lo);return[q[0]+Math.cos(q[2])*s,q[1]+Math.sin(q[2])*s]}if(s>L.len){let n=t.nx,r=s-L.len;while(n&&r>n.len){const m=drNx(t,n);if(!m)break;r-=n.len;n=m}if(n)return rdAt(n,r,t.lo);const q=rdAt(L,L.len,t.lo);return[q[0]+Math.cos(q[2])*(s-L.len),q[1]+Math.sin(q[2])*(s-L.len)]}return rdAt(L,s,t.lo)}
function tfPlace(t){const h=t.len*.32,a=drPos(t,t.s+h),b=drPos(t,t.s-h);t.x=(a[0]+b[0])/2;t.y=(a[1]+b[1])/2;t.a=Math.atan2(a[1]-b[1],a[0]-b[0])+(t.sl||0)}
// ---------- the streets round you stay busy ----------
// every lane as points on a grid, to find a place for a car
const DR_SP=new Map(),drP=()=>typeof gcP=='function'?gcP():HD.me;DR_SEG.forEach(L=>{if(L.len<90)return;for(let s=45;s<L.len-40;s+=110){const p=rdAt(L,s);if(p[0]<0||p[1]<0||p[0]>RD_MW||p[1]>RD_MH)continue;const k=Math.floor(p[0]/400)*100+Math.floor(p[1]/400);(DR_SP.get(k)||DR_SP.set(k,[]).get(k)).push([L,s,p[0],p[1],p[2]])}});
// a free place on a street between R0 and R1 away from P: anywhere round you, but mostly ahead when you're driving fast
function drSpot(P,R0,R1){const fast=Math.abs(P.v||0)>220&&P.a!=null;for(let n=0;n<14;n++){const a=fast&&rnd()<.75?P.a+(rnd()-.5)*2.2:rnd()*6.283,R=R0+rnd()*(R1-R0),L=DR_SP.get(Math.floor((P.x+Math.cos(a)*R)/400)*100+Math.floor((P.y+Math.sin(a)*R)/400));if(!L)continue;const q=L[(rnd()*L.length)|0],l=q[0];if(rnd()>(l.hw?.5:l.R&&l.R.hw<40?.8:1))continue;
  if(Math.hypot(q[2]-P.x,q[3]-P.y)<R0||HD.car&&Math.hypot(q[2]-HD.car.x,q[3]-HD.car.y)<200)continue;
  // not on top of another car, and no more of them than the streets there can take
  let c=0,bad=0;for(const o of HD.tf){if(o.gone)continue;const d=Math.max(Math.abs(o.x-q[2]),Math.abs(o.y-q[3]));if(d<(Math.cos(o.a-q[4])>.3?150:62)){bad=1;break}if(d<600)c++}if(bad||c+1>drRoom(q[2],q[3])*DRC.max)continue;return q}return null}
// how many of those places there are within 600 of here
const DR_RM=new Map();function drRoom(x,y){const i=Math.floor(x/400),j=Math.floor(y/400),k=i*100+j;let n=DR_RM.get(k);if(n==null){n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)n+=(DR_SP.get((i+a)*100+j+b)||[]).length;DR_RM.set(k,n)}return n}
function tfInit(){if(!HD)return;HD.tf=[];if(!tfOn())return;const N=feat('cityLife')?DRC.n:DRC.n0,P=drP();for(let i=0;i<N;i++){const q=drSpot(P,320,DRC.new1);if(q)HD.tf.push(drPut(drNew(i,q[0],q[1]),q[0],q[1]));else HD.tf.push(Object.assign(drNew(i,DR_SEG[0],0),{gone:.5,x:-999,y:-999}))}}
// the same car (or patrol car) somewhere else
function drRe(t,L,s){const cop=t.cop,i=t.i;Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,drNew(i,L,s));if(cop)t.cop=1;drPut(t,L,s)}
// cars that are too far away to matter come back on a street near you. R0: you were just put somewhere else, fill it up
let DR_ST=0;
function drStream(dt,R0){if(!HD.tf||!R0&&((DR_ST-=dt)>0||HD.in||HD.rc))return;DR_ST=.12;const P=drP();if(P.h>700)return;let n=0;HD.tf.forEach(t=>{if(t.sr||t.gone>1e6||!t.gone&&Math.hypot(t.x-P.x,t.y-P.y)<DRC.far||!R0&&n>7)return;const q=drSpot(P,R0||DRC.new0,DRC.new1);if(!q)return;n++;drRe(t,q[0],q[1])})}
// the place `f` ahead of a car, along the way it will take
function drAt(t,f){let L=t.L,s=t.s+f,n=t.nx;while(s>L.len&&n){s-=L.len;L=n;n=drNx(t,L)}const lo=t.lo+clamp(t.loT-t.lo,-f*.42,f*.42);return rdAt(L,s,lo)}
// ---------- right of way ----------
const drCtl=C=>{const A=C&&C.from.A;return!A?'':tlwOn()?A.ctl:A.I.k=='round'?'yield':'stop'};
const drTime=(d,v)=>d<=0?0:(Math.sqrt(v*v+2*DRC.acc*d)-v)/DRC.acc;            // seconds to drive d from speed v, pulling away
// the cars that come down a lane: [car, how far they are from its end, their path there]
function drComing(L){const out=L.c.map(o=>[o,L.len-o.s,o.nx]);if(L.sh)L.fr.forEach(q=>{const add=(o,d)=>out.push([o,d,o.nn&&o.nn.from===L?o.nn:L.nx[0]]);q.c.forEach(o=>add(o,L.len+q.len-o.s));q.from.c.forEach(o=>{if(o.nx===q&&(o.go||!q.A.ctl))add(o,L.len+q.len+q.from.len-o.s)})});return out}
// can this car drive into the crossing on its path C without getting in anybody's way?
function drFree(t,C){const I=C.I,left=drTo(t,C),rd=I.k=='round';let queued=0;
 for(const o of I.inn){if(o===t)continue;const on=o.L.I===I&&!o.L.seg,c=on?o.L:o.go&&o.go.I===I?o.go:o.go2;if(!c)continue;const os=on?o.s:-drTo(o,c);if(c.nx[0]===C.nx[0])queued+=o.len+DRC.room;if(c===C||c.from===C.from)continue;const rear=os-o.len/2;
  for(const q of C.cf.get(c)||[]){if(q.same?rear>q.b0+8:rear>q.b1+3)continue;if(rd&&q.b0-os-o.len/2>36+Math.max(o.v,90)*1.05)continue;t.by=o;return false}}
 for(const L of C.pri)for(const[o,d,p]of drComing(L)){if(d>620||o.go&&o.go.I===I||o.go2&&o.go2.I===I||!p||o===t||o.L===C.from)continue;const q=(C.cf.get(p)||[])[0];if(!q)continue;if(o.held>.6&&o.v<12)continue;
   if(I.k=='light'&&tlwOn()){const st=tlwLight(I,L.A.d);if(st=='r'||st=='y'&&d-o.len/2>o.v*o.v/(2*DRC.brake)+10)continue}
   const mine=drTime(left+(q.same?q.a0+30:q.a1+t.len/2),t.v)+(q.same?1:.5),his=(d+q.b0-o.len/2)/Math.max(o.v+20,130);if(his<mine){t.by=o;return false}}
 // room on the other side
 const S=C.nx[0],E=S.c[0];if(E&&E.v<(rd?25:60)&&E.s-E.len/2<t.len+DRC.room+(rd?0:queued)){t.by=E;return false}
 if(S.sh)for(const p of S.nx)for(const o of p.c)if(o.v<60&&S.len+o.s-o.len/2<t.len+DRC.room+queued){t.by=o;return false}
 // you, or a police car, crossing its path in the next second or so
 for(const o of DRV.obj){if(!o.v||Math.abs(o.v)<40||Math.hypot(o.x-I.x,o.y-I.y)>(rd?150:I.hv+90)+Math.abs(o.v)*1.1)continue;for(const k of[0,.35,.7,1.05,1.4]){const x=o.x+Math.cos(o.a)*o.v*k,y=o.y+Math.sin(o.a)*o.v*k,q=rdProj(C,x,y);if(q.d<34&&q.s>4&&(q.s<C.len-4)){t.by=o;return false}}}
 return true}
// what the sign or light at the end of the lane says: true = drive on
function drMay(t,C,dl){const I=C.I,k=drCtl(C),stop=t.v*t.v/(2*DRC.brake);
 if(k=='light'){const st=tlwLight(I,C.from.A.d);if(st=='r'||st=='y'&&dl>stop+6&&!(C.turn=='L'&&t.v<60&&dl<14))return false;return drFree(t,C)}
 if(k=='stop'){if(!t.arr){if(t.v<7&&dl<20){t.arr=DRV.t;t.tm=0}return false}if(t.tm<.7+(t.i%4)*.12)return false;
  // whoever stopped first goes first (you too, if you got there before them)
  t.ready=0;if(!drFree(t,C))return false;t.ready=1;if(I.k!='side'||!tlwOn()){for(const A of Object.values(I.arm)){const o=A.in&&A.in!==t.L&&A.in.c[A.in.c.length-1];if(o&&o.arr&&o.ready&&!o.go&&o.nx&&C.cf.get(o.nx)&&(o.arr<t.arr||o.arr==t.arr&&o.i<t.i)&&DRV.t-o.arr<20)return false}
   const Y=DRV.you;if(Y&&Y.I===I&&Y.at<t.arr&&Y.t<2.4)return false}
  return true}
 return drFree(t,C)}
// ---------- the step ----------
// everything on the streets that isn't one of these cars: you, your car, wrecks, the tow truck, police, people crossing
const drFoot=()=>!HD.drive&&!HD.boat&&!HD.fly&&!HD.chute;       // are you walking?
function drObjects(){const O=DRV.obj=[],E=DRV.ev=[],car=(o,k,w)=>O.push({x:o.x,y:o.y,a:o.a||0,v:o.v||0,w:w||15,l:32,k,o});
 if(HD.car&&feat('cars'))car(HD.car,HD.drive?'you':'parked');if(drFoot())O.push({x:HD.me.x,y:HD.me.y,a:HD.me.a||0,v:0,w:9,l:9,k:'me',st:rdOn(HD.me.x,HD.me.y)==1});
 if(HD.husk)car(HD.husk,'husk');[HD.tow,HD.towLeave].forEach(T=>{if(T&&T.x!=null&&T.ph!='wait')car({x:T.x,y:T.y,a:T.a,v:T.ph=='hook'?0:160},'tow',18)});(HD.tfX||[]).forEach(o=>car(o,'x',o.w));
 (HD.cops||[]).forEach(c=>{car(c,'cop');if(c.lit!==0)E.push(c)});
 if(typeof BR_ROAD!='undefined'&&(typeof brOn!='function'||brOn()))BR_ROAD.forEach(n=>O.push({x:n.x,y:n.y,a:n.a||0,v:0,w:9,l:9,k:'ped',st:1,mv:n.stop<=0,ax:n.a,o:n}));
 HD.tf.forEach(t=>{if(!t.gone&&t.ov&&Math.abs(t.lo)>6)car(t,'pass')});
 // are you waiting at a crossing too? then it can be your turn
 const C=HD.car,Y=DRV.you;let I=null;if(HD.drive&&C&&Math.abs(C.v)<12)I=RD_X.find(I=>Object.values(I.arm).some(A=>{const[x,y]=RD_DIR[A.d],f=(C.x-I.x)*x+(C.y-I.y)*y,l=Math.abs((C.x-I.x)*y-(C.y-I.y)*x);return f>A.c+10&&f<A.b+60&&l<A.hw&&Math.cos(C.a)*x+Math.sin(C.a)*y<-.6}));
 DRV.you=I?Y&&Y.I===I?Y:{I,at:DRV.t,t:0}:null}
// the closest thing in the way of a car: {g: free room, v: its speed our way, o}
function drBlock(t,look){let near=0;const O=DRV.obj;for(const o of O){const d=Math.abs(o.x-t.x)+Math.abs(o.y-t.y);if(d<look*1.5+90){near=1;break}}if(!near)return null;
 let best=null;const P=[];for(let f=t.len*.3;f<look;f+=15)P.push([f,drAt(t,f)]);
 for(const o of O){if(o.o===t||o.k=='pass'&&Math.cos(o.a-t.a)>.3||Math.abs(o.x-t.x)+Math.abs(o.y-t.y)>look*1.5+90)continue;let m=null,md=1e9;for(const p of P){const d=Math.hypot(o.x-p[1][0],o.y-p[1][1]);if(d<md){md=d;m=p}}if(!m||md>95)continue;const h=m[1][2],c=Math.cos(h),s=Math.sin(h),dx=o.x-m[1][0],dy=o.y-m[1][1],al=dx*c+dy*s,lt=-dx*s+dy*c;if(al<-22&&m[0]<t.len*.35)continue;
  const da=o.a-h,person=o.k=='ped'||o.k=='me',hl=person?9:Math.abs(Math.cos(da))*o.l+Math.abs(Math.sin(da))*o.w,hw=person?9:Math.abs(Math.sin(da))*o.l+Math.abs(Math.cos(da))*o.w;let w=hw+t.wid+3;
  // somebody on the crosswalk: wait for them before they are right in front of you
  if(person&&o.st){const to=o.k=='ped'&&o.mv?-Math.sign(lt)*(-Math.sin(da)*0+Math.sin(o.ax-h))>.3:o.k=='me'&&!t.ov;w=t.wid+(to?44:14)}if(o.k=='me'&&t.ov)w=t.wid+9;
  if(Math.abs(lt)>w)continue;const g=m[0]+al-hl-t.len/2-(person?14:0);if(g<-t.len*.7)continue;const v=person?0:o.v*Math.cos(da);if(!best||g<best.g)best={g,v,o,lt,hw}}
 return best}
// is the other side free, to pass something parked in the way?
function drPass(t,b){const me=b.o.k=='me',need=b.hw+t.wid+(me?2:7),R=t.L.R,hw=R?R.hw/2:22;if(t.L.hw)return 0;const r=b.lt+t.lo+need,l=b.lt+t.lo-need;if(r<=hw-t.wid+(me?25:9))return Math.max(0,r)||.01;    // for you, even a bit over the curb
 if(l<-(hw*2+4)||t.L.seg&&t.L.len-t.s<b.g+190)return 0;for(let f=0;f<b.g+t.len+900;f+=24){const p=drAt(Object.assign({},t,{lo:0,loT:0}),f),x=p[0]+Math.sin(p[2])*hw*2,y=p[1]-Math.cos(p[2])*hw*2;if(HD.tf.some(o=>o!==t&&!o.gone&&Math.hypot(o.x-x,o.y-y)<32&&Math.cos(o.a-p[2])<.3)||f<b.g+260&&DRV.obj.some(o=>o!==b.o&&Math.hypot(o.x-x,o.y-y)<34))return 0}
 return l}
const drT0=t=>HD.tf.filter(o=>o!==t&&!o.gone&&Math.abs(o.x-t.x)+Math.abs(o.y-t.y)<420);
// a police car with its lights on: coming up behind, or towards us?
function drSiren(t){for(const c of DRV.ev){const dx=t.x-c.x,dy=t.y-c.y,d=Math.hypot(dx,dy);if(d>DRC.ev+c.v*.75)continue;const f=(dx*Math.cos(c.a)+dy*Math.sin(c.a))/(d||1);if(c.v<30&&d>150||d>380&&Math.abs(-dx*Math.sin(c.a)+dy*Math.cos(c.a))>300)continue;if(f>-.25||d<120)return c}return null}
function tfStep(dt){if(!HD)return;if(!tfOn()){HD.tf=[];return}if(!HD.tf)tfInit();DRV.t+=dt;drStream(dt);const T=HD.tf;drObjects();if(DRV.you)DRV.you.t+=dt;
 // who is on which lane, front car last; who is in (or already going into) each crossing
 DRV.used.forEach(L=>L.c.length=0);DRV.used.length=0;RD_X.forEach(I=>I.inn.length=0);
 T.forEach(t=>{if(t.gone)return;const L=t.L;if(!L.c.length)DRV.used.push(L);L.c.push(t);if(!L.seg)L.I.inn.push(t);if(t.go)t.go.I.inn.push(t);if(t.go2)t.go2.I.inn.push(t)});DRV.used.forEach(L=>L.c.sort((a,b)=>a.s-b.s));
 T.forEach(t=>{if(t.sayT>0)t.sayT-=dt;if(t.hitC>0)t.hitC-=dt;if(t.stop>0)t.stop-=dt;if(t.ghost>0)t.ghost-=dt;if(t.honk>0)t.honk-=dt;
  if(t.gone){t.gone-=dt;if(t.gone<=0)drBack(t);return}drStep(t,dt)});
 if(HD.tfKO>0)HD.tfKO-=dt}
// a car that left the map comes back at another edge, when nobody is in the way and you aren't looking (if there is no
// edge near you, drStream finds it a place)
function drBack(t){const P=drP(),L=DR_IN[(rnd()*DR_IN.length)|0],p=rdAt(L,20),d=Math.hypot(P.x-p[0],P.y-p[1]);if(d>DRC.far||L.c.some(o=>o.s<170)||HD.tf.some(o=>o!==t&&!o.gone&&o.L===L&&o.s<170)||d<(L.hw?700:420)||HD.tf.filter(o=>!o.gone&&Math.max(Math.abs(o.x-p[0]),Math.abs(o.y-p[1]))<600).length+1>drRoom(p[0],p[1])*DRC.max){t.gone=.5;return}drRe(t,L,10)}
function drStep(t,dt){let L=t.L;const look=t.v*1.75+90,front=t.len/2;let v0=drCap(L,t.s+t.v*.12)*t.f,acc=1e9;
 const A=DRC.acc*(t.kind=='semi'||t.kind=='bus'?.7:1),B=DRC.brake,sq=2*Math.sqrt(A*B),k=x=>x*x,near=(g,v,room,who)=>{const s=room+Math.max(0,t.v*DRC.time+t.v*(t.v-v)/sq),a=-A*k(s/Math.max(g,1.5));if(a<acc){acc=a;t.who=who}},follow=(o,g)=>{if(g>look)return;if(!lead||g<lead.g)lead={g,o};near(g,o.v,DRC.room,o)};let lead=null;t.who=null;
 t.held=t.v<12?(t.held||0)+dt:0;if(t.tm!=null&&t.arr)t.tm+=dt;
 // --- the cars in front: this lane, then the lanes it will drive onto
 if(!(t.ghost>0)){const c=L.c,i=c.indexOf(t);let o=null;for(let q=i+1;q<c.length;q++)if(!c[q].ov||Math.abs(c[q].lo-t.lo)<c[q].wid+t.wid){o=c[q];break}if(o)follow(o,o.s-t.s-(o.len+t.len)/2);
  let d=L.len-t.s,n=t.nx;while(!o&&n&&d<look){o=n.c[0]||null;if(o)follow(o,d+o.s-(o.len+t.len)/2);d+=n.len;n=drNx(t,n)}
  // cars on another path through the same crossing that has already joined (or not yet left) this one
  const C=L.seg?t.nx&&!t.nx.seg?t.nx:null:L,off=L.seg?L.len-t.s:-t.s;if(C)for(const o of C.I.inn){if(o===t||o.L===C||o.L.seg||L.seg&&!t.go&&o.L.from!==C.from)continue;for(const q of C.cf.get(o.L)||[]){const os=o.s;if(os<q.b0-2||os-o.len/2>q.b1)continue;
   if(q.same){const at=q.a0+(os-q.b0)*(q.a1-q.a0)/Math.max(1,q.b1-q.b0),g=off+at-(o.len+t.len)/2;if(off+at>4&&(g>-t.len*.5))follow(o,Math.max(1,g))}
   else if(off+q.a0>front*.4&&os<q.b1+o.len/2)near(Math.max(1,off+q.a0-front-4),0,4,o)}}
  // somebody who left the roundabout but still sticks out into it
  if(C&&C.I.k=='round'&&!(L.seg&&!t.go))for(const p of C.I.con){const o=p.nx[0]!==C.nx[0]&&p.nx[0].c[0];if(!o||o===t||o.s>o.len/2+16||o.v>90)continue;for(const q of C.cf.get(p)||[])if(p.len+o.s-o.len/2<q.b1+18&&off+q.a0>front*.4)near(Math.max(1,off+q.a0-front-4),0,4,o)}
  // half way into the next lane: still mind the cars in the old one (and they mind you)
  if(L.par)for(const o of L.par.c){if(Math.abs(t.lo)<16&&Math.abs(o.lo)<16)continue;const g=o.s/L.par.len*L.len-t.s-(o.len+t.len)/2;if((g>0||g>-t.len*.7&&o.s/L.par.len>t.s/L.len)&&g<look)follow(o,Math.max(2,g))}
  // two lanes becoming one at the end of the highway: like a zipper
  if(L.mg&&L.len-t.s<420)for(const o of L.mg.c){const g=(L.len-t.s)-(L.mg.len-o.s);if((g>0||g==0&&o.i<t.i)&&g<look+60)follow(o,Math.max(2,g-(o.len+t.len)/2))}}
 // --- slower ahead: the next lane's bend or limit
 {let d=L.len-t.s,n=t.nx;for(let q=0;q<3&&n&&d<look+120;q++){v0=Math.min(v0,Math.sqrt(k(n.v[0]*t.f)+2*200*Math.max(0,d-8)));if(n.seg&&n.A&&n.A.ctl&&n.len<150&&d>0)v0=Math.min(v0,Math.sqrt(k(120)+2*200*Math.max(0,d-8-front)));d+=n.len;n=drNx(t,n)}}
 // --- the end of the lane: light, sign, roundabout
 const C=L.seg?t.nx&&!t.nx.seg?t.nx:null:t.nn,dl=C?drTo(t,C)-front:0;
 if(C&&L.seg&&t.go&&dl>t.v*t.v/(2*B)+2&&(t.v<8||drCtl(C)=='light'&&tlwLight(C.I,C.from.A.d)!='g')&&!drMay(t,t.go,dl))drOff(t)
 if(C&&!t.go&&dl<look+60){const ok=drMay(t,C,dl)&&(!L.seg||!t.nn||drFree(t,t.nn)),st=t.v*t.v/(2*B);if(ok){if(dl<Math.max(st*1.15+6,16)){t.go=C;C.I.inn.push(t);if(L.seg&&t.nn){t.go2=t.nn;t.nn.I.inn.push(t)}}else if(drCtl(C)=='yield')v0=Math.min(v0,190)}else{near(Math.max(.5,dl),0,3,'line')}}
 // --- a siren: finish the crossing, then go to the curb and wait
 const E=DRV.ev.length?drSiren(t):null;if(E)t.yl=1.1;else if(t.yl>0)t.yl-=dt;const yl=t.yl>0&&L.seg&&(L.len-t.s>70||!t.go);
 if(yl){const hw=L.R?L.R.hw/2:22;t.loT=L.hw?L.hw==2?30:0:Math.max(6,hw-t.wid+11);t.ov=0;
  if(L.hw==1)v0=Math.min(v0,300);else if(Math.abs(t.lo-t.loT)<5)v0=0;else v0=Math.min(v0,Math.max(46,Math.abs(t.lo-t.loT)*7));if(v0==0)near(1,0,30)}
 else if(!t.ov)t.loT=0;
 // --- everything else on the street
 const b=drBlock(t,look);
 if(b){near(Math.max(1,b.g),Math.max(0,b.v),b.o.k=='me'?t.ov?4:34:b.o.k=='ped'?6:b.o.k=='pass'?120:14,b.o);if(b.g<60&&t.v<14){const me=b.o.k=='me'||b.o.k=='you'||b.o.k=='parked';t.wait+=dt;
   if(me&&!yl&&t.wait>(b.o.k=='me'?3.2:2)&&t.honk<=0){t.honk=2.6+rnd()*2.4;t.say=['HONK!','Beep beep!','Move it!','Come on!'][rnd()*4|0];t.sayT=1.3}
   if(!t.ov&&!yl&&Math.abs(b.v)<8&&b.o.k!='ped'&&t.wait>(b.o.k=='me'?7:b.o.k=='you'?3:1.4)){const l=drPass(t,b);if(l){t.ov=1;t.ovM=b.o.k=='me';t.loT=l;t.ovD=b.g+t.len*1.5+60;t.wait=0}}}}
 else t.wait=Math.max(0,t.wait-dt*2);
 if(t.ov&&b&&t.loT<0&&t.lo>-10&&!drPass(t,b)){t.ov=0;t.loT=0;t.wait=-1}       // somebody comes the other way after all
 // out in the other lane: don't drive into somebody who comes the other way
 if(t.lo<-8&&!L.hw)for(const o of drT0(t)){const h=t.a,dx=o.x-t.x,dy=o.y-t.y,al=dx*Math.cos(h)+dy*Math.sin(h),lt=-dx*Math.sin(h)+dy*Math.cos(h);if(al>0&&al<look&&Math.abs(lt)<t.wid+o.wid-2&&Math.cos(o.a-h)<-.5)near(Math.max(1,al-(o.len+t.len)/2),0,8,o)}
 if(t.ov){v0=Math.min(v0,b&&b.o.k=='me'||t.ovM?80:150);t.ovD-=t.v*dt;if(t.ovD<=0){t.ov=0;t.loT=0}}
 // --- on the highway: go round slower cars
 if(L.par&&!yl){t.lc=(t.lc||0)-dt;const slow=lead&&lead.g<190&&lead.o.v<v0*.86,ends=L.len-t.s<900;if(t.lc<=0&&!ends&&t.s>300&&t.v>60&&(slow&&lead.g>24+t.v*.35||L.hw==1&&!lead&&rnd()<dt*.12&&t.f<.96)&&t.kind!='semi'){t.lc=.6;drSwap(t,L)}}
 L=t.L;
 if(t.stop>0)v0=0;
 // --- speed: towards v0, but never closer to anything than it can stop for
 let a=v0>1?A*(1-k(k(t.v/v0))):-B;a=Math.min(a,acc<0?a+acc:a);if(acc<0&&a>0&&-acc>A)a=0;a=clamp(a,-760,A);const v1=Math.max(0,t.v+a*dt);const ds=(t.v+v1)/2*dt;t.v=v1<1.5&&a<0?0:v1;t.s+=ds;
 // sideways: only as fast as it rolls
 const dy=clamp(t.loT-t.lo,-Math.max(ds*.42,yl?30*dt:0),Math.max(ds*.42,yl?30*dt:0));t.lo+=dy;const sl=ds>.02?Math.atan2(dy,ds)*Math.min(1,Math.abs(t.loT-t.lo)/7):t.ov||yl||Math.abs(t.lo)>8?t.sl||0:0;t.sl=(t.sl||0)+(sl-(t.sl||0))*Math.min(1,dt*7);
 while(t.s>t.L.len){const n=t.nx;if(!n){if(t.L.out){t.gone=.6+rnd()*2.5;t.x=t.y=-999;return}t.s=t.L.len;break}const l=t.L;t.s-=l.len;t.pv=l;t.L=n;t.arr=0;t.tm=0;t.ready=0;if(n.seg){if(t.nn&&t.nn.from===n)drGo(t,t.nn);else{t.go=null;drGo(t,drPick(t,n))}}else{t.go=t.go2||null;t.go2=null;t.nx=n.nx[0];if(!n.I.inn.includes(t))n.I.inn.push(t)}}
 tfPlace(t);
 // hopelessly stuck, and nobody is watching: start again somewhere else
 if(t.v<3&&!t.cop){t.jam=(t.jam||0)+dt;if(t.jam>75&&Math.hypot(t.x-HD.me.x,t.y-HD.me.y)>1000){t.jam=0;t.gone=1;t.x=t.y=-999;return}}else t.jam=0;
 // you on foot, too close to a moving car
 if(drFoot()&&t.v>90&&Math.hypot(HD.me.x-t.x,HD.me.y-t.y)<t.len*.5+4&&Math.abs(-(HD.me.x-t.x)*Math.sin(t.a)+(HD.me.y-t.y)*Math.cos(t.a))<t.wid+9&&!(HD.tfKO>0)){HD.tfKO=3;const me=HD.me,d=Math.hypot(me.x-t.x,me.y-t.y)||1;me.spin=.9;me.jk=.25;me.jx=(me.x-t.x)/d*520;me.jy=(me.y-t.y)/d*520;t.stop=1.5;t.v=0;t.say='Whoa! Sorry!';t.sayT=1.8;hdToast('Ouch! Look both ways before you cross.')}
 // your car hit this one
 if(HD.car&&HD.drive&&t.hitC<=0&&Math.hypot(HD.car.x-t.x,HD.car.y-t.y)<t.len*.5+30&&Math.abs(HD.car.v)>140){t.hitC=3;t.stop=2;t.v=0;t.say=['Hey!!','My car!','Are you kidding me?!','Learn to drive!'][rnd()*4|0];t.sayT=2}}
// move to the lane next to this one on the highway, if there's room
function drSwap(t,L){const N=L.par,i=clamp(Math.round(t.s/L.len*(L.p.length-1)),1,L.p.length-1),s=rdProj({p:N.p.slice(Math.max(0,i-3),i+4),d:N.d.slice(Math.max(0,i-3),i+4)},t.x,t.y).s;if(HD.tf.some(o=>o!==t&&!o.gone&&o.L===N&&o.s-s<(o.len+t.len)/2+40+Math.max(0,t.v-o.v)*.8&&s-o.s<(o.len+t.len)/2+40+Math.max(0,o.v-t.v)*1.2))return;
 const p=rdAt(N,s),d=-(t.x-p[0])*Math.sin(p[2])+(t.y-p[1])*Math.cos(p[2]);L.c.splice(L.c.indexOf(t),1);if(!N.c.length&&!DRV.used.includes(N))DRV.used.push(N);N.c.push(t);N.c.sort((a,b)=>a.s-b.s);t.L=N;t.s=s;t.lo=d;t.loT=0;drGo(t,drPick(t,N));t.lc=5}
