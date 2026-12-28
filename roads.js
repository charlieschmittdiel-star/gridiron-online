'use strict';
// The streets of the Neighborhood: where they run, and how they look.
//  - RD_DEF lists the streets as a few points each; a smooth curve is drawn through them, so a street can bend. Where two
//    streets meet they are straight and square to each other, and the corner of the curb is round.
//  - RD_X lists the crossings: traffic lights, all-way stops, side streets with a stop sign, and the roundabout at Elm
//    Street and South Boulevard.
//  - The streets of Gridiron City come from citygrid.js in the same form and are treated the same.
//  - rdPaint() paints it all on the picture of the map: curbs, sidewalks, lane lines, stop lines, crosswalks, arrows,
//    driveways. The 3D view uses the same painting for its ground, so both always match. It can paint any piece of the
//    map: Old Town is one picture, the city is painted square by square as you get there (city.js).
//  - RD_SIGNS and RD_LAMPS are the things that stand beside the road. Flat map: drawn here. 3D: roads3d.js.
// Everybody else asks this file where the road is: hdOnRoad (driving), the drivers (drivers.js), the police (police.js),
// the tow truck (tow.js) and the people on the sidewalks (brains.js). Load it right after
// citygrid.js.
const RD_SW=22,RD_CR=32;                              // sidewalk width, corner radius of the curb
const RD_RB={x:1145,y:1945,r:112,isl:50};             // the roundabout: outside edge and island
// where East Avenue and Far East Road end over in the city, and where their bridges are (in an away city they stop at Lake Drive)
const RD_CT=typeof CT!='undefined'&&CT.on?CT:null,RD_END=!RD_CT?[7590,7590,[2790,4330]]:RD_CT.away?[2588,2595,null]:[RD_CT.old.east,RD_CT.old.fe,[2790,RD_CT.hb+30]];
// br: from where to where a bridge takes over the painting. The last two run on over the bay into the city.
// w: along x (y changes) or along y (x changes) · hw half width · mph the posted limit · p: [along, across] points
const RD_DEF=[
 {k:'main',n:'Main Ave',w:'x',hw:45,mph:45,p:[[-90,745],[2700,745],[3090,655],[3540,655],[3910,745],[4200,745]]},
 {k:'maple',n:'Maple St',w:'x',hw:35,mph:35,p:[[-90,350],[1885,350],[2275,455],[2605,455]]},
 {k:'oak',n:'Oak St',w:'x',hw:35,mph:35,p:[[-90,1295],[1145,1295]]},
 {k:'south',n:'South Blvd',w:'x',hw:45,mph:45,p:[[-90,1925],[260,1925],[640,1957],[950,1945],[1340,1945],[1870,1926],[2440,1950],[2720,1950],[3240,1918],[3640,1976],[3905,1945],[4200,1945]]},
 {k:'lake',n:'Lake Dr',w:'x',hw:35,mph:35,p:[[-90,2562],[330,2553],[900,2582],[1340,2582],[1900,2598],[2450,2588],[2740,2588],[3240,2624],[3640,2568],[3920,2595],[4200,2595]]},
 {k:'elm',n:'Elm St',w:'y',hw:45,mph:45,p:[[-90,1098],[0,1098],[245,1145],[1392,1145],[1592,1115],[1792,1145],[2100,1145],[2470,1195],[2582,1195]]},
 {k:'east',n:'East Ave',w:'y',hw:45,mph:45,p:[[-90,2605],[860,2605],[1290,2505],[1800,2580],[2080,2580],[2480,2605],[RD_END[0],2605]],br:RD_END[2]},
 {k:'fe',n:'Far East Rd',w:'y',hw:45,mph:45,p:[[745,4025],[860,4025],[1345,4108],[1830,4025],[2065,4025],[2275,3994],[2485,4025],[RD_END[1],4025]],br:RD_END[2]},
 {k:'birch',n:'Birch Ln',hw:35,mph:35,q:()=>{const P=[[4025,745],[4025,522]];for(let i=1;i<=40;i++){const a=-i/40*Math.PI/2;P.push([3805+Math.cos(a)*220,522+Math.sin(a)*220])}P.push([2605,302]);return P}}].concat(typeof GC_DEF!='undefined'?GC_DEF:[]);
// the crossings. k: 'light', 'all' (everyone stops), 'side' (only the street named in `st` stops), 'round'.
// o: seconds the lights' cycle is shifted. xw: extra crosswalks across a street that doesn't stop
const RD_X=[
 {x:1145,y:745,r:['main','elm'],k:'light',o:0},{x:2605,y:745,r:['main','east'],k:'light',o:7},{x:4025,y:745,r:['main','fe','birch'],k:'light',o:14},
 {x:2580,y:1950,r:['south','east'],k:'light',o:4},{x:4025,y:1945,r:['south','fe'],k:'light',o:10},
 {x:1145,y:1945,r:['south','elm'],k:'round'},{x:1145,y:350,r:['maple','elm'],k:'all'},
 {x:1195,y:2582,r:['lake','elm'],k:'all'},{x:2605,y:2588,r:['lake','east'],k:'light',o:9},{x:4025,y:2595,r:['lake','fe'],k:'light',o:18},
 {x:1145,y:1295,r:['elm','oak'],k:'side',st:'oak',xw:['S']},{x:2605,y:455,r:['east','maple'],k:'side',st:'maple',xw:['S']},{x:2605,y:302,r:['east','birch'],k:'side',st:'birch',xw:['N']}].concat(typeof GC_XD!='undefined'?GC_XD:[]);
// crosswalks in the middle of a block: [street, where along it]
const RD_MID=[['main',1730],['south',1875],['main',3320],['lake',1790]];
// ---------- from points to streets ----------
const RDS=[],RDK={};
// a smooth curve through points that never overshoots them (so two equal points in a row make a dead straight stretch)
function rdMono(K){const n=K.length,h=[],m=[],t=[];for(let i=0;i<n-1;i++){h.push(K[i+1][0]-K[i][0]);m.push((K[i+1][1]-K[i][1])/h[i])}
 for(let i=0;i<n;i++){if(i==0||i==n-1){t.push(0);continue}const a=m[i-1],b=m[i];t.push(a*b<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/a+(h[i]+2*h[i-1])/b))}
 return x=>{let i=0;while(i<n-2&&x>K[i+1][0])i++;const u=clamp((x-K[i][0])/h[i],0,1),u2=u*u,u3=u2*u;return K[i][1]*(2*u3-3*u2+1)+h[i]*t[i]*(u3-2*u2+u)+K[i+1][1]*(-2*u3+3*u2)+h[i]*t[i+1]*(u3-u2)}}
// a line of points with its length measured
function rdLine(p,o){const L=Object.assign({p,d:[0]},o||{});for(let i=1;i<p.length;i++)L.d.push(L.d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));L.len=L.d[L.d.length-1];return L}
// throw away points that lie on a straight line between their neighbors
function rdThin(P){const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=o[o.length-1],b=P[i],c=P[i+1],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/l>.04)o.push(b)}o.push(P[P.length-1]);return o}
RD_DEF.forEach(D=>{let P;if(D.q)P=D.q();else{const f=rdMono(D.p),a=D.p[0][0],b=D.p[D.p.length-1][0];P=[];for(let t=a;t<b;t+=11)P.push([t,f(t)]);D.p.forEach(q=>P.push([q[0],q[1]]));P.sort((x,y)=>x[0]-y[0]);P=P.filter((q,i)=>!i||q[0]-P[i-1][0]>.5);if(D.w=='y')P=P.map(q=>[q[1],q[0]])}
 const R=rdLine(rdThin(P),{k:D.k,n:D.n,nm:D.nm,hw:D.hw,mph:D.mph,c:D.c||0,ct:D.ct||0,br:D.br,x:[]});RDS.push(R);RDK[D.k]=R});
