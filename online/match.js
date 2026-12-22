'use strict';
// Gridiron Lab, Online franchise, part 4: a game between two players of one league (online/football.html?match=1).
//
// The league page (onf.js) opens this page in a frame over itself on both computers. window.parent.ONFM says what to do:
//   role 'run'    this computer runs the game. box.js started the page with the league as it is now (this player's
//                 view: their team is team 0). It opens a room, gives the code to the league page, and the game starts by
//                 itself once the other player is in and has the other team (Player 2, p2.js). Nothing starts before that.
//   role 'join'   join that room and take the Player 2 seat. This page then shows the runner's game (watch.js).
// The result does not touch the league here: it goes to the league page (ONFM.onDone), which sends it to the host.
// Leaving, or a connection that does not come back, ends the game for both, and it has to be played again.
const MT=(function(){try{return new URLSearchParams(location.search).get('match')&&parent!==window&&parent.ONFM||null}catch(e){return null}})();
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
 {const f=golUI;golUI=function(...a){const r=f.apply(this,a),b=$('golm');if(b&&GOL.mini&&/^\W*Watching/.test(b.textContent))b.textContent='● Your team: '+((G&&G.opp&&G.opp.n)||'...');return r}}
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
  {const f=golHostCb.onJoin;golHostCb.onJoin=function(id,...a){f(id,...a);if(!GP2.id&&!GP2.hold)gp2Set(id);if(!going&&GP2.id){going=1;say('');startGame()}}}
  // nobody came back in time (rejoin.js would let the computer take over): the game is off
  setInterval(()=>{const h=GP2.hold;if(h&&!sent&&Date.now()>h.until-1500){GP2.hold=null;golLeave('drop')}},500)}
 else{
  {const f=golGuestCb.onJoined;golGuestCb.onJoined=function(){f();GOL.mini=1;say('');golUI()}}}
 function go(){if(MT.role=='run')netHost(golHostCb,GOL.name);else if(!GOL.rj)netJoin(MT.code,golGuestCb,GOL.name,{tok:GOL.tok})}
 $('modal').hidden=true;say(MT.role=='run'?'Opening the stadium...':'Walking out of the tunnel...');
 addEventListener('load',()=>{$('modal').hidden=true;go()})}
