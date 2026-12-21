'use strict';
// Police (Neighborhood). A few patrol cars drive around in the traffic (blue dots on the minimap). The speed limit is 55
// in town and 65 on the highways (it shows next to your speed). Go more than 10 mph over where a patrol car can see you,
// or have a hard crash in front of one, and it turns on its lights and comes after you:
//  - stop the car and it pulls in behind you, an officer walks up and writes you a ticket: the faster you went, the
//    bigger the fine (never more than you have in your wallet)
//  - keep driving and the fine doubles. If it stays on your bumper for a while it boxes you in; get far enough away and
//    you lose it. Leaving the map, starting a race or blowing up the car mid-chase doesn't help: the ticket gets mailed
// Speedway races don't count. The patrol cars are part of the traffic, so they need the Neighborhood traffic switch.
// spdLimit() and spdOver() are the speeding rules; speedfame.js uses them too.
// Wraps tfInit, tfStep, hdStep, hdCarStep, hdCrash, hdCarDraw, hdHudX, hoodClose and hdHide. Load it after brains.js.
{const add=[['Career','police','Neighborhood police','Patrol cars pull you over for speeding (or a hard crash in front of them) and fine you. Stop when you see the lights: running doubles the fine. Needs Neighborhood traffic.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const SPD={town:55,hwy:65,slack:10};                 // speed limits, and how far over you can go before anyone cares (mph)
const PLC={cars:4,see:460,notice:.6,                 // patrol cars, how far they see, seconds of speeding before they react
 top:660,topHwy:950,acc:700,gap:80,                  // their top speeds, acceleration, how far behind you they stop
 grace:7,tail:10,far:1000,lose:4,give:70,            // seconds to stop before it counts as running; seconds on your bumper before they box you in; losing them
 base:.003,per:.0002,crash:.008,cool:12};            // fines ($M): speeding = base + per mph over; a crash; then a break before the next one
const plOn=()=>feat('police')&&feat('cars')&&tfOn();
// ---------- the speeding rules ----------
function spdLimit(){const C=HD&&HD.car;return C&&typeof hwOn=='function'&&hwOn(C.x,C.y)?SPD.hwy:SPD.town}
// how many mph over the limit you are driving (0 when you're not, or in a race)
function spdOver(){const C=HD&&HD.car;return C&&HD.drive&&!HD.rc?Math.max(0,hdMph(Math.abs(C.v||0))-spdLimit()):0}
{const _hx=hdHudX;hdHudX=function(...a){let s=_hx.apply(this,a);try{if(s&&HD&&HD.drive&&HD.car&&!HD.rc&&(plOn()||feat('speedfame'))){const o=spdOver();s=s.replace(/(\d+ mph)/,`<b style="color:${o>SPD.slack?'#ff8f7a':o?'#fbbf24':'inherit'}">$1</b> (limit ${spdLimit()})`)}}catch(e){}return s}}
// ---------- patrol cars drive in the traffic ----------
function plMark(t){t.cop=1;t.c='#111827';if(t.kind!='car'){t.kind='car';t.len=64;t.wid=16;t.top=290}}
{const _ti=tfInit;tfInit=function(...a){const r=_ti.apply(this,a);try{if(HD&&HD.tf&&plOn()){const L=HD.tf,hw=L.filter(t=>t.L.hw),lp=L.filter(t=>t.L.loop),th=L.filter(t=>!t.L.hw&&!t.L.loop),pick=[lp[0],hw[hw.length-1],th[1],lp[2]].filter(Boolean);
   pick.concat(L).filter((t,i,q)=>q.indexOf(t)==i).slice(0,PLC.cars).forEach(plMark)}}catch(e){console.error(e)}return r}}
{const _ts=tfStep;tfStep=function(dt,...a){const r=_ts.call(this,dt,...a);try{if(HD&&HD.tf)HD.tf.forEach(t=>{if(t.cop&&!t.gone&&(t.kind!='car'||t.c!='#111827'))plMark(t)})}catch(e){}return r}}
// nothing but cars between two points?
function plClear(a,b){const tf=HD.tf;HD.tf=null;try{const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/14));for(let i=1;i<n;i++)if(hdSolid(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,3))return false;return true}finally{HD.tf=tf}}
function plSees(C){let best=null,bd=PLC.see;(HD.tf||[]).forEach(t=>{if(!t.cop||t.gone)return;const d=Math.hypot(t.x-C.x,t.y-C.y);if(d<bd&&plClear(t,C)){bd=d;best=t}});return best}
// ---------- the chase ----------
function plStart(t,why){const C=HD.car;if(!C||HD.cop||HD.plCool>0)return;HD.cop={t,x:t.x,y:t.y,a:t.a,v:t.v,ph:'chase',tm:0,run:0,tail:0,away:0,why,over:why=='speeding'?spdOver():0,mph:hdMph(Math.abs(C.v)),lim:spdLimit(),q:[[C.x,C.y]],los:0};
 t.gone=1e9;t.x=t.y=-999;HD.plT=0;hdToast(`🚨 Police! Stop the car. ${why=='speeding'?`You were doing ${HD.cop.mph} in a ${HD.cop.lim}.`:'They saw that crash.'}`)}
function plFree(K){if(K.t)K.t.gone=2+rnd()*3;if(HD.cop===K)HD.cop=null;HD.plCool=PLC.cool}
function plFine(K){return Math.round((K.why=='speeding'?PLC.base+PLC.per*K.over:PLC.crash)*(K.ran?2:1)*1000)/1000}
// takes the fine from your wallet and returns what you paid
function plCharge(K){const f=plFine(K),pay=Math.min(f,Math.max(0,Math.round((R.money||0)*1000)/1000)),h=HDS();h.tix=(h.tix||0)+1;if(pay>0)hdPay(`Police ticket: ${K.why}${K.ran?', running from the police':''}`,-pay);return pay}
// you got out of the traffic stop some other way (left, blew up, went racing): the ticket comes by mail
function plMail(){const K=HD&&HD.cop;if(!K)return;const pay=plCharge(K);plFree(K);save();hdToast(pay>0?`The police mailed you the ticket: ${HM$(pay)}.`:'The police mailed you a warning.')}
function plTicket(K){const pay=plCharge(K),h=HDS();plFree(K);HD.plP={x:K.x,y:K.y,a:K.a,w:16};(HD.tfX=HD.tfX||[]).push(HD.plP);save();
 const row=(a,b)=>`<p>${a}: <b>${b}</b></p>`;
 hdPanel('police','🚓 Pulled over',row('Reason',K.why=='speeding'?`speeding, ${K.mph} mph in a ${K.lim} zone`:'reckless driving')+(K.ran?'<p class="l">You didn\'t stop for the lights, so the fine is doubled.</p>':'')
  +row('Fine',pay>0?HM$(pay):'none, just a warning (you\'re broke)')+`<p class="small dim">Tickets so far: ${h.tix}. The speed limit is ${SPD.town} in town and ${SPD.hwy} on the highways; patrol cars are the blue dots on the map.</p><div class="btns">${hdBtn('hdPanClose()','Drive on')}</div>`)}
function plChase(K,dt){const C=HD.car,sp=HD.drive?Math.abs(C.v):0,d=Math.hypot(C.x-K.x,C.y-K.y),last=K.q[K.q.length-1];K.tm+=dt;
 if(K.why=='speeding'){const o=spdOver();if(o>K.over){K.over=o;K.mph=hdMph(Math.abs(C.v));K.lim=spdLimit()}}
 // follow the road you took; cut straight over when it's close and the way is clear
 if(!last||Math.hypot(C.x-last[0],C.y-last[1])>28)K.q.push([C.x,C.y]);
 if((K.los-=dt)<=0){K.los=.2;if(d<220&&plClear(K,C))K.q=[[C.x,C.y]]}
 while(K.q.length>1&&Math.hypot(K.q[0][0]-K.x,K.q[0][1]-K.y)<26)K.q.shift();
 const top=typeof hwOn=='function'&&hwOn(K.x,K.y)?PLC.topHwy:PLC.top,want=d<PLC.gap+90?Math.min(top,sp+(d-PLC.gap)*2.5):Math.min(top,Math.max(sp+160,280));
 K.v=Math.max(0,K.v+clamp(want-K.v,-1500*dt,PLC.acc*dt));const g=K.q[0];
 if(g&&d>PLC.gap-10){const dx=g[0]-K.x,dy=g[1]-K.y,m=Math.hypot(dx,dy)||1,s=Math.min(K.v*dt,m);K.x+=dx/m*s;K.y+=dy/m*s;const da=Math.atan2(dy,dx)-K.a;if(m>6)K.a+=Math.atan2(Math.sin(da),Math.cos(da))*Math.min(1,dt*9)}
 // the other cars pull over to let it through
 HD.tf.forEach(t=>{if(!t.gone&&Math.hypot(t.x-K.x,t.y-K.y)<170){t.ltT=22;t.lt0=1}});
 if(sp>60&&K.tm>PLC.grace&&!K.ran){K.ran=1;if(!K.box)hdToast('🚨 You\'re running from the police! The fine just doubled.')}
 K.tail=d<180&&sp>60?K.tail+dt:Math.max(0,K.tail-dt*.5);K.away=d>PLC.far?K.away+dt:0;
 if(!K.box&&(K.tail>PLC.tail||(K.tm>PLC.give&&d<=350))){K.box=1;hdToast('🚨 They box you in. You\'re not going anywhere.')}
 if(!K.box&&(K.away>PLC.lose||(K.tm>PLC.give&&d>350))){plFree(K);hdToast('You lost the police. No ticket this time.');return}
 if(sp<30&&d<PLC.gap+45&&!HD.burn){K.ph='stop';K.tm=0;K.v=0;K.say='License and registration, please.'}}
function plStep(dt){if(!HD)return;if(HD.plCool>0)HD.plCool-=dt;
 const K=HD.cop,C=HD.car;
 if(K){if(!C||HD.rc||!plOn())return plMail();
  if(K.ph=='chase')plChase(K,dt);else{K.tm+=dt;if(HD.burn){K.ph='chase';K.tm=0}else if(K.tm>3&&!HD.pan)plTicket(K)}}
 else if(C&&HD.drive&&!HD.rc&&!HD.pan&&!(HD.plCool>0)&&plOn()){
  if(spdOver()>SPD.slack){HD.plLk=(HD.plLk||0)-dt;if(HD.plLk<=0){HD.plLk=.15;HD.plC=plSees(C)}if(HD.plC&&!HD.plC.gone){HD.plT=(HD.plT||0)+dt;if(HD.plT>PLC.notice)plStart(HD.plC,'speeding')}}else{HD.plT=0;HD.plC=null;HD.plLk=0}}
 // the patrol car from the last stop waits at the curb until you're gone
 const p=HD.plP;if(p&&Math.hypot(HD.me.x-p.x,HD.me.y-p.y)>900){HD.plP=null;HD.tfX=(HD.tfX||[]).filter(o=>o!==p)}}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{plStep(dt)}catch(e){console.error(e)}return r}}
