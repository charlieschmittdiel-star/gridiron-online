'use strict';
// Gridiron Lab online: getting back in after the connection drops (online/football.html, after p2.js).
//
// GUEST: when the connection to the host drops (not when the host closed the room: that comes with a 'bye'), the page
// starts fresh (as leaving always does: it holds the host's game) and joins the same room again by itself, for up to
// GOL_RJ_MS. The address carries what it needs: join=CODE, rj=the page's rejoin token (the same one every time, so the
// host knows it is you) and rjd=until when to keep trying. Watching friends get back in the same way.
// HOST: when Player 2's connection drops (no 'bye'), their seat is kept for GOL_RJ_MS: the CPU plays their team for
// the rest of the play, and the game waits at the next snap ("Waiting for ... to reconnect"). When they join again
// with the same token they are Player 2 again and the game goes on. The host can stop waiting ("Go on without them"),
// and after GOL_RJ_MS the CPU keeps the team. If the old connection hasn't been noticed as gone yet when they come
// back (it takes up to 6 seconds), the new one simply takes over.
// The token is only a way to say "it's me again" between friends; the host still checks every message as usual.
const GOL_RJ_MS=30000;

// ---------- guest ----------
// the connection dropped: start over and come back in. Returns false if there is no room to go back to.
function golRejoin(){
 const code=NET.code||GOL.code;if(!code||!GOL.tok)return false;
 const was=GOL.rj&&GOL.rj.code==code?GOL.rj.until:0,until=was>Date.now()?was:Date.now()+GOL_RJ_MS;
 GOL.role=null;location.replace(golHere({join:code,rj:GOL.tok,rjd:until}));return true}
// on a fresh page with rjd on the address: keep trying to join until it works or the time is up
function golRjStart(){
 const q=new URLSearchParams(location.search),code=(q.get('join')||'').toUpperCase().slice(0,4),until=+q.get('rjd')||0;
 if(!code||!until)return;GOL.rj={code,until};golRjTry()}
function golRjTry(){
 const r=GOL.rj;if(!r||GOL.role)return;clearTimeout(r.t);
 if(Date.now()>r.until){GOL.rj=null;golStatus("Couldn't get back into room "+r.code+'. The host may have left.','bad');return}
 r.busy=1;netJoin(r.code,golGuestCb,GOL.name||'Player',{tok:GOL.tok,rj:1});r.busy=0;
 golStatus(`The connection dropped. Getting back into room ${r.code}... (${Math.max(1,Math.ceil((r.until-Date.now())/1000))} s)`)}
// a failed try (no such room yet, couldn't connect) ends in a 'bad' status: try again in a moment
{const _st=golStatus;golStatus=function(t,k){const r=GOL.rj;
 if(r&&k=='bad'&&!GOL.role&&!r.busy&&Date.now()<r.until){clearTimeout(r.t);r.t=setTimeout(golRjTry,1500);
  return _st(`The connection dropped. Getting back into room ${r.code}... (${Math.max(1,Math.ceil((r.until-Date.now())/1000))} s)`)}
 return _st(t,k)}}
// back in: tidy the address (a refresh later should not keep retrying, but keeps the token)
function golRjJoined(){
 GOL.code=NET.code;
 if(GOL.rj){clearTimeout(GOL.rj.t);GOL.rj=null}
 try{const u=new URL(location.href);if(u.searchParams.has('rjd')){u.searchParams.delete('rjd');history.replaceState(null,'',u.pathname+u.search)}}catch(e){}}

// ---------- host ----------
// a guest arrived: is it a Player 2 coming back?
function golRjJoin(id){
 const g=GOL.guests.get(id),tok=g&&g.tok;if(!tok)return;
 const h=GP2.hold;
 if(h&&h.tok===tok&&Date.now()<h.until){GP2.hold=null;gp2Set(id);golStatus(g.name+' is back.','ok');if(G&&G.live&&G.phase=='pre'){G.msg=g.name+' is back. '+G.msg.replace(/^Waiting for .*?reconnect[^.]*\.\s*/,'');try{ui()}catch(e){}}return}
 // came back before the old connection was noticed as gone: the new one takes over
 if(GP2.id&&GP2.id!==id&&GP2.tok===tok){const old=GP2.id;gp2Set(id);const c=NET.conns.get(old);if(c)try{c.close()}catch(e){}}}
// a guest left: if it was Player 2 and they didn't say goodbye, keep the seat for a while
function golRjLeave(id){
 const g=GOL.guests.get(id);if(!g||id!==GP2.id||g.bye||!GP2.tok||GOL.role!='host')return;
 GP2.hold={tok:GP2.tok,name:g.name,until:Date.now()+GOL_RJ_MS};golStatus(g.name+"'s connection dropped. Waiting for them to come back...",'bad')}
function golRjClear(){GP2.hold=null}
function golRjLeft(){const h=GP2.hold;return h?Math.max(0,Math.ceil((h.until-Date.now())/1000)):0}
// the snap (p2.js) asks this first: while waiting, nobody snaps
function gp2HoldMsg(){const h=GP2.hold;if(!h||!G||!G.live)return false;G.msg=`Waiting for ${h.name} to reconnect (${golRjLeft()} s)...`;try{ui()}catch(e){}return true}
// while waiting, the game stands still before the snap (the clocks too). Time up: the CPU keeps the team.
{const _gt=gameTick;gameTick=function(...a){
 const h=GP2.hold;
 if(h&&Date.now()>h.until){GP2.hold=null;golStatus(h.name+" didn't come back. The CPU plays their team.");if(G&&G.phase=='pre'&&/^Waiting for /.test(G.msg||'')){G.msg='';try{ui()}catch(e){}}}
 else if(h&&GOL.role=='host'&&G&&G.live&&G.phase=='pre'&&!G.ch){const t=`Waiting for ${h.name} to reconnect (${golRjLeft()} s)...`;if(G.msg!==t){G.msg=t;try{ui()}catch(e){}}return}
 return _gt.apply(this,a)}}
// the host's panel while waiting
{const _ui=golP2UI;golP2UI=function(el){
 const h=GP2.hold;if(GOL.role!='host'||!h)return _ui(el);
 const row=document.createElement('div');row.className='golrow golsub';
 row.innerHTML=`<span>Waiting for ${golEsc(h.name)} to reconnect (${golRjLeft()} s). The game waits at the next snap.</span><button id="golrjx">Go on without them</button>`;
 el.appendChild(row);$('golrjx').onclick=()=>{GP2.hold=null;if(G&&/^Waiting for /.test(G.msg||''))G.msg='';golStatus('The CPU plays their team.');try{ui()}catch(e){}golUI()}}}
{const _p=golP2Pill;golP2Pill=function(){const h=GP2.hold;if(GOL.role=='host'&&h)return ` · waiting for ${golEsc(h.name)} (${golRjLeft()} s)`;return _p()}}
// the host's panel shows the countdown while waiting, so it refreshes it
setInterval(()=>{if(GP2.hold&&GOL.role=='host')golUI()},1000);

golRjStart();
