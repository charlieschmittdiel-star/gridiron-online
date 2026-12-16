'use strict';
// Hardwood Lab and Pitch Lab online: a friend plays as Player 2 (online/hoops.html, online/soccer.html; after court.js).
//
// Both games already have 2-player couch mode: Player 2 runs the other team (team 1) with the arrows and / . , ;
// (sc-court.js / h-court.js: G.ctl2 is the player they steer, p2Vec() their stick, p2Key() their buttons). Online, the
// host's game runs couch mode for the friend and this file feeds the friend's input in where Player 2's keys would be:
// - the guest sends where its stick points ({t:'in',x,y}: when it changes and 4 times a second) and its buttons
//   ({t:'k',c,d}: c one of P2 couch mode's own keys, d pressed or let go). The friend presses their usual keys (Space,
//   E, Q, R...) and this file turns them into couch mode's. The host checks everything (numbers between -1 and 1,
//   only couch mode's keys, only from the one guest who is Player 2) and drops the stick after a second without news.
// - the host's own keys stay the host's: while a friend is Player 2, couch mode's split of the keyboard (WASD for the
//   host, arrows for Player 2) is off, so the host plays exactly as in a normal game.
// - on the guest, the game's own touch buttons, its on-screen stick and a gamepad work too (court.js hands their
//   presses here, through hKey).
// - on Player 2's own screen their player moves at once, ahead of the host's updates (gp2Pred).
// Player 2 plays in season and exhibition games, not career mode or drills (couch mode's own rule). The CPU makes
// none of that team's coaching calls while a friend plays it (couch mode already does that for G.ctl2).
// rejoin.js (keeping the seat when a friend's connection drops) and social.js (chat, even out lag) are football's
// files: GP2, gp2Set, gp2Live, golP2UI, golP2Pill, golP2Extra, golP2St and gameTick are what they expect.
const GC=GOL_SPORT=='soccer'?{
 keys:{Space:'Slash',KeyE:'Period',KeyQ:'Comma',Tab:'Comma'},ok:['Slash','Period','Comma'],
 off:'WASD move · Space shoot · E pass · Q through ball',def:'WASD move · Space slide tackle · E tackle · Q switch player'}:{
 keys:{Space:'Slash',KeyE:'Period',KeyQ:'Comma',Tab:'Comma',KeyR:'Semicolon'},ok:['Slash','Period','Comma','Semicolon'],
 off:'WASD move · Space shoot (hold, let go at the top) · E pass · Q lob · R crossover',def:'WASD move · Space jump or block · E steal · Q switch player'};
const GP2={id:null,tok:null,hold:null,x:0,y:0,t:0,feed:0,mine:null,   // host: who plays, their stick, the game where we set it up
 me:0,act:0,who:null,whoName:'',k:{},down:{},sent:'',sentT:0,bar:''};   // guest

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
 if(G&&GP2.mine===G){G.meter2=null;if(G.ft)G.ft.meter2=null}GP2.mine=null}
// every frame on the host (court.js; rejoin.js wraps it for the seat it keeps when a friend drops)
function gameTick(){
 if(gp2Live()){const c=G.ctl2;if(!c||c.t!==1||!G.ent.includes(c)||c.off)G.ctl2=gp2Pick();GP2.mine=G}
 else if(GP2.mine&&(!GP2.id||GP2.mine!==G||!gp2On()))gp2Release()}
// Player 2's stick, in place of the arrow keys
{const _v=p2Vec;p2Vec=function(...a){
 if(!gp2Live())return _v.apply(this,a);
 if(performance.now()-GP2.t>1000)return null;const m=Math.hypot(GP2.x,GP2.y);return m>.2?[GP2.x/m,GP2.y/m]:null}}
