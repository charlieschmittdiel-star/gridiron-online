'use strict';
// Highlights after the game play again (Hardwood Lab, B7). The game loop (runLoop) only steps the game while G.live is
// on, and the final buzzer switches G.live off, so a highlight picked from the end-of-game screen sat paused on its
// first frame: the replay never moved and unpausing did nothing. Now, when a replay starts after the game is over,
// its own small loop moves it along (Space pause, S slow motion, A/D skip and Esc/Y leave all work as in a live
// replay), and it stops by itself when the replay ends or you leave it. Always on (a fix). Wraps startReplay and hKey.
// Load it after h-fx.js.
function hlPump(){let last=performance.now();const tick=now=>{if(!G||!G.rp||G.live)return;const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=Math.max(last,now);
  try{if(!G.paused)rpStep(dt)}catch(err){console.error(err);G.rp=null;return}if(G&&G.rp)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
{const _sr=startReplay;startReplay=function(...a){const r=_sr.apply(this,a);try{if(G&&G.rp&&!G.live){G.paused=false;hlPump()}}catch(err){console.error(err)}return r}}
{const _hk=hKey;hKey=function(code,down){if(G&&G.rp&&!G.live&&typeof rpKey=='function')return rpKey(code,down);return _hk(code,down)}}
