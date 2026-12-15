'use strict';
// Gridiron Lab online, milestone 2: a friend plays (online/football.html, after watch.js).
//
// A guest who is watching can press "Play as Player 2". The host's game then runs its own 2-player couch mode
// (field2.js: Player 2 is the CPU team. On offense they steer the QB and the ball carrier and throw to receivers 1-5;
// on defense they steer the defender nearest the ball and can hit stick; before the snap they pick the play) and this
// file feeds the guest's input into it in place of the second player's keys (I J K L, U, O, 6-0):
//   guest -> host  {t:'p2',on}            ask to be Player 2 (on:1) or go back to watching (on:0)
//                  {t:'in',x,y}           where the stick points (-1..1), sent when it changes and 4 times a second
//                  {t:'tap',k}            juke | hit | t1..t5 (throw to receiver 1-5)
//                  {t:'call',n}           pick a play before the snap
//   host -> guests {t:'p2',id,name}       who is Player 2 now (id null: nobody)
//                  {t:'p2no',why}         the answer when the seat is taken
//                  in every 'st': p2 (2: you are Player 2, 1: someone else is), p2a (couch mode is on right now: not in
//                  career mode, a game is being played) and cl (the plays Player 2 can pick now, when that changes)
// The host trusts none of it beyond "this direction, this button, this play from the list". Only one guest plays.
// Couch mode is switched on for the session only: the host's own setting for it is put back whenever settings are
// saved, and when Player 2 leaves.
const GP2={id:null,was:undefined,x:0,y:0,t:0,taps:{},thr:null,   // host: who plays, the host's own couch-mode setting, their stick
 who:null,whoName:'',me:0,act:0,calls:null,k:{},sent:'',sentT:0,bar:''};   // guest
const GP2_TAPS={juke:'u',hit:'o',t1:'6',t2:'7',t3:'8',t4:'9',t5:'0'};

// ---------- host ----------
function gp2Set(id){
 if(id&&!GP2.id)GP2.was=OPT.p2;
 if(id)OPT.p2=1;else if(GP2.id){if(GP2.was===undefined)delete OPT.p2;else OPT.p2=GP2.was}
 GP2.id=id||null;GP2.x=GP2.y=0;
 const g=id&&GOL.guests.get(id);netSend({t:'p2',id:GP2.id,name:g?g.name:''});
 try{if(G&&P)ui()}catch(e){}golUI()}
// settings saved while a friend plays keep the host's own couch-mode choice
{const _os=optSave;optSave=function(...a){if(!GP2.id||GOL.role!='host')return _os.apply(this,a);const v=OPT.p2;
 if(GP2.was===undefined)delete OPT.p2;else OPT.p2=GP2.was;try{return _os.apply(this,a)}finally{OPT.p2=v}}}
// Player 2's stick: the guest's, while one is playing (any direction, not only the 8 of I J K L)
{const _in=p2in;p2in=function(){
 if(GP2.id&&performance.now()-GP2.t<1000){const m=Math.hypot(GP2.x,GP2.y);if(m>.2)return[GP2.x/m,GP2.y/m,true]}
 return _in()}}
// a button press from the guest: hold Player 2's key for a moment, as a quick tap would. A throw is held longer, as if
// the key were held down: with "QBs look before throwing" on, the CPU team's QB (Player 2's) must look at the receiver
// for about a third of a second first, and the first press only turns his eyes. Couch mode takes the key back (sets it
// to 0) each time it uses it, so gp2Hold puts it back every frame until the ball is gone or the time is up.
function gp2Tap(k){
 if('67890'.includes(k)){GP2.thr={k,until:performance.now()+1500};keys[k]=1;return}
 keys[k]=1;clearTimeout(GP2.taps[k]);GP2.taps[k]=setTimeout(()=>{keys[k]=0},150)}
function gp2Hold(now){const t=GP2.thr;if(!t)return;
 if(now<t.until&&GP2.id&&P&&P.b&&P.b.st=='qb'&&G.phase=='play')keys[t.k]=1;else{keys[t.k]=0;GP2.thr=null}}
// the plays Player 2 may pick right now (the same lists as the P2 buttons in field2.js)
function gp2Calls(){
 if(!GP2.id||!G||!P||G.phase!='pre'||G.ch||!p2on())return null;const u=G.poss=='U';
 return{side:u?'defense':'offense',n:Object.keys(u?DALL():allP()),cur:u?P.dpn:P.name}}
