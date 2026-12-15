'use strict';
// Fadeaways only when you ask for one (Hardwood Lab, B6). Your shot is a fadeaway only while you hold a direction
// (W/A/S/D, or an arrow key) away from the hoop when you start it; it fades the way you hold. Before, a shot fell
// back into a fadeaway on its own: coasting from a run counted as "running away from the hoop", and a mid-range
// jumper with a defender near you could turn into a fadeaway by itself. Now, with no direction held it's a normal
// jumper (holding toward the hoop still gives the floater / running shot when you're running). The fadeaway button
// (Z) and the picked-up-ball lean (h-pickup.js) still give a fadeaway, since those ask for one. Computer players
// are unchanged. Always on (a fix). Wraps runIntent and shotKind. Load it after h-pickup.js.
const FD_ARK={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
// the direction you're holding right now (movement keys first, then arrow keys), or null
function fdHeld(){try{const mv=moveVec();if(mv)return mv}catch(e){}let x=0,y=0;for(const k in FD_ARK)if(KEYS[k]){x+=FD_ARK[k][0];y+=FD_ARK[k][1]}const l=Math.hypot(x,y);return l?[x/l,y/l]:null}
{const _ri=runIntent;runIntent=function(e){const r=_ri(e);try{if(!r||r.k!='fade'||e.hold=='dead')return r;
   const h=fdHeld();if(!h)return null;                                     // no direction held: not a fadeaway
   const info=shotInfo(e,e.x,e.y),ux=(info.hx-e.x)/(info.d||1),uy=(25-e.y)/(info.d||1);
   if(h[0]*ux+h[1]*uy>.55)return null;                                     // holding toward the hoop isn't fading away
   return{k:'fade',dir:h}}catch(err){return r}}}
{const _sk=shotKind;shotKind=function(e,info){const k=_sk(e,info);try{
   // your player: the game no longer picks a fadeaway for you
   if(k=='fade'&&e&&typeof hhU=='function'&&hhU(e)&&!e.fadeReq&&e.runK!='fade')return'jumper'}catch(err){}return k}}
