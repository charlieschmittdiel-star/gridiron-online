'use strict';
// Camera turns with the play (football player cameras), one switch on the Game features page.
//  - Third person: the camera swings around behind your player toward the way he is running, and for the
//    quarterback in the pocket toward your throw. It swings only part of the way and is capped,
//    so the field never spins out of view.
//  - First person: the view turns toward the way you are running (not only left/right), and the quarterback looks
//    toward his throw even if "First-person view turns with the player" is off.
// Backpedaling (running mostly backwards) does not spin the camera around. W, A, S, D and the pull-back throw still
// work relative to downfield, exactly as before. Wraps pcPre() from pcam2.js; pcam.js reads the extra angle PC.tw.
{const add=[['Presentation','pctilt','Camera turns with your run','On by default. In the third-person and first-person cameras the view turns toward the way you are running, and when you are the quarterback it turns toward where you are aiming your throw. Backpedaling never spins the camera around. W, A, S and D and the pull-back throw still work relative to downfield.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const PC3={t:0,tw:0,v:null};
const pcWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// how far (radians) the camera should turn away from straight downfield for this player, in this view
// where the QB camera points: toward the throw (your aim), or straight downfield when you are not aiming. It does not follow the vision cone.
function pcThrowAng(f){try{if(P.aim&&typeof aimT=='function'&&typeof qbIsMe=='function'&&qbIsMe()){const t=aimT(),dx=t[0]-f.x,dy=t[1]-f.y;if(Math.hypot(dx,dy)>.8)return Math.atan2(dy,dx)}}catch(e){}return pcHeading(f)}
function pcTilt(f,v){const b=P.b,h=pcHeading(f);
 const qb=f===P.off[0]&&f.s=='O'&&G.poss=='U'&&(b.st=='qb'||b.st=='pre')&&!P.run&&typeof qLook=='function';
 if(qb){const a=pcThrowAng(f);if(a==null||!isFinite(a))return 0;const d=pcWrap(a-h);return v=='1'?clamp(d,-1.4,1.4):clamp(d*.65,-1,1)}
 if(f.fall)return null;
 const sp=Math.hypot(f.vx||0,f.vy||0);if(sp<1.5)return null;
 const d=pcWrap(Math.atan2(f.vy||0,f.vx||0)-h);
 if(Math.abs(d)>2.1)return null;           // backpedaling: leave the camera alone
 const w=Math.min(1,(sp-1.5)/2.5);         // eases in as he speeds up, so small shuffles don't swing it
 return v=='1'?clamp(d*.85*w,-1.6,1.6):clamp(d*.6*w,-.9,.9)}
{const _pp=pcPre;pcPre=function(){_pp();try{const now=performance.now()/1000,dt=Math.min(.1,PC3.t?now-PC3.t:1/60);PC3.t=now;const v=pcView();
  if(!feat('pctilt')||v=='s'){PC.tw=0;PC3.tw=0;PC3.v=v;return}
  const f=pcFocus();if(!f){PC.tw=0;return}
  if(PC3.v!==v){PC3.tw=0;PC3.v=v}
  const t=pcTilt(f,v);
  if(v=='1'){PC.tw=0;PC3.tw=0;      // first person: the existing head angle (PC.hd) already has its own smoothing
   if(t!=null)PC.hd=t;return}
  // third person: ease toward the target angle (back to straight when there is none)
  const tgt=t==null?0:t;PC3.tw+=(tgt-PC3.tw)*(1-Math.exp(-dt*2.6));PC.tw=PC3.tw}catch(e){PC.tw=0}}}
