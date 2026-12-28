'use strict';
// Every city its own map (Neighborhood). Before anything else of the big map loads, this file works out which city you
// should be in and lays it out: water first, then the streets on the dry land, then what stands on each block.
//  - Next game at home (or a bye, or the offseason): your own city. Old Town, with your house, stays in the north-west and
//    everything past it is your city.
//  - Next game away: the other team's city, all of it, without Old Town (your house is a long way off; it's hidden past
//    the top edge of a taller map, so everything about it can stay where it is). citytrip.js does the
//    traveling, the hotel and the words about it.
// cityprof.js says what each city is like. The same city always comes out the same. CT is the finished plan: citygrid.js,
// roads.js, city.js, boats.js, planes.js, srace.js and the 3D files draw from it. CT.on is 0 with the switch off (or if a
// plan can't be made): then it's the old Gridiron City. Load it after league.js and before citygrid.js.
{const add=[['Career','cityMaps','Every city its own map','Your team\'s city gets its own streets, rivers, skyline and landmarks, and so does everybody else\'s. Off: Gridiron City for everyone. (Changes when you next open the Neighborhood.)'],
  ['Career','awayTrip','Away games: go to their city','When your next game is on the road, the Neighborhood is the other team\'s city. Off: you stay home.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const CT_OY=6000;                                     // away from home the city lies this much further south: Old Town is hidden past the top edge
const ctHash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return(h>>>0)%2147483646+1};
const ctR=s=>{let v=(Math.abs(s|0)%2147483646)+1;return()=>(v=(v*16807)%2147483647)/2147483647};
// ---------- which city a team plays in ----------
function ctCity(team){const t=' '+String(team||'').trim()+' ',L=t.toLowerCase();let best=null,bl=0;CTY.forEach(P=>P.m.forEach(m=>{const k=m.trim().toLowerCase(),i=L.indexOf(' '+k+' ');if(i>=0&&k.length>bl){bl=k.length;best=P}}));if(best)return best;
 // a name nobody knows: the last word is usually the nickname
 const w=String(team||'Gridiron City').trim().split(/\s+/),n=(w.length>1&&!/^(FC|SC|AFC|CF)$/i.test(w[0])?w.slice(0,-1).join(' '):w.join(' '))||'Gridiron City',h=ctHash(n.toLowerCase()),b=CTY_X[h%CTY_X.length],P=JSON.parse(JSON.stringify(b));P.n=n;P.x=1;
 if((h>>4)%2){const X=x=>11200-x,X2=x=>14000-x,sw={E:'W',W:'E',N:'N',S:'S'};P.W.forEach(q=>{if(q[0]=='sea'){if('EW'.includes(q[1])){q[1]=sw[q[1]];q[2]=X(q[2])}}else if(q[0]=='riv')q[2].forEach(p=>p[0]=X(p[0]));else q[1]=X(q[1])});P.dc[0]=X(P.dc[0]);(P.mt||[]).forEach(m=>m[0]=X2(m[0]));if(P.pt)P.pt.slice(1).forEach(m=>m[0]=X2(m[0]));if(P.port)P.port[0]=X(P.port[0]);if(P.rg)P.rg=P.rg[0]+P.rg[3]+P.rg[2]+P.rg[1]}
 return P}
// where you should be right now: {team: whose city, away: 1 if it's theirs, opp}
function ctWant(){try{
  if(typeof TOWN!='undefined'){const q=new URLSearchParams(location.search),t=q.get('city');return t?{team:t,away:q.get('away')=='1'?1:0,opp:q.get('opp')||'',col:(q.get('col')||'').split(',').filter(c=>/^#[0-9a-f]{6}$/i.test(c)),own:q.get('own')||t}:null}
  if(typeof R=='undefined'||!R||!R.me||!R.lg||!R.lg.t||!R.lg.t[0])return null;const own=R.lg.t[0].n,o={team:own,away:0,opp:'',own};if(typeof feat=='function'&&!feat('awayTrip')||R.stage)return o;
  const i=typeof nextOpp=='function'?nextOpp():-1;if(i==null||i<0||!R.lg.t[i])return o;o.opp=R.lg.t[i].n;const home=R.lg.po?R.lg.t[0].w>=R.lg.t[i].w:(R.lg.wk+i)%2==0;if(!home){o.team=R.lg.t[i].n;o.away=1}return o}catch(e){console.error(e);return null}}
const ctKey=w=>w?ctCity(w.team).n+(w.away?'*':''):'';
// ---------- fields: a number for every place on the map, on a coarse grid with smooth values in between ----------
function ctRas(f,s,x0,y0,x1,y1){const nx=Math.ceil((x1-x0)/s)+1,ny=Math.ceil((y1-y0)/s)+1,v=new Float32Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[j*nx+i]=f(x0+i*s,y0+j*s);return{s,x0,y0,nx,ny,v}}
function ctGet(F,x,y){let u=(x-F.x0)/F.s,w=(y-F.y0)/F.s;if(!(u>0))u=0;else if(u>F.nx-1.001)u=F.nx-1.001;if(!(w>0))w=0;else if(w>F.ny-1.001)w=F.ny-1.001;const i=u|0,j=w|0,a=u-i,b=w-j,k=j*F.nx+i,v=F.v;return(v[k]*(1-a)+v[k+1]*a)*(1-b)+(v[k+F.nx]*(1-a)+v[k+F.nx+1]*a)*b}
// walk over the squares of a field: full(x0, y0, x1, y1) for a row of squares that is below `lev` all over, part(points) for
// the wet part of a square on the edge, edge(a, b) for the line in between
function ctWalk(F,lev,X0,Y0,X1,Y1,o){const s=F.s,i0=Math.max(0,Math.floor((X0-F.x0)/s)),i1=Math.min(F.nx-1,Math.ceil((X1-F.x0)/s)),j0=Math.max(0,Math.floor((Y0-F.y0)/s)),j1=Math.min(F.ny-1,Math.ceil((Y1-F.y0)/s)),v=F.v;
 for(let j=j0;j<j1;j++){const y=F.y0+j*s;let run=-1;for(let i=i0;i<=i1;i++){let n=0,a=0,b=0,c=0,d=0;if(i<i1){const k=j*F.nx+i;a=v[k]-lev;b=v[k+1]-lev;c=v[k+F.nx+1]-lev;d=v[k+F.nx]-lev;n=(a<0)+(b<0)+(c<0)+(d<0)}
   if(n==4){if(run<0)run=i;continue}if(run>=0){if(o.full)o.full(F.x0+run*s,y,F.x0+i*s,y+s);run=-1}if(!n)continue;
   const x=F.x0+i*s,P=[[x,y,a],[x+s,y,b],[x+s,y+s,c],[x,y+s,d]],L=[],E=[];for(let q=0;q<4;q++){const A=P[q],B=P[(q+1)%4];if(A[2]<0)L.push([A[0],A[1]]);if((A[2]<0)!=(B[2]<0)){const t=A[2]/(A[2]-B[2]),p=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];L.push(p);E.push(p)}}
   if(o.part)o.part(L);if(o.edge&&E.length>1)for(let q=0;q+1<E.length;q+=2)o.edge(E[q],E[q+1])}}}
// the same as a shape on a picture
function ctIso(g,F,lev,X0,Y0,X1,Y1){g.beginPath();ctWalk(F,lev,X0,Y0,X1,Y1,{full:(a,b,c,d)=>{g.moveTo(a,b);g.lineTo(c,b);g.lineTo(c,d);g.lineTo(a,d);g.closePath()},part:L=>{L.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}})}
function ctEdge(g,F,lev,X0,Y0,X1,Y1){g.beginPath();ctWalk(F,lev,X0,Y0,X1,Y1,{edge:(a,b)=>{g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1])}})}
// a smooth line through a river's points
function ctCurve(P){const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.min(12,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/260)));for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t,q=m=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t2+(3*b[m]-a[m]-3*c[m]+d[m])*t3);o.push([q(0),q(1)])}}o.push(P[P.length-1].slice());return o}
// ---------- the plan ----------
function ctPlan(P,away,ext){ext=ext||0;
 const sd=ctHash(P.n),rr=ctR(sd),C={on:1,away,P,n:P.n,seed:sd},home=!away,W=14000,H=11000,hb=P.hb||4300,box=Object.assign([700,10470,2560,7590],P.box||[]),HX=7480,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sw=22,IN=67;
 C.hb=home?hb:0;const yF=home?hb+140:0;
 const nz=(s,q)=>.62*Math.sin(s/430+q*1.7)+.38*Math.sin(s/191+q*2.9);
 // ---------- the airport: 5,850 x 2,750 of flat land south of the city (carved out of the sea if need be) ----------
 // ---------- the lines the streets can run on ----------
 const gx=P.gx||495,gy=P.gy||470,cut=(A)=>{const L=[A[0]];for(let k=1;k<A.length;k++){const a=A[k-1],b=A[k],n=Math.max(1,Math.round((b-a)/gx));for(let q=1;q<=n;q++)L.push(q<n?Math.round(a+(b-a)*q/n+(rr()-.5)*Math.min(70,Math.max(0,(b-a)/n-440))):b)}return L};
 {let x0=box[0],x1=box[1];if(home){if(x0>2130)x0=2130;if(x1<8360)x1=8030}const A=[2605,4025,8030].filter(x=>x>x0+330&&x<x1-330);C.X=cut([x0,...A,x1])}
 {const L=[],dn=box[3]-4440,n=Math.max(1,Math.round(dn/gy)),top=home?yF:box[2];for(let q=n;q>=0;q--)L.unshift(Math.round(4440+dn*q/n));if(top<4300){const up=4440-top,m=Math.max(1,Math.round(up/gy));for(let q=1;q<=m;q++)L.unshift(Math.round(4440-up*q/m))}C.Y=L}
 const X=C.X,Y=C.Y,nx=X.length,ny=Y.length,dc=P.dc;
 // ---------- water and land ----------
 const prim=(q,i)=>{const s=i*3.1+sd%17;if(q[0]=='sea'){const d=q[2],w=q[3]||120;return q[1]=='W'?(x,y)=>x-d-w*nz(y,s):q[1]=='E'?(x,y)=>d+w*nz(y,s)-x:q[1]=='N'?(x,y)=>y-d-w*nz(x,s):(x,y)=>d+w*nz(x,s)-y}
  if(q[0]=='lake')return(x,y)=>{const a=(x-q[1])/q[3],b=(y-q[2])/q[4],t=Math.atan2(b,a);return(Math.sqrt(a*a+b*b)/(1+.05*Math.sin(t*3+s)+.035*Math.sin(t*5+s*2))-1)*Math.min(q[3],q[4])};
  if(q[0]=='riv'){const L=ctCurve(q[2]),w=q[1]/2;return(x,y)=>{let m=1e18;for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k],dx=b[0]-a[0],dy=b[1]-a[1],t=cl(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1),u=a[0]+dx*t-x,v=a[1]+dy*t-y,d=u*u+v*v;if(d<m)m=d}return Math.sqrt(m)-w-Math.min(26,w*.12)*nz(x+y*.7,s)}}return null},
  wet=P.W.filter(q=>q[0]!='isl').map(prim),isl=P.W.filter(q=>q[0]=='isl').map((q,i)=>(x,y)=>{const a=(x-q[1])/q[3],b=(y-q[2])/q[4],t=Math.atan2(b,a);return(1+.05*Math.sin(t*3+i*2)-Math.sqrt(a*a+b*b))*Math.min(q[3],q[4])}),
  // how far inside a box (minus: outside)
  inB=(x,y,a,b,c,d)=>{const u=Math.min(x-a,c-x),v=Math.min(y-b,d-y);return u<0&&v<0?-Math.hypot(u,v):Math.min(u,v)};
 const gE=y=>HX+46*Math.sin(y/170)+14*Math.sin(y/61);
 let AP=null;const near8=X.reduce((a,x)=>Math.abs(x-8030)<Math.abs(a-8030)?x:a,X[0]),k8=X.indexOf(near8);
 const raw=(x,y)=>{let w=1e5;for(const f of wet)w=Math.min(w,f(x,y));for(const f of isl)w=Math.max(w,f(x,y));
  if(home){w=Math.max(w,inB(x,y,-3e4,-3e4,HX,2776));w=Math.min(w,-Math.min(y-2776,hb+30*nz(x,4)*(x<300||hb<4300?1:0)-y,gE(y)-x));w=Math.max(w,inB(x,y,7540,2380,8340,4480),inB(x,y,X[Math.max(0,k8-Math.max(1,ext))]-100,4320,8180,4575),inB(x,y,2440,hb-8,4190,yF+(ext?590:130)),ext?inB(x,y,7440,4300,8600,5010):-1e5)}
  if(AP)w=Math.max(w,70+inB(x,y,AP.x0,AP.y0,AP.x1,AP.y1));return w};
 const mts=(P.mt||[]).map(m=>({x:m[0],y:m[1],rx:m[2],ry:m[3],h:m[4]})).map(m=>home&&m.x-m.rx<8500&&m.y-m.ry<4500?Object.assign(m,{x:14000-m.x}):m).filter(m=>!(home&&m.x-m.rx<8500&&m.y-m.ry<4500)&&m.x-m.rx<W&&m.x+m.rx>0);
 {const cand=[];X.forEach((x,i)=>{if(x<2500||x>9900)return;let b=null;X.forEach(q=>{const d=q-x;if(d>880&&d<1560&&(!b||Math.abs(d-1140)<Math.abs(b-x-1140)))b=q});if(!b)return;const dx=x-7500;let n=0,w=0;for(let u=5450;u<=11300;u+=390)for(let v=7690;v<=10440;v+=390){n++;if(raw(u+dx,v)<30)w++}const hit=mts.some(m=>m.x+m.rx>5250+dx&&m.x-m.rx<11500+dx&&m.y+m.ry>7500);cand.push({dx,x,b,s:w/n*3+(hit?4:0)+rr()*.25+Math.abs(dx+400)/14000})});cand.sort((a,b)=>a.s-b.s);const q=cand[0];AP=C.AP={dx:q.dx,dy:0,xa:q.x,xb:q.b,x0:5450+q.dx,y0:7690,x1:11300+q.dx,y1:10440}}
 const F=C.F=ctRas(raw,80,-640,-640,W+640,H+640),w=(x,y)=>ctGet(F,x,y);C.raw=raw;C.w=w;
 // a different kind of country (woods, snow, farms, desert)
 if(P.pt){const E=P.pt.slice(1),f=(x,y)=>{let m=1e5;E.forEach((q,i)=>{const a=(x-q[0])/q[2],b=(y-q[1])/q[3];m=Math.min(m,(Math.sqrt(a*a+b*b)-1)*Math.min(q[2],q[3]))});return m+90*nz(x+y*.4,3)+60*nz(y-x*.3,7)};C.pk=P.pt[0];C.FP=ctRas(f,160,-640,-640,W+640,H+640);C.rawP=f}
 const mtn=(x,y,k)=>mts.some(m=>Math.hypot((x-m.x)/m.rx,(y-m.y)/m.ry)<(k||1.14));C.MT=mts;
 // ---------- which squares of the grid are city: everything near the middle, in a shape that isn't a box ----------
 const cx0=(X[0]+X[nx-1])/2,cy0=(Y[0]+Y[ny-1])/2,rx=(X[nx-1]-X[0])/2,ry=(Y[ny-1]-Y[0])/2,no=(x,y)=>home&&(y<4430&&x>7560&&x<8500||y<yF-40&&x<7560);
 const cell=[];for(let i=0;i<nx-1;i++){cell.push([]);for(let j=0;j<ny-1;j++){const x=(X[i]+X[i+1])/2,y=(Y[j]+Y[j+1])/2,q=Math.pow(Math.pow(Math.abs(x-cx0)/rx,2.8)+Math.pow(Math.abs(y-cy0)/ry,2.8),1/2.8)+.13*Math.sin(i*1.7+sd%7)+.09*Math.sin(j*2.3+sd%11)+.05*Math.sin(i*3.1+j*2.7);let lo=1e9,hi=-1e9;for(let u=0;u<5;u++)for(let v=0;v<5;v++){const z=w(X[i]+(X[i+1]-X[i])*u/4,Y[j]+(Y[j+1]-Y[j])*v/4);lo=Math.min(lo,z);hi=Math.max(hi,z)}
   const keep=home&&(y>yF-60&&y<yF+520&&x>2500&&x<4130||Math.abs(x-near8)<520&&y>4400&&y<4960);cell[i].push({x,y,i,j,lo,hi,on:(q<1.02||keep)&&hi>40&&!mtn(x,y,1.2)&&!no(x,y)&&!(home&&y<4430&&x>8500&&y<2700)})}}
 const cAt=(i,j)=>i>=0&&j>=0&&i<nx-1&&j<ny-1?cell[i][j]:null;
 // ---------- the streets: every side of those squares that stays dry ----------
 const VE=X.map(()=>Y.map(()=>0)),HE=X.map(()=>Y.map(()=>0)),VB=X.map(()=>Y.map(()=>0)),HB=X.map(()=>Y.map(()=>0));       // V: down from (i, j), H: right from (i, j). VB, HB: too wet
 const dry=(x0,y0,x1,y1)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/55);let r=1;for(let k=0;k<=n;k++){const x=x0+(x1-x0)*k/n,y=y0+(y1-y0)*k/n;if(no(x,y)||mtn(x,y))return-1;if(w(x,y)<66)r=0}return r};
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(j<ny-1){const a=cAt(i-1,j),b=cAt(i,j),d=dry(X[i],Y[j],X[i],Y[j+1]);if(d==1&&(a&&a.on||b&&b.on))VE[i][j]=1;else if(d==0)VB[i][j]=1}if(i<nx-1){const a=cAt(i,j-1),b=cAt(i,j),d=dry(X[i],Y[j],X[i+1],Y[j]);if(d==1&&(a&&a.on||b&&b.on))HE[i][j]=1;else if(d==0)HB[i][j]=1}}
 const arms=(i,j)=>({n:j>0?VE[i][j-1]:0,s:j<ny-1?VE[i][j]:0,w:i>0?HE[i-1][j]:0,e:i<nx-1?HE[i][j]:0}),deg=(i,j)=>{const a=arms(i,j);return(a.n?1:0)+(a.s?1:0)+(a.w?1:0)+(a.e?1:0)};
 // ---------- bridges: first the ones that hold the city together, then a few more ----------
 C.BR=[];const cand=[];
 {const scan=(v,a)=>{const N=v?ny:nx,L=v?Y:X,at=t=>v?w(X[a],t):w(t,Y[a]),E=v?VE[a]:null,has=(k)=>v?deg(a,k):deg(k,a),bad=k=>v?VB[a][k]:HB[k][a],on=k=>v?VE[a][k]:HE[k][a];for(let k=0;k<N-1;k++){if(!has(k)||on(k)||!bad(k))continue;let e=k;while(e<N-1&&bad(e)&&!on(e)){e++;if(has(e))break}if(!has(e)||e==k)continue;
    let p=null,q=null,m=1e9;for(let t=L[k];t<=L[e];t+=20){const z=at(t);m=Math.min(m,z);if(z<44){if(p==null)p=t;q=t}}if(p==null||m>-45)continue;p-=50;q+=50;if(p<L[k]+76||q>L[e]-76||q-p>(P.bl||1750)||q-p>-m*3.2+260)continue;const mid=(p+q)/2;cand.push({v,a,k,e,p,q,len:q-p,x:v?X[a]:mid,y:v?mid:Y[a]})}};for(let i=0;i<nx;i++)scan(1,i);for(let j=0;j<ny;j++)scan(0,j)}
 const id=(i,j)=>i*100+j,par=new Map(),find=k=>{let p=par.get(k);if(p==null){par.set(k,k);return k}while(p!=par.get(p))p=par.get(p);par.set(k,p);return p},join=(a,b)=>{a=find(a);b=find(b);if(a!=b){par.set(a,b);return true}return false};
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(VE[i][j])join(id(i,j),id(i,j+1));if(HE[i][j])join(id(i,j),id(i+1,j))}
 // how many places hang together with each place
 const size=()=>{const m=new Map();for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(deg(i,j)){const f=find(id(i,j));m.set(f,(m.get(f)||0)+1)}return m};
 const put=b=>{for(let k=b.k;k<b.e;k++)if(b.v){VE[b.a][k]=2;join(id(b.a,k),id(b.a,k+1))}else{HE[k][b.a]=2;join(id(k,b.a),id(k+1,b.a))}const h=Math.round(cl(b.len*.072,24,118)),o=b.v?{x:X[b.a],y0:Math.round(b.p),y1:Math.round(b.q),h}:{ew:1,y:Y[b.a],x0:Math.round(b.p),x1:Math.round(b.q),h};if(P.big&&b.len>900&&!C.BR.some(q=>q.big))o.big=1;o.c=P.bc;C.BR.push(o);b.on=1},ends=b=>b.v?[id(b.a,b.k),id(b.a,b.e)]:[id(b.k,b.a),id(b.e,b.a)],clash=(b,f)=>cand.some(o=>o.on&&o!=b&&(o.v==b.v?!f&&Math.abs(o.v?X[o.a]-X[b.a]:Y[o.a]-Y[b.a])<(P.nb>6?430:860)&&Math.min(o.q,b.q)>Math.max(o.p,b.p)-100:Math.abs(o.x-b.x)<b.len/2+o.len/2+150&&Math.abs(o.y-b.y)<b.len/2+o.len/2+150&&(b.v?X[b.a]>o.p-90&&X[b.a]<o.q+90&&Y[o.a]>b.p-90&&Y[o.a]<b.q+90:X[o.a]>b.p-90&&X[o.a]<b.q+90&&Y[b.a]>o.p-90&&Y[b.a]<o.q+90)));
 cand.sort((a,b)=>a.len-b.len);{cand.forEach(b=>{const S=size(),[p,q]=ends(b);if(find(p)!=find(q)&&Math.min(S.get(find(p))||0,S.get(find(q))||0)>3&&!clash(b,1)){join(p,q);put(b)}})}
 cand.slice().sort((a,b)=>Math.hypot(a.x-dc[0],a.y-dc[1])+a.len-Math.hypot(b.x-dc[0],b.y-dc[1])-b.len).forEach(b=>{if(b.on||C.BR.length>=(P.nb==null?5:P.nb)||clash(b))return;const[p,q]=ends(b);if(find(p)!=find(q))return;put(b)});
 // only the biggest piece stays (at home: the piece Old Town's bridges come to)
 const kill=(i,j)=>{if(j<ny-1)VE[i][j]=0;if(i<nx-1)HE[i][j]=0;if(j>0)VE[i][j-1]=0;if(i>0)HE[i-1][j]=0};
 {const S=size();let m=null,b=0;S.forEach((v,k)=>{if(v>b){b=v;m=k}});for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)if(deg(i,j)&&find(id(i,j))!=m)kill(i,j)}
 // ---------- the big ones: the stadium and the main park take four squares each ----------
 const whole=(i,j)=>{const c=cAt(i,j);return c&&c.on&&c.lo>60&&VE[i][j]==1&&VE[i+1][j]==1&&HE[i][j]==1&&HE[i][j+1]==1},big=(want,used)=>{let b=null,bs=1e9;for(let i=0;i<nx-2;i++)for(let j=0;j<ny-2;j++){if(![[0,0],[1,0],[0,1],[1,1]].every(([a,c])=>whole(i+a,j+c)&&!used.has((i+a)+','+(j+c))))continue;const x=X[i+1],y=Y[j+1];if(home&&((Math.abs(x-2605)<9||Math.abs(x-4025)<9)&&y<yF+900||Math.abs(x-near8)<9&&y<4900))continue;const s=Math.abs(Math.hypot((x-dc[0])/gx,(y-dc[1])/gy)-want)+rr()*.4;if(s<bs){bs=s;b=[i,j]}}if(b)[[0,0],[1,0],[0,1],[1,1]].forEach(([a,c])=>used.add((b[0]+a)+','+(b[1]+c)));return b};
 const used=new Set(),G=big(Math.min(4.2,P.core+1.6),used),PK=big(P.core*.55+1.3,used),inner=q=>{if(!q)return;const[i,j]=q;VE[i+1][j]=VE[i+1][j+1]=HE[i][j+1]=HE[i+1][j+1]=0};inner(G);inner(PK);
 const oldI=home?[2605,4025].map(x=>X.indexOf(x)):[],isOld=(i,j)=>home&&j==0&&Y[0]==yF&&oldI.includes(i),is8=(i,j)=>home&&X[i]==8030&&Y[j]==4440;
 // ---------- the roads out of town ----------
 const roads=C.roads=[],need=new Map(),lines=()=>{const L=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){if(VE[i][j])L.push([X[i],Y[j],X[i],Y[j+1]]);if(HE[i][j])L.push([X[i],Y[j],X[i+1],Y[j]])}return L};
 const segD=(q,x,y)=>Math.hypot(Math.max(q[0]-x,0,x-q[2]),Math.max(q[1]-y,0,y-q[3]));
 const leg=(a,b,o)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),L=o.L,n=Math.ceil(l/45),R=[];let run=null;for(let k=0;k<=n;k++){const t=k/n*l,x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;if(mtn(x,y,1.2)||home&&x<8480&&y<4430)return null;if(!o.ap&&x>AP.x0-170&&x<AP.x1+170&&y>AP.y0-110&&y<AP.y1+110)return null;if(x>0&&y>0&&x<W&&y<H&&t>o.t0&&t<l-o.t1&&L.some(q=>segD(q,x,y)<165))return null;if(x<0||y<0||x>W||y>H)continue;if(w(x,y)<62){if(!run)R.push(run=[t,t]);run[1]=t}else run=null}
  for(const q of R){q[0]-=55;q[1]+=55;if(q[1]-q[0]>1700||q[0]<100||q[1]>l-100)return null}for(let k=1;k<R.length;k++)if(R[k][0]-R[k-1][1]<130)return null;return R};
 const road=(k,n,Q,from,to,o)=>{o=o||{};if(roads.some(r=>r.from&&from&&r.from+''==from+''||r.to&&from&&r.to+''==from+''))return 0;const L=lines(),B=[];for(let i=1;i<Q.length;i++){const q=leg(Q[i-1],Q[i],{L,ap:o.ap,t0:i==1?170:-1,t1:i==Q.length-1&&to?170:-1});if(!q)return 0;B.push(q)}
  // two roads side by side look silly
  if(!o.ap)for(const r of roads)for(let i=1;i<r.Q.length;i++)for(let j=1;j<Q.length;j++){const a=r.Q[i-1],b=r.Q[i],c=Q[j-1],d=Q[j],v=a[0]==b[0],u=c[0]==d[0];if(v==u){const m=v?0:1,z=1-m;if(Math.abs(a[m]-c[m])<520&&Math.min(Math.max(a[z],b[z]),Math.max(c[z],d[z]))-Math.max(Math.min(a[z],b[z]),Math.min(c[z],d[z]))>200)return 0}}
  roads.push({k,n,Q,from,to,B,mph:o.mph||55,r:o.r||170});return 1};
 const okN=(i,j)=>deg(i,j)>=2&&!isOld(i,j)&&!is8(i,j)&&(()=>{const a=arms(i,j);return!!(a.e||a.w)&&!!(a.n||a.s)&&deg(i,j)<4})(),
  bot=i=>{for(let j=ny-1;j>=0;j--)if(deg(i,j))return okN(i,j)&&!arms(i,j).s?j:-1;return-1},topN=i=>{for(let j=0;j<ny;j++)if(deg(i,j))return okN(i,j)&&!arms(i,j).n?j:-1;return-1},lft=j=>{for(let i=0;i<nx;i++)if(deg(i,j))return okN(i,j)&&!arms(i,j).w?i:-1;return-1},rgt=j=>{for(let i=nx-1;i>=0;i--)if(deg(i,j))return okN(i,j)&&!arms(i,j).e?i:-1;return-1};
 const mix=L=>L.map(v=>[rr(),v]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]),cols=X.map((_,i)=>i),rows=Y.map((_,j)=>j),byR=mix(rows),byC=mix(cols),nm=(d,i)=>(P.rd&&P.rd[i])||d;
 // to the airport
 {const ia=X.indexOf(AP.xa),ib=X.indexOf(AP.xb),t=(p,q)=>{const a=bot(p),b=bot(q);return a>=0&&b>=0&&road('loop','Airport Loop',[[X[p],Y[a]],[X[p],8110],[X[q],8110],[X[q],Y[b]]],[p,a],[q,b],{ap:1,mph:35,r:100})};let ok=t(ia,ib);for(let d=1;d<5&&!ok;d++)for(const[p,q]of[[ia-d,ib],[ia,ib+d],[ia+d,ib],[ia,ib-d],[ia-d,ib+d]])if(!ok&&p>=0&&q<nx&&q>p&&X[q]-X[p]>520)ok=t(p,q);
  if(!ok)for(const p of cols.slice().sort((a,b)=>Math.abs(X[a]-AP.xa)-Math.abs(X[b]-AP.xa))){const a=bot(p);if(a<0)continue;const e=[AP.x0+260,AP.x1-420].find(e=>road('loop','Airport Road',[[X[p],Y[a]],[X[p],8110],[X[p]>AP.x0+1500?-90:14090,8110]],[p,a],null,{ap:1,mph:35,r:100}));if(e){ok=1;break}}C.air=ok?1:0}
 const yS=10700,xE=Math.max(12050,Math.min(13350,box[1]+1700)),lo=cols.filter(i=>X[i]<AP.x0-190),hi=cols.filter(i=>X[i]>AP.x1+190),sth=mix(lo).concat(mix(hi));
 let ring=null;
 for(const i of sth){const a=bot(i);if(a<0||ring)continue;const p=[X[i],Y[a]],s=[X[i],yS];if(xE>AP.x1+240)for(const j of byR){const e=rgt(j);if(e>=0&&Y[j]<Y[ny-1]-300&&road('ring','Ring Rd',[p,s,[xE,yS],[xE,Y[j]],[X[e],Y[j]]],[i,a],[e,j])){ring=roads[roads.length-1];break}}
  if(!ring&&(road('ring','Ring Rd',[p,s,[14090,yS]],[i,a],null)||road('ring','Ring Rd',[p,s,[-90,yS]],[i,a],null)))ring=roads[roads.length-1]}
 {let n=0;for(const i of sth){const a=bot(i);if(a<0||n>1)continue;const x=X[i],on=ring&&ring.Q.some((q,k)=>k&&q[1]==yS&&ring.Q[k-1][1]==yS&&x>Math.min(q[0],ring.Q[k-1][0])+500&&x<Math.max(q[0],ring.Q[k-1][0])-500);if(on?road('cedar'+n,['Cedar Rd','Mill Rd'][n],[[x,Y[a]],[x,yS]],[i,a],null):road('cedar'+n,['Cedar Rd','Mill Rd'][n],[[x,Y[a]],[x,H+90]],[i,a],null))n++}}
 {let n=0;for(const j of byR.slice().sort((a,b)=>Math.abs(Y[a]-dc[1]-300)-Math.abs(Y[b]-dc[1]-300))){const e=rgt(j);if(e>=0&&n<2&&road('east'+n,['Route 66','County Road 9'][n],[[X[e],Y[j]],[W+90,Y[j]]],[e,j],null))n++}}
 {let n=0;for(const j of byR){const e=lft(j);if(e>=0&&n<2&&road('west'+n,['Old Mill Rd','Shore Rd'][n],[[X[e],Y[j]],[-90,Y[j]]],[e,j],null))n++}}
 // up north: a loop into the hills and a road out of the map
 {const N=byC.filter(i=>topN(i)>=0&&(!home||X[i]>8500));let ok=0;for(const i of N)for(const k of N)for(const y of[900,1350,1800])if(!ok&&X[k]-X[i]>1100&&X[k]-X[i]<3900&&y<Math.min(Y[topN(i)],Y[topN(k)])-900)ok=road('summit','Summit Rd',[[X[i],Y[topN(i)]],[X[i],y],[X[k],y],[X[k],Y[topN(k)]]],[i,topN(i)],[k,topN(k)]);
  let n=0;for(const i of N)if(n<(home?1:2)&&road('north'+n,['Northern Hwy','Quarry Rd'][n],[[X[i],Y[topN(i)]],[X[i],-90]],[i,topN(i)],null))n++}
 // ---------- streets that go nowhere are taken out, again and again, until every one leads on ----------
 const xa=new Map(),cnt=()=>{xa.clear();const add=(q,d)=>{if(!q)return;const k=id(q[0],q[1]);xa.set(k,(xa.get(k)||'')+d)},dir=(a,b)=>b[0]>a[0]?'e':b[0]<a[0]?'w':b[1]>a[1]?'s':'n';roads.forEach(r=>{add(r.from,dir(r.Q[0],r.Q[1]));add(r.to,dir(r.Q[r.Q.length-1],r.Q[r.Q.length-2]))});if(home){oldI.forEach(i=>add([i,0],'n'));add([k8,Y.indexOf(4440)],'n')}},all=(i,j)=>deg(i,j)+(xa.get(id(i,j))||'').length;
 for(let t=0;t<60;t++){cnt();let ch=0;for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const n=all(i,j);if(n==1&&deg(i,j)==1){// take out the whole bridge if it's one
    let[a,b]=[i,j];const A=arms(a,b),d=A.n?[0,-1]:A.s?[0,1]:A.w?[-1,0]:[1,0];for(;;){const v=d[0]?HE[d[0]>0?a:a-1][b]:VE[a][d[1]>0?b:b-1];if(!v)break;if(d[0])HE[d[0]>0?a:a-1][b]=0;else VE[a][d[1]>0?b:b-1]=0;a+=d[0];b+=d[1];if(v!=2||deg(a,b))break}ch=1}}
  // a country road has to leave from a real crossing
  for(let k=roads.length-1;k>=0;k--){const r=roads[k],bad=q=>q&&(all(q[0],q[1])<3||!deg(q[0],q[1]));if(bad(r.from)||bad(r.to)){roads.splice(k,1);ch=1;if(r.k=='ring')for(let q=roads.length-1;q>=0;q--){const c=roads[q],e=c.Q[c.Q.length-1];if(!/^cedar/.test(c.k)||e[1]!=yS)continue;e[1]=H+90;const B=leg(c.Q[0],e,{L:lines(),t0:170,t1:-1});if(B)c.B=[B];else roads.splice(q,1)}break}}if(!ch)break}
 // bridges that went with them
 C.BR=C.BR.filter(b=>{const v=!b.ew,a=v?X.indexOf(b.x):Y.indexOf(b.y),m=v?(b.y0+b.y1)/2:(b.x0+b.x1)/2,L=v?Y:X;let k=0;while(k<L.length-2&&L[k+1]<m)k++;return v?VE[a][k]:HE[k][a]});
 // ---------- names ----------
 const pool=mix(P.st||[]).concat(mix(CTY_ST)),seen=new Set(),name=suf=>{let n='';while(pool.length&&(!n||seen.has(n)))n=pool.shift();seen.add(n);if(!n)n='Street '+seen.size;return/(Blvd|Way|Road|Row|Vía|Mile|Broadway|Springs|River|Shore|Dr)$/.test(n)||/^(the|La|Las) /i.test(n)?n:`${n} ${suf}`};
 const cn=X.map((_,i)=>name(['Ave','Ave','St','Blvd'][i%4])),rn=Y.map(()=>name('St')),mc=X.reduce((b,x,i)=>Math.abs(x-dc[0])<Math.abs(X[b]-dc[0])?i:b,0),mr=Y.reduce((b,y,j)=>Math.abs(y-dc[1])<Math.abs(Y[b]-dc[1])?j:b,0);
 if(home)oldI.forEach((i,k)=>cn[i]=['East Ave','Far East Ave'][k]);
 // ---------- runs: straight pieces of street as long as they go ----------
 const runs=[];for(let i=0;i<nx;i++)for(let j=0;j<ny-1;j++)if(VE[i][j]&&!(j&&VE[i][j-1])){let e=j;while(e<ny-1&&VE[i][e])e++;runs.push({v:1,i,j0:j,j1:e,x0:X[i],y0:Y[j],x1:X[i],y1:Y[e],n:cn[i],m:i==mc?45:35})}for(let j=0;j<ny;j++)for(let i=0;i<nx-1;i++)if(HE[i][j]&&!(i&&HE[i-1][j])){let e=i;while(e<nx-1&&HE[e][j])e++;runs.push({v:0,j,i0:i,i1:e,x0:X[i],y0:Y[j],x1:X[e],y1:Y[j],n:rn[j],m:j==mr?45:35})}
 const RD=C.RD=runs.map(r=>[r.x0,r.y0,r.x1,r.y1,r.n,0]);runs.forEach((r,k)=>{if(r.v&&r.j0==0&&isOld(r.i,0))RD[k][1]=2640});
 roads.forEach(r=>r.Q.forEach((q,i)=>{if(!i)return;const p=r.Q[i-1];RD.push([Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),r.n,1])}));
 // where they cross
 const XX=C.XX=[];RD.forEach(v=>{if(v[0]!=v[2])return;RD.forEach(h=>{if(h[1]!=h[3]||h[1]<v[1]||h[1]>v[3]||v[0]<h[0]||v[0]>h[2])return;const x=v[0],y=h[1];let c=XX.find(q=>q.x==x&&q.y==y);if(!c)XX.push(c={x,y,n:0,s:0,e:0,w:0});if(y>v[1])c.n=1;if(y<v[3])c.s=1;if(x>h[0])c.w=1;if(x<h[2])c.e=1;if(v[5]||h[5])c.c=1})});
 if(home){const c=XX.find(q=>q.x==8030&&q.y==4440);if(c)c.n=1;C.h9=!!c;if(ext<k8&&(!c||c.n+c.s+c.e+c.w<3||oldI.some(i=>{let j=0,ok=0;for(;;){const c=XX.find(q=>q.x==X[i]&&q.y==Y[j]);if(c&&c.n+c.s+c.e+c.w>2)ok=1;if(j>=ny-1||!VE[i][j])break;j++}return!ok})))return ctPlan(P,away,ext+1)}
 const xAt=(x,y)=>XX.find(q=>q.x==x&&q.y==y),na=c=>c?c.n+c.s+c.e+c.w:0;
 // ---------- streets for roads.js: runs that meet at a corner become one street with a bend ----------
 const D=C.DEF=[];C.old={};
 if(home)oldI.forEach((i,q)=>{const k=runs.findIndex(r=>r.v&&r.i==i&&r.j0==0);let y=yF;if(k>=0){const r=runs[k];for(let j=r.j0;j<=r.j1;j++)if(na(xAt(X[i],Y[j]))>=3)y=Y[j];if(y<r.y1){r.y0=y;r.j0=Y.indexOf(y)}else runs.splice(k,1)}else{const c=xAt(X[i],yF);if(c)c.n=1}{let c=xAt(X[i],y);if(!c)XX.push(c={x:X[i],y,n:1,s:1,e:0,w:0});if(na(c)<3)c.force=1}C.old[['east','fe'][q]]=y});
 {const end=(r,e)=>e?[r.x1,r.y1]:[r.x0,r.y0],cor=p=>{const c=xAt(p[0],p[1]);return c&&na(c)==2&&(c.n+c.s)==1?c:null},cross=(a,b)=>{if(a.v==b.v)return a.v?a.x0==b.x0&&a.y0<=b.y1&&b.y0<=a.y1:a.y0==b.y0&&a.x0<=b.x1&&b.x0<=a.x1;const v=a.v?a:b,h=a.v?b:a;return v.x0>=h.x0&&v.x0<=h.x1&&h.y0>=v.y0&&h.y0<=v.y1},done=new Set(),
   grow=(L,front)=>{for(;;){const q=front?L[0]:L[L.length-1],p=end(q.r,front?q.f?1:0:q.f?0:1),c=cor(p);if(!c)return;const o=runs.find(r=>!done.has(r)&&r!=q.r&&r.v!=q.r.v&&[0,1].some(e=>{const z=end(r,e);return z[0]==p[0]&&z[1]==p[1]}));if(!o||L.some(t=>t.r!=q.r&&cross(t.r,o))){c.force=1;return}done.add(o);const at0=end(o,0)+''==p+'';if(front)L.unshift({r:o,f:at0?1:0});else L.push({r:o,f:at0?0:1})}};
  runs.forEach(r=>{if(done.has(r))return;done.add(r);const L=[{r,f:0}];grow(L,0);grow(L,1);const Q=[end(L[0].r,L[0].f?1:0)];L.forEach(q=>Q.push(end(q.r,q.f?0:1)));const k='c'+D.length,R=L.map(q=>q.r),o={k,n:R[0].n,mph:Math.max(...R.map(q=>q.m)),W:Q.map((p,i)=>i&&i<Q.length-1?[p[0],p[1],72]:p),R};R.forEach(q=>q.k=k);
   if(R.length>1)o.nm=(x,y)=>{let b=R[0],m=1e9;R.forEach(q=>{const d=Math.hypot(Math.max(q.x0-x,0,x-q.x1),Math.max(q.y0-y,0,y-q.y1));if(d<m){m=d;b=q}});return b.n};D.push(o)})}
 // the roads out of town: they swing a bit where there's room
 roads.forEach((r,ri)=>{const B=r.Q.slice(1).map((b,i)=>{const a=r.Q[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],stop=[0,l],q=[];if(r.k=='loop')return null;XX.forEach(c=>{const t=(c.x-a[0])*u[0]+(c.y-a[1])*u[1],o=-(c.x-a[0])*u[1]+(c.y-a[1])*u[0];if(Math.abs(o)<2&&t>1&&t<l-1)stop.push(t)});r.B[i].forEach(z=>stop.push(z[0],z[1]));stop.sort((x,y)=>x-y);
    for(let k=1;k<stop.length;k++){const p=stop[k-1]+300,e=stop[k]-300,n=Math.floor((e-p)/850);if(e-p<760||r.B[i].some(z=>z[0]<=stop[k-1]+1&&z[1]>=stop[k]-1)){if(e>p)q.push([p,0],[e,0]);continue}const m=Math.max(1,n);q.push([p,0]);for(let z=0;z<m;z++){const t=p+(e-p)*(z+1)/(m+1);let o=(z%2?-1:1)*(ri%2?-1:1)*(55+rr()*60);const X1=a[0]+u[0]*t-u[1]*o,Y1=a[1]+u[1]*t+u[0]*o;for(let d=-300;d<=300;d+=100)if(w(X1+u[0]*d,Y1+u[1]*d)<120||mtn(X1+u[0]*d,Y1+u[1]*d,1.25)||Y1<120||Y1>H-90||X1<120||X1>W-120)o=0;q.push([t,o])}q.push([e,0])}
    return q}),bs=[];r.Q.forEach((b,i)=>{if(!i)return;const a=r.Q[i-1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),v=a[0]==b[0];r.B[i-1].forEach(z=>{const p=t=>v?a[1]+(b[1]-a[1])*t/l:a[0]+(b[0]-a[0])*t/l,s=[p(z[0]),p(z[1])].sort((x,y)=>x-y).map(Math.round),h=Math.round(cl((s[1]-s[0])*.072,24,118));C.BR.push(v?{x:a[0],y0:s[0],y1:s[1],h,c:P.bc}:{ew:1,y:a[1],x0:s[0],x1:s[1],h,c:P.bc})})});
  D.push({k:r.k,n:r.n,mph:r.mph,c:1,W:r.Q.map((q,i)=>i&&i<r.Q.length-1?[q[0],q[1],r.r]:q),B})});
 if(home&&C.h9)D.push({k:'coast',n:'Coast Hwy 9',mph:45,c:1,W:[[8030,4200],[8030,4440]]});
 if(home){const l=hb-2776+130,h=Math.round(cl(l*.07,40,118));C.BR.unshift({x:2605,y0:2705,y1:hb+65,h:Math.round(h*.88),c:P.bc},{x:4025,y0:2705,y1:hb+65,h,big:l>1300?1:0,c:P.big||l>1300?P.bc||'#b4442f':P.bc})}
 // lights in the middle of town and on the main streets, stop signs further out
 const nd=(x,y)=>Math.hypot((x-dc[0])/495,(y-dc[1])/470);C.nd=nd;
 XX.forEach((c,i)=>{const n=na(c);c.k=n<3&&!c.force?'':n>2&&(nd(c.x,c.y)<P.core+2.4||c.x==X[mc]&&n>2||c.y==Y[mr]&&!c.c)?'light':'stop';c.o=((c.x/475|0)*2.25+(c.y/450|0)*3.1)%18;if(c.k=='stop'&&n==3){const v=c.n&&c.s,q=D.find(d=>d.R?d.R.some(r=>v?r.v&&r.x0==c.x&&r.y0<c.y&&r.y1>c.y:!r.v&&r.y0==c.y&&r.x0<c.x&&r.x1>c.x):d.W.some((p,k)=>{const a=d.W[k-1];return a&&(v?a[0]==c.x&&p[0]==c.x&&Math.min(a[1],p[1])<c.y&&Math.max(a[1],p[1])>c.y:a[1]==c.y&&p[1]==c.y&&Math.min(a[0],p[0])<c.x&&Math.max(a[0],p[0])>c.x)}));if(q)c.th=q.k}});
 // ---------- what stands on each block ----------
 const BL=C.BL=[],free=[];C.cells=[];let bn=0;const at2=q=>q&&{i:q[0],j:q[1]},gb=at2(G),pb=at2(PK),isIn=(q,i,j)=>q&&i>=q.i&&i<q.i+2&&j>=q.j&&j<q.j+2;
 const mk=(k,i,j,ci,cj,o)=>{const b=Object.assign({k,x:X[i]+IN,y:Y[j]+IN,w:X[ci]-X[i]-2*IN,h:Y[cj]-Y[j]-2*IN,c:i,r:j,n:bn++},o||{});b.nd=nd(b.x+b.w/2,b.y+b.h/2);b.near=1-cl(b.nd/(P.core*1.7+1.4),0,1);BL.push(b);return b};
 const cof=C.cof=(x,y)=>{let i=0,j=0;while(i<nx-2&&X[i+1]<x)i++;while(j<ny-2&&Y[j+1]<y)j++;return x<X[0]||x>X[nx-1]||y<Y[0]||y>Y[ny-1]?null:[i,j]};C.at=X.map(()=>Y.map(()=>null));
 if(gb&&[0,1].every(q=>VE[gb.i][gb.j+q]&&VE[gb.i+2][gb.j+q]&&HE[gb.i+q][gb.j]&&HE[gb.i+q][gb.j+2])){const b=mk('G',gb.i,gb.j,gb.i+2,gb.j+2);[0,1].forEach(a=>[0,1].forEach(c=>C.at[gb.i+a][gb.j+c]=b))}if(pb){const b=mk('P',pb.i,pb.j,pb.i+2,pb.j+2);[0,1].forEach(a=>[0,1].forEach(c=>C.at[pb.i+a][pb.j+c]=b))}
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){if(C.at[i][j])continue;const c=cell[i][j],E=[VE[i][j],VE[i+1][j],HE[i][j],HE[i][j+1]],n=E.filter(Boolean).length;if(!c.on||n<1)continue;const b=mk('?',i,j,i+1,j+1,{lo:c.lo,hi:c.hi});C.at[i][j]=b;if(n==4&&c.lo>58&&!E.includes(2))free.push(b);else{b.k='r';b.nw=1}}
 // the square in the middle, the hotel, the landmarks; then the rest by how far out they are
 const take=(f,k)=>{let b=null,m=1e9;free.forEach(q=>{if(q.k!='?')return;const s=f(q);if(s<m){m=s;b=q}});if(b)b.k=k;return b};
 const Q=C.Q=take(b=>b.nd+(b.w<330||b.h<290?3:0),'Q');C.hotel=away?take(b=>{const s=BL.find(q=>q.k=='G')||Q;return Math.abs(b.nd-1.1)+(s?Math.hypot(b.x-s.x-s.w/2,b.y-s.y-s.h/2)/3000:0)},'T'):null;
 C.LM=[];const wd={hill:1,incline:1,torch:1,steamer:1,tallship:1,pirate:1,longship:1,lighthouse:1,towerbr:1};(P.lm||[]).forEach((l,i)=>{const small=l.endsWith('x'),k=small?l.slice(0,-1):l;if(k=='wheel'&&!small){C.whl=1;return}if(wd[k]){C.LM.push({t:k});return}const b=take(q=>Math.abs(q.nd-(1.35+i*.75+(small?1.1:0)))+((q.n*7)%5)*.12,'L');if(b){b.lm=k;C.LM.push({t:k,b})}});
 let gas=0,stores=0;const port=P.port,pd=b=>port?Math.hypot((b.x+b.w/2-port[0])/495,(b.y+b.h/2-port[1])/470):9;
 free.forEach(b=>{if(b.k!='?')return;const z=((b.n*2654435761>>>0)%1000)/1000,z2=((b.n*40503+sd)%997)/997,d=b.nd+(z-.5)*.9,c=P.core;
  if(pd(b)<2.4&&b.nd>c*.8){b.k=b.lo<420?(z<.62?'H':'W'):z<.75?'W':'A';return}
  if(d<c*.95)b.k=z2<.05?'p':P.tall<.45?(z<.6?'M':'S'):z<.82?'S':'M';else if(d<c*1.5+.7)b.k=z2<.06?'p':z2<.12?'C':'M';else if(d<c*1.75+2.5)b.k=z2<.07?'p':z2<.17?'C':z<.16?'M':'A';else b.k=z2<.08?'p':z2<.14?'C':'h'});
 // gas stations: spread out, never downtown
 {const L=free.filter(b=>'ACh'.includes(b.k)).sort((a,b)=>a.nd-b.nd);for(const b of L){if(gas>=4)break;const x=b.x+b.w/2,y=b.y+b.h/2;if(!BL.some(q=>q.k=='F'&&Math.hypot(q.x+q.w/2-x,q.y+q.h/2-y)<2300)){b.k='F';gas++}}}
 // the tallest tower (and a pair of twins, now and then)
 {const S=free.filter(b=>b.k=='S').sort((a,b)=>a.nd-b.nd);if(S[0]&&P.tall>=.5){S[0].hero=1;C.heroH=P.hero||Math.round(900+1450*Math.min(1.2,P.tall))}if(S[5]&&P.tall>=.9)S[5].twin=1}
 // which part of town a place is in
 const AK={S:'downtown',M:'downtown',Q:'downtown',T:'downtown',P:'downtown',L:'downtown',A:'midtown',C:'midtown',F:'midtown',G:'midtown',h:'suburb',p:'midtown',H:'harbor',W:'harbor'};
 const FP0=C.FP;C.area=(x,y)=>{const z=w(x,y);if(z<0)return'bay';const q=cof(x,y),b=q&&C.at[q[0]][q[1]];if(b)return b.k=='r'?P.beach&&z<150?'beach':b.nd<P.core+.8?'downtown':b.nd<P.core*1.75+2.5?'midtown':'suburb':b.k=='p'?b.nd<P.core+.8?'downtown':b.nd<P.core*1.75+2.5?'midtown':'suburb':AK[b.k]||'midtown';if(x>AP.x0&&x<AP.x1&&y>AP.y0&&y<AP.y1)return'airport';if(z<190&&P.beach)return'beach';
  if(FP0&&ctGet(FP0,x,y)<0)return{wood:'forest',snow:'snow',desert:'desert',farm:'fields'}[C.pk]||'hills';return P.cl=='desert'?'desert':P.cl=='snow'?'snow':'hills'};
 // ---------- things along the water ----------
 const segs=RD.map(q=>q.slice(0,4)),nearRd=(x,y,d)=>segs.some(q=>segD(q,x,y)<d),onBr=(x,y,d)=>C.BR.some(b=>b.ew?Math.abs(y-b.y)<d&&x>b.x0-d&&x<b.x1+d:Math.abs(x-b.x)<d&&y>b.y0-d&&y<b.y1+d);C.nearRd=nearRd;C.onBr=onBr;
 C.DOCK=home?[[1486,2740,28,150],[1430,2862,140,26]]:[];
 const taken=[],shore=(tx,ty,o)=>{let best=null,bs=1e9;for(let x=140;x<W-140;x+=60)for(let y=140;y<H-140;y+=60){const z=w(x,y);if(z<8||z>95)continue;const far=Math.hypot(x-tx,y-ty);if(far>(o.max||3500)||far>=bs)continue;if(home&&x<8450&&y<hb-20)continue;if(taken.some(q=>Math.hypot(q[0]-x,q[1]-y)<(o.gap||520)))continue;if(x>AP.x0-100&&x<AP.x1+100&&y>AP.y0-60)continue;
    for(const[dx,dy]of[[0,-1],[0,1],[-1,0],[1,0]]){let t=0;while(t<110&&w(x+dx*t,y+dy*t)>0)t+=5;if(t>=110)continue;const X0=x+dx*t,Y0=y+dy*t;let ok=1;for(let u=36;u<=o.dep&&ok;u+=36)for(const v of[-1,0,1])if(w(X0+dx*u-dy*v*o.hw,Y0+dy*u+dx*v*o.hw)>-6||onBr(X0+dx*u,Y0+dy*u,o.hw+150)){ok=0;break}if(!ok)continue;
     for(let u=20;u<=o.land&&ok;u+=30)for(const v of[-1,0,1])if(w(X0-dx*u-dy*v*o.lw,Y0-dy*u+dx*v*o.lw)<8){ok=0;break}if(!ok||mtn(X0,Y0))continue;if(o.shop&&nearRd(X0-dx*o.shop,Y0-dy*o.shop,150))continue;if(far<bs){bs=far;best={x:X0,y:Y0,dx,dy,t}}}}if(best)taken.push([best.x,best.y]);return best};
 const rect=(s,u0,u1,v0,v1)=>{const xs=[s.x+s.dx*u0-s.dy*v0,s.x+s.dx*u1-s.dy*v1],ys=[s.y+s.dy*u0+s.dx*v0,s.y+s.dy*u1+s.dx*v1];return[Math.round(Math.min(...xs)),Math.round(Math.min(...ys)),Math.round(Math.abs(xs[1]-xs[0])),Math.round(Math.abs(ys[1]-ys[0]))]},pt=(s,u,v)=>[Math.round(s.x+s.dx*u-s.dy*v),Math.round(s.y+s.dy*u+s.dx*v)];
 // the marina: a shop on the shore, a dock with a bar across the end, three places for boats
 {let s=null,dep=0,hw=0;for(const[d,h]of[[330,230],[250,190],[190,130],[140,80]]){s=shore(dc[0],dc[1],{dep:d,hw:h,land:140,lw:60,shop:95,max:6500});if(s){dep=d;hw=h;break}}
  if(s){const L=dep*.62;C.DOCK.push(rect(s,-34,L,-13,13),rect(s,L,L+24,-hw*.82,hw*.82));const q=pt(s,-96,0);C.MAR={x:q[0],y:q[1],s};C.SLIP=[pt(s,L+58,-hw*.55),pt(s,L+78,hw*.3),pt(s,L+100,-hw*.05)]}}
 // the pier with the big wheel
 if(C.whl){const s=shore(dc[0],dc[1],{dep:390,hw:190,land:20,lw:120,max:5200,gap:900});if(s){C.DOCK.push(rect(s,-30,352,-160,160));C.PIER={x:pt(s,250,0)[0],y:pt(s,250,0)[1],car:pt(s,70,-90),ct:[pt(s,60,80),pt(s,120,120)],vert:s.dx?1:0}}else{const b=BL.filter(q=>'AMh'.includes(q.k)).sort((a,b)=>Math.abs(a.nd-P.core)-Math.abs(b.nd-P.core))[0];if(b){b.k='L';b.lm='wheel';C.LM.push({t:'wheel',b})}}}
 // the port: cranes and a big ship
 C.CR=[];if(port){for(let q=0;q<5;q++){const s=shore(port[0],port[1],{dep:120,hw:60,land:20,lw:50,max:1900,gap:300});if(!s)break;const p=pt(s,-34,0);if(nearRd(p[0],p[1],74))continue;C.CR.push({x:p[0],y:p[1],a:Math.atan2(s.dy,s.dx)+Math.PI/2})}
  const s=shore(port[0],port[1],{dep:300,hw:330,land:10,lw:40,max:2600,gap:10});if(s){const p=pt(s,118,0);C.SHIP={x:p[0],y:p[1],a:Math.atan2(s.dy,s.dx)+Math.PI/2}}}
 // landmarks that want water, a hill, or a view
 C.LM.forEach((l,i)=>{if(l.b||l.t=='hill'||l.t=='incline')return;const deep=l.t=='torch',s=shore(l.t=='lighthouse'?dc[0]+2600*(i%2?-1:1):dc[0],dc[1],l.t=='lighthouse'?{dep:90,hw:30,land:50,lw:40,max:7000,gap:700}:deep?{dep:420,hw:130,land:10,lw:30,max:6500}:{dep:250,hw:210,land:10,lw:30,max:6500});if(!s)return;const p=l.t=='lighthouse'?pt(s,-30,0):deep?pt(s,300,0):pt(s,120,0);if(l.t=='lighthouse'&&nearRd(p[0],p[1],100))return;l.x=p[0];l.y=p[1];l.a=Math.atan2(s.dy,s.dx)+(deep||l.t=='lighthouse'?0:Math.PI/2)});
 {const m=mts.slice().sort((a,b)=>Math.hypot(a.x-dc[0],a.y-dc[1])-Math.hypot(b.x-dc[0],b.y-dc[1]))[0];C.LM.forEach(l=>{if((l.t=='hill'||l.t=='incline')&&m){l.m=m;l.x=m.x;l.y=m.y}})}C.LM=C.LM.filter(l=>l.b||l.x!=null);
 // sailing boats and the rest: circles on open water
 {const L=C.RUN=[],K=[['sail',74,21],['sail',74,21],['speed',86,27],['sail',74,21],['tug',92,34],['jet',34,13],['sail',74,21],['speed',86,27],['sail',74,21],['tug',92,34]];let t=0,cargo=0;while(L.length<11&&t++<2600){const x=rr()*W,y=(home?2776:0)+rr()*(H-(home?2776:0)),z=-w(x,y);if(z<115||L.some(q=>Math.hypot(q[1]-x,q[2]-y)<q[3]+z*.7+140))continue;if(z>720&&!cargo){cargo=1;L.push(['cargo',Math.round(x),Math.round(y),Math.round(z*.62),Math.round(z*.5),.00006,560,150]);continue}const k=K[L.length%K.length],a=Math.round(Math.min(620,z*.72)),v={sail:.21,speed:.62,tug:.36,jet:.7}[k[0]];L.push([k[0],Math.round(x),Math.round(y),a,Math.round(a*.8),v/a*(rr()<.5?-1:1),k[1],k[2]])}}
 // ---------- out in the country ----------
 const open=(x,y,r)=>x>r+40&&y>r+40&&x<W-r-40&&y<H-r-40&&!(home&&x<8500&&y<4500)&&[...Array(9)].every((_,i)=>{const a=i*.7854,X1=x+(i<8?Math.cos(a)*r:0),Y1=y+(i<8?Math.sin(a)*r:0);return w(X1,Y1)>50&&!mtn(X1,Y1,1.1)&&!cof2(X1,Y1)})&&!nearRd(x,y,r+70)&&!(x>AP.x0-r&&x<AP.x1+r&&y>AP.y0-r&&y<AP.y1+r);function cof2(x,y){const q=cof(x,y);return q&&C.at[q[0]][q[1]]}
 C.open=open;C.SPOT=[];
 // a stop by the road (fuel, a diner, a motel) and a lodge at the end of nowhere
 {const L=RD.filter(q=>q[5]&&q[1]==q[3]&&q[2]-q[0]>1100&&q[4]!='Airport Loop').sort((a,b)=>(b[2]-b[0])-(a[2]-a[0]));for(const q of L){for(let x=Math.max(500,q[0]+500);x<Math.min(W-700,q[2]-400)&&!C.STOP;x+=90)for(const s of[1,-1]){const y=q[1]+s*330;if(w(x,q[1])>90&&open(x,y,230)&&open(x-260,y,150)&&open(x+260,y,150)){C.STOP={x,y:q[1],s};break}}if(C.STOP)break}
  const V=RD.filter(q=>q[5]&&q[0]==q[2]&&q[3]-q[1]>900||q[5]&&q[1]==q[3]&&q[2]-q[0]>900);for(const q of V.reverse()){if(C.LODGE)break;const v=q[0]==q[2];for(let t=600;t<(v?q[3]-q[1]:q[2]-q[0])-300;t+=110){const x=v?q[0]:q[0]+t,y=v?q[1]+t:q[1];for(const s of[1,-1]){const X1=v?x+s*330:x,Y1=v?y:y+s*330;if(open(X1,Y1,210)&&(!C.STOP||Math.hypot(C.STOP.x-X1,C.STOP.y-Y1)>2600)&&!C.LODGE)C.LODGE={x:X1,y:Y1,s,v:v?1:0}}if(C.LODGE)break}}}
 // ---------- the metro ----------
 {const M=C.MET=[],add=(n,x,y,d)=>{if(!M.some(m=>Math.hypot(m[1]-x,m[2]-y)<700))M.push([n,Math.round(x),Math.round(y),d])},cap=s=>s[0].toUpperCase()+s.slice(1),ds=P.ds||{},corner=b=>[b.x+46,b.y+b.h-12];if(home)add('Old Town',1262,1560,'Shops, your house, the speedway');if(Q)add('City Square',Q.x+Q.w/2,Q.y+Q.h-10,`Shops and big screens in the middle of ${ds.downtown||'downtown'}`);const g=BL.find(b=>b.k=='G');if(g)add('Stadium',g.x+g.w/2,g.y+g.h-4,'Where the game is');const pk=BL.find(b=>b.k=='P');if(pk)add('Main Park',pk.x+pk.w-60,pk.y+pk.h-10,'A pond, a stage and hot dogs');
  const ps=BL.filter(b=>b.k=='p').sort((a,b)=>b.nd-a.nd);ps.filter((_,i)=>i<4).forEach((b,i)=>{const[x,y]=corner(b);add(b.nd>P.core*1.75+2.5?`${cap(ds.suburb||'the suburbs')}${M.some(m=>m[0]==cap(ds.suburb||'the suburbs'))?' '+['North','South','East','West'][i]:''}`:`${cap(ds.midtown||'Midtown')}${M.some(m=>m[0]==cap(ds.midtown||'Midtown'))?' '+(i+1):''}`,x,y,'Quiet streets and a little park')});if(C.air)add('Airport',7560+AP.dx,8180,'Planes, helicopters and the Flying Club');if(C.LODGE)add(C.LODGE.n||'The Lodge',C.LODGE.x-150,C.LODGE.y+120,'The end of the line');if(C.STOP)add('Roadside',C.STOP.x-30,C.STOP.y+C.STOP.s*100+20,'A diner, a motel and something enormous')}
 // ---------- races: loops of streets, a straight one and a long one ----------
 {const RT=C.RT=[],hasV=(x,a,b)=>RD.some(q=>q[0]==q[2]&&q[0]==x&&q[1]<=Math.min(a,b)&&q[3]>=Math.max(a,b)),hasH=(y,a,b)=>RD.some(q=>q[1]==q[3]&&q[1]==y&&q[0]<=Math.min(a,b)&&q[2]>=Math.max(a,b)),loop=(i,j,k,l)=>hasV(X[i],Y[j],Y[l])&&hasV(X[k],Y[j],Y[l])&&hasH(Y[j],X[i],X[k])&&hasH(Y[l],X[i],X[k])&&[[i,j],[k,j],[i,l],[k,l]].every(([a,b])=>!isOld(a,b)&&!is8(a,b)),crossB=(i,j,k,l)=>C.BR.filter(b=>b.ew?(b.y==Y[j]||b.y==Y[l])&&b.x0>X[i]&&b.x1<X[k]:(b.x==X[i]||b.x==X[k])&&b.y0>Y[j]&&b.y1<Y[l]).length,all=[];
  for(let i=0;i<nx;i++)for(let k=i+2;k<Math.min(nx,i+8);k++)for(let j=0;j<ny;j++)for(let l=j+2;l<Math.min(ny,j+8);l++)if(loop(i,j,k,l)){const cx=(X[i]+X[k])/2,cy=(Y[j]+Y[l])/2;all.push({i,j,k,l,L:2*(X[k]-X[i]+Y[l]-Y[j]),nd:nd(cx,cy),b:crossB(i,j,k,l)})}
  const go=(k,n,d,f,lap)=>{let b=null,m=1e9;all.forEach(q=>{if(RT.some(r=>r.q&&(r.q.i==q.i&&r.q.j==q.j||r.q.k==q.k&&r.q.l==q.l)))return;const s=f(q);if(s<m){m=s;b=q}});if(b&&m<1e8)RT.push({k,n,d,p:[[X[b.i],Y[b.l]],[X[b.i],Y[b.j]],[X[b.k],Y[b.j]],[X[b.k],Y[b.l]]],lap:b.L<9500?2:1,q:b})};
  go('dash','Downtown Dash','Round the towers.',q=>q.nd*600+Math.abs(q.L-8200));go('bridge','Bridge Run','Over the water and back.',q=>q.b?Math.abs(q.L-10500)-q.b*900:1e9);go('burbs',`${((P.ds||{}).suburb||'Suburb').replace(/^the /,'')} 500`,'A big loop out where the lawns are.',q=>Math.abs(q.L-9500)-q.nd*700);
  {const L=RD.filter(q=>q[5]).map(q=>({q,l:q[2]-q[0]+q[3]-q[1]})).filter(o=>o.l>2300&&!C.BR.some(b=>b.ew?b.y==o.q[1]&&b.x0>=o.q[0]&&b.x1<=o.q[2]:b.x==o.q[0]&&b.y0>=o.q[1]&&b.y1<=o.q[3])).sort((a,b)=>b.l-a.l)[0];if(L){const q=L.q,v=q[0]==q[2],a=[cl(q[0],160,W-160),cl(q[1],160,H-160)],b=[cl(q[2],160,W-160),cl(q[3],160,H-160)];const from=XX.some(c=>c.x==q[0]&&c.y==q[1])?[a,b]:[b,a];RT.push({k:'drag',n:`${q[4]} Drag`,d:'One long run out of town. Foot down.',p:from,open:1})}}
  {const r=roads.filter(r=>r.k!='loop'&&r.Q.length>2).sort((a,b)=>b.Q.length-a.Q.length)[0];if(r)RT.push({k:'ring',n:`${r.n} Blast`,d:'The long way round, out in the country. The fastest one.',p:r.Q.map(q=>[cl(q[0],160,W-160),cl(q[1],160,H-160)]),open:1})}RT.forEach(r=>delete r.q)}
 // ---------- names on the map ----------
 {const L=C.LB=[],ds=P.ds||{},cap=s=>s[0].toUpperCase()+s.slice(1),mid=k=>{const q=BL.filter(k);if(!q.length)return null;const x=q.reduce((s,b)=>s+b.x+b.w/2,0)/q.length,y=q.reduce((s,b)=>s+b.y+b.h/2,0)/q.length,b=q.sort((a,c)=>Math.hypot(a.x+a.w/2-x,a.y+a.h/2-y)-Math.hypot(c.x+c.w/2-x,c.y+c.h/2-y))[0];return[b.x+b.w/2,b.y+b.h/2]},add=(n,p)=>{if(p&&!L.some(q=>Math.hypot((q[1]-p[0])/2.2,q[2]-p[1])<330))L.push([cap(n),Math.round(p[0]),Math.round(p[1])])};
  if(home){L.push(['Old Town',1500,1200],['Eastgate',5200,1360],['Harvest Fields',5400,2300],['Eagle Peak',6610,1000])}add(ds.downtown||'Downtown',[dc[0],dc[1]]);const S=BL.filter(b=>b.k=='h').sort((a,b)=>b.nd-a.nd);if(S[0]){const b=S[0];add(ds.suburb||'The suburbs',mid(q=>q.k=='h'&&Math.hypot(q.x-b.x,q.y-b.y)<2600))}add(ds.midtown||'Midtown',mid(b=>b.k=='A'&&(b.x>dc[0])==(dc[0]<cx0))||mid(b=>b.k=='A'));if(port&&C.BL.some(b=>b.k=='H'||b.k=='W'))add(ds.harbor||'The Harbor',mid(b=>b.k=='H'||b.k=='W'));add('Airport',[8500+AP.dx,9150]);if(home)add(P.hn||'The bay',[1500,(2776+hb)/2+10]);
  {let b=null,m=0;for(let x=700;x<W-700;x+=140)for(let y=500;y<H-400;y+=140){if(home&&y<hb+300&&x<7600)continue;const z=Math.min(400,-w(x,y))-Math.hypot(x-dc[0],y-dc[1])/30;if(-w(x,y)>50&&z>m-400&&(!b||z>m)){m=z;b=[x,y]}}if(b)add(P.wn||'The water',b)}
  if(mts.length)add(ds.hills||'The Hills',[mts[0].x,mts[0].y]);if(P.pt){const q=P.pt[1];if(open(q[0],q[1],20))add(ds.forest||(C.pk=='farm'?'the Farms':C.pk=='snow'?'the Snowline':'the Woods'),[q[0],q[1]])}if(P.beach){const s=shore(dc[0],dc[1],{dep:60,hw:30,land:60,lw:30,max:6000,gap:300});if(s)add(ds.beach||'The Beach',[s.x,s.y])}C.LM.forEach(l=>{if(!l.b)return;l.x=l.b.x+l.b.w/2;l.y=l.b.y+l.b.h/2})}
 C.dc=dc.slice();C.OY=0;return home?C:ctDown(C,CT_OY)}
