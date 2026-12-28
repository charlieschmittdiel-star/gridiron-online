'use strict';
// The Neighborhood's side of the secret cheats (see secret.js). It runs in the football page and in town/ (the same
// Neighborhood inside the basketball and soccer games), so one file does all three. Everything is wrapped from the
// outside and does nothing while its switch is off. Load it after secret.js and every Neighborhood file.
const SHD={up:0,vy:0,air:0,tf:null,cops:[],fans:[],t:0,park:0};
const shOn=()=>SEC.n>0&&!!(typeof HD!='undefined'&&HD&&HD.on!==0&&HD.me)&&!secNet();
// out in the open: not inside a house, at a race, in a boat or a plane
const shOut=()=>shOn()&&!HD.in&&!HD.rc&&!HD.boat&&!HD.fly&&!HD.chute;
if(!SECA.g)Object.assign(SECA,{g:'n',live:()=>false,w:()=>innerWidth,h:()=>innerHeight,P:()=>[0,0],jump:0,band:()=>3});
{const _l=SECA.live;SECA.live=()=>_l()||shOn()}
const SHA={g:'n',live:()=>true,w:()=>innerWidth,h:()=>innerHeight,P:()=>[0,0],jump:0,band:()=>3};
// ---------- up in the air ----------
let shAir=0;
const shRoof=(x,h,y)=>{try{return typeof h3On=='function'&&h3On()&&H3.gl&&H3.town?h3Block(x,h,y):false}catch(e){return false}};
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(!SEC.n||!HD)return _so.call(this,x,y,rad,...a);if(shAir&&!HD.in&&!HD.rc)return x<30||y<30||x>HDW-30||y>HDH-30||shRoof(x,SHD.up+6,y);
 if(HD.drive&&secOn('amphib')&&!HD.rc&&typeof gcWater=='function'&&gcWater(x,y))return x<30||y<30||x>HDW-30||y>HDH-30;
 if(HD.drive&&SHD.tf&&HD.tf&&!HD.rc&&(secOn('truck')||secOn('monster'))){const t=HD.tf;HD.tf=SHD.tf;try{return _so.call(this,x,y,rad,...a)}finally{HD.tf=t}}return _so.call(this,x,y,rad,...a)}}
// up and down for whoever you are right now. k: what is holding you up, up: is the button down
function shLift(dt,car){const solid=(x,y)=>car?!hdCarFree(x,y,HD.car.a):hdSolid(x,y,10),p=car?HD.car:HD.me,sp=!HD.pan&&HDK[' '],jet=!car&&secOn('jetpack'),fly=car&&secOn('flycar');
 if(jet||fly){if(sp)SHD.vy+=(230-SHD.vy)*Math.min(1,dt*3.2);else SHD.vy+=((HDK.shift&&fly?-330:-120)-SHD.vy)*Math.min(1,dt*2.4);if(SHD.up<=0&&!sp)SHD.vy=0}
 else if(SHD.up>0||SHD.vy>0)SHD.vy-=(!car&&secOn('superjump')?620:!car&&secOn('moon')?95:500)*dt;
 let n=SHD.up+SHD.vy*dt;if(n>1100){n=1100;SHD.vy=0}if(n<SHD.up&&SHD.up>8&&shRoof(p.x,n,p.y)){n=SHD.up;SHD.vy=0;SHD.roof=1}else SHD.roof=0;
 if(n<30&&n<SHD.up&&SHD.air){shAir=0;const bad=solid(p.x,p.y);shAir=1;if(bad){let f=null;shAir=0;for(let r=8;r<90&&!f;r+=8)for(let i=0;i<10;i++){const a=i*.628+r;if(!solid(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r)){f=[p.x+Math.cos(a)*r,p.y+Math.sin(a)*r];break}}shAir=1;if(f){p.x=f[0];p.y=f[1];if(car){HD.me.x=p.x;HD.me.y=p.y}}else{n=30;SHD.vy=Math.max(0,SHD.vy);if(!(SHD.warn>0)){SHD.warn=3;hdToast('Nowhere to land here. Keep going.')}}}}
 if(n<=0){if(SHD.up>40&&SHD.vy<-150&&typeof hdFx=='function')for(let i=0;i<10;i++)hdFx(p.x,p.y,(rnd()-.5)*160,(rnd()-.5)*160,.6,4,'#d6c396',6);n=0;if(SHD.vy<0)SHD.vy=0}SHD.up=n;SHD.air=n>6?1:0;if(SHD.warn>0)SHD.warn-=dt;
 if((jet||fly)&&sp&&typeof hdFx=='function'&&rnd()<dt*40)hdFx(p.x-Math.cos(p.a)*(car?26:6),p.y-Math.sin(p.a)*(car?26:6),(rnd()-.5)*40,(rnd()-.5)*40,.35,4,rnd()<.5?'#f97316':'#facc15',4)}
