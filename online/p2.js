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
//                  {t:'dec',k}            a coach's call (milestone 3, below): snap | to (timeout) | spike | kneel | punt | fg,
//                                         and the answers to a question the host's game asks Player 2: xp | two | deep | onside
//   host -> guests {t:'p2',id,name}       who is Player 2 now (id null: nobody)
//                  {t:'p2no',why}         the answer when the seat is taken
//                  in every 'st': p2 (2: you are Player 2, 1: someone else is), p2a (couch mode is on right now: not in
//                  career mode, a game is being played) and cl (the plays Player 2 can pick now, when that changes)
// The host trusts none of it beyond "this direction, this button, this play from the list, this call when the rules
// allow it". Only one guest plays.
// Milestone 3: Player 2 runs their own team. They snap the ball on offense (the host can't snap it for them), and make
// the calls the CPU used to make for that team: timeouts (offense or defense), spikes and kneels, 4th downs (punt,
// field goal, or snap it and go for it), extra point or two after a touchdown, and kick deep or onside when behind.
// Couch mode is switched on for the session only: the host's own setting for it is put back whenever settings are
// saved, and when Player 2 leaves.
const GP2={id:null,was:null,x:0,y:0,t:0,taps:{},thr:null,   // host: who plays, the host's own couch-mode setting, their stick
 who:null,whoName:'',me:0,act:0,calls:null,k:{},sent:'',sentT:0,bar:''};   // guest
const GP2_TAPS={juke:'u',hit:'o',t1:'6',t2:'7',t3:'8',t4:'9',t5:'0'};

// ---------- host ----------
// the host's settings that change while a friend plays (put back when they stop, and kept out of saved settings):
// couch mode on; "No waiting on defense" and "CPU two-minute spikes" off (both are only about a CPU offense, and the
// offense is Player 2's now: the real-time clock runs while they line up, as for the host's own offense)
const GP2_OPT={p2:1,rtdef:0,cpu2m:0};
function gp2Opt(on){
 if(on){if(!GP2.was){GP2.was={};for(const k in GP2_OPT)GP2.was[k]=Object.hasOwn(OPT,k)?{v:OPT[k]}:null}Object.assign(OPT,GP2_OPT);return}
 if(!GP2.was)return;for(const k in GP2.was){const w=GP2.was[k];if(w)OPT[k]=w.v;else delete OPT[k]}GP2.was=null}
function gp2Set(id){
 if(!id&&GP2.id&&G&&G.ch&&G.ch.k=='p2')gp2Answer(null);   // a question to Player 2 was open: the CPU answers it
 gp2Opt(!!id);
 if(id)GP2.tok=(GOL.guests.get(id)||{}).tok||null;   // their rejoin token: the seat waits for it if they drop (rejoin.js)
 GP2.id=id||null;GP2.x=GP2.y=0;
 const g=id&&GOL.guests.get(id);netSend({t:'p2',id:GP2.id,name:g?g.name:''});
 try{if(G&&P)ui()}catch(e){}golUI()}
// settings saved while a friend plays keep the host's own couch-mode choice
{const _os=optSave;optSave=function(...a){if(!GP2.was||GOL.role!='host')return _os.apply(this,a);
 gp2Opt(false);try{return _os.apply(this,a)}finally{gp2Opt(true)}}}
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
  if(G.poss=='C'){G.p2off=n;applyPlay(n)}else{G.p2def=n;applyDef(n)}ui();return}
 if(m.t=='dec'){const k=String(m.k);if(GP2_DEC.has(k))gp2Dec(k)}}