// the same city further south on a taller map (Old Town's part of the map is always there; this way it's out of sight)
function ctDown(C,D){C.OY=D;const y=o=>{if(o)o.y+=D},p1=(L,i)=>L&&L.forEach(q=>q[i]+=D),cp=o=>o&&Object.assign({},o);
 C.F=Object.assign({},C.F,{y0:C.F.y0+D});if(C.FP)C.FP=Object.assign({},C.FP,{y0:C.FP.y0+D});C.AP=Object.assign({},C.AP,{dy:D,y0:C.AP.y0+D,y1:C.AP.y1+D});C.Y=C.Y.map(v=>v+D);const M=C.MT;C.MT=M.map(m=>Object.assign({},m,{y:m.y+D}));
 C.BR.forEach(b=>{if(b.ew)b.y+=D;else{b.y0+=D;b.y1+=D}});C.RD.forEach(q=>{q[1]+=D;q[3]+=D});C.XX.forEach(y);C.DEF.forEach(d=>{d.W=d.W.map(q=>{const n=q.slice();n[1]+=D;return n});if(d.R)d.R.forEach(r=>{r.y0+=D;r.y1+=D})});
 C.BL.forEach(y);p1(C.DOCK,1);y(C.MAR);if(C.MAR)C.MAR.s=Object.assign({},C.MAR.s,{y:C.MAR.s.y+D});p1(C.SLIP,1);if(C.PIER){C.PIER.y+=D;C.PIER.car[1]+=D;p1(C.PIER.ct,1)}C.CR.forEach(y);y(C.SHIP);C.LM.forEach(l=>{if(l.m)l.m=C.MT[M.indexOf(l.m)];y(l)});
 p1(C.RUN,2);p1(C.MET,2);C.RT.forEach(r=>{r.p=r.p.map(q=>[q[0],q[1]+D])});p1(C.LB,2);y(C.STOP);y(C.LODGE);C.dc=[C.dc[0],C.dc[1]+D];delete C.roads;delete C.cells;
 ['raw','rawP','w','area','nd','cof','open','nearRd'].forEach(k=>{const f=C[k];if(f)C[k]=(x,y,...a)=>f(x,y-D,...a)});return C}
// ---------- make it ----------
let CT={on:0,away:0,F:null};
{const go=()=>{if(typeof feat=='function'){let on=1;try{on=feat('cityMaps')}catch(e){}if(!on)return}
  const q=ctWant();if(!q)return;
  try{const C=ctPlan(ctCity(q.team),q.away?1:0);C.want=q;C.key=ctKey(q);CT=C}catch(e){console.error('city plan',e)}};go()}
const GC_Y0=CT.on?CT.OY:0,GC_AW=!!(CT.on&&CT.away);   // the top edge of the map (away: Old Town is hidden above it)
const ctW=(x,y)=>ctGet(CT.F,x,y);                    // how far from the water a place is (minus: in it)
