'use strict';
// Random things happen in the Neighborhood, all by themselves. You just walk (or drive) around, and every half a minute
// or so somebody comes up to YOU: no markers, nothing to look for, no button to press.
//  - fans who want an autograph or a selfie           - a dog walker who lost their dog: find it and bring it back
//  - a neighbor with a package to drop off             - a driver whose car won't start: pull up beside them
//  - a wallet on the sidewalk: return it or keep it    - a kid who throws you a football, or wants to race you
//  - a photographer, a street musician, an old coach, a rival fan talking trash, a free hot dog
//  - a purse snatcher on the run: catch him!           - people who cheer and honk when you drive by
// Good deeds pay a little money or fame. Only the first six rewards each week count, so it's a bit of fun, not a job.
// This file wraps functions from hood.js and cars.js and leaves the originals alone. Load it after tow.js.
{const add=[['Career','hoodEv','Neighborhood events','Random things just happen to you around town: fans, a lost dog, a thief to chase, deliveries, a wallet, a footrace, a football out of nowhere...']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const evOn=()=>typeof feat=='function'&&feat('hoodEv');
// the town is also basketball's and soccer's: they get their own ball and their own small talk
const EV_SP=typeof TOWN!='undefined'?TOWN.sport:'football',EV_T={football:{ball:'football',toss:'Hey! Catch!',got:'you catch it',good:'WHAT a catch!',bad:'You throw like my grandma!',luck:'Good luck Sunday!',nab:'Form tackle!',coach:['Low pads win, kid. Always.','Eyes downfield. The rest follows.','Hands first, feet second.']},
 hoops:{ball:'basketball',toss:'Hey! Think fast!',got:'you catch it',good:'Smooth hands!',bad:'You shoot like my grandma!',luck:'Good luck this week!',nab:'Lockdown defense!',coach:['Bend your knees, kid. Always.','Move without the ball.','Box out first, jump second.']},
 soccer:{ball:'soccer ball',toss:'Hey! Heads up!',got:'you trap it perfectly',good:'WHAT a touch!',bad:'You shoot like my grandma!',luck:'Good luck this week!',nab:'Clean tackle!',coach:['First touch, kid. Always.','Look up before the ball comes.','Pass, then move.']}}[EV_SP]||{};
const EV_CAP=6,EV_PARK={x:1300,y:880,w:1000,h:620};
function evRew(){const h=HDS();if(!h.evw||h.evw.wk!==h.wk)h.evw={wk:h.wk,n:0};if(h.evw.n>=EV_CAP)return false;h.evw.n++;return true}
const evFree=(x,y,r)=>x>40&&y>40&&x<HDW-40&&y<HDH-60&&!hdSolid(x,y,r||14);
function evSpot(near,dmin,dmax,test){for(let i=0;i<60;i++){const a=rnd()*7,d=dmin+rnd()*(dmax-dmin),x=near.x+Math.cos(a)*d,y=near.y+Math.sin(a)*d;if(evFree(x,y,18)&&(!test||test(x,y)))return{x,y}}return null}
const evRoad=(x,y)=>typeof hdOnRoad=='function'&&hdOnRoad(x,y);
// a place at the curb near somebody, away from the crossings (for a car that broke down)
function evCurb(n){for(const R of RDS.slice().sort((a,b)=>rdProj(a,n.x,n.y).d-rdProj(b,n.x,n.y).d).slice(0,2)){const p=rdProj(R,n.x,n.y),sd=p.off<0?-1:1;if(p.d>240)break;for(let i=0;i<12;i++){const s=p.s+(rnd()*2-1)*170,q=rdAt(R,s,sd*(R.hw-13));if(s>120&&s<R.len-120&&rdFree(R,s,200)&&evFree(q[0],q[1],18))return{x:q[0],y:q[1],a:sd>0?q[2]:q[2]+Math.PI}}}return null}
const evP=()=>HD.drive&&HD.car?HD.car:HD.me,evPick=a=>a[(rnd()*a.length)|0],evIn=(q,x,y,p)=>x>q.x-p&&x<q.x+q.w+p&&y>q.y-p&&y<q.y+q.h+p;
// the open places where a footrace works
function evOpen(){const m=HD.me,L=[EV_PARK];if(typeof GC_BL!='undefined')GC_BL.forEach(b=>{if(b.k=='P')L.push(b)});return L.find(q=>evIn(q,m.x,m.y,60))||null}
// somebody who's already on the sidewalk near you, or somebody new from just round the corner
// (and with nothing in the way between you)
function evClear(a,b){const tf=HD.tf;HD.tf=null;try{const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/13);for(let i=1;i<n;i++)if(hdSolid(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,7))return false;return true}finally{HD.tf=tf}}
function evWho(d0,d1,look){const P=evP(),C=(HD.cp||[]).filter(p=>!p.ev&&!p.cr&&Math.hypot(p.x-P.x,p.y-P.y)>110&&Math.hypot(p.x-P.x,p.y-P.y)<620&&evClear(p,P));let p=null;if(C.length&&!d1){p=evPick(C);HD.cp.splice(HD.cp.indexOf(p),1)}else{const s=evSpot(P,d0||300,d1||470,(x,y)=>!evRoad(x,y)&&evClear({x,y},P))||evSpot(P,d0?Math.min(d0,150):150,d1||560,(x,y)=>evClear({x,y},P));if(!s)return null;p={x:s.x,y:s.y,a:0,ph:rnd()*6,o:{shirt:evPick(['#ef4444','#f59e0b','#10b981','#3b82f6','#8b5cf6','#ec4899','#f8fafc','#14b8a6']),skin:evPick(['#f2d0b1','#e0ac85','#c68863','#a86b4a','#8a5536','#6b3f26']),hair:evPick(['#1f1a17','#3b2414','#a16b2c','#d9b25c','#7a7a7a']),hat:rnd()<.3?'cap':null,hatC:evPick(['#dc2626','#1d4ed8','#111827']),pants:evPick(['#1f2937','#334155','#7c6f5a'])}}}
 Object.assign(p,{ev:1,say:'',sayT:0,stop:0,cool:30,mv:0,lv:null});if(look)p.o=Object.assign({},p.o,look);HD.evp.push(p);return p}
// walk (or run) somebody somewhere, round whatever is in the way. Returns how far is left
function evWalk(p,x,y,v,dt){const d=Math.hypot(x-p.x,y-p.y);p.mv=0;if(d<1)return d;const a0=Math.atan2(y-p.y,x-p.x),s=Math.min(v*dt,d);p.side=p.side||(rnd()<.5?1:-1);for(let i=0;i<7;i++){const a=a0+p.side*(i?((i+1)>>1)*.5*(i%2?1:-1):0),nx=p.x+Math.cos(a)*s,ny=p.y+Math.sin(a)*s;if(!hdSolid(nx,ny,7)||hdSolid(p.x,p.y,7)&&!i){p.x=nx;p.y=ny;p.a+=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a))*Math.min(1,dt*10);p.ph+=dt*(v>220?17:v>120?13:9);p.mv=1;break}}return d}
const EV_COME={sign:1,dog:1,pkg:1,race:1,free:1,trash:1,coach:1,snap:1};      // these people walk up to you
function evNew(){const f=fame(),P=evP(),fast=HD.drive&&HD.car&&Math.abs(HD.car.v)>70,hasCar=!!(HD.car&&feat('cars'));if(HD.boat||HD.fly||HD.chute||HD.sr||HD.sr0||HD.cop||HD.tow&&HD.tow.ph=='hook'){HD.evT=8;return}HD.evp=HD.evp||[];
 if(fast)return evCheer(f);
 const kinds=HD.drive?[['sign',2],['pkg',1.4],['dog',1],['free',.8],['trash',.7],['jump',1]]:[['sign',f>=10?2.6:1.2],['dog',1.5],['pkg',1.5],['busk',1],['wallet',1.1],['snap',f>=15?1.5:.6],['jump',hasCar?1:0],['race',evOpen()?3:0],['free',1.1],['trash',.9],['toss',1.7],['thief',1.3],['coach',.9]];
 const w=kinds.map(k=>[k[0],k[0]==HD.evL?k[1]*.15:k[1]]);let s=w.reduce((a,k)=>a+k[1],0),q=rnd()*s,k='sign';for(const [kk,x] of w){q-=x;if(q<=0){k=kk;break}}
 evMake(k)}
