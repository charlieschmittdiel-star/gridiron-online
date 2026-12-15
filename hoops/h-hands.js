'use strict';
// The ball changes hands (Hardwood Lab, B15). A crossover or a behind-the-back swung the ball across to the other hand
// in the drawing, then snapped it back to the same hand once the move ended. Now the ball stays in the new hand: he
// keeps dribbling with that hand (the other arm guards the ball) until the next crossover or behind-the-back takes it
// back. A spin carries the ball round in the same hand, as before. Drawing only: the moves themselves work the same.
// Always on (a fix) with "Players 2.0". Wraps m3BallDX and poseOf (h-look.js). Load it after h-look.js.
const HB={swap:.42,move:.8};
// e.bh: which hand the ball is in, 1 = the near hand (the one on the side he's facing), -1 = the far hand
{const _bd=m3BallDX;m3BallDX=function(e){try{if(!e)return _bd(e);const k=e.act&&e.act.k,at=e.act?e.act.t:0,face=Math.cos(e.fa||0)>=0?1:-1,far=-1.4*face;if(e.bh==null)e.bh=1;
   if(k=='cross'&&at<HB.move){if(e.act!==e._bhA){e._bhA=e.act;e._bhS=e.bh;e.bh=-e.bh}   // a new crossover: the ball ends up in the other hand
    const from=e._bhS,sw=at<HB.swap?face*.7*(Math.cos(at/HB.swap*Math.PI)-1):far;return from===1?sw:far-sw}
   const base=_bd(e);return e.bh===1?base:far-base}catch(err){return _bd(e)}}}
// the hands: the far hand dribbles and the near arm guards when the ball is in the far hand
{const _po=poseOf;poseOf=function(e,o){const P0=_po(e,o);try{const b=G&&G.b;if(!P0||!P0.hand||!b||b.st!='held'||b.h!==e||e.bh!==-1)return P0;const k=e.act&&e.act.k;
   if(['shot','lay','dunk','gather','pass','fake','spin'].includes(k)||(k=='cross'&&e.act.t<HB.move))return P0;
   const face=o.face,LD=face>0?'R':'L',OF=face>0?'L':'R',H=o.H,shift=(LD=='R'?1:-1)*2*.1*H*(o.wf||1);
   const ballHand=P0.hand[LD],guard=P0.hand[OF];if(!ballHand||!guard)return P0;P0.hand[OF]=ballHand.slice();P0.hand[LD]=[guard[0]+shift,guard[1]];P0.eb[LD]=face;P0.eb[OF]=face}catch(err){}return P0}}