function shJump(){if(!shOut()||HD.drive||HD.pan||SHD.up>1&&!SHD.roof||secOn('jetpack'))return;if(secOn('superjump')){SHD.vy=430;secTone(260,820,.22,.05,'square')}else if(secOn('moon')){SHD.vy=170;secTone(200,520,.5,.04,'sine')}}
// the town swallows every key, so listen through its own key hook
if(typeof hdKeyHook=='function'){const _kh=hdKeyHook;hdKeyHook=function(k,e,...a){if(SEC.n&&k==' '&&!e.repeat)try{shJump()}catch(x){console.error(x)}return _kh.call(this,k,e,...a)}}
if(typeof hdGetOut=='function'){const _go=hdGetOut;hdGetOut=function(...a){if(shOn()&&SHD.air)return hdToast(SHD.roof?'That is a roof. Fly down first.':'Land first!');return _go.apply(this,a)}}
// ---------- launching things ----------
// o is a person or a car of the town. h: how high, T: how long, dx/dy: how far they go
function shLaunch(o,h,T,dx,dy){if(o.shf)return;o.shf={t:0,T,h,dx,dy,sp:(rnd()<.5?-1:1)*(4+rnd()*6)};o.stop=Math.max(o.stop||0,T+.8)}
const shPeople=()=>HD.npc.concat(HD.cp||[],SHD.fans);
function shFlyers(dt){const go=(o,car)=>{const f=o.shf;if(!f)return;f.t+=dt;if(f.t>f.T+(f.sq?0:.6)){o.shf=null;if(f.sq&&o.L){o.gone=.5;o.x=o.y=-999}}};shPeople().forEach(o=>go(o));(HD.tf||[]).forEach(o=>go(o,1));SHD.tf=(HD.tf||[]).filter(t=>!t.shf)}
function shHits(dt){const C=HD.car,dr=HD.drive&&C,P=dr?C:HD.me,v=dr?Math.max(Math.abs(C.v),SHD.v0||0):SHD.sp||0,rag=secOn('ragdoll'),big=secOn('giant')&&!dr;if(SHD.up>45)return;
 if(rag||big)shPeople().forEach(n=>{const d=Math.hypot(n.x-P.x,n.y-P.y);if(n.shf||d>(dr?40:big?40:24)||v<(dr?90:big?60:240))return;const k=dr?Math.min(2.4,v/260):1;shLaunch(n,70+90*k,1+.5*k,(n.x-P.x)/(d||1)*150*k,(n.y-P.y)/(d||1)*150*k);n.say=['WAAAH!','I can flyyy!','AAAAH!','Not agaaain!'][rnd()*4|0];n.sayT=1.8;if(secOn('squeak'))secSqueak();secTone(180,70,.2,.12,'triangle')});
 const bk=dr&&(C.v*SHD.vs<=0||Math.abs(C.v)<v*.6)?28:0; // the game stops cars a little before they touch
 if(dr&&(secOn('truck')||secOn('monster'))&&v>50)(HD.tf||[]).forEach(t=>{if(t.gone||t.shf||t.cop&&t.gone)return;const c=Math.cos(t.a),s=Math.sin(t.a),dx=C.x-t.x,dy=C.y-t.y,f=dx*c+dy*s,l=-dx*s+dy*c;if(Math.abs(f)>t.len*.5+30+bk||Math.abs(l)>t.wid+24+bk*.6)return;
  if(secOn('truck')){const m=Math.hypot(dx,dy)||1;shLaunch(t,150+Math.min(260,v*.4),1.9,-dx/m*260,-dy/m*260);if(SHD.vs)C.v=SHD.vs*.92;t.v=0;t.say=['WHEEEE!','My caaaar!','I just washed it!'][rnd()*3|0];t.sayT=2;secBoomS()}
  else{t.shf={t:0,T:7,sq:1};if(SHD.vs)C.v=SHD.vs*.9;t.v=0;t.stop=9;t.say='CRUNCH';t.sayT=1.6;SHD.bump=.35;secNoise(.3,600,.35);secTone(110,50,.25,.2,'square')}})}
if(typeof hdCrash=='function'){const _cr=hdCrash;hdCrash=function(C,imp,...a){if(shOn()&&(secOn('truck')||secOn('monster')))return;return _cr.call(this,C,imp,...a)}}
if(typeof hdSetHp=='function'){const _sh=hdSetHp;hdSetHp=function(id,v,...a){if(shOn()&&secOn('truck'))v=Math.max(+v||0,hdHp(id));return _sh.call(this,id,v,...a)}}
// ---------- police chaos: a pack of patrol cars that never gives up ----------
function shCopAt(){const P=HD.drive&&HD.car?HD.car:HD.me,L=(HD.tf||[]).filter(t=>!t.gone&&t.x>0).map(t=>[Math.hypot(t.x-P.x,t.y-P.y),t]).filter(q=>q[0]>380&&q[0]<1500).sort((a,b)=>a[0]-b[0]);if(L.length){const t=L[Math.random()*Math.min(6,L.length)|0][1];return[t.x,t.y,t.a]}
 for(let i=0;i<30;i++){const a=Math.random()*6.28,r=450+Math.random()*350,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(x>40&&y>40&&x<HDW-40&&y<HDH-40&&!hdSolid(x,y,18))return[x,y,a+Math.PI]}return null}