// pulled over: the car stays put. Boxed in: it brakes whatever you press
{const _cs=hdCarStep;hdCarStep=function(dt,...a){const K=HD&&HD.cop,C=HD&&HD.car;if(!K||!C||HD.burn||HD.rc)return _cs.call(this,dt,...a);
  if(K.ph=='stop'){C.v=0;C.slip=0;HD.me.x=C.x;HD.me.y=C.y;HD.me.a=C.a;return}
  if(!K.box)return _cs.call(this,dt,...a);
  const sv={};['w','a','s','d',' '].forEach(k=>{sv[k]=HDK[k];HDK[k]=0});HDK[' ']=1;try{return _cs.call(this,dt,...a)}finally{for(const k in sv)HDK[k]=sv[k]}}}
if(typeof hdCrash=='function'){const _cr=hdCrash;hdCrash=function(C,imp,...a){const r=_cr.call(this,C,imp,...a);try{if(HD&&imp>300&&HD.drive&&!HD.rc&&!HD.cop&&!(HD.plCool>0)&&!HD.burn&&plOn()){const t=plSees(C);if(t)plStart(t,'reckless driving')}}catch(e){console.error(e)}return r}}
{const _hc=hoodClose;hoodClose=function(...a){try{plMail()}catch(e){console.error(e)}return _hc.apply(this,a)}}
if(typeof hdHide=='function'){const _hh=hdHide;hdHide=function(...a){try{plMail()}catch(e){console.error(e)}return _hh.apply(this,a)}}
// ---------- drawing: black and white cars, flashing lights, the officer ----------
function plCar(g,o,lights){g.save();g.translate(o.x,o.y);g.scale(.62,.62);hdCarTop(g,0,0,o.a,'#111827');g.rotate(o.a);g.fillStyle='#f8fafc';g.fillRect(-14,-25,22,50);
 const on=lights?Math.floor(HD.t*7)%2:-1;g.fillStyle=on==0?'#ff3b3b':'#991b1b';g.fillRect(-7,-17,8,16);g.fillStyle=on==1?'#60a5fa':'#1e40af';g.fillRect(-7,1,8,16);
 if(on>=0){g.fillStyle=on?'#3b82f640':'#ef444440';g.beginPath();g.arc(-3,on?12:-12,62,0,7);g.fill()}g.restore()}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const mine=HD&&HD.tf?HD.tf.filter(t=>t.cop&&!t.gone):[];mine.forEach(t=>t.gone=1);let r;try{r=_cd.call(this,g,all,...a)}finally{mine.forEach(t=>t.gone=0)}
  try{if(!HD||HD.rc)return r;mine.forEach(t=>all.push([t.y,()=>plCar(g,t,0)]));if(HD.plP){const p=HD.plP;all.push([p.y,()=>plCar(g,p,0)])}
   const K=HD.cop,C=HD.car;if(K){all.push([K.y,()=>plCar(g,K,1)]);
    if(K.ph=='stop'&&C){const u=clamp(K.tm/1.6,0,1),s=Math.sin(C.a),c=Math.cos(C.a),sd=[C.x+s*26,C.y-c*26],x=K.x+(sd[0]-K.x)*u,y=K.y+(sd[1]-K.y)*u,a=u<1?Math.atan2(sd[1]-K.y,sd[0]-K.x):Math.atan2(C.y-y,C.x-x);
     all.push([1e9-4,()=>{hdPerson(g,x,y,a,u<1?K.tm*12:0,{shirt:'#1e3a8a',pants:'#111827',skin:'#c68863',hair:'#1f1a17',hat:'cap',hatC:'#0b1f4d'});if(u>=1)hdBubble(g,x,y-24,K.say)}])}}}catch(e){console.error(e)}return r}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{const K=HD&&HD.cop,C=HD&&HD.car;if(K&&C&&K.ph=='chase'&&!HD.pan&&!HD.burn&&Math.floor(HD.t*3)%2)hdBubble(g,C.x,C.y-(HD.drive?66:50),'PULL OVER')}catch(e){}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(!HD||HD.rc)return;(HD.tf||[]).forEach(t=>{if(t.cop&&!t.gone)dot(t.x,t.y,'#3b82f6',3)});if(HD.cop)dot(HD.cop.x,HD.cop.y,Math.floor(HD.t*6)%2?'#ef4444':'#60a5fa',4)});
