'use strict';
// Away games: going to the other team's city and back (Neighborhood). cityplan.js laid out one city when the page loaded.
// Open the Neighborhood when your next game is somewhere else and this file takes you there:
//  - football saves, shows the flight and loads the page again, so the new city is laid out from scratch, and the
//    Neighborhood opens by itself. If the save didn't work you stay where you are (nothing gets lost).
//  - Hardwood Lab and Pitch Lab open the town in its own page each time (townlink.js puts the city in its address), so
//    here it's only the flight on the screen.
// On the road you stay at the team hotel: your room has your wardrobe and game-day gear, the valet has your car and can get
// it fixed, there's a shuttle to the stadium and a helicopter on the roof. Where you, your car and your boat are is
// remembered for home while you're gone. There's a gate at the stadium, too: play your next game from there.
// Uses CT (cityplan.js, cityfill.js). Wraps hoodUI, hdPanel, hdStep and careerHub. Load it after heli.js.
const ctTown=typeof TOWN!='undefined',ctCap=s=>s?s[0].toUpperCase()+s.slice(1):'';
const ctNick=t=>{const C=ctCity(t),s=String(t||'');let n=s;C.m&&C.m.forEach(m=>{m=m.trim();if(s.toLowerCase().startsWith(m.toLowerCase()+' '))n=s.slice(m.length+1)});return n||s};
// "the Dolphins", but a soccer club by its whole name
const ctThe=t=>ctTown&&TOWN.sport=='soccer'?String(t||''):'the '+ctNick(t);
const ctSee=P=>(P.lm||[]).map(k=>CT_LM[k]||CT_LM[k.replace(/x$/,'')]).filter(Boolean).slice(0,3);
// ---------- the flight ----------
{const s=document.createElement('style');s.textContent=`#cttrip{position:fixed;inset:0;z-index:2147483100;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#fff;font-family:inherit;text-align:center;cursor:pointer;background:linear-gradient(#0f2a4d,#3f7fb8 52%,#f3b27a 88%,#f8d6a8);transition:opacity .55s}#cttrip.off{opacity:0;pointer-events:none}
#cttrip .ctb{position:relative;padding:22px;max-width:min(680px,92vw);text-shadow:0 2px 14px #0b1e3a99}#cttrip h1{margin:4px 0 6px;font-size:clamp(34px,7vw,72px);line-height:1;color:#fff}#cttrip p{margin:6px 0;font-size:17px;color:#fff}#cttrip .ctk{font-weight:700;letter-spacing:.02em;font-size:16px}#cttrip .cts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:14px}#cttrip .cts span{background:#0b1e3a88;border-radius:99px;padding:6px 13px;font-size:15px;text-shadow:none}
#cttrip .ctp{position:relative;height:56px;margin:0 auto 10px;width:min(460px,80vw)}#cttrip .ctp:before{content:'';position:absolute;left:0;right:0;top:34px;border-top:3px dashed #ffffff88}#cttrip .ctp i{position:absolute;top:8px;left:0;font-size:38px;font-style:normal;line-height:52px;animation:ctfly 3.2s cubic-bezier(.3,.1,.4,1) both}
#cttrip .cl{position:absolute;width:260px;height:64px;border-radius:99px;background:#ffffff2e;filter:blur(7px);animation:ctcl 9s linear infinite}@keyframes ctfly{from{left:-4%}to{left:92%}}@keyframes ctcl{from{transform:translateX(105vw)}to{transform:translateX(-300px)}}@media (prefers-reduced-motion:reduce){#cttrip .cl,#cttrip .ctp i{animation:none}#cttrip .ctp i{left:45%}}`;document.head.appendChild(s)}
function ctFlight(w,from){let e=$('cttrip');if(e)e.remove();const P=ctCity(w.team),own=w.own||w.team,c=(CT_CL[P.cl]||CT_CL.green).tmp,see=ctSee(P),fly=w.away||from;e=document.createElement('div');e.id='cttrip';e.t0=Date.now();
 e.innerHTML=`${[12,30,61,78].map((y,i)=>`<div class="cl" style="top:${y}%;animation-delay:${-i*2.6}s;animation-duration:${8+i*2}s"></div>`).join('')}<div class="ctb">${fly?`<div class="ctp"><i>✈️</i></div>`:''}<div class="ctk">${w.away?`Away game at ${esc(ctThe(w.team))}`:from?'Heading home':'Welcome home'}</div><h1>${esc(P.n)}</h1><p>${esc(P.hello||'')}</p><div class="cts">${c?`<span>🌡️ ${c}°F</span>`:''}${see.map(m=>`<span>${m[1]} ${esc(m[0])}</span>`).join('')}${w.away?'<span>🏨 Team Hotel</span>':'<span>🏠 Your place</span>'}</div></div>`;
 e.addEventListener('click',()=>ctLand(0));document.body.appendChild(e);return e}