// the host's own arrows and / . , ; are the host's again (couch mode would give them to Player 2)
{const _p=p2Key;p2Key=function(...a){if(gp2Live()&&!GP2.feed)return false;return _p.apply(this,a)}}
// ... and so are the host's moving and controls (couch mode would leave the host only WASD): couch mode is told
// there's no Player 2 while it works out the host's own player
const gp2Hide=(f,self,a)=>{const c=G.ctl2;G.ctl2=null;try{return f.apply(self,a)}finally{if(G)G.ctl2=c}};
// (the same for the host's keys: features couch mode switches off for both players, like passing with the arrows, are the
// host's again)
{const _k=hKey;hKey=function(...a){return gp2Live()&&G.ctl2&&!GP2.feed?gp2Hide(_k,this,a):_k.apply(this,a)}}
{const _m=moveVec;moveVec=function(...a){return gp2Live()&&G.ctl2?gp2Hide(_m,this,a):_m.apply(this,a)}}
{const _u=userControls;userControls=function(e,...a){return gp2Live()&&G.ctl2&&e!==G.ctl2?gp2Hide(_u,this,[e,...a]):_u.call(this,e,...a)}}
function golP2HostMsg(m,id){
 if(m.t=='p2'){
  if(m.on){if(!GP2.id||GP2.id==id)gp2Set(id);else netSend({t:'p2no',why:'Someone else is Player 2 right now.'},id)}
  else if(GP2.id==id)gp2Set(null);return}
 if(id!==GP2.id)return;   // only Player 2 steers
 if(m.t=='in'){const c=v=>{v=+v;return isFinite(v)?Math.max(-1,Math.min(1,v)):0};GP2.x=c(m.x);GP2.y=c(m.y);GP2.t=performance.now();return}
 if(m.t=='k'){const c=String(m.c);if(!GC.ok.includes(c)||!gp2Live()||G.paused||G.rp||!G.ctl2)return;
  GP2.feed=1;try{p2Key(c,!!m.d)}catch(e){console.error(e)}finally{GP2.feed=0}}}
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
 const me=m.p2==2?1:0;if(me!==GP2.me){GP2.me=me;GP2.k={};GP2.down={};document.body.classList.toggle('golp2',!!me);gp2Touch();golUI()}
 GP2.act=m.p2a?1:0;if('pw' in m){GP2.whoName=golTxt(String(m.pw||'').slice(0,16));GP2.who=m.pw?1:null;golUI()}}
const gp2Mine=()=>GOL.role=='guest'&&GP2.me;
function gp2Send(m){if(gp2Mine())netSend(m)}
// a button (a key, the game's touch buttons, a gamepad) -> couch mode's key, pressed or let go
function gp2Code(code,down){
 if(!gp2Mine())return;const c=GC.keys[code];if(!c)return;
 if(!!GP2.down[code]===!!down)return;GP2.down[code]=down?1:0;gp2Send({t:'k',c,d:down?1:0})}
// keys, handed over by court.js's golKeyFirst (before the guest's own game could see them)
function golP2Key(e){
 if(!gp2Mine())return;const c=e.code;
 if(e.type=='keyup'){GP2.k[c]=0;gp2Code(c,false);return}if(e.type!='keydown')return;
 GP2.k[c]=1;if(!e.repeat)gp2Code(c,true)}
addEventListener('blur',()=>{if(!gp2Mine())return;for(const c in GP2.down)if(GP2.down[c])gp2Code(c,false);GP2.k={}});
function gp2Stick(){
 const K=GP2.k;let x=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),y=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0);
 if(!x&&!y){const v=(typeof PADV!='undefined'&&PADV)||(typeof TOUCHV!='undefined'&&TOUCHV);if(v){x=v[0];y=v[1]}}   // gamepad, on-screen stick
 const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}return[Math.round(x*100)/100,Math.round(y*100)/100]}
// ---------- your own player moves at once (guest) ----------
// Everything on a guest's screen is shown 110 ms in the past, and the host only hears your stick half a ping later, so
// without help your player would answer your keys about 150-250 ms late. So, on your screen only, your player (the blue
// ring) is moved ahead: from the newest place the host sent, as far as your stick takes him at his top speed in the time
// the host is behind (the ping, plus how old that update is). Each frame he moves with your stick and is eased toward
// that spot, so a wrong guess (a collision, a steal) fades away instead of jumping. Nothing of this goes to the host,
// whose game is still the only real one. (Football's gp2Pred, for the court games.)
function gp2Pred(now){
 const dt=Math.min(.05,Math.max(0,(now-(GP2.pt||now))/1000));GP2.pt=now;
 const me=gp2Mine()&&GP2.act&&G&&G.ctl2&&!G.rp&&G.phase=='live'&&!G.paused&&G.ent?G.ctl2:null;let r=GP2.pr;
 const i=me?G.ent.indexOf(me):-1;
 if(i<0){   // not steering anyone: let a guess left over fade back over a moment
  if(r&&r.p&&G&&G.ent&&G.ent.includes(r.p)&&(r.fade=(r.fade||0)+dt)<.3){const k=Math.min(1,dt*10);r.x+=(r.p.x-r.x)*k;r.y+=(r.p.y-r.y)*k;gp2Put(r.p,r.x,r.y)}
  else GP2.pr=null;return}
 // the newest place the host sent (the queue holds what is not shown yet)
 let n=null;for(let j=GOL.q.length-1;j>=0;j--){const m=GOL.q[j];if(m.idle||m.gg!==GOL.cur.gg||m.eg!==GOL.cur.eg)break;if(m.pos){n=m;break}}
 const pos=n?n.pos:GOL.cur.pos,tm=n?n.tm:GOL.cur.tm;if(!pos||pos.length<i*4+4)return;
 const lead=Math.min(.45,((NET.rtt==null?100:NET.rtt)+Math.max(0,now-GOL.off-tm))/1000);
 if(!r||r.p!==me)r=GP2.pr={p:me,x:me.x,y:me.y};r.fade=0;
 // standing still to shoot (the meter is up), or in the air: the host's game moves him, not the stick
 const s=gp2Stick(),sm=Math.hypot(s[0],s[1]),busy=G.meter2&&G.meter2.e===me||(me.z||0)>.3||me.stun>0;
 let vx=+me.vx||0,vy=+me.vy||0;
 if(sm>.2&&!busy){let sp=8;try{sp=topSpd(me)}catch(e){}vx=s[0]/sm*sp;vy=s[1]/sm*sp;r.x+=vx*dt;r.y+=vy*dt}
 const tx=pos[i*4]+vx*lead,ty=pos[i*4+1]+vy*lead,dx=tx-r.x,dy=ty-r.y;
 if(busy||dx*dx+dy*dy>16){r.x=tx;r.y=ty}else{const k=Math.min(1,dt*6);r.x+=dx*k;r.y+=dy*k}
 gp2Put(me,r.x,r.y)}
