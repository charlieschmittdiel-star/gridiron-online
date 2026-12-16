'use strict';
// Traffic lights and stop signs (Neighborhood). The town's crossings now have rules:
//  - Traffic lights at the five big crossings (Main Avenue and the Elm/Oak Street avenues, the middle avenue, and the
//    south-east crossing). Green, then yellow, then red, with a short all-red gap. The lights are drawn on the map with
//    crosswalks and stop lines.
//  - Stop signs at the three edge crossings (everyone stops) and on the side street that joins the west avenue.
//  - The other drivers obey them: they stop at the line on red (or on yellow if they can still stop), stop at a stop sign
//    for a moment, wait for the crossing to be clear, then go.
//  - You are not forced to obey, but a traffic camera sees a car that runs a red light or rolls through a stop sign at
//    speed and sends a small ticket (taken from your wallet, never more than you have). Walking is not affected.
// Wraps tfAhead (traffic.js), hdStep and hdCarDraw. Load it after traffic.js.
{const add=[['Career','trules','Traffic lights and stop signs','On by default. The town has traffic lights and stop signs. Other drivers obey them. If you run a red light or roll through a stop sign at speed, a traffic camera sends you a small ticket.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const tlwOn=()=>typeof feat=='function'&&feat('trules')&&typeof feat=='function'&&feat('traffic');
const TLW_BOX=75;                                   // half the size of a crossing: the stop line is this far from its middle
// the crossings: x, y of the middle, 'light' or 'stop', which way the cycle starts, and (for a side street) the only approach that stops
const TLW_X=[{x:1145,y:745,k:'light',o:0},{x:2605,y:745,k:'light',o:4.5},{x:1145,y:1945,k:'light',o:9},{x:2605,y:1945,k:'light',o:13.5},{x:2605,y:2595,k:'light',o:6},
 {x:4025,y:745,k:'stop'},{x:4025,y:1945,k:'stop'},{x:1145,y:2595,k:'stop'},{x:1145,y:1295,k:'stop',only:'E'}];
const TLW={t:0,dt:0,fine:0,cool:0,seen:null};
// the light for one road (axis 'NS' or 'EW'): 18 s round: that road has green 6.5 s, yellow 1.5 s, then red until its turn comes again
function tlwLight(I,axis){const t=(TLW.t+(I.o||0))%18;if(axis=='NS')return t<6.5?'g':t<8?'y':'r';return t<9?'r':t<15.5?'g':t<17?'y':'r'}
const tlwDir=a=>{const c=Math.cos(a),s=Math.sin(a);return Math.abs(c)>Math.abs(s)?(c>0?'E':'W'):(s>0?'S':'N')};
const tlwAxis=d=>d=='E'||d=='W'?'EW':'NS';
// is the crossing empty of moving cars (for a driver waiting at a stop sign)?
function tlwClear(I,self){if(HD.car&&HD.drive&&Math.abs(HD.car.x-I.x)<TLW_BOX+10&&Math.abs(HD.car.y-I.y)<TLW_BOX+10)return false;
 return!HD.tf.some(o=>o!==self&&!o.gone&&o.v>25&&Math.abs(o.x-I.x)<TLW_BOX+8&&Math.abs(o.y-I.y)<TLW_BOX+8)}
// a pretend obstacle at the stop line: the traffic code already knows how to stop for something in front of it
function tlwVirt(t){if(!tlwOn()||!HD||t.gone)return null;const c=Math.cos(t.a),s=Math.sin(t.a),dir=tlwDir(t.a),q=t.tr||(t.tr={clr:null,tm:0});let best=null;
 if(q.clr&&Math.hypot(q.clr.x-t.x,q.clr.y-t.y)>430)q.clr=null;
 for(const I of TLW_X){const dx=I.x-t.x,dy=I.y-t.y,f=dx*c+dy*s,l=Math.abs(-dx*s+dy*c);if(f<TLW_BOX-10||f>380||l>100)continue;if(I.only&&I.only!=dir)continue;const dl=f-TLW_BOX;
  if(I.k=='light'){const st=tlwLight(I,tlwAxis(dir));if(st=='g')continue;if(st=='y'&&dl<t.v*t.v/1040+22)continue}
  else{if(q.clr===I)continue;
   if(dl<t.len*.5+36&&t.v<7){q.tm+=TLW.dt;if(q.tm>=1.1+(t.i%4)*.3&&tlwClear(I,t)){q.clr=I;q.tm=0;continue}}else if(t.v>=7)q.tm=0}
  if(!best||dl<best.dl)best={dl,f:dl+12,obj:'xline',still:0}}
 return best}
{const _ta=tfAhead;tfAhead=function(t){const real=_ta.call(this,t);let v=null;try{v=tlwVirt(t)}catch(e){console.error(e)}if(!v)return real;if(!real||v.f<real.f)return v;return real}}
// ---------- tickets for you ----------
function tlwTicket(why,fine){if(TLW.cool>0)return;TLW.cool=8;const pay=Math.min(fine,Math.max(0,Math.round((R.money||0)*1000)/1000));TLW.fine++;
 if(pay>0)hdPay(`Ticket: ${why}`,-pay);if(typeof hdToast=='function')hdToast(`📸 Flash! A traffic camera caught you ${why}. ${pay>0?`Ticket ${HM$(pay)}.`:'(You are broke, so no ticket this time.)'}`)}
function tlwCar(dt){const C=HD.car;if(!HD.drive||!C||HD.rc||!tlwOn()){TLW.seen=null;return}
 TLW.cool-=dt;const sp=Math.abs(C.v||0),dir=C.v<-20?tlwDir(C.a+Math.PI):tlwDir(C.a),now={};
 for(const I of TLW_X){const key=I.x+','+I.y,inside=Math.abs(C.x-I.x)<TLW_BOX&&Math.abs(C.y-I.y)<TLW_BOX,near=Math.hypot(C.x-I.x,C.y-I.y)<260,st=TLW.seen&&TLW.seen[key]||{in:0,stopped:0};
  now[key]={in:inside?1:0,stopped:near&&sp<14?Math.min(2,st.stopped+dt):(near?st.stopped:0)};
  if(inside&&!st.in&&sp>110){
   if(I.k=='light'){if(tlwLight(I,tlwAxis(dir))=='r')tlwTicket('running a red light',.004)}
   else if(!(I.only&&I.only!=dir)&&st.stopped<.3&&sp>140&&rnd()<.6)tlwTicket('rolling through a stop sign',.002)}}
 TLW.seen=now}
{const _st=hdStep;hdStep=function(dt,...a){TLW.dt=dt;TLW.t+=dt;const r=_st.call(this,dt,...a);try{if(HD)tlwCar(dt)}catch(e){console.error(e)}return r}}
// ---------- drawing ----------
function tlwGround(g){g.save();TLW_X.forEach(I=>{const x=I.x,y=I.y,B=TLW_BOX;g.fillStyle='#f1f5f9d0';
  const zebra=(x0,y0,vertical)=>{for(let k=0;k<9;k++){if(vertical)g.fillRect(x0,y0+k*14-60,16,7);else g.fillRect(x0+k*14-60,y0,7,16)}};
  if(!I.only){zebra(x-B-21,y,1);zebra(x+B+5,y,1);zebra(x,y-B-21,0);zebra(x,y+B+5,0)}else zebra(x-B-21,y,1);
  g.fillStyle='#f8fafc';
  g.fillRect(x-B+1,y+3,5,62);                                    // eastbound stop line (south half of the road)
  if(!I.only){g.fillRect(x+B-6,y-65,5,62);g.fillRect(x-65,y-B+1,62,5);g.fillRect(x+3,y+B-6,62,5)}});g.restore()}
function tlwHead(g,x,y,st){g.fillStyle='#00000055';g.fillRect(x-5,y-12,16,38);g.fillStyle='#111827';g.fillRect(x-7,y-16,14,34);g.strokeStyle='#4b5563';g.lineWidth=1;g.strokeRect(x-7,y-16,14,34);
 [['r','#ef4444'],['y','#facc15'],['g','#22c55e']].forEach(([k,c],i)=>{g.fillStyle=st==k?c:'#374151';g.beginPath();g.arc(x,y-9+i*10,3.6,0,7);g.fill();if(st==k){g.fillStyle=c+'55';g.beginPath();g.arc(x,y-9+i*10,8,0,7);g.fill()}})}
function tlwStopSign(g,x,y){g.fillStyle='#00000040';g.beginPath();g.arc(x+2,y+3,12,0,7);g.fill();g.fillStyle='#e5e7eb';g.fillRect(x-1,y,2,14);g.fillStyle='#dc2626';g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;i?g.lineTo(x+Math.cos(a)*11,y+Math.sin(a)*11):g.moveTo(x+Math.cos(a)*11,y+Math.sin(a)*11)}g.closePath();g.fill();
 g.strokeStyle='#fff';g.lineWidth=1.4;g.stroke();g.fillStyle='#fff';g.font='bold 6px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('STOP',x,y+.5)}
function tlwPosts(g){TLW_X.forEach(I=>{const x=I.x,y=I.y,B=TLW_BOX;
  if(I.k=='light'){tlwHead(g,x-B-12,y-B-12,tlwLight(I,'NS'));tlwHead(g,x+B+12,y+B+12,tlwLight(I,'NS'));tlwHead(g,x+B+12,y-B-12,tlwLight(I,'EW'));tlwHead(g,x-B-12,y+B+12,tlwLight(I,'EW'))}
  else if(I.only){tlwStopSign(g,x-B-14,y+B-4)}
  else{tlwStopSign(g,x-B-14,y+B-4);tlwStopSign(g,x+B+14,y-B+4);tlwStopSign(g,x-B+4,y-B-14);tlwStopSign(g,x+B-4,y+B+14)}})}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){_cd.call(this,g,all,...a);try{if(!tlwOn()||!HD||(HD.rc))return;all.push([-1e8,()=>tlwGround(g)]);all.push([1e9-3,()=>tlwPosts(g)])}catch(e){console.error(e)}}}