function ctLand(ms){const e=$('cttrip');if(!e||e.gone)return;if(ms)return setTimeout(()=>ctLand(0),ms);e.gone=1;e.classList.add('off');setTimeout(()=>e.remove(),700);for(const k in HDK)HDK[k]=0}
// ---------- football: save, load the page again in the other city ----------
function ctGo(){if(ctTown)return false;let w=null;try{w=feat('cityMaps')?ctWant():null}catch(e){}const k=ctKey(w);if(k==(CT.on?CT.key:''))return false;let f=null;try{f=JSON.parse(sessionStorage.getItem('gl_trip')||'null')}catch(e){}
 if(f&&f.done==k&&Date.now()-f.t<6e4)return false;       // just tried that: this city can't be made, so stay
 save();if(/Saving failed/.test(saveWarn)){setTimeout(()=>{if(HD)hdToast('Can\'t travel: your game isn\'t saving. Free up some space in Settings.')},900);return false}
 try{sessionStorage.setItem('gl_trip',JSON.stringify({k,t:Date.now(),from:CT.on&&CT.want?CT.want.team:'',was:CT.on?CT.away:0}));if(typeof UNDO!='undefined'&&UNDO)try{sessionStorage.setItem('gl_undo',UNDO)}catch(e){}}catch(e){return false}
 if(w)ctFlight(w,CT.on&&CT.want&&ctCity(CT.want.team).n!=ctCity(w.team).n);setTimeout(()=>location.reload(),w?450:0);return true}
// back after loading: the same screen again until the city is up
{let f=null;if(!ctTown)try{f=JSON.parse(sessionStorage.getItem('gl_trip')||'null')}catch(e){}
 if(f&&f.k!=null&&!f.done&&Date.now()-f.t<6e4){try{sessionStorage.setItem('gl_trip',JSON.stringify({done:f.k,t:Date.now()}));const u=sessionStorage.getItem('gl_undo');if(u){sessionStorage.removeItem('gl_undo');UNDO=u}}catch(e){}
  if(CT.on&&CT.want)ctFlight(CT.want,f.from&&ctCity(f.from).n!=ctCity(CT.want.team).n);addEventListener('load',()=>setTimeout(()=>{try{if(CAR()&&R.me&&!(G&&G.live))hoodUI()}catch(e){console.error(e)}ctLand(1900)},30))}}
// ---------- where everything is, for each city ----------
const ctHotel=()=>CT.on&&CT.HT?[CT.HT.x,CT.HT.y]:null;
if(GC_AW&&CT.HT){const c=CT.HT.car;Object.assign(HD_HOMESPOT,{x:c[0],y:c[1],a:0});Object.assign(HD_BAY,{x:c[0]-52,y:c[1]-34,w:104,h:68});
 // the tow truck comes from the edge of town
 if(typeof TW!='undefined'){const X=(CT.XX||[]).map(q=>[q.x,q.y,Math.abs(Math.hypot(q.x-c[0],q.y-c[1])-2600)]).sort((a,b)=>a[2]-b[2])[0];if(X){TW.yard=[X[0]+14,X[1]+60];TW.drop=[X[0]+14,X[1]+90]}}}
function ctSpots(){const h=HDS(),k=CT.on?CT.key:'',w=CT.on&&CT.want,hk=w?ctCity(w.own||w.team).n:k,S=h.cst=h.cst&&typeof h.cst=='object'?h.cst:{},B0=h.bt&&typeof h.bt=='object'?h.bt:null;if(h.ctk===k)return 0;
 const was=h.ctk==null?(GC_AW?hk:k):h.ctk,old=h.ctk==null;let me=h.pos,car=h.car,bt=B0&&B0.pos;
 // a save from before there were cities: only what's in Old Town is still where it was
 if(old&&CT.on){const o=p=>p&&!gcNew(p[0],p[1]);if(!o(me))me=null;if(!car||!o([car.x,car.y]))car=null;bt=null}
 if(!/\*$/.test(was))S[was]={me:me||null,car:car||null,bt:bt||null};
 const n=S[k]||{};delete S[k];Object.keys(S).forEach(q=>{if(q!=hk&&q!='')delete S[q]});h.ctk=k;h.pos=n.me||null;h.car=n.car||null;if(B0){if(n.bt)B0.pos=n.bt;else delete B0.pos}
 if(GC_AW){const t=ctHotel();if(t)h.pos=[Math.round(t[0]),Math.round(t[1])];if(CT.HT)h.car={x:HD_HOMESPOT.x,y:HD_HOMESPOT.y,a:0}}return old&&!GC_AW?0:1}
{const _hu=hoodUI;hoodUI=function(...a){if(!CAR()||!R.me||(G&&G.live)||!feat('hood'))return _hu.apply(this,a);let n=0;try{if(ctGo())return;n=ctSpots()}catch(e){console.error(e)}
  const r=_hu.apply(this,a);try{if(HD&&CT.on){if(n&&ctTown){const w=CT.want;ctFlight(w,1);ctLand(2300)}if(n||GC_AW){const w=CT.want;hdToast(GC_AW?`Welcome to ${CT.n}! You play ${ctThe(w.team)} here next. ${HD.car?'The hotel has your room, and your car is out front.':'The hotel has your room.'}`:`Home sweet ${CT.n}. Your place is in Old Town.`);HD.msgT=6}}}catch(e){console.error(e)}return r}}
