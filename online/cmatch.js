'use strict';
// Hardwood Lab and Pitch Lab, Online franchise: a game between two people of one league (online/hoops.html?match=1 or
// online/soccer.html?match=1, in a frame over the league page: crt.js). The court games' version of match.js.
// parent.CRLM: role 'run' (this computer runs the game: it opens a room and starts when the other one is in and has the
// other team), 'join' (that other one) or 'watch' (somebody else of the league, just looking).
// The result goes to the league page (onDone). A game that stops is played again from the start.
const CMT=typeof CRT_IN!='undefined'?CRT_IN:null;
if(CMT){
 const cover=document.createElement('div');cover.id='cmtov';document.body.appendChild(cover);
 const say=t=>{cover.innerHTML='<div><b></b><p></p></div>';cover.querySelector('b').textContent=CMT.role=='watch'?CMT.vs:'You vs '+(CMT.vs||'');cover.querySelector('p').textContent=t;cover.hidden=!t};
 let sent=0,going=0,shut=0;const close=()=>{if(shut)return;shut=1;try{CMT.onClose()}catch(e){}};
 const off=t=>{if(sent)return close();if(shut)return;if(G)G.paused=true;say(t);setTimeout(close,2500)};
 GOL.name=CMT.me||'Player';GOL.mini=1;hSave=function(){};
 {const f=golHere;golHere=set=>f({match:1,...set})}
 golLeave=function(why){if(CMT.role!='run'&&G&&G.phase=='over')return off(`The game is over: ${G.sc[0]}-${G.sc[1]}.`);off(why=='closed'?`${CMT.vs||'The other player'} left the game.`:'The connection dropped.')};
 {const f=golStatus;golStatus=function(t,k){if(!cover.hidden&&t)say(String(t));const r=f(t,k);
  if(k=='bad'&&!GOL.role&&!GOL.rj&&!shut){CMT.tries=(CMT.tries||0)+1;if(CMT.tries>3)setTimeout(close,2500);else setTimeout(()=>{if(!GOL.role&&!shut)go()},1500)}return r}}
 if(CMT.role=='run'){
  // the league's result: made once, when the game is over
  const done=()=>{if(sent||!G)return;sent=1;const r=gameResult();if(typeof scaleRes=='function'&&feat('pscale')&&G.ql<720)scaleRes(r.res,720/G.ql);
   try{CMT.onDone({a:r.a,b:r.b,sc:r.res.sc,ot:r.res.ot||0,poss:r.res.poss,pens:G.pens||undefined,T:r.res.T.map(S=>({t:S.t,p:S.ps.map(p=>p.id),b:S.box}))})}catch(e){console.error(e)}};
  {const f=endUI;endUI=function(...a){const r=f.apply(this,a);try{done()}catch(e){console.error(e)}return r}}
  doneGame=function(){close()};homeUI=function(){};
  // the pause menu: what makes sense with somebody waiting
  gameMenu=function(){if(!G||sent)return;G.paused=true;modal(`<h2>Paused</h2><p>${golEsc(CMT.vs||'')} is waiting for you.</p><div class="row">${B('closeModal();G.paused=false','Back to the game','big')}${B('liveBox()','Box score')}${B('subUI()','Substitutions')}${typeof tacUI=='function'?B('tacUI()','Tactics'):''}${typeof playbookUI=='function'?B('playbookUI()','Playbook'):''}</div>`)};
  simRest=function(){};
  {const f=gp2Set;gp2Set=function(id){const r=f(id);if(!id&&!GP2.hold&&going&&!sent)golLeave('closed');return r}}
  {const f=golHostCb.onJoined;golHostCb.onJoined=function(){f();CMT.onCode(NET.code);say(`Waiting for ${CMT.vs} to come in...`)}}
  {const f=golHostCb.onJoin;golHostCb.onJoin=function(id,name,hello){f(id,name,hello);const g=GOL.guests.get(id);if(g)g.mw=hello&&hello.mw?1:0;if(!GP2.id&&!GP2.hold&&g&&!g.mw)gp2Set(id);
   if(!going&&GP2.id){going=1;say('');R.diff=1;playGame();if(!$('modal').hidden){closeModal();if(G)G.paused=false}}}}
  {const f=golP2HostMsg;golP2HostMsg=function(m,id){if(m&&m.t=='p2')return;return f(m,id)}}   // the two seats are fixed
  // their connection dropped: the game stands still while we wait, and is off if they don't make it back
  let held=0;setInterval(()=>{const h=GP2.hold;if(h&&!sent){if(G&&!G.paused){G.paused=true;held=1}say(`${h.name} lost the connection. Waiting...`);if(Date.now()>h.until-1500){GP2.hold=null;golLeave('drop')}}
   else if(held&&!shut){held=0;say('');if(G&&$('modal').hidden)G.paused=false}},400)}
 else{
  {const f=golGuestCb.onJoined;golGuestCb.onJoined=function(){f();GOL.mini=1;say('');golUI()}}
  {const f=golP2UI;golP2UI=function(el){if(GOL.role=='guest')return;return f(el)}}}
 function go(){if(CMT.role=='run')netHost(golHostCb,GOL.name);else if(!GOL.rj)netJoin(CMT.code,golGuestCb,GOL.name,{tok:GOL.tok,mw:CMT.role=='watch'?1:0})}
 say(CMT.role=='run'?'Opening the doors...':'On the way in...');addEventListener('load',()=>{closeModal();go()})}
