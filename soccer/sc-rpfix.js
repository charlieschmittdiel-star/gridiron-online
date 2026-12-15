'use strict';
// Replays that work everywhere (Pitch Lab, N10; league matches and street soccer).
//  - Pause / unpause, slow motion, rewind and forward now always reach the replay. Key handlers added after the replay
//    code (for example the "pass to kick off" wait after a goal, which blocks Space and the arrows) used to catch the
//    keys first, so Space did nothing during a replay that started while the kick-off was waiting. P also pauses or
//    unpauses a replay now, the same as Space.
//  - The camera is where it needs to be: it cuts straight to the action when a replay starts, when you rewind or skip
//    forward, and when the replay ends (back to the live game), instead of sliding across the pitch from wherever it
//    was. During the replay it follows the replay's ball as usual.
// Always on (a fix). Wraps hKey, startReplay, rpKey, rpStep and camera. Load it last (on index.html and street.html).
function rpfCut(){try{if(typeof TV!='undefined'){TV.on=0;TV.look=0}if(typeof C4!='undefined'){C4.tx=null;C4.ty=null;C4.r=1}if(G)G.camL=0}catch(e){}}
{const _sr=startReplay;startReplay=function(...a){const r=_sr.apply(this,a);if(G&&G.rp)rpfCut();return r}}
{const _rk=rpKey;rpKey=function(code,down){const r=G&&G.rp;if(r&&down&&code=='KeyP'){r.pause=!r.pause;return true}const i0=r?r.i:0,res=_rk(code,down);
  try{if(!G.rp||Math.abs((G.rp.i||0)-i0)>10)rpfCut()}catch(e){}return res}}
{const _rs=rpStep;rpStep=function(dt){const had=!!(G&&G.rp);const r=_rs(dt);if(had&&G&&!G.rp)rpfCut();return r}}
// the outermost key handler: a replay gets its keys before anything else
{const _hk=hKey;hKey=function(code,down){if(G&&G.rp&&typeof rpKey=='function'){if(code=='Escape'&&!down)return;return rpKey(code,down)}return _hk(code,down)}}