// a point on a line: s along it, off to its right (negative = left); returns [x, y, heading]
function rdAt(L,s,off){const d=L.d,p=L.p;s=clamp(s,0,L.len);let a=1,b=d.length-1;while(a<b){const m=(a+b)>>1;if(d[m]<s)a=m+1;else b=m}
 const A=p[a-1],B=p[a],l=d[a]-d[a-1]||1,u=(s-d[a-1])/l;let x=A[0]+(B[0]-A[0])*u,y=A[1]+(B[1]-A[1])*u,h=Math.atan2(B[1]-A[1],B[0]-A[0]);
 // near a corner of the line the heading turns smoothly from one piece to the next
 const near=(q,k)=>{const C=p[q-1],D=p[q],e=p[q+1];if(!C||!e)return;let t=Math.atan2(e[1]-D[1],e[0]-D[0])-Math.atan2(D[1]-C[1],D[0]-C[0]);t=Math.atan2(Math.sin(t),Math.cos(t));h+=t*k};
 const back=s-d[a-1],fwd=d[a]-s,z=Math.min(6,l/2);if(back<z)near(a-1,-(.5-back/z*.5));else if(fwd<z)near(a,.5-fwd/z*.5);
 if(off){x-=Math.sin(h)*off;y+=Math.cos(h)*off}return[x,y,h]}
// where (x, y) falls on a line: {s, off, d}
function rdProj(L,x,y){let best=null;const p=L.p;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(l*l),0,1),px=a[0]+dx*u,py=a[1]+dy*u,d=Math.hypot(x-px,y-py);
  if(!best||d<best.d)best={d,s:L.d[i-1]+l*u,off:((x-px)*-dy+(y-py)*dx)/l}}return best}
// the line `off` to the right of a street, from s0 to s1 (or back, if s1 < s0; off is still to the right of the way it goes)
function rdOff(L,s0,s1,off,o){const P=[],back=s1<s0,q=back?-off:off,lo=Math.min(s0,s1),hi=Math.max(s0,s1),S=[lo];L.d.forEach(d=>{if(d>lo+1&&d<hi-1)S.push(d)});S.push(hi);S.forEach(s=>{const a=rdAt(L,s,q);P.push([a[0],a[1]])});if(back)P.reverse();return rdLine(P,o)}
RDS.forEach(R=>{if(R.br)R.br=R.br.map(y=>rdProj(R,R.p[R.p.length-1][0],y).s);R.brs=R.br?[R.br]:[]});
// the city's own bridges: every street knows from where to where it's one
if(RD_CT)RD_CT.BR.forEach(b=>{const A=b.ew?[b.x0+60,b.y]:[b.x,b.y0+60],B=b.ew?[b.x1-60,b.y]:[b.x,b.y1-60];RDS.forEach(R=>{if(!R.ct)return;const p=rdProj(R,...A),q=rdProj(R,...B);if(p.d<1.5&&q.d<1.5)R.brs.push([Math.min(p.s,q.s),Math.max(p.s,q.s)])})});
RDS.forEach(R=>R.brs.sort((a,b)=>a[0]-b[0]));const rdOnBr=(R,s,m)=>R.brs.some(q=>s>q[0]-m&&s<q[1]+m);
const RD_OLD=2800,rdTown=q=>q.x<4300&&q.y<RD_OLD,rdNm=(R,x,y)=>R.nm?R.nm(x,y):R.n;     // Old Town ends there; what a street is called at a place
// how sharp a street bends at s: the radius of the curve
function rdRad(L,s){const a=rdAt(L,s-30),b=rdAt(L,s+30);let t=b[2]-a[2];t=Math.abs(Math.atan2(Math.sin(t),Math.cos(t)));const ds=Math.min(L.len,s+30)-Math.max(0,s-30);return t<.004?1e5:ds/t}
// ---------- the crossings: which streets leave them, and which way ----------
const RD_DIR={E:[1,0],W:[-1,0],S:[0,1],N:[0,-1]},rdDir=h=>{const c=Math.cos(h),s=Math.sin(h);return Math.abs(c)>Math.abs(s)?(c>0?'E':'W'):(s>0?'S':'N')};
RD_X.forEach((I,i)=>{I.i=i;I.arm={};if(!I.r)I.r=RDS.filter(R=>rdProj(R,I.x,I.y).d<1).map(R=>R.k);if(I.th)I.st=I.r.find(k=>k!=I.th);I.hv=0;I.hh=0;I.r.forEach(k=>{const R=RDK[k],s=rdProj(R,I.x,I.y).s;R.x.push({I,s});[[1,s+90<=R.len+1],[-1,s-90>=-1]].forEach(([g,ok])=>{if(!ok)return;const a=rdAt(R,s+g*60),d=rdDir(Math.atan2(a[1]-I.y,a[0]-I.x));I.arm[d]={d,R,s,g,hw:R.hw,I,n:rdNm(R,I.x+RD_DIR[d][0]*60,I.y+RD_DIR[d][1]*60)};if(d=='E'||d=='W')I.hh=Math.max(I.hh,R.hw);else I.hv=Math.max(I.hv,R.hw)})});
 // how far from the middle a car stops, where the crosswalk is, and what that street has to do
 Object.values(I.arm).forEach(A=>{const c=A.d=='E'||A.d=='W'?I.hv:I.hh;A.c=I.k=='round'?I_R():c;A.b=I.k=='round'?RD_RB.r+10:c+48;A.cw=I.k=='round'?RD_RB.r+34:c+7;
  A.ctl=I.k=='light'?'light':I.k=='round'?'yield':I.k=='all'||A.R.k==I.st?'stop':'';A.walk=!A.R.c&&(I.k!='side'||A.ctl=='stop'||(I.xw||[]).includes(A.d));
  if(!A.ctl&&!A.walk)A.b=c+33})});
function I_R(){return RD_RB.r}
RDS.forEach(R=>R.x.sort((a,b)=>a.s-b.s));
RD_MID.forEach((m,i)=>{const R=RDK[m[0]];RD_MID[i]={R,s:rdProj(R,m[1],R.k=='main'?700:R.k=='south'?1945:2590).s}});
// is s on this street clear of every crossing by `gap`?
const rdFree=(R,s,gap)=>!R.x.some(q=>Math.abs(q.s-s)<gap+(q.I.k=='round'?60:0));
// ---------- driveways, lots and yards ----------
// [x0, y0, x1, y1, kind]: 'c' concrete driveway, 'a' asphalt lot, 'p' paving, 'd' dirt. The curb is lowered where one meets a street
const RD_LOT=[[374,560,418,704,'c'],[628,786,672,905,'c'],[812,786,868,842,'a'],[424,1222,476,1264,'a'],[544,1222,596,1264,'a'],[78,1200,122,1264,'c'],[842,1326,958,1358,'c'],[424,2000,496,2052,'d'],
 [3190,700,3450,882,'p'],[2990,712,3176,868,'a'],[3464,712,3650,868,'a']];
{ // every house gets a driveway from its parking place to the closer street, if the way is clear
 const hit=(x0,y0,x1,y1)=>HDBLD.concat(HDHOUSE).some(b=>x0<b.x+b.w&&x1>b.x&&y0<b.y+b.h&&y1>b.y);
 HDHOUSE.forEach(h=>{const x=h.x+h.w+28,y=h.y+h.h-36;let best=null;RDS.forEach(R=>{if(R.k=='elm'||R.k=='east'||R.k=='fe')return;const P=R.p;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];if((a[0]-x)*(b[0]-x)>0||a[0]==b[0])continue;const yy=a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]),d=yy-y,e=yy-Math.sign(d)*(R.hw-3),q=d>0?[x-19,y-40,x+19,e]:[x-19,e,x+19,y+40];
   if(Math.abs(d)<420&&!hit(...q)&&rdFree(R,rdProj(R,x,yy).s,110)&&(!best||Math.abs(d)<best.d))best={d:Math.abs(d),q}}});if(best){RD_LOT.push([...best.q,'c']);h.dw=best.q}})}