// show a player somewhere else, the ball at his feet or in his hands going along
function gp2Put(p,x,y){
 const b=G.b,ox=x-p.x,oy=y-p.y;p.x=x;p.y=y;
 if(b&&(b.h===p||b.own===p)&&typeof b.x=='number'){b.x+=ox;b.y+=oy}}
// the game's own touch controls, for Player 2 on a phone or tablet (they press hKey, which court.js sends here)
function gp2Touch(){
 const t='ontouchstart' in window||navigator.maxTouchPoints>0;
 try{if(GP2.me&&t&&typeof touchSetup=='function')touchSetup();const el=$('tch');if(el)el.hidden=!(GP2.me&&t)}catch(e){}}
const gp2Off=()=>{const h=G&&G.b&&(G.b.h||G.b.own);return h?h.t===1:!!G&&G.poss===1};
const gp2Team=()=>{try{return R.t[G.tm[1]].n||R.t[G.tm[1]].ab}catch(e){return'the other team'}};
// the bar at the bottom while you play: who you are and your keys, a "just watch" button
function gp2Bar(){
 let el=$('gp2bar');if(!el){el=document.createElement('div');el.id='gp2bar';document.body.appendChild(el)}
 if(!gp2Mine()){if(GP2.bar){GP2.bar='';el.innerHTML='';el.style.display='none'}return}
 const off=gp2Off(),sig=JSON.stringify([GP2.act,off,G&&G.tm]);if(sig===GP2.bar)return;GP2.bar=sig;el.style.display='block';
 if(!GP2.act){el.innerHTML=`<div class="gp2h">You're Player 2. Waiting for ${golEsc(GOL.host)} to start a game (season or exhibition: Player 2 can't play in career mode).</div>`;return}
 el.innerHTML=`<div class="gp2h">You're ${golEsc(gp2Team())} (the blue ring) · ${off?'offense':'defense'}</div><div class="gp2k">${golEsc(off?GC.off:GC.def)}</div>`}
// the guest's loop: send the stick, keep the bar up to date
function gp2Frame(now){
 if(gp2Mine()){const s=gp2Stick(),j=s.join(',');if(j!==GP2.sent||now-GP2.sentT>250){GP2.sent=j;GP2.sentT=now;gp2Send({t:'in',x:s[0],y:s[1]})}}
 try{gp2Bar()}catch(e){console.error(e)}
 requestAnimationFrame(gp2Frame)}
requestAnimationFrame(gp2Frame);
// couch mode writes its keyboard hint ("Player 2: arrows ...") at the bottom of the court; online, it says who is
// Player 2, and on Player 2's own screen, their keys
{const _hd=hDraw;hDraw=function(...a){
 let txt=null;
 if(GOL.role=='host'&&gp2Live())txt=gp2Nm()+' plays '+gp2Team()+' online (the blue ring)';
 else if(GOL.role=='guest'&&G&&G.ctl2)txt=GP2.me?'You are the blue ring':(GP2.whoName||'Player 2')+' is the blue ring';
 if(txt==null||typeof CX=='undefined'||!CX)return _hd.apply(this,a);
 const own=Object.hasOwn(CX,'fillText'),ft=CX.fillText;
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
