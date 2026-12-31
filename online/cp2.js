'use strict';
// Hardwood Lab and Pitch Lab online: a friend plays as Player 2 (online/hoops.html, online/soccer.html; after court.js).
// This file is who sits in the seat, their stick, and what the online panel says about it. What they see and do (the
// game's own normal screen, menus and keys, as if the game ran on their own page) is cview.js.
//
// Both games have a 2-player couch mode, where Player 2 is G.ctl2 on the other team (team 1). Online, the host's game
// keeps the friend's player in G.ctl2 too, so all the game's own "leave that player alone, somebody is steering him"
// checks work, but nothing else of couch mode is used: cview.js runs the friend's keys through the game's normal
// controls.
// - the guest sends where its stick points ({t:'in',x,y}: when it changes and 4 times a second). The host checks it
//   (numbers between -1 and 1, only from the one guest who is Player 2) and drops it after a second without news.
// - on Player 2's own screen their player moves at once, ahead of the host's updates (gp2Pred).
// Player 2 plays in season and exhibition games, not career mode or drills (couch mode's own rule).
// rejoin.js (keeping the seat when a friend's connection drops) and social.js (chat, even out lag) are football's
// files: GP2, gp2Set, gp2Live, golP2UI, golP2Pill, golP2Extra, golP2St and gameTick are what they expect.
const GP2={id:null,tok:null,hold:null,x:0,y:0,t:0,mine:null,   // host: who plays, their stick, the game where we set it up
 me:0,act:0,who:null,whoName:'',down:{},sent:'',sentT:0,bar:''};   // guest

// ---------- host ----------
const gp2On=()=>!!G&&!!G.ent&&!!G.live&&G.phase!='over'&&!G.auto&&!G.drill&&!G.tut&&!G.street&&!G.viewer&&!(typeof CAREER=='function'&&CAREER())&&!$('gamewrap').hidden;
const gp2Live=()=>GOL.role=='host'&&!!GP2.id&&gp2On();
const gp2Nm=()=>((GOL.guests.get(GP2.id)||{}).name)||'Player 2';
function gp2Set(id){
 if(id)GP2.tok=(GOL.guests.get(id)||{}).tok||null;   // their rejoin token: the seat waits for it if they drop (rejoin.js)
 GP2.id=id||null;GP2.x=GP2.y=0;
 if(!id)gp2Release();
 netSend({t:'p2',id:GP2.id,name:id?gp2Nm():''});golUI()}
// Player 2 steers the ball handler when their team has the ball, otherwise the player couch mode picks (not a keeper)
function gp2Pick(){
 const b=G.b,h=b&&(b.h||b.own),T=G.ent.filter(e=>e.t===1&&!e.off);
 if(h&&h.t===1&&h.pos!='GK'&&G.ent.includes(h))return h;return T.filter(e=>e.pos!='GK')[0]||T[0]||null}
// a friend stops (or the game ends): their team goes back to the CPU, or to the host's own couch Player 2 if the host
// has couch mode on (someone on the same keyboard)
function gp2Release(){
 if(G&&GP2.mine===G&&G.ctl2&&!(typeof feat=='function'&&feat('p2')))G.ctl2=null;
 GP2.mine=null;cvOff()}
// every frame on the host (court.js; rejoin.js wraps it for the seat it keeps when a friend drops)
function gameTick(){
 if(gp2Live()){const c=G.ctl2,no=!c||c.t!==1||!G.ent.includes(c)||c.off;if(no)G.ctl2=gp2Pick();GP2.mine=G;cvTurnOn();
  if(no&&G.b){const p=G.ctl2;G.ctl2=null;try{setCtl()}finally{if(!G.ctl2)G.ctl2=p}}}   // the one the game would give you there
 else if(GP2.mine&&(!GP2.id||GP2.mine!==G||!gp2On()))gp2Release()}
