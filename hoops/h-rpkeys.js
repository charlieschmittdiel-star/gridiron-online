'use strict';
// Replay keys always reach the replay (Hardwood Lab, N10; games and street basketball). Key handlers added after the
// replay code (inbounds, moves, the street arrow fix and others) could catch Space, the arrows or E first while a
// replay was showing, so pausing, unpausing, rewinding or skipping sometimes did nothing. Now a replay gets its keys
// before anything else, and P pauses or unpauses a replay too (same as Space). The camera already cuts to the replay
// when it starts and ends (h-cam.js). Always on (a fix). Wraps hKey and rpKey. Load it last.
{const _rk=rpKey;rpKey=function(code,down){const r=G&&G.rp;if(r&&down&&code=='KeyP'){r.pause=!r.pause;return true}return _rk(code,down)}}
{const _hk=hKey;hKey=function(code,down){if(G&&G.rp&&typeof rpKey=='function'){if(code=='Escape'&&!down)return;return rpKey(code,down)}return _hk(code,down)}}
