'use strict';
// Helicopters. Two you can rent or buy at the Flying Club or at any helipad (the big H): a little one and the team's own.
//   Space / ↑  up      Shift / ↓  down      W S  forward, back      A D  turn      let go of everything: it hovers
//   F  get out where you land, or jump with a parachute when you're high enough
// They go straight up, so no runway: land on a helipad, in a field, on almost any flat roof (then F is the elevator down,
// and back up again) or on the 50-yard line of the stadium. Touch a tower gently and you bounce off; hit it fast and it's
// the parachute, like in a plane. Too scared to fly? The skyline tour has a pilot, and she shows you the sights.
// A medical helicopter, a sightseeing one and a police one join the news helicopter in the sky, and when you run from the
// police long enough their helicopter finds you with its searchlight.
// They are planes to the rest of the game (PLA, HD.pl, HD.fly in planes.js) with heli:1. This file wraps functions from
// planes.js, hood.js, cars.js and city3d.js. Load it after citymark.js.
{const add=[['Career','helis','Helicopters','Rent or buy a helicopter at the Flying Club or a helipad, land on rooftops, or take the skyline tour. More of them fly around on their own. Needs Planes.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[1]=='planes')i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const heOn=()=>plaOn()&&feat('helis');
// like the planes, plus vsp: how fast it climbs
Object.assign(PLA,{heli:{heli:1,n:'Little helicopter',ic:'🚁',p:1.2,r:.015,top:540,vsp:270,acc:1.6,turn:1.75,cam:185,eye:21,fwd:19,L:50,d:'Straight up, stops in mid-air, lands on a roof.'},
 exec:{heli:1,n:'Team helicopter',ic:'🚁',p:6.5,r:.07,top:800,vsp:340,acc:1.25,turn:1.3,cam:250,eye:27,fwd:27,L:74,fame:.5,d:'Two engines, leather seats, team colors. Adds a little fame after each game.'}});
PLA_SPOT.heli=[9110+PLA_DX,8660+PLA_DY];PLA_SPOT.exec=[9290+PLA_DX,8660+PLA_DY];
const HE_ROT={heli:37,exec:47},heIs=P=>!!(P&&PLA[P.id]&&PLA[P.id].heli),HE_R=46;
// ---------- the helipads: {x, y, h: 0 or the roof's deck, n name, b the building, door} ----------
let HE_PAD=null;
function hePads(){if(HE_PAD)return HE_PAD;const L=HE_PAD=[],ct=typeof GC_CT!='undefined'&&GC_CT,D=GC_DOME,far=(x,y,d)=>L.every(p=>Math.hypot(p.x-x,p.y-y)>d);
 // a flat, empty spot near a place
 const flat=(x,y)=>{if(!gcNew(x,y)||hdSolid(x,y,44)||y<GC_Y0+90||y>HDH-90||x<90||x>HDW-90)return false;for(let i=0;i<13;i++){const a=i/6*6.283,r=!i?0:i<7?40:76,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(hdSolid(X,Y,16)||hdOnRoad(X,Y)||gcWater(X,Y)||gcBridge(X,Y)||gcDock(X,Y,0))return false}
  return!GC_DOORS.some(d=>Math.hypot(d.x+d.w/2-x,d.y+d.h+10-y)<120)&&!GC_PROP.some(p=>Math.hypot(p.x-x,p.y-y)<(p.r||p.rx||20)+80)&&!GC_LAMP.some(l=>Math.hypot(l[0]-x,l[1]-y)<74)&&!GC_PK.some(q=>Math.hypot(q[0]-x,q[1]-y)<90)&&!(GC_MET||[]).some(m=>Math.hypot(m[1]-x,m[2]-y)<110)},
  add=(n,x,y,R)=>{const tf=HD&&HD.tf,cs=HD&&HD.cops;if(HD){HD.tf=null;HD.cops=null}try{for(let r=0;r<(R||900);r+=38)for(let i=0;i<(r?Math.min(26,6+r/40|0):1);i++){const a=i/Math.min(26,6+r/40|0)*6.283+r,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;if(flat(X,Y)&&far(X,Y,700)){L.push({x:Math.round(X),y:Math.round(Y),h:0,n});return 1}}}finally{if(HD){HD.tf=tf;HD.cops=cs}}return 0};
 L.push({x:PLA_SPOT.heli[0],y:PLA_SPOT.heli[1],h:0,n:'Airport'},{x:PLA_SPOT.exec[0],y:PLA_SPOT.exec[1],h:0,n:'Airport',q:1});
 const dc=ct?CT.dc:[4300,5300],mar=GC_DOORS.find(d=>d.act=='marina'),sub=ct?GC_BL.filter(b=>b.k=='h').sort((a,b)=>b.nd-a.nd)[0]:{x:9400,y:5600,w:0,h:0};
 // roofs: the hotel, then the tallest flat ones
 const roof=(B,n)=>{const x=B.x+B.w/2,y=B.y+B.h/2;if(!far(x,y,360))return;L.push({x:Math.round(x),y:Math.round(y),h:B.H+38,n,b:B})},big=GC_B.filter(B=>/^(glass|slab|fin|brick|screen)$/.test(B.k)&&Math.min(B.w,B.h)>=104&&B.H>220&&!(B.y0>0)&&!GC_B.some(q=>q!=B&&q.H>=B.H&&q.x<B.x+B.w-2&&q.x+q.w>B.x+2&&q.y<B.y+B.h-2&&q.y+q.h>B.y+2)).sort((a,b)=>b.H-a.H);
 if(ct&&CT.HT){const B=GC_B.find(B=>Math.abs(B.x+B.w/2-CT.HT.rx)<2&&Math.abs(B.y+B.h/2-CT.HT.ry)<2);if(B&&Math.min(B.w,B.h)>84)roof(B,'Team Hotel')}
 let n=0;for(const B of big){if(n>=3)break;const c=L.length;roof(B,n?`${['','North','South'][n]||''} Tower roof`.trim():'Skyline Tower');if(L.length>c)n++}
 add('Downtown',dc[0],dc[1],1500);if(D)add('Stadium',D.x,D.y+D.ry+160,1100);if(mar)add('Marina',mar.x+mar.w/2,mar.y+mar.h+90,900);if(sub)add('Suburbs',sub.x+sub.w/2,sub.y+sub.h/2,1200);
 if(ct){if(CT.STOP)add('Roadside',CT.STOP.x+20,CT.STOP.y+CT.STOP.s*400,700);if(CT.LODGE)add('The Lodge',CT.LODGE.x+280,CT.LODGE.y+60,900)}else{add('Pine Ridge',9100,900,900);add('Dry Gulch',12500,6600,900)}
 L.forEach((p,i)=>{if(!p.h&&!p.q&&i)GC_DOORS.push({k:'gc_pad'+i,n:'Helipad: '+p.n,ic:'🚁',x:p.x-26,y:p.y+22,w:52,h:26,act:'pad',pad:p})});return L}
// ---------- the desk at a helipad ----------
GC_ACT.pad=function(d,note){if(!heOn())return hdPanel('pad','🚁 Helipad','<p>Closed. Helicopters are switched off on the Game features page.</p>');const p=d&&d.pad||HE_PAD.find(q=>q.at)||HE_PAD[0],S=PLS();HE_PAD.forEach(q=>q.at=q==p?1:0);let b='<p class="small dim">Space goes up, Shift comes down, W and S forward and back, A and D turn. Let go and it hovers. Any flat roof is a place to land.</p>';
 ['heli','exec'].forEach(id=>{const K=PLA[id],own=S.own[id];b+=hdRow(`${K.ic} ${K.n}`,`${K.d} Top speed ${hdMph(K.top)} mph.`,own?'Yours':HM$(K.p),own?hdBtn(`hePark('${id}',0)`,'Bring it here'):hdBtn(`hePark('${id}',1)`,`Rent ${HM$(K.r)}`,hdCan(K.r)),own?'own':'')});
 b+=hdRow('🌆 Skyline tour',`A pilot shows you ${typeof GC_CT!='undefined'&&GC_CT?CT.n:'the city'} from above. About a minute.`,HM$(HE_TOUR),hdBtn('heTour()','Climb in',hdCan(HE_TOUR)));hdPanel('pad','🚁 Helipad · '+p.n,b,note)};
const HE_TOUR=.002,hePadAt=()=>hePads().find(p=>p.at)||hePads()[0];
function hePark(id,rent){const K=PLA[id],p=hePadAt(),d={pad:p};if(!K)return;if(rent){if(!hdCan(K.r))return GC_ACT.pad(d,'Not enough money yet.');hdPay(`Rented a ${K.n.toLowerCase()}`,-K.r)}else if(PLS().own[id])PLS().cur=id;else return;
 HD.pl=plaNew(id,p.x,p.y,-Math.PI/2,rent);if(p.h){HD.pl.h=p.h;HD.pl.roof={g:p.h,k:'deck',b:p.b,p}}save();GC_ACT.pad(d,`Your ${K.n.toLowerCase()} is on the ${p.h?'roof':'pad'}. Press F to climb in.`)}
// ---------- the skyline tour ----------
function heTour(){const p=hePadAt();if(!hdCan(HE_TOUR))return GC_ACT.pad({pad:p},'Not enough money yet.');hdPay('Skyline tour',-HE_TOUR);hdPanClose();const ct=GC_CT,dc=ct?CT.dc:[4300,5300],S=[],D=GC_DOME;
 if(ct)CT.LM.forEach(l=>{const m=CT_LM[l.t];if(m)S.push([l.x,l.y,`${m[1]} ${m[0]}`,m[3]])});if(D)S.push([D.x,D.y,`🏟️ The stadium. ${ct&&GC_AW?'You play there next':'Your house, with grass'}`,220]);const T=GC_B.slice().sort((a,b)=>b.H-a.H)[0];if(T)S.push([T.x+T.w/2,T.y+T.h/2,`🏙️ The tallest tower in ${ct?CT.n:'town'}`,T.H]);
 GC_BR.filter(b=>b.big).slice(0,1).forEach(b=>S.push(b.ew?[(b.x0+b.x1)/2,b.y,'🌉 The big bridge',400]:[b.x,(b.y0+b.y1)/2,'🌉 The big bridge',400]));if(GC_MT[0]&&Math.hypot(GC_MT[0].x-dc[0],GC_MT[0].y-dc[1])<5200)S.push([GC_MT[0].x,GC_MT[0].y,`⛰️ ${ct&&CT.P.ds.hills||'The hills'}`,GC_MT[0].h]);
 // go round downtown once, passing beside each sight instead of over it
 const cx=S.reduce((a,s)=>a+s[0],0)/S.length,cy=S.reduce((a,s)=>a+s[1],0)/S.length,A=S.filter(s=>Math.hypot(s[0]-cx,s[1]-cy)<6000).sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx)),k0=A.map((s,i)=>[Math.hypot(s[0]-p.x,s[1]-p.y),i]).sort((a,b)=>a[0]-b[0])[0][1],q=A.slice(k0).concat(A.slice(0,k0)).slice(0,8).map(s=>{const l=Math.hypot(s[0]-cx,s[1]-cy)||1,o=230+Math.min(160,s[3]*.15);return{x:s[0]+(s[0]-cx)/l*o,y:s[1]+(s[1]-cy)/l*o,s,n:s[2]}});q.push({x:p.x,y:p.y,end:1});
 // how high each leg has to be to clear everything under it
 const leg=(a,w)=>{let h=420;const n=Math.max(1,Math.ceil(Math.hypot(w.x-a.x,w.y-a.y)/70));for(let i=0;i<=n;i++)h=Math.max(h,heTop(a.x+(w.x-a.x)*i/n,a.y+(w.y-a.y)*i/n,70)+110);return Math.min(h,2600)};
 // (and if a skyscraper is in the way, fly around it)
 {let a=p;for(let i=0;i<q.length;i++){const w=q[i];w.h=leg(a,w);if(w.h>760){const d=Math.hypot(w.x-a.x,w.y-a.y)||1,X=-(w.y-a.y)/d,Y=(w.x-a.x)/d;let best=null;[350,-350,700,-700,1100,-1100,1600,-1600].forEach(o=>{const m={x:(a.x+w.x)/2+X*o,y:(a.y+w.y)/2+Y*o},h1=leg(a,m),h2=leg(m,w);if(Math.max(h1,h2)<(best?best.t:w.h)-140)best={m,h1,h2,t:Math.max(h1,h2)}});if(best){best.m.h=best.h1;w.h=best.h2;q.splice(i,0,best.m);i++}}a=w}}
 const old=HD.pl,P=HD.pl=plaNew('exec',p.x,p.y,Math.atan2(q[0].y-p.y,q[0].x-p.x),1);P.h=p.h;P.tour={q,i:0,old,me:[HD.me.x,HD.me.y],t:0};plaBoard();hdToast('Buckle up! Your pilot does the flying. F when you\'ve seen enough.')}
// the highest thing within r of a spot
function heTop(x,y,r){let h=plaLand(x,y,0);for(const B of GC_B)if(x>B.x-r&&x<B.x+B.w+r&&y>B.y-r&&y<B.y+B.h+r)h=Math.max(h,B.H+(B.k=='deco'||B.k=='spire'?140:0));plaLM().forEach(p=>{if(Math.hypot(p.x-x,p.y-y)<p.r+r)h=Math.max(h,p.H)});if(GC_DOME&&Math.hypot((x-GC_DOME.x)/(GC_DOME.rx+r),(y-GC_DOME.y)/(GC_DOME.ry+r))<1)h=Math.max(h,200);const b=gcBridge(x,y);if(b)h=Math.max(h,b.big?640:200);return h}
function heTourKeys(P,dt){const T=P.tour,w=T.q[T.i],k={};T.t+=dt;if(!w)return k;const d=Math.hypot(w.x-P.x,w.y-P.y),g=heGnd(P.x,P.y,P.h).g;
 if(w.end&&d<60||T.i>=T.q.length){k.shift=1;k.w=0;if(P.v>40)k.s=P.v>90;if(P.gr&&T.t>4)heTourEnd(P);return k}
 // up first, then along; look at the sight when you're close, not just at the road ahead
 const near=w.s&&Math.hypot(w.s[0]-P.x,w.s[1]-P.y)<950;if(near&&!w.said){w.said=1;hdToast(w.n)}const H=w.h,a=Math.atan2(w.y-P.y,w.x-P.x),e=Math.atan2(Math.sin(a-P.a),Math.cos(a-P.a));if(P.h<H-30)k[' ']=1;else if(P.h>H+260&&!(P.h-g<300))k.shift=1;
 if(e>.06)k.d=Math.min(1,e*2.2);else if(e<-.06)k.a=Math.min(1,-e*2.2);const cap=w.end?Math.min(1,d/420):T.q[T.i+1]?.62:1;if(P.h>H-90||P.h-g>60&&P.h>H*.8)k.w=Math.abs(e)<.9?cap*.8:.1;if(!w.end&&d<150)T.i++;return k}
function heTourEnd(P){const T=P.tour;if(!T)return;HD.fly=null;HD.pl=T.old&&T.old!=P?T.old:null;plaDrop(T.me[0],T.me[1]);hdKeysTxt();hdToast(`That was ${typeof GC_CT!='undefined'&&GC_CT?CT.n:'Gridiron City'} from above. Tips are welcome.`);if(typeof H3C!='undefined')H3C.fx=null}
// ---------- what's right under you ----------
// [height to stand on, what it is: '' ground, roof, deck, field (you can land), wet, steep, blocked (you can't)]
function heGnd(x,y,h){for(const p of hePads())if(p.h&&h>=p.h-16&&Math.hypot(p.x-x,p.y-y)<HE_R+8)return{g:p.h,k:'deck',b:p.b,p};let g=plaLand(x,y,h),b=null;for(const B of GC_B)if(x>B.x-4&&x<B.x+B.w+4&&y>B.y-4&&y<B.y+B.h+4&&h>=B.H-16&&B.H>g){g=B.H;b=B}
 if(b)return{g,b,k:/^(glass|slab|fin|brick|screen|base|round|apt|store|shops|ware|term|hangar|deck|garage)$/.test(b.k)?'roof':'steep'};
 const D=GC_DOME;if(D){const r=Math.hypot((x-D.x)/D.rx,(y-D.y)/D.ry);if(r<.44)return{g:2,k:'field'};if(r<1&&h>=160)return{g:196,k:'steep'}}
 const br=gcBridge(x,y);if(!br&&!gcDock(x,y,0)&&gcWater(x,y))return{g,k:'wet'};if(!br&&g>30)return{g,k:'steep'};if(!br&&heSolid(x,y,14))return{g,k:'blocked'};return{g,k:''}}
// (the traffic doesn't count)
function heSolid(x,y,r){const t=HD.tf,c=HD.cops,f=HD.car;HD.tf=null;HD.cops=null;try{return hdSolid(x,y,r)}finally{HD.tf=t;HD.cops=c}}
function heHit(x,y,h){for(const B of GC_B)if(x>B.x-20&&x<B.x+B.w+20&&y>B.y-20&&y<B.y+B.h+20&&h<B.H-16&&h>=(B.y0||0)-30)return'building';const w=plaHit2(x,y,h);return w=='stadium'&&h>150?null:w}
const HE_NO={wet:[24,'No floats on this one! Find dry land.'],steep:[16,'Too steep to land here.'],blocked:[0,'Something\'s in the way down there. Find a flat, empty spot.']};
// ---------- flying ----------
function heFly(dt,k){const P=HD.fly,K=PLA[P.id];if(P.tour)k=heTourKeys(P,dt);if(HD.fly!=P)return;const pan=HD.pan&&!P.tour,f=pan?0:(+k.w||0)-(k.s?.5:0),st=pan?0:(+k.d||0)-(+k.a||0),up=!pan&&(k[' ']||k.arrowup),dn=!pan&&(k.shift||k.arrowdown),q=Math.min(1,dt*K.acc);
 P.rv=Math.min(1,(P.rv||0)+dt*.62);P.pr+=dt*(3+P.rv*31);P.vz=P.vz||0;P.vx=P.vx||0;P.vy=P.vy||0;
 if(P.gr){P.v=P.vx=P.vy=0;P.p+=(0-P.p)*Math.min(1,dt*6);P.r+=(0-P.r)*Math.min(1,dt*6);if(P.rv>.35)P.a+=st*dt*.7;if(up){if(P.rv>.86){P.gr=0;P.vz=40;P.h+=2;P.air=0;P.roof=null;if(!HD.he1){HD.he1=1;hdToast('Up you go! W to fly forward, Shift to come down, let go to hover.')}}else if(!(P.sm>0)){P.sm=3;hdToast('The rotor is still speeding up...')}}P.sm-=dt}
 else{P.air+=dt;P.sm=(P.sm||0)-dt;const G=heGnd(P.x,P.y,P.h),no=HE_NO[G.k],fl=G.g+(no?no[0]:0)+(G.k=='blocked'?Math.max(0,58-G.g):0),ab=P.h-fl;
  P.a+=st*K.turn*dt*(1-.42*Math.min(1,Math.abs(P.v)/K.top));const c=Math.cos(P.a),s=Math.sin(P.a),V=f*K.top*(ab<30?.45+ab/55:1);P.vx+=(c*V-P.vx)*q;P.vy+=(s*V-P.vy)*q;if(!f){const z=Math.max(0,1-dt*.5);P.vx*=z;P.vy*=z}P.v=P.vx*c+P.vy*s;
  P.p+=(-f*.2*(1-.5*Math.abs(P.v)/K.top)-P.v/K.top*.06-P.p)*Math.min(1,dt*2.6);P.r+=(clamp(st*(.1+Math.abs(P.v)/K.top*.42),-.5,.5)-P.r)*Math.min(1,dt*3);
  let z=up?K.vsp:dn?-K.vsp*.85:0;if(z<0)z=Math.max(z,-(26+Math.max(0,ab)*1.5));if(P.h>3000&&z>0)z=0;P.vz+=(z-P.vz)*Math.min(1,dt*3.4);
  // the edge of the world, the same as for planes
  const M=900,N0=PLA_N0;if(P.x<-M||P.x>HDW+M||P.y<N0-M||P.y>HDH+M){const w=Math.atan2((HDH+N0)/2-P.y,HDW/2-P.x)-P.a;P.a+=Math.atan2(Math.sin(w),Math.cos(w))*Math.min(1,dt*2);if(!(P.tm>0)){P.tm=6;hdToast('Tower: that\'s far enough. Turn back to the city.')}}P.tm=(P.tm||0)-dt;
  const nx=P.x+P.vx*dt,ny=P.y+P.vy*dt,sp=Math.hypot(P.vx,P.vy),w=heHit(nx,ny,P.h);
  if(w&&!P.tour){if(sp>340)return plaCrash(w);const wx=heHit(nx,P.y,P.h),wy=heHit(P.x,ny,P.h);if(!wx)P.x=nx;if(!wy)P.y=ny;P.vx*=wx?-.35:.8;P.vy*=wy?-.35:.8;if(sp>70&&!(P.sm>0)){P.sm=4;hdToast('Careful! Those blades are wide.')}}else{P.x=nx;P.y=ny}
  P.h+=P.vz*dt;const g=heGnd(P.x,P.y,Math.max(P.h,fl)),n2=HE_NO[g.k],f2=g.g+(n2?n2[0]:0)+(g.k=='blocked'?Math.max(0,58-g.g):0);
  if(P.h<f2){if(n2||P.vz>5){if(sp>330&&f2-P.h>40&&!P.tour)return plaCrash('ground');P.h+=(f2-P.h)*Math.min(1,dt*9);if(P.vz<0)P.vz=0;if(dn&&n2&&!(P.sm>0)){P.sm=6;hdToast(n2[1])}}
   else if(sp>150){P.h=f2+1;P.vz=20;if(!(P.sm>0)){P.sm=4;hdToast('Slow down before you land.')}}
   else{P.gr=1;P.h=f2;P.v=P.vx=P.vy=P.vz=0;P.roof=g.b?g:null;if(P.air>3&&!P.tour)heDown(P,g);if(typeof H3C!='undefined')H3C.shake=.35}}}
 const me=HD.me;me.x=clamp(P.x,20,HDW-20);me.y=clamp(P.y,PLA_N0+20,HDH-20);me.a=P.a;me.mv=0;HD.near=null;HD.zone=null;HD.hudT+=dt*4}
function heDown(P,g){const p=hePads().find(p=>Math.hypot(p.x-P.x,p.y-P.y)<HE_R&&Math.abs(p.h-P.h)<12);if(g.k=='field'){const ok=!HD.heF&&typeof evRew=='function'&&evRew();HD.heF=1;if(ok)fameAdd(1);return hdToast(`You landed on the 50-yard line! The grounds crew is NOT happy.${ok?' +1 fame.':''}`)}
 if(p)return hdToast(p.h?`Right on the H. ${p.n}. F takes the elevator down.`:`Right on the H. Welcome to ${p.n=='The Lodge'||p.n=='Airport'?'the '+p.n.replace('The ','').toLowerCase():p.n}.`);hdToast(g.k=='roof'?'You parked on a roof. F takes the elevator down.':gcBridge(P.x,P.y)?'On a bridge? Really? The cars are honking.':'Down in one piece! F to get out.')}
{const _f=plaFly;plaFly=function(dt,k,...a){return heIs(HD.fly)?heFly(dt,k):_f.call(this,dt,k,...a)}}
{const _b=plaBoard;plaBoard=function(...a){const P=HD.pl,r=_b.apply(this,a);if(heIs(P)&&!P.tour)hdToast(`${PLA[P.id].n}. Hold Space to go up, W to fly, Shift to come down.`);return r}}
{const _o=plaOut;plaOut=function(...a){const P=HD.fly;if(!heIs(P))return _o.apply(this,a);if(P.tour)return heTourEnd(P);if(P.gr&&P.roof){const B=P.roof.b;HD.fly=null;P.v=0;plaDrop(B.x+B.w/2,B.y+B.h+22);hdKeysTxt();if(typeof H3C!='undefined')H3C.fx=null;return hdToast('You take the elevator down. Your helicopter waits on the roof.')}
 if(!P.gr&&P.h-heGnd(P.x,P.y,P.h).g<230)return hdToast('Too low to jump! Land it with Shift, or climb first.');return _o.apply(this,a)}}
// the elevator back up
const heLift=()=>{const P=HD.pl;if(!heIs(P)||!P.roof||HD.fly||HD.boat||HD.drive||HD.chute||!heOn())return false;const B=P.roof.b,m=HD.me;return m.x>B.x-130&&m.x<B.x+B.w+130&&m.y>B.y-130&&m.y<B.y+B.h+130};
{const _ck=hdCarKey;hdCarKey=function(k,...a){try{if(k=='f'&&HD&&!HD.in&&!HD.rc&&!HD.pan&&heLift()&&!(HD.car&&Math.hypot(HD.car.x-HD.me.x,HD.car.y-HD.me.y)<70)){plaBoard();if(typeof H3C!='undefined')H3C.fx=null;return true}}catch(e){console.error(e)}return _ck.call(this,k,...a)}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{if(HD&&!HD.pan&&!HD.rc&&!HD.near&&!HD.in&&heLift()&&Math.hypot(HD.pl.x-HD.me.x,HD.pl.y-HD.me.y)>=96)hdBubble(g,HD.me.x,HD.me.y-30,'F  Elevator up to your helicopter',1)}catch(e){}return r}}
{const _kt=hdKeysTxt;hdKeysTxt=function(...a){const r=_kt.apply(this,a),el=$('hdkeys');if(el&&HD&&heIs(HD.fly))el.textContent=HD.fly.tour?'Enjoy the view · Q R or drag to look around · V camera · F enough':'Space up · Shift down · W S forward / back · A D turn · let go to hover · F get out / jump with a parachute · V camera · M map · Esc leave';return r}}
{const _hx=hdHudX;hdHudX=function(...a){let s=_hx.apply(this,a);const P=HD&&HD.fly;if(heIs(P)){const ft=(Math.round(P.h/14*3.28/10)*10).toLocaleString();s+=`<span class="small">${P.tour?'Skyline tour':PLA[P.id].n} · <b style="color:#7dd3fc">${hdMph(Math.abs(P.v))} mph</b> · ${ft} ft</span>`;if(!P.tour){const p=hePads().map(p=>[Math.hypot(p.x-P.x,p.y-P.y),p]).sort((a,b)=>a[0]-b[0])[0];if(p)s+=`<span class="small">🅷 ${p[1].n}${p[1].h?' (roof)':''} · ${p[0]<HE_R?'right below you':(Math.round(p[0]/14*3.28/10)*10).toLocaleString()+' ft away'}</span>`}}return s}}
{const _cx=careerXP;careerXP=function(...a){const r=_cx.apply(this,a);try{if(CAR()&&R.me&&feat('hood')&&heOn()&&R.hood&&R.hood.pl&&R.hood.pl.own&&R.hood.pl.own.exec)fameAdd(PLA.exec.fame)}catch(e){console.error(e)}return r}}
// ---------- the others in the sky ----------
{const on=()=>feat('helis'),ct=typeof GC_CT!='undefined'&&GC_CT,far=()=>{const dc=CT.dc,L=CT.LM.map(l=>[Math.hypot(l.x-dc[0],l.y-dc[1]),l]).sort((a,b)=>b[0]-a[0])[0];return L&&L[0]>900?[L[1].x,L[1].y]:[dc[0]+1800,dc[1]]};
 PLA_AIR.push({k:'hmed',hl:1,on,c:()=>ct?plaRing(CT.dc[0]+900,CT.dc[1]+500,3000,2300,560,.085):[6400,5600,3000,1500,900,.085]},{k:'htour',hl:1,on,c:()=>{if(!ct)return[4025,3500,1100,900,640,.2];const p=far();return plaRing(p[0],p[1],900,760,460,.2)}},{k:'hpol',hl:1,on,c:()=>ct?plaRing(CT.dc[0]-600,CT.dc[1]+300,3600,2600,620,-.07):[7600,5400,3200,1900,980,-.07]})}
