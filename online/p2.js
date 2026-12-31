'use strict';
// Gridiron Lab online: a friend plays (online/football.html, after watch.js).
//
// A guest who is watching can press "Play as Player 2" and take the other team. The host's game then runs its own
// 2-player couch mode (field2.js: Player 2 has the CPU team), so the CPU stops playing for that team, and Player 2
// gets the whole normal game on their own screen: their playbook, their team as "you". This file has the seat (who is
// Player 2), the questions the game asks them, the CPU's calls that are switched off, and their own player moving at
// once on their screen. p2view.js builds that screen and carries out what they do in the host's game.
//   guest -> host  {t:'p2',on}            ask to be Player 2 (on:1) or go back to watching (on:0)
//                  {t:'in',x,y,h}         where the stick points (-1..1, as Player 2 sees it: x 1 is where their own
//                                         offense goes) and whether they hold on to the ball (h), sent when it changes and
//                                         4 times a second
//                  the rest is what the game's own buttons and keys do, sent to the host (gvMsg in p2view.js):
//                  {t:'snap'}  {t:'play',n} a play or defense by name  {t:'btn',d} a button's data-  {t:'key',k} a key
//                  {t:'throw',x,y}  {t:'aim',x,y}  {t:'hot',i} hot route  {t:'cd',i} the defender to control
//                  {t:'half',k} what they picked at halftime, or as their game plan
//                  {t:'rpo'} pull it  {t:'fc'} fair catch  {t:'ktap',ph,v} the kick meter (ph: pow | acc, v: what it showed)
//   host -> guests {t:'p2',id,name}       who is Player 2 now (id null: nobody)
//                  {t:'half',w}         pick an adjustment (w: 'half' or 'plan'; none: too late, the pick is made)
//                  {t:'p2no',why}         the answer when the seat is taken
//                  in every 'st': p2 (2: you are Player 2, 1: someone else is) and p2a (couch mode is on right now: not in
//                  career mode, a game is being played)
// The host trusts none of it: a play must be in the playbook, a call must be allowed at that moment. Only one guest plays.
// Player 2 runs their own team. They snap the ball on offense (the host can't snap it for them), and make the calls the
// CPU used to make for that team: timeouts, spikes and kneels, 4th downs, extra point or two after a touchdown, kick deep
// or onside when behind, and penalties.
// Couch mode is switched on for the session only: the host's own setting for it is put back whenever settings are
// saved, and when Player 2 leaves.
const GP2={id:null,was:null,x:0,y:0,t:0,sh:0,   // host: who plays, the host's own couch-mode setting, their stick
 who:null,whoName:'',me:0,act:0,sent:'',sentT:0,bar:''};   // guest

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
 GP2.id=id||null;GP2.x=GP2.y=GP2.sh=0;
 const g=id&&GOL.guests.get(id);netSend({t:'p2',id:GP2.id,name:g?g.name:''});
 try{if(G&&P)ui()}catch(e){}golUI()}
// settings saved while a friend plays keep the host's own couch-mode choice
{const _os=optSave;optSave=function(...a){if(!GP2.was||GOL.role!='host')return _os.apply(this,a);
 gp2Opt(false);try{return _os.apply(this,a)}finally{gp2Opt(true)}}}
// couch mode's second set of keys (I J K L) on the host's keyboard does nothing while a friend plays
{const _in=p2in;p2in=function(){return GP2.id?[0,0,false]:_in()}}
function golP2HostMsg(m,id){
 if(m.t=='p2'){
  if(m.on){if(!GP2.id||GP2.id==id)gp2Set(id);else netSend({t:'p2no',why:'Someone else is Player 2 right now.'},id)}
  else if(GP2.id==id)gp2Set(null);return}
 if(id!==GP2.id)return;   // only Player 2 steers
 if(m.t=='in'){const c=v=>{v=+v;return isFinite(v)?Math.max(-1,Math.min(1,v)):0};GP2.x=c(m.x);GP2.y=c(m.y);GP2.sh=m.h?1:0;GP2.t=performance.now();return}
 if(m.t=='half')return gvHalf(m.k);   // their halftime adjustment or game plan (p2view.js)
 if(m.t=='pz')return gvPz(m.on);   // their menu is open: the game waits (p2view.js)
 // while the host has a menu or a replay open, or waits for a dropped connection, nothing happens in the game
 if(!gp2Live()||!G||!P||!P.off||G.rp||G.paused||GP2.hold||!$('modal').hidden)return;
 gvMsg(m)}