function shPolice(dt){const L=SHD.cops;if(!secOn('police')||!shOut()){L.length=0;return}const P=HD.drive&&HD.car?HD.car:HD.me,want=9;
 if(L.length<want&&(SHD.ct=(SHD.ct||0)-dt)<=0){SHD.ct=.5;const q=shCopAt();if(q&&!L.some(c=>Math.hypot(c.x-q[0],c.y-q[1])<70)){L.push({x:q[0],y:q[1],a:q[2],v:150,stk:0});if(L.length==1)hdToast('🚨 EVERY patrol car in town is after you!')}}
 let near=0;L.forEach((c,i)=>{const dx=P.x-c.x,dy=P.y-c.y,d=Math.hypot(dx,dy);if(d>1900||c.stk>4){const q=shCopAt();if(q){c.x=q[0];c.y=q[1];c.a=q[2];c.stk=0}return}if(d<95)near++;
  let w=Math.atan2(dy,dx)+(d>120?Math.sin(HD.t*.7+i*2)*.25:0);L.forEach(o=>{if(o===c)return;const e=Math.hypot(o.x-c.x,o.y-c.y);if(e<58){const b=Math.atan2(c.y-o.y,c.x-o.x);w+=Math.atan2(Math.sin(b-w),Math.cos(b-w))*.55}});if(c.dg>0){c.dg-=dt;w=c.da}
  let df=Math.atan2(Math.sin(w-c.a),Math.cos(w-c.a));c.a+=clamp(df,-3.4*dt,3.4*dt);const top=d<80?Math.min(120,Math.abs(HD.drive?P.v:0)+40):HD.drive?Math.max(330,Math.min(620,Math.abs(P.v)+90)):260;c.v+=clamp(top-c.v,-600*dt,420*dt);
  const free=(x,y)=>!hdSolid(x,y,15)&&Math.hypot(x-P.x,y-P.y)>40,nx=c.x+Math.cos(c.a)*c.v*dt,ny=c.y+Math.sin(c.a)*c.v*dt,sv=HD.drive;HD.drive=0;if(free(nx,ny)){c.x=nx;c.y=ny;c.stk=Math.max(0,c.stk-dt)}else{c.v*=.5;if(d>90){c.stk+=dt*2;let b=null,bs=1e9;for(let k=0;k<12;k++){const a=k*.5236;if(!hdSolid(c.x+Math.cos(a)*44,c.y+Math.sin(a)*44,15)){const s=Math.hypot(P.x-c.x-Math.cos(a)*44,P.y-c.y-Math.sin(a)*44)+Math.random()*30;if(s<bs){bs=s;b=a}}}if(b!=null){c.dg=.4;c.da=b;c.a=b}}}HD.drive=sv});
 if(L.length&&(SHD.si=(SHD.si||0)-dt)<=0){SHD.si=.55;SHD.sf=!SHD.sf;secTone(SHD.sf?680:920,SHD.sf?920:680,.5,.018,'triangle')}
 const slow=HD.drive?Math.abs(P.v)<70:1;if(near>=3&&slow&&SHD.up<30&&!(SHD.bc>0)){SHD.bt=(SHD.bt||0)+dt;if(SHD.bt>1.6){SHD.bt=0;SHD.bc=5;secToast('🚔 BUSTED! They let you off with a warning. Run!');if(HD.drive)P.v=0;L.length=0;SHD.ct=5}}else SHD.bt=0;if(SHD.bc>0)SHD.bc-=dt}
// ---------- fan frenzy ----------
const SH_SAY=['SIGN MY SHIRT!','OVER HERE!!','I LOVE YOU!','One selfie! ONE!','Sign my forehead!','Is it really you?!','MVP! MVP! MVP!','My mom is a huge fan!','Can I have your shoes?','AAAAAAH!'];
function shFans(dt){const L=SHD.fans;if(!secOn('frenzy')||!shOut()){L.length=0;return}const P=HD.drive&&HD.car?HD.car:HD.me,cols=['#ef4444','#f59e0b','#10b981','#3b82f6','#8b5cf6','#ec4899','#f8fafc','#14b8a6'],sk=['#f2d0b1','#e0ac85','#c68863','#8a5536'],pk=a=>a[Math.random()*a.length|0];
 if(L.length<26&&(SHD.ft=(SHD.ft||0)-dt)<=0){SHD.ft=.12;const a=Math.random()*6.28,r=260+Math.random()*320,x=P.x+Math.cos(a)*r,y=P.y+Math.sin(a)*r;if(!hdSolid(x,y,10))L.push({x,y,a:0,ph:Math.random()*6,sp:215+Math.random()*90,say:'',sayT:0,stop:0,o:{shirt:pk(cols),skin:pk(sk),hair:pk(['#1f1a17','#3b2414','#a16b2c','#d9b25c']),hat:Math.random()<.3?'cap':null,hatC:pk(cols),pants:pk(['#1f2937','#334155','#7c6f5a'])}})}
 for(let i=L.length-1;i>=0;i--){const f=L[i];if(f.shf)continue;const dx=P.x-f.x,dy=P.y-f.y,d=Math.hypot(dx,dy)||1,R=(HD.drive?62:34)+i%3*20;if(d>1300){L.splice(i,1);continue}let vx=0,vy=0;if(d>R+6){vx=dx/d*f.sp;vy=dy/d*f.sp}else if(d<R-8){vx=-dx/d*170;vy=-dy/d*170}L.forEach(o=>{if(o===f)return;const e=Math.hypot(f.x-o.x,f.y-o.y);if(e<22&&e>0){vx+=(f.x-o.x)/e*110;vy+=(f.y-o.y)/e*110}});
  const sv=HD.drive;HD.drive=0;if(!hdSolid(f.x+vx*dt,f.y,9))f.x+=vx*dt;if(!hdSolid(f.x,f.y+vy*dt,9))f.y+=vy*dt;HD.drive=sv;f.a=Math.atan2(dy,dx);f.ph+=dt*(Math.hypot(vx,vy)>40?15:5);if(f.sayT>0)f.sayT-=dt;else if(Math.random()<dt*.35&&L.filter(o=>o.sayT>0).length<5){f.say=pk(SH_SAY);f.sayT=1.8}}}
