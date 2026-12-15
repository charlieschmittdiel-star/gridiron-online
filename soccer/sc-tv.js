'use strict';
// Broadcast camera (EA FC's "TV" view): a camera high in the main stand on the halfway line, looking across the pitch.
// Real perspective (the far touchline is smaller and higher up the screen, the near one bigger), a closer view that
// pans and tilts with the play, players scaled by how far away they are, and a full stadium: tiered stands on all
// sides with a crowd that jumps when it gets loud, a roof with floodlights and the ground's name, advertising boards on
// both touchlines and the roof's shadow on the grass on sunny days. It only changes how the match is drawn; the match
// itself plays the same. Clicking a player still works. Switch: Broadcast camera (Cameras & replay); off gives the old
// top-down view. Needs the one-line PROJ hook in s-draw.js. Load it after sc-feel.js and sc-fx.js (it wraps camera,
// drawStadium, drawPitch, drawPlayer, drawFig, drawBall and drawHUD) and leaves the originals alone.
{const add=[['Presentation','tvcam','Broadcast camera','A TV camera from the main stand like EA FC: real perspective, a closer view that follows the play, bigger players and a full stadium with tiered stands, a roof and floodlights. Off: the old top-down view.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='cam');if(c&&!/\btvcam\b/.test(c[2]))c[2]='tvcam '+c[2]}catch(e){}
// D: how far the camera is from the middle of the pitch (smaller = stronger perspective); K: how much depth is squashed
const TV={D:140,K:.24,S:20,cx:52.5,g:0,oy:0,on:0,last:0,look:0,crowd:null,ck:''};
const tvOn=()=>!!G&&feat('tvcam');
const tvU=y=>Math.min(y-34,TV.D-12),tvF=y=>TV.D/(TV.D-tvU(y)),tvG=y=>{const u=tvU(y);return u*TV.D/(TV.D-u)};
// world (x along the pitch, y across it, z up, in meters) to the screen
function tvProj(x,y,z){const u=tvU(y),f=TV.D/(TV.D-u);return[VW/2+(x-TV.cx)*f*TV.S,TV.oy+u*f*TV.S*TV.K-(z||0)*TV.S*HZ*f]}
// the screen back to the pitch (for clicks)
function tvInv(mx,my){const gs=Math.max(-TV.D+1,(my-TV.oy)/(TV.S*TV.K)),u=gs*TV.D/(TV.D+gs),f=TV.D/(TV.D-u);return[TV.cx+(mx-VW/2)/(f*TV.S),34+u]}
// ---------- the camera ----------
{const _cam=camera;camera=function(){if(!tvOn()){PROJ=null;TV.on=0;return _cam()}
  const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-(TV.last||now))/1000))||.016;TV.last=now;
  const z=OPT.zoom||1;TV.S=Math.min(VW/38,VH/21)*z;S=TV.S;
  const b=G.b;let tx=b.x,ty=b.y;if(G.ctl&&b.own!==G.ctl&&!G.auto){tx=b.x*.75+G.ctl.x*.25;ty=b.y*.75+G.ctl.y*.25}
  tx+=clamp(b.vx||0,-30,30)*.22;
  // look ahead toward the goal the ball is going to
  const k=b.own?b.own.t:G.lastTeam,want=feat('cam2')&&(G.phase=='live'||G.phase=='dead')&&k!=null&&G.dir?G.dir[k]*6:0;TV.look+=(want-TV.look)*(1-Math.exp(-dt*1.6));tx+=TV.look;
  if(!isFinite(tx))tx=52.5;if(!isFinite(ty))ty=34;
  const hw=VW/2/(TV.S*tvF(clamp(ty,0,PW)));let x0=hw-6,x1=PL+6-hw;if(x0>x1)x0=x1=PL/2;tx=clamp(tx,x0,x1);
  const K=TV.S*TV.K,gTop=-20,gBot=tvG(PW+7)-VH*.45/K;const gF=tvG(0),gN=tvG(PW),gb=tvG(clamp(ty,-2,PW+2));let tg;
  // when the whole width of the pitch fits on the screen, frame all of it and only lean a little toward the ball
  if((gN-gF)*K<VH*.84){const mid=(gF+gN)/2;tg=mid+(gb-mid)*.22}else tg=gBot<gTop?gBot:clamp(gb,gTop,gBot);
  if(!TV.on||!isFinite(TV.cx)||!isFinite(TV.g)){TV.cx=tx;TV.g=tg;TV.on=1}
  const fx=1-Math.exp(-dt*3.4),fy=1-Math.exp(-dt*2.6);TV.cx+=(tx-TV.cx)*fx;TV.g+=(tg-TV.g)*fy;
  TV.oy=VH*.55-TV.g*K;OX=VW/2-TV.cx*S;OY=TV.oy-34*S*KY;PROJ=tvProj}}