function golP2Left(id){if(GP2.id&&(id==null||id==GP2.id))gp2Set(null)}
// ---------- Player 2 runs their own team (host) ----------
// gp2Live: a friend is Player 2 and couch mode is running a game right now
const gp2Live=()=>GOL.role=='host'&&!!GP2.id&&p2on();
const gp2Nm=()=>((GOL.guests.get(GP2.id)||{}).name)||'Player 2';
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
function gp2Answer(c){const ch=G&&G.ch;if(!ch||ch.k!='p2')return;const cpu=c==null;G.ch=null;GP2.askT=0;
 if(ch.w=='xp'){if(c==null)c=cpuGoFor2()?'two':'xp';if(cpu||c=='two'){if(c=='two')chTwo();else doXP()}else gvKick(()=>doXP())}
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
 if(gp2Live()&&!GV.as&&G.poss=='C'&&P&&P.off)return gvOffSnap(()=>f.apply(this,a));   // from their side, like all they do
 return f.apply(this,a)}}
// the number keys pick plays 6 to 9 too, as on Player 2's page (in couch mode they are the second player's: desk.js)
{const f=hit;hit=function(k,...a){
 if(/^[6-9]$/.test(k)&&gp2Live()&&$('modal').hidden&&G.phase=='pre'&&!G.ch&&canCall()){const u=G.poss=='U',n=pbOrder(u)[+k-1];if(n)pickPlay(n,u);return}
 return f.call(this,k,...a)}}
// the host's own bar while Player 2 decides: no buttons that would answer for them
{const f=ui;ui=function(...a){const r=f.apply(this,a);try{gp2HostUI()}catch(e){console.error(e)}return r}}
function gp2HostUI(){
 if(GOL.role!='host'||!G||!P)return;const ch=G.ch,sn=$('snap');
 if(ch&&ch.k=='p2'){const pl=$('plays');if(pl)pl.innerHTML=`<span class="p2l">Waiting for ${golEsc(gp2Nm())}: ${ch.w=='xp'?'extra point or go for 2':'kick deep or onside'}...</span>`;
  if($('hint'))$('hint').textContent=G.msg;return}
 // couch mode's buttons for a second player on this keyboard: Player 2 has their own screen, and what they call is theirs
 if(GP2.id)document.querySelectorAll('#plays .p2l,#plays [data-p2]').forEach(e=>e.remove());
 if(G.phase=='pen'&&G.penQ&&G.penQ.p2){$('plays').innerHTML=`<span class="p2l">Waiting for ${golEsc(gp2Nm())} to accept or decline...</span>`;return}
 if(!sn)return;const wait=gp2Live()&&G.phase=='pre'&&G.poss=='C';
 if(wait){sn.textContent=gp2Nm().slice(0,12)+' snaps';sn.disabled=true;GP2.sdis=1}else if(GP2.sdis){GP2.sdis=0;sn.disabled=false;if(/ snaps$/.test(sn.textContent))sn.textContent='Snap'}}
// nobody answered a question in time: the CPU answers it (checked in gp2Frame)
function gp2AskTick(now){
 const q=G&&(G.ch&&G.ch.k=='p2'?1:G.phase=='pen'&&G.penQ&&G.penQ.p2?2:0);
 if(GP2.askT&&now>GP2.askT&&q&&$('modal').hidden){if(q==1)gp2Answer(null);else gvPen(null)}if(!q)GP2.askT=0}