// the police helicopter: turns up when a chase goes on, follows you, shines its light on you
function heCops(dt){const K=HD.cop,C=HD.drive&&HD.car,go=heOn()&&K&&K.ph=='chase'&&C&&(K.ran>9||typeof plUnits=='function'&&plUnits().length>=3);let H=HD.hcop;if(!H){if(!go)return;const a=rnd()*6.283;H=HD.hcop={x:C.x+Math.cos(a)*2200,y:C.y+Math.sin(a)*2200,h:900,a:a+Math.PI,p:0,r:0,pr:0,v:0,u:a,t:0,k:'hpol'};hdToast('🚁 The police helicopter is on its way.')}
 H.t+=dt;H.pr+=dt*32;H.on=go;let tx,ty;if(go){H.u+=dt*.35;tx=C.x+Math.cos(H.u)*170;ty=C.y+Math.sin(H.u)*170;H.out=0}else{H.out=(H.out||0)+dt;tx=H.x+Math.cos(H.a)*900;ty=H.y+Math.sin(H.a)*900;if(H.out>14){HD.hcop=null;return}}
 const d=Math.hypot(tx-H.x,ty-H.y),v=Math.min(980,d*1.5),w=Math.atan2(ty-H.y,tx-H.x),e=Math.atan2(Math.sin(w-H.a),Math.cos(w-H.a));H.a+=e*Math.min(1,dt*2.4);H.v+=(v-H.v)*Math.min(1,dt*1.6);H.x+=Math.cos(d<200?w:H.a)*H.v*dt;H.y+=Math.sin(d<200?w:H.a)*H.v*dt;H.p+=(-Math.min(.24,H.v/3200)-H.p)*Math.min(1,dt*2);H.r+=(clamp(e,-.4,.4)-H.r)*Math.min(1,dt*2);
 const top=Math.max(heTop(H.x,H.y,90),heTop(H.x+Math.cos(H.a)*240,H.y+Math.sin(H.a)*240,90)),want=go?Math.max(430,top+120):1200;H.h+=clamp(want-H.h,-240*dt,420*dt)}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(HD&&HD.on&&!HD.in&&!HD.rc){if(heOn())hePads();heCops(dt);heHear();const P=HD.pl;if(heIs(P)&&P!=HD.fly&&P.rv>0){P.rv=Math.max(0,P.rv-dt*.22);P.pr+=dt*P.rv*31}}else if(HD)HD.hcop=null}catch(e){console.error(e)}return r}}
{const _hu=hoodUI;hoodUI=function(...a){const r=_hu.apply(this,a);if(HD)HD.hcop=null;return r}}
// ---------- the sound: blades and a turbine, louder the closer ----------
let HE_SND=null;
function heHear(){if(typeof SND=='undefined'||!SND.master()||!SND.ft('townsnd'))return;if(!HE_SND){const n=9,l=[];for(let i=0;i<n;i++)l.push(['n',i/n,.1,'lp',330,120,1.1,1.5,{a:.006,c:4}],['n',i/n+.004,.05,'bp',900,500,1,.35,{a:.003,c:5}]);l.push(['n',0,1.25,'bp',2300,2300,5,.12,{a:0,h:1.25}],['n',1,.1,'lp',330,120,1.1,1.5,{a:.006,c:4}],['n',1+1/n,.1,'lp',330,120,1.1,1.5,{a:.006,c:4}]);SND.RC.L_rotor={d:1.25,loop:1,v:.34,l};HE_SND={me:SND.loop('L_rotor','town'),o:SND.loop('L_rotor','town')}}
 const F=HD.fly,P=heIs(F)?F:null,q=P||HD.fly||HD.car&&HD.drive&&HD.car||HD.me,Z=HD.pan?.4:1;if(P)HE_SND.me.set((.35+.35*P.rv+.2*Math.min(1,Math.abs(P.vz||0)/300))*Z*(typeof H3C!='undefined'&&H3C.mode==2?.8:1),.45+.62*P.rv,2600+Math.abs(P.v)*3);else if(heIs(HD.pl)&&HD.pl.rv>.05){const d=Math.hypot(HD.pl.x-q.x,HD.pl.y-q.y);HE_SND.me.set(Math.max(0,1-d/700)*.5*HD.pl.rv*Z,.45+.62*HD.pl.rv,1500)}else HE_SND.me.set(0);
 let b=0;(HD.apl||[]).concat(HD.hcop||[]).forEach(o=>{if(o.k!='heli'&&!o.hl&&o!=HD.hcop||o.hide)return;const d=Math.hypot(o.x-q.x,o.y-q.y,(o.h-(HD.fly?HD.fly.h:0))*.8);b=Math.max(b,1-d/1700)});HE_SND.o.set(b>0?Math.pow(b,1.6)*.55*Z:0,1.02,500+b*1700)}
