'use strict';
// A realistic crowd for Pitch Lab, drawn with the shared fans in ../fans.js instead of colored squares. Fans sit in
// real rows and seats (an aisle every so often, a few empty seats), most in the home team's shirts, hoodies, caps and
// scarves, the away fans together in one end in their colors, everyone else in everyday clothes. They are bigger the
// closer they are, shuffle a little while play goes on, and stand, jump and throw their arms (and scarves) up when a
// goal goes in or the game gets loud. Works in the broadcast camera, the old top-down view and the penalty camera.
// Turned on and off with the existing Crowd switch. Needs ../fans.js. Load it after sc-tv.js, sc-fx.js and sc-cam4.js;
// it wraps tvCrowd, drawStadium and c4Backdrop and leaves the originals alone.
(function(){
if(typeof FANKIT!='object')return;
const C3={pal:null,pk:'',tv:null,td:null,c4:null};
function pal(){const H=R.t[G.home].col,A=R.t[G.tm[0]===G.home?G.tm[1]:G.tm[0]].col,k=G.home+':'+H.join()+':'+A.join();
 if(C3.pk!==k){C3.pk=k;C3.pal=FANKIT.palette(G.home*131+17,H,A,72,24);C3.tv=C3.td=C3.c4=null}return C3.pal}
const pick_=(r,a)=>a[r()*a.length|0];
const loudOf=()=>G.hype>0?Math.min(1.5,G.hype):0;
// how a fan moves: a little shuffle while play goes on; standing and jumping (arms up for most) when it gets loud
function motion(p,t,hy,s){const loud=hy>.35&&(p.ph*7|0)%3!=0;return{j:loud?Math.abs(Math.sin(t*9+p.ph))*hy*s*.3:Math.sin(t*1.1+p.ph)*s*.012,up:loud&&hy>.6&&(p.ph*13|0)%4!=0}}
// ---------- the broadcast camera ----------
function tvFans(){const P=pal();if(C3.tv)return C3.tv;const r=FANKIT.rng(G.home*977+3),side=[],ends=[];
 TV_STANDS.forEach((s,si)=>{const end=si>=2;
  if(!end){const rows=Math.max(1,Math.round(Math.abs(s[3]-s[2])/.85));for(let i=0;i<rows;i++){const t=(i+.5)/rows,y=s[2]+t*(s[3]-s[2]),z=s[4]+t*(s[5]-s[4]);
    for(let x=s[0]+.3;x<s[1];x+=.56){if(((x+260)%22)<.9||r()<.07)continue;side.push({x:x+(r()-.5)*.1,y,z,L:pick_(r,P.home),ph:r()*6})}}}
  else{const rows=Math.max(1,Math.round(Math.abs(s[1]-s[0])/.85));for(let i=0;i<rows;i++){const t=(i+.5)/rows,x=s[0]+t*(s[1]-s[0]),z=s[4]+t*(s[5]-s[4]);
    for(let y=s[2]+.3;y<s[3];y+=.56){const a=(y-s[2])/(s[3]-s[2]);if(((y+260)%18)<.9||r()<.09)continue;const away=si==3&&a>.15&&a<.6;
     if(away&&(a<.18||a>.57))continue;ends.push({x,y:y+(r()-.5)*.1,z,L:pick_(r,away?P.away:P.home),ph:r()*6})}}}});
 side.sort((p,q)=>p.y-q.y);ends.sort((p,q)=>Math.abs(q.x-52.5)-Math.abs(p.x-52.5)||p.y-q.y);C3.tv=side.concat(ends);C3.rows=FANKIT.rows(side,9,(a,b)=>a.y===b.y&&a.z===b.z);C3.ends=ends;return C3.tv}
function tvDraw(){let C=tvFans();const t=performance.now()/1000,hy=loudOf(),dim=G.night?.8:1;
 // while the crowd sits, the long side stands are drawn a section at a time (the ends run toward the camera, so every
 // fan there has his own size: they are always drawn one by one)
 if(hy<=.35){if(C3.dim!==dim){C3.dim=dim;C3.rows.forEach(s=>{s.p=[]})}let ahead=1;
  for(const s of C3.rows){const f0=s.f[0],q=tvProj(s.x0,s.y,f0.z);if(q[1]<-40||q[1]>VH+40)continue;const k=TV.S*tvF(s.y),h=k*.9,off=q[0]+(s.x1-s.x0)*k<-30||q[0]>VW+30;
   if(off&&(!ahead||s.p.length))continue;if(off)ahead=0;
   FANKIT.section(CX,s,q[0],q[1]-Math.sin(t*1.1+s.ph)*k*.012,k,h*1.2,(c,f,x,y,z)=>FANKIT.blit(c,x,y,h*z,f.L,{dim}),off)}
  C=C3.ends}
 for(const p of C){const q=tvProj(p.x,p.y,p.z);if(q[0]<-30||q[0]>VW+30||q[1]<-40||q[1]>VH+40)continue;const s=TV.S*tvF(p.y),m=motion(p,t,hy,s);
  FANKIT.blit(CX,q[0],q[1]-m.j,s*.9,p.L,{up:m.up,dim})}}
// the old flat camera's stands drew squares from tvCrowd; with this file they are drawn here instead
if(typeof tvCrowd=='function'){const _tc=tvCrowd;tvCrowd=function(){if(G&&R&&feat('crowd'))return[];return _tc()}}
// ---------- the top-down camera ----------
function tdFans(){const P=pal();if(C3.td)return C3.td;const r=FANKIT.rng(G.home*733+9),out=[];
 for(let y=-15.2;y<=-4.8;y+=.85)for(let x=-12;x<PL+12;x+=.56){if(((x+260)%22)<.9||r()<.07)continue;out.push({x:x+(r()-.5)*.1,y,L:pick_(r,P.home),ph:r()*6})}
 [[-13,-6],[PL+6,PL+13]].forEach(([a,b],e)=>{for(let x=a;x<b;x+=.85)for(let y=-3;y<PW+3;y+=.56){if(r()<.09)continue;const aw=e==1&&y>PW*.2&&y<PW*.55;out.push({x,y,L:pick_(r,aw?P.away:P.home),ph:r()*6})}});
 for(let y=PW+5;y<=PW+13.4;y+=.85)for(let x=-12;x<PL+12;x+=.56){if(((x+260)%22)<.9||r()<.07)continue;out.push({x:x+(r()-.5)*.1,y,L:pick_(r,P.home),ph:r()*6,back:1})}
 out.sort((p,q)=>p.y-q.y);C3.td=out;return out}
function tdDraw(){const C=tdFans(),t=performance.now()/1000,hy=loudOf(),dim=G.night?.8:1,h=S*.85;
 for(const p of C){const q=P(p.x,p.y,0);if(q[0]<-20||q[0]>VW+20||q[1]<-30||q[1]>VH+40)continue;const m=motion(p,t,hy,S);FANKIT.blit(CX,q[0],q[1]-m.j,h,p.L,{up:m.up,back:!!p.back,dim})}}
{const _ds=drawStadium;drawStadium=function(){if(!G||!R||!R.t[G.home]||!feat('crowd'))return _ds();
  if(typeof tvProj=='function'&&PROJ===tvProj){const r=_ds();try{tvDraw()}catch(err){console.error(err)}return r}
  if(PROJ)return _ds();
  const keep=CROWD;CROWD=[];try{_ds()}finally{CROWD=keep}try{tdDraw()}catch(err){console.error(err)}}}
// ---------- the penalty camera (the stand behind the goal) ----------
if(typeof c4Backdrop=='function'){const _cb=c4Backdrop;c4Backdrop=function(V){if(!G||!R||!feat('crowd'))return _cb(V);const keep=C4CROWD;C4CROWD={key:G.home,p:[]};let r0;try{r0=_cb(V)}finally{C4CROWD=keep}
  try{const P=pal();if(!C3.c4){const r=FANKIT.rng(G.home*311+5),a=[];for(let i=0;i<16;i++){const t=(i+.5)/16;for(let y=-24;y<92;y+=.56){if(((y+260)%18)<.9||r()<.08)continue;a.push({t,y:y+(r()-.5)*.1,L:pick_(r,P.home),ph:r()*6})}}a.sort((p,q)=>q.t-p.t);C3.c4=a}
   const s=V.s,gx=goalX(s),back=gx+s*9,t=performance.now()/1000,hy=loudOf();PROJ=V.proj;
   for(const p of C3.c4){const x=back+s*14*p.t,d=V.depth(x);if(!(d>1))continue;const q=V.proj(x,p.y,10*p.t+.2);if(q[0]<-20||q[0]>VW+20)continue;const sz=V.F/d,m=motion(p,t,hy,sz);FANKIT.blit(CX,q[0],q[1]-m.j,sz*.88,p.L,{up:m.up})}
   poly([[back-s*4,-30,0],[back-s*4,98,0],[back-s*4,98,1],[back-s*4,-30,1]],R.t[G.home].col[0])}catch(err){console.error(err)}return r0}}
})();
