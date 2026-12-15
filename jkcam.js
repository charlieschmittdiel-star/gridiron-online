'use strict';
// Arrow-key moves follow the camera. The arrow keys were laid out for the sideline view, where downfield is to the
// right of the screen (so up = juke to his left, left = spin back). In the third-person and first-person cameras you
// look downfield instead, so the arrows are turned to match what you see:
//   with the ball:  left = juke left, right = juke right, up = truck (straight ahead), down = spin away
//   QB in the pocket: left / right = juke a rusher left / right
//   on defense:      left / right = quick shuffle toward the left / right of your screen, up = hit stick, down = backpedal
// Works with keys you changed on the Controls page too: whatever was on up goes to left, and so on.
// The sideline view is unchanged. Wraps kbMap(), hit() and TIPS.carry / TIPS.def from keys.js.
function jkCam(){try{const v=pcView();return(v=='3'||v=='1')&&pcWant()}catch(e){return false}}
{const _km=kbMap;kbMap=function(ctx){const m=_km(ctx);if((ctx!='car'&&ctx!='qb'&&ctx!='def')||!jkCam())return m;
  // sideline arrow -> the arrow that points the same way in the behind-the-player cameras
  const turn={arrowup:'arrowleft',arrowdown:'arrowright',arrowright:'arrowup',arrowleft:'arrowdown'},had={};
  Object.keys(turn).forEach(k=>{if(k in m){had[k]=m[k];delete m[k]}});
  Object.keys(turn).forEach(k=>{if(k in had)m[turn[k]]=had[k]});
  // an arrow with nothing on it in this view does nothing (rather than falling through to something else)
  if(Object.keys(had).length)Object.values(turn).forEach(k=>{if(!(k in m))m[k]=null});
  // defense: the shuffles were straight up/down the sideline screen; now they go toward your screen's left / right
  if(ctx=='def'){const sh=x=>x=='dshu'||x=='dshd';if(sh(m.arrowleft))m.arrowleft='dshl';if(sh(m.arrowright))m.arrowright='dshr'}
  return m}}
// the way the camera is looking right now (same angle pcam.js draws with)
function jkYaw(){const f=pcFocus();if(!f)return null;return pcHeading(f)+(pcView()=='1'?PC.hd||0:PC.tw||0)}
{const _h=hit;hit=function(k){if((k=='dshl'||k=='dshr')&&G&&G.poss!='U'&&G.phase=='play'&&typeof cd!='undefined'&&cd&&!autoMode()){if(cd.stun>0)return;
  const a=jkYaw();if(a==null)return _h(k=='dshl'?'dshu':'dshd');const sd=k=='dshl'?1:-1;   // screen-left is (sin a, -cos a) on the field
  DFORCE={v:[Math.sin(a)*sd,-Math.cos(a)*sd,1],s:1.3,u:performance.now()+280};return}return _h(k)}}
{const _c=TIPS.carry;TIPS.carry=function(){const t=_c();if(!jkCam()||TOUCH()||OPT.kbp=='classic')return t;
  return t.replace('Arrow keys: → truck, ↑ juke to his left, ↓ juke to his right, ← spin away.','Arrow keys: ← juke left, → juke right, ↑ truck, ↓ spin away.')}}
{const _d=TIPS.def;TIPS.def=function(){const t=_d();if(!jkCam()||TOUCH()||OPT.kbp=='classic')return t;
  return t.replace('Arrow keys: → hit stick, ↑ ↓ quick shuffle, ← backpedal.','Arrow keys: ← → quick shuffle, ↑ hit stick, ↓ backpedal.')}}