// ---------- 3D ----------
if(typeof GC3_PLANE!='undefined'){
 // one body for all: c1 main color, c2 stripe, k size, n the name on the side
 const body=(b,c1,c2,n,bg,o)=>{o=o||{};b.push(h3S(o.k||1,o.k||1,o.k||1));const m={g:170};b.c(c1,m);gc3Body(b,[[-25,3,4,20.5],[-12,8.6,10.6,18.5],[6,10.6,12.6,17.2],[20,9.4,10.4,16],[29,5,6,14],[33,1.6,2,13]],16);b.c('#9cc7dd',{g:250,l:H3L.glass}).ball(18.5,18.2,0,13,9.2,9.6,16,10);b.c(c1,m).box(6,8,-10.2,20,14,10.2,'tb');b.c(c2,{g:120}).box(-14,14.4,-10.9,12,17,10.9,'tb');b.c('#24384a',{g:240,l:H3L.glass});[-1,1].forEach(s=>b.box(-9,18.5,s*9.6-.5,4,25,s*9.6+.5,'tb'));
  b.c(c1,m).tube([-20,22.5,0],[-74,27,0],3.8,1.5,10).rb(-3,27.5,0,22,5,9,2);b.c(c2,m);b.quad([-80,25,.8],[-66,25.5,.8],[-75,44,.8],[-83,44,.8]).quad([-66,25.5,-.8],[-80,25,-.8],[-83,44,-.8],[-75,44,-.8]).quad([-80,25,-.8],[-80,25,.8],[-83,44,.8],[-83,44,-.8]).quad([-66,25.5,.8],[-66,25.5,-.8],[-75,44,-.8],[-75,44,.8]);b.cb(-64,26,0,9,1.2,26,'');
  b.c('#4b5563',{g:140}).cyl(0,31,0,2.2,1.5,o.k?6:6.6,9);b.c('#9aa3ab',{g:150});[-1,1].forEach(s=>{b.tube([-21,2,s*12.5],[21,2,s*12.5],1.1,1.1,7).tube([21,2,s*12.5],[27,5,s*12.5],1.1,.9,7).tube([-9,10,s*6],[-9,2,s*12.5],.9,.9,5).tube([12,10,s*6],[12,2,s*12.5],.9,.9,5)});b.c('#ff2a1a',{e:255}).ball(-83,44.6,0,1.4,1.4,1.4,6,4);b.c('#fff4c2',{e:255}).ball(28,9,0,2,1.6,2,7,5);
  if(n)[0,1].forEach(q=>{b.push(q?h3Ry(Math.PI,-6,0,0):h3T(-6,0,0));h3Board(b,n,bg||c1,0,8,11.4,5.6,20,{e:70});b.pop()});b.pop()};
 const team=()=>{const t=R&&R.lg&&R.lg.t,c=t&&(t[0]&&t[0].col||typeof teamCol=='function'&&teamCol(0));return c&&/^#/.test(c[0])?c:['#1e3a8a','#f8fafc']};
 Object.assign(GC3_PLANE,{exec:b=>{let c;try{c=team()}catch(e){c=['#1e3a8a','#f8fafc']}body(b,c[0],c[1]||'#f8fafc','TEAM ONE',c[0],{k:1.28})},hmed:b=>body(b,'#f8fafc','#dc2626','✚ MEDIC','#dc2626'),htour:b=>body(b,'#f59e0b','#7c2d12','SKY TOURS','#7c2d12'),hpol:b=>body(b,'#111827','#f8fafc','POLICE','#1d4ed8'),hown:b=>body(b,'#dc2626','#f8fafc','','#dc2626')});
 const blade=()=>h3Mdl('heblade',()=>{const b=new H3B(200);b.c('#17191d',{g:60});for(let i=0;i<3;i++){b.push(h3Ry(i*2.0944));b.box(3,-.3,-1.9,54,.3,1.9,'').c('#facc15').box(50,-.4,-2,54.2,.4,2,'').c('#17191d',{g:60});b.pop()}b.c('#6b7280',{g:150}).cyl(0,-1.4,0,3.4,2.6,3,10);return b.done()}),
  tail=()=>h3Mdl('hetail',()=>{const b=new H3B(60);b.c('#17191d');[0,Math.PI/2].forEach(a=>{b.push(h3Rz(a));b.cb(0,-7.5,0,1.7,15,.5,'');b.pop()});return b.done()}),
  // the H: painted on the ground, or a lit deck on a roof
  cell=()=>h3Cell('hepad',256,256,(g,w)=>{g.clearRect(0,0,w,w);g.fillStyle='#3a4149';g.beginPath();g.arc(w/2,w/2,w/2-2,0,7);g.fill();g.lineWidth=11;g.strokeStyle='#f8fafc';g.beginPath();g.arc(w/2,w/2,w/2-16,0,7);g.stroke();g.fillStyle='#facc15';g.font='900 148px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',w/2,w/2+8)}),
  pad=h=>h3Mdl('hepad'+(h?1:0),()=>{const b=new H3B(700),e=cell(),R=HE_R,y=h?0:.9;if(h){b.c('#8b929a',{l:H3L.metal,ts:30,g:60}).cyl(0,-5,0,R,R+1,4.6,36,'t');b.c('#5b6672',{g:60});for(let i=0;i<8;i++){const a=i/8*6.283+.4;b.tube([Math.cos(a)*(R-8),-5,Math.sin(a)*(R-8)],[Math.cos(a)*(R-14),-39,Math.sin(a)*(R-14)],2,2,6)}}else b.c('#5b6672',{l:H3L.road,ts:40}).cyl(0,0,0,R+4,R+3,.8,36);b.c('#ffffff',{l:e.l,e:h?50:20}).quad([-R,y+.1,R],[R,y+.1,R],[R,y+.1,-R],[-R,y+.1,-R],e.uv);for(let i=0;i<12;i++){const a=i/12*6.283;b.c('#7fffb0',{e:255}).ball(Math.cos(a)*(R+1),y+.8,Math.sin(a)*(R+1),1.4,1.2,1.4,6,4)}
   if(!h){b.c('#cbd5e1',{g:120}).cyl(-R-10,0,-R+8,1.1,.9,46,6);b.c('#f97316',{f:26}).quad([-R-10,46,-R+8],[-R+10,43,-R+8],[-R+10,37,-R+8],[-R-10,34,-R+8]).quad([-R+10,43,-R+7.9],[-R-10,46,-R+7.9],[-R-10,34,-R+7.9],[-R+10,37,-R+7.9]);b.push(h3T(-14,0,R+16));b.c('#8b929a').cyl(0,0,0,1.2,1.2,10,6);h3Board(b,'🚁 HELIPAD','#1f2937',0,10,0,9,44,{two:1,ed:'#facc15',e:120});b.pop()}return b.done()}),
  rot=(out,E,P,h,k,rv)=>{const s=k||1;out.push(Object.assign({},E,{m:blade(),M:h3M(E.M,h3M(h3Ry(P.pr,0,h,0),h3S(s,1,s))),r:60}));out.push(Object.assign({},E,{m:tail(),M:h3M(E.M,h3M(h3T(-80*s,40*s-3,1.6),h3Rz(P.pr*2.3)))}))};
 {const _e=h3Ents;h3Ents=function(dt,...a){const out=_e.call(this,dt,...a);if(!HD||HD.rc||HD.in||!plaOn())return out;try{const e=H3.eye,near=(x,z,d)=>Math.abs(x-e[0])<d&&Math.abs(z-e[2])<d;
   if(heOn())hePads().forEach(p=>{if(near(p.x,p.y,p.h?4200:2200))out.push({m:pad(p.h),M:h3T(p.x,p.h?p.h:.2,p.y),x:p.x,z:p.y,y0:p.h,r:60,top:p.h+12})});
   (HD.apl||[]).concat(HD.hcop||[]).forEach(P=>{if(P!=HD.hcop&&!P.hl||!near(P.x,P.y,9000))return;const E=gc3Ent(gc3Plane(P.k),P.x,P.h,P.y,P.a,P.p,P.r,1);out.push(E);rot(out,E,P,37,1)});
   const P=HD.pl;if(heIs(P)&&(P==HD.fly||near(P.x,P.y,4600))){const E=gc3Ent(gc3Plane(P.id=='heli'?'hown':P.id),P.x,P.h,P.y,P.a,P.p,P.r,1);if(HD.fly==P&&H3C.mode==2)E.hide=1;out.push(E);rot(out,E,P,HE_ROT[P.id],P.id=='exec'?1.28:1)}}catch(x){console.error(x)}return out}}
 {const _x=h3Fx;h3Fx=function(X,dt,E,...a){const r=_x.call(this,X,dt,E,...a);if(!HD||HD.rc||HD.in||!plaOn())return r;try{const T=H3.t,P=HD.pl;
   // the blades blur into a disc, and close to the ground they blow up dust or spray
   const disc=(q,h,k,rv)=>X.pat(q.x,q.y,54*k,54*k,0,'#dbe4ee',.13*rv,q.h+h);(HD.apl||[]).concat(HD.hcop||[]).forEach(q=>{if(q==HD.hcop||q.k=='heli'||q.hl)disc(q,37,1,1)});
   if(heIs(P)&&P.rv>.2){disc(P,HE_ROT[P.id],P.id=='exec'?1.28:1,P.rv);if(HD.fly==P){const G=heGnd(P.x,P.y,P.h),ab=P.h-G.g,w=G.k=='wet';if(ab<150&&!G.b)for(let i=0;i<18;i++){const u=(T*.9+i*.618)%1,t=i*2.4,q=40+u*90;X.puff(P.x+Math.cos(t)*q,G.g+4+u*9,P.y+Math.sin(t)*q,9+u*15,w?'#e6f6ff':typeof ctSno=='function'&&GC_CT&&ctSno(P.x,P.y)?'#ffffff':'#cdbf9f',(w?.5:.3)*(1-u)*(1-ab/150)*P.rv)}
     // where you would touch down
     if(!P.gr&&!P.tour&&ab>14){const c=HE_NO[G.k]?'#f87171':'#7fffb0';X.ring(P.x,P.y,30+Math.min(40,ab*.05),3,c,.75,G.g+(G.k=='blocked'?54:1.6))}}}
   // the searchlight
   const H=HD.hcop,C=HD.car;if(H&&H.on&&C&&HD.drive){const d=Math.hypot(H.x-C.x,H.y-C.y);if(d<900){const k=clamp(1.4-d/650,0,1),y=h3Hgt(C.x,C.y)+1.2;X.pat(C.x,C.y,88,88,0,'#fffbe0',.34*k,y);const R=X.R,l=Math.hypot(R[0],R[2])||1,rx=R[0]/l,rz=R[2]/l;X.q([H.x-rx*4,H.h+4,H.y-rz*4],[H.x+rx*4,H.h+4,H.y+rz*4],[C.x+rx*70,y,C.y+rz*70],[C.x-rx*70,y,C.y-rz*70],h3Rgb('#fffbe0'),.13*k)}}}catch(e){console.error(e)}return r}}}
