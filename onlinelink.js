'use strict';
// "Play online" in the sidebar, under Play: opens online/football.html, the football page with the online panel
// (host a game for friends to watch, or let one of them play the other team as Player 2; see online/README.md).
// On that page itself (same bundle) the link just opens the panel. Its own switch on the Game features page.
// Wraps shellHTML(); the original stays as it was.
{const a=['Presentation','online','Online link','Shows "Play online" under Play in the sidebar: host a game that friends watch live, or let one of them play the other team.'];
 if(!FEATS.some(f=>f[1]==a[1])){let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)}}
const ONLL='<a class="ni onl" href="online/football.html" onclick="return olGo()" style="text-decoration:none;color:#93c5fd">&#127760; Play online</a>';
// already on the online page: open its panel instead of loading the page again
function olGo(){if(typeof golUI!='function'||typeof GOL=='undefined')return true;try{GOL.open=1;GOL.mini=0;golUI()}catch(e){}return false}
const olAdd=h=>h.replace(/(<button class="ni [^"]*hot[^"]*" onclick="playNext\(\)">[\s\S]*?<\/button>)/,'$1'+ONLL);
{const _sh=shellHTML;shellHTML=function(...a){const r=_sh.apply(this,a);try{if(feat('online')&&typeof r=='string'&&!r.includes('class="ni onl"'))return olAdd(r)}catch(e){}return r}}
// the first screen can be drawn before this file loads, so add the link to it once the page is ready
addEventListener('load',()=>{try{const s=document.querySelector('.side');if(feat('online')&&s&&!s.querySelector('.onl')){const p=s.querySelector('.ni.hot');if(p)p.insertAdjacentHTML('afterend',ONLL)}}catch(e){}});