function golP2Left(id){if(GP2.id&&(id==null||id==GP2.id))gp2Set(null)}
// ---------- milestone 3: Player 2 runs their own team (host) ----------
// gp2Live: a friend is Player 2 and couch mode is running a game right now
const gp2Live=()=>GOL.role=='host'&&!!GP2.id&&p2on();
const gp2Nm=()=>((GOL.guests.get(GP2.id)||{}).name)||'Player 2';
const GP2_DEC=new Set(['snap','to','spike','kneel','punt','fg','xp','two','deep','onside']);
const GP2_ASK_MS=20000;   // a question to Player 2 the CPU answers if nobody does
// The CPU's own calls for its team are switched off while a friend runs it: no CPU kneels or spikes (cpuClockPre, and
// the "CPU two-minute spikes" feature, GP2_OPT), no CPU 4th-down decisions, no CPU timeouts.
{const f=cpuClockPre;cpuClockPre=function(...a){return gp2Live()?false:f.apply(this,a)}}
{const f=cpu4th;cpu4th=function(...a){return gp2Live()?false:f.apply(this,a)}}
{const f=cpuTimeouts;cpuTimeouts=function(...a){if(!gp2Live())return f.apply(this,a)}}
// questions for Player 2: extra point or two (xpFlow), and kick deep or onside when behind (startKick). Asked with
// G.ch={k:'p2',w,a}: that stops the snap and the host's play clock like the host's own questions do.
function gp2Ask(w,a){G.ch={k:'p2',w,a:a||null};G.phase='pre';G.run=false;GP2.askT=performance.now()+GP2_ASK_MS;
 G.msg=gp2Nm()+(w=='xp'?' scores! Extra point or go for 2?':' kicks off. Deep, or an onside kick?');ui()}
function gp2Answer(c){const ch=G&&G.ch;if(!ch||ch.k!='p2')return;G.ch=null;GP2.askT=0;
 if(ch.w=='xp'){if(c==null)c=cpuGoFor2()?'two':'xp';if(c=='two')chTwo();else doXP()}
 else if(ch.w=='ko'){if(c=='onside'){onside('C');G.msg=String(G.msg).replace(/by the CPU/,'by '+gp2Nm())}else{G.koOK=1;startKick(...(ch.a||['ko','C']))}}
 ui()}
{const f=xpFlow;xpFlow=function(...a){if(gp2Live()&&G.poss=='C')return gp2Ask('xp');return f.apply(this,a)}}
{const f=startKick;startKick=function(kind,kt,spot,...a){
 if(kind=='ko'&&kt=='C'&&gp2Live()&&!G.koOK&&!G.ch&&feat('fakes')&&G.sc[1]<G.sc[0])return gp2Ask('ko',[kind,kt,spot]);
 return f.call(this,kind,kt,spot,...a)}}
// Player 2 snaps their own offense: the host's Snap (button, Enter, a pad) does nothing then. A motion play's second
// snap (P.moDone), the play clock and the real-time clock still work as before.
{const f=snap;snap=function(...a){
 if(GOL.role=='host'&&G&&G.phase=='pre'&&P&&!P.moDone&&!GP2.snapping){
  if(typeof gp2HoldMsg=='function'&&gp2HoldMsg())return;   // waiting for Player 2 to reconnect (rejoin.js)
  if(gp2Live()&&G.poss=='C'&&!G.ch){G.msg=gp2Nm()+' snaps the ball. Pick your defense.';ui();return}}
 return f.apply(this,a)}}
// Player 2's calls, checked against the rules of the moment (as the host's own buttons are)
function gp2Dec(k){
 if(!gp2Live()||!G||!P||G.rp||G.paused||!$('modal').hidden)return;
 const ch=G.ch;
 if(ch&&ch.k=='p2'){if((ch.w=='xp'&&(k=='xp'||k=='two'))||(ch.w=='ko'&&(k=='deep'||k=='onside')))gp2Answer(k);return}
 if(G.phase!='pre'||ch||(typeof GP2.hold=='object'&&GP2.hold))return;
 const off=G.poss=='C',nm=gp2Nm(),fresh=!P.moDone;
 if(k=='snap'&&off){P.rtGo=1;GP2.snapping=1;try{snap()}finally{GP2.snapping=0}}
 else if(k=='to'){if(callTO(1)){G.msg=nm+' called a timeout. The clock is stopped.';if(P)P.pcl=null}}
 else if(k=='spike'&&off&&fresh&&G.run&&G.down<4){spike2();G.msg=G.msg.replace(/^CPU spikes the ball/,nm+' spikes the ball')}
 else if(k=='kneel'&&off&&fresh){kneel();G.msg=G.msg.replace(/^Kneel/,nm+' kneels')}
 else if((k=='punt'||k=='fg')&&off&&fresh&&G.down==4){if(k=='punt')doPunt();else doFG()}
 else return;
 ui()}