// ---------- what is under a point ----------
const RD_C=6,RD_MW=typeof GC_DEF!='undefined'?14000:4200,RD_MH=typeof GC_DEF!='undefined'?11000+(RD_CT?RD_CT.OY:0):2800;let RD_G=null;
// a grid of the whole map: 1 street, 2 sidewalk, 3 driveway or lot; and which street it is
function rdGrid(){if(RD_G)return RD_G;const W=Math.ceil(RD_MW/RD_C),H=Math.ceil(RD_MH/RD_C),g=new Uint8Array(W*H),n=new Uint8Array(W*H),set=(x,y,v,r)=>{const i=Math.floor(x/RD_C),j=Math.floor(y/RD_C);if(i<0||j<0||i>=W||j>=H)return;const k=j*W+i;if(!g[k]||v<g[k]){g[k]=v;if(r!=null)n[k]=r+1}};
 RD_LOT.forEach(q=>{for(let x=q[0]+3;x<q[2];x+=RD_C)for(let y=q[1]+3;y<q[3];y+=RD_C)set(x,y,3)});
 RDS.forEach((R,ri)=>{for(let s=0;s<=R.len;s+=4){const a=rdAt(R,s),nx=-Math.sin(a[2]),ny=Math.cos(a[2]);for(let o=-R.hw-RD_SW+1;o<=R.hw+RD_SW-1;o+=4)set(a[0]+nx*o,a[1]+ny*o,Math.abs(o)<=R.hw?1:2,ri)}});
 RD_X.forEach(I=>{const near=I.k=='round'?RD_RB.r+RD_SW:Math.max(I.hh,I.hv)+RD_CR;for(let x=I.x-near;x<=I.x+near;x+=4)for(let y=I.y-near;y<=I.y+near;y+=4){const ri=RDS.indexOf(RDK[I.r[0]]);if(I.k=='round'){const d=Math.hypot(x-I.x,y-I.y);if(d<RD_RB.r)set(x,y,1,ri);else if(d<RD_RB.r+RD_SW)set(x,y,2,ri);continue}
   Object.keys(RD_COR).forEach(c=>{if(!rdCor(I,c))return;const sx=RD_COR[c][0],sy=RD_COR[c][1],u=(x-I.x)*sx-I.arm[c[0]].hw,v=(y-I.y)*sy-I.arm[c[1]].hw;if(u>=0&&v>=0&&u<RD_CR&&v<RD_CR&&Math.hypot(u-RD_CR,v-RD_CR)>RD_CR)set(x,y,1,ri)})}});
 return RD_G={g,n,W,H}}
function rdOn(x,y){if(x<0||y<0||x>=RD_MW||y>=RD_MH)return 0;const G=rdGrid();return G.g[Math.floor(y/RD_C)*G.W+Math.floor(x/RD_C)]}
// the street under (or right beside) a point
function rdRoad(x,y){if(x<0||y<0||x>=RD_MW||y>=RD_MH)return null;const G=rdGrid(),n=G.n[Math.floor(y/RD_C)*G.W+Math.floor(x/RD_C)];return n?RDS[n-1]:null}
// is there a street within `d`?
const rdBy=(x,y,d)=>{if(rdOn(x,y))return true;for(const r of d>60?[d/2,d]:[d])for(let i=0;i<12;i++)if(rdOn(x+Math.cos(i*.5236)*r,y+Math.sin(i*.5236)*r))return true;return false};
// the four corners of a crossing, and whether both streets that make one are there
const RD_COR={NE:[1,-1],SE:[1,1],SW:[-1,1],NW:[-1,-1]},rdCor=(I,c)=>I.arm[c[0]]&&I.arm[c[1]];
// the island is solid
const rdIsl=(x,y,rad)=>Math.hypot(x-RD_RB.x,y-RD_RB.y)<RD_RB.isl+rad*.5;
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){return _so.call(this,x,y,rad,...a)||rdIsl(x,y,rad)}}
// ---------- trees: none on a street, more along them ----------
{const bad=(x,y,r)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>rdOn(x+a,y+b)),box=(x,y,r)=>HDBLD.concat(HDHOUSE,HDCARS).some(b=>x>b.x-r&&x<b.x+b.w+r&&y>b.y-r&&y<b.y+b.h+r);
 for(let i=HDTREE.length-1;i>=0;i--){const t=HDTREE[i];if(t.x>4200||!bad(t.x,t.y,t.r*.8))continue;let ok=0;
  // slide it off the street, a little further each try, or take it out
  for(let k=8;k<150&&!ok;k+=8)for(let a=0;a<8&&!ok;a++){const x=t.x+Math.cos(a*Math.PI/4)*k,y=t.y+Math.sin(a*Math.PI/4)*k;if(x<30||y<30||x>4170||y>2770||bad(x,y,t.r)||box(x,y,t.r)||HDTREE.some(q=>q!==t&&Math.hypot(q.x-x,q.y-y)<44)||hd2InLake(x,y,60))continue;t.x=x;t.y=y;ok=1}
  if(!ok)HDTREE.splice(i,1)}
 [[2760,560],[2860,825],[3790,560],[3905,560],[3905,470],[3700,800],[2790,812],[2385,1330],[2380,1180],[1290,1545],[1010,1650],[1250,1760],[1265,2110],[1080,2230],[2500,2160],[4005,1130],[3990,1560],[4110,480],[4060,330],[3960,215],[2090,600],[1905,620],[1520,330],[2180,560],[880,1420],[3910,2150],[4090,2280]].forEach(([x,y],i)=>{const r=19+i*7%11;if(!bad(x,y,r)&&!box(x,y,r+4)&&!HDTREE.some(q=>Math.hypot(q.x-x,q.y-y)<50))HDTREE.push({x,y,r})})}
