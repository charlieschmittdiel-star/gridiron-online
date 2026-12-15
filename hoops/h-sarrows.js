'use strict';
// Arrow keys that match the moves in street basketball (hoops/street.html only, N9; the same fix street soccer got in
// s-arrows.js). While you were moving, "Arrow moves follow your direction" read the arrows relative to the way you
// were going, so from the screen they came out turned: running up the court, ↑ did a sideways crossover, ← could be a
// burst, and so on. Now every arrow move goes the way the arrow points on the screen, and which move it is depends on
// how that compares with the way you're running:
//  - the arrow the way you're running (or about that way): burst that way
//  - the arrow back the way you came: step-back that way
//  - an arrow off to the side: crossover to that side
// Standing still (or barely moving) the arrows work as before (toward the basket burst, away step-back, up/down
// crossover). Off the ball and on defense, the quick cut / slide goes the way the arrow points. The moves themselves
// (and their chances) are unchanged. Wraps arrowMove and keysHTML. Load it last on street.html.
(function(){
if(!/street\.html/.test(location.pathname)||typeof arrowMove!='function')return;
const SAK={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]},SAMIN=3;
const _am=arrowMove;arrowMove=function(code){const e=G&&G.ctl,d=SAK[code];if(!e||!d||G.phase!='live'||!feat('arrows'))return _am(code);
 const sp=Math.hypot(e.vx||0,e.vy||0);if(sp<SAMIN)return _am(code);
 const fx=e.vx/sp,fy=e.vy/sp,dot=fx*d[0]+fy*d[1],has=G.poss===0&&G.b.st=='held'&&G.b.h===e,toward=Math.sign(hoopX(G.dir[0])-e.x)||G.dir[0];
 const towardCode=toward>0?'ArrowRight':'ArrowLeft',awayCode=toward>0?'ArrowLeft':'ArrowRight',d0=e.dash,mv0=e.mv;
 if(!has){_am(code);const nd=e.dash&&e.dash!==d0?e.dash:null;if(nd){const m=Math.hypot(nd.x,nd.y);nd.x=d[0]*m;nd.y=d[1]*m}return}
 if(dot>.5){_am(towardCode);const nd=e.dash&&e.dash!==d0?e.dash:null;if(nd){const m=Math.hypot(nd.x,nd.y);nd.x=d[0]*m;nd.y=d[1]*m}return}       // burst, the way of the arrow
 if(dot<-.5){_am(awayCode);const nd=e.dash&&e.dash!==d0?e.dash:null;if(nd){const m=Math.hypot(nd.x,nd.y);nd.x=d[0]*m;nd.y=d[1]*m}return}       // step-back, the way of the arrow
 // crossover to the side the arrow points
 _am('ArrowUp');const side=Math.sign(-fy*d[0]+fx*d[1])||1,nm=e.mv&&e.mv!==mv0?e.mv:null,nd=e.dash&&e.dash!==d0?e.dash:null;if(nm&&nm.k=='cross'){nm.side=side;nm.fr=[fx,fy]}
 if(nd){const v=topSpd(e);nd.x=-fy*side*v*1.2+fx*sp*.3;nd.y=fx*side*v*1.2+fy*sp*.3}};
const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('arrows'))return h;return h+`<p class="small">Street: every arrow move goes the way the arrow points. The arrow the way you're running bursts, the arrow back the way you came steps back, a side arrow crosses over to that side.</p>`};
})();