// both are drawn like everyone else in town, so they show up in 3D by themselves
if(typeof hdCarDraw=='function'){const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const r=_cd.call(this,g,all,...a);if(shOn()&&(SHD.cops.length||SHD.fans.length)){SHD.cops.forEach((c,i)=>all.push([c.y,()=>{if(typeof plCar=='function')plCar(g,c,1);else{g.save();g.translate(c.x,c.y);g.scale(.62,.62);hdCarTop(g,0,0,c.a,'#111827','police');g.restore()}}]));SHD.fans.forEach(f=>{all.push([f.y,()=>hdPerson(g,f.x,f.y,f.a,f.ph,f.o)]);if(f.sayT>0)all.push([1e9-2,()=>hdBubble(g,f.x,f.y-26,f.say)])})}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(shOn()){SHD.cops.forEach(c=>dot(c.x,c.y,Math.floor(HD.t*5)%2?'#ef4444':'#3b82f6',3.4));SHD.fans.forEach(f=>dot(f.x,f.y,'#f0abfc',1.8))}});
// ---------- every step of the town ----------
{const _cs=hdCarStep;hdCarStep=function(dt,...a){const C=HD&&HD.car;if(!shOut()||!C)return _cs.call(this,dt,...a);const fly=secOn('flycar'),sp=HDK[' '],x0=C.x,y0=C.y;shAir=SHD.air;SHD.vs=C.v;SHD.v0=Math.abs(C.v);if(fly)HDK[' ']=0;let r;
 // in the air, on the water and on monster wheels there is no slow grass
 const K=HD_CAR[C.id],gr=K&&K.grass,any=SHD.air||secOn('monster')||secOn('amphib')&&typeof gcWater=='function'&&gcWater(C.x,C.y);if(any&&K)K.grass=1;
 try{r=_cs.call(this,dt,...a);if(secOn('ice')&&dt>0&&HD.car===C){const vx=(C.x-x0)/dt,vy=(C.y-y0)/dt,k=1-Math.exp(-1.15*dt);SHD.ci=SHD.ci||[vx,vy];SHD.ci[0]+=(vx-SHD.ci[0])*k;SHD.ci[1]+=(vy-SHD.ci[1])*k;const nx=x0+SHD.ci[0]*dt,ny=y0+SHD.ci[1]*dt;if(hdCarFree(nx,ny,C.a)){C.x=nx;C.y=ny;HD.me.x=nx;HD.me.y=ny}else SHD.ci=[0,0]}}finally{HDK[' ']=sp;if(any&&K){if(gr==null)delete K.grass;else K.grass=gr}}
 if(HD.car===C&&HD.drive)shLift(dt,1);shAir=0;return r}}
{const _st=hdStep;hdStep=function(dt,...a){if(!shOut()){if(HD&&SEC.n){SHD.up=SHD.vy=SHD.air=0}shAir=0;return _st.call(this,SEC.n?secSlow(dt):dt,...a)}
 dt=secSlow(dt);const me=HD.me,foot=!HD.drive,x0=me.x,y0=me.y;SHD.t+=dt;if(foot)shAir=SHD.air;let r;try{r=_st.call(this,dt,...a);
  if(HD&&HD.on!==0&&foot&&!HD.drive&&shOut()&&dt>0){let dx=me.x-x0,dy=me.y-y0;const far=Math.hypot(dx,dy)>60;SHD.sp=far?0:Math.hypot(dx,dy)/dt;
   if(!far){const go=(x,y)=>{if(!hdSolid(x,me.y,10))me.x=x;if(!hdSolid(me.x,y,10))me.y=y};const k=(secOn('turbo')?1.9:0)+(SHD.air&&secOn('jetpack')?1.6:SHD.air?.5:0);if(k&&(dx||dy))for(let i=0;i<3;i++)go(me.x+dx*k/3,me.y+dy*k/3);
    if(secOn('ice')){const vx=(me.x-x0)/dt,vy=(me.y-y0)/dt,q=1-Math.exp(-1.5*dt);SHD.fi=SHD.fi||[0,0];SHD.fi[0]+=(vx-SHD.fi[0])*q;SHD.fi[1]+=(vy-SHD.fi[1])*q;me.x=x0;me.y=y0;go(x0+SHD.fi[0]*dt,y0+SHD.fi[1]*dt)}SHD.sp=Math.hypot(me.x-x0,me.y-y0)/dt}
   shLift(dt,0)}}finally{shAir=0}
 if(!shOut())return r;try{if(foot!==!HD.drive){SHD.ci=SHD.fi=null}shHits(dt);shFlyers(dt);shPolice(dt);shFans(dt);if(SHD.bump>0)SHD.bump-=dt;
  if(secOn('amphib')&&HD.drive&&HD.car&&typeof gcWater=='function'&&!SHD.air){const C=HD.car,w=gcWater(C.x,C.y)&&!gcBridge(C.x,C.y);if(w&&!SHD.wet)hdToast('Splash! Your car floats.');SHD.wet=w;if(w&&Math.abs(C.v)>40&&rnd()<dt*50)hdFx(C.x-Math.cos(C.a)*26,C.y-Math.sin(C.a)*26,(rnd()-.5)*120,(rnd()-.5)*120,.6,4,rnd()<.5?'#ffffff':'#bae6fd',5)}
  if(!HD.drive&&secOn('amphib')&&HD.car&&typeof gcWater=='function'&&gcWater(HD.me.x,HD.me.y)&&!gcDock(HD.me.x,HD.me.y,0)&&!gcBridge(HD.me.x,HD.me.y)){HD.drive=1;HD.car.v=0;HD.me.x=HD.car.x;HD.me.y=HD.car.y;hdToast('You would get wet. Drive to the shore first.')}
  if(secOn('truck')&&HD.burn)HD.burn=0;if(secOn('garage'))shGarage(true)}catch(e){console.error(e)}return r}}
