'use strict';
// "Play online" in Hardwood Lab's and Pitch Lab's sidebar: opens online/hoops.html or online/soccer.html, the game's
// page with the online panel (host a game for friends to watch, or let one of them play the other team as Player 2;
// see online/README.md). On that page itself (same bundle) the link just opens the panel. Its own switch on the Game
// features page ("Online link"). Football has its own (onlinelink.js). Wraps shell(); the original stays as it was.
{const a=['Controls','online','Online link','Shows "Play online" in the sidebar: host a game that friends watch live, or let one of them play the other team.'];
 if(typeof HFEATS!='undefined'&&!HFEATS.some(f=>f[1]==a[1])){let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)}}
const CLSPORT=/\/soccer\//.test(document.baseURI)?'soccer':'hoops';
const CLL=`<a class="ni onl" href="../online/${CLSPORT}.html" onclick="return olGo()" style="text-decoration:none;color:#93c5fd">&#127760; Play online</a>`;
// already on the online page: open its panel instead of loading the page again
function olGo(){if(typeof golUI!='function'||typeof GOL=='undefined')return true;try{GOL.open=1;GOL.mini=0;golUI()}catch(e){}return false}
// just above the links to the other games, at the bottom of the sidebar
function clAdd(){try{if(!feat('online'))return;const s=document.querySelector('#ui .side');if(!s||s.querySelector('.onl'))return;
 const a=s.querySelector('a.ni');if(a)a.insertAdjacentHTML('beforebegin',CLL);else s.insertAdjacentHTML('beforeend',CLL)}catch(e){}}
{const _sh=shell;shell=function(...a){const r=_sh.apply(this,a);clAdd();return r}}
addEventListener('load',clAdd);