// ---------- Old Town's sidewalks as lines for people to walk on (replaces the straight ones; the city's people: city.js) ----------
HDNPCW.length=0;
{const W=RD_SW/2,seg=(a,b)=>HDNPCW.push([a[0],a[1],b[0],b[1]]),poly=L=>{for(let i=1;i<L.length;i++)seg(L[i-1],L[i])},long=[],short=[];
 const thin=P=>{const o=[P[0]];for(let i=1;i<P.length-1;i++){const a=o[o.length-1];let worst=0;const c=P[i+1],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;for(let j=P.indexOf(a)+1;j<=i;j++)worst=Math.max(worst,Math.abs((P[j][0]-a[0])*(c[1]-a[1])-(P[j][1]-a[1])*(c[0]-a[0]))/l);if(worst>2.5)o.push(P[i])}o.push(P[P.length-1]);return o};
 // where the walk along a street starts, next to a crossing: just past its crosswalk
 const at=(A,side)=>rdAt(A.R,A.s+A.g*(A.cw+11),side*A.g*(A.hw+W));                 // side +1: on the right when you walk away from the crossing
 RDS.forEach(R=>{if(R.ct)return;const st=[0].concat(R.x.map(q=>q.s),R.len);[1,-1].forEach(sd=>{
   for(let i=1;i<st.length;i++){let a=st[i-1],b=st[i];if(rdAt(R,b)[1]>RD_OLD)break;const Ia=R.x.find(q=>q.s==a),Ib=R.x.find(q=>q.s==b);if(b-a<150)continue;if(Ia)a+=Object.values(Ia.I.arm).find(q=>q.R==R&&q.g==1).cw+11;else a+=100;if(Ib)b-=Object.values(Ib.I.arm).find(q=>q.R==R&&q.g==-1).cw+11;else b-=R.p[R.p.length-1][0]>4100?4:20;
    // cut at the crosswalks in the middle of a block, so the crossing joins on
    const cut=[a].concat(RD_MID.filter(m=>m.R==R&&m.s>a&&m.s<b).map(m=>m.s),b);for(let k=1;k<cut.length;k++){const P=thin(rdOff(R,cut[k-1],cut[k],sd*(R.hw+W)).p);for(let q=1;q<P.length;q++)(Math.hypot(P[q][0]-P[q-1][0],P[q][1]-P[q-1][1])>260?long:short).push([P[q-1],P[q]])}}})});
 // people start out on the long pieces, all over town
 const mix=q=>(q[0][0]*7+q[0][1]*13|0)%97;long.sort((a,b)=>mix(a)-mix(b)).forEach(q=>seg(...q));
 short.forEach(q=>seg(...q));
 RD_X.forEach(I=>{if(I.ct)return;const A=I.arm;Object.values(A).forEach(a=>{if(a.walk)seg(at(a,1),at(a,-1))});
  if(I.k=='round'){const r=RD_RB.r+W,cs=[['E','S'],['S','W'],['W','N'],['N','E']];cs.forEach(([p,q])=>{const a=at(A[p],1),b=at(A[q],-1),P=[a];const a0=Math.atan2(a[1]-I.y,a[0]-I.x);let a1=Math.atan2(b[1]-I.y,b[0]-I.x);while(a1<a0)a1+=2*Math.PI;for(let k=1;k<4;k++){const t=a0+(a1-a0)*k/4;P.push([I.x+Math.cos(t)*r,I.y+Math.sin(t)*r])}P.push(b);poly(P)});return}
  [['E','S'],['S','W'],['W','N'],['N','E']].forEach(([p,q])=>{if(A[p]&&A[q]){const sx=p=='E'||q=='E'?1:-1,sy=p=='S'||q=='S'?1:-1,v=p=='S'||p=='N'?p:q,h=v==p?q:p,c=[I.x+sx*(A[v].hw+W),I.y+sy*(A[h].hw+W)];poly([at(A[p],1),c,at(A[q],-1)])}});
  // a T: the far sidewalk runs straight through
  ['E','S','W','N'].forEach((d,i)=>{if(A[d])return;const L=['E','S','W','N'][(i+3)%4],R=['E','S','W','N'][(i+1)%4];if(A[L]&&A[R])seg(at(A[L],1),at(A[R],-1))})});
 RD_MID.forEach(m=>seg(rdAt(m.R,m.s,m.R.hw+W),rdAt(m.R,m.s,-m.R.hw-W)));
 HDNPCW.push([1240,1170,2360,1170],[1300,1660,2450,1660],[1640,801,1640,1170],[1201,1170,1240,1170],[2360,1170,2470,1170],[1875,1660,1875,1870])}
// ---------- signs and lamps ----------
const RD_SIGNS=[],RD_LAMPS=[];
{const add=(k,R,s,off,face,o)=>{const p=rdAt(R,s,off);RD_SIGNS.push(Object.assign({k,x:p[0],y:p[1],a:face>0?p[2]+Math.PI:p[2]},o||{}))};     // a: the way the sign faces (at the drivers it's for)
 const wide=6;
 RD_X.forEach(I=>{Object.values(I.arm).forEach(A=>{const R=A.R,g=A.g,sd=-g*(A.hw+wide);             // coming in, the right-hand side of the street
   if(A.ctl=='stop')add('stop',R,A.s+g*(A.c+42),sd,-g,{all:I.k=='all'?1:0});
   if(A.ctl=='yield'){add('yield',R,A.s+g*(RD_RB.r+16),sd-(-g>0?3:-3),-g);if(rdFree(R,A.s+g*330,70))add('circle',R,A.s+g*330,sd,-g)}
   if(I.k=='light'&&R.x.length&&Math.abs((R.x.map(q=>q.s).filter(s=>(s-A.s)*g>1).sort((a,b)=>(a-b)*g)[0]??(g>0?R.len:0))-A.s)>600)add('signal',R,A.s+g*380,sd,-g);
   if(A.walk&&!A.ctl){add('ped',R,A.s+g*(A.cw+36),sd,-g);add('ped',R,A.s+g*(A.cw-8),-sd,g)}});
  // street names on a corner: the blade along x names the street that runs along x
  const c=['NE','SW','SE','NW'].filter(q=>rdCor(I,q)),nm=d=>(I.arm[d[0]]||I.arm[d[1]]).n,ew=nm(['E','W'].filter(d=>I.arm[d])),ns=nm(['S','N'].filter(d=>I.arm[d]));
  const o=I.ct?-6:10,at=q=>{const[sx,sy]=RD_COR[q],r=I.k=='round'?RD_RB.r+6:0;return[I.x+sx*(r||I.arm[q[0]].hw+RD_SW+o),I.y+sy*(r||I.arm[q[1]].hw+RD_SW+o)]},free=c.filter(q=>{const p=at(q);return!HDTREE.some(t=>Math.hypot(t.x-p[0],t.y-p[1])<t.r+16)});
  // (downtown the names hang under the lights in 3D; f: for the flat map only)
  free.slice(0,!I.ct&&(I.k=='light'||I.k=='round')?2:1).forEach(q=>{const p=at(q);RD_SIGNS.push({k:'name',x:p[0],y:p[1],a:0,ew,ns,up:I.ct?17:0,f:I.ct&&I.k=='light'?1:0})})});
 RD_MID.forEach(m=>[1,-1].forEach(g=>{add('ped',m.R,m.s-g*22,g*(m.R.hw+wide),g)}));
 // the speed limit: once each way on every long stretch
 RDS.forEach((R,ri)=>{const st=[60].concat(R.x.map(q=>q.s),R.len-10);for(let i=1;i<st.length;i++){const a=st[i-1],b=st[i],one=(s,g)=>add('speed',R,s,g*(R.hw+wide),g,{t:R.mph});
  // the blocks of the city are short: every fourth one has them
  if(b-a<620){if(b-a>400&&(i+ri)%4==1&&rdAt(R,a)[1]>RD_OLD){one(a+172,1);one(b-172,-1)}continue}
  one(a+210,1);one(b-210,-1);for(let s=a+1900;s<b-1500;s+=1900){one(s,1);one(s+300,-1)}}});
 // a warning before the sharper bends
 RDS.forEach(R=>{let on=0,s0=0,sg=0;for(let s=40;s<R.len-40;s+=10){const sharp=rdRad(R,s)<(R.mph>50?430:330);if(sharp&&!on){on=1;s0=s;const p=rdAt(R,s-20),q=rdAt(R,s+40);sg=Math.sin(q[2]-p[2])>0?1:-1}else if(!sharp&&on){on=0;const s1=s;if(s1-s0<60)continue;
   const q=rdAt(R,s1-40),p=rdAt(R,s1+20),sg2=Math.sin(p[2]-q[2])>0?1:-1;if(rdFree(R,s0-90,80)&&s0-90>60)add('curve',R,s0-90,R.hw+wide,1,{r:sg>0});if(rdFree(R,s1+90,80)&&s1+90<R.len-60)add('curve',R,s1+90,-R.hw-wide,-1,{r:sg2<0})}}});
 // none on the city's own bridges, and none off the edge of the map
 if(RD_CT)for(let i=RD_SIGNS.length-1;i>=0;i--){const a=RD_SIGNS[i];if(RD_CT.onBr(a.x,a.y,30)||a.y>2800&&(a.x<20||a.x>RD_MW-20||a.y<RD_CT.OY+20||a.y>RD_MH-20))RD_SIGNS.splice(i,1)}
 // two signs too close together: keep the first
 for(let i=RD_SIGNS.length-1;i>=0;i--){const a=RD_SIGNS[i],o=/speed|curve|signal|circle/.test(a.k);if(o&&(RD_SIGNS.some((b,j)=>j!=i&&Math.hypot(a.x-b.x,a.y-b.y)<46)||RD_LOT.some(q=>a.x>q[0]-8&&a.x<q[2]+8&&a.y>q[1]-30&&a.y<q[3]+30)))RD_SIGNS.splice(i,1)}
 // lamps: along the wider streets, on both sides in turn; fewer out in the country (the city's own: city.js)
 RDS.forEach(R=>{if(R.ct&&!R.c)return;const gap=R.c?400:R.hw>40?170:240;let sd=1;for(let s=130;s<(R.br?R.br[0]-60:R.len-30);s+=gap){sd=-sd;let q=null;for(const e of[0,24,-24,48,-48]){const p=rdAt(R,s+e,sd*(R.hw+(R.c?13:RD_SW-5)));if(p[0]<30||p[1]<30||p[0]>(R.c?13950:4185)||!rdFree(R,s+e,112)||R.ct&&rdOnBr(R,s+e,70)||RD_MID.some(m=>m.R==R&&Math.abs(m.s-s-e)<30)||RD_LOT.some(q=>p[0]>q[0]-9&&p[0]<q[2]+9&&p[1]>q[1]-30&&p[1]<q[3]+30)||HDBLD.some(b=>Math.hypot(p[0]-hdDoor(b)[0],p[1]-hdDoor(b)[1])<34)||RD_SIGNS.some(b=>Math.hypot(p[0]-b.x,p[1]-b.y)<20))continue;q=p;break}
   if(q)RD_LAMPS.push({x:q[0],y:q[1],a:q[2]-sd*Math.PI/2})}})}