function evMake(k,two){HD.evp=HD.evp||[];const P=evP(),E={k,n:null,t:0,life:k=='snap'?30:k=='jump'||k=='wallet'?50:k=='busk'?40:70,st:0,go:EV_COME[k]?1:0};if(!two)HD.evL=k;const no=()=>{two?HD.evT2=5:HD.evT=5};
 if(k=='wallet'){const a=HD.me.a,p=evSpot({x:P.x+Math.cos(a)*170,y:P.y+Math.sin(a)*170},0,130);if(!p)return no();E.item=p}
 else if(k=='jump'){const p=evCurb(P);if(!p)return no();E.car={x:p.x,y:p.y,a:p.a,c:evPick(['#64748b','#7c2d12','#0f766e','#a16207']),st:evPick(['sedan','hatch','wagon','mini']),w:16};(HD.tfX=HD.tfX||[]).push(E.car);const n=evWho(10,40);if(n){const s=evSpot(p,34,70);if(s){n.x=s.x;n.y=s.y}}E.n=n}
 else if(k=='busk'){E.n=evWho(150,260,{hat:'cap',hatC:'#7c2d12'});if(E.n)E.n.say='♪ ♫ ♪'}
 else if(k=='toss'){E.n=evWho(210,330,{shirt:'#f59e0b'});if(E.n){E.n.say=EV_T.toss;E.n.sayT=2;E.wait=1.1}}
 else if(k=='thief'){E.n=evWho(170,280);if(E.n){const t=evWho(140,240,{shirt:'#111827',hat:'cap',hatC:'#111827',pants:'#111827',shades:1});if(!t){evDrop(E.n);return no()}t.x=E.n.x+14;t.y=E.n.y;if(hdSolid(t.x,t.y,8)){t.x=E.n.x;t.y=E.n.y}E.thf=t;E.n.say='STOP HIM! He took my bag!!';E.n.sayT=4;E.life=26;hdToast('A thief! Run him down (Shift to sprint).')}}
 else E.n=evWho();
 if(k!='wallet'&&!E.n){if(E.car)HD.tfX=HD.tfX.filter(o=>o!==E.car);return no()}if(two)HD.ev2=E;else HD.evc=E}