function golP2HostMsg(m,id){
 if(m.t=='p2'){
  if(m.on){if(!GP2.id||GP2.id==id)gp2Set(id);else netSend({t:'p2no',why:'Someone else is Player 2 right now.'},id)}
  else if(GP2.id==id)gp2Set(null);return}
 if(id!==GP2.id)return;   // only Player 2 steers
 if(m.t=='in'){const c=v=>{v=+v;return isFinite(v)?Math.max(-1,Math.min(1,v)):0};GP2.x=c(m.x);GP2.y=c(m.y);GP2.t=performance.now();return}
 if(m.t=='tap'){const k=Object.hasOwn(GP2_TAPS,m.k)&&GP2_TAPS[m.k];if(k)gp2Tap(k);return}   // (not __proto__ & co.)
 if(m.t=='call'){const c=gp2Calls(),n=String(m.n);if(!c||!c.n.includes(n))return;
  if(G.poss=='C'){G.p2off=n;applyPlay(n)}else{G.p2def=n;applyDef(n)}ui()}}
function golP2Left(id){if(GP2.id&&(id==null||id==GP2.id))gp2Set(null)}
// extra values in each update to a guest (see the top)
function golP2Extra(id,g){
 const o={p2:GP2.id?(GP2.id==id?2:1):0,p2a:GP2.id&&p2on()?1:0};
 if(GP2.id==id){const c=gp2Calls(),cj=JSON.stringify(c);if(cj!==g.cl){g.cl=cj;o.cl=c||0}}else g.cl=null;
 return o}

// ---------- guest ----------
function golP2GuestMsg(m){
 if(m.t=='p2'){GP2.who=m.id;GP2.whoName=String(m.name||'');golUI();return}
 if(m.t=='p2no'){golStatus(String(m.why||'That seat is taken.'),'bad');return}}
function golP2St(m){
 const me=m.p2==2?1:0;if(me!==GP2.me){GP2.me=me;GP2.k={};document.body.classList.toggle('golp2',!!me);golUI()}
 GP2.act=m.p2a?1:0;if('cl' in m)GP2.calls=m.cl?golClean(m.cl):null}
const gp2Mine=()=>GOL.role=='guest'&&GP2.me;
function gp2Send(m){if(gp2Mine())netSend(m)}
// keys, handed over by watch.js's golKeyFirst (before the guest's own game could see them)
const GP2_KEYS={' ':'juke',q:'juke',e:'juke',f:'hit'};
function golP2Key(e){
 if(!gp2Mine())return;const k=e.key.toLowerCase();
 if(e.type=='keyup'){GP2.k[k]=0;return}if(e.type!='keydown')return;
 GP2.k[k]=1;if(e.repeat)return;
 if(Object.hasOwn(GP2_KEYS,k))gp2Send({t:'tap',k:GP2_KEYS[k]});
 else if(/^[1-9]$/.test(k)){
  if(GP2.calls&&G&&G.phase=='pre'){const n=GP2.calls.n[+k-1];if(n)gp2Send({t:'call',n})}
  else if(+k<=5)gp2Send({t:'tap',k:'t'+k})}}
addEventListener('blur',()=>{GP2.k={}});
function gp2Stick(){
 const K=GP2.k;let x=(K.d||K.arrowright?1:0)-(K.a||K.arrowleft?1:0),y=(K.s||K.arrowdown?1:0)-(K.w||K.arrowup?1:0);
 if(!x&&!y&&typeof joy!='undefined'&&joy){x=joy[0];y=joy[1]}   // the game's on-screen stick (phones and tablets)
 const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}return[Math.round(x*100)/100,Math.round(y*100)/100]}
// who Player 2 steers right now (as couch mode picks it), for the ring
function gp2Who(){
 const b=P&&P.b;if(!b||!G||!P.off)return null;
 if(b.st=='carry'&&b.c&&b.c.t=='C')return b.c;
 if(G.poss=='C')return b.st=='qb'||b.st=='pre'?P.off[0]:null;
 if(G.phase!='play'||P.over)return null;const t=b.st=='carry'&&b.c?b.c:b;
 return P.def.filter(p=>!p.gone&&!p.fall).reduce((a,p)=>!a||dist(p,t)<dist(a,t)?p:a,null)}
