'use strict';
// B14: a livelier arena. The floor, lines, painted keys, center logo, glass backboards, LED boards and the crowd
// picture were already there (h-gfx.js, h-fx.js, h-view.js); what made it look flat was that nothing moved and
// everything sat in the same even light. This adds:
//  - live fans in the front rows on both sides: they bob, wave towels and foam fingers, jump up when the home team
//    scores or goes on a run, and every so often start a wave that rolls around the arena
//  - arena lighting: pools of light on the floor under the rigs, soft beams from the roof, a warm glow on the keys
//  - contact shadows that shrink and fade as players jump
//  - a water cooler and a towel stack at each bench, and photographers on the baseline
// Drawn over the existing arena, so it works with the flat and the Hoop Land-style view.
{const add=[['Presentation','arena2','Live arena','Fans in the front rows that cheer, jump and do the wave, arena lighting, contact shadows, coolers and photographers.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const ar2=()=>feat('arena2')&&typeof GFX=='function'&&GFX()&&G&&R&&R.t[G.home];
const ARN={fans:null,key:'',jump:0,lastSc:null,wave:-99,waveNext:25,last:0};
const arF=y=>typeof pvF=='function'&&PROJ===pvProj?pvF(y):1;
function arFans(){const k=G.home+':'+R.t[G.home].col.join();if(ARN.key===k&&ARN.fans)return ARN.fans;ARN.key=k;const T=R.t[G.home],A=R.t[G.tm[0]===G.home?G.tm[1]:G.tm[0]];
 let seed=G.home*131+7;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};const cols=['#e2e8f0','#94a3b8','#475569','#1f2937','#fde68a','#f87171','#60a5fa'];
 const L=[];
 // far side, rows right behind the LED boards (seen from the front), and the near side (seen from behind)
 for(let row=0;row<3;row++)for(let x=-22;x<CW+22;x+=1.5+r()*.5){if(Math.abs(((x+200)%20)-10)<.8||r()<.12)continue;const away=r()<.12;
  L.push({x,y:-6.9-row*1.35,far:1,c:away?pick(A.col):r()<.55?pick(T.col):cols[Math.floor(r()*cols.length)],sk:SKIN[Math.floor(r()*SKIN.length)],ph:r()*6.3,ex:.4+r()*.8,prop:r()<.08?'towel':r()<.05?'finger':r()<.03?'sign':null,away})}
 for(let row=0;row<1;row++)for(let x=-22;x<CW+22;x+=1.6+r()*.5){if(Math.abs(((x+200)%20)-10)<.8||r()<.15)continue;
  L.push({x,y:CH+7.4+row*1.35,far:0,c:r()<.5?pick(T.col):cols[Math.floor(r()*cols.length)],sk:pick(['#1f160f','#3b2314','#6b4423','#111','#c8a165']),ph:r()*6.3,ex:.4+r()*.8,prop:r()<.05?'towel':null,away:r()<.12})}
 return ARN.fans=L}
function arFan(f,t,hy,homeJ,wx){const q=P(f.x,f.y,0);if(q[0]<-20||q[0]>VW+20||q[1]<-30||q[1]>VH+30)return;const k=S*arF(f.y),h=k*HZ*2.3,w=k*.62;
 const excited=f.away?hy*.4:hy+homeJ;const inWave=wx>-50&&Math.abs(f.x-wx)<3.2;const up=inWave||excited*f.ex>.75;const bob=Math.abs(Math.sin(t*(up?9:2.2)+f.ph))*(up?.35:.07)*h;
 const y=q[1]-bob-(inWave?h*.25:0),x=q[0];
 // body and head
 CX.fillStyle=f.c;CX.fillRect(x-w/2,y-h*.62,w,h*.62);CX.fillStyle=f.sk;CX.beginPath();CX.arc(x,y-h*.78,w*.36,0,7);CX.fill();
 if(up||f.prop){CX.strokeStyle=f.far?f.sk:f.c;CX.lineWidth=Math.max(1,w*.28);CX.beginPath();const a=Math.sin(t*10+f.ph)*w*.3;
  if(up){CX.moveTo(x-w*.45,y-h*.55);CX.lineTo(x-w*.7+a,y-h*1.15);CX.moveTo(x+w*.45,y-h*.55);CX.lineTo(x+w*.7-a,y-h*1.15)}else{CX.moveTo(x+w*.45,y-h*.55);CX.lineTo(x+w*.8,y-h*.95)}CX.stroke();
  const hx=up?x+w*.7-a:x+w*.8,hyy=up?y-h*1.15:y-h*.95;
  if(f.prop=='towel'){const sw=Math.sin(t*(up?14:5)+f.ph)*w*.6;CX.fillStyle=R.t[G.home].col[1];CX.fillRect(hx-w*.2+sw,hyy-w*.9,w*.9,w*.6)}
  else if(f.prop=='finger'){CX.fillStyle=R.t[G.home].col[0];CX.fillRect(hx-w*.25,hyy-w*1.3,w*.5,w*1.1);CX.fillRect(hx-w*.08,hyy-w*1.9,w*.16,w*.7)}
  else if(f.prop=='sign'&&f.far){CX.fillStyle='#f8fafc';CX.fillRect(x-w*1.4,y-h*1.25,w*2.8,w*1.2);CX.fillStyle=R.t[G.home].col[0];CX.font=`900 ${Math.max(5,Math.round(w*.75))}px system-ui`;CX.textAlign='center';CX.textBaseline='middle';CX.fillText(['D!','GO!','3!!','MVP'][Math.floor(f.ph)%4],x,y-h*1.25+w*.62)}}}
// ---------- lights ----------
function arLights(){const t=performance.now()/1000;CX.save();
 [[23,25],[47,25],[71,25]].forEach(([x,y],i)=>{const q=P(x,y,0),rx=S*arF(y)*22;if(!isFinite(q[0]))return;const g=CX.createRadialGradient(q[0],q[1],2,q[0],q[1],rx);g.addColorStop(0,'rgba(255,244,214,.07)');g.addColorStop(1,'rgba(255,244,214,0)');CX.fillStyle=g;CX.beginPath();CX.ellipse(q[0],q[1],rx,rx*.55,0,0,7);CX.fill()});
 // beams from the roof, very faint, slowly breathing (not on small screens)
 if(VW>=900)[.22,.5,.78].forEach((fx,i)=>{const x=VW*fx,a=.035+.012*Math.sin(t*.6+i*2);const g=CX.createLinearGradient(x,0,x,VH*.75);g.addColorStop(0,`rgba(255,250,230,${a})`);g.addColorStop(1,'rgba(255,250,230,0)');CX.fillStyle=g;CX.beginPath();CX.moveTo(x-VW*.025,0);CX.lineTo(x+VW*.025,0);CX.lineTo(x+VW*.11,VH*.75);CX.lineTo(x-VW*.11,VH*.75);CX.closePath();CX.fill()});
 CX.restore()}
// ---------- props by the benches and on the baseline ----------
function arProps(){const T=R.t[G.home];[0,1].forEach(k=>{const x0=k===0?(G.dir[0]>0?18:58):(G.dir[0]>0?58:18),col=R.t[G.tm[k]].col;
  // a cooler and a towel stack at the end of the bench
  const c=x0-2.4,q0=P(c-.5,-2.6,0),q1=P(c+.5,-2.6,2.2);if(!isFinite(q0[0]))return;CX.fillStyle=col[0];CX.fillRect(q0[0],q1[1],q1[0]-q0[0],q0[1]-q1[1]);CX.fillStyle=col[1];CX.fillRect(q0[0],q1[1],q1[0]-q0[0],(q0[1]-q1[1])*.22);
  const t0=P(c+.8,-2.6,0),t1=P(c+1.6,-2.6,1);CX.fillStyle='#f8fafc';CX.fillRect(t0[0],t1[1],t1[0]-t0[0],t0[1]-t1[1])});
 // photographers kneeling on the baselines
 [[-2.4,14],[-2.4,36],[CW+2.4,15],[CW+2.4,35]].forEach(([x,y],i)=>{const q=P(x,y,0),k=S*arF(y);if(!isFinite(q[0]))return;const h=k*HZ*3.2,w=k*.9,flash=G.hype>0&&Math.sin(performance.now()/70+i*3)>.97;
  CX.fillStyle='#111827';CX.fillRect(q[0]-w/2,q[1]-h*.6,w,h*.6);CX.fillStyle=SKIN[(i*3)%SKIN.length];CX.beginPath();CX.arc(q[0],q[1]-h*.75,w*.32,0,7);CX.fill();
  CX.fillStyle='#0b0b0b';CX.fillRect(q[0]+(x<0?w*.2:-w*.9),q[1]-h*.8,w*.7,w*.45);if(flash){CX.fillStyle='rgba(255,255,255,.9)';CX.beginPath();CX.arc(q[0]+(x<0?w*.9:-w*.9),q[1]-h*.78,w*.9,0,7);CX.fill()}})}
// ---------- wiring ---------- (on phones only the first row of fans is live)
// if the device can't keep up (frames slower than ~48 fps for 3 seconds), fans and lights switch off by themselves
const arLow=()=>ARN.low===1;
{const _hd=hDraw;hDraw=function(){const t=performance.now();if(ARN.ft){const d=t-ARN.ft;if(d<250){ARN.avg=(ARN.avg||16)*.97+d*.03;if(ARN.avg>21){ARN.slow=(ARN.slow||0)+d/1000;if(ARN.slow>3&&!ARN.low){ARN.low=1;console.info('Live arena: low effects mode')}}else ARN.slow=0}}ARN.ft=t;return _hd()}}
{const _da=drawArena;drawArena=function(){_da();if(!ar2()||arLow())return;try{const t=performance.now()/1000,dt=Math.min(.1,t-(ARN.last||t));ARN.last=t;
   // a home basket makes the home crowd jump for a second
   const hk=G.tm[0]===G.home?0:1;if(ARN.lastSc&&G.sc[hk]>ARN.lastSc[hk])ARN.jump=1.2;ARN.lastSc=G.sc.slice();if(ARN.jump>0)ARN.jump-=dt;
   // the wave, when the crowd is calm
   if(ARN.wave>-50){ARN.wave+=dt*34;if(ARN.wave>CW+30){ARN.wave=-99;ARN.waveNext=t+35+Math.random()*40}}else if(t>ARN.waveNext&&!(G.hype>0)&&G.phase=='live'){ARN.wave=-25}
   const hy=clamp((G.hype||0)/1.5,0,1)+(G.q>=4&&Math.abs(G.sc[0]-G.sc[1])<=5&&G.clk<60?.35:0),hj=ARN.jump>0?1:0;
   const small=VW<900;arFans().forEach(f=>{if(small&&(!f.far||f.y<-8))return;arFan(f,t,hy,hj,ARN.wave)})}catch(e){if(!G.arErr){G.arErr=1;console.warn('arena',e)}}}}
{const _dc=drawCourt;drawCourt=function(){_dc();if(!ar2())return;try{if(!arLow())arLights();arProps()}catch(e){}}}
// contact shadows: small and dark under the feet, smaller and lighter in the air
{const _dp=drawPlayer;drawPlayer=function(e){if(ar2()&&!G.refl&&e&&e.p){try{const q=P(e.x,e.y,0),k=S*arF(e.y)*(PROJ&&typeof HV!='undefined'?HV.BIG:1),z=Math.max(0,e.z||0),f=1/(1+z*.25);
   if(isFinite(q[0])){CX.fillStyle=`rgba(0,0,0,${.38*f})`;CX.beginPath();CX.ellipse(q[0],q[1],k*.62*f,k*.2*f,0,0,7);CX.fill()}}catch(x){}}return _dp(e)}}
{const _ng=newGame;newGame=function(...a){ARN.fans=null;ARN.lastSc=null;ARN.jump=0;ARN.wave=-99;ARN.waveNext=performance.now()/1000+20;return _ng.apply(this,a)}}
// low effects mode also skips the faint floor reflections of the players
{const _db=drawBody;drawBody=function(...a){if(G&&G.refl&&arLow())return;return _db.apply(this,a)}}
