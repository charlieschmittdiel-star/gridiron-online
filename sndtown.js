'use strict';
// Sounds for the Neighborhood (3D or flat, in all three games' towns): footsteps that match the ground, a car you can
// hear shift, tires, traffic going past, horns, crashes, fire and explosions, police sirens, doors, shops, races,
// drifting, neighbors talking, birds, the sea, the wind on the peak, your house, and the street-ball mini games.
// It only listens: once a frame it compares the town with how it was a frame ago, and it wraps the functions where things
// happen. It never rolls the dice or moves anything. Buttons inside the shops are handled by sndui.js.
// Switch: "Neighborhood sounds" (townsnd). Slider: Neighborhood. The sounds themselves are in snd.js. Load it last.
if(typeof hdFrame=='function'){
 const on=()=>SND.master()&&SND.ft('townsnd'),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),now=()=>performance.now()/1000;
 let ev=0;                                                             // when something last made a noise (so its message doesn't make another)
 const say=(n,o)=>{if(!on())return;ev=now();return SND.play(n,Object.assign({bus:'town'},o))};
 const ui=(n,o)=>{if(!on())return;ev=now();return UIS.play(n,o)};
 const T={},once=(n,gap,o)=>{const t=now();if(t-(T[n]||-99)<gap)return;T[n]=t;say(n,o)};
 const clicking=()=>UIS.on()&&UIS.busy();                              // a button press is about to answer by itself
 // where the ears are, and what is left and right of the camera
 const ear=()=>HD.drive&&HD.car?HD.car:HD.me;
 function panOf(x,y){const e=ear();try{if(typeof h3On=='function'&&h3On()&&H3.gl){const fx=e.x-H3.eye[0],fy=e.y-H3.eye[2],l=Math.hypot(fx,fy)||1;return cl(((x-e.x)*-fy/l+(y-e.y)*fx/l)/260,-.8,.8)}}catch(q){}return cl((x-e.x)/420,-.8,.8)}
 // something at a spot in town: quieter with distance, silent past `far`
 function near(n,x,y,far,o){if(SM&&SM.on)return;const e=ear(),d=Math.hypot(x-e.x,y-e.y);if(d>far)return;o=o||{};const k=Math.pow(1-d/far,1.4)*(HD.pan?.4:1);return say(n,Object.assign({},o,{v:(o.v==null?1:o.v)*k,pan:panOf(x,y)}))}
 const L={};const lp=(k,n,v,p,c)=>{(L[k]||(L[k]=SND.loop(n||k,'town'))).set(on()?v:0,p,c)};

 // ---------- the ground ----------
 const curb=(x,y)=>hdOnRoad(x,y)||hdOnRoad(x+24,y)||hdOnRoad(x-24,y)||hdOnRoad(x,y+24)||hdOnRoad(x,y-24);
 const area=(x,y)=>{try{return typeof arAt=='function'?arAt(x,y):null}catch(e){return null}};
 const inPark=(x,y)=>x>1300&&x<2300&&y>880&&y<1500;
 const SAND=2662;                                                       // Old Town: south of here is beach, all the way along
 const BUILT=/^(city|harbor|downtown|midtown|suburb)$/;                 // the areas (arAt) with streets and traffic
 // how loud the sea is here, 0 to 1: Old Town's beach, the bay and its bridges, the harbor wall and the ocean in the west
 function sea(x,y){if(typeof GC_CT!='undefined'&&GC_CT&&gcNew(x,y))return cl(1-ctW(x,y)/420,0,1);if(typeof gcNew!='function'||!gcNew(x,y))return cl((y-2250)/420,0,1);if(typeof gcE!='function')return 0;
  const d=y<GC_SEAWALL?(y<2776?1e3:x-gcE(y)):Math.min(x<gcE(GC_SEAWALL)?y-GC_SEAWALL:1e3,x-gcW(y));return cl(1-d/420,0,1)}
 const beach=(x,y)=>typeof GC_CT!='undefined'&&GC_CT&&gcNew(x,y)?!!GC_CT.P.beach&&ctW(x,y)<110:typeof gcNew!='function'||!gcNew(x,y)?y>SAND:typeof gcE=='function'&&(y<GC_SEAWALL?y>2776&&x<gcE(y)+110:x<gcW(y)+110);
 function under(x,y){if(curb(x,y)||typeof hwOn=='function'&&hwOn(x,y))return'tstep';if(beach(x,y))return'sstep';const a=area(x,y);
  if(a=='snow'||a=='desert')return'sstep';if(a=='peak')return'tstep';if(BUILT.test(a||'')&&a!='suburb')return'tstep';return'gstep'}
 let foot=0;
 function steps(me,run,surf){const k=Math.floor((me.ph||0)/Math.PI);if(k===foot)return;foot=k;const n=surf();if(n)SND.play(n,{bus:'town',v:run?1:.62,p:run?1.06:1,pan:k%2?.07:-.07})}

 // ---------- your car ----------
 const VOICE={sport:[1.16,1.1],super:[1.3,1.15],pickup:[.8,1.05],suv:[.84,.9],jeep:[.88,1.05],mini:[1.24,.75],hatch:[1.08,.85],minivan:[.92,.8],wagon:[.94,.85],police:[.94,1.1],taxi:[.96,.9]};
 const E={r:.6,g:0,sh:0,v:0,on:0};
 // rpm from speed, through five gears, so it climbs and drops like a real gearbox
 function engine(C,dt){const K=HD_CAR[C.id]||{},V=VOICE[K.st]||[1,1],sp=Math.abs(C.v),top=Math.max(200,K.top||480),u=cl(sp/top,0,1.25),thr=!HD.pan&&(HDK.w||(HDK.s&&C.v<=0))?1:0,hp=typeof hdHp=='function'?hdHp(C.id):1000,dead=typeof HD_STALL!='undefined'&&hp<=HD_STALL,dry=typeof hdGas=='function'&&hdGas(C.id)<=0;
  const G5=[0,.16,.33,.52,.74,1.3];let g=E.g;while(g<4&&u>G5[g+1]+.01)g++;while(g>0&&u<G5[g]-.05)g--;if(g>E.g&&thr){E.sh=.16;SND.play('carin',{bus:'town',v:.1,p:1.7})}E.g=g;if(E.sh>0)E.sh-=dt;
  const f=cl((u-G5[g])/(G5[g+1]-G5[g]),0,1),want=sp<12&&!thr?.62:sp<12?.95:.78+f*.82+g*.05;E.r+=(want-E.r)*Math.min(1,dt*(E.sh>0?16:7));
  const jit=hp<650?1+.05*Math.sin(now()*31)*Math.sin(now()*7.3):1,vol=dead||dry&&sp<30?0:(E.sh>0?.45:.42+.42*thr+.16*Math.min(1,u))*V[1];
  lp('eng','L_engine',vol*(HD.pan?.35:1),E.r*V[0]*jit,700+E.r*900+thr*2600+u*1500);
  const surf=under(C.x,C.y),slip=Math.abs(C.slip||0),hb=HDK[' ']&&!HD.pan&&sp>140;
  lp('road','L_road',cl(sp/620,0,1)*(surf=='tstep'?.55:1.15),.75+cl(sp/700,0,1)*.6,surf=='tstep'?2600:900);
  lp('wind','L_wind',cl((sp-280)/520,0,1)*.9,.9+cl(sp/800,0,1)*.5,2400);
  const sk=surf=='tstep'&&sp>110?cl(Math.max(slip>.14?slip*2.1:0,hb?.65:0,E.v>150&&HDK.s&&C.v>150?.35:0),0,1):0;lp('skid','L_skid',sk,.86+cl(sp/700,0,1)*.3+slip*.12,5200);
  if(typeof CMN!='undefined'){if(CMN.on&&!E.nos)say('boost',{v:1});E.nos=CMN.on;if(CMN.on)lp('nos','L_road',1.2,1.7,6000)}
  if(HD.burn)lp('fire','L_fire',1)}
 // the closest other cars: one voice each, moving past you
 function others(){const e=ear(),A=[];(HD.tf||[]).forEach(t=>{if(!t.gone)A.push([t,t.v||0])});if(HD.rc)HD.rc.ai.forEach(o=>A.push([o,(o.v||0)*1.1]));if(HD.cop)A.push([HD.cop,HD.cop.v||0]);if(HD.tow)A.push([HD.tow,200]);
  const B=A.map(([o,v])=>[Math.hypot(o.x-e.x,o.y-e.y),v,o]).filter(b=>b[0]<(HD.rc?420:330)).sort((a,b)=>a[0]-b[0]).slice(0,2);
  [0,1].forEach(i=>{const b=B[i],far=HD.rc?420:330;if(!b)return lp('o'+i,'L_engine',0);const k=Math.pow(1-b[0]/far,1.6);
   // nearing or leaving: a touch of doppler
   const d0=b[2]._sd;b[2]._sd=b[0];const dp=d0==null?0:cl((d0-b[0])/60,-.09,.09);lp('o'+i,'L_engine',k*(.2+cl(b[1]/500,0,1)*.4),(.66+cl(b[1]/620,0,1)*.7)*(1+dp),600+k*1700)});
  const n=B[0];lp('pass','L_road',n?Math.pow(1-n[0]/330<0?0:1-n[0]/330,2)*cl(n[1]/300,0,1)*.8:0,1,1500)}

 // ---------- around you: the hum of town, the sea, wind, birds ----------
 let bird=4;
 function around(dt){const e=ear(),a=area(e.x,e.y),inn=HD.in||SM&&SM.on,k=inn?.16:HD.pan?.55:1,town=!a&&e.x<4260&&e.y<2800||BUILT.test(a||''),park=inPark(e.x,e.y);
  lp('city','L_city',(town?park?.45:.8:.12)*k,a=='city'||a=='downtown'?1.1:1,inn?500:4000);
  lp('waves','L_waves',sea(e.x,e.y)*k,1,inn?500:9000);
  if(!HD.drive)lp('wind','L_wind',(a=='peak'?1:a=='snow'?.7:a=='desert'?.55:a=='meadow'||a=='farm'?.25:0)*k,a=='desert'?.8:1,3000);
  // the fountain in Town Square
  if(typeof HD2FOUNT!='undefined')lp('fount','L_rain',Math.pow(cl(1-Math.hypot(e.x-HD2FOUNT.x,e.y-HD2FOUNT.y)/420,0,1),2)*.8*k,.9,3800);
  if(inn||HD.pan)return;if((bird-=dt)>0)return;const r=SND.rr;
  if(HD.rc){bird=5;return}const far=a=='desert'||a=='snow'||a=='farm'?'crow':r()<.5?'bird':'bird2';bird=(park||a=='meadow'?1.4:town?4:3)+r()*(park||a=='meadow'?3.5:7);if(a=='desert'&&r()<.6)return;
  SND.play(sea(e.x,e.y)>.55&&r()<.7?'gull':far,{bus:'town',v:.5+r()*.6,pan:r()*1.4-.7,p:.9+r()*.25})}

 // ---------- what changed since the last frame ----------
 let S=null;
 function chat(n){const t=n.say||'';if(/♪/.test(t))return near('busk',n.x,n.y,420,{});if(/CLICK/.test(t))return near('shutter',n.x,n.y,420);
  const e=ear(),d=Math.hypot(n.x-e.x,n.y-e.y);if(d>260||now()-(T.chat||0)<.3)return;T.chat=now();const h=((n.o&&n.o.skin||'')+(n.o&&n.o.shirt||'')).split('').reduce((a,c)=>(a*31+c.charCodeAt(0))|0,7);
  const up=/!/.test(t),m=Math.min(4,1+Math.floor(t.length/9));for(let i=0;i<m;i++)SND.play('chat',{bus:'town',force:1,v:(1-d/260)*(up?1:.7),p:(.8+(Math.abs(h)%50)/90)*(up&&i==m-1?1.18:1-.03*i),pan:panOf(n.x,n.y),at:i*.13})}
 function look(dt){const me=HD.me,C=HD.car,q={HD,drive:HD.drive?1:0,car:C,burn:HD.burn>0?1:0,flash:HD.flash>0,horn:HD.horn>0,spin:me.spin>0,jk:me.jk>0,ko:HD.tfKO>0,cop:HD.cop,cph:HD.cop&&HD.cop.ph,in:HD.in,near:HD.near,evc:HD.evc,dog:HD.evc&&HD.evc.dog&&HD.evc.dog.follow,tow:HD.tow&&HD.tow.ph,rc:HD.rc};
  const p=S;S=q;if(!p||p.HD!==HD)return;
  if(q.drive&&!p.drive){say('carin');say('ignite',{at:.42,p:typeof hdGas=='function'&&hdGas(C.id)<=0?.8:1});E.r=.6;E.g=0}
  if(!q.drive&&p.drive&&C)say('carin',{p:.94});
  if(q.horn&&!p.horn)say('horn',{p:C&&HD_CAR[C.id]?(VOICE[HD_CAR[C.id].st]||[1])[0]:1});
  if(!q.drive&&q.spin&&!p.spin)say('spin',{v:.8});if(!q.drive&&q.jk&&!p.jk&&!q.ko)say('juke',{v:.8});
  if(q.ko&&!p.ko){say('bump',{v:.8});say('ground',{at:.3})}
  // police
  if(q.cop&&!p.cop)say('whoop');if(q.cop&&q.cph=='chase'){const K=HD.cop,e=ear(),d=Math.hypot(K.x-e.x,K.y-e.y);if(now()-(T.siren||0)>1.46){T.siren=now();SND.play('siren',{bus:'town',force:1,v:cl(1.1-d/1100,.12,1),pan:panOf(K.x,K.y)*.7})}}
  if(q.cph=='stop'&&p.cph=='chase')say('whoop',{p:.9});if(!q.cop&&p.cop&&p.cph=='chase'&&q.drive)say('good',{at:.1});
  // horns in traffic
  (HD.tf||[]).forEach(t=>{const b=t._sh||0;t._sh=t.honk||0;if((t.honk||0)>b+.4){const s=1+((t.len||60)%7-3)*.05;near('horn',t.x,t.y,560,{p:s,v:.8});if(t.wait>3)near('horn',t.x,t.y,560,{p:s,v:.8,at:.32,force:1})}});
  // people
  (HD.npc||[]).forEach(n=>{const t=n.sayT>0?n.say:'';if(t&&t!==n._ss)chat(n);n._ss=t});
  if(q.evc&&!p.evc&&Math.hypot((q.evc.n||q.evc.item||me).x-me.x,(q.evc.n||q.evc.item||me).y-me.y)<900)say('ping',{v:.55});
  if(q.dog&&!p.dog)say('bark');if(HD.evc&&HD.evc.dog&&!q.dog&&(T.dogT=(T.dogT||0)-dt)<0){T.dogT=2.2+SND.rr()*2.5;near('bark',HD.evc.dog.x,HD.evc.dog.y,620,{})}
  if(q.tow!=p.tow&&HD.tow){if(q.tow=='hook')near('wrench',HD.tow.x,HD.tow.y,600);else if(q.tow=='haul')near('lift',HD.tow.x,HD.tow.y,600)}
  if(q.in&&!p.in){say('door')}else if(!q.in&&p.in)say('doorout');
  if(q.near&&q.near!==p.near&&!q.drive)SND.play('hover',{bus:'town',v:2.2});
  // a drift that counted
  const sh=HD.dr&&HD.dr.show;if(sh&&sh!==T.dshow)say('good',{p:sh.p>3000?1.12:1});T.dshow=sh;
  race(q,p)}
 let RC0={};
 function race(q,p){const Q=q.rc;if(!Q){if(p.rc)RC0={};return}
  if(Q.ph=='count'){const n=Math.ceil(Q.cd-.6);if(n!==RC0.n&&n>0&&n<4)say('beep');RC0.n=n}else if(RC0.ph=='count'){say('beep2');say('cheer',{v:.45,at:.1})}
  if(Q.ph!='count'){const lap=Math.floor(Q.me.prog/SPW.L),pos=Q.me.fin||rcPos();if(RC0.lap!=null&&lap>RC0.lap&&!Q.me.fin)say(lap+1>=Q.e.laps?'sweet':'ping');RC0.lap=lap;
   if(RC0.pos&&pos!=RC0.pos&&!Q.me.fin&&Q.t>2&&now()-(T.rp||0)>.7){T.rp=now();say(pos<RC0.pos?'up':'down',{v:1.4})}RC0.pos=pos;
   if(Q.me.fin&&!RC0.fin){RC0.fin=1;say('flag');say(Q.me.fin<=3?'win':'toast',{at:.15});if(Q.me.fin<=3)say('cheer',{v:.8,at:.1})}}
  RC0.ph=Q.ph}

 // ---------- one frame ----------
 {const _f=hdFrame;hdFrame=function(ts,...a){const t0=HD&&HD.last;const r=_f.call(this,ts,...a);try{if(HD&&HD.on&&on()){const dt=t0?cl((ts-t0)/1000,0,.05):0;look(dt);
   if(HD.in){const I=HD.in;if(!I.ed&&!I.sit)steps(I.me,HDK.shift,()=>{const d=hsData(I.id),ch=hsAt(I.id,Math.floor(I.me.x/HC),Math.floor(I.me.y/HC)),f=ch&&(d.f[ch.toUpperCase()]||(HSE[I.id].f||{})[ch.toUpperCase()])||'oak';return/^carpet|turf/.test(f)?'gstep':/tile|slate|marble|check/.test(f)?'tstep':'wstep'})}
   else if(HD.drive&&HD.car){engine(HD.car,dt);E.v=Math.abs(HD.car.v)}
   else if(!HD.pan&&HD.me.mv)steps(HD.me,HDK.shift,()=>under(HD.me.x,HD.me.y));
   if(!HD.in&&!(SM&&SM.on)){others();const k=HD.husk||(HD.burn&&!HD.drive?HD.car:null);if(k){const e=ear();lp('fire','L_fire',cl(1-Math.hypot(k.x-e.x,k.y-e.y)/520,0,1)*(HD.husk?.55:1))}}
   around(dt);if(SM&&SM.on)mini()}}catch(e){if(!T.err){T.err=1;console.error(e)}}return r}}

 // ---------- things that happen in one function ----------
 if(typeof hdCarStep=='function'){const _f=hdCarStep;hdCarStep=function(...a){const C=HD&&HD.car,v0=C?Math.abs(C.v):0;const r=_f.apply(this,a);if(C&&HD.car===C&&C.v&&v0>45&&Math.abs(C.v)<v0*.45&&v0-Math.abs(C.v)>40)T.hit=v0;return r}}
 if(typeof hdCrash=='function'){const _f=hdCrash;hdCrash=function(C,imp,...a){const r=_f.call(this,C,imp,...a);if(imp>260)once('crash',.35,{v:cl(imp/620,.45,1.1)});else if(imp>40)once('bump',.3,{v:cl(imp/260,.25,1)});return r}}
 if(typeof hdBoom=='function'){const _f=hdBoom;hdBoom=function(...a){const C=HD&&HD.car,x=C&&C.x,y=C&&C.y;const r=_f.apply(this,a);if(C){const e=HD.me,d=Math.hypot(x-e.x,y-e.y);say('boom',{v:cl(1.1-d/1400,.25,1)});say('crash',{at:.12,v:.5,p:.8})}return r}}
 // money and fame that arrive on their own (a paycheck, a tip); when you press a button for it, the button answers
 if(typeof hdPay=='function'){const _f=hdPay;hdPay=function(t,v,...a){const r=_f.call(this,t,v,...a);if(HD&&HD.on&&v&&!clicking())once(v>0?'coins':'money',.2);return r}}
 if(typeof fameAdd=='function'){const _f=fameAdd;fameAdd=function(v,...a){const r=_f.call(this,v,...a);if(HD&&HD.on&&v&&!clicking())once(v>0?'fame':'bad',.5,{v:v>0?.8:1});else if(HD&&HD.on&&v>0)once('fame',.5,{at:.18,v:.7});return r}}
 // messages: good news, bad news, or just a note. Quiet when the thing itself just made a sound.
 if(typeof hdToast=='function'){const _f=hdToast;hdToast=function(t,...a){const r=_f.call(this,t,...a);try{if(HD&&HD.on&&on()){if(clicking())UIS.result(t);else{const at=ev;setTimeout(()=>{if(ev===at&&now()-ev>.12)UIS.result(t)},30)}}}catch(e){}return r}}
 // going into a shop, and back out to the street
 const SHOP=/^(wallet|mini|map)$/;
 if(typeof hdEnter=='function'){const _f=hdEnter;hdEnter=function(k,...a){const was=HD&&HD.pan;const r=_f.call(this,k,...a);if(HD&&!was&&HD.pan&&!SHOP.test(HD.pan)&&!/^pl_/.test(HD.pan)){say('door');say('shopbell',{at:.16})}else if(HD&&!was&&HD.pan)say('map');return r}}
 if(typeof hdPanClose=='function'){const _f=hdPanClose;hdPanClose=function(...a){const was=HD&&HD.pan,b=was&&HDBLD.some(x=>x.k==was);const r=_f.apply(this,a);if(b&&HD&&!HD.pan)say('doorout',{v:.8,at:.04});else if(was&&!clicking())ui('back');return r}}
 if(typeof hdWallet=='function'){const _f=hdWallet;hdWallet=function(...a){const was=HD&&HD.pan;const r=_f.apply(this,a);if(!was&&!clicking())ui('open');return r}}
 if(typeof hdGetIn=='function'){const _f=hdGetIn;hdGetIn=function(...a){const b=HD&&HD.drive;const r=_f.apply(this,a);if(HD&&!b&&!HD.drive&&HD.car)ui('nope');return r}}
 // your house: sitting down, switches, decorating with the keyboard and mouse
 if(typeof hsUse=='function'){const _f=hsUse;hsUse=function(...a){const I=HD&&HD.in,i=I&&I.near,s0=I&&I.sit,o0=i&&i[4];const r=_f.apply(this,a);if(!I||!HD.in)return r;if(I.sit!==s0)I.sit&&i&&/^(tub|hottub|swim)$/.test(i[0])?say('splash'):say(I.sit?'gstep':'wstep',{v:I.sit?2:1,p:.8});else if(i&&i!='door'&&i[4]!==o0)ui(i[4]?'on':'off');return r}}
 if(typeof hsPut=='function'){const _f=hsPut;hsPut=function(...a){const E1=HD&&HD.in&&HD.in.ed,h=E1&&E1.hold;const r=_f.apply(this,a);if(h){if(E1.hold)ui('nope');else{say('place');if(h.from=='new')ui('money',{at:.05})}}return r}}
 if(typeof hsDown=='function'){const _f=hsDown;hsDown=function(e,...a){const E1=HD&&HD.in&&HD.in.ed,h=E1&&E1.hold,b=HD&&HD.in&&HD.in.bake;const r=_f.call(this,e,...a);if(E1&&!h&&E1.hold)ui('grab');else if(E1&&E1.paint&&b&&!HD.in.bake)say('spray');return r}}
 if(typeof hsTurn=='function'){const _f=hsTurn;hsTurn=function(...a){const r=_f.apply(this,a);if(!clicking()&&HD&&HD.in&&HD.in.ed&&HD.in.ed.hold)ui('whoosh',{v:.6});return r}}
 if(typeof hsEdit=='function'){const _f=hsEdit;hsEdit=function(o,...a){const r=_f.call(this,o,...a);if(!clicking())ui(o?'open':'ok');return r}}

 // ---------- street basketball, street soccer and pickup football (smini.js) ----------
 let M=null;
 function mini(){const s=SM,b=s.ball||s.b,q={s,m:b&&b.m,h:b&&b.h,own:s.own,vx:b&&b.vx||0,vy:b&&b.vy||0,a:s.sc[0],z:s.sc[1],ph:s.ph,make:b&&b.make,st:s.pl.filter(x=>x.stun>0).length,ds:s.me&&s.me.dash>0};const p=M;M=q;if(!p||p.s!==s)return;
  const pan=b&&b.x!=null?cl((b.x/s.W-.5)*1.1,-.6,.6):0,o=v=>({pan,v:v==null?1:v});if(q.ds&&!p.ds)say('juke',o());if(q.st>p.st)say('swat',o(.8));
  if(s.s=='hoops'){if(q.m!=p.m){if(q.m=='pass')say('pass',o());else if(q.m=='shot')say('release',o(1.3));else if(q.m=='reb')say(p.m=='shot'?'rim':'block',o());else if(q.m=='hold'&&p.m!='hold')say('grip',o())}
   if(q.a+q.z>p.a+p.z){say('swish',o());say('net',{pan,at:.1})}
   if(q.m=='hold'&&s.ph=='live'&&q.h&&Math.hypot(q.h.vx||0,q.h.vy||0)>20){const t=now();if(t-(T.dr||0)>.36){T.dr=t;SND.play('dribble',{bus:'town',pan,v:.8})}}}
  else if(s.s=='soc'||s.ball&&s.ball.vx!=null){const dv=Math.hypot(q.vx-p.vx,q.vy-p.vy);if(q.own!==p.own){if(!q.own&&s.ph=='live')say(s.shot?'shot':'kick',o());else if(q.own&&p.own&&q.own.team!=p.own.team)say('slidet',o(.8));else if(q.own)say('kick',o(.4))}else if(!q.own&&dv>140&&s.ph=='live')say('post',o(.5));
   if(q.a+q.z>p.a+p.z)say('goalnet',o())}
  else if(q.m!=p.m){if(q.m=='air')say('release',o(1.5));else if(q.m=='carry')say('grip',o());else if(p.m=='carry'||p.m=='air')say('pads',o(.8))}
  if(q.a>p.a)say('cheer',{v:.6,at:.12});else if(q.z>p.z)say('groan',{v:.55,at:.12});if(q.ph!=p.ph&&(q.ph=='live')&&/check|kick/.test(p.ph||''))say('whistle2',{v:.7});
  // your feet
  const m=s.me;if(m&&Math.hypot(m.vx||0,m.vy||0)>30){const t=now();if(t-(T.sf||0)>.24){T.sf=t;SND.play(s.s=='hoops'?'tstep':'gstep',{bus:'town',v:.5})}}}
 if(typeof hdStreetDone=='function'){const _f=hdStreetDone;hdStreetDone=function(c,us,them,ff,...a){const r=_f.call(this,c,us,them,ff,...a);say(!ff&&us>them?'win':'loss',{at:.12});return r}}
}