// leaving the town or switching off in mid-air puts you back on the ground
function shGround(){SHD.up=SHD.vy=SHD.air=0;shAir=0;if(!HD||!HD.me||HD.in||HD.rc)return;const C=HD.drive&&HD.car,bad=C?!hdCarFree(C.x,C.y,C.a):hdSolid(HD.me.x,HD.me.y,10);if(!bad||HD.boat||HD.fly||HD.chute)return;for(let r=10;r<4000;r+=14)for(let i=0;i<14;i++){const a=i*.449+r,x=(C||HD.me).x+Math.cos(a)*r,y=(C||HD.me).y+Math.sin(a)*r;if(x<40||y<40||x>HDW-40||y>HDH-40)continue;if(C?hdCarFree(x,y,C.a):!hdSolid(x,y,10)){if(C){C.x=x;C.y=y;C.v=0}HD.me.x=x;HD.me.y=y;return}}}
['flycar','jetpack','superjump','moon','amphib'].forEach(id=>{const o=SEC.hook[id];SEC.hook[id]=v=>{if(o)o(v);if(!v&&typeof HD!='undefined'&&HD)shGround()}});
[['police','cops'],['frenzy','fans']].forEach(([id,k])=>{const o=SEC.hook[id];SEC.hook[id]=v=>{if(o)o(v);if(!v)SHD[k].length=0}});
{const _hc=hoodClose;hoodClose=function(...a){try{if(SEC.n&&HD){shGround();SHD.cops.length=SHD.fans.length=0;secSlowOff()}}catch(e){}return _hc.apply(this,a)}}
{const _hu=hoodUI;hoodUI=function(...a){SHD.up=SHD.vy=SHD.air=0;SHD.cops.length=SHD.fans.length=0;return _hu.apply(this,a)}}
const secSlowOff=()=>{SEC.slow=0};
// ---------- teleport: tap the map ----------
function shMapAt(X,Y){const h=HDS(),m=h.mm==null?1:h.mm;if(m===0||HD.rc)return null;const big=m==2,P=typeof gcP=='function'?gcP():HD.me,Y0=typeof GC_Y0=='number'?GC_Y0:0,W=big?Math.min(innerWidth-40,(innerHeight-90)*HDW/(HDH-Y0)):216,H1=big?W*(HDH-Y0)/HDW:184,x0=big?Math.max((innerWidth-W)/2,Math.min(innerWidth-W-14,350)):innerWidth-W-12,y0=big?(innerHeight-H1)/2:12,k=big?W/HDW:.092,ox=big?0:P.x-W/2/k,oy=big?Y0:P.y-H1/2/k;if(X<x0||Y<y0||X>x0+W||Y>y0+H1)return null;return[clamp(ox+(X-x0)/k,40,HDW-40),clamp(oy+(Y-y0)/k,Y0+40,HDH-40)]}
function shPort(x,y){const dr=HD.drive&&HD.car;SHD.up=SHD.vy=SHD.air=0;HD.drive=0;gcGo(x,y);if(typeof gcWater=='function'&&gcWater(HD.me.x,HD.me.y)||hdSolid(HD.me.x,HD.me.y,10))shGround();if(dr){const C=dr,q=HD.me;C.x=q.x;C.y=q.y;C.v=0;HD.drive=1;C.a=0;for(let r=0;r<900&&!hdCarFree(C.x,C.y,C.a);r+=7){const a=r*.9;C.x=q.x+Math.cos(a)*r;C.y=q.y+Math.sin(a)*r;C.a=r%28<14?0:Math.PI/2}q.x=C.x;q.y=C.y}
 for(let i=0;i<26;i++)hdFx(HD.me.x,HD.me.y,(rnd()-.5)*300,(rnd()-.5)*300,.7,5,['#a78bfa','#f0abfc','#ffffff'][i%3],6);secBeep([660,990,1320],.06);hdToast('Zap!')}
