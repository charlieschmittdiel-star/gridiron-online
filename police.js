'use strict';
// Police (Neighborhood). A few patrol cars drive around in the traffic (blue dots on the minimap) and obey the rules like
// everybody else. The speed limit is on the signs and next to your speed: 35 in the small streets, 45 on the wide ones,
// 55 on the country roads and 65 on the highways. Go more than 15 mph over where a patrol car can see you, run a red light or a stop sign, or have a
// hard crash in front of one, and it turns on its lights and comes after you:
//  - stop the car and it pulls in behind you, an officer walks up and writes you a ticket: the faster you went, the
//    bigger the fine (never more than you have in your wallet)
//  - keep driving and the fine doubles, and more patrol cars join in, up to four. They follow the way you drove, cut you
//    off along other streets, and park across the road when they come from the front. The other drivers pull over for them
//  - if they stay on your bumper for a while they box you in. Get out of their sight for long enough and you lose them.
//    Leaving the map, starting a race or blowing up the car mid-chase doesn't help: the ticket gets mailed
//  - afterwards they turn off the lights and drive on with the traffic
// Speedway races don't count. The patrol cars are part of the traffic, so they need the Neighborhood traffic switch.
// spdLimit() and spdOver() are the speeding rules; speedfame.js uses them too. HD.cop is the chase (and the car that
// started it), HD.cops all the police cars that aren't in the traffic right now; lit: 1 = lights on.
// Wraps hdSolid, tfInit, tfStep, hdStep, hdCarStep, hdCrash, hdCarDraw, hdHudX, hoodClose and hdHide. Load it after
// brains.js.
{const add=[['Career','police','Neighborhood police','Patrol cars pull you over for speeding, running a red light or a hard crash in front of them, and fine you. Stop when you see the lights: running doubles the fine and brings more of them. Needs Neighborhood traffic.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const SPD={town:35,hwy:65,slack:15};                 // speed limits off the main streets and on the highways, and how far over you can go before anyone cares (mph)
const PLC={cars:6,see:460,notice:.6,                 // patrol cars, how far they see, seconds of speeding before they react
 top:700,topHwy:950,acc:720,brake:1200,gap:80,       // their top speeds, acceleration, brakes, how far behind you they stop
 grace:7,more:[0,8,17,28],                          // seconds to stop before it counts as running; how long you run before the 2nd, 3rd and 4th car joins
 tail:9,sight:780,lose:9,give:150,                  // seconds on your bumper before they box you in; how far they see in a chase; seconds out of sight and you lost them; how long they keep at it
 base:.003,per:.0002,crash:.008,light:.006,stop:.004,hit:.005,cool:12}; // fines ($M): speeding = base + per mph over; a crash; a red light; a stop sign; every police car you hit; then a break before the next one
const plOn=()=>feat('police')&&feat('cars')&&tfOn();
// ---------- the speeding rules ----------
function spdLimit(){const C=HD&&HD.car;if(!C)return SPD.town;if(typeof hwOn=='function'&&hwOn(C.x,C.y))return SPD.hwy;const r=typeof rdRoad=='function'&&rdRoad(C.x,C.y);if(r)HD.spdL=r.mph;return r?r.mph:HD.spdL||SPD.town}
// how many mph over the limit you are driving (0 when you're not, or in a race)
function spdOver(){const C=HD&&HD.car;return C&&HD.drive&&!HD.rc?Math.max(0,hdMph(Math.abs(C.v||0))-spdLimit()):0}
{const _hx=hdHudX;hdHudX=function(...a){let s=_hx.apply(this,a);try{if(s&&HD&&HD.drive&&HD.car&&!HD.rc&&(plOn()||feat('speedfame'))){const o=spdOver(),K=HD.cop,n=K&&K.ph=='chase'?plUnits().length:0;s=s.replace(/(\d+ mph)/,`<b style="color:${o>SPD.slack?'#ff8f7a':o?'#fbbf24':'inherit'}">$1</b> (limit ${spdLimit()})${n?` · <b style="color:#ff8f7a">🚓×${n}${K.away>1.5?' lost sight of you':''}</b>`:''}`)}}catch(e){}return s}}
// ---------- patrol cars drive in the traffic ----------
function plMark(t){t.cop=1;t.c='#111827';if(t.kind!='car'){t.kind='car';t.len=64;t.wid=16;t.top=290}}
{const _ti=tfInit;tfInit=function(...a){const r=_ti.apply(this,a);try{if(HD){HD.cop=null;HD.cops=[]}if(HD&&HD.tf&&plOn()){
   // spread them out: every next one as far from the others as it gets
   const L=HD.tf.filter(t=>t.kind=='car'&&!(t.L.H&&t.L.H.k!='h1')),P=[];while(P.length<PLC.cars&&P.length<L.length){let b=null,bd=-1;L.forEach(t=>{if(P.includes(t))return;const d=P.length?Math.min(...P.map(o=>Math.hypot(o.x-t.x,o.y-t.y))):rnd()*1e3;if(d>bd){bd=d;b=t}});P.push(b)}P.forEach(plMark)}}catch(e){console.error(e)}return r}}
{const _ts=tfStep;tfStep=function(dt,...a){const r=_ts.call(this,dt,...a);try{if(HD&&HD.tf)HD.tf.forEach(t=>{if(t.cop&&!t.gone&&(t.kind!='car'||t.c!='#111827'))plMark(t)})}catch(e){}return r}}
// is there a wall, a tree or water here? (cars don't count)
function plWall(x,y,r){const tf=HD.tf,cs=HD.cops;HD.tf=null;HD.cops=null;try{return hdSolid(x,y,r)}finally{HD.tf=tf;HD.cops=cs}}
// nothing but cars between two points?
function plClear(a,b){const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(d/16));for(let i=1;i<n;i++)if(plWall(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,3))return false;return true}
function plSees(C){let best=null,bd=PLC.see;(HD.tf||[]).forEach(t=>{if(!t.cop||t.gone)return;const d=Math.hypot(t.x-C.x,t.y-C.y);if(d<bd&&plClear(t,C)){bd=d;best=t}});return best}
// police cars are solid, except to your car when they are behind it: they brake for you, not the other way round
{const _so=hdSolid;hdSolid=function(x,y,rad,...a){if(_so.call(this,x,y,rad,...a))return true;if(!HD||!HD.cops||!HD.cops.length||HD.rc)return false;const C=HD.drive&&HD.car;
  for(const u of HD.cops){const dx=x-u.x,dy=y-u.y;if(Math.abs(dx)>70||Math.abs(dy)>70)continue;if(C&&((u.x-C.x)*Math.cos(C.a)+(u.y-C.y)*Math.sin(C.a))*(C.v<0?-1:1)<16)continue;
   const c=Math.cos(u.a),s=Math.sin(u.a);if(Math.abs(dx*c+dy*s)<31+rad*.6&&Math.abs(-dx*s+dy*c)<15+rad*.6)return true}return false}}
// ---------- a chase ----------
const plUnits=()=>(HD&&HD.cops||[]).filter(u=>u.lit);
// a patrol car leaves the traffic
function plUnit(t){const u={t,x:t.x,y:t.y,a:t.a,v:t.v,lit:1,ti:null,rt:null,rl:0,off:0,stk:0,hm:0,blk:0};t.gone=1e9;t.x=t.y=-999;(HD.cops=HD.cops||[]).push(u);return u}
const PLWHY={speeding:K=>`You were doing ${K.mph} in a ${K.lim}.`,'reckless driving':()=>'They saw that crash.','running a red light':()=>'You ran a red light.','rolling through a stop sign':()=>'You didn\'t stop at the stop sign.','street racing':()=>'Street racing is illegal.'};
function plStart(t,why){const C=HD.car;if(!C||HD.cop||HD.plCool>0)return;const K=HD.cop=Object.assign(plUnit(t),{ph:'chase',tm:0,run:0,ran:0,tail:0,away:0,still:0,hits:0,why,over:why=='speeding'?spdOver():0,mph:hdMph(Math.abs(C.v)),lim:spdLimit(),tr:[[C.x,C.y,C.v]],t0:0,sx:C.x,sy:C.y,los:0});
 HD.plT=0;hdToast(`🚨 Police! Stop the car. ${(PLWHY[why]||(()=>''))(K)}`)}
// something happened that a patrol car would mind: did one see it?
function plWitness(why){const C=HD&&HD.car;if(!C||HD.cop||HD.plCool>0||!plOn()||HD.rc||HD.burn)return false;const t=plSees(C);if(!t)return false;plStart(t,why);return !!HD.cop}
// the closest patrol car in the traffic comes to help
function plBackup(K){const C=HD.car;let b=null,bd=1e9;(HD.tf||[]).forEach(t=>{if(!t.cop||t.gone)return;const d=Math.hypot(t.x-C.x,t.y-C.y);if(d<bd){bd=d;b=t}});const h=(HD.cops||[]).find(u=>!u.lit);if(h&&Math.hypot(h.x-C.x,h.y-C.y)<bd){h.lit=1;h.hm=0;h.ti=null;h.rt=null;return h}return b?plUnit(b):null}
// it's over: lights off, everybody goes back to work
function plFree(K){(HD.cops||[]).forEach(u=>{u.lit=0;u.hm=0;u.hl=null;u.blk=0});if(HD.cop===K)HD.cop=null;HD.plCool=PLC.cool}
function plFine(K){const b={speeding:PLC.base+PLC.per*K.over,'running a red light':PLC.light,'rolling through a stop sign':PLC.stop}[K.why]||PLC.crash;return Math.round((b*(K.ran?2:1)+PLC.hit*(K.hits||0))*1000)/1000}
// takes the fine from your wallet and returns what you paid
function plCharge(K){const f=plFine(K),pay=Math.min(f,Math.max(0,Math.round((R.money||0)*1000)/1000)),h=HDS();h.tix=(h.tix||0)+1;if(pay>0)hdPay(`Police ticket: ${K.why}${K.ran?', running from the police':''}`,-pay);return pay}
// you got out of the traffic stop some other way (left, blew up, went racing): the ticket comes by mail
function plMail(){const K=HD&&HD.cop;if(!K)return;const pay=plCharge(K);plFree(K);save();hdToast(pay>0?`The police mailed you the ticket: ${HM$(pay)}.`:'The police mailed you a warning.')}
function plTicket(K){const pay=plCharge(K),h=HDS();plFree(K);save();
 const row=(a,b)=>`<p>${a}: <b>${b}</b></p>`;
 hdPanel('police','🚓 Pulled over',row('Reason',K.why=='speeding'?`speeding, ${K.mph} mph in a ${K.lim} zone`:K.why)+(K.ran?'<p class="l">You didn\'t stop for the lights, so the fine is doubled.</p>':'')+(K.hits?`<p class="l">You also hit ${K.hits>1?K.hits+' police cars':'a police car'}. That costs extra.</p>`:'')
  +row('Fine',pay>0?HM$(pay):'none, just a warning (you\'re broke)')+`<p class="small dim">Tickets so far: ${h.tix}. The speed limit is on the signs: 35 in the small streets, 45 on the wide ones, 55 on the country roads, ${SPD.hwy} on the highways. Patrol cars are the blue dots on the map.</p><div class="btns">${hdBtn('hdPanClose()','Drive on')}</div>`)}
// ---------- driving a police car ----------
// everything that could be in its way
function plObs(u){const O=[],C=HD.car,add=(o,l,w)=>{if(Math.abs(o.x-u.x)+Math.abs(o.y-u.y)<620)O.push({x:o.x,y:o.y,a:o.a||0,v:o.v||0,l,w,o})};(HD.tf||[]).forEach(t=>{if(!t.gone)add(t,t.len/2,t.wid)});HD.cops.forEach(o=>{if(o!==u)add(o,32,15)});(HD.tfX||[]).forEach(o=>add(o,32,o.w||15));if(HD.husk)add(HD.husk,32,16);[HD.tow,HD.towLeave].forEach(T=>{if(T&&T.x!=null&&T.ph!='wait')add(T,45,18)});if(C&&!HD.drive)add(C,32,15);return O}
// steer to a point at a speed, round whatever is in the way
function plGo(u,tx,ty,want,dt,close){const dx=tx-u.x,dy=ty-u.y,m=Math.hypot(dx,dy)||1,h=Math.atan2(dy,dx),c=Math.cos(h),s=Math.sin(h),look=clamp(u.v*.85,close?40:90,460),O=plObs(u).map(o=>{const x=o.x-u.x,y=o.y-u.y,d=o.a-h;return{al:x*c+y*s,lt:-x*s+y*c,hl:Math.abs(Math.cos(d))*o.l+Math.abs(Math.sin(d))*o.w,hw:Math.abs(Math.sin(d))*o.l+Math.abs(Math.cos(d))*o.w,v:o.v*Math.cos(d)}});
 let best=0,bc=1e9,bg=1e9,bv=0;for(const f of close?[0,14,-14,30,-30]:[0,13,-13,26,-26,40,-40,55,-55,70,-70]){let g=1e9,gv=0;for(const o of O){if(o.al<-20||Math.abs(o.lt-f)>o.hw+18)continue;const q=o.al-o.hl-32;if(q<g){g=q;gv=o.v}}
   let k=Math.abs(f)*.5+Math.abs(f-u.off)*.35;if(g<look)k+=(look-Math.max(0,g))*(gv>u.v*.8?.2:1)+30;const x=u.x+c*look*.55-s*f,y=u.y+s*look*.55+c*f;if(f&&!rdOn(x,y)&&!(typeof hwOn=='function'&&hwOn(x,y)))k+=70;if(k<bc){bc=k;best=f;bg=g;bv=gv}}
 u.off=best;const aim=h+Math.atan2(best,Math.max(50,Math.min(m,look)*.6)),da=Math.atan2(Math.sin(aim-u.a),Math.cos(aim-u.a)),ad=Math.abs(da);
 if(u.gh>0)u.gh-=dt;else if(bg<look+40)want=Math.min(want,Math.max(0,bv)+Math.sqrt(2*800*Math.max(0,bg-6)));if(want>40)u.wt=0;else if(m>120&&(u.wt=(u.wt||0)+dt)>.45){u.gh=1.6;u.wt=0}want=Math.min(want,ad>1.3?120:ad>.7?230:ad>.35?420:1e9);
 u.v=Math.max(0,u.v+clamp(want-u.v,-PLC.brake*dt,PLC.acc*dt));u.a+=clamp(da*7,-1,1)*Math.min(4.4,1.5+u.v/75)*Math.min(1,.12+u.v/70)*dt*(ad<.15?ad/.15:1);plMove(u,dt)}
// roll on, but not through walls and not into other cars
function plMove(u,dt){const x=u.x+Math.cos(u.a)*u.v*dt,y=u.y+Math.sin(u.a)*u.v*dt,C=HD.car,C2=Math.cos(u.a),S2=Math.sin(u.a);if(u.v<1)return;
 const hit=(o,l,w)=>{const dx=o.x-x,dy=o.y-y;if(Math.abs(dx)+Math.abs(dy)>130||Math.hypot(dx,dy)>=Math.hypot(o.x-u.x,o.y-u.y))return false;const d=o.a-u.a,hl=Math.abs(Math.cos(d))*l+Math.abs(Math.sin(d))*w,hw=Math.abs(Math.sin(d))*l+Math.abs(Math.cos(d))*w;return Math.abs(dx*C2+dy*S2)<hl+31&&Math.abs(-dx*S2+dy*C2)<hw+14};
 let b=null;if(C&&hit(C,33,16))b=Math.max(0,HD.drive?C.v*Math.cos(C.a-u.a):0)*.9;if(b==null)for(const t of HD.tf||[])if(!t.gone&&hit(t,t.len/2-2,t.wid-3)){
  // it doesn't get out of the way: push it aside
  if(u.gh>0){const f=-(t.x-u.x)*Math.sin(t.a)+(t.y-u.y)*Math.cos(t.a);t.lo=clamp(t.lo+(f<0?-1:1)*70*dt,-34,38);if(!(t.sayT>0)){t.say=['Hey!','Easy!','My mirror!'][rnd()*3|0];t.sayT=1.2}u.v=Math.min(u.v,110);break}
  b=Math.max(0,t.v*Math.cos(t.a-u.a));break}
 if(b==null&&!(u.gh>0))for(const o of HD.cops)if(o!==u&&hit(o,30,14)){b=Math.max(0,o.v*Math.cos(o.a-u.a))*.95;break}
 if(b!=null){u.v=Math.min(u.v,b);u.stk+=dt;if(u.stk>.5&&Math.hypot(C.x-u.x,C.y-u.y)>150){u.gh=1.6;u.stk=0}if(u.v<2)return;u.x+=C2*u.v*dt;u.y+=S2*u.v*dt;return}
 if(plWall(x+C2*20,y+S2*20,9)&&!(u.gw>0)){u.wal=(u.wal||0)+dt;if(u.wal>1.6){u.gw=.9;u.wal=0}u.v=Math.min(u.v,60);u.stk+=dt;if(!plWall(x,u.y,12)&&Math.abs(C2)>.3)u.x=x;else if(!plWall(u.x,y,12))u.y=y;return}
 u.gw=Math.max(0,(u.gw||0)-dt);u.stk=Math.max(0,u.stk-dt*2);u.wal=Math.max(0,(u.wal||0)-dt);u.x=x;u.y=y}
// how far along a line of points (from i) it can aim: `lk` away, less if the line bends
function plAim(P,i,u,lk){let r=i;for(let j=i;j<P.length&&j<i+14;j++){const x=P[j][0]-u.x,y=P[j][1]-u.y,m=Math.hypot(x,y);if(j>i&&m>lk)break;let ok=1;for(let k=i;k<j;k++)if(Math.abs((P[k][0]-u.x)*y-(P[k][1]-u.y)*x)/(m||1)>20){ok=0;break}if(!ok)break;r=j}return r}
// is it a lot shorter along the streets than along your trail?
function plShort(u,C,D){const o={};rdRoute([u.x,u.y],[C.x,C.y],9,o);return o.len<D*.75}
// one car in the chase, n = its number
function plDrive(u,n,K,dt){const C=HD.car,sp=HD.drive?Math.abs(C.v):0,go=C.v<0?C.a+Math.PI:C.a,ch=Math.cos(go),sh=Math.sin(go),dx=u.x-C.x,dy=u.y-C.y,d=Math.hypot(dx,dy),f=dx*ch+dy*sh,l=-dx*sh+dy*ch,top=typeof hwOn=='function'&&hwOn(u.x,u.y)?PLC.topHwy:PLC.top,seen=K.away<.4;
 // you stand still (or nearly): everybody takes a place around your car
 if(seen&&(K.ph=='stop'||sp<110||K.box)&&d<330){u.blk=0;if((u.los=(u.los||0)-dt)<=0){u.los=.3;u.clr=plClear(u,C)}if(u.clr){const S=[[-PLC.gap,0],[72,-10],[-6,-50],[-PLC.gap-70,-8]][n]||[-PLC.gap-140,0],x=C.x+ch*S[0]-sh*S[1],y=C.y+sh*S[0]+ch*S[1],q=Math.hypot(x-u.x,y-u.y);
   // the way to the front goes round your car, not through it
   let tx=x,ty=y;if(n&&f<30&&S[0]>-20){const sd=l<0?-1:1;if(Math.abs(l)<46||f<-60){tx=C.x-ch*30-sh*54*sd;ty=C.y-sh*30+ch*54*sd}else{tx=C.x+ch*70-sh*50*sd;ty=C.y+sh*70+ch*50*sd}}
   if(q<16||n&&q<26&&sp<30){u.v=Math.max(0,u.v-PLC.brake*dt);if(u.v<sp*.9)u.v=sp*.9;plMove(u,dt);u.a+=clamp(Math.atan2(Math.sin(go-u.a),Math.cos(go-u.a)),-1.2*dt,1.2*dt)}
   else plGo(u,tx,ty,Math.min(top,sp+30+q*1.9),dt,1);u.ti=null;return}}
 // coming from the front: park across the street
 if(seen&&sp>160&&f>50&&f<700&&Math.abs(l)<170&&Math.cos(u.a-go)<(u.blk?2:-.2)){u.blk=1;const h0=go+Math.PI/2*(l>0?-1:1),da=Math.atan2(Math.sin(h0-u.a),Math.cos(h0-u.a));u.v=Math.max(0,u.v-PLC.brake*.75*dt);if(u.v<430)u.a+=clamp(da*5,-1,1)*Math.min(3.4,u.v/60+.25)*dt;plMove(u,dt);u.ti=null;u.rt=null;return}
 u.blk=0;
 // on your trail: follow the way you drove
 const T=K.tr,end=K.t0+T.length-1;if(u.ti!=null&&u.ti<K.t0)u.ti=null;
 if(u.ti==null&&(u.jl=(u.jl||0)-dt)<=0){u.jl=.25;for(let i=T.length-1;i>=0;i-=2)if(Math.hypot(T[i][0]-u.x,T[i][1]-u.y)<78){const D=(T.length-i)*28;if(D<700)u.ti=K.t0+i;else{const o={};rdRoute([u.x,u.y],[C.x,C.y],9,o);if(D<o.len*1.15)u.ti=K.t0+i;else u.jl=1.5}break}}
 if(u.ti!=null){const lk=44+u.v*.17;while(u.ti<end&&Math.hypot(T[u.ti-K.t0][0]-u.x,T[u.ti-K.t0][1]-u.y)<44)u.ti++;const e=plAim(T,u.ti-K.t0,u,lk),p=T[e],q=T[Math.max(0,e-1)],h=Math.atan2(p[1]-q[1],p[0]-q[0])||0,D=(T.length-1-e)*28+Math.hypot(p[0]-u.x,p[1]-u.y);
  let want=!seen?380:D<460?sp+(D-PLC.gap-n*70)*1.7:top;for(let i=u.ti-K.t0;i<Math.min(T.length,u.ti-K.t0+7);i++)want=Math.min(want,Math.abs(T[i][2])*1.12+90);
  const o=n%2&&D<420&&sp>140?(n==1?-24:24):0;if(Math.hypot(p[0]-u.x,p[1]-u.y)>240||D>900&&(u.sc=(u.sc||0)-dt)<=0&&(u.sc=1,plShort(u,C,D))){u.ti=null;u.jl=1.5}
  else if(u.ti>=end&&!seen)u.ti=null;else return plGo(u,p[0]-Math.sin(h)*o,p[1]+Math.cos(h)*o,clamp(want,0,top),dt)}
 // along the streets to where you are, or where they saw you last; then look around there
 const gx=seen?C.x+ch*Math.min(sp*.6,300):u.gx!=null?u.gx:K.sx,gy=seen?C.y+sh*Math.min(sp*.6,300):u.gy!=null?u.gy:K.sy;if(seen)u.gx=null;else if(Math.hypot(gx-u.x,gy-u.y)<130){const X=RD_X.filter(I=>Math.hypot(I.x-K.sx,I.y-K.sy)<1700),I=X[(rnd()*X.length)|0]||RD_X[0];u.gx=I.x;u.gy=I.y;u.rl=0}
 if((u.rl-=dt)<=0||!u.rt){u.rl=seen?.6:2.5;u.rt=rdRoute([u.x,u.y],[gx,gy],9);u.ri=1}
 const P=u.rt,lk=60+u.v*.22;while(u.ri<P.length-1&&(Math.hypot(P[u.ri][0]-u.x,P[u.ri][1]-u.y)<48||(P[u.ri+1][0]-P[u.ri][0])*(P[u.ri][0]-u.x)+(P[u.ri+1][1]-P[u.ri][1])*(P[u.ri][1]-u.y)<0&&Math.hypot(P[u.ri][0]-u.x,P[u.ri][1]-u.y)<150))u.ri++;
 // slow down for the corners on the way
 let v=top,dd=Math.hypot(P[u.ri][0]-u.x,P[u.ri][1]-u.y);for(let i=u.ri;i<P.length-1&&dd<520;i++){const a=Math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0]),b=i==u.ri?u.a:Math.atan2(P[i][1]-P[i-1][1],P[i][0]-P[i-1][0]),t=Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));if(t>.35){const c=t>1.2?230:t>.65?330:480;v=Math.min(v,Math.sqrt(c*c+2*700*Math.max(0,dd-60)))}dd+=Math.hypot(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1])}
 const e=plAim(P,u.ri,u,lk+40);plGo(u,P[e][0],P[e][1],v,dt)}
