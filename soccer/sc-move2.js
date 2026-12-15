'use strict';
// Smoother movement and animation (Pitch Lab), and skill moves that follow the way you face.
//  - Smooth running ("Smooth running", Movement & dribbling): the player you control no longer snaps between the eight
//    key directions. He turns in a smooth curve toward where you push (sharper for agile players, wider at a sprint;
//    from a standstill he turns on the spot), and he speeds up and slows down at a steady rate instead of lurching.
//    The running animations are untouched.
//  - Smooth animation ("Smooth animation", Graphics & screen): the match runs 60 steps a second, but screens don't draw
//    in step with that, so players and the ball used to judder (two steps one frame, none the next). Now every frame
//    draws everyone exactly between the last two steps, and players' bodies turn smoothly to face a new direction
//    instead of flipping in one frame. Drawing only: the match plays the same.
//  - Skill moves by facing ("Skill moves follow your facing", Controls): the arrow-key moves now go by the way your
//    player faces, not the screen. Up = knock the ball on ahead of you, Down = drag it back behind you (even if you
//    are facing your own goal), Left / Right = feint to your left or right. F's step-over also goes the way you face.
//    Without the ball the arrows are still a quick step in that screen direction.
// Wraps userControls, moveAll, hStep, hDraw, hKey and skill, and leaves the originals alone. Load it after sc-extra.js.
{const add=[['Match feel','move2','Smooth running','Your player turns in a smooth curve toward where you push and speeds up and slows down steadily, instead of snapping between the eight key directions.'],
 ['Presentation','smooth2','Smooth animation','Players and the ball are drawn exactly between game steps every frame (no judder), and bodies turn smoothly to a new direction.'],
 ['Controls','skrel','Skill moves follow your facing','Arrow keys with the ball go by the way your player faces: Up knocks it on, Down drags it back behind you, Left/Right feint. F\'s step-over goes the way you face too.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{[['move','move2'],['look','smooth2'],['ctl','skrel']].forEach(([id,k])=>{const c=FCATS.find(x=>x[0]==id);if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
const mvAng=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
// ---------- smooth running ----------
{const _uc=userControls;userControls=function(e,dt){const r=_uc(e,dt);try{if(!r||!feat('move2')||!G||G.auto||e!==G.ctl||e.jk||(e.dash&&e.dash.t>0)||G.phase!='live')return r;
   const tl=Math.hypot(e.tx||0,e.ty||0),sp=Math.hypot(e.vx,e.vy);
   if(tl>.3){const ta=Math.atan2(e.ty,e.tx);let h=e._hd;
    if(h==null||sp<1.4)h=ta;   // from (almost) a standstill he just turns
    else{const d=mvAng(ta-h),agi=(e.p.sk.agi||60),w=(6.5+agi*.06)*(e.spr?.72:1)*(Math.abs(d)>2.4?1.9:1),st=w*dt;h=Math.abs(d)<=st?ta:h+Math.sign(d)*st}
    e._hd=mvAng(h);e.tx=Math.cos(h)*tl;e.ty=Math.sin(h)*tl}
   else e._hd=sp>.5?Math.atan2(e.vy,e.vx):null;
   e._lin=1}catch(err){console.error(err)}return r}}
// steady speeding up and slowing down for him (the others keep the old feel)
{const _mvA=moveAll;moveAll=function(dt,slow){try{if(!slow&&G&&G.ent)G.ent.forEach(e=>{if(!e._lin)return;e._lin=0;if(e.off||e.stun>0||!feat('move2'))return;
   const a=8+((e.p.sk.acc||60)-60)*.08,dvx=(e.tx||0)-e.vx,dvy=(e.ty||0)-e.vy,dl=Math.hypot(dvx,dvy);if(dl<1e-6)return;
   const up=Math.hypot(e.tx||0,e.ty||0)>=Math.hypot(e.vx,e.vy),st=(up?2:2.6)*a*dt;
   if(dl<=st){e.vx=e.tx||0;e.vy=e.ty||0}else{e.vx+=dvx/dl*st;e.vy+=dvy/dl*st}e.tx=e.vx;e.ty=e.vy})}catch(err){console.error(err)}return _mvA(dt,slow)}}
// ---------- smooth animation: draw between steps ----------
const MV2={acc:0,last:0,steps:0};
{const _st=hStep;hStep=function(dt){try{if(G&&G.ent){G.ent.forEach(e=>{e._ix=e.x;e._iy=e.y});const b=G.b;if(b){b._ix=b.x;b._iy=b.y;b._iz=b.z}}MV2.steps++}catch(err){}return _st(dt)}}
{const _hd=hDraw;hDraw=function(){if(!G||!feat('smooth2')||G.rp||G.viewer)return _hd();const now=performance.now(),fdt=MV2.last?Math.min(.1,(now-MV2.last)/1000):0;MV2.last=now;
  if(!G.paused&&G.live)MV2.acc+=fdt;MV2.acc-=MV2.steps/60;MV2.steps=0;MV2.acc=clamp(MV2.acc,0,1/60);const al=MV2.acc*60,saved=[];
  try{G.ent.forEach(e=>{if(e.off||e._ix==null)return;
    // the body turns to a new facing smoothly (drawing only)
    if(e.fa!=null){if(e._fs==null)e._fs=e.fa;const d=mvAng(e.fa-e._fs),w=Math.max(10,Math.abs(d)*12)*fdt;e._fs=Math.abs(d)<=w?e.fa:mvAng(e._fs+Math.sign(d)*w)}
    const jump=Math.hypot(e.x-e._ix,e.y-e._iy)>3;saved.push([e,e.x,e.y,e.fa]);if(!jump&&!G.paused){e.x=e._ix+(e.x-e._ix)*al;e.y=e._iy+(e.y-e._iy)*al}if(e._fs!=null&&!(e.jk))e.fa=e._fs});
   const b=G.b;let bs=null;if(b&&b._ix!=null&&!G.paused&&Math.hypot(b.x-b._ix,b.y-b._iy)<4){bs=[b.x,b.y,b.z];b.x=b._ix+(b.x-b._ix)*al;b.y=b._iy+(b.y-b._iy)*al;b.z=b._iz+(b.z-b._iz)*al}
   try{return _hd()}finally{saved.forEach(([e,x,y,fa])=>{e.x=x;e.y=y;e.fa=fa});if(bs){b.x=bs[0];b.y=bs[1];b.z=bs[2]}}}
  catch(err){console.error(err);saved.forEach(([e,x,y,fa])=>{e.x=x;e.y=y;e.fa=fa})}}}
// ---------- skill moves that follow the way you face ----------
const SKREL={ArrowUp:'fwd',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right'};
function skMove(code){const e=G.ctl,b=G.b,m=SKREL[code];if(!e||!m||b.own!==e||G.phase!='live'||(e.cd.am||0)>0||e.stun>0||G.meter)return false;
 const f=e.fa||0,fx=Math.cos(f),fy=Math.sin(f),v=topSpd(e),sk=e.p.sk,D=onT(opp(e.t)).filter(o=>!o.off&&o.pos!='GK'&&dist(o,e)<3.2).sort((a,c)=>dist(a,e)-dist(c,e))[0];
 if(m=='fwd'){// knock it on ahead of you and run onto it
  b.own=null;b.lt=e;b.from=e;b.to=null;b.t=-.2;b.kind=null;const kv=10+sk.spd*.03;b.vx=fx*kv;b.vy=fy*kv;b.vz=0;b.x=e.x+fx*.6;b.y=e.y+fy*.6;
  e.dash={x:fx*v*1.2,y:fy*v*1.2,t:.55};e.cd.am=1.2;e.act={k:'kick',t:0};G.ev.push('kick');
  if(D&&rnd()<clamp(.3+(sk.spd-D.p.sk.spd)/60,.1,.7)){D.stun=.5;say('Knocked it past him!',.9)}}
 else if(m=='back'){// drag it back behind you with the sole and turn with it
  const bf=f+Math.PI;e.fa=bf;e.vx=-fx*2;e.vy=-fy*2;e.dash={x:-fx*6,y:-fy*6,t:.28};if(e._dr){e._dr.a=bf;e._dr.off=.25;e._dr.ph=0}
  b.x=e.x+Math.cos(bf)*.3;b.y=e.y+Math.sin(bf)*.3;e.cd.am=1;e.act={k:'skill',t:0};
  if(D&&rnd()<clamp(.3+(sk.dri+sk.ctl-D.p.sk.tkl*2)/120,.08,.6)){D.stun=.45;say('Drag back!',.9)}}
 else{// feint to his left or right (his own left/right, whichever way he faces)
  const side=m=='left'?-1:1,px=-fy*side,py=fx*side;e.dash={x:fx*v*.35+px*v*1.05,y:fy*v*.35+py*v*1.05,t:.3};e.cd.am=.8;e.act={k:'skill',t:0};
  if(D&&rnd()<clamp(.28+(sk.dri+sk.agi-D.p.sk.tkl*2)/110,.08,.6)){D.stun=.5;say('Sold him the dummy!',.9)}}
 return true}
// arrow keys with the ball go to the facing-based moves (without the ball, the old quick step still runs)
{const _hk=hKey;hKey=function(code,down){try{if(SKREL[code]&&feat('skrel')&&typeof arrowsOn=='function'&&arrowsOn()&&G&&G.live&&!G.paused&&G.phase=='live'&&!G.tut&&G.ctl&&G.b.own===G.ctl&&!G.koHold){if(down)skMove(code);return}}catch(err){console.error(err)}return _hk(code,down)}}
// F's step-over pushes him on the way he faces, not always toward the goal
{const _sk=skill;skill=function(e){const cd=(e.cd.sk||0)>0,vx=e.vx,vy=e.vy;const r=_sk(e);try{if(!cd&&feat('skrel')&&e.fa!=null){e.vx=vx+Math.cos(e.fa)*3;e.vy=vy+Math.sin(e.fa)*3}}catch(err){}return r}}
{const _kh=keysHTML;keysHTML=function(){let h=_kh();if(feat('skrel')&&feat('arrows'))h=h.replace('Arrow toward the goal you attack','↑ (ahead of the way you face)').replace('Arrow away from that goal','↓ (behind you, whatever way you face)').replace('Body feint up or down','Feint to your left or right').replace('<kbd>↑ or ↓</kbd>','<kbd>← or →</kbd>');return h}}