addEventListener('pointerdown',e=>{try{if(!SEC.n||!secOn('teleport')||!shOut()||HD.pan||!e.target||e.target.tagName!='CANVAS'||!e.target.closest('#hood'))return;const q=shMapAt(e.clientX,e.clientY);if(!q)return;e.stopImmediatePropagation();e.preventDefault();shPort(q[0],q[1])}catch(x){console.error(x)}},true);
// ---------- free garage: lend everything, and take it all back later ----------
function shGarage(v){try{if(typeof R=='undefined'||!R||!CAR())return;const h=HCAR(),B=[[h.cars,typeof HD_CAR!='undefined'?HD_CAR:{}],[BTS().own,typeof BTK!='undefined'?BTK:{}],[PLS().own,typeof PLA!='undefined'?PLA:{}]],k=['c','b','p'];
 if(v){const L=h.secL=h.secL||{c:[],b:[],p:[]};let n=0;B.forEach(([own,all],i)=>Object.keys(all).forEach(id=>{if(!own[id]){own[id]=1;if(!L[k[i]].includes(id))L[k[i]].push(id);n=1}}));if(n)save()}
 else if(h.secL){const L=h.secL;delete h.secL;B.forEach(([own],i)=>L[k[i]].forEach(id=>delete own[id]));if(h.ride&&!h.cars[h.ride])h.ride=null;if(typeof HD!='undefined'&&HD&&HD.car&&!h.cars[HD.car.id]){if(HD.drive)HD.drive=0;HD.car=null;hdKeysTxt()}[BTS(),PLS()].forEach(s=>{if(s.cur&&!s.own[s.cur])s.cur=null});if(typeof HD!='undefined'&&HD){if(HD.pl&&!PLS().own[HD.pl.id]&&!HD.pl.rent)HD.pl=null;hdGarOff()}save()}}catch(e){console.error(e)}}
const hdGarOff=()=>{if(shOn()&&!HD.in)shGround()};
SEC.hook.garage=v=>{if(v)shGarage(true);else shGarage(false)};
// a borrowed car can't be sold
if(typeof hdSell=='function'){const _s=hdSell;hdSell=function(id,...a){try{const L=HCAR().secL;if(L&&L.c.includes(id))return hdToast('That one is borrowed (Free garage). You can only drive it.')}catch(e){}return _s.call(this,id,...a)}}
['btSell','plaSell'].forEach(n=>{if(typeof window[n]!='function')return;const f=window[n];window[n]=function(id,...a){try{const L=HCAR().secL;if(L&&L[n=='btSell'?'b':'p'].includes(id))return hdToast('That one is borrowed (Free garage). You can only use it.')}catch(e){}return f.call(this,id,...a)}});
// a save from when it was on, opened with it off
{const _hu=hoodUI;hoodUI=function(...a){try{if(CAR()&&!secOn('garage')&&HCAR().secL)shGarage(false);else if(secOn('garage'))shGarage(true)}catch(e){}return _hu.apply(this,a)}}
// ---------- how it looks ----------
const SH_PINK='#ff2fa8';
{const _ct=hdCarTop;hdCarTop=function(g,x,y,a,col,...r){return _ct.call(this,g,x,y,a,SEC.n&&secOn('pink')&&shOn()?SH_PINK:col,...r)}}
if(typeof tfVan=='function'){const _v=tfVan;tfVan=function(g,x,y,a,c,...r){return _v.call(this,g,x,y,a,SEC.n&&secOn('pink')&&shOn()?SH_PINK:c,...r)}}
if(typeof hwSemi=='function'){const _s=hwSemi;hwSemi=function(g,t,...r){return _s.call(this,g,SEC.n&&secOn('pink')&&shOn()?{...t,c:SH_PINK,tc:'#ff9bd8'}:t,...r)}}
{const _p=hdPerson;hdPerson=function(g,x,y,a,ph,o,...r){if(!SEC.n||!shOn()||!o||typeof h3Rec=='function'&&h3Rec(g))return _p.call(this,g,x,y,a,ph,o,...r);
 const me=o===HD.look;let k=1;if(me&&secOn('giant'))k=2;const f=!me&&shPeople().find(n=>n.o===o);const L=f&&f.shf,u=L?L.t/L.T:0,up=me?SHD.up:L&&u<1?4*L.h*u*(1-u):0;g.save();g.translate(x,y-up*.5);g.scale(k*(1+up*.003)*(secOn('paper')?.25:1),k*(1+up*.003));if(L&&u<1)g.rotate(L.t*L.sp);_p.call(this,g,0,0,a,ph,secOn('clones')?HD.look:o,...r);if(secOn('mascot')||secOn('bighead')){const h=secOn('mascot');if(h)secAnimal(g,SEC_AN[secRnd(o.shirt+o.skin,6)],0,-2,secOn('bighead')?17:11);else{g.fillStyle=o.skin;g.strokeStyle='#0008';g.lineWidth=1;g.beginPath();g.arc(0,0,15,0,7);g.fill();g.stroke();g.fillStyle=o.hair;g.beginPath();g.arc(-4,0,12,0,7);g.fill()}}g.restore()}}
