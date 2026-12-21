'use strict';
// The Lakeside Speedway: a stadium with an oval track where you race your own car against five other drivers.
// Walk up to the gate (or drive up to it) on Main Avenue and press E. Three events: the Rookie Cup, the Pro Series
// (fame 25) and the Night Grand Prix (fame 50). The first paid race of each event every week costs an entry fee and pays
// prize money and fame for a top-three finish; after that you can still race it for fun. Your car's top speed and
// acceleration matter, walls and other cars dent it (repairs at Ace Body Shop), and drifting gets you round the
// corners quicker. Esc retires from a race. Driver names are made up.
// This file wraps functions from hood.js, cars.js, wreck.js and smini.js and leaves the originals alone. Load it
// after drift.js.
{const add=[['Career','race','Speedway racing','Race your car against other drivers at the Lakeside Speedway in the Neighborhood. Top three win prize money and fame.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const SPW={x:2700,y:880,w:1240,h:960,cx:3320,cy:1360,Ls:260,Ro:330,Ri:180};SPW.Rm=(SPW.Ro+SPW.Ri)/2;SPW.L=4*SPW.Ls+2*Math.PI*SPW.Rm;SPW.s0=SPW.Ls;   // s0: the start/finish line
const RACES=[{k:'rookie',n:'Rookie Cup',laps:4,fee:.01,prize:[.04,.02,.01],fame:0,fw:1,ai:{top:420,acc:320,grip:850}},
 {k:'pro',n:'Pro Series',laps:5,fee:.02,prize:[.15,.07,.03],fame:25,fw:2,ai:{top:555,acc:430,grip:1050}},
 {k:'gp',n:'Night Grand Prix',laps:6,fee:.06,prize:[.5,.22,.09],fame:50,fw:3,ai:{top:690,acc:560,grip:1250}}];
const SPW_DRV=[['Rico Vance','#ef4444'],['Lena Park','#22c55e'],['Dusty Moore','#f59e0b'],['Kai Brooks','#3b82f6'],['Nina Shaw','#a855f7'],['Max Hollow','#14b8a6'],['Tess Rhee','#f472b6'],['Omar Diaz','#e5e7eb']];
const rcOn=()=>typeof feat=='function'&&feat('race')&&feat('cars');
const SPW_B={k:'speedway',n:'Lakeside Speedway',ic:'🏁',x:SPW.x,y:SPW.y,w:SPW.w,h:SPW.h,door:'n',roof:'#334155'};HDBLD.push(SPW_B);
// ---------- the track: distance from the middle line, how far round a lap a point is, and a point on the track ----------
function rcD(x,y){return Math.hypot(x-clamp(x,SPW.cx-SPW.Ls,SPW.cx+SPW.Ls),y-SPW.cy)}   // (a function so race4.js can swap in the other tracks' shapes)
function rcS(x,y){const {cx,cy,Ls,Rm}=SPW;if(x>=cx-Ls&&x<=cx+Ls)return y<cy?x-(cx-Ls):2*Ls+Math.PI*Rm+(cx+Ls-x);
 if(x>cx+Ls)return 2*Ls+Rm*(Math.atan2(y-cy,x-(cx+Ls))+Math.PI/2);let t=Math.atan2(y-cy,x-(cx-Ls));if(t<0)t+=2*Math.PI;return 4*Ls+Math.PI*Rm+Rm*(t-Math.PI/2)}
function rcPt(s,off){const {cx,cy,Ls,Rm,L}=SPW;s=((s%L)+L)%L;const r=Rm+(off||0);if(s<2*Ls)return[cx-Ls+s,cy-r,0];s-=2*Ls;
 if(s<Math.PI*Rm){const t=-Math.PI/2+s/Rm;return[cx+Ls+Math.cos(t)*r,cy+Math.sin(t)*r,t+Math.PI/2]}s-=Math.PI*Rm;
 if(s<2*Ls)return[cx+Ls-s,cy+r,Math.PI];s-=2*Ls;const t=Math.PI/2+s/Rm;return[cx-Ls+Math.cos(t)*r,cy+Math.sin(t)*r,t+Math.PI/2]}
function rcCurve(s){const {Ls,Rm,L}=SPW;s=((s%L)+L)%L;return(s>2*Ls&&s<2*Ls+Math.PI*Rm)||s>4*Ls+Math.PI*Rm}
const rcRel=s=>{let d=s-SPW.s0;d=((d%SPW.L)+SPW.L)%SPW.L;return d>SPW.L-400?d-SPW.L:d};
// ---------- the stadium on the map ----------
function rcCap(g,r){const {cx,cy,Ls}=SPW;g.beginPath();g.moveTo(cx-Ls,cy-r);g.lineTo(cx+Ls,cy-r);g.arc(cx+Ls,cy,r,-Math.PI/2,Math.PI/2);g.lineTo(cx-Ls,cy+r);g.arc(cx-Ls,cy,r,Math.PI/2,Math.PI*1.5);g.closePath()}
{const _hb=hdBake;hdBake=function(...a){const i=HDBLD.indexOf(SPW_B);if(i>=0)HDBLD.splice(i,1);let c;try{c=_hb.apply(this,a)}finally{if(!HDBLD.includes(SPW_B))HDBLD.push(SPW_B)}
  try{if(!c._rc){c._rc=1;const g=c.getContext('2d');if(g&&g.fillRect)rcDraw(g)}}catch(e){console.error(e)}return c}}
function rcDraw(g){const {x,y,w,h,cx,cy,Ls,Ro,Ri}=SPW,sd={v:5},r=()=>(sd.v=(sd.v*16807)%2147483647)/2147483647,F=(c,a,b,ww,hh)=>{g.fillStyle=c;g.fillRect(a,b,ww,hh)};
 F('#00000050',x+10,y+12,w,h);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();F('#6b7280',x,y,w,h);
 // the stands, full of people
 const cols=['#ef4444','#f59e0b','#22c55e','#3b82f6','#a855f7','#f8fafc','#111827','#ec4899','#14b8a6','#facc15'];
 for(let i=0;i<5200;i++){const px=x+8+r()*(w-16),py=y+8+r()*(h-16);if(rcD(px,py)<Ro+46)continue;if(py<y+70&&Math.abs(px-cx)<70)continue;F(cols[(r()*cols.length)|0],px,py,4,4)}
 g.strokeStyle='#9ca3af';g.lineWidth=3;for(let k=1;k<6;k++){rcCap(g,Ro+46+k*22);g.stroke()}
 g.strokeStyle='#374151';g.lineWidth=8;g.strokeRect(x+4,y+4,w-8,h-8);
 // the gate on Main Avenue
 F('#4b5563',cx-70,y,140,64);g.fillStyle='#111827';g.fillRect(cx-58,y,116,8);for(let i=0;i<8;i++)F(i%2?'#f8fafc':'#111827',cx-56+i*14,y+10,14,10);
 // runoff, the track, kerbs and the infield
 g.fillStyle='#8b8f96';rcCap(g,Ro+30);g.fill();g.fillStyle='#2f3338';rcCap(g,Ro);g.fill();g.fillStyle='#3a3f45';for(let i=0;i<1600;i++){const a=r()*7,rr=Ri+r()*(Ro-Ri),sx=r()<.5;const p=rcPt(r()*SPW.L,rr-SPW.Rm);F('#363a40',p[0],p[1],3,2)}
 g.fillStyle='#4f9a43';rcCap(g,Ri);g.fill();g.fillStyle='#5ea34f';rcCap(g,Ri-24);g.fill();
 const kerb=(rr)=>{const n=Math.round(SPW.L/18);for(let i=0;i<n;i++){const s=i*SPW.L/n;if(!rcCurve(s))continue;const p=rcPt(s,rr-SPW.Rm),q=rcPt(s+SPW.L/n,rr-SPW.Rm);g.strokeStyle=i%2?'#f8fafc':'#dc2626';g.lineWidth=7;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}};kerb(Ro-4);kerb(Ri+4);
 g.strokeStyle='#e5e7eb';g.lineWidth=4;rcCap(g,Ro);g.stroke();rcCap(g,Ri);g.stroke();
 g.strokeStyle='#f8fafc55';g.lineWidth=2;g.setLineDash&&g.setLineDash([26,26]);rcCap(g,SPW.Rm);g.stroke();g.setLineDash&&g.setLineDash([]);
 // start / finish line and the grid boxes
 for(let i=0;i<10;i++)for(let j=0;j<2;j++)F((i+j)%2?'#f8fafc':'#111827',cx-6+j*6,cy-Ro+i*(Ro-Ri)/10,6,(Ro-Ri)/10);
 for(let k=0;k<6;k++){const p=rcPt(SPW.s0-70-Math.floor(k/2)*80,(k%2?1:-1)*36);g.strokeStyle='#f8fafcaa';g.lineWidth=2;g.strokeRect(p[0]-26,p[1]-16,52,32)}
 g.fillStyle='#ffffff40';g.font='900 64px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('LAKESIDE',cx,cy-36);g.fillText('SPEEDWAY',cx,cy+36);g.restore();
 hdSign(g,cx,y-16,'🏁 Lakeside Speedway',18,'#7f1d1dcc')}
// ---------- the gate: menu of events ----------
{const _he=hdEnter;hdEnter=function(k,note,...a){if(k!='speedway')return _he.call(this,k,note,...a);if(!HD)return;
  if(!rcOn())return hdPanel('speedway','🏁 Lakeside Speedway','<p>Closed. Speedway racing (or Cars and driving) is switched off on the Game features page.</p>');return rcMenu(note)}}
function RCS(){const h=HDS();if(!h.race||typeof h.race!='object')h.race={};RACES.forEach(e=>{if(!h.race[e.k]||typeof h.race[e.k]!='object')h.race[e.k]={w:-1,W:0,best:0,pod:0}});return h.race}
const rcT=v=>v?`${Math.floor(v/60)}:${(v%60).toFixed(2).padStart(5,'0')}`:'–';
function rcMenu(note){const h=HCAR(),K=h.ride&&HD_CAR[h.ride],f=fame(),RS=RCS(),hw=h.wk;
 let body=`<p>Race your own car against five other drivers. Top three win prize money and fame. The first race of each event every week is the one that pays (and costs an entry fee); after that you can race it again just for fun.</p>
 <p class="small dim">W gas · S brake · A D steer · Space handbrake (steer to drift round the corners) · Esc retire. Walls and other cars dent your car.</p>`;
 if(!K)body+='<p class="l">You need a car to race. Miller Motors sells them.</p>';
 else{const g=Math.round(hdGas(h.ride)),cond=typeof hdCond=='function'&&typeof dmgOn=='function'&&dmgOn()?hdCond(h.ride):100;body+=`<p>Your car: <b>${K.n}</b> · top speed ${hdMph(K.top)} mph · gas ${g}%${cond<100?` · condition ${cond}%`:''}.${g<25?' <span class="l">Low on gas!</span>':''}${cond<=30?' <span class="l">It may not finish.</span>':''}</p>`}
 body+='<h3>Events</h3>';
 RACES.forEach((e,i)=>{const s=RS[e.k],paid=s.w!==hw,lock=f<e.fame;
  body+=hdRow(`${e.n} <span class="dim small">· ${e.laps} laps · rivals top out at ${hdMph(e.ai.top)} mph</span>`,`Prizes: 1st ${HM$(e.prize[0])} (+${e.fw} fame), 2nd ${HM$(e.prize[1])}, 3rd ${HM$(e.prize[2])}. Best lap ${rcT(s.best)} · wins ${s.W}.`,paid?`fee ${HM$(e.fee)}`:'just for fun',
   lock?`<span class="dim small">Needs fame ${e.fame}</span>`:!K?'':hdBtn(`rcGo(${i})`,paid?'Race':'Race again',paid?hdCan(e.fee):true),s.w===hw?'own':'')});
 hdPanel('speedway','🏁 Lakeside Speedway',body,note)}
// a computer driver who has drifted into the wall is eased back onto the racing surface
function rcKeep(o){const dd=rcD(o.x,o.y);if(dd<SPW.Ri+20||dd>SPW.Ro-20){const px=clamp(o.x,SPW.cx-SPW.Ls,SPW.cx+SPW.Ls),k=clamp(dd,SPW.Ri+20,SPW.Ro-20)/(dd||1);o.x=px+(o.x-px)*k;o.y=SPW.cy+(o.y-SPW.cy)*k;o.v*=.97}}
// ---------- the race ----------
function rcGo(i){const e=RACES[i],h=HCAR(),K=h.ride&&HD_CAR[h.ride],RS=RCS(),paid=RS[e.k].w!==h.wk;if(!HD||!K||!rcOn()||fame()<e.fame)return rcMenu();
 if(paid){if(!hdCan(e.fee))return rcMenu('Not enough money for the entry fee.');hdPay(`Speedway entry: ${e.n}`,-e.fee);RS[e.k].w=h.wk}
 hdPanClose();if(!HD.car)hdCarPlace(HD_HOMESPOT);const C=HD.car;if(!C)return;
 // the grid: you start 4th, the other five around you
 const spot=k=>{const p=rcPt(SPW.s0-70-Math.floor(k/2)*80,(k%2?1:-1)*36);return p},sp=e.ai,ord=[0,1,2,4,5],drv=SPW_DRV.slice().sort(()=>rnd()-.5);
 const me=spot(3);C.x=me[0];C.y=me[1];C.a=0;C.v=0;C.slip=0;HD.drive=1;HD.me.x=C.x;HD.me.y=C.y;HD.burn=0;
 const ai=ord.map((k,j)=>{const p=spot(k),q=.94+rnd()*.1+(j<2?.03:0);return{n:drv[j][0],c:drv[j][1],st:['sport','super','muscle','hatch','sedan'][j%5],x:p[0],y:p[1],a:0,v:0,lane:(k%2?1:-1)*36,top:sp.top*q,acc:sp.acc*q,grip:sp.grip*(.95+rnd()*.08),prog:rcRel(rcS(p[0],p[1])),lap0:0,best:0,fin:0,ft:0,bump:0}});
 HD.rc={e,paid,ph:'count',t:0,cd:3.6,ai,me:{prog:rcRel(rcS(C.x,C.y)),lap0:0,best:0,fin:0,ft:0},nf:0,out:0};hdKeysTxt();rcHud();hdToast(`${e.n}: ${e.laps} laps. Wait for the green light!`)}
// your car: frozen on the grid until the green light; lap counting
{const _cs=hdCarStep;hdCarStep=function(dt,...a){const R0=HD&&HD.rc,C=HD&&HD.car;if(R0&&C&&R0.ph=='count'){C.v=0;HD.me.x=C.x;HD.me.y=C.y;return}return _cs.call(this,dt,...a)}}
function rcLap(o,x,y,t){const s=rcRel(rcS(x,y));let d=s-(((o.prog%SPW.L)+SPW.L)%SPW.L);if(d>SPW.L/2)d-=SPW.L;if(d<-SPW.L/2)d+=SPW.L;if(Math.abs(d)>300)return;const was=Math.floor(o.prog/SPW.L);o.prog+=d;const now=Math.floor(o.prog/SPW.L);
 if(now>was&&o.prog>0){const lt=t-o.lap0;if(now>=1&&o.lap0>=0&&lt>3&&(!o.best||lt<o.best))o.best=lt;o.lap0=t;o.lapN=now}}
function rcStep(dt){const Q=HD&&HD.rc;if(!Q)return;Q.t+=dt;const C=HD.car;
 if(Q.ph=='count'){Q.cd-=dt;if(Q.cd<=0){Q.ph='go';Q.t=0;Q.me.lap0=0;Q.ai.forEach(o=>o.lap0=0);hdToast('GO!')}rcHud();return}
 if(!C){rcFinish('dnf');return}
 const e=Q.e,goal=e.laps*SPW.L;
 if(Q.ph=='go'||Q.ph=='done'){
  // the other drivers: follow the racing line, slow for the corners, go round slower cars
  Q.ai.forEach(o=>{if(o.bump>0)o.bump-=dt;const s=rcS(o.x,o.y);let lane=o.lane;
   const ahead=Q.ai.concat([{x:C.x,y:C.y,v:Math.abs(C.v),me:1}]).filter(b=>b!==o).find(b=>{const ds=rcRel(rcS(b.x,b.y))-rcRel(s),dd=((ds%SPW.L)+SPW.L)%SPW.L;return dd>10&&dd<120&&Math.hypot(b.x-o.x,b.y-o.y)<130&&(b.v||0)<o.v+20});
   if(ahead){const bl=(rcD(ahead.x,ahead.y)-SPW.Rm);lane=bl>0?-50:50}o.lane+=(lane-o.lane)*Math.min(1,dt*1.5);
   const look=70+o.v*.18,tp=rcPt(s+look,o.lane),want=Math.atan2(tp[1]-o.y,tp[0]-o.x);let da=want-o.a;da=Math.atan2(Math.sin(da),Math.cos(da));o.a+=clamp(da,-3.4*dt,3.4*dt);
   const corner=rcCurve(s+look+60)||rcCurve(s),vc=Math.sqrt(o.grip*(SPW.Rm+o.lane)),tgt=o.fin?Math.min(180,o.top):Math.min(o.top,corner?vc:o.top);
   o.v+=clamp(tgt-o.v,-700*dt,o.acc*dt);o.x+=Math.cos(o.a)*o.v*dt;o.y+=Math.sin(o.a)*o.v*dt;
   rcKeep(o);
   if(!o.fin){rcLap(o,o.x,o.y,Q.t);if(o.prog>=goal){o.fin=++Q.nf;o.ft=Q.t}}});
  // bumping: other cars push you and each other; a hard hit dents your car
  const all=Q.ai.concat([{x:C.x,y:C.y,me:1}]);
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=44||d<=0)continue;const p=(44-d)/2,ux=dx/d,uy=dy/d;
   const mv=(o,s)=>{if(o.me){const nx=C.x+ux*p*s,ny=C.y+uy*p*s;if(!hdSolid(nx,ny,12)){C.x=nx;C.y=ny}}else{o.x+=ux*p*s;o.y+=uy*p*s}};mv(a,-1);mv(b,1);
   const va=a.me?[Math.cos(C.a)*C.v,Math.sin(C.a)*C.v]:[Math.cos(a.a)*a.v,Math.sin(a.a)*a.v],vb=b.me?[Math.cos(C.a)*C.v,Math.sin(C.a)*C.v]:[Math.cos(b.a)*b.v,Math.sin(b.a)*b.v],rel=Math.abs((va[0]-vb[0])*ux+(va[1]-vb[1])*uy);
   [a,b].forEach(o=>{if(o.me){if(rel>230&&!(Q.hitC>0)){Q.hitC=.8;if(typeof hdCrash=='function')hdCrash(C,rel*.9);hdToast('Contact!')}C.v*=.985}else{o.v*=.97;o.bump=.4}})}
  if(Q.hitC>0)Q.hitC-=dt;
  if(!Q.bd&&typeof hdHp=='function'&&typeof dmgOn=='function'&&dmgOn()&&hdHp(C.id)<=HD_STALL){Q.bd=1;hdToast('Your car broke down. Press Esc to retire.')}
  if(!Q.me.fin){rcLap(Q.me,C.x,C.y,Q.t);if(Q.me.prog>=goal){Q.me.fin=++Q.nf;Q.me.ft=Q.t;Q.ph='done';Q.endT=2.2;hdToast(Q.me.fin==1?'🏆 You win!':`You finish ${['','1st','2nd','3rd','4th','5th','6th'][Q.me.fin]}.`)}}
  if(Q.ph=='done'&&(Q.endT-=dt)<=0)return rcFinish();
  if(Q.ph=='go'&&Q.nf>=5&&!Q.me.fin){Q.late=(Q.late||0)+dt;if(Q.late>25)return rcFinish('slow')}}
 rcHud()}
function rcPos(){const Q=HD.rc,all=Q.ai.map(o=>({o,p:o.fin?1e9-o.fin:o.prog})).concat([{o:Q.me,p:Q.me.fin?1e9-Q.me.fin:Q.me.prog}]);all.sort((a,b)=>b.p-a.p);return all.findIndex(x=>x.o===Q.me)+1}
function rcHud(){const Q=HD&&HD.rc;let el=$('rchud');if(!Q){if(el)el.remove();return}if(!el){el=document.createElement('div');el.id='rchud';el.style.cssText='position:absolute;left:50%;top:64px;transform:translateX(-50%);background:#0b1626e8;border:1px solid #ffffff30;border-radius:10px;padding:8px 18px;font:700 15px "Trebuchet MS",sans-serif;color:#fff;text-align:center;pointer-events:none;min-width:260px';($('hood')||document.body).appendChild(el)}
 const e=Q.e,lap=Math.min(e.laps,Math.max(1,Math.floor(Q.me.prog/SPW.L)+1)),pos=Q.me.fin||rcPos();let s;
 if(Q.ph=='count'){const n=Math.ceil(Q.cd-.6),lights=[3,2,1].map(k=>`<i style="display:inline-block;width:22px;height:22px;border-radius:50%;margin:0 4px;background:${n<k&&n>0||n<=0?'#ef4444':'#374151'}"></i>`).join('');
  s=`<div style="font-size:13px;opacity:.8">${esc(e.n)}</div><div style="margin:6px 0">${n>0?lights:'<b style="font-size:32px;color:#4ade80">GO!</b>'}</div>`}
 else s=`<div style="font-size:13px;opacity:.8">${esc(e.n)}</div><div style="font-size:24px">P${pos} <span style="opacity:.6">/ 6</span> · Lap ${lap} of ${e.laps}</div><div style="font-size:13px;opacity:.85">Time ${rcT(Q.me.fin?Q.me.ft:Q.t)} · best lap ${rcT(Q.me.best)}</div>`;
 if(el.innerHTML!==s)el.innerHTML=s}
function rcFinish(why){const Q=HD&&HD.rc;if(!Q)return;HD.rc=null;rcHud();const e=Q.e,RS=RCS(),s=RS[e.k],C=HD.car,pos=Q.me.fin||0;
 if(Q.me.best&&(!s.best||Q.me.best<s.best))s.best=Math.round(Q.me.best*100)/100;
 let msg='';if(pos&&pos<=3&&Q.paid){const v=e.prize[pos-1];hdPay(`Speedway: ${e.n}, ${['','1st','2nd','3rd'][pos]}`,v);msg=`You won ${HM$(v)}`;if(pos==1){s.W++;fameAdd(e.fw);msg+=` and +${e.fw} fame`;if(e.k=='gp')addNews(`${(meRow()||{n:'A player'}).n} wins the Night Grand Prix at the Lakeside Speedway.`)}msg+='.';s.pod++}
 else if(pos&&pos<=3){msg='Nice driving. (This one was just for fun; the paid race comes back next week.)';if(pos==1)s.W++}
 else if(pos)msg='No prize this time.';
 // back outside the gate
 if(C){C.x=SPW.cx+80;C.y=SPW.y-38;C.a=0;C.v=0;C.slip=0;if(HD.drive){HD.me.x=C.x;HD.me.y=C.y}hdCarSave()}else{HD.me.x=SPW.cx;HD.me.y=SPW.y-40}
 save();hdKeysTxt();
 const order=Q.ai.map(o=>({n:o.n,c:o.c,f:o.fin,t:o.ft,p:o.prog})).concat([{n:'You',c:'#ffd84d',f:Q.me.fin,t:Q.me.ft,p:Q.me.prog,me:1}]).sort((a,b)=>(b.f?1e9-b.f:b.p)-(a.f?1e9-a.f:a.p));
 const tbl=`<table><tr><th>Pos</th><th>Driver</th><th class="num">Time</th></tr>${order.map((o,i)=>`<tr${o.me?' class="good"':''}><td>${i+1}</td><td><i class="hdsw" style="background:${o.c}"></i>${esc(o.n)}</td><td class="num">${o.f?rcT(o.t):o.me&&why?'retired':'still racing'}</td></tr>`).join('')}</table>`;
 hdPanel('speedway',`🏁 ${why=='quit'?'You retired':pos==1?'You won!':pos?`You finished ${['','1st','2nd','3rd','4th','5th','6th'][pos]}`:'Race over'}`,`${msg?`<p>${msg}</p>`:''}${why=='dnf'?'<p class="l">Your car didn\'t make it to the finish.</p>':why=='slow'?'<p class="dim">Everyone else finished a long time ago.</p>':''}<p class="small">Your best lap: ${rcT(Q.me.best)} · record ${rcT(s.best)}</p>${tbl}<div class="btns">${hdBtn('rcMenu()','Back to the events')}${hdBtn('hdPanClose()','Leave')}</div>`)}
// ---------- hooks: the step, walls, drawing, keys, the map ----------
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(HD&&HD.rc)rcStep(dt)}catch(e){console.error(e)}return r}}
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(HD&&HD.rc&&x>SPW.x&&x<SPW.x+SPW.w&&y>SPW.y&&y<SPW.y+SPW.h){const d=rcD(x,y);return d<SPW.Ri+rad||d>SPW.Ro-rad}return _so.call(this,x,y,rad,...a)}}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{const Q=HD&&HD.rc;if(!Q)return;Q.ai.forEach(o=>all.push([o.y,()=>{g.save();g.translate(o.x,o.y);g.scale(.62,.62);hdCarTop(g,0,0,o.a,o.c,o.st);g.fillStyle='#fff';g.font='bold 15px sans-serif';g.textAlign='center';g.textBaseline='middle';g.restore()}]));
  all.push([1e9-2,()=>Q.ai.forEach(o=>{g.font='bold 11px "Trebuchet MS",sans-serif';g.textAlign='center';g.fillStyle='#000a';g.fillText(o.n.split(' ')[0],o.x+1,o.y-25);g.fillStyle='#fff';g.fillText(o.n.split(' ')[0],o.x,o.y-26)})])}catch(e){console.error(e)}}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{if(HD&&!HD.rc&&HD.drive&&HD.car&&!HD.pan&&rcOn()){const d=hdDoor(SPW_B);if(Math.hypot(HD.car.x-d[0],HD.car.y-d[1])<120)hdBubble(g,HD.car.x,HD.car.y-34,'E  Lakeside Speedway',1)}}catch(e){}return r}}
{const _ck=hdCarKey;hdCarKey=function(k,...a){try{if(HD&&HD.rc)return k.startsWith('arrow');if(HD&&HD.drive&&HD.car&&(k=='e'||k=='enter')&&rcOn()){const d=hdDoor(SPW_B);if(Math.hypot(HD.car.x-d[0],HD.car.y-d[1])<120){HD.car.v=0;rcMenu();return true}}}catch(e){console.error(e)}return _ck.call(this,k,...a)}}
if(typeof hdKeyHook=='function'){const _kh=hdKeyHook;hdKeyHook=function(k,e,...a){if(HD&&HD.rc&&k=='escape'){if(!e.repeat&&confirm('Retire from the race? No prize.'))rcFinish('quit');return true}return _kh.call(this,k,e,...a)}}
{const _hc=hoodClose;hoodClose=function(...a){try{if(HD&&HD.rc){HD.rc=null;rcHud()}}catch(e){}return _hc.apply(this,a)}}
if(typeof hdHide=='function'){const _hh=hdHide;hdHide=function(...a){try{if(HD&&HD.rc){HD.rc=null;rcHud()}}catch(e){}return _hh.apply(this,a)}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(HD&&HD.rc)HD.rc.ai.forEach(o=>dot(o.x,o.y,o.c,2))});