// ---------- the flat map ----------
{const _t=plaTop;plaTop=function(g,k,x,y,a,h,c){const col={heli:c?'#dc2626':'#0c4a6e',exec:'#1e3a8a',hmed:'#f8fafc',htour:'#f59e0b',hpol:'#111827'}[k];if(!col)return _t.apply(this,arguments);const D=(X,Y,f)=>{g.save();g.translate(X,Y);g.rotate(a);const s=(k=='exec'?1.28:1)*(1+h/2600);g.scale(s,s);g.fillStyle=f;g.beginPath();g.ellipse(4,0,28,11,0,0,7);g.fill();g.fillRect(-78,-2.4,60,4.8);g.fillRect(-84,-10,9,20);g.restore();return s};D(x+h*.25,y+h*.35,'#00000038');const s=D(x,y,col),t=typeof HD!='undefined'&&HD?HD.t*26:0;g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#ffffff30';g.beginPath();g.arc(0,0,52,0,7);g.fill();g.strokeStyle='#17191d';g.lineWidth=3;g.beginPath();for(let i=0;i<3;i++){g.moveTo(0,0);g.lineTo(Math.cos(t+i*2.0944)*52,Math.sin(t+i*2.0944)*52)}g.stroke();g.restore()}}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const r=_cd.call(this,g,all,...a);try{if(HD&&!HD.rc&&heOn()&&!g._h3){hePads().forEach(p=>all.push([p.h?1e7:-1e9+2,()=>{g.fillStyle='#3a4149';g.beginPath();g.arc(p.x,p.y,HE_R,0,7);g.fill();g.strokeStyle='#f8fafc';g.lineWidth=4;g.beginPath();g.arc(p.x,p.y,HE_R-6,0,7);g.stroke();g.fillStyle='#facc15';g.font='900 54px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('H',p.x,p.y+3)}]));const H=HD.hcop;if(H)all.push([1e8+H.h,()=>plaTop(g,'hpol',H.x,H.y,H.a,H.h)])}}catch(e){console.error(e)}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(!HD||HD.rc||!heOn())return;hePads().forEach(p=>{if(!p.q)dot(p.x,p.y,'#4ade80',3)});if(HD.hcop)dot(HD.hcop.x,HD.hcop.y,'#3b82f6',4)});