if(typeof h3Ents=='function'){
 // the animal heads, sized for a person of the town
 const mesh=k=>h3Mdl('sec_'+k,()=>{const b=new H3B(3000),[c,d]=SEC_AC[k],K='#1b1420';b.c(c).ball(.2,4.4,0,4.5,4.3,4.6,18,12);
  if(k=='bear')[-1,1].forEach(s=>{b.c(c).ball(-.3,8.2,s*3.2,1,1.7,1.7,10,8);b.c(d).ball(.5,8.2,s*3.2,.6,1,1,8,6)});if(k=='bunny')[-1,1].forEach(s=>{b.c(c).ball(-.4,11.4,s*1.7,.8,4.2,1.25,10,10);b.c(d).ball(.3,11.4,s*1.7,.5,3.1,.7,8,8)});if(k=='cat'||k=='pig')[-1,1].forEach(s=>{b.c(c).tube([0,6.6,s*2.6],[0,k=='cat'?11.4:9.8,s*3.7],1.7,.15,8);b.c(d).tube([.6,6.9,s*2.6],[.7,k=='cat'?10.4:9.2,s*3.5],.9,.1,6)});
  const ey=k=='frog'?8.4:5.4,ex=k=='frog'?1.6:4,ez=k=='frog'?2.3:1.75;[-1,1].forEach(s=>{if(k=='frog')b.c(c).ball(.3,8.1,s*2.3,1.7,1.8,1.6,10,8);b.c('#ffffff',{g:120}).ball(ex-.1,ey,s*ez,.8,1.1,.95,10,8);b.c(K,{g:200}).ball(ex+.5,ey,s*ez,.45,.65,.5,8,6)});
  if(k=='duck')b.c(d).ball(5.4,3.2,0,2.4,.7,2,12,6).ball(5.1,2.3,0,1.9,.5,1.7,12,6);else if(k=='pig'){b.c(d).tube([4,3.6,0],[5.6,3.6,0],1.5,1.5,14);b.c(K).ball(5.6,3.7,.55,.15,.35,.25,6,5).ball(5.6,3.7,-.55,.15,.35,.25,6,5)}else if(k=='frog')b.c(K).ball(4,3.2,0,.9,.25,2.9,12,5);else{b.c(d).ball(4.1,3,0,1.5,1.5,1.9,12,8);b.c(K).ball(5.5,3.8,0,.55,.5,.75,8,6)}
  return b.done()});
 const {sin,cos}=Math;
 const _e=h3Ents;h3Ents=function(dt,...a){let L=null;if(SEC.n&&shOn()&&!HD.in){L=new Map();shPeople().concat(HD.tf||[]).forEach(o=>{if(o.shf&&!o.gone)L.set(o.x+'|'+o.y,o.shf)})}const out=_e.call(this,dt,...a);if(!L)return out;
  try{const C=HD.car,D=HD.drive&&C,add=[],T=H3.t,bh=secOn('bighead'),an=secOn('mascot'),dis=secOn('disco');
   out.forEach(E=>{if(!E||E.still||!E.M)return;const f=L.get(E.x+'|'+E.z),mc=D&&Math.abs(E.x-C.x)<.01&&Math.abs(E.z-C.y)<.01;let M=E.M;
    if(E.k=='p'){if(bh&&E.B)[2,11,12,13,14,15,16,17,18,19].forEach(i=>{if(E.B[i])E.B[i]=h3M(E.B[i],h3S(2.1,2.1,2.1))});
     if(E.me&&secOn('giant')){M=h3M(M,h3S(2.05,2.05,2.05));E.top*=2;E.r*=2}if(secOn('paper'))M=h3M(M,h3S(1,1,.1));
     if(dis&&!mc)M=h3M(h3T(0,Math.abs(sin(T*6.2+E.x))*4,0),h3M(M,h3Ry(sin(T*3.1+E.z)*.8)));if(E.me&&SHD.up){M=h3M(h3T(0,SHD.up,0),M);E.y0=SHD.up;E.top+=SHD.up}
     if(E.me&&secOn('jetpack')&&!E.hide)add.push({m:h3Mdl('sec_jet',()=>{const b=new H3B(600);b.c('#9ca3af',{g:200});[-1,1].forEach(s=>{b.tube([-3.2,14.5,s*1.7],[-3.2,21,s*1.7],1.4,1.4,12).ball(-3.2,21,s*1.7,1.4,1.7,1.4,10,6);b.c('#ef4444').tube([-3.2,13,s*1.7],[-3.2,14.6,s*1.7],1.7,1.1,10);b.c('#9ca3af',{g:200})});return b.done()}),M,x:E.x,z:E.z,r:E.r,top:E.top});
     if(an&&E.B&&!E.hide){const q=SEC_AN[secRnd(E.o?E.o.shirt+E.o.skin:E.x,6)];E.shA=h3M(E.B[2],h3S(bh?.95:1.05,bh?.95:1.05,bh?.95:1.05));E.shK=q}}
    if(mc&&SHD.up)M=h3M(h3T(0,SHD.up,0),M);
    if(E.mine&&E.k=='c'){if(D&&SHD.up)M=h3M(M,h3Rz(clamp(SHD.vy*.0011,-.25,.3)));if(secOn('monster')&&E.B){const wr=E.m.wr||8;M=h3M(M,h3M(h3T(0,wr*1.5,0),h3S(1.12,1.2,1.12)));for(let i=1;i<5;i++)if(E.B[i])E.B[i]=h3M(h3T(0,-wr*.35,0),h3M(E.B[i],h3S(2,2,2.1)))}if(secOn('monster')&&SHD.bump>0)M=h3M(h3T(0,sin(SHD.bump/.35*Math.PI)*16,0),M)}
    else if(mc&&E.k=='p'&&secOn('monster'))M=h3M(h3T(0,9,0),M);
    if(f){if(f.sq)M=h3M(M,h3S(1.12,.22,1.12));else{const u=Math.min(1,f.t/f.T),up=4*f.h*u*(1-u),bk=f.t>f.T?1-(f.t-f.T)/.6:u;M=h3M(h3T(f.dx*bk,up+(E.k=='p'?0:6),f.dy*bk),h3M(M,u<1?h3M(h3T(0,12,0),h3M(h3Rx(f.t*f.sp),h3M(h3Rz(f.t*f.sp*.6),h3T(0,-12,0)))):E.k=='p'?h3M(h3T(0,3,0),h3Rx(1.5)):h3S(1,1,1)))}}
    E.M=M;if(E.shA){add.push({m:mesh(E.shK),M:h3M(M,E.shA),x:E.x,z:E.z,r:E.r,top:E.top});E.shA=null}});out.push(...add)}catch(e){if(!SHD.er)console.error(SHD.er=e)}return out}
 let cam=0;{const _h=h3Hgt;h3Hgt=function(x,z,...a){const h=_h.call(this,x,z,...a);return cam?h+SHD.up:h}}
 {const _c=h3Camera;h3Camera=function(...a){cam=SEC.n&&SHD.up>0?1:0;try{return _c.apply(this,a)}finally{cam=0}}}
 {const _w=h3Walk;h3Walk=function(...a){const c=cam;cam=0;try{return _w.apply(this,a)}finally{cam=c}}}
 if(typeof h3Person=='function'){const _p=h3Person;h3Person=function(x,z,a,ph,o,...r){if(!SEC.n||!shOn()||!secOn('clones'))return _p.call(this,x,z,a,ph,o,...r);const E=_p.call(this,x,z,a,ph,HD.look||o,...r);E.o=o;return E}}}
