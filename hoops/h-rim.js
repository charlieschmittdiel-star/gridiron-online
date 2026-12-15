'use strict';
// Shots that go in (and out) like real ones, the ball dropping through the net, and a free throw routine.
// Before: every shot flew in a straight line to the middle of the rim. A make dropped straight down in one frame
// and a miss shot off the rim center toward whoever got the rebound.
// Now (the result of the shot is still decided the moment it's taken; only the path changes):
//  Makes: clean swishes (more of them on a perfect release), bank shots off the glass from the angles where you'd
//   use the glass, front-rim and back-rim bounces that drop in, and now and then one that rolls around the rim first.
//  Misses: short off the front rim (more often on an early release), long off the back rim (late release), off the
//   glass, in-and-outs that roll around and pop out, and airballs on badly mistimed or very deep shots.
//  Through the net: the ball slows in the net, drops to the floor and bounces a couple of times.
//  Free throws: the shooter faces the rim, dribbles, comes set with the ball at his forehead, then shoots with a
//   follow-through. The ball does the same rim and net things, and a made free throw drops through and bounces
//   before he gets it back.
// Wraps shoot, ballStep, hStep, ftShoot, ftStep, ftStart and drawBall.
{const add=[['Presentation','rimfx','Rim, glass and net','Makes swish, bank in off the glass or bounce in off the rim; misses come off the front or back rim, the glass, roll in and out, or airball. The ball drops through the net. Free throws get a routine and a follow-through.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='look');if(c)c[2]+=' rimfx'}catch(e){}
const rimOn=()=>feat('rimfx')&&G&&!G.viewer;
const wpick=o=>{let s=0;for(const k in o)s+=Math.max(0,o[k]);let q=rnd()*s;for(const k in o){q-=Math.max(0,o[k]);if(q<=0)return k}return Object.keys(o)[0]};
// ---------- the plan for one shot ----------
// flight: from where it was released to a contact point; then short segments (rim hops, glass, rolls) to the end
function rimPlan(b,make,ft){const hx=b.hx,sb=hx>47?1:-1;let ux=b.sx-hx,uy=b.sy-25;const ud=Math.hypot(ux,uy);if(ud<1){ux=-sb;uy=0}else{ux/=ud;uy/=ud}
 const px=-uy,py=ux,R0=.7,C=[hx,25],Fr=[hx+ux*R0,25+uy*R0],Bk=[hx-ux*R0,25-uy*R0],d=b.dd||ud;
 const angle=Math.abs(b.sy-25)/Math.max(1,d),glass=!ft&&d>=5&&d<=21&&angle>.3&&angle<.93,layup=b.typ=='rim';
 const yb=25+clamp((b.sy-25)*.2,-2.2,2.2),board=[hx+sb*.85,yb,RIM+1.5];
 const rel=G.relFx&&G.relFx.e===b.sh&&G.relFx.t>0?G.relFx.txt||'':'',early=/EARLY/.test(rel),late=/LATE/.test(rel),g=b.rg;
 let st;
 if(make){st=layup?wpick({soft:.5,bank:Math.abs(b.sy-25)>2.5?.35:.05,front:.15,roll:.04}):
   wpick({swish:g=='perfect'?.78:g=='good'?.62:.5,bank:glass?(layup?.4:.2):0,front:.15,back:.12,roll:.05})}
 else{const air=(g=='off'&&rnd()<.6)||(d>32&&rnd()<.3)||(!layup&&!ft&&rnd()<.025);
  st=air?'air':wpick({front:.36+(early?.35:0),back:.3+(late?.35:0),glass:glass||layup?.18:0,out:.12})}
 const f={st,segs:[],to:null,ap:b.ap||RIM+4},S=(to,T,h,ev)=>f.segs.push({to,T,h:h||0,ev});
 const lift=RIM+.25;
 switch(st){
  case'swish':f.to=[hx,25,RIM+.15];break;
  case'soft':f.to=[hx+ux*.25,25+uy*.25,RIM+.3];S([hx,25,RIM-.2],.1,.1);break;
  case'front':f.to=[Fr[0],Fr[1],lift];if(make){S([hx-ux*.15,25-uy*.15,RIM-.2],.28,.9,'rim')}else{f.end='pop'}break;
  case'back':f.to=[Bk[0],Bk[1],lift];if(make){S([hx+ux*.3,25+uy*.3,RIM+.1],.3,1.4,'rim');S([hx,25,RIM-.3],.14,.1,'rim')}else{S([hx-ux*1,25-uy*1,RIM+2.4],.24,.6,'rim')}break;
  case'bank':f.to=board;f.ap=Math.max(f.ap,board[2]+2.2);S([hx-sb*.05,25,RIM-.2],.2,.15,'glass');break;
  case'glass':f.to=[board[0],25+(yb>25?1:-1)*2.3,RIM+1.7];f.ap=Math.max(f.ap,RIM+4);S([hx+px*R0*(yb>25?1:-1),25+py*R0*(yb>25?1:-1),RIM+.3],.2,.1,'glass');break;
  case'roll':case'out':{const sd=rnd()<.5?1:-1,a0=Math.atan2(uy,ux);f.to=[hx+Math.cos(a0)*R0,25+Math.sin(a0)*R0,lift];
   f.roll={a0,da:sd*Math.PI*(st=='roll'?1.35:.95),T:st=='roll'?.62:.48};if(make)S([hx,25,RIM-.3],.12,.05);else f.end='pop';break}
  case'air':f.to=[hx+ux*2.4,25+uy*2.4,RIM-1.6];f.ap=Math.max(RIM+1,(b.ap||RIM+4)-1.5);f.end='air';break}
 if(ft)f.ap=Math.max(f.ap,14);
 b.fx=f}
// where the ball is at time u after it reaches the first contact point
function rimSeg(b,u){const f=b.fx;let p=f.to.slice();
 if(f.roll){const r=f.roll;if(u<r.T){const k=u/r.T,a=r.a0+r.da*(1-Math.pow(1-k,1.6));if(!r.ev){r.ev=1;G.ev.push('rim')}
   return{p:[b.hx+Math.cos(a)*.7,25+Math.sin(a)*.7,RIM+.25+Math.sin(k*Math.PI*3)*.05],done:false}}u-=r.T;const a=r.a0+r.da;p=[b.hx+Math.cos(a)*.7,25+Math.sin(a)*.7,RIM+.25]}
 for(const s of f.segs){if(u<s.T){const k=u/s.T;if(s.ev&&!s.fired){s.fired=1;G.ev.push(s.ev=='glass'?'bounce':'rim')}
   return{p:[p[0]+(s.to[0]-p[0])*k,p[1]+(s.to[1]-p[1])*k,p[2]+(s.to[2]-p[2])*k+4*s.h*k*(1-k)],done:false}}u-=s.T;p=s.to.slice()}
 return{p,done:true}}
// one step of a planned shot (or free throw); finish() hands it back to the game when the path is done
function rimStep(b,dt,finish){const f=b.fx;b.t+=dt;
 if(b.t<b.T){const k=b.t/b.T,[tx,ty,tz]=f.to;b.x=b.sx+(tx-b.sx)*k;b.y=b.sy+(ty-b.sy)*k;b.z=b.sz+(tz-b.sz)*k+4*(f.ap-Math.max(b.sz,tz))*k*(1-k);return}
 const r=rimSeg(b,b.t-b.T);[b.x,b.y,b.z]=r.p;if(!r.done)return;
 const end=r.p.slice();b.t=b.T;f.done=1;finish();
 // the game put the ball back at the rim center: start the rebound (or the drop) from where it really is
 const n=G.b;if(!n)return;
 if(n.st=='loose'){n.x=end[0];n.y=end[1];n.z=end[2];if(f.end=='pop')n.vz=Math.max(n.vz||0,4+rnd()*2);
  if(f.end=='air'){n.vz=-2;const i=G.ev.lastIndexOf('rim');if(i>=0)G.ev.splice(i,1);say('Airball!',1.2)}}
 else if(n.st=='net'){n.x=b.hx;n.y=25;n.z=RIM-.2}}
// the ball through the net and onto the floor
function netStep(b,dt){b.t+=dt;if(!b.drop){b.drop={vz:-4,vx:(47-b.x>0?1:-1)*(.6+rnd()*.9),vy:(rnd()-.5)*1.2,n:0};b.x=b.hx||b.x;b.y=25;b.z=Math.min(b.z,RIM-.2)}
 const d=b.drop;if(b.t<.2){b.z=RIM-.2-b.t/.2*1.5;return}
 d.vz-=32*dt;b.z+=d.vz*dt;b.x+=d.vx*dt;b.y+=d.vy*dt;if(b.z<=0){b.z=0;d.vz=-d.vz*.5;if(d.vz<1.5)d.vz=0;d.vx*=.82;d.vy*=.82;if(d.n++<2)G.ev.push('bounce')}}
// ---------- shots ----------
{const _s=shoot;shoot=function(e,q){const was=G&&G.b&&G.b.st;_s(e,q);const b=G&&G.b;
  if(rimOn()&&was=='held'&&b&&b.st=='shot'&&b.sh===e&&!b.blk&&b.typ!='dunk')try{rimPlan(b,!!b.make,false)}catch(err){b.fx=null}}}
{const _bs=ballStep;ballStep=function(dt){const b=G&&G.b;
  if(b&&b.st=='shot'&&b.fx&&!b.fx.done&&!b.blk&&rimOn()){rimStep(b,dt,()=>_bs(0));return}
  if(b&&b.st=='net'&&rimOn()){netStep(b,dt);return}
  return _bs(dt)}}
// the drop keeps going through the dead-ball pause after a basket (the game doesn't move the ball then)
{const _st=hStep;hStep=function(dt){_st(dt);if(!G||!rimOn())return;const b=G.b;if(G.phase=='dead'&&b&&b.st=='net')netStep(b,dt);
  const d=G.ftDrop;if(d){d.t+=dt;if(d.t>.6)G.ftDrop=null;else netStep(d,dt)}}}
// ---------- free throws ----------
{const _fst=ftStart;ftStart=function(e,n){const r=_fst(e,n);try{if(G.ft){const hx=hoopX(G.dir[G.ft.e.t]);G.ent.forEach(o=>{o.fa=Math.atan2(25-o.y,hx-o.x)})}}catch(x){}return r}}
{const _fs=ftShoot;ftShoot=function(q){_fs(q);const b=G.b,f=G.ft;if(!f)return;const e=f.e;
  if(rimOn()){e.act={k:'shot',t:0};if(b&&b.st=='ftb'){b.dd=15;b.sh=null;try{rimPlan(b,!!b.make,true)}catch(err){b.fx=null}}}}}
{const _fs=ftStep;ftStep=function(dt){const f=G&&G.ft;if(!f||!rimOn())return _fs(dt);const e=f.e,b=G.b,hx=hoopX(G.dir[e.t]);
  // the shooter faces the rim; his animations keep running (the game doesn't move anyone during free throws)
  e.fa=Math.atan2(25-e.y,hx-e.x);e.vx=e.vy=0;if(e.act){e.act.t+=dt;if(e.act.t>.9)e.act=null}
  // dribble, then come set: ball up at the forehead while you time the meter (or just before the CPU shoots)
  if(b.st=='held'&&b.h===e&&(G.pt<=.45||f.meter||f.meter2)){if(!e.act||e.act.k!='gather')e.act={k:'gather',t:0};else e.act.t=Math.min(e.act.t,.3)}
  if(b.st=='ftb'&&b.fx&&!b.fx.done){rimStep(b,dt,()=>{const mk=b.make;_fs(0);
    // a make: it drops through the net; he gets the ball back a moment later
    if(mk){if(G.b===b){b.st='net';b.t=0;b.hx=b.hx||hx}else G.ftDrop={st:'net',t:0,hx:b.hx,x:b.hx,y:25,z:RIM-.2}}});return}
  return _fs(dt)}}
// while a made free throw drops, the shooter's ball isn't shown yet
{const _db=drawBall;drawBall=function(){const d=G&&G.ftDrop;if(!d||!G.b)return _db();const real=G.b;G.b=d;try{_db()}finally{G.b=real}}}