// ---------- your own player moves at once (guest) ----------
// Everything on a guest's screen is shown 110 ms in the past, and the host only hears your stick half a ping later, so
// without help your player would answer your keys about 150 ms late. So, on your screen only, your player is moved
// ahead: from the newest place the host sent, as far as your stick (or, with no stick, his own speed) takes him in the
// time the host is behind (the ping, plus how old that update is), the way couch mode moves him (mv in game.js: turn
// at his turn rate, slower while turning). Each frame he moves with your stick and is eased toward that spot, so a
// wrong guess (a tackle, a collision) fades away instead of jumping. Nothing of this goes back to the host: the host's
// game is still the only real one, and replays record what the host sent.
function gp2Pred(now){
 const dt=Math.min(.05,Math.max(0,(now-(GP2.pt||now))/1000));GP2.pt=now;
 const b=P&&P.b,me=gp2Mine()&&GP2.act&&G&&G.phase=='play'&&P&&P.off&&!P.over?gp2Who():null;let r=GP2.pr;
 if(!me||me.fall||me.gone||!(me.spd>0)){   // not steering anyone: let a guess left over fade back over a moment
  if(r&&r.p&&(r.fade=(r.fade||0)+dt)<.35&&!r.p.fall){const k=Math.min(1,dt*10);r.x+=(r.p.x-r.x)*k;r.y+=(r.p.y-r.y)*k;gp2Put(r.p,r.x,r.y,null)}
  else GP2.pr=null;return}
 const pl=[...P.off,...P.def],i=pl.indexOf(me);if(i<0)return;
 // the newest place the host sent (the queue holds what is not shown yet)
 let n=null;for(let j=GOL.q.length-1;j>=0;j--){const m=GOL.q[j];if(m.gg!==GOL.cur.gg||m.pg!==GOL.cur.pg)break;if(m.pos){n=m;break}}
 const pos=n?n.pos:GOL.cur.pos,tm=n?n.tm:GOL.cur.tm;if(!pos||pos.length<i*3+3)return;
 const lead=Math.min(.45,((NET.rtt==null?100:NET.rtt)+Math.max(0,now-GOL.off-tm))/1000);
 if(!r||r.p!==me)r=GP2.pr={p:me,x:me.x,y:me.y,fa:me.fa||0};r.fade=0;
 const s=gp2Stick(),sm=Math.hypot(s[0],s[1]);
 let vx=+me.vx||0,vy=+me.vy||0;
 if(sm>.2){let sp=me.spd;try{if(typeof moveSpd=='function')sp*=moveSpd(me)}catch(e){}
  const want=Math.atan2(s[1],s[0]);let df=want-r.fa;df=Math.atan2(Math.sin(df),Math.cos(df));
  const ap=Math.min(Math.abs(df),(me.tr||8)*dt);r.fa+=Math.sign(df)*ap;sp*=Math.min(1,Math.max(.2,Math.cos(Math.abs(df)-ap)));
  vx=Math.cos(r.fa)*sp;vy=Math.sin(r.fa)*sp;r.x+=vx*dt;r.y+=vy*dt}
 else r.fa=me.fa||0;
 const tx=pos[i*3]+vx*lead,ty=pos[i*3+1]+vy*lead,dx=tx-r.x,dy=ty-r.y;
 if(dx*dx+dy*dy>16){r.x=tx;r.y=ty}else{const k=Math.min(1,dt*6);r.x+=dx*k;r.y+=dy*k}
 gp2Put(me,r.x,r.y,sm>.2?r.fa:null)}
// show a player somewhere else, the ball in his hands going along
function gp2Put(p,x,y,fa){
 const b=P&&P.b,ox=x-p.x,oy=y-p.y;p.x=x;p.y=y;if(fa!=null)p.fa=fa;
 if(b&&((b.st=='carry'&&b.c===p)||(b.st=='qb'&&p===P.off[0]))){b.x+=ox;b.y+=oy}}
// drawn over the game on the guest: a ring on your player, numbers over your receivers while your QB has the ball
{const _d=draw;draw=function(...a){const r=_d.apply(this,a);try{if(gp2Mine()&&GP2.act)gp2Draw()}catch(e){}return r}}
function gp2Draw(){
 if(typeof P2!='function'||!P||!P.off)return;const ks=typeof KS=='number'?KS:1;X.save();X.setTransform(ks,0,0,ks,0,0);
 X.textAlign='center';X.font='bold 12px sans-serif';
 const me=gp2Who();
 if(me){const s=P2(me.x,me.y),k=typeof scY=='function'?scY(me.y):1;
  X.strokeStyle='#f87171';X.lineWidth=3;X.beginPath();X.ellipse(s[0],s[1],1.6*S*k,1.6*(typeof KY=='number'?KY:S),0,0,7);X.stroke();
  const t=P2(me.x,me.y,3.4);X.fillStyle='#000a';X.fillRect(t[0]-15,t[1]-11,30,15);X.fillStyle='#fca5a5';X.fillText('YOU',t[0],t[1])}
 if(G.poss=='C'&&G.phase=='play'&&P.b&&P.b.st=='qb')for(let i=1;i<=5;i++){const r=P.off[i];if(!r)continue;const t=P2(r.x,r.y,3.4);
  X.fillStyle='#f87171';X.beginPath();X.arc(t[0],t[1]-4,9,0,7);X.fill();X.fillStyle='#fff';X.fillText(i,t[0],t[1])}
 X.restore()}