// back into the traffic: to the nearest lane that goes its way
function plHome(u,dt){u.hm+=dt;if(u.hm<1.2&&u.v<20)return;if(!u.hl||(u.hs=(u.hs||0)-dt)<=0){u.hs=1.2;let b=null,bc=1e9;DR_SEG.forEach(L=>{const q=rdProj(L,u.x,u.y),h=rdAt(L,q.s)[2],k=q.d+(1-Math.cos(h-u.a))*70+(L.len-q.s<170?260:0);if(k<bc){bc=k;b=L}});u.hl=b}
 const L=u.hl,q=rdProj(L,u.x,u.y),p=rdAt(L,q.s);if(q.d<30&&q.s>50&&L.len-q.s>110&&Math.cos(u.a-p[2])>.88&&!HD.tf.some(o=>!o.gone&&Math.hypot(o.x-u.x,o.y-u.y)<(o.L===L?105:62))){const t=u.t;Object.assign(t,{gone:0,stop:0,jam:0,held:0});drPut(t,L,q.s);t.lo=q.off;t.v=u.v;t.sl=Math.atan2(Math.sin(u.a-p[2]),Math.cos(u.a-p[2]));tfPlace(t);plMark(t);HD.cops.splice(HD.cops.indexOf(u),1);return}
 if(u.hm>16&&Math.hypot(u.x-HD.me.x,u.y-HD.me.y)>700||u.hm>40){u.t.gone=1+rnd()*2;HD.cops.splice(HD.cops.indexOf(u),1);return}
 const g=rdAt(L,Math.min(L.len,q.s+80+u.v*.3));plGo(u,g[0],g[1],170,dt)}
