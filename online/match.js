'use strict';
// Gridiron Lab, Online franchise, part 4: a game between two players of one league (online/football.html?match=1).
//
// The league page (onf.js) opens this page in a frame over itself on both computers. window.parent.ONFM says what to do:
//   role 'run'    this computer runs the game. box.js started the page with the league as it is now (this player's
//                 view: their team is team 0). It opens a room, gives the code to the league page, and the game starts by
//                 itself once the other player is in and has the other team (Player 2, p2.js). Nothing starts before that.
//   role 'join'   join that room and take the Player 2 seat. This page then shows the runner's game (watch.js).
//   role 'watch'  join that room just to watch: somebody else of the league. They never get the Player 2 seat.
// After every play the runner hands the game so far to the league page (onSnap), which sends it to the host. If the game
// stops, the next try starts from there (ONFM.snap, mtRestore below).
// The result does not touch the league here: it goes to the league page (ONFM.onDone), which sends it to the host.
// Leaving, or a connection that does not come back, stops the game for both.
const MT=(function(){try{return new URLSearchParams(location.search).get('match')&&parent!==window&&parent.ONFM||null}catch(e){return null}})();
const MT_SKIP=new Set(['live','paused','phase','msg','next','ch','rp','lastP','hls','k3pend','stKO','opp','_v']),MT_KEEP=['sc','to','stm','box','gp','opp','otd','dtd','wind','pbp','sq','adjC'];
if(MT){
 document.body.classList.add('golm');onDepth();
 const cover=document.createElement('div');cover.id='mtov';document.body.appendChild(cover);
 const say=t=>{cover.innerHTML=`<div><b></b><p></p></div>`;cover.querySelector('b').textContent=t?`You vs ${MT.vs||''}`:'';cover.querySelector('p').textContent=t;cover.hidden=!t};
 let res=null,sent=0,going=0,shut=0;
 const close=()=>{if(shut)return;shut=1;try{MT.onClose()}catch(e){}};
 GOL.name=MT.me||'Player';GOL.mini=1;
 // this page's address keeps match=1, so getting back in after a dropped connection (rejoin.js) lands here again
 {const f=golHere;golHere=set=>f({match:1,...set})}
 golLeave=function(why){if(sent)return close();say(why=='closed'?`${MT.vs||'The other player'} left the game.`:'The connection dropped.');setTimeout(close,2500)};
 {const f=golUI;golUI=function(...a){const r=f.apply(this,a),b=$('golm');if(b&&GOL.mini&&MT.role!='watch'&&/^\W*(Watching|Playing)/.test(b.textContent))b.textContent='● Your team: '+((GV.oi?R.lg.t[0].n:G&&G.opp&&G.opp.n)||'...');return r}}
 // status notes: a room that could not be opened or joined ends the game
 {const f=golStatus;golStatus=function(t,k){if(!cover.hidden&&t)say(String(t));const r=f(t,k);
  if(k=='bad'&&!GOL.role&&!GOL.rj&&!shut){MT.tries=(MT.tries||0)+1;if(MT.tries>3)setTimeout(close,2500);else setTimeout(()=>{if(!GOL.role&&!shut)go()},1500)}return r}}

 if(MT.role=='run'){
  save=function(){};   // (what this page has is a copy)
  mergeBox=function(){};
  result=function(r,oi,sc){res={w:r,sc:[sc[0],sc[1]]}};
  R.diff=1;            // the level is about computer teams: two people play on the middle one
  // no coaching bonus for only one side: the other team's coaches come from R.cst, as for every team
  {const f=endGame;endGame=function(...a){const g=G,r=f.apply(this,a);
   if(res&&!sent){sent=1;const xb=(R.box||[]).slice(-1)[0];try{MT.onDone({...res,box:g.box,gp:g.gp,xb,r1g:R.r1g,moments:R.moments})}catch(e){console.error(e)}}return r}}
  {const f=lobby;lobby=function(...a){if(sent)return close();if(G&&G.live)return f.apply(this,a);$('modal').hidden=true}}
  // the pause menu: only what makes sense in the middle of this game
  gameLobby=function(){ctx='game';modal(`<h1>Paused</h1><p>${esc(MT.vs||'')} is waiting for you.</p><div class="grid">${B('closeLobby()','Back to game','big')}${B('editor()','Offensive playbook')}${B('deditor()','Defensive playbook')}</div>`)};
  {const f=gp2Set;gp2Set=function(id){const r=f(id);if(!id&&!GP2.hold&&going&&!sent)golLeave('closed');return r}}   // they left on purpose
  {const f=golHostCb.onLeave;golHostCb.onLeave=function(id){const g=GOL.guests.get(id),bye=g&&g.bye;f(id);if(bye&&!sent)golLeave('closed')}}
  {const f=golHostCb.onJoined;golHostCb.onJoined=function(){f();MT.onCode(NET.code);say(`Waiting for ${MT.vs} to come in...`)}}
  {const f=golHostCb.onJoin;golHostCb.onJoin=function(id,...a){f(id,...a);const g=GOL.guests.get(id);if(!GP2.id&&!GP2.hold&&g&&!g.mw)gp2Set(id);if(!going&&GP2.id){going=1;say('');if(MT.snap)try{if(mtRestore(MT.snap))return}catch(e){console.error(e)}startGame()}}}
  // the two seats are fixed: nobody takes or gives up Player 2 from the panel
  {const f=golP2HostMsg;golP2HostMsg=function(m,id){if(m&&m.t=='p2')return;return f(m,id)}}
  let last='';setInterval(()=>{if(!going||sent||shut||!G||!G.live||G.phase!='pre'||!P||P.kr||P.kk||P.moDone||G.ch||G.two||G.rp)return;
   const k=[G.q,G.clk|0,G.down,G.los,G.poss,...G.sc].join();if(k===last)return;last=k;try{MT.onSnap(mtSnap())}catch(e){console.error(e)}},700)
  // nobody came back in time (rejoin.js would let the computer take over): the game is off
  setInterval(()=>{const h=GP2.hold;if(h&&!sent&&Date.now()>h.until-1500){GP2.hold=null;golLeave('drop')}},500)}
 else{
  {const f=golGuestCb.onJoined;golGuestCb.onJoined=function(){f();GOL.mini=1;say('');golUI()}}
  if(MT.role=='watch'){const f=golP2UI;golP2UI=function(el){if(GOL.role=='guest'&&!GP2.who)return;return f(el)}}}
 function go(){if(MT.role=='run')netHost(golHostCb,GOL.name);else if(!GOL.rj)netJoin(MT.code,golGuestCb,GOL.name,{tok:GOL.tok,mw:MT.role=='watch'?1:0})}
 // ---------- picking a stopped game up again ----------
 // The game right before a snap: every plain value of G, and the lists and tables that matter (not the pictures or links
 // to players on the field: setup() makes those again).
 function mtSnap(){const o={};for(const k in G){const v=G[k];if(k[0]=='_'||MT_SKIP.has(k))continue;if(v===null||typeof v=='number'||typeof v=='string'||typeof v=='boolean')o[k]=v}
  MT_KEEP.forEach(k=>{if(G[k]!=null)o[k]=k=='pbp'?G[k].slice(-120):G[k]});return JSON.parse(JSON.stringify(o))}
 function mtRestore(s){
  const T=R.lg.t,o=s.opp&&s.opp.i;if(!T[o]||!Array.isArray(s.sc))return false;autoFill(0);autoFill(o);
  newGame({n:T[o].n,r:Math.round(teamR(o)),i:o});['ch','k3pend','fake','cel','flag','rp','stPre','st4','stc'].forEach(k=>{G[k]=null});
  for(const k in s)if(!MT_SKIP.has(k))G[k]=s[k];
  G.live=1;G.po=R.lg.po?RD[R.lg.po.rd]:'';G.paused=0;G.phase='pre';G.two=0;setup();$('modal').hidden=1;
  G.msg='The game picks up where it stopped. '+G.msg;try{ui()}catch(e){}return true}
 $('modal').hidden=true;say(MT.role=='run'?'Opening the stadium...':'Walking out of the tunnel...');
 addEventListener('load',()=>{$('modal').hidden=true;go()})}