// extra values in each update to a guest (see the top)
function golP2Extra(id,g){return{p2:GP2.id?(GP2.id==id?2:1):0,p2a:GP2.id&&p2on()?1:0}}

// ---------- guest ----------
function golP2GuestMsg(m){
 if(m.t=='p2'){GP2.who=m.id;GP2.whoName=String(m.name||'');golUI();return}
 if(m.t=='p2no'){golStatus(String(m.why||'That seat is taken.'),'bad');return}}
// (the page's class golp2: you are playing right now, so the game's own buttons and menus are there. football.html)
function golP2St(m){
 const me=m.p2==2?1:0,act=m.p2a?1:0;if(me===GP2.me&&act===GP2.act)return;
 const on=me&&act;GP2.me=me;GP2.act=act;GP2.sent='';document.body.classList.toggle('golp2',!!on);
 if(on)GOL.mini=1;else{const e=$('modal');if(e)e.hidden=true}   // the panel gets small, out of the way of the score
 try{fit()}catch(e){}golUI()}
const gp2Mine=()=>GOL.role=='guest'&&GP2.me;
function gp2Send(m){if(gp2Mine())netSend(m)}
// who you steer right now (your own team is always U on your screen)
function gp2Who(){
 const b=P&&P.b;if(!b||!G||!P.off)return null;
 if(b.st=='carry'&&b.c)return b.c.t=='U'?b.c:cd;
 if(G.poss=='U')return b.st=='qb'?P.off[0]:null;
 return G.phase=='play'&&!P.over?cd:null}
// ---------- your own player moves at once (guest) ----------
// Everything on a guest's screen is shown 110 ms in the past, and the host only hears your stick half a ping later, so
// without help your player would answer your keys about 150 ms late. So, on your screen only, your player is moved
// ahead: from the newest place the host sent, by the steps your stick (or, with no stick, his own speed) made him take in
// the time the host is behind (the ping, plus how old that update is), the way couch mode moves him (mv in game.js:
// turn at his turn rate, slower while turning). Each frame he moves with your stick and is eased toward that spot, so a
// wrong guess (a tackle, a collision) fades away instead of jumping. Nothing of this goes back to the host: the host's
// game is still the only real one, and replays record what the host sent.
function gp2Pred(now){
 if(now-GP2.pt>300)GP2.pr=GP2.po=null;   // (back from another tab: start again from where he is)
 const dt=Math.min(.05,Math.max(0,(now-(GP2.pt||now))/1000));GP2.pt=now;
 const b=P&&P.b,me=gp2Mine()&&GP2.act&&G&&G.phase=='play'&&P&&P.off&&!P.over?gp2Who():null;let r=GP2.pr;
 const pl=P&&P.off?[...P.off,...P.def]:[],go=me&&!me.fall&&!me.gone&&me.spd>0,is=(q,p)=>q.P===P&&(q.id?p.pid===q.id:p===q.p);
 // not steering him any more: the guess fades back to where he really is, over a moment
 if(r&&!(go&&is(r,me))){GP2.po=r;r.fade=0;r=GP2.pr=null}
 const o=GP2.po,q=o&&pl.find(p=>is(o,p));
 if(o){if(!q||(go&&q===me)||q.fall||(o.fade+=dt)>=.35)GP2.po=null;else{const k=Math.min(1,dt*10);o.x+=(q.x-o.x)*k;o.y+=(q.y-o.y)*k;gp2Put(q,o.x,o.y,null)}}
 if(!go)return;const i=pl.indexOf(me);if(i<0)return;
 // the newest place the host sent (the queue holds what is not shown yet)
 // (a turnover changes who is where in the list: golIds, watch.js)
 let n=null,at=i,ids=pl.map(p=>p.pid);const was=ids;
 for(const m of GOL.q){if(m.gg!==GOL.cur.gg||m.pg!==GOL.cur.pg)break;ids=golIds(m,ids);if(m.pos){n=m;at=ids===was?i:ids.indexOf(me.pid)}}
 const pos=n?n.pos:GOL.cur.pos,tm=n?n.tm:GOL.cur.tm;if(!pos||at<0||pos.length<at*3+3)return;
 const lead=Math.min(.45,((NET.rtt==null?100:NET.rtt)+Math.max(0,now-GOL.off-tm))/1000);
 if(!r)r=GP2.pr={P,id:me.pid,x:me.x,y:me.y,fa:me.fa||0,on:-1e9,h:[]};r.p=me;
 const s=gvStickOut(),sm=Math.hypot(s[0],s[1]);
 let vx=+me.vx||0,vy=+me.vy||0;
 if(sm>.2){let sp=me.spd;try{if(typeof moveSpd=='function')sp*=moveSpd(me)}catch(e){}
  const want=Math.atan2(s[1],s[0]);let df=want-r.fa;df=Math.atan2(Math.sin(df),Math.cos(df));
  const ap=Math.min(Math.abs(df),(me.tr||8)*dt);r.fa+=Math.sign(df)*ap;sp*=Math.min(1,Math.max(.2,Math.cos(Math.abs(df)-ap)));
  vx=Math.cos(r.fa)*sp;vy=Math.sin(r.fa)*sp;r.on=now}
 else if(now-r.on<lead*1000+170)vx=vy=0;   // let go: he stops at once here, the host hears of it a moment later
 else r.fa=me.fa||0;
 r.x+=vx*dt;r.y+=vy*dt;
 // where he is by now: the newest place the host sent, plus the steps since then the host hadn't heard of
 r.h.push([now,vx*dt,vy*dt]);while(now-r.h[0][0]>lead*1000&&r.h.length>1)r.h.shift();
 let tx=pos[at*3],ty=pos[at*3+1];for(const q of r.h){tx+=q[1];ty+=q[2]}
 const dx=tx-r.x,dy=ty-r.y;
 if(dx*dx+dy*dy>16){r.x=tx;r.y=ty}else{const k=Math.min(1,dt*6);r.x+=dx*k;r.y+=dy*k}
 gp2Put(me,r.x,r.y,sm>.2?r.fa:null)}