// on the road there's nothing past the top edge of the map
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{if(GC_AW&&HD&&HD.on&&!HD.in&&!HD.rc&&!HD.fly&&!HD.chute&&HD.me.y<GC_Y0-20){const t=ctHotel();if(t){if(HD.drive&&HD.car){HD.car.x=HD_HOMESPOT.x;HD.car.y=HD_HOMESPOT.y;HD.car.v=0;HD.drive=0;hdKeysTxt()}HD.boat=null;gcGo(t[0],t[1])}}}catch(e){console.error(e)}return r}}
// ---------- the team hotel ----------
GC_ACT.hotel=(d,note)=>hdHome(note);
const ctRoof=()=>typeof heOn=='function'&&heOn()&&CT.HT?hePads().find(p=>p.h&&Math.hypot(p.x-CT.HT.rx,p.y-CT.HT.ry)<8):null;
{const _hp=hdPanel;hdPanel=function(k,t,body,note,...a){if(k=='home'&&GC_AW){const w=CT.want||{},C=HD&&HD.car,hp=C&&typeof hdHp=='function'&&typeof dmgOn=='function'&&dmgOn()?hdHp(C.id):null,cost=hp!=null&&hp<100?hdRepairCost(C.id):0;
   t='🏨 Your room · Team Hotel';body=`<p>You're in <b>${esc(CT.n)}</b>. Next up: <b>${esc(ctThe(w.team))}</b>, at their place.</p>`+(C?hdRow('🚗 Valet',`Your ${esc(HD_CAR[C.id].n.toLowerCase())}, brought to the front door.`,'Free',hdBtn('ctValet(0)','Bring it here')):'')+(cost>0?hdRow('🔧 Fix the car','The valet knows a guy.',HM$(cost),hdBtn('ctValet(1)','Fix it',hdCan(cost))):'')
    +(GC_DOME?hdRow('🚌 Team bus','A ride to the stadium.','Free',hdBtn('ctBus()','Get on')):'')+(ctRoof()?hdRow('🚁 Roof helipad','Rent a helicopter, or take the skyline tour.','',hdBtn('ctUp()','Take the elevator')):'')+body.replace('Miller Motors is across the street','Miller Motors is back home')}
  return _hp.call(this,k,t,body,note,...a)}}
function ctValet(fix){const C=HD&&HD.car;if(!C)return;if(fix){const c=hdRepairCost(C.id);if(!hdCan(c))return hdHome('Not enough money yet.');hdPay(`Repair: ${HD_CAR[C.id].n}`,-c);hdSetHp(C.id,HD_HPMAX)}C.x=HD_HOMESPOT.x;C.y=HD_HOMESPOT.y;C.a=0;C.v=0;hdCarSave();save();hdHome(fix?'Good as new, and parked out front.':'Your car is out front.')}
function ctBus(){hdPanClose();const g=ctGate();if(g){gcGo(g.x+g.w/2,g.y+g.h+30);hdToast('🚌 The stadium. This is where you play next.')}}
function ctUp(){const p=ctRoof();if(p)GC_ACT.pad({pad:p})}
// ---------- the players' gate at the stadium ----------
let CT_GATE=null;const ctGate=()=>CT_GATE;
{const D=GC_DOME;if(D&&typeof GC_DOORS!='undefined'){const ok=(x,y)=>!gcSolid(x,y,14)&&!gcWater(x,y)&&!hdOnRoad(x,y)&&!GC_DOORS.some(d=>Math.hypot(d.x+d.w/2-x,d.y+d.h-y)<74)&&!(GC_MET||[]).some(m=>Math.hypot(m[1]-x,m[2]-y)<90);
  out:for(let r=8;r<200;r+=8)for(const o of[-70,70,-130,130,-190,190,0]){const u=o/(D.rx+r);if(Math.abs(u)>=1)continue;const x=D.x+o,y=D.y+Math.sqrt(1-u*u)*(D.ry+r);if(ok(x,y)&&ok(x-16,y+4)&&ok(x+16,y+4)){CT_GATE={k:'gc_gate',n:"Players' Gate",ic:'🏟️',x:x-24,y:y-40,w:48,h:26,act:'gate'};GC_DOORS.push(CT_GATE);break out}}}}