const EV_YELL=(f,first,tn)=>f>=15?[`${first}!!`,`LET'S GO ${first.toUpperCase()}!`,`Go ${tn}!`,'We love you!','MVP! MVP!']:[`Go ${tn}!`,'Nice car!','Woooo!',EV_T.luck];
// driving by: the sidewalk cheers, or somebody honks
function evCheer(f){const P=evP(),p=meRow(),first=p?p.n.split(' ')[0]:'champ',tn=R.lg.t[0].n,Y=EV_YELL(f,first,tn);HD.evT=22+rnd()*26;const car=(HD.tf||[]).filter(t=>!t.gone&&!t.cop&&Math.hypot(t.x-P.x,t.y-P.y)<360);if(car.length&&rnd()<.5){const t=evPick(car);t.say=rnd()<.4?'HONK HONK!':evPick(Y);t.sayT=2.4;return}
 const L=(HD.cp||[]).concat(HD.npc).filter(n=>Math.hypot(n.x-P.x,n.y-P.y)<430).sort(()=>rnd()-.5).slice(0,3);L.forEach((n,i)=>{n.say=Y[(i+(rnd()*Y.length|0))%Y.length];n.sayT=2.2+i*.4;n.stop=Math.max(n.stop||0,1.6);n.a=Math.atan2(P.y-n.y,P.x-n.x)})}