// ---------- the step ----------
function plChase(K,dt){const C=HD.car,sp=HD.drive?Math.abs(C.v):0,U=plUnits(),D=U.map(u=>Math.hypot(C.x-u.x,C.y-u.y)),d=Math.min(...D);K.tm+=dt;
 if(K.why=='speeding'&&HD.drive){const o=spdOver();if(o>K.over){K.over=o;K.mph=hdMph(Math.abs(C.v));K.lim=spdLimit()}}
 // can anybody see you?
 if((K.los-=dt)<=0){K.los=.2;const far=PLC.sight*(typeof hwOn=='function'&&hwOn(C.x,C.y)?1.4:1);K.vis=U.some((u,i)=>D[i]<170||D[i]<far&&plClear(u,C))}
 if(K.vis){if(K.away>1.6){K.tr=[];K.t0+=1e4}K.away=0;K.sx=C.x;K.sy=C.y}else K.away+=dt;
 const T=K.tr,z=T[T.length-1];if(K.away<1.6&&(!z||Math.hypot(C.x-z[0],C.y-z[1])>28)){T.push([C.x,C.y,C.v]);if(T.length>170){T.shift();K.t0++}}
 // more of them, the longer you run
 if(sp>60){K.run+=dt;if(K.tm>PLC.grace&&!K.ran){K.ran=1;if(!K.box)hdToast('🚨 You\'re running from the police! The fine just doubled.')}}
 if(U.length<4&&K.run>PLC.more[U.length]&&!(K.nb>0)){K.nb=3;if(plBackup(K))hdToast(`🚨 Backup is on the way: ${U.length+1} police cars after you.`)}if(K.nb>0)K.nb-=dt;
 const near=D.filter(q=>q<230).length;K.tail=d<240&&sp>60?K.tail+dt*(near>1?1.25:.7):Math.max(0,K.tail-dt*.6);
 if(!K.box&&K.tail>PLC.tail){K.box=1;hdToast('🚨 They box you in. You\'re not going anywhere.')}
 if(!K.box&&(K.away>PLC.lose||K.tm>PLC.give&&d>350)){plFree(K);hdToast('You lost the police. No ticket this time.');return}
 K.still=sp<30&&d<PLC.gap+60?K.still+dt:0;
 if(K.still>.8&&!HD.burn){const w=U[D.indexOf(d)];K.ph='stop';K.tm=0;K.say='License and registration, please.';K.by=w}}
