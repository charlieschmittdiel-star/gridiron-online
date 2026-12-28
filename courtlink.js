'use strict';
// The Online button at the top of Hardwood Lab's and Pitch Lab's sidebar: opens online/hoops.html or online/soccer.html,
// the game's page with the online panel (host a game for friends to watch, or let one of them play the other team as
// Player 2; see online/README.md). On the online pages (same bundle) the button says Offline and goes back. Its own
// switch on the Game features page ("Online button"). Football has its own (onlinelink.js). Wraps shell().
{const a=['Controls','online','Online button','Shows the Online button at the top of the sidebar: host a game that friends watch live, let one of them play the other team, or run a league together.'];
 if(typeof HFEATS!='undefined'&&!HFEATS.some(f=>f[1]==a[1])){let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)}}
const CLSPORT=/\/soccer\//.test(document.baseURI)?'soccer':'hoops';
const CLON=typeof GOL_SPORT!='undefined',CLMATCH=CLON&&/[?&]match=/.test(location.search);   // an online page; a league game in its frame (no button)
const CLL=`<button class="ni onl" onclick="olSwitch()" style="color:#93c5fd;border:1px solid #93c5fd66;text-align:center">${CLON?'Offline':'Online'}</button>`;
// the switch. Out of an open league it asks first and leaves it properly (crOffline in online/crt-ui.js)
function olSwitch(){if(CLON){if(typeof CRT!='undefined'&&CRT.on&&typeof crOffline=='function')return crOffline();
  if(typeof GOL!='undefined'&&GOL.role&&!confirm('Go offline? You leave the online room.'))return}
 location.href=new URL(CLON?`../${CLSPORT}/index.html`:`../online/${CLSPORT}.html`,document.baseURI).href}
// right under the team name, or on top of the first screen while there is no team yet
function clAdd(){try{if(CLMATCH||!CLON&&!feat('online'))return;const s=document.querySelector('#ui .side')||document.querySelector('#ui .start');if(!s||s.querySelector('.onl'))return;
 const b=s.querySelector('.brand');if(b)b.insertAdjacentHTML('afterend',CLL);else s.insertAdjacentHTML('afterbegin',CLL)}catch(e){}}
{const _sh=shell;shell=function(...a){const r=_sh.apply(this,a);clAdd();return r}}
{const _su=startUI;startUI=function(...a){const r=_su.apply(this,a);clAdd();return r}}
addEventListener('load',clAdd);
