'use strict';
// Random things happen in the Neighborhood. Every minute or so someone nearby has something for you (a gold "!" over
// their head). Walk up and press E:
//  - a fan wants an autograph or a selfie            - a dog walker has lost their dog: find it and bring it back
//  - a neighbor asks you to drop off a package        - a driver's car won't start: pull your car up and give it a jump
//  - a wallet lying on the sidewalk: return it or keep the cash
//  - a street musician (tip them)                     - a kid in the park challenges you to a footrace
//  - and a photographer who snaps you as you walk past (dressing sharp pays off)
// Good deeds pay a little money or fame. Only the first six rewards each week count, so it's a bit of fun, not a job.
// This file wraps functions from hood.js and cars.js and leaves the originals alone. Load it after tow.js.
{const add=[['Career','hoodEv','Neighborhood events','Random things happen around town: fans, a lost dog, deliveries, a car that needs a jump, a found wallet, a street musician, a footrace...']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const evOn=()=>typeof feat=='function'&&feat('hoodEv');
const EV_CAP=6,EV_PARK={x:1300,y:880,w:1000,h:620};
function evRew(){const h=HDS();if(!h.evw||h.evw.wk!==h.wk)h.evw={wk:h.wk,n:0};if(h.evw.n>=EV_CAP)return false;h.evw.n++;return true}
const evFree=(x,y,r)=>x>40&&y>40&&x<HDW-40&&y<HDH-120&&!hdSolid(x,y,r||14);
function evSpot(near,dmin,dmax,test){for(let i=0;i<60;i++){const a=rnd()*7,d=dmin+rnd()*(dmax-dmin),x=near.x+Math.cos(a)*d,y=near.y+Math.sin(a)*d;if(evFree(x,y,18)&&(!test||test(x,y)))return{x,y}}return null}
const evRoad=(x,y)=>typeof hdOnRoad=='function'&&hdOnRoad(x,y);
// a place at the curb near somebody, away from the crossings (for a car that broke down)
function evCurb(n){for(const R of RD.slice().sort((a,b)=>rdProj(a,n.x,n.y).d-rdProj(b,n.x,n.y).d).slice(0,2)){const p=rdProj(R,n.x,n.y),sd=p.off<0?-1:1;if(p.d>240)break;for(let i=0;i<12;i++){const s=p.s+(rnd()*2-1)*170,q=rdAt(R,s,sd*(R.hw-13));if(s>120&&s<R.len-120&&rdFree(R,s,200)&&evFree(q[0],q[1],18))return{x:q[0],y:q[1],a:sd>0?q[2]:q[2]+Math.PI}}}return null}
function evNew(){const me=HD.me,f=fame(),N=HD.npc.filter(n=>!n.ev&&Math.hypot(n.x-me.x,n.y-me.y)>220&&Math.hypot(n.x-me.x,n.y-me.y)<900);if(!N.length)return;
 const n=N[(rnd()*N.length)|0],inPark=n.x>EV_PARK.x&&n.x<EV_PARK.x+EV_PARK.w&&n.y>EV_PARK.y-60&&n.y<EV_PARK.y+EV_PARK.h,hasCar=!!(HD.car&&feat('cars'));
 const kinds=[['sign',f>=10?3:1],['dog',2],['pkg',2],['busk',1.2],['wallet',1.2],['snap',f>=15?1.5:.6],['jump',hasCar?1.6:0],['race',inPark?2.5:0]];let s=kinds.reduce((a,k)=>a+k[1],0),q=rnd()*s,k='sign';for(const [kk,w] of kinds){q-=w;if(q<=0){k=kk;break}}
 const E={k,n,t:0,life:k=='snap'?40:70,st:0};n.ev=E;n.stop=999;
 if(k=='wallet'){const p=evSpot(me,260,520);if(!p){n.ev=null;n.stop=0;return}E.item=p;n.ev=null;n.stop=0;E.n=null}
 if(k=='jump'){const p=evCurb(n);if(!p){n.ev=null;n.stop=0;return}E.car={x:p.x,y:p.y,a:p.a,c:['#64748b','#7c2d12','#0f766e','#a16207'][rnd()*4|0],st:['sedan','hatch','wagon','mini'][rnd()*4|0],w:16};(HD.tfX=HD.tfX||[]).push(E.car)}
 if(k=='busk')n.say='♪ ♫ ♪';HD.evc=E}
function evEnd(E,msg){if(!E)return;if(E.n){E.n.ev=null;E.n.stop=1;E.n.cool=6}if(E.car&&HD.tfX)HD.tfX=HD.tfX.filter(o=>o!==E.car);if(E.dog&&E.dog.follow)E.dog.follow=0;if(msg)hdToast(msg);HD.evc=null;HD.evT=35+rnd()*40}
// what pressing E near it says and does
function evNear(E){const me=HD.me;if(!E||HD.pan)return null;const d=(o)=>Math.hypot(o.x-me.x,o.y-me.y);
 if(E.k=='wallet')return!HD.drive&&d(E.item)<46?'Pick up the wallet':null;
 if(E.k=='jump'){if(HD.drive&&HD.car&&d(E.car)<95)return'Give them a jump';if(!HD.drive&&d(E.n)<60)return E.st?'Bring your car over':'Talk';return null}
 if(E.k=='dog'){if(E.dog&&!E.dog.follow&&!HD.drive&&d(E.dog)<46)return'Grab the dog';if(!HD.drive&&d(E.n)<60)return E.dog&&E.dog.follow?'Give the dog back':E.dog?null:'Talk';return null}
 if(E.k=='pkg')return!HD.drive&&!E.st&&d(E.n)<60?'Talk':null;
 if(E.k=='race')return!HD.drive&&!E.st&&d(E.n)<60?'Talk':null;
 if(E.k=='snap')return null;
 return!HD.drive&&d(E.n)<60?({sign:'Talk',busk:'Tip the musician ($10K)'}[E.k]||'Talk'):null}
function evAct(E){const me=HD.me,f=fame(),p=meRow(),first=p?p.n.split(' ')[0]:'',say=(o,t,s)=>{o.say=t;o.sayT=s||2.6};
 switch(E.k){
  case'sign':{if(f>=10){say(E.n,['Can I get an autograph?!','A selfie? Please?!','My kid is your biggest fan!'][rnd()*3|0]);const ok=evRew();if(ok)fameAdd(1);evEnd(E,ok?`You sign it and pose for a picture. +1 fame.`:'You sign it. They\'re thrilled.')}
   else{say(E.n,'Good luck this season!');const ok=evRew();if(ok)R.xp=(R.xp||0)+3;evEnd(E,ok?'A neighbor wishes you luck. +3 XP.':'A neighbor wishes you luck.')}break}
  case'busk':{if(!hdCan(.01))return evEnd(E,'Your wallet is empty.');hdPay('Tip for a street musician',-.01);say(E.n,'Thank you!! ♪');const ok=evRew();if(ok)fameAdd(1);evEnd(E,ok?'People nearby cheer. +1 fame.':'The musician plays you a song.');break}
  case'dog':{if(!E.dog){const s=evSpot(E.n,450,950,(x,y)=>!evRoad(x,y));if(!s)return evEnd(E,'');E.dog={x:s.x,y:s.y,a:0,ph:0,follow:0,wt:0};say(E.n,'Have you seen my dog Biscuit? He ran off!',3);E.life=150;E.st=1;hdToast('Find Biscuit (brown dog, on the map) and bring him back.');return}
   if(!E.dog.follow&&Math.hypot(E.dog.x-me.x,E.dog.y-me.y)<50){E.dog.follow=1;hdToast('Got him! Take Biscuit back to his owner.');return}
   if(E.dog.follow){say(E.n,'BISCUIT! Thank you so much!');const ok=evRew();if(ok){hdPay('Reward: found a lost dog',.01);fameAdd(1)}evEnd(E,ok?'The owner gives you a $10K reward. +1 fame.':'The owner is so happy.')}break}
  case'pkg':{const H=HDHOUSE[(rnd()*HDHOUSE.length)|0];E.house=H;E.st=1;E.life=120;say(E.n,'Could you drop this at the house I marked? I\'m late for work!',3);hdToast('Deliver the package to the marked house (walk or drive there).');break}
  case'jump':{if(HD.drive&&HD.car){say(E.n,'It started! You\'re a lifesaver!');const ok=evRew();if(ok)hdPay('Thanks for the jump start',.01);E.gone={c:E.car,t:0};evEnd(E,ok?'Their car starts. They give you $10K for the help.':'Their car starts. They wave thanks.');HD.evGone=E.gone;return}
   E.st=1;say(E.n,'My car won\'t start. Do you have jumper cables? Bring your car over!',3);E.life=Math.max(E.life,60);break}
  case'wallet':{hdPanel('event','👛 A wallet on the sidewalk','<p>There\'s cash in it, and an ID with an address across town.</p><div class="btns">'+hdBtn('evWallet(1)','Return it (+1 fame)')+hdBtn('evWallet(0)','Keep the cash ($10K)')+'</div>');break}
  case'race':{const fl=evSpot(E.n,420,560,(x,y)=>x>EV_PARK.x+20&&x<EV_PARK.x+EV_PARK.w-20&&y>EV_PARK.y+20&&y<EV_PARK.y+EV_PARK.h-20&&!evRoad(x,y));if(!fl)return evEnd(E,'');
   E.flag=fl;E.st=1;E.cd=2.2;E.life=40;say(E.n,`Race you to the flag, ${first||'pro'}! Ready...`,2.2);hdToast('Footrace! Run to the flag (Shift to sprint).');break}}}
function evWallet(ret){const E=HD&&HD.evc;hdPanClose();if(!E||E.k!='wallet')return;const ok=evRew();
 if(ret){if(ok)fameAdd(1);addNews(`${(meRow()||{n:'A player'}).n} returns a lost wallet in the Neighborhood.`);evEnd(E,ok?'The owner is so grateful. +1 fame.':'The owner is so grateful.')}
 else{if(ok)hdPay('Kept the cash from a found wallet',.01);const seen=rnd()<.35;if(seen)fameAdd(-1);evEnd(E,seen?'Someone saw you keep it. -1 fame.':'You pocket the cash.')}}
function evStep(dt){if(!HD||!evOn())return;const me=HD.me;if(HD.evT==null)HD.evT=18+rnd()*15;
 const E=HD.evc;if(!E){if(!HD.pan&&!HD.rc&&(HD.evT-=dt)<=0)evNew();return}
 E.t+=dt;if(E.t>E.life)return evEnd(E,E.k=='dog'&&E.dog?'Biscuit\'s owner found him on their own.':E.k=='pkg'&&E.st?'Too late: they came back for the package.':null);
 if(E.n&&E.k=='busk'&&rnd()<dt*.6){E.n.say=['♪ ♫ ♪','♫ ♪ ♫ ♪','♪ la la ♪'][rnd()*3|0];E.n.sayT=1.6}
 if(E.k=='snap'&&!E.st&&Math.hypot(E.n.x-me.x,E.n.y-me.y)<130&&!HD.drive){E.st=1;HD.flash=.25;const lk=HDS().look||{},sharp=lk.top=='suit'||lk.top=='coat'||!!lk.neck;E.n.say='*CLICK*';E.n.sayT=1.4;
  const ok=sharp&&evRew();if(ok)fameAdd(1);return evEnd(E,sharp?(ok?'A photographer snaps you. Best dressed in town! +1 fame.':'A photographer snaps you. Looking sharp.'):'A photographer snaps you... in that outfit. (Sharper clothes would have made the papers.)')}
 if(E.k=='dog'&&E.dog){const D=E.dog;D.ph+=dt*10;if(D.follow){const bx=me.x-Math.cos(me.a)*26,by=me.y-Math.sin(me.a)*26,dd=Math.hypot(bx-D.x,by-D.y);if(dd>4){const v=Math.min(dd*4,360);D.a=Math.atan2(by-D.y,bx-D.x);D.x+=Math.cos(D.a)*v*dt;D.y+=Math.sin(D.a)*v*dt}}
  else{D.wt-=dt;if(D.wt<=0){D.wt=1+rnd()*2;D.ta=rnd()*7;D.go=rnd()<.6}if(D.go){const nx=D.x+Math.cos(D.ta)*70*dt,ny=D.y+Math.sin(D.ta)*70*dt;if(evFree(nx,ny,8)){D.x=nx;D.y=ny;D.a=D.ta}else D.wt=0}}}
 if(E.k=='pkg'&&E.st&&E.house){const H=E.house,dx=H.x+H.w/2,dy=H.y+H.h+8,p=HD.drive&&HD.car?HD.car:me;if(Math.hypot(p.x-dx,p.y-dy)<(HD.drive?80:46)){const ok=evRew();if(ok){hdPay('Tip for a delivery',.01);R.xp=(R.xp||0)+2}evEnd(E,ok?'Delivered! There\'s a $10K tip in an envelope for you. +2 XP.':'Delivered!')}}
 if(E.k=='race'&&E.st){const n=E.n,F0=E.flag;if(E.cd>0){E.cd-=dt;if(E.cd<=0){n.say='GO!';n.sayT=1;hdToast('GO!')}return}
  n.stop=999;const dx=F0.x-n.x,dy=F0.y-n.y,d=Math.hypot(dx,dy),v=285+(fame()>40?25:0);if(d>4){n.x+=dx/d*Math.min(d,v*dt);n.y+=dy/d*Math.min(d,v*dt);n.a=Math.atan2(dy,dx);n.ph+=dt*16}
  const md=Math.hypot(F0.x-me.x,F0.y-me.y);if(md<32&&!HD.drive){const ok=evRew();if(ok)fameAdd(1);n.say='No way! You\'re fast!';n.sayT=2;n.f=clamp((n.x-n.w[0])/((n.w[2]-n.w[0])||1),0,1);return evEnd(E,ok?'You win the footrace! +1 fame.':'You win the footrace!')}
  if(d<10){n.say='Too slow!';n.sayT=2;return evEnd(E,'The kid beat you to the flag.')}}}
// ---------- hooks ----------
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{evStep(dt);if(HD&&HD.evGone){const g=HD.evGone;g.t+=dt;g.c.x+=Math.cos(g.c.a)*Math.min(260,g.t*200)*dt;g.c.y+=Math.sin(g.c.a)*Math.min(260,g.t*200)*dt;if(g.t>6)HD.evGone=null}}catch(e){console.error(e)}return r}}
// (people walking the race route are put back on their sidewalk afterwards)
{const _ck=hdCarKey;hdCarKey=function(k,...a){try{if((k=='e'||k=='enter')&&HD&&HD.evc&&evOn()){const E=HD.evc,t=evNear(E);if(t){evAct(E);return true}}}catch(e){console.error(e)}return _ck.call(this,k,...a)}}
function evDog(g,D){g.save();g.translate(D.x,D.y);g.rotate(D.a);g.fillStyle='#00000030';g.beginPath();g.ellipse(2,3,13,7,0,0,7);g.fill();const w=Math.sin(D.ph)*3;g.fillStyle='#a16207';g.fillRect(-9+w*.3,-7,3,4);g.fillRect(-9-w*.3,3,3,4);g.fillRect(5-w*.3,-7,3,4);g.fillRect(5+w*.3,3,3,4);
 g.fillStyle='#b45309';g.beginPath();g.ellipse(0,0,11,6,0,0,7);g.fill();g.beginPath();g.arc(11,0,5,0,7);g.fill();g.fillStyle='#78350f';g.beginPath();g.ellipse(11,-4,2,3,0,0,7);g.ellipse(11,4,2,3,0,0,7);g.fill();g.strokeStyle='#b45309';g.lineWidth=2;g.beginPath();g.moveTo(-11,0);g.lineTo(-16,Math.sin(D.ph*1.5)*4);g.stroke();g.restore()}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{const E=HD&&HD.evc;
  if(E&&E.k=='jump'&&E.car)all.push([E.car.y,()=>{g.save();g.translate(E.car.x,E.car.y);g.scale(.62,.62);hdCarTop(g,0,0,E.car.a,E.car.c,E.car.st);g.restore();if(rnd()<.3&&typeof hdFx=='function')hdFx(E.car.x+Math.cos(E.car.a)*22,E.car.y+Math.sin(E.car.a)*22,(rnd()-.5)*10,-20,1.2,4,'#d1d5db',8)}]);
  if(HD&&HD.evGone)all.push([HD.evGone.c.y,()=>{const c=HD.evGone.c;g.save();g.translate(c.x,c.y);g.scale(.62,.62);hdCarTop(g,0,0,c.a,c.c,c.st);g.restore()}]);
  if(E&&E.k=='dog'&&E.dog)all.push([E.dog.y,()=>evDog(g,E.dog)]);
  if(E&&E.k=='wallet'&&E.item)all.push([E.item.y,()=>{g.fillStyle='#78350f';g.fillRect(E.item.x-7,E.item.y-5,14,10);g.fillStyle='#16a34a';g.fillRect(E.item.x-4,E.item.y-7,8,3)}]);
  if(E&&E.k=='race'&&E.flag)all.push([E.flag.y,()=>{const F0=E.flag;g.fillStyle='#374151';g.fillRect(F0.x-1,F0.y-34,3,34);for(let i=0;i<4;i++)for(let j=0;j<3;j++){g.fillStyle=(i+j)%2?'#f8fafc':'#111827';g.fillRect(F0.x+2+i*5,F0.y-34+j*5,5,5)}}])}catch(e){console.error(e)}}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{const E=HD&&HD.evc;if(!E||HD.pan)return r;const pulse=.5+.5*Math.sin(HD.t*6);
  if(E.n&&!E.st&&E.k!='snap'){const n=E.n;g.fillStyle='#ffd84d';g.beginPath();g.arc(n.x,n.y-40,11+pulse*2,0,7);g.fill();g.fillStyle='#111827';g.font='bold 16px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('!',n.x,n.y-40)}
  if(E.k=='pkg'&&E.house){const H=E.house,x=H.x+H.w/2,y=H.y+H.h+8;g.strokeStyle=`rgba(255,216,77,${.5+pulse*.5})`;g.lineWidth=4;g.beginPath();g.arc(x,y,24+pulse*4,0,7);g.stroke();hdBubble(g,x,y-28,'📦 Deliver here')}
  if(E.k=='dog'&&E.dog&&E.dog.follow){g.strokeStyle='#ffd84d';g.lineWidth=2;g.beginPath();g.arc(E.n.x,E.n.y,22+pulse*3,0,7);g.stroke()}
  const t=evNear(E);if(t){const o=HD.drive&&HD.car?HD.car:HD.me;hdBubble(g,o.x,o.y-(HD.drive?34:30),`E  ${t}`,1)}}catch(e){console.error(e)}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{const E=HD&&HD.evc;if(!E)return;if(E.n&&!E.st)dot(E.n.x,E.n.y,'#ffd84d',3.5);if(E.dog)dot(E.dog.x,E.dog.y,'#b45309',3.5);if(E.k=='pkg'&&E.house)dot(E.house.x+E.house.w/2,E.house.y+E.house.h,'#ffd84d',4);if(E.item)dot(E.item.x,E.item.y,'#ffd84d',3);if(E.flag)dot(E.flag.x,E.flag.y,'#f8fafc',3);if(E.car)dot(E.car.x,E.car.y,'#ffd84d',3.5)});
{const _hu=hoodUI;hoodUI=function(...a){const r=_hu.apply(this,a);try{if(HD){HD.evc=null;HD.evT=18+rnd()*15;HD.tfX=[]}}catch(e){}return r}}
