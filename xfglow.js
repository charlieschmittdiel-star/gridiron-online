'use strict';
// Your X-factor lights up the ground under you (football, basketball and soccer careers, and the Neighborhood).
//  - Football: while your X-factor is working in a game. With "X-factor needs a hot streak" on, that is once you get
//    hot; otherwise it is on all game. The moment it switches on you get a flash and its name over your head.
//  - Basketball and soccer: your X-factors are always on, so once you have one it glows under you in every game
//    (with the flash when the game starts).
//  - The Neighborhood: a softer glow under you while you walk around, if you have an X-factor.
// When an X-factor makes a play (the bursts from pupxf.js / labxf.js) the glow flares up for a moment.
// It is drawn just before your player, so it sits on the ground under him, and it works in the canvas's own pixels
// so it lines up with every camera. Loaded last of the X-factor files in each page (and after hood.js in town/).
const XFG={was:false,g:null,ign:-99,fl:-99,col:'#facc15'};
const xfgC=(c,a)=>{const n=parseInt(c.replace('#',''),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${Math.max(0,Math.min(1,a)).toFixed(3)})`};
// (x,y) = your feet and z = your height, in the canvas's current coordinates; amp: how bright (1 = normal);
// top: a top-down view (the Neighborhood), where the glow is round and there is no light rising
function xfgDraw(g,x,y,z,amp,top){try{const now=performance.now()/1000,m=g.getTransform(),a=m.transformPoint({x,y}),b=m.transformPoint({x,y:y-z}),h=Math.max(8,Math.hypot(b.x-a.x,b.y-a.y));
 const u=Math.max(.45,Math.min(2.4,h/40)),rx=(top?40:24)*u,ry=top?rx*.85:9*u,col=XFG.col,fl=Math.max(0,1-(now-XFG.fl)/.7),A=(amp==null?1:amp)*(1+.8*fl),pu=.5+.5*Math.sin(now*3.2);
 g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='lighter';
 // a pool of light on the ground
 g.save();g.translate(a.x,a.y);g.scale(1,ry/rx);const gr=g.createRadialGradient(0,0,0,0,0,rx*1.7);gr.addColorStop(0,xfgC(col,.5*A));gr.addColorStop(.45,xfgC(col,.22*A));gr.addColorStop(1,xfgC(col,0));
 g.fillStyle=gr;g.beginPath();g.arc(0,0,rx*1.7,0,7);g.fill();g.restore();
 // the ring, and an X on the ground inside it (true gold: drawn over the ground, not added to its color)
 g.globalCompositeOperation='source-over';g.shadowColor=col;g.shadowBlur=8*u;g.strokeStyle=xfgC(col,(.65+.3*pu)*A);g.lineWidth=2.2*u;g.beginPath();g.ellipse(a.x,a.y,rx,ry,0,0,7);g.stroke();
 g.strokeStyle=xfgC('#fff7c2',(.35+.2*pu)*A);g.lineWidth=2*u;g.lineCap='round';const k=.62,c=Math.SQRT1_2;
 g.beginPath();g.moveTo(a.x-rx*k*c,a.y-ry*k*c);g.lineTo(a.x+rx*k*c,a.y+ry*k*c);g.moveTo(a.x+rx*k*c,a.y-ry*k*c);g.lineTo(a.x-rx*k*c,a.y+ry*k*c);g.stroke();g.shadowBlur=0;
 // sparks running around the ring
 for(let i=0;i<4;i++){const t=now*1.7+i*Math.PI/2,px=a.x+Math.cos(t)*rx,py=a.y+Math.sin(t)*ry;g.fillStyle=xfgC('#ffffff',.85*Math.min(1,A));g.beginPath();g.arc(px,py,1.7*u,0,7);g.fill()}
 // light rising from it
 g.globalCompositeOperation='lighter';const bh=top?0:h*.75;if(bh){const lg=g.createLinearGradient(0,a.y,0,a.y-bh);lg.addColorStop(0,xfgC(col,.16*A));lg.addColorStop(1,xfgC(col,0));g.fillStyle=lg;g.beginPath();g.ellipse(a.x,a.y-bh/2,rx*.7,bh/2,0,0,7);g.fill()}
 // switching on: a ring of light rushing out
 const ip=(now-XFG.ign)/.8;if(ip>=0&&ip<1){g.strokeStyle=xfgC(col,(1-ip)*.9);g.lineWidth=(4*(1-ip)+1)*u;g.beginPath();g.ellipse(a.x,a.y,rx*(1+2.2*ip),ry*(1+2.2*ip),0,0,7);g.stroke();
  g.strokeStyle=xfgC('#ffffff',(1-ip)*.7);g.lineWidth=1.5*u;g.beginPath();g.ellipse(a.x,a.y,rx*(1+1.4*ip),ry*(1+1.4*ip),0,0,7);g.stroke()}
 g.restore()}catch(e){}}
// it switches on (name: what to show over your head)
function xfgOn(name){const now=performance.now()/1000;XFG.ign=now;try{if(name&&typeof ssxBurst=='function')ssxBurst('stars',XFG.col,name,'✖')}catch(e){}}
// once: its name shows only the first time in a game (basketball and soccer: coming back from the bench just flashes)
function xfgTrack(on,name,once){if(XFG.g!==G){XFG.g=G;XFG.was=false;XFG.said=0}if(on&&!XFG.was){xfgOn(once&&XFG.said?null:name);XFG.said=1}XFG.was=!!on}
// an X-factor made a play: flare up
if(typeof pxfFx=='function'){const _f=pxfFx;pxfFx=function(...a){XFG.fl=performance.now()/1000;return _f.apply(this,a)}}
if(typeof lxFx=='function'){const _f=lxFx;lxFx=function(...a){XFG.fl=performance.now()/1000;return _f.apply(this,a)}}
// ---------- football ----------
function xfgFb(){try{if(typeof CAR!='function'||!CAR()||!feat('xf')||!G||!G.live||!P)return null;const x=xzMine();if(!x)return null;if(feat('xfzone')&&!(G.xz&&G.xz.on))return null;return x}catch(e){return null}}
if(typeof sprite=='function'&&typeof careerMe=='function'){const _sp=sprite;sprite=function(p,t,...a){try{if(G&&G.live&&p&&R&&p.pid===R.me&&!p.gone&&CAR()&&p===careerMe()&&!G.rp){const x=xfgFb();xfgTrack(!!x,x&&`X-factor: ${x[1]}`);
  if(x){const s=P2(p.x,p.y);xfgDraw(X,s[0],s[1],34*scY(p.y),1)}}}catch(e){}return _sp.call(this,p,t,...a)}}
// ---------- basketball and soccer ----------
const xfgLab=()=>{try{return typeof CAREER=='function'&&CAREER()&&feat('xf')&&R&&R.car&&Array.isArray(R.car.xf)&&R.car.xf.length>0&&G&&G.live&&!G.rp&&!G.viewer&&!G.auto}catch(e){return false}};
if(typeof drawPlayer=='function'&&typeof CA!='undefined'&&typeof myEnt=='function'){const _dp=drawPlayer;drawPlayer=function(e,...a){try{if(e&&e.p&&R&&R.car&&e.p.id===R.car.id&&e===myEnt()){const on=xfgLab();
  xfgTrack(on,on&&(R.car.xf.length==1&&XF[R.car.xf[0]]?`X-factor: ${XF[R.car.xf[0]][0]}`:`${R.car.xf.length} X-factors`),1);
  if(on){const q0=P(e.x,e.y,0),q1=P(e.x,e.y,CA.sport=='hoops'?6.5:1.8);xfgDraw(CX,q0[0],q0[1],Math.abs(q0[1]-q1[1]),1)}}}catch(x){}return _dp.call(this,e,...a)}}
// the Neighborhood in town/ only knows what the game tells it when it opens: add your X-factors
if(typeof tlInit=='function'){const _ti=tlInit;tlInit=function(...a){const m=_ti.apply(this,a);try{if(m&&feat('xf')&&R&&R.car&&Array.isArray(R.car.xf))m.xf=R.car.xf.map(k=>XF[k]?XF[k][0]:k)}catch(e){}return m}}
// ---------- the Neighborhood ----------
function xfgHood(){try{if(typeof TOWN!='undefined')return!!(TOWN.st&&Array.isArray(TOWN.st.xf)&&TOWN.st.xf.length);
  return!!(typeof feat=='function'&&feat('xf')&&R&&R.me&&R.xfOn&&(R.xfU||[]).includes(R.xfOn))}catch(e){return false}}
if(typeof hdPerson=='function'){const _hp=hdPerson;hdPerson=function(g,x,y,a,ph,o,...r){try{if(typeof HD!='undefined'&&HD&&HD.me&&!HD.drive&&o===HD.look&&x===HD.me.x&&y===HD.me.y&&xfgHood())xfgDraw(g,x+1,y+3,28,.9,1)}catch(e){}return _hp.call(this,g,x,y,a,ph,o,...r)}}