const evDrop=p=>{if(p&&HD.evp){p.lv={t:0};p.ev=1}};
function evEnd(E,msg){if(!E)return;evDrop(E.n);evDrop(E.thf);if(E.car&&HD.tfX)HD.tfX=HD.tfX.filter(o=>o!==E.car);if(E.dog&&E.dog.follow)E.dog.follow=0;if(msg)hdToast(msg);if(E===HD.ev2){HD.ev2=null;HD.evT2=22+rnd()*24}else{HD.evc=null;HD.evT=18+rnd()*24}}
// the one thing you still choose yourself: a tip costs money
function evNear(E){const me=HD.me;if(!E||HD.pan||HD.drive)return null;return E.k=='busk'&&E.st&&Math.hypot(E.n.x-me.x,E.n.y-me.y)<90?'Tip the musician ($10K)':null}
// it happens
function evAct(E){const me=HD.me,f=fame(),p=meRow(),first=p?p.n.split(' ')[0]:'',tn=R.lg.t[0].n,say=(o,t,s)=>{o.say=t;o.sayT=s||2.8};
 switch(E.k){
  case'sign':{if(f>=10){say(E.n,evPick(['Can I get an autograph?!','A selfie? Please?!','My kid is your biggest fan!',`${first}! No way! ${first}!!`]));const ok=evRew();if(ok)fameAdd(1);HD.flash=.12;evEnd(E,ok?'You sign it and pose for a picture. +1 fame.':'You sign it. They\'re thrilled.')}
   else{say(E.n,'Good luck this season!');const ok=evRew();if(ok)R.xp=(R.xp||0)+3;evEnd(E,ok?'A neighbor wishes you luck. +3 XP.':'A neighbor wishes you luck.')}break}
  case'free':{const w=evPick([['Hot dog? On the house, champ!','A free hot dog'],['You look tired. Coffee\'s on me!','A free coffee'],['Try a slice! Tell your friends!','A free slice of pizza'],['Fresh donut! Take it!','A free donut']]);say(E.n,w[0]);const ok=evRew();if(ok)R.xp=(R.xp||0)+3;evEnd(E,`${w[1]}. Best day ever.${ok?' +3 XP.':''}`);break}
  case'trash':{say(E.n,evPick([`${tn}? More like the ${tn} STINK!`,EV_T.bad,'See you in the cellar this year!',`My team is gonna crush the ${tn}!`]));const ok=evRew();if(ok)R.xp=(R.xp||0)+2;evEnd(E,`A rival fan talks trash. You just smile.${ok?' +2 XP.':''}`);break}
  case'coach':{say(E.n,evPick(EV_T.coach.concat('Watch film. Then watch it again.')),3.6);const ok=evRew();if(ok)R.xp=(R.xp||0)+5;evEnd(E,ok?'An old coach has some advice for you. +5 XP.':'An old coach has some advice for you.');break}
  case'busk':{if(!hdCan(.01))return evEnd(E,'Your wallet is empty.');hdPay('Tip for a street musician',-.01);say(E.n,'Thank you!! ♪');const ok=evRew();if(ok)fameAdd(1);evEnd(E,ok?'People nearby cheer. +1 fame.':'The musician plays you another song.');break}
  case'dog':{const s=evSpot(E.n,380,800,(x,y)=>!evRoad(x,y));if(!s)return evEnd(E,'');E.dog={x:s.x,y:s.y,a:0,ph:0,follow:0,wt:0};say(E.n,'Have you seen my dog Biscuit? He ran off!',4);E.life=E.t+150;E.st=1;hdToast('Find Biscuit (the brown dot on the map) and bring him back.');break}
  case'pkg':{const P=evP(),H=(typeof GC_AW!='undefined'&&GC_AW?[]:HDHOUSE).concat(typeof GC_B!='undefined'?GC_B.filter(b=>b.k=='house'||b.k=='apt'):[]).filter(h=>{const d=Math.hypot(h.x-P.x,h.y-P.y);return d>420&&d<2300}),h=H.length?evPick(H):null;if(!h)return evEnd(E,'');E.house=h;const y0=h.f=='n'?h.y-14:h.y+h.h+(h.k=='apt'?26:8);E.at=evFree(h.x+h.w/2,y0,8)?[h.x+h.w/2,y0]:(q=>q?[q.x,q.y]:[h.x+h.w/2,y0])(evSpot({x:h.x+h.w/2,y:y0},0,90));E.st=1;E.life=E.t+140;say(E.n,'Could you drop this off for me? I\'m so late for work!',3.4);evDrop(E.n);hdToast('You\'ve got a package. Drop it at the blue light (walk or drive), if you feel like it.');break}
  case'jump':{say(E.n,'It started! You\'re a lifesaver!');const ok=evRew();if(ok)hdPay('Thanks for the jump start',.01);E.gone={c:E.car,t:0};evEnd(E,ok?'Their car starts. They give you $10K for the help.':'Their car starts. They wave thanks.');HD.evGone=E.gone;break}
  case'wallet':{hdPanel('event','👛 A wallet on the sidewalk','<p>There\'s cash in it, and an ID with an address across town.</p><div class="btns">'+hdBtn('evWallet(1)','Return it (+1 fame)')+hdBtn('evWallet(0)','Keep the cash ($10K)')+'</div>');break}
  case'race':{const O=evOpen(),fl=O&&evSpot(E.n,380,560,(x,y)=>evIn(O,x,y,-20)&&!evRoad(x,y));if(!fl)return evEnd(E,'');E.flag=fl;E.st=1;E.cd=2.4;E.life=E.t+40;say(E.n,`Race you to the flag, ${first||'pro'}! Ready...`,2.4);hdToast('Footrace! Run to the flag (Shift to sprint).');break}}}