// (a sign over the gate, in 3D and on the flat map)
if(typeof h3Ents=='function'&&CT_GATE){const D=GC_DOME,X=CT_GATE.x+24,Y=CT_GATE.y+30,A=Math.atan2(X-D.x,Y-D.y),mk=()=>h3Mdl('ctgate',()=>{const b=new H3B(400);b.c('#3b4654',{g:120,l:H3L.metal,ts:30});[-1,1].forEach(s=>b.cb(s*34,0,0,5,52,5));b.cb(0,49,0,73,4,5);b.c('#dc2626').box(-24,0,-3,24,.8,26,'b');h3Board(b,"PLAYERS' GATE",'#111827',0,41,3,12,66,{two:1,ed:'#facc15',e:140});return b.done()});
 const _e=h3Ents;h3Ents=function(dt,...a){const out=_e.call(this,dt,...a);try{if(HD&&!HD.rc&&!HD.in&&Math.abs(X-H3.eye[0])<1900&&Math.abs(Y-H3.eye[2])<1900)out.push({m:mk(),M:h3Ry(A,X,0,Y-14),x:X,z:Y,y0:0,r:50,top:56})}catch(e){console.error(e)}return out}}
if(CT_GATE){const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const r=_cd.call(this,g,all,...a);if(HD&&!HD.rc&&!g._h3)all.push([CT_GATE.y+20,()=>{g.fillStyle='#dc2626';g.fillRect(CT_GATE.x,CT_GATE.y+16,48,26);hdSign(g,CT_GATE.x+24,CT_GATE.y+6,"🏟️ Players' Gate",13)}]);return r}}
GC_ACT.gate=function(d,note){const c=ctTown?ctTownNext():ctNext(),b=c.no?`<p>${c.no}</p>`:`<p>${esc(c.t)}</p><p class="small dim">Your game-day gear and your meal count, like always.</p><div class="btns">${hdBtn('ctPlay()','Play the game now')}</div>`;hdPanel('gate',`🏟️ Players' Gate`,b,note)};
function ctNext(){const p=meRow(),o=R.stage?-1:nextOpp();if(R.stage)return{no:'It\'s the offseason. The grass is resting.'};if(o==null||o<0)return{no:'No game this week. Enjoy the bye.'};if(p&&p.inj)return{no:`You're hurt (${p.inj} more ${p.inj==1?'week':'weeks'}). The trainer won't let you through.`};const w=ctWant()||{},n=R.lg.t[o].n;return{t:`Next: ${w.away?'at':'against'} the ${n}.`}}
function ctTownNext(){const s=TOWN.st||{};return s.next?{t:s.next}:{no:s.nonext||'No game right now.'}}
function ctPlay(){if(ctTown){if(!HD)return;const h=HDS();try{hdCarSave()}catch(e){}h.pos=[Math.round(HD.me.x),Math.round(HD.me.y)];return townSend('close',{to:'play'})}hoodClose();startGame()}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(!HD||HD.rc)return;if(GC_AW&&CT.HT)dot(CT.HT.x,CT.HT.y,'#facc15',5)});
// ---------- the career page says where you're going ----------
if(!ctTown){const _ch=careerHub;careerHub=function(...a){const r=_ch.apply(this,a);try{if(!CAR()||!R.me||(G&&G.live)||R.stage||nextOpp()<0)return r;const d=$('modal').querySelector('.dash'),w=ctWant();if(!d||!w)return r;
  const v=d.querySelector('.vs .dim');if(v&&w.away&&v.textContent=='vs')v.textContent='at';if(!feat('hood')||!feat('cityMaps'))return r;const c=[...d.children].find(c=>(c.querySelector('h4')||{}).textContent=='Neighborhood'),p=c&&c.querySelector('p'),b=c&&[...c.querySelectorAll('button')].find(b=>/hoodUI/.test(b.getAttribute('onclick')||'')),P=ctCity(w.team);
  if(p&&b){if(w.away){p.innerHTML=`Your next game is away, so you're in <b>${esc(P.n)}</b> until it's over: the team hotel, their streets, ${ctSee(P).slice(0,2).map(m=>`${m[1]} ${esc(m[0])}`).join(' and ')||'their stadium'}.`;b.textContent=`Go to ${P.n}`}else p.innerHTML=`You're home in <b>${esc(P.n)}</b>: shops, food, the gym, your place and the whole city.`}}catch(e){console.error(e)}return r}}