// show a player somewhere else, the ball in his hands going along
function gp2Put(p,x,y,fa){
 const b=P&&P.b,ox=x-p.x,oy=y-p.y;p.x=x;p.y=y;if(fa!=null)p.fa=fa;
 if(b&&((b.st=='carry'&&b.c===p)||(b.st=='qb'&&p===P.off[0]))){b.x+=ox;b.y+=oy}}
// between games: the lobby (lobby.js), or who we are waiting for. During a game there is no bar: the screen is the game's.
function gp2Bar(){
 let el=$('gp2bar');if(!el){el=document.createElement('div');el.id='gp2bar';document.body.appendChild(el)}
 if(!gp2Mine()||GP2.act){if(GP2.bar){GP2.bar='';el.innerHTML='';el.style.display='none'}return}
 if(typeof golLobbyBar=='function'&&golLobbyBar(el))return;
 const sig='wait|'+GOL.host;if(sig===GP2.bar)return;GP2.bar=sig;el.style.display='block';
 el.innerHTML=`<div class="gp2h">You're Player 2. Waiting for ${golEsc(GOL.host)} to start a game (exhibition or season: Player 2 can't play in career mode).</div>`}
// the guest's loop: send the stick, keep the bar up to date
function gp2Frame(now){
 if(GOL.role=='host'){try{gp2AskTick(now)}catch(e){console.error(e)}}
 if(gvMine()){const s=gvStickOut();let h=0;try{h=mSecure({t:'U'})?1:0}catch(e){}
  const j=s.join(',')+h;if(j!==GP2.sent||now-GP2.sentT>250){GP2.sent=j;GP2.sentT=now;gp2Send({t:'in',x:s[0],y:s[1],h})}}
 try{gp2Bar()}catch(e){console.error(e)}
 requestAnimationFrame(gp2Frame)}   // (started at the end of p2view.js, which it needs)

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