function evWallet(ret){const E=HD&&HD.evc;hdPanClose();if(!E||E.k!='wallet')return;const ok=evRew();
 if(ret){if(ok)fameAdd(1);addNews(`${(meRow()||{n:'A player'}).n} returns a lost wallet in the Neighborhood.`);evEnd(E,ok?'The owner is so grateful. +1 fame.':'The owner is so grateful.')}
 else{if(ok)hdPay('Kept the cash from a found wallet',.01);const seen=rnd()<.35;if(seen)fameAdd(-1);evEnd(E,seen?'Someone saw you keep it. -1 fame.':'You pocket the cash.')}}
function evStep(dt){if(!HD||!evOn())return;const me=HD.me,P=evP();if(HD.evT==null)HD.evT=9+rnd()*9;
 // people who are done with you wander off
 if(HD.evp){HD.evp.forEach(p=>{if(p.sayT>0)p.sayT-=dt;if(!p.lv)return;p.lv.t+=dt;if(p.lv.t<1.6){p.mv=0;return}if(p.lv.a==null||rnd()<dt*.3)p.lv.a=Math.atan2(p.y-P.y,p.x-P.x)+(rnd()-.5)*1.6;evWalk(p,p.x+Math.cos(p.lv.a)*90,p.y+Math.sin(p.lv.a)*90,p.lv.v||78,dt)});HD.evp=HD.evp.filter(p=>!p.lv||p.lv.t<40&&!(p.lv.t>5&&Math.hypot(p.x-P.x,p.y-P.y)>640))}
 const E=HD.evc;if(!E){if(!HD.pan&&!HD.rc&&!HD.in&&(HD.evT-=dt)<=0)evNew()}else evRun(E,dt);
 // while you're looking for a dog or carrying a package, life goes on
 if(HD.ev2)evRun(HD.ev2,dt);else if(HD.evc&&HD.evc.t>12&&!HD.evc.go&&HD.evc.k!='race'&&HD.evc.k!='thief'&&!HD.pan&&!HD.rc&&!HD.in&&!HD.sr&&!HD.boat&&!HD.fly&&!HD.chute&&(HD.evT2=(HD.evT2||12)-dt)<=0){if(HD.drive&&Math.abs(HD.car.v)>70){evCheer(fame());HD.evT2=HD.evT}else evMake(evPick(HD.drive?['sign','free','trash']:['sign','free','trash','coach','toss','snap']),1)}}