// the host's own bar while Player 2 decides: no buttons that would answer for them
{const f=ui;ui=function(...a){const r=f.apply(this,a);try{gp2HostUI()}catch(e){console.error(e)}return r}}
function gp2HostUI(){
 if(GOL.role!='host'||!G||!P)return;const ch=G.ch,sn=$('snap');
 if(ch&&ch.k=='p2'){const pl=$('plays');if(pl)pl.innerHTML=`<span class="p2l">Waiting for ${golEsc(gp2Nm())}: ${ch.w=='xp'?'extra point or go for 2':'kick deep or onside'}...</span>`;
  if($('hint'))$('hint').textContent=G.msg;return}
 if(!sn)return;const wait=gp2Live()&&G.phase=='pre'&&G.poss=='C';
 if(wait){sn.textContent=gp2Nm().slice(0,12)+' snaps';sn.disabled=true;GP2.sdis=1}else if(GP2.sdis){GP2.sdis=0;sn.disabled=false;if(/ snaps$/.test(sn.textContent))sn.textContent='Snap'}}
// nobody answered a question in time: the CPU answers it (checked in gp2Frame)
function gp2AskTick(now){if(GP2.askT&&now>GP2.askT&&G&&G.ch&&G.ch.k=='p2'&&$('modal').hidden)gp2Answer(null);if(!(G&&G.ch&&G.ch.k=='p2'))GP2.askT=0}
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
 if(k=='enter'||k=='y'){const d=k=='y'?'to':'snap';if(gp2Btns().some(b=>b[0]==d))gp2Send({t:'dec',k:d});return}   // Enter snaps, Y timeout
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
// the calls Player 2 can make right now: [what goes to the host, the button's text]. Worked out from the guest's copy
// of G (the host checks each one again).
function gp2Btns(){
 const o=[];if(!gp2Mine()||!GP2.act||!G||!P)return o;const ch=G.ch;
 if(ch&&ch.k=='p2'){if(ch.w=='xp')o.push(['xp','Kick the extra point'],['two','Go for 2']);else if(ch.w=='ko')o.push(['deep','Kick it deep'],['onside','Onside kick']);return o}
 if(G.phase!='pre'||ch)return o;const off=G.poss=='C';
 if(off)o.push(['snap','Snap (Enter)']);
 if(off&&G.down==4){let fd='';try{fd=' ('+fgDist()+' yd)'}catch(e){}o.push(['punt','Punt'],['fg','Field goal'+fd])}
 if(G.run&&Array.isArray(G.to)&&G.to[1]>0)o.push(['to',`Timeout (${G.to[1]} left, Y)`]);
 if(off&&G.run&&G.down<4)o.push(['spike','Spike']);
 if(off&&(G.q>=4||(G.q==2&&G.clk<=120)))o.push(['kneel','Kneel']);
 return o}
