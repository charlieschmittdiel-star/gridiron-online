'use strict';
// A realistic crowd for Hardwood Lab, drawn with the shared fans in ../fans.js instead of colored blobs: fans with real
// proportions, skin tones and hair, most of them in the home team's jerseys, hoodies and caps, the rest in everyday
// clothes, the odd sign or phone held up. They used to be painted into the arena picture, which the Hoop Land-style
// camera lays flat in perspective (squashing the far rows); now the picture keeps only the seats, boards and
// courtside seats and the fans are drawn standing up every frame, right after it, at the size their distance calls
// for. They shuffle a little, and stand, jump and throw their arms up when the game gets loud. Also the live front-row
// fans (h-arena.js: they still bob, wave towels and foam fingers and do the wave) and the old plain arena.
// Turned on and off with the existing Crowd switch. Needs ../fans.js. Load it after h-gfx.js, h-view.js and h-arena.js;
// it replaces mkStands (the same picture without painted fans) and wraps blit, pvBlit, arFan and drawArena.
(function(){
if(typeof FANKIT!='object')return;
// ---------- the arena picture: same stands, rows, boards and courtside seats as h-gfx.js, minus the painted fans ----------
if(typeof mkStands=='function'){
mkStands=function(t){const T=R.t[t],c=document.createElement('canvas');c.width=AW*PXC;c.height=AH*PXC;const x=c.getContext('2d'),X=v=>(v-AX0)*PXC,Y=v=>(v-AY0)*PXC,iy=1/KY;
 let seed=t*7919+5;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const bg=x.createLinearGradient(0,0,0,c.height);bg.addColorStop(0,'#05070d');bg.addColorStop(.5,'#0c1222');bg.addColorStop(1,'#05070d');x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);
 const cols=['#e2e8f0','#94a3b8','#475569','#f87171','#60a5fa','#fbbf24','#34d399','#a78bfa','#f472b6','#1f2937','#fde68a','#0f172a'],skins=SKIN,hair=['#1f160f','#3b2314','#6b4423','#c8a165','#111','#d6d3d1'];
 const person=()=>{};   // the fans themselves are drawn upright every frame (hcFans below), not painted into the picture

 // far stands (behind the far sideline): rows climb away from the court
 for(let row=0;row<17;row++){const y=-6.2-row*1.35,dim=1-row*.035;x.fillStyle=row%2?'#111827':'#0f172a';x.fillRect(X(-24),Y(y-1.35),(CW+48)*PXC,1.35*PXC);for(let px=-23;px<CW+23;px+=.92+r()*.25){if(Math.abs(((px+200)%20)-10)<.7)continue;if(r()<.08)continue;person(X(px),Y(y),1,false,dim)}}
 // near stands (seen from behind) and the baseline stands
 for(let row=0;row<12;row++){const y=CH+6.8+row*1.35,dim=.92-row*.04;x.fillStyle=row%2?'#0b1120':'#0f172a';x.fillRect(X(-24),Y(y-1.35),(CW+48)*PXC,1.35*PXC);for(let px=-23;px<CW+23;px+=.95+r()*.25){if(Math.abs(((px+200)%20)-10)<.7)continue;if(r()<.06)continue;person(X(px),Y(y),1.05,true,dim)}}
 [[-27,-9],[CW+9,CW+27]].forEach(([a,b])=>{for(let px=a;px<b;px+=1.4)for(let y=-4;y<CH+5;y+=1.05){if(r()<.12)continue;person(X(px+r()*.4),Y(y),.95,false,.75)}});
 // LED ribbon boards and courtside seats
 x.fillStyle='#020617';x.fillRect(X(-24),Y(-6.1),(CW+48)*PXC,.9*PXC);const rg=x.createLinearGradient(X(-24),0,X(CW+24),0);rg.addColorStop(0,T.col[0]);rg.addColorStop(.5,shade(T.col[0],1.25));rg.addColorStop(1,T.col[0]);x.fillStyle=rg;x.fillRect(X(-24),Y(-5.95),(CW+48)*PXC,.6*PXC);
 x.fillStyle=T.col[1];x.font=`800 ${Math.round(.5*PXC*iy)}px system-ui`;x.textAlign='center';x.textBaseline='middle';for(let px=-14;px<CW+20;px+=24)x.fillText(`${T.n.toUpperCase()}  ·  ${R.season?'SEASON '+R.season:''}`,X(px),Y(-5.65));
 x.fillStyle='#020617';x.fillRect(X(-24),Y(CH+5.1),(CW+48)*PXC,.9*PXC);x.fillStyle=rg;x.fillRect(X(-24),Y(CH+5.25),(CW+48)*PXC,.6*PXC);
 for(let px=-4;px<CW+4;px+=1.3){if(px>14&&px<80)continue;x.fillStyle='#1e293b';x.fillRect(X(px),Y(-5.2)-.7*PXC*iy,.9*PXC,.7*PXC*iy);if(r()<.6)person(X(px+.45),Y(-4.9),1,false,1)}
 for(let px=-4;px<CW+4;px+=1.3){x.fillStyle='#1e293b';x.fillRect(X(px),Y(CH+4.6)-.6*PXC*iy,.9*PXC,.6*PXC*iy);if(r()<.55)person(X(px+.45),Y(CH+4.7),1,true,1)}
 // the scorer's table
 x.fillStyle='#0f172a';x.fillRect(X(36),Y(-5)-1.1*PXC*iy,22*PXC,1.1*PXC*iy);x.fillStyle=T.col[0];x.fillRect(X(36),Y(-5)-1.1*PXC*iy,22*PXC,.35*PXC*iy);
 return c}
 try{TEX={}}catch(e){}}
// ---------- the fans in the stands, upright, every frame ----------
const HC={k:'',fans:null};
function hcList(){const T=R.t[G.home],k=G.home+':'+T.col.join();if(HC.k===k&&HC.fans)return HC.fans;HC.k=k;
 const P_=FANKIT.palette(G.home*7919+11,T.col,null,90,0).home,r=FANKIT.rng(G.home*389+7),a=[],L=()=>P_[r()*P_.length|0],SG=['DEFENSE!',"LET'S GO!",'MVP','3!!','#1 FAN','D-FENSE'];
 for(let row=0;row<17;row++){const y=-6.2-row*1.35;for(let x=-23;x<CW+23;x+=.92+r()*.25){if(Math.abs(((x+200)%20)-10)<.7||r()<.08)continue;a.push({x,y,sc:1,dim:1-row*.035,L:L(),ph:r()*6.3,sign:r()<.03?SG[r()*SG.length|0]:null,row})}}
 for(let row=0;row<12;row++){const y=CH+6.8+row*1.35;for(let x=-23;x<CW+23;x+=.95+r()*.25){if(Math.abs(((x+200)%20)-10)<.7||r()<.06)continue;a.push({x,y,sc:1.05,dim:.92-row*.04,L:L(),ph:r()*6.3,back:1,row,near:1})}}
 [[-27,-9],[CW+9,CW+27]].forEach(([x0,x1])=>{for(let x=x0;x<x1;x+=1.4)for(let y=-4;y<CH+5;y+=1.05){if(r()<.12)continue;a.push({x:x+r()*.4,y,sc:.95,dim:.8,L:L(),ph:r()*6.3,end:1})}});
 a.sort((p,q)=>p.y-q.y);return HC.fans=a}
const hcScale=y=>typeof arF=='function'?arF(y):(typeof pvF=='function'&&PROJ===pvProj?pvF(y):1);
// one fan, with the sign he holds up
function hcOne(c,f,x,y,h,up){FANKIT.blit(c,x,y,h,f.L,{up,back:!!f.back,dim:f.dim});
 if(f.sign&&h>6){const w=h*1.05,sh=h*.42,sy=y-h*1.02;c.globalAlpha=f.dim;c.fillStyle='#f8fafc';c.fillRect(x-w/2,sy-sh,w,sh);c.fillStyle=R.t[G.home].col[0];c.font=`900 ${Math.round(sh*.6)}px system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(f.sign,x,sy-sh/2,w*.92);c.globalAlpha=1}}
function hcFans(){if(!G||!R||!R.t[G.home]||!feat('crowd'))return;const t=performance.now()/1000,hy=G.hype>0?Math.min(1.5,G.hype):0,list=hcList();
 // rows that the live front-row fans (h-arena.js) already fill
 const live=typeof ar2=='function'&&ar2()&&!(typeof arLow=='function'&&arLow()),small=VW<900,skip=f=>live&&!f.end&&(f.near?!small&&f.row==0:(small?f.row==0:f.row<=2));
 if(hy<=.35){// everybody sits: whole sections at once; each section shuffles a little on its own
  if(!list.rows)list.rows=FANKIT.rows(list,16,(a,b)=>a.y===b.y&&a.end===b.end);
  let ahead=1; // sections just off the screen get their picture early, one per frame, so a moving camera never stutters
  for(const s of list.rows){const f0=s.f[0];if(skip(f0))continue;const q=P(s.x0,s.y,0);if(q[1]<-40||q[1]>VH+40)continue;const k=S*hcScale(s.y),h=1.6*k*f0.sc;if(h<1)continue;
   const off=q[0]+(s.x1-s.x0)*k<-30||q[0]>VW+30;if(off&&(!ahead||s.p.length))continue;if(off)ahead=0;
   FANKIT.section(CX,s,q[0],q[1]-Math.sin(t*1.1+s.ph)*h*.012,k,h*1.5,(c,f,x,y,z)=>hcOne(c,f,x,y,h*z,false),off)}
  return}
 for(const f of list){if(skip(f))continue;
  const q=P(f.x,f.y,0);if(q[0]<-30||q[0]>VW+30||q[1]<-40||q[1]>VH+40)continue;const k=S*hcScale(f.y),h=1.6*k*f.sc;if(h<1)continue;
  const loud=(f.ph*7|0)%3!=0,j=loud?Math.abs(Math.sin(t*8+f.ph))*hy*h*.22:Math.sin(t*1.1+f.ph)*h*.012;
  hcOne(CX,f,q[0],q[1]-j,h,loud&&hy>.6&&!f.sign)}}
// right after the stands picture is put on the screen (flat arena view and Hoop Land-style view)
if(typeof blit=='function'){const _bl=blit;blit=function(img,x0,y0,px,id,...a){const r=_bl(img,x0,y0,px,id,...a);if(id==='s')try{hcFans()}catch(err){console.error(err)}return r}}
if(typeof pvBlit=='function'){const _pb=pvBlit;pvBlit=function(c,...a){const r=_pb(c,...a);if(c&&typeof PV=='object'&&c===PV.s)try{hcFans()}catch(err){console.error(err)}return r}}
// ---------- the live front-row fans (h-arena.js), drawn as real fans ----------
const FR={pal:null,k:''};
function frPal(){const T=R.t[G.home],k=G.home+':'+T.col.join();if(FR.k!==k){FR.k=k;const ai=G.tm?(G.tm[0]===G.home?G.tm[1]:G.tm[0]):null,A=ai!=null?R.t[ai]:null;FR.pal=FANKIT.palette(G.home*53+3,T.col,A?A.col:null,40,10)}return FR.pal}
if(typeof arFan=='function'){const _af=arFan;arFan=function(f,t,hy,homeJ,wx){if(!G||!R)return _af(f,t,hy,homeJ,wx);try{
  const q=P(f.x,f.y,0);if(q[0]<-20||q[0]>VW+20||q[1]<-30||q[1]>VH+30)return;const k=S*arF(f.y),h=k*HZ*2.3,w=k*.62;
  const excited=f.away?hy*.4:hy+homeJ,inWave=wx>-50&&Math.abs(f.x-wx)<3.2,up=inWave||excited*f.ex>.75,bob=Math.abs(Math.sin(t*(up?9:2.2)+f.ph))*(up?.35:.07)*h,y=q[1]-bob-(inWave?h*.25:0),x=q[0];
  if(!f.L){const P_=frPal(),i=Math.floor(Math.abs(Math.sin(f.x*12.9898+f.y*78.233))*43758)%1e6;f.L=f.away?P_.away[i%P_.away.length]:P_.home[i%P_.home.length]}
  FANKIT.blit(CX,x,y,h*1.05,f.L,{up:up&&!f.prop,back:!f.far});
  if(f.prop){const a=Math.sin(t*10+f.ph)*w*.3,hx=up?x+w*.7-a:x+w*.8,hyy=up?y-h*1.15:y-h*.95;CX.strokeStyle=f.L.top;CX.lineWidth=Math.max(1,w*.26);CX.lineCap='round';CX.beginPath();CX.moveTo(x+w*.45,y-h*.55);CX.lineTo(hx,hyy);CX.stroke();
   if(f.prop=='towel'){const sw=Math.sin(t*(up?14:5)+f.ph)*w*.6;CX.fillStyle=R.t[G.home].col[1];CX.fillRect(hx-w*.2+sw,hyy-w*.9,w*.9,w*.6)}
   else if(f.prop=='finger'){CX.fillStyle=R.t[G.home].col[0];CX.fillRect(hx-w*.25,hyy-w*1.3,w*.5,w*1.1);CX.fillRect(hx-w*.08,hyy-w*1.9,w*.16,w*.7)}
   else if(f.prop=='sign'&&f.far){CX.fillStyle='#f8fafc';CX.fillRect(x-w*1.4,y-h*1.25,w*2.8,w*1.2);CX.fillStyle=R.t[G.home].col[0];CX.font=`900 ${Math.max(5,Math.round(w*.75))}px system-ui`;CX.textAlign='center';CX.textBaseline='middle';CX.fillText(['D!','GO!','3!!','MVP'][Math.floor(f.ph)%4],x,y-h*1.25+w*.62)}}
 }catch(err){console.error(err);return _af(f,t,hy,homeJ,wx)}}}
// ---------- the old plain arena (when the arena graphics are off) ----------
const BA={k:'',fans:null};
{const _da=drawArena;drawArena=function(){const gfx=typeof GFX=='function'&&GFX(),hlv=PROJ&&typeof HLV=='function'&&HLV();if(gfx||hlv||!G||!R||!R.t[G.home]||!feat('crowd'))return _da();
  const keep=CROWD;CROWD=[];try{_da()}finally{CROWD=keep}
  try{const T=R.t[G.home],k=G.home+':'+T.col.join();if(BA.k!==k){BA.k=k;const P_=FANKIT.palette(G.home*29+1,T.col,null,60,0).home,r=FANKIT.rng(G.home*97+5),a=[];
    for(let y=-12;y<=-3.4;y+=1.2)for(let x=-8;x<102;x+=.95){if(r()<.08)continue;a.push({x:x+(r()-.5)*.15,y,L:P_[r()*P_.length|0],ph:r()*6})}
    for(let y=55;y<=61.5;y+=1.2)for(let x=-8;x<102;x+=.95){if(r()<.08)continue;a.push({x:x+(r()-.5)*.15,y,L:P_[r()*P_.length|0],ph:r()*6,back:1})}
    a.sort((p,q)=>p.y-q.y);BA.fans=a}
   const t=performance.now()/1000,hy=G.hype>0?G.hype:0;for(const c of BA.fans){const q=P(c.x,c.y,0);if(q[1]<60||q[1]>VH-30||q[0]<-20||q[0]>VW+20)continue;const loud=hy>.35&&(c.ph*7|0)%3!=0,j=loud?Math.abs(Math.sin(t*8+c.ph))*hy*3:0;FANKIT.blit(CX,q[0],q[1]-j,S*1.5,c.L,{up:loud&&hy>.6,back:!!c.back})}}catch(err){console.error(err)}}}
})();