function golP2HostMsg(m,id){
 if(m.t=='p2'){
  if(m.on){if(!GP2.id||GP2.id==id)gp2Set(id);else netSend({t:'p2no',why:'Someone else is Player 2 right now.'},id)}
  else if(GP2.id==id)gp2Set(null);return}
 if(id!==GP2.id)return;   // only Player 2 steers
 if(m.t=='in'){const c=v=>{v=+v;return isFinite(v)?Math.max(-1,Math.min(1,v)):0};GP2.x=c(m.x);GP2.y=c(m.y);GP2.t=performance.now();return}
 cvHostMsg(m)}   // keys, menus, substitutions... (cview.js)
function golP2Left(id){if(GP2.id&&(id==null||id==GP2.id))gp2Set(null)}
// what each update tells a guest: are they Player 2 (2), is someone else (1), is it on right now, and who it is
function golP2Extra(id,g){
 const o={p2:GP2.id?(GP2.id==id?2:1):0,p2a:gp2Live()?1:0},w=GP2.id?gp2Nm():'';
 if(g&&g.pw!==w){g.pw=w;o.pw=w}return o}

// ---------- guest ----------
function golP2GuestMsg(m){
 if(m.t=='p2'){GP2.who=m.id||null;GP2.whoName=golTxt(String(m.name||'').slice(0,16));golUI();return}
 if(m.t=='p2no'){golStatus(golTxt(String(m.why||'')).slice(0,80),'bad');return}}
function golP2St(m){
 const me=m.p2==2?1:0;if(me!==GP2.me){GP2.me=me;GP2.down={};document.body.classList.toggle('golp2',!!me);golUI()}
 GP2.act=m.p2a?1:0;if('pw' in m){GP2.whoName=golTxt(String(m.pw||'').slice(0,16));GP2.who=m.pw?1:null;golUI()}}
const gp2Mine=()=>GOL.role=='guest'&&GP2.me;
function gp2Send(m){if(gp2Mine())netSend(m)}
// playing right now: in the seat, and the host's game is on
const gp2Play=()=>!!(gp2Mine()&&GP2.act&&G&&G.ent&&G.ent.length);
// your stick, worked out by the game itself: your keys, gamepad or on-screen stick, and the camera you use
function gp2Stick(){
 let v=null;if(gp2Play()&&!G.paused&&!G.rp&&$('modal').hidden)try{v=moveVec()}catch(e){}
 if(!v)return[0,0];let[x,y]=v;const m=Math.hypot(x,y);if(!(m>0))return[0,0];if(m>1){x/=m;y/=m}return[Math.round(x*100)/100,Math.round(y*100)/100]}