function plStep(dt){if(!HD)return;if(HD.plCool>0)HD.plCool-=dt;
 const K=HD.cop,C=HD.car;if(!plOn()&&HD.cops&&HD.cops.length&&!K){HD.cops.forEach(u=>u.t.gone=1);HD.cops=[]}
 if(K){if(!C||HD.rc||!plOn())return plMail();
  if(K.ph=='chase')plChase(K,dt);else{K.tm+=dt;if(HD.burn){K.ph='chase';K.tm=0}else if(K.tm>3&&!HD.pan)plTicket(K)}}
 else if(C&&HD.drive&&!HD.rc&&!HD.pan&&!(HD.plCool>0)&&plOn()){
  if(spdOver()>SPD.slack){HD.plLk=(HD.plLk||0)-dt;if(HD.plLk<=0){HD.plLk=.15;HD.plC=plSees(C)}if(HD.plC&&!HD.plC.gone){HD.plT=(HD.plT||0)+dt;if(HD.plT>PLC.notice)plStart(HD.plC,'speeding')}}else{HD.plT=0;HD.plC=null;HD.plLk=0}}
 if(HD.cops&&C&&!HD.rc){let n=0;HD.cops.slice().forEach(u=>{if(u.stun>0){u.stun-=dt;u.v=Math.max(0,u.v-500*dt);plMove(u,dt);return}if(u.lit&&HD.cop)plDrive(u,n++,HD.cop,dt);else plHome(u,dt)})}}
{const _st=hdStep;hdStep=function(dt,...a){const r=_st.call(this,dt,...a);try{plStep(dt)}catch(e){console.error(e)}return r}}
// pulled over: the car stays put. Boxed in: it brakes whatever you press
{const _cs=hdCarStep;hdCarStep=function(dt,...a){const K=HD&&HD.cop,C=HD&&HD.car;if(!K||!C||HD.burn||HD.rc)return _cs.call(this,dt,...a);
  if(K.ph=='stop'){C.v=0;C.slip=0;HD.me.x=C.x;HD.me.y=C.y;HD.me.a=C.a;return}
  if(!K.box)return _cs.call(this,dt,...a);
  const sv={};['w','a','s','d',' '].forEach(k=>{sv[k]=HDK[k];HDK[k]=0});HDK[' ']=1;try{return _cs.call(this,dt,...a)}finally{for(const k in sv)HDK[k]=sv[k]}}}