// the bar at the bottom while you play: your play calls before the snap, buttons for touch screens during the play
function gp2Bar(){
 let el=$('gp2bar');if(!el){el=document.createElement('div');el.id='gp2bar';document.body.appendChild(el)}
 if(!gp2Mine()){if(GP2.bar){GP2.bar='';el.innerHTML='';el.style.display='none'}return}
 const pre=G&&G.phase=='pre',off=G&&G.poss=='C',c=GP2.calls;
 const sig=JSON.stringify([GP2.act,pre,off,c,G&&G.phase=='play']);if(sig===GP2.bar)return;GP2.bar=sig;el.style.display='block';
 if(!GP2.act){el.innerHTML=`<div class="gp2h">You're Player 2. Waiting for ${golEsc(GOL.host)} to start a game (exhibition or season: Player 2 can't play in career mode).</div>`;return}
 const tm=(G&&G.opp&&G.opp.n)||'CPU team';   // Player 2 is always the CPU team (its colours change with the matchup)
 const hint=off?'WASD move · 1-5 throw to that receiver · Space juke':'WASD move · F hit stick · Space juke';
 if(pre&&c){el.innerHTML=`<div class="gp2h">${golEsc(tm)} ${c.side} · pick a play (or press 1-9), ${golEsc(GOL.host)} snaps the ball</div><div class="gp2p">`+
  c.n.map(n=>`<button data-c="${golEsc(n)}" class="${n==c.cur?'on':''}">${golEsc(n)}</button>`).join('')+'</div>';
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>gp2Send({t:'call',n:b.dataset.c}));return}
 el.innerHTML=`<div class="gp2h">You're the ${golEsc(tm)} ${off?'offense':'defense'} · ${hint}</div><div class="gp2p gp2t">`+
  (off?[1,2,3,4,5].map(i=>`<button data-t="t${i}">${i}</button>`).join('')+'<button data-t="juke">Juke</button>':'<button data-t="hit">Hit stick</button><button data-t="juke">Juke</button>')+'</div>';
 el.querySelectorAll('[data-t]').forEach(b=>b.onpointerdown=e=>{e.preventDefault();gp2Send({t:'tap',k:b.dataset.t})})}
// the guest's loop: send the stick, keep the bar up to date
function gp2Frame(now){
 if(GOL.role=='host')gp2Hold(now);
 if(gp2Mine()){const s=gp2Stick(),j=s.join(',');if(j!==GP2.sent||now-GP2.sentT>250){GP2.sent=j;GP2.sentT=now;gp2Send({t:'in',x:s[0],y:s[1]})}}
 try{gp2Bar()}catch(e){console.error(e)}
 requestAnimationFrame(gp2Frame)}
requestAnimationFrame(gp2Frame);

// ---------- the panel: what watch.js's golUI shows about Player 2 ----------
function golP2Pill(){
 if(GOL.role=='host')return GP2.id?` · ${golEsc((GOL.guests.get(GP2.id)||{}).name||'')} is Player 2`:'';
 if(GOL.role=='guest')return GP2.me?' (you are Player 2)':'';return''}
function golP2UI(el){
 const row=document.createElement('div');row.className='golrow golsub';
 if(GOL.role=='host'){
  if(!GP2.id){row.textContent='Friends can press "Play as Player 2" to take the other team.';el.appendChild(row);return}
  const n=(GOL.guests.get(GP2.id)||{}).name||'';
  row.innerHTML=`<span>${golEsc(n)} is Player 2 (${golEsc((G&&G.opp&&G.opp.n)||'the CPU team')}).${p2on()?'':' Player 2 plays in exhibition and season games, not career.'}</span><button id="gp2x">Make them watch</button>`;
  el.appendChild(row);$('gp2x').onclick=()=>gp2Set(null);return}
 if(GOL.role=='guest'){
  if(GP2.me){row.innerHTML='<span>You are Player 2.</span><button id="gp2x">Just watch</button>';el.appendChild(row);$('gp2x').onclick=()=>netSend({t:'p2',on:0});return}
  if(GP2.who){row.textContent=GP2.whoName+' is Player 2.';el.appendChild(row);return}
  row.innerHTML='<button id="gp2j" class="golbig">Play as Player 2</button>';el.appendChild(row);$('gp2j').onclick=()=>netSend({t:'p2',on:1})}}