// ---------- your own player moves at once (guest) ----------
// Everything on a guest's screen is shown 110 ms in the past, and the host only hears your stick half a ping later, so
// without help your player would answer your keys about 150-250 ms late. So, on your screen only, your player (the ring
// at his feet) is moved ahead: from the newest place the host sent, by the steps your stick made him take in the
// time the host is behind (the ping, plus how old that update is). Each frame he moves with your stick and is eased toward
// that spot, so a wrong guess (a collision, a steal) fades away instead of jumping. Nothing of this goes to the host,
// whose game is still the only real one. (Football's gp2Pred, for the court games.)
function gp2Pred(now){
 if(now-GP2.pt>300)GP2.pr=GP2.po=null;   // (back from another tab: start again from where he is)
 const dt=Math.min(.05,Math.max(0,(now-(GP2.pt||now))/1000));GP2.pt=now;
 const me=gp2Mine()&&GP2.act&&G&&G.ctl&&!G.rp&&G.phase=='live'&&!G.paused&&G.ent?G.ctl:null;let r=GP2.pr;
 const i=me?G.ent.indexOf(me):-1;
 // not steering him any more (a pass, a switch): the guess fades back to where he really is, over a moment
 if(r&&(i<0||r.p!==me)){GP2.po=r;r.fade=0;r=GP2.pr=null}
 const o=GP2.po,q=o&&o.p;
 if(o){if(q===me||!G||!G.ent||!G.ent.includes(q)||(o.fade+=dt)>=.35)GP2.po=null;else{const k=Math.min(1,dt*10);o.x+=(q.x-o.x)*k;o.y+=(q.y-o.y)*k;gp2Put(q,o.x,o.y)}}
 if(i<0)return;
 // the newest place the host sent (the queue holds what is not shown yet)
 let n=null;for(let j=GOL.q.length-1;j>=0;j--){const m=GOL.q[j];if(m.idle||m.gg!==GOL.cur.gg||m.eg!==GOL.cur.eg)break;if(m.pos){n=m;break}}
 const pos=n?n.pos:GOL.cur.pos,tm=n?n.tm:GOL.cur.tm;if(!pos||pos.length<i*4+4)return;
 const lead=Math.min(.45,((NET.rtt==null?100:NET.rtt)+Math.max(0,now-GOL.off-tm))/1000);
 if(!r)r=GP2.pr={p:me,x:me.x,y:me.y,vx:+me.vx||0,vy:+me.vy||0,on:-1e9,h:[],f:1,at:[]};
 // standing still to shoot (the meter is up), or in the air: the host's game moves him, not the stick
 const s=gp2Stick(),sm=Math.hypot(s[0],s[1]),busy=G.meter&&G.meter.e===me||(me.z||0)>.3||me.stun>0||!!(CVG.busy&&CVG.busy(me));
 // he gets going and stops as fast as in the host's game (letting go counts as steering until the host has heard of it)
 // (r.go: since when he has been going this way, so "held up" isn't judged before the host's game has had time to answer)
 if(sm>.2&&!busy){const d=s[0]/sm*(r.dx||0)+s[1]/sm*(r.dy||0);if(now-r.on>60||d<.5){r.go=now;r.dx=s[0]/sm;r.dy=s[1]/sm}r.on=now}
 if(!busy&&now-r.on<lead*1000+170){let sp=8;try{sp=topSpd(me)*(me.spr?1.15:1)}catch(e){}
  const k=sm>.2?sp/sm:0,ax=s[0]*k-r.vx,ay=s[1]*k-r.vy,m=CVG.acc(me,sm>.2)*dt/Math.max(1e-6,Math.hypot(ax,ay));r.vx+=ax*Math.min(1,m);r.vy+=ay*Math.min(1,m)}
 else{r.vx=+me.vx||0;r.vy=+me.vy||0}
 // held up in the host's game (a body in his way, backing somebody down, a picked-up ball)? Then he got less far there
 // than these steps say: r.f is how much of them really happens, and he slows down here too
 const h=r.h,ago=now-lead*1000,to=t=>{let x=0,y=0;for(const q of h)if(q[0]<=t){x=q[3];y=q[4]}return[x,y]},z=h[h.length-1]||[0,0,0,0,0];
 h.push([now,r.vx*dt,r.vy*dt,z[3]+r.vx*dt,z[4]+r.vy*dt]);while(now-h[0][0]>900&&h.length>1)h.shift();
 if(tm!==r.tm){r.tm=tm;const c=to(ago),A=r.at;A.push([tm,pos[i*4],pos[i*4+1],c[0],c[1]]);while(A.length>2&&tm-A[1][0]>=140)A.shift();
  const o=A[0],wx=c[0]-o[3],wy=c[1]-o[4],w=Math.hypot(wx,wy),t=(tm-o[0])/1000;
  const f=now-r.on<60&&now-r.go>lead*1000+190&&!busy&&t>.09&&w>t*2.5?Math.max(.1,Math.min(1,((pos[i*4]-o[1])*wx+(pos[i*4+1]-o[2])*wy)/(w*w))):1;r.f+=((f>.7?1:f)-r.f)*.6}
 r.x+=r.vx*r.f*dt;r.y+=r.vy*r.f*dt;
 // where he is by now: the newest place the host sent, plus the steps since then the host hadn't heard of
 let tx=pos[i*4],ty=pos[i*4+1];for(const q of h)if(q[0]>ago){tx+=q[1]*r.f;ty+=q[2]*r.f}
 const dx=tx-r.x,dy=ty-r.y;
 if(dx*dx+dy*dy>64){r.x=tx;r.y=ty}else{const k=Math.min(1,dt*(busy?14:6));r.x+=dx*k;r.y+=dy*k}   // (busy: soon, but without a jump)
 gp2Put(me,r.x,r.y)}