function evRun(E,dt){const me=HD.me,P=evP();if(HD.pan&&E.k!='wallet'||HD.in||HD.rc)return;
 E.t+=dt;if(E.t>E.life)return evEnd(E,E.k=='dog'&&E.dog?'Biscuit\'s owner found him on their own.':E.k=='pkg'&&E.st?'Too late: they came back for the package.':E.k=='thief'?'He got away. Next time.':null);
 // on their way to you
 if(E.go){const n=E.n,far=HD.drive?66:46,sl=HD.drive&&Math.abs(HD.car.v)>150,d=evWalk(n,P.x,P.y,Math.hypot(P.x-n.x,P.y-n.y)>240?270:205,dt);if(d>260&&!(n.sayT>0)&&rnd()<dt*.7){n.say=evPick(['Hey!','Excuse me!','Hey, wait up!','Hello!']);n.sayT=1.4}if(E.k=='snap'&&d<130){E.go=0;n.mv=0}else if(d<far&&!sl){E.go=0;n.mv=0;n.a=Math.atan2(P.y-n.y,P.x-n.x);evAct(E);return}else if(E.t>24||d>1100)return evEnd(E,null);if(E.go)return}
 if(E.n&&!E.thf&&E.k!='race')E.n.mv=0;
 if(E.k=='busk'){const d=Math.hypot(E.n.x-me.x,E.n.y-me.y);if(!(E.n.sayT>0)&&rnd()<dt*.7){E.n.say=evPick(['♪ ♫ ♪','♫ ♪ ♫ ♪','♪ la la ♪']);E.n.sayT=1.6}if(!E.st&&d<110&&!HD.drive){E.st=1;E.n.say='This one\'s for you! ♪ ♫';E.n.sayT=2.6;hdToast('A street musician plays you a song.')}}
 if(E.k=='wallet'&&E.st&&!HD.pan)return evEnd(E,null);
 if(E.k=='wallet'&&E.item&&!HD.drive&&!E.st&&Math.hypot(E.item.x-me.x,E.item.y-me.y)<34){E.st=1;evAct(E);return}
 if(E.k=='jump'){const d=Math.hypot(E.n.x-P.x,E.n.y-P.y);if(HD.drive&&HD.car&&Math.hypot(E.car.x-HD.car.x,E.car.y-HD.car.y)<98&&Math.abs(HD.car.v)<70)return evAct(E);if(!(E.n.sayT>0)&&rnd()<dt*.5){E.n.say=d<130&&!HD.drive?'Do you have a car? I need a jump start!':evPick(['Ugh, come ON!','Hey! Little help?','It won\'t start!']);E.n.sayT=2.4}}
 if(E.k=='snap'&&!E.st){E.st=1;HD.flash=.25;const lk=HDS().look||{},sharp=lk.top=='suit'||lk.top=='coat'||!!lk.neck;E.n.a=Math.atan2(P.y-E.n.y,P.x-E.n.x);E.n.say='*CLICK*';E.n.sayT=1.4;
  const ok=sharp&&evRew();if(ok)fameAdd(1);return evEnd(E,sharp?(ok?'A photographer snaps you. Best dressed in town! +1 fame.':'A photographer snaps you. Looking sharp.'):'A photographer snaps you... in that outfit. (Sharper clothes would have made the papers.)')}
 if(E.k=='toss'){if((E.wait-=dt)>0){E.n.a=Math.atan2(me.y-E.n.y,me.x-E.n.x);return}if(!E.ball){const l=.75;E.ball={x0:E.n.x,y0:E.n.y,x1:me.x+(me.mv?Math.cos(me.a)*120:0),y1:me.y+(me.mv?Math.sin(me.a)*120:0),t:0,T:l+Math.hypot(E.n.x-me.x,E.n.y-me.y)/620}}const b=E.ball;b.t+=dt;const u=Math.min(1,b.t/b.T);b.x=b.x0+(b.x1-b.x0)*u;b.y=b.y0+(b.y1-b.y0)*u;b.h=18+78*4*u*(1-u)*.8;if(u>=1){const got=!HD.drive&&Math.hypot(b.x1-me.x,b.y1-me.y)<62,ok=got&&evRew();if(ok)R.xp=(R.xp||0)+3;E.n.say=got?evPick([EV_T.good,'You really are a pro!','One more?!']):'Aw, almost!';E.n.sayT=2.6;return evEnd(E,got?`A ${EV_T.ball} out of nowhere, and ${EV_T.got}.${ok?' +3 XP.':''}`:`A kid sent you a ${EV_T.ball}. It bounces past you.`)}}
 if(E.k=='thief'){const t=E.thf,d=Math.hypot(t.x-me.x,t.y-me.y);t.w=(t.w||0)-dt;if(t.w<=0||t.dir==null){t.w=.5+rnd()*.6;t.dir=Math.atan2(t.y-me.y,t.x-me.x)+(rnd()-.5)*1.1}const x=t.x,y=t.y;evWalk(t,t.x+Math.cos(t.dir)*200,t.y+Math.sin(t.dir)*200,d<120?282:262,dt);if(Math.hypot(t.x-x,t.y-y)<60*dt)t.w=0;E.n.a=Math.atan2(t.y-E.n.y,t.x-E.n.x);if(!(E.n.sayT>0)&&rnd()<dt*.4){E.n.say=evPick(['Get him!!','My bag!!','Somebody stop him!']);E.n.sayT=1.6}
  if(d<(HD.drive?46:27)){const ok=evRew();if(ok){hdPay('Reward: caught a purse snatcher',.01);fameAdd(1)}t.say='OK OK! Take it!';t.sayT=2.4;t.lv=null;E.n.say='My hero!!';E.n.sayT=3;if(evPick([1,0]))addNews(`${(meRow()||{n:'A player'}).n} runs down a purse snatcher.`);return evEnd(E,`${EV_T.nab} You got the bag back.${ok?' $10K reward, +1 fame.':''}`)}if(d>1300)return evEnd(E,'He got away. Next time.')}
 if(E.k=='dog'&&E.dog){const D=E.dog;D.ph+=dt*10;if(D.follow){const bx=me.x-Math.cos(me.a)*26,by=me.y-Math.sin(me.a)*26,dd=Math.hypot(bx-D.x,by-D.y);if(dd>4){const v=Math.min(dd*4,360);D.a=Math.atan2(by-D.y,bx-D.x);D.x+=Math.cos(D.a)*v*dt;D.y+=Math.sin(D.a)*v*dt}
   if(Math.hypot(E.n.x-me.x,E.n.y-me.y)<74){E.n.say='BISCUIT! Thank you so much!';E.n.sayT=3;const ok=evRew();if(ok){hdPay('Reward: found a lost dog',.01);fameAdd(1)}return evEnd(E,ok?'The owner gives you a $10K reward. +1 fame.':'The owner is so happy.')}}
  else{if(!HD.drive&&Math.hypot(D.x-me.x,D.y-me.y)<44){D.follow=1;hdToast('Got him! Biscuit follows you. Take him back to his owner.');return}D.wt-=dt;if(D.wt<=0){D.wt=1+rnd()*2;D.ta=rnd()*7;D.go=rnd()<.6}if(D.go){const nx=D.x+Math.cos(D.ta)*70*dt,ny=D.y+Math.sin(D.ta)*70*dt;if(evFree(nx,ny,8)){D.x=nx;D.y=ny;D.a=D.ta}else D.wt=0}}}
 if(E.k=='pkg'&&E.st&&E.at){if(Math.hypot(P.x-E.at[0],P.y-E.at[1])<(HD.drive?100:46)){const ok=evRew();if(ok){hdPay('Tip for a delivery',.01);R.xp=(R.xp||0)+2}evEnd(E,ok?'Delivered! There\'s a $10K tip in an envelope for you. +2 XP.':'Delivered!')}}
 if(E.k=='race'&&E.st){const n=E.n,F0=E.flag;if(E.cd>0){E.cd-=dt;n.mv=0;if(E.cd<=0){n.say='GO!';n.sayT=1;hdToast('GO!')}return}
  const d=evWalk(n,F0.x,F0.y,285+(fame()>40?25:0),dt),md=Math.hypot(F0.x-me.x,F0.y-me.y);if(md<32&&!HD.drive){const ok=evRew();if(ok)fameAdd(1);n.say='No way! You\'re fast!';n.sayT=2;return evEnd(E,ok?'You win the footrace! +1 fame.':'You win the footrace!')}
  if(d<10){n.say='Too slow!';n.sayT=2;return evEnd(E,'The kid beat you to the flag.')}}}