// ---------- painting ----------
const RD_COL={sw:'#c3bcab',jt:'#a59e8c',cb:'#dcd8cd',rd:'#3a3e44',rd2:'#41464c',rd3:'#33373c',ye:'#f2b91d',wh:'#eef2f6'};
const rdRec=g=>!!(g&&g._h3);                          // is this the 3D view listening?
function rdTrace(g,p){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]))}
// a line beside a street, only the pieces that are in the picture (R.vs, see rdPaint)
function rdStroke(g,R,s0,s1,off,w,col,dash){if(s1-s0<4)return;const per=dash?dash[0]+dash[1]:0;let on=0;for(const[v0,v1]of R.vs){let a=Math.max(s0,v0);const b=Math.min(s1,v1);if(b-a<1)continue;if(per)a=s0+Math.floor((a-s0)/per)*per;if(!on){on=1;g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';if(g.setLineDash)g.setLineDash(dash||[])}
  const n=Math.max(1,Math.round((b-a)/600)),u=x=>per?Math.round(x/per)*per:x;for(let i=0;i<n;i++){const p=a+(i?u((b-a)*i/n):0),q=i==n-1?b:a+u((b-a)*(i+1)/n);rdTrace(g,rdOff(R,p,dash||i==n-1?q:q+2,off).p);g.stroke()}}
 if(on&&dash&&g.setLineDash)g.setLineDash([])}
// the wedge between two streets at a corner: lx,ly the sizes of the crossing there, r the radius
function rdWedge(g,I,c,e,r,col){const[sx,sy]=RD_COR[c],x=I.x+sx*(I.arm[c[0]].hw+e),y=I.y+sy*(I.arm[c[1]].hw+e);g.fillStyle=col;g.beginPath();g.moveTo(x-sx,y-sy);g.lineTo(x+sx*r,y-sy);g.lineTo(x+sx*r,y);
 const a0=-sy*Math.PI/2,a1=sx>0?Math.PI:0;g.arc(x+sx*r,y+sy*r,r,a0,a1,sx*sy>0);g.lineTo(x-sx,y+sy*r);g.closePath();g.fill()}
// the same for the roundabout: e = how far outside the curb
function rdFlare(g,A,e,col){const I=A.I,[dx,dy]=RD_DIR[A.d],R=RD_RB.r+e,rf=40-e,h=A.hw+e,cy=h+rf,cx=Math.sqrt((R+rf)*(R+rf)-cy*cy),t=Math.atan2(cy,cx);[1,-1].forEach(sd=>{const P=[[cx,h]];for(let i=0;i<=10;i++){const a=-Math.PI/2-(Math.PI/2-t)*i/10;P.push([cx+Math.cos(a)*rf,cy+Math.sin(a)*rf])}P.push([R*.6,4],[cx,0]);
  g.fillStyle=col;g.beginPath();P.forEach(([u,v],i)=>{const x=I.x+dx*u-dy*v*sd,y=I.y+dy*u+dx*v*sd;i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fill()})}
function rdArrow(g,x,y,h,turn){g.save();g.translate(x,y);g.rotate(h);g.fillStyle=RD_COL.wh+'e0';const tip=(px,py,a)=>{g.save();g.translate(px,py);g.rotate(a);g.beginPath();g.moveTo(11,0);g.lineTo(0,-6);g.lineTo(0,6);g.closePath();g.fill();g.restore()};
 g.fillRect(-22,-1.8,/S/.test(turn)?36:22,3.6);if(/S/.test(turn))tip(13,0,0);[['L',-1],['R',1]].forEach(([k,s])=>{if(!turn.includes(k))return;g.strokeStyle=RD_COL.wh+'e0';g.lineWidth=3.6;g.beginPath();g.moveTo(-10,0);g.quadraticCurveTo(-2,0,-2,s*8);g.stroke();tip(-2,s*7,s*Math.PI/2)});g.restore()}
// a number from 0 to 1 that is always the same for the same place, so squares painted at different times fit together
const rdH=(a,b,c)=>{let h=Math.imul(a+11,374761393)+Math.imul(b+7,668265263)+Math.imul(c+3,982451653)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
// drains, manhole covers and cracks: where they are on each street
function rdWear(R){if(R.wr)return R.wr;const ri=RDS.indexOf(R),W=R.wr=[],r=c=>rdH(ri,W.length,c);if(!R.c)for(let s=200+r(1)*300;s<R.len-100;s+=420+r(1)*500){if(!rdFree(R,s,100))continue;W.push({k:'hole',s,o:(r(2)<.5?-1:1)*(R.hw/2+r(3)*4)});if(rdFree(R,s+90,100))W.push({k:'drain',s:s+90})}
 for(let s=150+r(1)*200;s<R.len-150;s+=260+r(4)*420){if(rdFree(R,s,110))W.push({k:'crack',s,o:(r(5)*2-1)*(R.hw-14),n:W.length});else s+=40}return W}
// which streets and crossings are in the picture, and from where to where (V: x0, y0, x1, y1)
function rdSee(V){const D=90,at=(p,m)=>p[0]>V[0]-m&&p[0]<V[2]+m&&p[1]>V[1]-m&&p[1]<V[3]+m;RDS.forEach(R=>{if(!R.sm){R.sm=[];for(let s=0;s<R.len+D/2;s+=D)R.sm.push(rdAt(R,s))}const O=R.vs=[];let c=null;R.sm.forEach((p,i)=>{if(!at(p,R.hw+D+30)){c=null;return}const a=Math.max(0,(i-.5)*D),b=Math.min(R.len,(i+.5)*D);if(c)c[1]=b;else O.push(c=[a,b])});
  R.brs.forEach(B=>{R.vs=R.vs.flatMap(([a,b])=>[[a,Math.min(b,B[0])],[Math.max(a,B[1]),b]]).filter(q=>q[1]-q[0]>1)})});
 return{R:RDS.filter(R=>R.vs.length),X:RD_X.filter(I=>at([I.x,I.y],190)),M:RD_MID.filter(m=>at(rdAt(m.R,m.s),60))}}
// V: which piece of the map (Old Town, if you don't say). k: pixels for each unit; small ones get less detail. city: 1 past
// the edge of Old Town (no strip of grass along the sidewalk)
const RD_V0=[-120,-120,4200,RD_OLD];let RD_S=null;
function rdPaint(g,V,k,city){const C=RD_COL,S=RD_S=rdSee(V||RD_V0),RS=S.R,XS=S.X,rb=XS.some(I=>I.k=='round');if(!RS.length&&!rb)return;k=k||1;const det=k>=.4,fine=k>=.9,town=RS.filter(R=>!R.c),land=RS.filter(R=>R.c);g.save();g.lineCap='butt';g.lineJoin='round';
 const all=(L,w,col)=>L.forEach(R=>rdStroke(g,R,0,R.len,0,2*(R.hw+w),col)),disc=(rr,col)=>{if(!rb)return;g.fillStyle=col;g.beginPath();g.arc(RD_RB.x,RD_RB.y,rr,0,Math.PI*2);g.fill()},
  // land: 0 = corners with a sidewalk, 1 = where a country road comes in, 2 = both
  cor=(e,rr,col,ld)=>XS.forEach(I=>{if(I.k=='round')Object.values(I.arm).forEach(A=>rdFlare(g,A,e,col));else Object.keys(RD_COR).forEach(c=>{if(rdCor(I,c)&&(ld==2||(I.arm[c[0]].R.c||I.arm[c[1]].R.c?1:0)==(ld||0)))rdWedge(g,I,c,e,rr,col)})});
 // country roads: a dirt shoulder, sandy in the desert
 land.forEach(R=>{for(const[a,b]of R.vs)for(let s=a;s<b;s+=180){const p=rdAt(R,s+90),col=typeof arDes=='function'&&arDes(p[0],p[1])?'#c9a66d':typeof arSno=='function'&&arSno(p[0],p[1])?'#a9a79c':'#8f8a70';rdStroke(g,R,s,Math.min(b,s+182),0,2*(R.hw+14),col)}});if(land.length)cor(14,RD_CR-14,'#8f8a70',1);
 // a strip of darker grass, the sidewalk with its joints, the curb, the asphalt
 const ed=city?'#8d887d':'#3f7a35',ew=city?RD_SW+2:RD_SW+4;all(town,ew,ed);disc(ew+RD_RB.r,ed);cor(ew,6,ed);
 all(town,RD_SW,C.sw);disc(RD_RB.r+RD_SW,C.sw);cor(RD_SW,RD_CR-RD_SW,C.sw);
 if(det)town.forEach(R=>{const w=R.hw+RD_SW/2;[1,-1].forEach(q=>rdStroke(g,R,0,R.len,q*w,RD_SW,C.jt,[1.4,24.6]))});
 if(rb&&det){g.strokeStyle=C.jt;g.lineWidth=1.4;for(let i=0;i<34;i++){const a=i/34*Math.PI*2;g.beginPath();g.moveTo(RD_RB.x+Math.cos(a)*RD_RB.r,RD_RB.y+Math.sin(a)*RD_RB.r);g.lineTo(RD_RB.x+Math.cos(a)*(RD_RB.r+RD_SW),RD_RB.y+Math.sin(a)*(RD_RB.r+RD_SW));g.stroke()}}
 if(det){all(town,3,C.cb);disc(RD_RB.r+3,C.cb);cor(3,RD_CR-3,C.cb,2)}
 if(!city)rdLots(g);
 all(RS,0,C.rd);disc(RD_RB.r,C.rd);cor(0,RD_CR,C.rd,2);
 if(!det){RS.forEach(R=>rdStroke(g,R,0,R.len,0,k<.2?7:5,C.ye+'b0'));g.restore();return}
 // wear: patches, oil in the middle of the lanes, a few sealed cracks, drains and manhole covers
 RS.forEach(R=>{const ri=RDS.indexOf(R),see=s=>R.vs.some(v=>s>v[0]-20&&s<v[1]+20);if(fine)for(const[a,b]of R.vs)for(let i=Math.ceil(a/9);i*9<b;i++){const p=rdAt(R,i*9+rdH(ri,i,1)*9,(rdH(ri,i,2)*2-1)*(R.hw-4));g.fillStyle=rdH(ri,i,3)<.5?C.rd2:C.rd3;g.fillRect(p[0],p[1],3+rdH(ri,i,4)*3,2+rdH(ri,i,5)*2)}
  [1,-1].forEach(q=>rdStroke(g,R,0,R.len,q*R.hw/2,9,'#2c303522'));
  rdWear(R).forEach(w=>{if(!see(w.s))return;if(w.k=='hole'){const p=rdAt(R,w.s,w.o);g.fillStyle='#2b2f34';g.beginPath();g.arc(p[0],p[1],6,0,7);g.fill();g.strokeStyle='#565c64';g.lineWidth=1.2;g.beginPath();g.arc(p[0],p[1],4.6,0,7);g.stroke()}
   else if(w.k=='drain'){const q=rdAt(R,w.s,R.hw-3.5);g.save();g.translate(q[0],q[1]);g.rotate(q[2]);g.fillStyle='#1d2024';g.fillRect(-8,-2.5,16,5);g.fillStyle='#6b727b';for(let i=0;i<5;i++)g.fillRect(-7+i*3.2,-2.5,1.2,5);g.restore()}
   else{g.strokeStyle='#24272b';g.lineWidth=1.6;g.beginPath();for(let k=0;k<6;k++){const p=rdAt(R,w.s+k*11,w.o+(rdH(ri,w.n,k+20)-.5)*12);k?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.stroke()}})});
 rdLines(g);XS.forEach(I=>rdCross(g,I));S.M.forEach(m=>rdZebra(g,m.R,m.s,1));
 if(rb)rdRound(g);g.restore();
 if(!city&&!rdRec(g))rdStand(g,V)}
// lamps and signs beside the road, seen from above
function rdStand(g,V){const at=q=>!V||q.x>V[0]-60&&q.x<V[2]+60&&q.y>V[1]-60&&q.y<V[3]+60,old=q=>V||rdTown(q);RD_LAMPS.forEach(l=>{if(!at(l)||!old(l))return;g.fillStyle='#1f2937';g.beginPath();g.arc(l.x,l.y,3.6,0,7);g.fill();g.strokeStyle='#1f2937';g.lineWidth=2;g.beginPath();g.moveTo(l.x,l.y);g.lineTo(l.x+Math.cos(l.a)*13,l.y+Math.sin(l.a)*13);g.stroke();g.fillStyle='#fde68a66';g.beginPath();g.arc(l.x+Math.cos(l.a)*14,l.y+Math.sin(l.a)*14,9,0,7);g.fill();g.fillStyle='#fef3c7';g.fillRect(l.x+Math.cos(l.a)*14-2.5,l.y+Math.sin(l.a)*14-2.5,5,5)});RD_SIGNS.forEach(s=>{if(at(s)&&old(s))rdSign(g,s)})}
// driveways and lots: under the asphalt of the street, over its curb and sidewalk
function rdLots(g){const col={c:'#b1ada3',a:'#4b5058',p:'#c9bfa6',d:'#6b6255'};RD_LOT.forEach(q=>{const[x0,y0,x1,y1,k]=q,w=x1-x0,h=y1-y0;g.fillStyle=col[k];g.fillRect(x0,y0,w,h);
  if(k=='c'){g.strokeStyle='#98948a';g.lineWidth=1.2;for(let y=y0+34;y<y1-10;y+=34){g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke()}}
  if(k=='p'){g.fillStyle='#b8ae94';for(let x=x0,i=0;x<x1;x+=26,i++)for(let y=y0+(i%2)*13;y<y1;y+=26)g.fillRect(x,y,Math.min(13,x1-x),Math.min(13,y1-y))}
  if(k=='a'&&h>100){g.strokeStyle='#e5e7ebcc';g.lineWidth=2;for(let x=x0+8;x<=x1-6;x+=34){g.beginPath();g.moveTo(x,y1-62);g.lineTo(x,y1-8);g.stroke()}}
  // the lowered curb flares out where it meets the street
  if(k=='c'||k=='a'&&h<100){[[y0,1],[y1,-1]].forEach(([y,s])=>{const m=(x0+x1)/2,o=y+s*-6;const R=rdRoad(m,o)||rdRoad(m,y+s*4);if(!R)return;const p=rdProj(R,m,y);if(Math.abs(Math.abs(p.off)-R.hw)>12)return;const sg=p.off>0?1:-1,L=(s,off)=>rdAt(R,s,off),A=L(p.s-w/2-9,sg*(R.hw-2)),B=L(p.s-w/2,sg*(R.hw+11)),D=L(p.s+w/2,sg*(R.hw+11)),E=L(p.s+w/2+9,sg*(R.hw-2));g.fillStyle=k=='c'?col.c:col.a;rdTrace(g,[A,B,D,E]);g.closePath();g.fill()})}})}
// lane lines between the crossings: solid where you shouldn't pass, dashed where you may; a thin white line along the edge
// (worked out once for each street: k 1 solid, 0 dashed)
function rdMarks(R){if(R.mk)return R.mk;const M=R.mk=[],st=[{s:0,b:0}].concat(R.x.map(q=>({s:q.s,I:q.I})),{s:R.len,b:0}),by=(e,sd)=>{if(!e.I)return 0;const A=Object.values(e.I.arm).find(A=>A.R==R&&A.g==sd);return A?(e.I.k=='round'?RD_RB.r+62:A.ctl?A.c+36:A.walk?A.c+34:A.c+RD_CR):0},near=e=>e.I&&Object.values(e.I.arm).some(A=>A.R==R&&A.ctl);
 // a street that has the right of way keeps its lines through a side street's crossing
 for(let i=1;i<st.length;i++){const a=st[i-1].s+by(st[i-1],1),b=st[i].s-by(st[i],-1);if(b-a<20)continue;const z=b-a<420;let runs=[],cur=null;
  for(let s=a;s<=b;s+=10){const sol=(near(st[i-1])&&s<a+(z?50:110))||(near(st[i])&&s>b-(z?80:150))||rdRad(R,s)<420||RD_MID.some(m=>m.R==R&&Math.abs(m.s-s)<90)?1:0;if(!cur||cur.k!=sol){if(cur)cur.b=s;cur={k:sol,a:s,b};runs.push(cur)}}
  runs=runs.filter((q,k)=>{if(q.b-q.a<56&&k&&runs[k-1]){runs[k-1].b=q.b;return false}return true});M.push({a,b,runs})}return M}
function rdLines(g){RD_S.R.forEach(R=>rdMarks(R).forEach(m=>{if(!R.vs.some(v=>v[0]<m.b&&v[1]>m.a))return;
  m.runs.forEach(q=>{if(q.k){rdStroke(g,R,q.a,q.b,2.6,2,RD_COL.ye);rdStroke(g,R,q.a,q.b,-2.6,2,RD_COL.ye)}else rdStroke(g,R,q.a+14,q.b,0,3,RD_COL.ye,[30,28])});
  if(R.hw>40)[1,-1].forEach(sd=>rdStroke(g,R,m.a+4,m.b-4,sd*(R.hw-4),1.6,'#eef2f6aa'))}));
 RD_S.M.forEach(m=>[1,-1].forEach(q=>rdStroke(g,m.R,m.s-15,m.s+15,q*22,40,RD_COL.rd)))}
// the white bars of a crosswalk, square to the street
function rdZebra(g,R,s,mid){const p=rdAt(R,s),h=R.hw,n=Math.floor((h*2-6)/13);g.save();g.translate(p[0],p[1]);g.rotate(p[2]);g.fillStyle=RD_COL.wh+'e6';for(let i=0;i<n;i++)g.fillRect(-11,-n*6.5+3+i*13,22,7);
 // where you should wait for people, and the bumpy yellow pads at both ends
 if(mid){g.fillRect(-33,3,5,h-7);g.fillRect(28,-h+4,5,h-7)}g.fillStyle='#d9a514';[h+3,-h-11].forEach(y=>{g.fillRect(-10,y,20,8);g.fillStyle='#b98a0c';for(let k=0;k<5;k++)g.fillRect(-8.5+k*4,y+1.5,1.8,1.8),g.fillRect(-8.5+k*4,y+5,1.8,1.8);g.fillStyle='#d9a514'});g.restore()}
function rdCross(g,I){Object.values(I.arm).forEach(A=>{const R=A.R,sg=A.g;if(A.walk)rdZebra(g,R,A.s+sg*(A.cw+11),0);if(I.k=='round'){
   // the triangles you give way at, and the painted island that splits the two directions
   const p=rdAt(R,A.s+sg*(RD_RB.r+5)),h=sg>0?p[2]+Math.PI:p[2];g.save();g.translate(p[0],p[1]);g.rotate(h);g.fillStyle=RD_COL.wh;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-5,9+i*9);g.lineTo(5,5+i*9);g.lineTo(5,13+i*9);g.closePath();g.fill()}g.restore();
   const q=rdAt(R,A.s+sg*RD_RB.r),z=sg>0?q[2]:q[2]+Math.PI;g.save();g.translate(q[0],q[1]);g.rotate(z);g.fillStyle=RD_COL.cb;g.beginPath();g.moveTo(4,-6);g.lineTo(4,6);g.lineTo(28,2.5);g.lineTo(28,-2.5);g.closePath();g.fill();g.fillStyle='#8f9a86';g.beginPath();g.moveTo(6,-3.8);g.lineTo(6,3.8);g.lineTo(26,1.2);g.lineTo(26,-1.2);g.closePath();g.fill();g.restore();return}
  if(!A.ctl)return;const s=A.s+sg*(A.c+38),p=rdAt(R,s),h=sg>0?p[2]+Math.PI:p[2];
  g.save();g.translate(p[0],p[1]);g.rotate(h);g.fillStyle=RD_COL.wh;g.fillRect(-3,3,6,A.hw-7);
  if(A.ctl=='stop'){g.save();g.translate(-34,A.hw/2+1);g.rotate(Math.PI/2);g.scale(.62,1.5);g.fillStyle=RD_COL.wh+'d8';g.font='bold 18px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',0,0);g.restore()}g.restore();
  if(A.ctl=='light'){const w={E:'W',W:'E',N:'S',S:'N'},go=w[A.d],rt={E:'N',W:'S',N:'W',S:'E'}[A.d],lf={E:'S',W:'N',N:'E',S:'W'}[A.d],t=(I.arm[go]?'S':'')+(I.arm[lf]?'L':'')+(I.arm[rt]?'R':''),e=rdAt(R,A.s+sg*(A.c+84),-sg*A.hw/2);rdArrow(g,e[0],e[1],h,t)}})}
// the roundabout's island: a ring of brick trucks may drive on, then a flower bed; arrows show the way round
function rdRound(g){const Q=RD_RB,D=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(Q.x,Q.y,r,0,Math.PI*2);g.fill()};g.strokeStyle='#eef2f6aa';g.lineWidth=1.6;g.beginPath();g.arc(Q.x,Q.y,Q.isl+13,0,7);g.stroke();D(Q.isl+9,RD_COL.cb);D(Q.isl+7,'#9a5a44');
 g.strokeStyle='#7d4635';g.lineWidth=1.2;for(let i=0;i<40;i++){const a=i/40*Math.PI*2;g.beginPath();g.moveTo(Q.x+Math.cos(a)*(Q.isl-2),Q.y+Math.sin(a)*(Q.isl-2));g.lineTo(Q.x+Math.cos(a)*(Q.isl+7),Q.y+Math.sin(a)*(Q.isl+7));g.stroke()}D(Q.isl,RD_COL.cb);D(Q.isl-4,'#559b48');
 const F=['#f43f5e','#facc15','#f8fafc','#a855f7','#fb923c'];for(let i=0;i<30;i++){const a=i/30*Math.PI*2;g.fillStyle=F[i%5];g.beginPath();g.arc(Q.x+Math.cos(a)*(Q.isl-11),Q.y+Math.sin(a)*(Q.isl-11),3.2,0,7);g.fill()}
 if(!rdRec(g)){D(20,'#2f6b2a');g.fillStyle='#3c8a35';g.beginPath();g.arc(Q.x-5,Q.y-5,13,0,7);g.fill();g.fillStyle='#4ea544';g.beginPath();g.arc(Q.x-7,Q.y-8,6,0,7);g.fill()}
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,x=Q.x+Math.cos(a)*(Q.r+Q.isl+9)/2,y=Q.y+Math.sin(a)*(Q.r+Q.isl+9)/2;rdArrow(g,x,y,a-Math.PI/2,'S')}}
// ---------- the signs on the flat map: small, facing up ----------
function rdOct(g,x,y,r){g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;i?g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath()}
// what is on a sign's face, in a square from -1 to 1 (3D paints its signs with this too)
function rdFace(g,S){const T=(t,y,sz,c)=>{g.fillStyle=c;g.font=`bold ${sz}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,y)},dia=(c)=>{[[1,'#1b1b1b'],[.94,c]].forEach(([r,f])=>{g.fillStyle=f;g.beginPath();g.moveTo(0,-r);g.lineTo(r,0);g.lineTo(0,r);g.lineTo(-r,0);g.closePath();g.fill()})},k=S.k;g.lineJoin='round';g.lineCap='round';
 if(k=='stop'){g.fillStyle='#fff';rdOct(g,0,0,1);g.fill();g.fillStyle='#c81e1e';rdOct(g,0,0,.9);g.fill();T('STOP',.04,.62,'#fff')}
 else if(k=='yield'){[[1,'#d11f1f'],[.62,'#fff']].forEach(([r,c])=>{g.fillStyle=c;g.beginPath();g.moveTo(0,r*.95-.1);g.lineTo(-r,-r*.8+(1-r)*-.02);g.lineTo(r,-r*.8+(1-r)*-.02);g.closePath();g.fill()});T('YIELD',-.28,.3,'#d11f1f')}
 else if(k=='speed'){g.fillStyle='#fff';g.fillRect(-.76,-1,1.52,2);g.strokeStyle='#111';g.lineWidth=.07;g.strokeRect(-.68,-.92,1.36,1.84);T('SPEED',-.64,.38,'#111');T('LIMIT',-.27,.38,'#111');T(String(S.t),.4,.98,'#111')}
 else if(k=='ped'){dia('#c8e63a');g.fillStyle='#1b1b1b';g.beginPath();g.arc(.02,-.5,.12,0,7);g.fill();g.strokeStyle='#1b1b1b';g.lineWidth=.13;g.beginPath();g.moveTo(0,-.3);g.lineTo(-.02,.1);g.lineTo(-.22,.5);g.moveTo(-.02,.1);g.lineTo(.2,.48);g.moveTo(0,-.24);g.lineTo(-.24,-.02);g.moveTo(0,-.24);g.lineTo(.26,-.06);g.stroke()}
 else{dia('#f6c21c');g.strokeStyle='#1b1b1b';g.fillStyle='#1b1b1b';g.lineWidth=.15;
  if(k=='curve'){const s=S.r?1:-1;g.beginPath();g.moveTo(-s*.2,.55);g.quadraticCurveTo(-s*.24,-.05,s*.16,-.2);g.stroke();g.beginPath();g.moveTo(s*.52,-.34);g.lineTo(s*.06,-.46);g.lineTo(s*.24,.04);g.closePath();g.fill()}
  else if(k=='circle'){for(let i=0;i<3;i++){const a=i*2.094-.3;g.beginPath();g.arc(0,0,.4,a,a+1.35);g.stroke();const e=a-.12,x=Math.cos(e)*.4,y=Math.sin(e)*.4;g.save();g.translate(x,y);g.rotate(e-Math.PI/2);g.beginPath();g.moveTo(.22,0);g.lineTo(-.06,-.18);g.lineTo(-.06,.18);g.closePath();g.fill();g.restore()}}
  else if(k=='signal'){g.fillRect(-.2,-.56,.4,1.12);[['#ff3b30',-.34],['#ffd02e',0],['#2bd96a',.34]].forEach(([c,y])=>{g.fillStyle=c;g.beginPath();g.arc(0,y,.13,0,7);g.fill()})}}}
function rdSign(g,S){if(S.k=='name'){const u=S.up||0;[[S.ew,0,-5-u],[S.ns,0,5-u]].forEach(([t,x,y])=>{g.font='bold 8px "Trebuchet MS",sans-serif';const w=g.measureText(t).width+8;g.fillStyle='#ffffff';g.fillRect(S.x-w/2-1,S.y+y-5.5,w+2,11);g.fillStyle='#15683a';g.fillRect(S.x-w/2,S.y+y-4.5,w,9);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,S.x,S.y+y+.5)});return}
 const r=S.k=='stop'?10:S.k=='yield'?10:S.k=='speed'?10:9;g.save();g.translate(S.x,S.y);g.fillStyle='#00000040';g.beginPath();g.ellipse(2.5,4,r*.95,r*.95,0,0,7);g.fill();g.scale(r,r);rdFace(g,S);g.restore()}