// lights, scratches and big pixels over the finished picture
{const _d=hdDraw;hdDraw=function(...a){const r=_d.apply(this,a);if(!shOn()||!HD.cv)return r;const now=performance.now()/1000,dt=Math.min(.05,now-(SHD.dt||now));SHD.dt=now;
 const g=HD.cv.getContext('2d');if(!g||!g.drawImage)return r;const sv=SECA,w=SEC.wx;g.save();try{SECA=SHA;SEC.wx='';const k=HD.dpr||1;g.setTransform(k,0,0,k,0,0);
  if(secOn('retro')&&!HD.pan){const c=HD.cv,W=Math.round(innerWidth/4),H1=Math.round(innerHeight/4);if(!SHD.px)SHD.px=document.createElement('canvas');const p=SHD.px;if(p.width!=W||p.height!=H1){p.width=W;p.height=H1}const q=p.getContext('2d');q.clearRect(0,0,W,H1);const gl=typeof H3!='undefined'&&H3.cv&&H3.cv.parentNode&&typeof h3On=='function'&&h3On()?H3.cv:null;if(gl)q.drawImage(gl,0,0,W,H1);q.drawImage(c,0,0,W,H1);g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.clearRect(0,0,c.width,c.height);g.drawImage(p,0,0,c.width,c.height);g.setTransform(k,0,0,k,0,0)}
  secFx(g,dt)}catch(e){if(!SHD.ed)console.error(SHD.ed=e)}finally{SECA=sv;SEC.wx=w;g.restore()}return r}}
// the keys line at the bottom says what Space does now
{const _k=hdKeysTxt;hdKeysTxt=function(...a){const r=_k.apply(this,a);try{const el=$('hdkeys');if(el&&shOn()){const t=HD.drive?secOn('flycar')?'hold Space to FLY, Shift to dive':'':secOn('jetpack')?'hold Space to FLY':secOn('superjump')||secOn('moon')?'Space jumps':'';el.textContent=el.textContent.replace(/^🤫 [^·]* · /,'').replace(t&&HD.drive?'Space handbrake · ':/^$/,'');if(t)el.textContent=`🤫 ${t} · `+el.textContent}}catch(e){}return r}}
['flycar','jetpack','superjump','moon'].forEach(id=>{const o=SEC.hook[id];SEC.hook[id]=v=>{if(o)o(v);if(typeof HD!='undefined'&&HD)hdKeysTxt()}});
// unlimited money in the basketball and soccer copy of the Neighborhood (secfb.js does it in the football page)
if(typeof TOWN!='undefined')SEC.tick.push(()=>{if(TOWN.on&&R&&secOn('money')&&!((R.money||0)>=999)){hdSync();R.money=999;HDS().bal=999}});
