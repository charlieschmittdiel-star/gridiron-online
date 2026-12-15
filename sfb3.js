'use strict';
// Pickup football, closer up (Neighborhood, N1). The 3-on-3 street game used the full-game camera, so six players on
// a short field looked tiny. Now the camera holds a little zoomed in (about 25%) during pickup games, centred on the
// play (the ball), easing in at the start and gliding as the ball moves. The big-play zooms (touchdowns, sacks) still
// zoom further. Replays and the normal game are unchanged. Wraps camTick (polish.js). Load it after sfb2.js.
// Arrow keys on defense (N9). In pickup football both teams attack the same end zone (to the right), but the arrow
// keys on defense were laid out for the full game, where the offense you defend comes the other way: ← "backpedal
// toward your end zone" walked you to the right and → "hit stick" pointed away from the ball carrier. In pickup games
// on defense (sideline view) ← and → swap, so ← goes at the ball carrier (hit stick) and → backpedals toward the end
// zone you're defending, the way the arrows point. Offense (QB, ball carrier) already matched. Wraps kbMap (keys.js).
// A harder pickup AI (N12). The Hall of Fame / GOAT AI in hard.js (pass rushers that win with their moves and read
// your counters, cornerbacks that jump routes and close on throws, a QB who avoids sacks and checks off to the open
// man) was switched off in drills, and pickup football runs as a drill, so the crews played the plain AI. Now it's on
// in every pickup game, at a strength set by the crew: even a weak crew plays a bit smarter than before, and the best
// crews play at full GOAT level. Your league difficulty doesn't change it. (hard.js asks sfHardX for the level.)
function sfHardX(){try{if(!sfStreet())return null;const r=(G.drill.crew&&G.drill.crew.r)||60;return clamp(.35+(r-55)/35,.35,1)}catch(e){return null}}
const SFZ={z:1.25,cur:1,fx:null,fy:null};
if(typeof kbMap=='function'){const _km=kbMap;kbMap=function(ctx){const m=_km(ctx);try{if(ctx!='def'||!sfStreet()||(typeof jkCam=='function'&&jkCam()))return m;
  const l=m.arrowleft,r=m.arrowright,hl='arrowleft' in m,hr='arrowright' in m;delete m.arrowleft;delete m.arrowright;if(hr)m.arrowleft=r;if(hl)m.arrowright=l}catch(e){}return m}}
const sfStreet=()=>!!(G&&G.drill&&G.drill.street);
{const _ct=camTick;camTick=function(dt){_ct(dt);try{if(!sfStreet()||G.phase=='replay'){SFZ.cur=1;SFZ.fx=null;return}
  SFZ.cur+=(SFZ.z-SFZ.cur)*(1-Math.exp(-dt*2.5));if(CZ.z>=SFZ.cur)return;           // a big-play zoom is already closer
  const b=P&&P.b;let fx=W/2,fy=(TOP+H)/2;if(b&&isFinite(b.x)){const s=P2(b.x,b.y,0);fx=clamp(s[0],W*.3,W*.7);fy=clamp(s[1],TOP+60,H-90)}
  if(SFZ.fx==null){SFZ.fx=fx;SFZ.fy=fy}else{const k=1-Math.exp(-dt*4);SFZ.fx+=(fx-SFZ.fx)*k;SFZ.fy+=(fy-SFZ.fy)*k}
  CZ.z=SFZ.cur;CZ.fx=SFZ.fx;CZ.fy=SFZ.fy}catch(err){}}}
