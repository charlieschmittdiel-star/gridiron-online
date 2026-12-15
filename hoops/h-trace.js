'use strict';
// Ball path arc + green made-shot effects. Loaded after h-tw10.js (wraps hStep, shotLand, ftResolve, drawHUD).
//  Arc:   every shot leaves a curved line behind the ball, following its real flight. It stays for a moment after the
//         shot and fades. A miss is a white-orange line, a make turns the whole arc green.
//  Green: a made shot (field goal, three, dunk or free throw) pops a green ring and flash at the rim, green sparkles
//         fly out of the net and a green "+2" / "+3" / "+1" floats up. Threes and dunks are bigger.
{const add=[['Presentation','arc','Ball path arc','A curved line traces the ball\'s flight on every shot and fades after.'],
 ['Presentation','makefx','Green made-shot effects','A green burst at the rim, green sparkles and a green arc when a shot goes in.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='look');if(c)c[2]+=' arc makefx'}catch(e){}
const TRC={hold:.55,fade:.6,maxPts:90,ring:.75,pop:1.1,spark:.9};
// ---------- the arc: sample the ball every step, finish the line when the shot ends ----------
function trState(){if(!G.trk)G.trk=[];if(!G.mkfx)G.mkfx=[];return G}
function trSample(dt){const b=G.b;if(!b)return;const T=G.trk;let cur=G.trkCur;
 if(b.st=='shot'){
  if(!cur||!cur.live){cur=G.trkCur={live:true,made:false,age:0,hx:b.hx,pts:[[b.sx,b.sy,b.sz]]};T.push(cur)}
  const p=cur.pts[cur.pts.length-1];cur.blk=!!b.blk;if(Math.abs(p[0]-b.x)+Math.abs(p[1]-b.y)+Math.abs(p[2]-(b.z||0))>.05&&cur.pts.length<TRC.maxPts)cur.pts.push([b.x,b.y,b.z||0])}
 else if(cur&&cur.live){cur.live=false;if(!cur.blk)cur.pts.push([cur.hx,25,RIM])}                          // the ball reached the rim (a block just ends the line)
 T.forEach(t=>{if(!t.live)t.age+=dt});G.trk=T.filter(t=>t.live||t.age<TRC.hold+TRC.fade)}
function trDrawArcs(){const T=G.trk;if(!T||!T.length)return;CX.save();CX.lineCap='round';CX.lineJoin='round';
 T.forEach(t=>{if(t.pts.length<2)return;const fade=t.live?1:1-Math.max(0,t.age-TRC.hold)/TRC.fade;if(fade<=0)return;
  const q=t.pts.map(p=>P(p[0],p[1],p[2])).filter(p=>isFinite(p[0])&&isFinite(p[1]));if(q.length<2)return;
  const col=t.made?'74,222,128':'253,186,116',n=q.length;
  // soft wide glow, then the line itself brightening toward the ball
  CX.lineWidth=Math.max(5,S*.6);CX.strokeStyle=`rgba(${col},${.16*fade})`;CX.beginPath();CX.moveTo(q[0][0],q[0][1]);for(let i=1;i<n;i++)CX.lineTo(q[i][0],q[i][1]);CX.stroke();
  CX.lineWidth=Math.max(2.2,S*.24);
  for(let i=1;i<n;i++){const a=(.25+.75*i/n)*fade;CX.strokeStyle=`rgba(${t.made?'134,239,172':'255,237,213'},${a})`;CX.beginPath();CX.moveTo(q[i-1][0],q[i-1][1]);CX.lineTo(q[i][0],q[i][1]);CX.stroke()}});
 CX.restore()}
// ---------- the green burst ----------
function mkSpawn(hx,pts,big){if(!G||G.rp)return;trState();const sp=[],n=big?34:20;
 for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=(big?7:5)*(.4+Math.random()*.9);
  sp.push({x:hx,y:25,z:RIM-.3,vx:Math.cos(a)*v*.7,vy:Math.sin(a)*v*.5,vz:3+Math.random()*(big?9:6),c:['#4ade80','#22c55e','#86efac','#bbf7d0'][i%4],r:1.4+Math.random()*1.6})}
 G.mkfx.push({hx,pts,big,t:0,sp})}
function mkStep(dt){const L=G.mkfx;if(!L||!L.length)return;L.forEach(f=>{f.t+=dt;f.sp.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=26*dt;if(p.z<0){p.z=0;p.vz*=-.25;p.vx*=.7;p.vy*=.7}})});
 G.mkfx=L.filter(f=>f.t<Math.max(TRC.pop,TRC.ring,TRC.spark)+.1)}