const gp2DecHTML=b=>b.map(([k,t])=>`<button data-k="${k}" class="${k=='snap'?'gp2go':''}">${golEsc(t)}</button>`).join('');
// the bar at the bottom while you play: your play calls and coach's calls before the snap, buttons for touch screens
// during the play
function gp2Bar(){
 let el=$('gp2bar');if(!el){el=document.createElement('div');el.id='gp2bar';document.body.appendChild(el)}
 if(!gp2Mine()){if(GP2.bar){GP2.bar='';el.innerHTML='';el.style.display='none'}return}
 if(!GP2.act&&typeof golLobbyBar=='function'&&golLobbyBar(el))return;   // between games: the lobby (lobby.js)
 const pre=G&&G.phase=='pre',off=G&&G.poss=='C',c=GP2.calls,d=gp2Btns(),ch=G&&G.ch&&G.ch.k=='p2'?G.ch:null;
 const sig=JSON.stringify([GP2.act,pre,off,c,G&&G.phase=='play',d,ch&&ch.w,G&&G.opp&&G.opp.n]);if(sig===GP2.bar)return;GP2.bar=sig;el.style.display='block';
 const wire=()=>{el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>gp2Send({t:'call',n:b.dataset.c}));
  el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>gp2Send({t:'dec',k:b.dataset.k}))};
 if(!GP2.act){el.innerHTML=`<div class="gp2h">You're Player 2. Waiting for ${golEsc(GOL.host)} to start a game (exhibition or season: Player 2 can't play in career mode).</div>`;return}
 const tm=(G&&G.opp&&G.opp.n)||'CPU team';   // Player 2 is always the CPU team (its colours change with the matchup)
 if(ch){el.innerHTML=`<div class="gp2h">${ch.w=='xp'?'Touchdown! Kick the extra point, or go for 2?':'You kick off, and you are behind: kick it deep, or try an onside kick?'} (the CPU picks in 20 seconds)</div><div class="gp2p gp2t">${gp2DecHTML(d)}</div>`;wire();return}
 const hint=off?'WASD move · 1-5 throw to that receiver · Space juke':'WASD move · F hit stick · Space juke';
 if(pre&&c){el.innerHTML=`<div class="gp2h">${golEsc(tm)} ${c.side} · pick a play (or press 1-9)${off?', then snap it (Enter)':`, ${golEsc(GOL.host)} snaps the ball`}${off&&G.down==4?' · 4th down: punt, kick, or snap it and go for it':''}</div><div class="gp2p gp2pl">`+
  c.n.map(n=>`<button data-c="${golEsc(n)}" class="${n==c.cur?'on':''}">${golEsc(n)}</button>`).join('')+'</div>'+(d.length?`<div class="gp2p gp2d">${gp2DecHTML(d)}</div>`:'');
  wire();return}
 el.innerHTML=`<div class="gp2h">You're the ${golEsc(tm)} ${off?'offense':'defense'} · ${hint}</div><div class="gp2p gp2t">`+
  (off?[1,2,3,4,5].map(i=>`<button data-t="t${i}">${i}</button>`).join('')+'<button data-t="juke">Juke</button>':'<button data-t="hit">Hit stick</button><button data-t="juke">Juke</button>')+'</div>';
 el.querySelectorAll('[data-t]').forEach(b=>b.onpointerdown=e=>{e.preventDefault();gp2Send({t:'tap',k:b.dataset.t})})}
// the guest's loop: send the stick, keep the bar up to date
function gp2Frame(now){
 if(GOL.role=='host'){gp2Hold(now);try{gp2AskTick(now)}catch(e){console.error(e)}}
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
  row.innerHTML=`<span>${golEsc(n)} is Player 2 (${golEsc((G&&G.opp&&G.opp.n)||'the CPU team')}).${G&&G.live&&CAR()?' Player 2 plays in season, exhibition and friendly games, not career.':''}</span><button id="gp2x">Make them watch</button>`;
  el.appendChild(row);$('gp2x').onclick=()=>gp2Set(null);return}
 if(GOL.role=='guest'){
  if(GP2.me){row.innerHTML='<span>You are Player 2.</span><button id="gp2x">Just watch</button>';el.appendChild(row);$('gp2x').onclick=()=>netSend({t:'p2',on:0});return}
  if(GP2.who){row.textContent=GP2.whoName+' is Player 2.';el.appendChild(row);return}
  row.innerHTML='<button id="gp2j" class="golbig">Play as Player 2</button>';el.appendChild(row);$('gp2j').onclick=()=>netSend({t:'p2',on:1})}}
