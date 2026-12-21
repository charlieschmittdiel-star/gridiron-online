'use strict';
// Effects for superstar abilities and X-factors, drawn around your player (football, basketball, soccer). Everything
// here works in the canvas's own pixels: each game tells it, while drawing your player, where his feet are on the
// screen and how tall he is (ssxMe), so it lines up in every camera mode. It draws:
//  - the aura on the ground under you while an ability is on (ssxAura), drawn before your player so it sits beneath,
//  - a burst when an ability kicks in: rings, particles of its kind, a quick color flash at the screen edge and its
//    name rising above your head (ssxBurst),
//  - particles while it stays on (ssxTrail): sparks, stars, flames, ice, speed streaks or ground shockwaves,
//  - a celebration when you score with one on (ssxCele).
// Call ssxFrame(g) once per frame after the game has drawn everything.
const SSX={p:[],r:[],c:[],q:[],fl:null,last:0,me:null,pv:null,v:[0,0]};
const ssxA=(c,a)=>{const h=c.replace('#','');const n=parseInt(h.length==3?h.split('').map(x=>x+x).join(''):h.slice(0,6),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${Math.max(0,Math.min(1,a)).toFixed(3)})`};
const ssxR=(a,b)=>a+Math.random()*(b-a);
// where your player is this frame, in device pixels (x,y = feet, h = height in pixels)
function ssxMe(g,x,y,z){try{const m=g.getTransform(),a=m.transformPoint({x,y}),b=m.transformPoint({x,y:y-z});const h=Math.max(8,Math.hypot(b.x-a.x,b.y-a.y));
  const now=performance.now()/1000;if(SSX.me&&now-SSX.me.t<.25){const dt=Math.max(.001,now-SSX.me.t);SSX.v=[(a.x-SSX.me.x)/dt,(a.y-SSX.me.y)/dt]}else SSX.v=[0,0];
  SSX.me={x:a.x,y:a.y,h,u:Math.max(.45,Math.min(2.4,h/40)),uc:Math.max(.85,Math.min(1.45,Math.sqrt(h/40))),t:now};
  if(SSX.q.length){const q=SSX.q.splice(0);q.forEach(f=>{if(now-f.t<1.2)f.fn()})}}catch(e){}}
const ssxHere=()=>SSX.me&&performance.now()/1000-SSX.me.t<.2?SSX.me:null;
function ssxAdd(o){if(SSX.p.length<420)SSX.p.push(o)}
// one particle of a kind, near (x,y)
function ssxPart(k,x,y,u,col,big){const a=ssxR(0,Math.PI*2),sp=(big?ssxR(60,190):ssxR(20,70))*u;
 if(k=='spark')ssxAdd({k,x,y:y-ssxR(.2,.8)*u*40,vx:Math.cos(a)*sp*1.4,vy:Math.sin(a)*sp*1.4-30*u,ay:160*u,t:0,d:ssxR(.25,.55),s:ssxR(1.5,2.6)*u,col});
 else if(k=='stars')ssxAdd({k,x:x+ssxR(-14,14)*u,y:y-ssxR(.1,1)*u*40,vx:Math.cos(a)*sp*.6,vy:-ssxR(20,60)*u-(big?60*u:0),ay:-10*u,t:0,d:ssxR(.5,1),s:ssxR(3,6)*u,col,rot:ssxR(0,6),vr:ssxR(-5,5)});
 else if(k=='flame')ssxAdd({k,x:x+ssxR(-12,12)*u,y:y-ssxR(0,.3)*u*40,vx:ssxR(-12,12)*u+(big?Math.cos(a)*sp*.5:0),vy:-ssxR(40,90)*u-(big?40*u:0),ay:-30*u,t:0,d:ssxR(.35,.7),s:ssxR(5,9)*u,col});
 else if(k=='ice')ssxAdd({k,x:x+ssxR(-16,16)*u,y:y-ssxR(.1,1.1)*u*40,vx:Math.cos(a)*sp*.5,vy:Math.sin(a)*sp*.3+(big?0:12*u),ay:10*u,t:0,d:ssxR(.6,1.1),s:ssxR(2.5,4.5)*u,col,rot:ssxR(0,6),vr:ssxR(-2,2)});
 else if(k=='streak'){const v=SSX.v,m=Math.hypot(v[0],v[1]);let dx=-1,dy=0;if(m>20){dx=-v[0]/m;dy=-v[1]/m}else{dx=Math.cos(a);dy=Math.sin(a)*.4}
  ssxAdd({k,x:x+ssxR(-8,8)*u,y:y-ssxR(.15,.9)*u*40,vx:dx*ssxR(120,220)*u,vy:dy*ssxR(120,220)*u,ay:0,t:0,d:ssxR(.18,.35),s:ssxR(10,22)*u,col})}
 else if(k=='shock'){if(big||Math.random()<.35)SSX.r.push({x,y,u,col,t:0,d:big?.8:.55,r1:big?70:34})}
 else if(k=='conf')ssxAdd({k,x:x+ssxR(-10,10)*u,y:y-u*40*ssxR(.6,1.2),vx:Math.cos(a)*sp*1.3,vy:-ssxR(120,260)*u,ay:340*u,t:0,d:ssxR(1,1.6),s:ssxR(3,5)*u,col,rot:ssxR(0,6),vr:ssxR(-9,9)})}
// an ability kicks in
function ssxBurst(k,col,name,ic){const m=ssxHere();if(!m)return void SSX.q.push({t:performance.now()/1000,fn:()=>ssxBurst(k,col,name,ic)});SSX.fl={col,t:0,d:.45};const u=m.u;
 SSX.r.push({x:m.x,y:m.y,u,col,t:0,d:.7,r1:58},{x:m.x,y:m.y,u,col:'#ffffff',t:-.08,d:.6,r1:40});
 for(let i=0;i<26;i++)ssxPart(k=='shock'||k=='streak'?'spark':k,m.x,m.y,u,i%3?col:'#ffffff',1);if(k=='shock'||k=='streak')for(let i=0;i<10;i++)ssxPart(k,m.x,m.y,u,col,1);
 if(name)SSX.c.push({s:`${ic||'★'} ${name.toUpperCase()}`,col,t:0,d:1.9})}
// while it stays on
function ssxTrail(k,col,dt){const m=ssxHere();if(!m)return;const rate={spark:22,stars:10,flame:26,ice:12,streak:28,shock:3}[k]||12;let n=rate*dt;while(n>0){if(Math.random()<n)ssxPart(k,m.x,m.y,m.u,col,0);n--}}
// scoring with an ability on
function ssxCele(cols,txt){const m=ssxHere();if(!m)return void SSX.q.push({t:performance.now()/1000,fn:()=>ssxCele(cols,txt)});SSX.fl={col:cols[0],t:0,d:.7};for(let i=0;i<60;i++)ssxPart('conf',m.x,m.y,m.u,cols[i%cols.length],1);for(let i=0;i<14;i++)ssxPart('stars',m.x,m.y,m.u,'#fde68a',1);
 SSX.r.push({x:m.x,y:m.y,u:m.u,col:cols[0],t:0,d:.9,r1:80});if(txt)SSX.c.push({s:txt,col:cols[0],t:0,d:2.2,big:1})}
// the glow on the ground under you (drawn before your player)
function ssxAura(g,x,y,z,col,t,k){ssxMe(g,x,y,z);const m=SSX.me;if(!m)return;g.save();g.setTransform(1,0,0,1,0,0);const u=m.u,rx=21*u,ry=8*u,pu=.5+.5*Math.sin(t*6);
 g.globalCompositeOperation='lighter';const gr=g.createRadialGradient(m.x,m.y,0,m.x,m.y,rx*1.5);gr.addColorStop(0,ssxA(col,.55));gr.addColorStop(.6,ssxA(col,.22));gr.addColorStop(1,ssxA(col,0));
 g.fillStyle=gr;g.beginPath();g.ellipse(m.x,m.y,rx*1.5,ry*1.5,0,0,7);g.fill();g.strokeStyle=ssxA(col,.75+.25*pu);g.lineWidth=2*u;g.beginPath();g.ellipse(m.x,m.y,rx*(1+.08*pu),ry*(1+.08*pu),0,0,7);g.stroke();
 g.lineWidth=1.2*u;g.strokeStyle=ssxA('#ffffff',.5);const a0=t*2.4;g.beginPath();g.ellipse(m.x,m.y,rx*.72,ry*.72,0,a0,a0+2.2);g.stroke();g.beginPath();g.ellipse(m.x,m.y,rx*.72,ry*.72,0,a0+Math.PI,a0+Math.PI+2.2);g.stroke();
 if(k=='ice'||k=='stars')for(let i=0;i<4;i++){const a=t*1.5+i*Math.PI/2,px=m.x+Math.cos(a)*rx*1.1,py=m.y+Math.sin(a)*ry*1.1;g.fillStyle=ssxA('#ffffff',.8);g.beginPath();g.arc(px,py,1.6*u,0,7);g.fill()}
 g.restore()}
function ssxStar(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill()}
// update and draw everything, once per frame, after the game has drawn
function ssxFrame(g){if(!g)return;const now=performance.now()/1000,dt=Math.min(.05,Math.max(0,now-(SSX.last||now)));SSX.last=now;
 if(!SSX.p.length&&!SSX.r.length&&!SSX.c.length&&!SSX.fl)return;
 g.save();g.setTransform(1,0,0,1,0,0);const W=g.canvas.width,H=g.canvas.height;
 if(SSX.fl){const f=SSX.fl;f.t+=dt;const a=Math.max(0,1-f.t/f.d)*.32;if(a<=0)SSX.fl=null;else{const gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.75);gr.addColorStop(0,ssxA(f.col,0));gr.addColorStop(1,ssxA(f.col,a));g.fillStyle=gr;g.fillRect(0,0,W,H)}}
 g.globalCompositeOperation='lighter';
 SSX.r=SSX.r.filter(r=>{r.t+=dt;if(r.t<0)return true;const f=r.t/r.d;if(f>=1)return false;const R=(8+r.r1*f)*r.u;g.strokeStyle=ssxA(r.col,(1-f)*.9);g.lineWidth=(3.5*(1-f)+.8)*r.u;g.beginPath();g.ellipse(r.x,r.y,R,R*.38,0,0,7);g.stroke();return true});
 SSX.p=SSX.p.filter(p=>{p.t+=dt;if(p.t>=p.d)return false;p.vy+=(p.ay||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.vr)p.rot+=p.vr*dt;const f=p.t/p.d,a=1-f;
  if(p.k=='conf'){g.globalCompositeOperation='source-over';g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillStyle=ssxA(p.col,Math.min(1,a*1.6));g.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);g.restore();g.globalCompositeOperation='lighter';return true}
  if(p.k=='spark'){g.strokeStyle=ssxA(p.col,a);g.lineWidth=p.s;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.04,p.y-p.vy*.04);g.stroke()}
  else if(p.k=='stars'){g.fillStyle=ssxA(p.col,a);g.save();g.translate(p.x,p.y);g.rotate(p.rot);ssxStar(g,0,0,p.s*(.6+.4*Math.sin(p.t*14)));g.restore()}
  else if(p.k=='flame'){const r=p.s*(1-f*.6),gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r);gr.addColorStop(0,ssxA('#fff7ae',a*.9));gr.addColorStop(.4,ssxA(p.col,a*.7));gr.addColorStop(1,ssxA(p.col,0));g.fillStyle=gr;g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill()}
  else if(p.k=='ice'){g.strokeStyle=ssxA(p.col,a);g.lineWidth=Math.max(1,p.s*.3);g.save();g.translate(p.x,p.y);g.rotate(p.rot);for(let i=0;i<3;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(-p.s,0);g.lineTo(p.s,0);g.stroke()}g.restore()}
  else if(p.k=='streak'){const m=Math.hypot(p.vx,p.vy)||1;g.strokeStyle=ssxA(p.col,a*.8);g.lineWidth=Math.max(1,p.s*.12);g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx/m*p.s,p.y-p.vy/m*p.s);g.stroke()}
  return true});
 g.globalCompositeOperation='source-over';const m=ssxHere()||SSX.me;
 SSX.c=SSX.c.filter(c=>{c.t+=dt;return c.t<c.d});
 if(m){let off=0;for(let i=SSX.c.length-1;i>=0;i--){const c=SSX.c[i],u=m.uc||1,f=c.t/c.d,pop=c.t<.18?.6+.4*Math.sin(c.t/.18*Math.PI/2)*1.12:1,a=f>.8?(1-f)/.2:1;
  const fs=(c.big?18:13)*u*pop,h=fs+10*u,y=m.y-m.h-16*u-off-h/2-c.t*14*u;off+=h+6*u;g.font=`800 ${fs}px "Trebuchet MS",sans-serif`;g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(c.s).width+16*u;g.globalAlpha=a;g.fillStyle='rgba(8,12,20,.78)';g.beginPath();if(g.roundRect)g.roundRect(m.x-w/2,y-h/2,w,h,h/2);else g.rect(m.x-w/2,y-h/2,w,h);g.fill();
  g.strokeStyle=c.col;g.lineWidth=2*u;g.stroke();g.shadowColor=c.col;g.shadowBlur=10*u;g.fillStyle='#fff';g.fillText(c.s,m.x,y+1);g.shadowBlur=0;g.globalAlpha=1}}
 g.restore()}
