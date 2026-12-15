'use strict';
// Arrow keys that match the moves in street soccer (soccer/street.html only). With "Skill moves follow your facing"
// the arrow-key moves went by the way your player faces, so from the side-on camera they came out turned: running to
// the right with the ball, → sent you down the screen, ← up, ↑ to the right and ↓ to the left. Now every arrow move
// goes the way the arrow points on the screen, and which move it is still depends on how you're running:
//  - the arrow the way you're running (or about that way): knock the ball on that way and sprint after it
//  - the arrow back the way you came: drag the ball back that way and turn with it
//  - an arrow off to the side: a body feint that way
// Without the ball the arrows are still a quick step that way. The moves themselves (and their chances of beating a
// defender) are the same as before (skMove in sc-move2.js); only which one an arrow does, and where it goes, changed.
// Wraps hKey and keysHTML and leaves the originals alone. Load it last on street.html.
(function(){
if(!/street\.html/.test(location.pathname)||typeof skMove!='function')return;
const SA={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
function saMove(code){const e=G.ctl,b=G.b,d=SA[code];if(!e||!d||b.own!==e)return;
 const f=e.fa!=null?e.fa:Math.atan2(e.vy||0,e.vx||1),fx=Math.cos(f),fy=Math.sin(f),dot=fx*d[0]+fy*d[1],keep=e.fa;
 if(dot>.5){e.fa=Math.atan2(d[1],d[0]);if(!skMove('ArrowUp'))e.fa=keep}                       // knock it on, the way of the arrow
 else if(dot<-.5){e.fa=Math.atan2(-d[1],-d[0]);if(!skMove('ArrowDown'))e.fa=keep}             // drag it back, the way of the arrow
 else{const side=fx*d[1]-fy*d[0]>0?'ArrowRight':'ArrowLeft';skMove(side)}}                      // feint, the way of the arrow
{const _hk=hKey;hKey=function(code,down){try{if(SA[code]&&feat('skrel')&&typeof arrowsOn=='function'&&arrowsOn()&&G&&G.live&&!G.paused&&G.phase=='live'&&!G.tut&&G.ctl&&G.b.own===G.ctl&&!G.koHold){if(down)saMove(code);return}}catch(err){console.error(err)}return _hk(code,down)}}
// the help shows the same
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('arrows'))return h;const r=(a,b)=>`<tr><td>${a}</td><td><kbd>${b}</kbd></td></tr>`;
  const t=`<table class="t"><tr><th colspan="2">Arrow-key moves (every move goes the way the arrow points)</th></tr>${r('Knock the ball on and sprint after it','the arrow the way you are running')}${r('Drag back and turn','the arrow back the way you came')}${r('Body feint','an arrow off to the side')}${r('Quick step (without the ball)','any arrow')}</table>`;
  return h.replace(/<table class="t"><tr><th colspan="2">Arrow-key moves<\/th><\/tr>[\s\S]*?<\/table>/,t)}}
})();