function mkDraw(){const L=G.mkfx;if(!L||!L.length)return;CX.save();
 L.forEach(f=>{const c=P(f.hx,25,RIM);if(!isFinite(c[0])||!isFinite(c[1]))return;const k=f.big?1.35:1;
  // flash on the rim
  if(f.t<.35){const a=1-f.t/.35,r=S*(1.6+f.t*5)*k,g=CX.createRadialGradient(c[0],c[1],0,c[0],c[1],r);g.addColorStop(0,`rgba(187,247,208,${.85*a})`);g.addColorStop(.5,`rgba(74,222,128,${.45*a})`);g.addColorStop(1,'rgba(34,197,94,0)');CX.fillStyle=g;CX.beginPath();CX.arc(c[0],c[1],r,0,Math.PI*2);CX.fill()}
  // two expanding rings flat on the "air" at rim height
  [0,.14].forEach((d,i)=>{const t=f.t-d;if(t<0||t>TRC.ring)return;const u=t/TRC.ring,rx=S*(.9+u*(i?3.4:5)*k);CX.strokeStyle=`rgba(${i?'134,239,172':'74,222,128'},${(1-u)*.9})`;CX.lineWidth=Math.max(1.5,S*.28*(1-u)+1);CX.beginPath();CX.ellipse(c[0],c[1],rx,rx*.42,0,0,Math.PI*2);CX.stroke()});
  // sparkles
  if(f.t<TRC.spark){const a=1-f.t/TRC.spark;f.sp.forEach(p=>{const q=P(p.x,p.y,p.z);if(!isFinite(q[0]))return;CX.globalAlpha=Math.max(0,a);CX.fillStyle=p.c;const r=Math.max(1.2,S*.11*p.r);CX.fillRect(q[0]-r,q[1]-r,r*2,r*2)});CX.globalAlpha=1}
  // the floating score
  if(f.t<TRC.pop){const u=f.t/TRC.pop,txt='+'+f.pts;CX.globalAlpha=Math.min(1,(1-u)*2.2);CX.font=`900 ${Math.round(20+(f.big?8:0))}px system-ui,sans-serif`;CX.textAlign='center';CX.textBaseline='middle';
   const y=c[1]-S*1.8-u*S*3.2;CX.lineWidth=4;CX.strokeStyle='rgba(2,44,22,.85)';CX.strokeText(txt,c[0],y);CX.fillStyle='#4ade80';CX.fillText(txt,c[0],y);CX.globalAlpha=1}});
 CX.restore()}
// ---------- hooks ----------
{const _st=hStep;hStep=function(dt){_st(dt);try{if(!G||G.rp||!G.ent||!G.b)return;trState();if(feat('arc'))trSample(dt);else{G.trk=[];G.trkCur=null}if(feat('makefx'))mkStep(dt);else G.mkfx=[]}catch(e){console.error(e)}}}
// a made field goal: green arc and burst (made = the score went up)
{const _sl=shotLand;shotLand=function(){const b=G.b,e=b&&b.sh,pts=b&&b.pts,typ=b&&b.typ,hx=b&&b.hx,pre=e?G.sc[e.t]:0;_sl();
  try{if(e&&G.sc[e.t]>pre){if(G.trkCur&&G.trkCur.live)G.trkCur.made=true;if(feat('makefx'))mkSpawn(hx,pts,pts==3||typ=='dunk')}}catch(x){console.error(x)}}}
// a made free throw: the burst (no arc, the free throw has its own drop)
{const _fr=ftResolve;ftResolve=function(){const f=G.ft,mk=f&&f.last,e=f&&f.e;_fr();try{if(mk&&e&&feat('makefx'))mkSpawn(hoopX(G.dir[e.t]),1,false)}catch(x){console.error(x)}}}
// drawn after the court and players, before the scoreboard
{const _dh=drawHUD;drawHUD=function(){try{if(G&&!G.rp&&CX){if(feat('arc'))trDrawArcs();if(feat('makefx'))mkDraw()}}catch(e){console.error(e)}_dh()}}