// show a player somewhere else, the ball at his feet or in his hands going along
function gp2Put(p,x,y){
 const b=G.b,ox=x-p.x,oy=y-p.y;p.x=x;p.y=y;
 if(b&&(b.h===p||b.own===p)&&typeof b.x=='number'){b.x+=ox;b.y+=oy}}
const gp2Team=()=>{try{return R.t[G.tm[1]].n||R.t[G.tm[1]].ab}catch(e){return'the other team'}};
// a bar at the bottom while Player 2 waits for a game (clobby.js puts the lobby in it). In a game there is none: the
// game's own screen says it all.
function gp2Bar(){
 let el=$('gp2bar');if(!el){el=document.createElement('div');el.id='gp2bar';document.body.appendChild(el)}
 if(!gp2Mine()||GP2.act||(G&&G.phase=='over'&&!GOL.menu)){if(GP2.bar){GP2.bar='';el.innerHTML='';el.style.display='none'}return}
 if(GP2.bar==='wait')return;GP2.bar='wait';el.style.display='block';
 el.innerHTML=`<div class="gp2h">You're Player 2. Waiting for ${golEsc(GOL.host)} to start a game (season or exhibition: Player 2 can't play in career mode).</div>`}
// the guest's loop: send the stick, keep the bar up to date
function gp2Frame(now){
 if(gp2Mine()){const s=gp2Stick(),j=s.join(',');if(j!==GP2.sent||now-GP2.sentT>250){GP2.sent=j;GP2.sentT=now;gp2Send({t:'in',x:s[0],y:s[1]})}}
 try{gp2Bar()}catch(e){console.error(e)}
 requestAnimationFrame(gp2Frame)}
requestAnimationFrame(gp2Frame);
// a friend who only watches: couch mode's keyboard hint ("Player 2: arrows ...") says who Player 2 is instead
{const _hd=hDraw;hDraw=function(...a){
 if(GOL.role!='guest'||!G||!G.ctl2||typeof CX=='undefined'||!CX)return _hd.apply(this,a);
 const txt=(GP2.whoName||'Player 2')+' is the blue ring',own=Object.hasOwn(CX,'fillText'),ft=CX.fillText;
 CX.fillText=function(t,...b){if(typeof t=='string'&&t.startsWith('Player 2: arrows'))t=txt;return ft.call(this,t,...b)};
 try{return _hd.apply(this,a)}finally{if(own)CX.fillText=ft;else delete CX.fillText}}}

// ---------- the panel: what court.js's golUI shows about Player 2 ----------
function golP2Pill(){
 if(GOL.role=='host')return GP2.id?` · ${golEsc(gp2Nm())} is Player 2`:'';
 if(GOL.role=='guest')return GP2.me?' (you are Player 2)':'';return''}
function golP2UI(el){
 const row=document.createElement('div');row.className='golrow golsub';
 if(GOL.role=='host'){
  if(!GP2.id){row.textContent='Friends can press "Play as Player 2" to take the other team.';el.appendChild(row);return}
  const car=G&&G.live&&typeof CAREER=='function'&&CAREER();
  row.innerHTML=`<span>${golEsc(gp2Nm())} is Player 2${G&&G.tm?' ('+golEsc(gp2Team())+')':''}.${car?' Player 2 plays in season and exhibition games, not career.':''}</span><button id="gp2x">Make them watch</button>`;
  el.appendChild(row);$('gp2x').onclick=()=>gp2Set(null);return}
 if(GOL.role=='guest'){
  if(GP2.me){row.innerHTML='<span>You are Player 2.</span><button id="gp2x">Just watch</button>';el.appendChild(row);$('gp2x').onclick=()=>netSend({t:'p2',on:0});return}
  if(GP2.who){row.textContent=GP2.whoName+' is Player 2.';el.appendChild(row);return}
  row.innerHTML='<button id="gp2j" class="golbig">Play as Player 2</button>';el.appendChild(row);$('gp2j').onclick=()=>netSend({t:'p2',on:1})}}