// clicking a player to switch to him (or to pass to him) goes through the same perspective
window.addEventListener('mousedown',e=>{try{if(e.target&&e.target.id=='cv'&&PROJ===tvProj&&tvOn()){const r=e.target.getBoundingClientRect(),[x,y]=tvInv(e.clientX-r.left,e.clientY-r.top);e.stopImmediatePropagation();hClick(x,y)}}catch(err){}},true);
// ---------- figures scaled by distance ----------
// each figure is drawn around its own spot on the grass with S scaled up or down while it is drawn, then put back
function tvLocal(x0,y0,k,fn){const q=tvProj(x0,y0,0),gx=q[0],gy=q[1],s0=S,pj=PROJ,S2=TV.S*k;PROJ=(x,y,z)=>[gx+(x-x0)*S2,gy+(y-y0)*S2*TV.K-(z||0)*S2*HZ];S=S2;try{return fn(gx,gy)}finally{S=s0;PROJ=pj}}
{const _dp=drawPlayer;drawPlayer=function(e){if(PROJ!==tvProj||!e||!e.p)return _dp(e);return tvLocal(e.x,e.y,tvF(e.y),()=>_dp(e))}}
if(typeof drawFig=='function'){const _df=drawFig;drawFig=function(x,y,...a){if(PROJ!==tvProj)return _df(x,y,...a);return tvLocal(x,y,tvF(y),()=>_df(x,y,...a))}}
{const _db=drawBall;drawBall=function(){if(PROJ!==tvProj||!G||!G.b)return _db();const s0=S;S=TV.S*tvF(G.b.y)*1.3;try{return _db()}finally{S=s0}}}
// the shot power bar sits over the head of your player at his size
{const _dh=drawHUD;drawHUD=function(){if(PROJ!==tvProj||!G||!G.ctl)return _dh();const s0=S;S=TV.S*tvF(G.ctl.y);try{return _dh()}finally{S=s0}}}
// ---------- the stadium ----------
const TV_ADS=['PITCH LAB','NORTHGATE BANK','VOLTA ENERGY','KICKSTER','RIVERLINE AIR','BLUECREST','MATCHDAY+','FERRO MOTORS','SUNPEAK','GOALBOX'];
function tvMix(c,t,a){const p=s=>{const m=/^#([0-9a-f]{6})$/i.exec(s||'');return m?[0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)):[100,116,139]};const A=p(c),B=p(t);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*a).toString(16).padStart(2,'0')).join('')}
// stands as slopes: [x0,x1,y0,y1,z0,z1] for the main far stand (two tiers) and the two ends
const TV_STANDS=[[-26,PL+26,-5.5,-17,.6,8.5],[-26,PL+26,-19,-28,10.5,18.5],[-6.5,-20,-6,PW+5,.6,9],[PL+6.5,PL+20,-6,PW+5,.6,9]];
function tvCrowd(){const key=G.home+':'+(feat('crowd')?1:0);if(TV.crowd&&TV.ck===key)return TV.crowd;TV.ck=key;const out=[];if(!feat('crowd')){TV.crowd=out;return out}
 const hc=R.t[G.home].col,ac=R.t[G.tm[0]===G.home?G.tm[1]:G.tm[0]].col,cols=['#e2e8f0','#94a3b8','#1f2937','#475569','#cbd5e1','#334155'],sk=SKIN;
 TV_STANDS.forEach((s,si)=>{const end=si>=2,n=si==0?2600:si==1?1700:900;for(let i=0;i<n;i++){const a=rnd(),t=rnd();let x,y,z;
   if(!end){x=s[0]+a*(s[1]-s[0]);y=s[2]+t*(s[3]-s[2]);z=s[4]+t*(s[5]-s[4])}else{x=s[0]+t*(s[1]-s[0]);y=s[2]+a*(s[3]-s[2]);z=s[4]+t*(s[5]-s[4])}
   // away fans sit together in one end
   const away=si==3&&a>.15&&a<.6,r=rnd();out.push({x,y,z,c:away?(r<.6?ac[0]:ac[1]):r<.42?hc[0]:r<.55?hc[1]:pick(cols),h:sk[(i*7+si)%sk.length],ph:rnd()*6})}});
 out.sort((p,q)=>p.y-q.y||Math.abs(q.x-52.5)-Math.abs(p.x-52.5));TV.crowd=out;return out}
function tvSlope(s,fill,edge){if(s[0]<0&&s[1]<0||s[0]>PL){poly([[s[0],s[2],s[4]],[s[1],s[2],s[5]],[s[1],s[3],s[5]],[s[0],s[3],s[4]]],fill);if(edge)line([[s[0],s[2],s[4]],[s[0],s[3],s[4]]],edge,Math.max(1.5,TV.S*.12));return}
 poly([[s[0],s[2],s[4]],[s[1],s[2],s[4]],[s[1],s[3],s[5]],[s[0],s[3],s[5]]],fill);if(edge)line([[s[0],s[2],s[4]],[s[1],s[2],s[4]]],edge,Math.max(1.5,TV.S*.12))}
function tvStadium(){const T=R.t[G.home],c0=T.col[0],c1=T.col[1],night=!!G.night;
 const sky=CX.createLinearGradient(0,0,0,VH*.6);sky.addColorStop(0,night?'#03060f':'#1a2433');sky.addColorStop(1,night?'#0a1224':'#273448');CX.fillStyle=sky;CX.fillRect(0,0,VW,VH);
 // back walls behind the top tier and the ends
 poly([[-26,-28,18.5],[PL+26,-28,18.5],[PL+26,-28,24],[-26,-28,24]],'#0c121c');
 // the stands: seats in a dark version of the home colors, each tier's front edge in the home color
 const seat=tvMix(c0,'#111827',.72),seat2=tvMix(c0,'#0b1020',.8);
 tvSlope(TV_STANDS[1],seat2,c0);poly([[-26,-17,8.5],[PL+26,-17,8.5],[PL+26,-19,10.5],[-26,-19,10.5]],'#141c2a');line([[-26,-19,10.5],[PL+26,-19,10.5]],c1,Math.max(1.5,TV.S*.1));
 tvSlope(TV_STANDS[0],seat,c0);
 [2,3].forEach(i=>{const s=TV_STANDS[i];poly([[s[0],s[2],s[4]],[s[1],s[2],s[5]],[s[1],s[3],s[5]],[s[0],s[3],s[4]]],seat);poly([[s[1],s[2],s[5]],[s[1],s[3],s[5]],[s[1],s[3],s[5]+4],[s[1],s[2],s[5]+4]],'#0c121c')});
 // the crowd
 const C=tvCrowd(),t=performance.now()/1000,hy=G.hype>0?Math.min(1.5,G.hype):0,x0=-40,x1=VW+40,y1=VH+40;
 for(const p of C){const q=tvProj(p.x,p.y,p.z);if(q[0]<x0||q[0]>x1||q[1]<-40||q[1]>y1)continue;const f=tvF(p.y),s=TV.S*f,w=s*.42,h=s*.5,j=hy?Math.abs(Math.sin(t*9+p.ph))*hy*s*.35:Math.sin(t*1.3+p.ph)*s*.02;
  CX.fillStyle=p.c;CX.fillRect(q[0]-w/2,q[1]-h-j,w,h);CX.fillStyle=p.h;CX.fillRect(q[0]-w*.28,q[1]-h-j-w*.52,w*.56,w*.52)}
 // the roof over the main stand, with the ground's name and the floodlights
 poly([[-30,-29,19.5],[PL+30,-29,19.5],[PL+30,-22,22.5],[-30,-22,22.5]],'#0a0f18');
 poly([[-30,-22,21],[PL+30,-22,21],[PL+30,-22,22.5],[-30,-22,22.5]],tvMix(c0,'#000000',.35));
 const nm=typeof stadName=='function'?stadName(G.home).toUpperCase():(T.n+' park').toUpperCase(),q=tvProj(PL/2,-22,21.75),fs=Math.max(9,TV.S*tvF(-22)*1.05);
 CX.font=`800 ${fs}px "Barlow Condensed","Arial Narrow",system-ui,sans-serif`;CX.textAlign='center';CX.textBaseline='middle';CX.fillStyle=c1;CX.fillText(nm,q[0],q[1]);
 for(let x=-24;x<=PL+24;x+=7){if(Math.abs(x-PL/2)<16)continue;const[lx,ly]=tvProj(x,-22.2,20.6),r=Math.max(2,TV.S*.28);
  if(night){const gr=CX.createRadialGradient(lx,ly,1,lx,ly,r*9);gr.addColorStop(0,'rgba(255,252,235,.55)');gr.addColorStop(1,'rgba(255,252,235,0)');CX.fillStyle=gr;CX.beginPath();CX.arc(lx,ly,r*9,0,7);CX.fill()}
  CX.fillStyle=night?'#fffbe6':'#dfe6ee';CX.fillRect(lx-r*1.6,ly-r*.6,r*3.2,r*1.2)}
 if(night){CX.fillStyle='rgba(2,6,23,.18)';CX.fillRect(0,0,VW,VH)}
 // the ground around the pitch
 poly([[-9,-5.5],[PL+9,-5.5],[PL+9,PW+8],[-9,PW+8]],night?'#16331f':'#1f4d2b')}
{const _ds=drawStadium;drawStadium=function(){if(PROJ!==tvProj||!G||!R||!R.t[G.home])return _ds();try{tvStadium()}catch(err){console.error(err);_ds()}}}
// advertising boards along both touchlines
function tvBoards(y,near){const T=R.t[G.home],L=12,lit=Math.floor(performance.now()/6000)%TV_ADS.length;for(let i=0,x=-6;x<PL+6;x+=L,i++){const a=TV_ADS[(i+lit)%TV_ADS.length],bg=i%3==0?T.col[0]:i%3==1?'#0b1220':'#14213a',fg=i%3==0?T.col[1]:'#f8fafc';
  poly([[x,y,0],[x+L-.2,y,0],[x+L-.2,y,.95],[x,y,.95]],bg);const q=tvProj(x+L/2,y,.48),f=tvF(y),fs=Math.max(7,TV.S*f*.62);if(fs<8&&!near)continue;
  CX.font=`800 ${fs}px "Barlow Condensed","Arial Narrow",system-ui,sans-serif`;CX.textAlign='center';CX.textBaseline='middle';CX.fillStyle=fg;CX.fillText(a,q[0],q[1])}
 line([[-6,y,.95],[PL+6,y,.95]],'rgba(255,255,255,.25)',1)}
{const _dp=drawPitch;drawPitch=function(){_dp();if(PROJ!==tvProj||!G||!R||!R.t[G.home])return;try{
  // the main stand's roof throws a shadow across the far side of the pitch on sunny days
  if(!G.night){poly([[-4,-3],[PL+4,-3],[PL+4,9],[-4,13]],'rgba(0,0,0,.13)')}
  // a little haze toward the far side for depth
  const[,yf]=tvProj(52.5,0,0),[,ym]=tvProj(52.5,30,0);if(ym>yf){const g=CX.createLinearGradient(0,yf,0,ym);g.addColorStop(0,'rgba(220,235,255,.07)');g.addColorStop(1,'rgba(220,235,255,0)');CX.fillStyle=g;CX.fillRect(0,yf,VW,ym-yf)}
  tvBoards(-3.2,0);tvBoards(PW+3.2,1)}catch(err){console.error(err)}}}
