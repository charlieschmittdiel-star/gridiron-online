'use strict';
// Traffic lights and stop signs (Neighborhood): the rules at the crossings, and what happens when you break them. Where the
// crossings are, and the lines and signs you see there, come from roads.js; the other drivers follow the rules in drivers.js.
//  - Traffic lights at the six big crossings: green, then yellow, then red, with a moment when everybody has red.
//    One side gets its green a little earlier, so cars turning left get through. People
//    on foot cross while the cars they'd walk in front of have red.
//  - Stop signs where the smaller streets meet: at some everyone stops, at others only the side street.
//  - A roundabout at Elm Street and South Boulevard: give way to the cars already in it.
//  - You are not forced to obey. But run a red light or roll through a stop sign at speed and a traffic camera may send you
//    a small ticket (taken from your wallet, never more than you have). If a patrol car sees it, it comes after you
//    instead (police.js). Walking is not affected.
// Wraps hdStep and hdCarDraw. Load it after traffic.js.
{const add=[['Career','trules','Traffic lights and stop signs','On by default. The town has traffic lights and stop signs. Other drivers obey them. If you run a red light or roll through a stop sign at speed, a traffic camera sends you a small ticket, or a patrol car that sees it comes after you.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const tlwOn=()=>typeof feat=='function'&&feat('trules')&&feat('traffic');
const TLW={t:0,fine:0,cool:0,at:null,slow:0};
const TLW_G=9.5,TLW_Y=2.2,TLW_R=1.4,TLW_L=3.8;       // seconds of green, of yellow, of red for everyone, and of the head start one side gets
const TLW_H=TLW_G+TLW_Y+TLW_R,tlwEW=d=>d=='E'||d=='W'||d=='EW',tlwT=(I,d)=>TLW.t+(I.o||0)+(tlwEW(d)?TLW_H:0);
// at the start of a green one side goes first (they take turns), so cars turning left get a chance: is it this side that waits?
function tlwLate(I,d){if(d.length>1||!I.arm[d]||!I.arm[TLW_OPP[d]])return false;return(Math.floor(tlwT(I,d)/(2*TLW_H))%2?'EN':'WS').includes(d)}
const TLW_OPP={E:'W',W:'E',N:'S',S:'N'};
// the light for the cars coming from one side ('N', 'S', 'E' or 'W'), or for a whole street ('NS' or 'EW'): 'g', 'y' or 'r'
function tlwLight(I,d){const t=tlwT(I,d)%(2*TLW_H);return t<TLW_G?t<TLW_L&&tlwLate(I,d)?'r':'g':t<TLW_G+TLW_Y?'y':'r'}
// seconds until that street gets green again (0 while it is green or yellow)
function tlwWait(I,d){const t=tlwT(I,d)%(2*TLW_H);return t<TLW_G+TLW_Y?0:2*TLW_H-t}
// may somebody on foot start across here? (x, y) is where they step off the curb. true when no light says otherwise
function tlwWalk(x,y){if(!tlwOn())return true;for(const I of RD_X){if(I.k!='light'||Math.abs(x-I.x)>95||Math.abs(y-I.y)>95)continue;const dx=x-I.x,dy=y-I.y;
  // stepping onto the crosswalk of the arm they're next to
  const A=Object.values(I.arm).map(A=>{const[u,v]=RD_DIR[A.d];return{A,d:Math.abs(dx*u+dy*v-A.cw-11)+(Math.abs(dx*v-dy*u)>A.hw+16?40:0)}}).sort((a,b)=>a.d-b.d)[0];if(!A||A.d>30)return true;return tlwWait(I,A.A.d)>2.6}return true}
// ---------- tickets for you ----------
function tlwTicket(why,fine){if(TLW.cool>0)return;
 // a patrol car nearby would rather have a word with you
 if(typeof plWitness=='function'&&plWitness(why)){TLW.cool=8;return}
 if(why!='running a red light'&&rnd()>.6)return;TLW.cool=8;const pay=Math.min(fine,Math.max(0,Math.round((R.money||0)*1000)/1000));TLW.fine++;
 if(pay>0)hdPay(`Ticket: ${why}`,-pay);if(typeof hdToast=='function')hdToast(`📸 Flash! A traffic camera caught you ${why}. ${pay>0?`Ticket ${HM$(pay)}.`:'(You are broke, so no ticket this time.)'}`)}
// you drive past the line: what did the light or the sign say, and did you stop for it?
function tlwCar(dt){const C=HD.car;TLW.cool-=dt;if(!HD.drive||!C||HD.rc||!tlwOn()||HD.sr||(HD.cop&&HD.cop.ph=='chase')){TLW.at=null;return}
 const sp=Math.abs(C.v||0),I=RD_X.find(I=>Math.abs(C.x-I.x)<200&&Math.abs(C.y-I.y)<200);if(!I||I.k=='round'){TLW.at=null;return}
 const A=Object.values(I.arm).map(A=>{const[u,v]=RD_DIR[A.d];return{A,f:(C.x-I.x)*u+(C.y-I.y)*v,l:Math.abs((C.x-I.x)*v-(C.y-I.y)*u)}}).find(q=>q.f>0&&q.l<q.A.hw+8),was=TLW.at;
 if(A&&A.f>A.A.c+34){if(!was||was.A!==A.A)TLW.at={A:A.A,slow:0};else if(sp<16)was.slow+=dt;return}
 if(!was||was.A.I!==I)return;TLW.at=null;const go=C.v<0?C.a+Math.PI:C.a,[u,v]=RD_DIR[was.A.d];if(Math.cos(go)*u+Math.sin(go)*v>-.3)return;
 if(was.A.ctl=='light'){if(tlwLight(I,was.A.d)=='r'&&sp>70)tlwTicket('running a red light',.004)}
 else if(was.A.ctl=='stop'&&was.slow<.25&&sp>130)tlwTicket('rolling through a stop sign',.002)}
{const _st=hdStep;hdStep=function(dt,...a){TLW.t+=dt;const r=_st.call(this,dt,...a);try{if(HD)tlwCar(dt)}catch(e){console.error(e)}return r}}
// ---------- drawing (the flat map; 3D hangs real lights over the road, see roads3d.js) ----------
function tlwHead(g,x,y,st){g.fillStyle='#00000055';g.fillRect(x-4,y-9,13,30);g.fillStyle='#111827';g.fillRect(x-6,y-13,12,28);g.strokeStyle='#facc15';g.lineWidth=1;g.strokeRect(x-6,y-13,12,28);
 [['r','#ef4444'],['y','#facc15'],['g','#22c55e']].forEach(([k,c],i)=>{g.fillStyle=st==k?c:'#374151';g.beginPath();g.arc(x,y-7+i*8,3.1,0,7);g.fill();if(st==k){g.fillStyle=c+'55';g.beginPath();g.arc(x,y-7+i*8,7.5,0,7);g.fill()}})}
function tlwPosts(g){const P=HD.me;RD_X.forEach(I=>{if(I.k!='light'||Math.abs(I.x-P.x)>1500||Math.abs(I.y-P.y)>1100)return;Object.values(I.arm).forEach(A=>{const p=rdAt(A.R,A.s+A.g*(A.c+44),-A.g*(A.hw+12));tlwHead(g,p[0],p[1],tlwLight(I,A.d))})})}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{if(!tlwOn()||!HD||HD.rc)return;all.push([1e9-3,()=>tlwPosts(g)])}catch(e){console.error(e)}}}