if(typeof hdCrash=='function'){const _cr=hdCrash;hdCrash=function(C,imp,...a){const K=HD&&HD.cop,u=K&&K.ph=='chase'&&imp>140&&(HD.cops||[]).find(u=>u.lit&&!(u.stun>0)&&Math.hypot(u.x-C.x,u.y-C.y)<86),r=_cr.call(this,C,imp,...a);
  try{if(u){u.stun=.9;u.v=Math.min(160,imp*.4);if(K===HD.cop){K.hits++;K.ran=1;hdToast('🚨 You hit a police car! That goes on the ticket.')}}
   else if(HD&&imp>300&&HD.drive)plWitness('reckless driving')}catch(e){console.error(e)}return r}}
{const _hc=hoodClose;hoodClose=function(...a){try{plMail()}catch(e){console.error(e)}return _hc.apply(this,a)}}
if(typeof hdHide=='function'){const _hh=hdHide;hdHide=function(...a){try{plMail()}catch(e){console.error(e)}return _hh.apply(this,a)}}
// ---------- drawing: black and white cars, flashing lights, the officer ----------
function plCar(g,o,lights){g.save();g.translate(o.x,o.y);g.scale(.62,.62);hdCarTop(g,0,0,o.a,'#111827');g.rotate(o.a);g.fillStyle='#f8fafc';g.fillRect(-14,-25,22,50);
 const on=lights?Math.floor(HD.t*7)%2:-1;g.fillStyle=on==0?'#ff3b3b':'#991b1b';g.fillRect(-7,-17,8,16);g.fillStyle=on==1?'#60a5fa':'#1e40af';g.fillRect(-7,1,8,16);
 if(on>=0){g.fillStyle=on?'#3b82f640':'#ef444440';g.beginPath();g.arc(-3,on?12:-12,62,0,7);g.fill()}g.restore()}
{const _cd=hdCarDraw;hdCarDraw=function(g,all,...a){const mine=HD&&HD.tf?HD.tf.filter(t=>t.cop&&!t.gone):[];mine.forEach(t=>t.gone=1);let r;try{r=_cd.call(this,g,all,...a)}finally{mine.forEach(t=>t.gone=0)}
  try{if(!HD||HD.rc)return r;mine.forEach(t=>all.push([t.y,()=>plCar(g,t,0)]));(HD.cops||[]).forEach(u=>all.push([u.y,()=>plCar(g,u,u.lit?1:0)]));
   const K=HD.cop,C=HD.car;if(K){
    if(K.ph=='stop'&&C){const B=K.by||K,u=clamp(K.tm/1.6,0,1),s=Math.sin(C.a),c=Math.cos(C.a),sd=[C.x+s*26,C.y-c*26],x=B.x+(sd[0]-B.x)*u,y=B.y+(sd[1]-B.y)*u,a=u<1?Math.atan2(sd[1]-B.y,sd[0]-B.x):Math.atan2(C.y-y,C.x-x);
     all.push([1e9-4,()=>{hdPerson(g,x,y,a,u<1?K.tm*12:0,{shirt:'#1e3a8a',pants:'#111827',skin:'#c68863',hair:'#1f1a17',hat:'cap',hatC:'#0b1f4d'});if(u>=1)hdBubble(g,x,y-24,K.say)}])}}}catch(e){console.error(e)}return r}}
{const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{const K=HD&&HD.cop,C=HD&&HD.car;if(K&&C&&K.ph=='chase'&&!HD.pan&&!HD.burn&&Math.floor(HD.t*3)%2)hdBubble(g,C.x,C.y-(HD.drive?66:50),'PULL OVER')}catch(e){}return r}}
if(typeof HD2DOTS!='undefined')HD2DOTS.push(dot=>{if(!HD||HD.rc)return;(HD.tf||[]).forEach(t=>{if(t.cop&&!t.gone)dot(t.x,t.y,'#3b82f6',3)});(HD.cops||[]).forEach((u,i)=>dot(u.x,u.y,u.lit?Math.floor(HD.t*6+i)%2?'#ef4444':'#60a5fa':'#3b82f6',u.lit?4:3))});
