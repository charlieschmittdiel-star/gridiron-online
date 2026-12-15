'use strict';
// Timed headers (Pitch Lab). When a ball in the air is coming down at head height near the player you control, the
// Shoot button becomes the Header button, with its own timer: a ring closes in on your player as the ball drops, and
// you press Shoot as it meets the inner ring. The closer to that moment, the better:
//  - you win more headers against the man marking you (heading, strength and height still count),
//  - an attacking header near goal is more likely to be on target and to go in (up/down picks the corner),
//  - anywhere else it's a firmer, more accurate header the way you push (or upfield / away from your goal).
// Too early or too late and it's a weak, wild header (or you lose the duel). Press it only once per ball. If you don't
// press, the game heads it for you the old way. Works in attack and defence, manager and career.
// Switch: "Timed headers" (FC-style play). Wraps hKey, ballStep, userControls and drawPlayer. Load it after sc-play3.js
// (so its key check runs before "charge before the ball arrives").
{const add=[['FC-style play','head2','Timed headers','When a ball in the air drops near your player, Shoot is the header button: press it as the closing ring meets your player. Better timing wins more headers and puts them on target.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='att');if(c&&!c[2].split(' ').includes('head2'))c[2]+=' head2'}catch(e){}
const HD_IDEAL=.2,HD_WIN=.42,HD_LOOK=1.6;   // press this long before the ball arrives; how far off still counts; how far ahead the ring shows
const hdOn=()=>feat('head2')&&G&&G.phase=='live'&&!G.auto&&!G.rp&&!G.viewer&&!G.tut&&!G.drill&&!G.paused&&!G.sp;
const hdAer=e=>(e.p.sk.hd||50)+(e.p.sk.str||50)*.35+((e.p.ht||180)-180)*.7;
// when and where the ball comes down through head height within reach of e (null if it doesn't)
function hdChance(e){const b=G.b;if(!e||e.off||!b||b.own||b.kind=='shot'&&b.shot)return null;if(b.from===e&&(b.t||0)<.5)return null;
 const z0=b.z||0,vz=b.vz||0;if(z0<.6&&vz<1)return null;const g=b.g&&b.g>9.8?b.g:9.8,run=Math.max(5,topSpd(e)*.85);
 for(let t=.04;t<=HD_LOOK+.5;t+=.02){const z=z0+vz*t-g/2*t*t;if(z<.7)return null;if(z>2.75)continue;if(vz-g*t>3)continue;   // still climbing fast: it'll go over
  const x=b.x+b.vx*t,y=b.y+b.vy*t,d=Math.hypot(x-e.x,y-e.y);if(d<=1.1+run*t)return{t,x,y,z,d}}return null}
// the key: Shoot while a header is on
{const _hk=hKey;hKey=function(code,down){try{if(code=='Space'&&hdOn()&&G.ctl&&!(G.b.own)){const e=G.ctl,H=G.hd;
   if(H&&H.e===e){return}                                   // one press per ball (and swallow the key-up)
   if(down){const c=hdChance(e);if(c&&c.t<=HD_LOOK+.2){const err=Math.abs(c.t-HD_IDEAL),q=clamp(1-err/HD_WIN,0,1);G.hd={e,q,c,age:0,early:c.t>HD_IDEAL};return}}}}catch(err){console.error(err);G.hd=null}
  return _hk(code,down)}}
// while a header is on (ring showing or armed) and you aren't steering, your man attacks the ball instead of drifting
// back to his spot
{const _uc=userControls;userControls=function(e,dt){const r=_uc(e,dt);try{if(feat('head2')&&G&&e===G.ctl&&!G.b.own&&!moveVec()&&hdOn()){const H=G.hd&&G.hd.e===e?G.hd:null,c=hdChance(e)||(H&&H.c);
   if(c&&(H||c.t<=HD_LOOK)){const d=Math.hypot(c.x-e.x,c.y-e.y);if(d>.3){const v=topSpd(e)*Math.min(1,d/1.2);e.tx=(c.x-e.x)/d*v;e.ty=(c.y-e.y)/d*v}else{e.tx=e.vx*.3;e.ty=e.vy*.3}return true}}}catch(err){}return r}}
// the header itself, the moment the ball reaches him
function hdResolve(H){const e=H.e,b=G.b,k=e.t,s=G.dir[k],gx=goalX(s),own=goalX(-s),q=H.q;
 // who goes up with him
 const O=G.ent.filter(o=>!o.off&&o.t!==k&&dist(o,e)<(o.pos=='GK'?2.4:1.9)),gk=O.find(o=>o.pos=='GK'&&Math.abs(o.x-goalX(-G.dir[o.t]))<16.5&&Math.abs(o.y-34)<20);
 let best=null,bs=-1e9;O.forEach(o=>{const v=o===gk?((o.p.sk.han||60)+(o.p.sk.pos||60))/2+22:hdAer(o);const w=v-dist(o,e)*6+rnd()*14;if(w>bs){bs=w;best=o}});
 // timing is worth about as much as a big edge in heading: perfect ~80% against an equal man, badly mistimed ~40%
 const mine=hdAer(e)+(q-.4)*40+rnd()*14,win=!best||rnd()<clamp(.5+(mine-bs)/90,.06,.94);
 e.act={k:'head',t:0};G.ev.push('head');b.offside=null;
 const tag=q>.8?'Perfect header!':q>.5?'Good header':H.early?'Header: too early':'Header: too late';
 if(!win){// they win it: the keeper claims it, or it's headed away
  if(best===gk&&rnd()<.5+(gk.p.sk.han||60)/250){b.x=gk.x;b.y=gk.y;b.z=0;give(gk);gk.cd.dec=1;say(`${gk.p.ln} claims it`,1);return}
  const so=G.dir[best.t];b.kind='loose';b.vx=so*(8+rnd()*6);b.vy=(rnd()-.5)*10;b.vz=3.5+rnd()*1.5;b.lt=best;b.from=best;b.to=null;best.act={k:'head',t:0};bx(best,'int');say(`${best.p.ln} wins it in the air`,1);return}
 const mv=moveVec(),dG=Math.hypot(gx-e.x,34-e.y),facing=(gx-e.x)*s>0;
 if(dG<20&&facing&&Math.abs(e.y-34)<20){// a header at goal
  b.own=e;give(e);const ay=mv&&Math.abs(mv[1])>.3?34+Math.sign(mv[1])*(GW/2-.5):null;shoot(e,.5+.4*q,ay);const S=b.shot;
  if(S){let xg=clamp(.42*Math.exp(-dG/7)*((e.p.sk.hd||50)/62)*(.45+1.15*q)*(best?.82:1),.02,.8);const goal=rnd()<xg;S.goal=goal;S.onT=goal||rnd()<.25+.5*q;
   if(goal){const ty=ay!=null?clamp(ay,GY0+.6,GY1-.6):(rnd()<.5?GY0+.6:GY1-.6);b.vy=(ty-e.y)/S.T}
   // from head height: down into the goal, or over if it's off target high
   const T=S.T||.6,zt=S.onT?.4+rnd()*1.4:(rnd()<.5?2.7+rnd():.3);b.z=Math.min(2.4,H.c.z);b.vz=(zt-b.z+4.9*T*T)/T}
  e.act={k:'head',t:0};say(tag,1);return}
 // a header anywhere else: where you push, or up the pitch / clear
 let ux,uy;if(mv){ux=mv[0];uy=mv[1]}else{const back=Math.abs(e.x-own)<30;ux=s;uy=back?Math.sign(e.y-34||1)*.6:(rnd()-.5)*.5;const l=Math.hypot(ux,uy);ux/=l;uy/=l}
 const wild=(1-q)*.6,ang=Math.atan2(uy,ux)+(rnd()-.5)*wild*2,v=7+q*8;b.own=null;b.kind='loose';b.x=e.x;b.y=e.y;b.z=Math.min(2.4,H.c.z);
 b.vx=Math.cos(ang)*v;b.vy=Math.sin(ang)*v;b.vz=2.5+q*2.5;b.t=0;b.lt=e;b.from=e;b.to=null;b.shot=null;G.lastTeam=k;
 // aimed at a teammate if one is that way
 try{const T=onT(k).filter(r=>!r.off&&r!==e&&r.pos!='GK').map(r=>{const dx=r.x-e.x,dy=r.y-e.y,d=Math.hypot(dx,dy)||1;return{r,d,c:(dx*Math.cos(ang)+dy*Math.sin(ang))/d}}).filter(o=>o.c>.85&&o.d<v*1.6).sort((a,c)=>a.d-c.d)[0];if(T)b.to=T.r}catch(err){}
 say(tag,1)}
{const _bs=ballStep;ballStep=function(dt){try{const H=G&&G.hd;if(H){H.age+=dt;const b=G.b,e=H.e;
   if(!feat('head2')||G.phase!='live'||G.auto||e.off||b.own||b.kind=='shot'&&b.shot||H.age>HD_LOOK+1||(b.z||0)<=0&&(b.vz||0)<=0)G.hd=null;
   else{const d=Math.hypot(b.x-e.x,b.y-e.y);if(d<1.3&&b.z>.8&&b.z<2.9){G.hd=null;hdResolve(H);return}}}}catch(err){console.error(err);if(G)G.hd=null}return _bs(dt)}}
// the timer: a ring closing in on your man, with the inner ring as the moment to press
{const _dp=drawPlayer;drawPlayer=function(e){_dp(e);try{if(!hdOn()||e!==G.ctl||G.b.own)return;const H=G.hd&&G.hd.e===e?G.hd:null,c=H?null:hdChance(e);if(!H&&(!c||c.t>HD_LOOK))return;
  const [gx,gy]=P(e.x,e.y,0),r0=Math.max(10,S*.75),ry=k=>k*(PROJ?.5:.45);CX.save();
  if(H){const col=H.q>.8?'#22c55e':H.q>.5?'#facc15':'#f87171';CX.strokeStyle=col;CX.lineWidth=3;CX.beginPath();CX.ellipse(gx,gy,r0,ry(r0),0,0,7);CX.stroke();
   CX.font='800 11px system-ui';CX.textAlign='center';CX.textBaseline='top';CX.fillStyle=col;P3FT.call(CX,H.q>.8?'PERFECT':H.q>.5?'GOOD':H.early?'EARLY':'LATE',gx,gy+ry(r0)+3)}
  else{const f=clamp((c.t-HD_IDEAL)/(HD_LOOK-HD_IDEAL),-.5,1),R=r0*(1+Math.max(0,f)*2.4),ok=Math.abs(c.t-HD_IDEAL)<HD_WIN*.2;
   CX.strokeStyle='rgba(255,255,255,.75)';CX.lineWidth=2;CX.beginPath();CX.ellipse(gx,gy,r0,ry(r0),0,0,7);CX.stroke();
   CX.strokeStyle=ok?'#22c55e':'#facc15';CX.lineWidth=ok?4:2.5;CX.beginPath();CX.ellipse(gx,gy,R,ry(R),0,0,7);CX.stroke();
   CX.font='800 11px system-ui';CX.textAlign='center';CX.textBaseline='top';CX.fillStyle='#fde68a';const K=typeof keyNames3=='function'?keyNames3().shs:'Space';P3FT.call(CX,`HEADER · ${K}`,gx,gy+ry(R)+3)}
  CX.restore()}catch(err){}}}
// the controls page
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('head2'))return h;const K=typeof keyNames3=='function'?keyNames3().sh:'Space';return h+`<table class="t"><tr><th colspan="2">Headers</th></tr><tr><td>Header (ball in the air near you): press as the ring closes in</td><td><kbd>${K}</kbd></td></tr></table>`}}
