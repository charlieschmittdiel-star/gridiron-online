'use strict';
// Highlights after the match play again (Pitch Lab). The match loop (runLoop) only steps the game while G.live is on,
// and full time switches G.live off, so a highlight picked from the end-of-match screen sat paused on its first
// frame: the replay never moved and Space/unpause did nothing. Now, when a replay starts while the match is over,
// its own small loop moves it along (pause, slow motion, skip and Esc all work as in a live replay), and it stops by
// itself when the replay ends or you leave it. Always on (a fix). Wraps startReplay. Load it after sc-fx.js.
function hlPump(){let last=performance.now();const tick=now=>{if(!G||!G.rp||G.live)return;const dt=Math.max(0,Math.min(.1,(now-last)/1000));last=Math.max(last,now);
  try{if(!G.paused)rpStep(dt)}catch(err){console.error(err);G.rp=null;return}if(G&&G.rp)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
{const _sr=startReplay;startReplay=function(...a){const r=_sr.apply(this,a);try{if(G&&G.rp&&!G.live){G.paused=false;hlPump()}}catch(err){console.error(err)}return r}}
// keys reach the replay after full time too (the normal key handler stops when the match is no longer live)
{const _hk=hKey;hKey=function(code,down){if(G&&G.rp&&!G.live&&typeof rpKey=='function')return rpKey(code,down);return _hk(code,down)}}