// ---------- hooks ----------
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{evStep(dt);if(HD&&HD.evGone){const g=HD.evGone;g.t+=dt;g.c.x+=Math.cos(g.c.a)*Math.min(260,g.t*200)*dt;g.c.y+=Math.sin(g.c.a)*Math.min(260,g.t*200)*dt;if(g.t>6)HD.evGone=null}}catch(e){console.error(e)}return r}}
{const _ck=hdCarKey;hdCarKey=function(k,...a){try{if((k=='e'||k=='enter')&&HD&&HD.evc&&evOn()){const E=HD.evc,t=evNear(E);if(t){evAct(E);return true}}}catch(e){console.error(e)}return _ck.call(this,k,...a)}}
function evDog(g,D){g.save();g.translate(D.x,D.y);g.rotate(D.a);g.fillStyle='#00000030';g.beginPath();g.ellipse(2,3,13,7,0,0,7);g.fill();const w=Math.sin(D.ph)*3;g.fillStyle='#a16207';g.fillRect(-9+w*.3,-7,3,4);g.fillRect(-9-w*.3,3,3,4);g.fillRect(5-w*.3,-7,3,4);g.fillRect(5+w*.3,3,3,4);
 g.fillStyle='#b45309';g.beginPath();g.ellipse(0,0,11,6,0,0,7);g.fill();g.beginPath();g.arc(11,0,5,0,7);g.fill();g.fillStyle='#78350f';g.beginPath();g.ellipse(11,-4,2,3,0,0,7);g.ellipse(11,4,2,3,0,0,7);g.fill();g.strokeStyle='#b45309';g.lineWidth=2;g.beginPath();g.moveTo(-11,0);g.lineTo(-16,Math.sin(D.ph*1.5)*4);g.stroke();g.restore()}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{const E=HD&&HD.evc,E2=HD&&(HD.ev2&&HD.ev2.ball?HD.ev2:E);if(HD&&HD.evp&&!HD.rc){HD.evp.forEach(p=>all.push([p.y,()=>hdPerson(g,p.x,p.y,p.a,p.mv?p.ph:0,p.o)]));all.push([1e9-1,()=>HD.evp.forEach(p=>{if(p.sayT>0&&p.say)hdBubble(g,p.x,p.y-26,p.say)})])}
  if(E&&E.k=='jump'&&E.car)all.push([E.car.y,()=>{g.save();g.translate(E.car.x,E.car.y);g.scale(.62,.62);hdCarTop(g,0,0,E.car.a,E.car.c,E.car.st);g.restore();if(rnd()<.3&&typeof hdFx=='function')hdFx(E.car.x+Math.cos(E.car.a)*22,E.car.y+Math.sin(E.car.a)*22,(rnd()-.5)*10,-20,1.2,4,'#d1d5db',8)}]);
  if(HD&&HD.evGone)all.push([HD.evGone.c.y,()=>{const c=HD.evGone.c;g.save();g.translate(c.x,c.y);g.scale(.62,.62);hdCarTop(g,0,0,c.a,c.c,c.st);g.restore()}]);
  if(E&&E.k=='dog'&&E.dog)all.push([E.dog.y,()=>evDog(g,E.dog)]);
  if(E2&&E2.ball&&E2.ball.x!=null&&!g._h3)all.push([1e8,()=>{const b=E2.ball,h=b.h||0;g.fillStyle='#00000040';g.beginPath();g.ellipse(b.x,b.y,6,4,0,0,7);g.fill();g.fillStyle={hoops:'#e8762c',soccer:'#f8fafc'}[EV_SP]||'#8a4b1f';g.beginPath();g.ellipse(b.x,b.y-h*.6,EV_SP=='football'?9:7,EV_SP=='football'?5.5:7,b.t*9,0,7);g.fill()}]);
  if(E&&E.k=='wallet'&&E.item)all.push([E.item.y,()=>{g.fillStyle='#78350f';g.fillRect(E.item.x-7,E.item.y-5,14,10);g.fillStyle='#16a34a';g.fillRect(E.item.x-4,E.item.y-7,8,3)}]);
  if(E&&E.k=='race'&&E.flag)all.push([E.flag.y,()=>{const F0=E.flag;g.fillStyle='#374151';g.fillRect(F0.x-1,F0.y-34,3,34);for(let i=0;i<4;i++)for(let j=0;j<3;j++){g.fillStyle=(i+j)%2?'#f8fafc':'#111827';g.fillRect(F0.x+2+i*5,F0.y-34+j*5,5,5)}}])}catch(e){console.error(e)}}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{const E=HD&&HD.evc;if(!E||HD.pan)return r;const pulse=.5+.5*Math.sin(HD.t*6);
  if(E.k=='pkg'&&E.at){const[x,y]=E.at;if(!g._h3){g.strokeStyle=`rgba(56,189,248,${.5+pulse*.5})`;g.lineWidth=4;g.beginPath();g.arc(x,y,24+pulse*4,0,7);g.stroke()}if(Math.hypot(x-HD.me.x,y-HD.me.y)<700)hdBubble(g,x,y-28,'📦 Deliver here')}
  const t=evNear(E);if(t)hdBubble(g,HD.me.x,HD.me.y-30,`E  ${t}`,1)}catch(e){console.error(e)}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{const E=HD&&HD.evc;if(!E)return;if(E.dog)dot(E.dog.x,E.dog.y,'#b45309',3.5);if(E.k=='dog'&&E.st)dot(E.n.x,E.n.y,'#ffffff',3);if(E.at)dot(E.at[0],E.at[1],'#38bdf8',4);if(E.thf)dot(E.thf.x,E.thf.y,'#ef4444',3.5);if(E.flag)dot(E.flag.x,E.flag.y,'#f8fafc',3);if(E.car)dot(E.car.x,E.car.y,'#94a3b8',3)});
{const _hu=hoodUI;hoodUI=function(...a){const r=_hu.apply(this,a);try{if(HD){HD.evc=null;HD.ev2=null;HD.evp=[];HD.evT=9+rnd()*9;HD.tfX=[]}}catch(e){}return r}}
