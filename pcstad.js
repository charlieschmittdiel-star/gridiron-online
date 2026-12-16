'use strict';
// A real stadium for the player cameras (football). In third person and first person the field used to sit under the
// flat sideline-view picture of the stands, pinned to the top of the screen: it never turned with the camera (looking
// downfield you saw the sideline crowd straight ahead), a bare green band sat under it, and the benches, the people on
// the sideline and the living crowd were missing. Now, in those two views:
//  - stands go all the way around the field in perspective: both sidelines and both end zones, rising row by row
//    from a padded wall in the home team's color to a rim, with light towers in the corners (lit up at night)
//  - the fans are the same ones as in the sideline view (fans.js): home jerseys and hoodies, a pocket of away fans
//    behind one end zone, real sizes that shrink with distance. They jump and throw their arms up on big plays and the
//    wave runs around the bowl (with "Living crowd and sidelines" on)
//  - the benches (with "Sideline benches" on), the players, coaches and the TV camera on the far sideline are drawn in
//    3D, at the right size for how far away they are, and the coaching-box line is painted on the turf
// The sideline view is unchanged. pcam.js calls pcStadium() in place of the flat picture and pcSidelines() after the
// goal posts; vFig() and bchGround() get small wraps so the sideline people can be reused here.
{const add=[['Presentation','pcstad','Stadium in the player cameras','On by default. In the third-person and first-person cameras the stands go all the way around the field in 3D, with fans that react to big plays, and the benches and sideline are drawn at their real size. Turn it off on a slow device to get the flat stands picture back.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[1]=='pcam1')i=j});if(i<0)FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]=='cam');if(c&&!c[2].split(' ').includes('pcstad'))c[2]+=' pcstad'}catch(e){}}
const PCS={key:'',sides:null,sky:null,skyKey:null,in:0};
const PCS_R=16,PCS_RD=1.05,PCS_RISE=.62,PCS_WALL=1.3,PCS_FH=.95;   // rows, row depth (yd), rise per row, wall height, a fan's height
const PCS_Y0=-10,PCS_X0=-14;                                         // stand fronts: 10 yd off the sidelines, 14 behind the end lines
const pcsHome=()=>{try{return typeof stadHome=='function'?stadHome():(G&&G.home=='C'&&G.opp?G.opp.i:0)}catch(e){return 0}};
const pcsCols=i=>{try{const c=teamCol(i);return[c[0],c[1]||c[0]]}catch(e){return['#334155','#e2e8f0']}};
const pcsOpp=()=>{try{const h=pcsHome();if(G&&G.opp&&typeof G.opp.i=='number')return G.opp.i===h?0:G.opp.i}catch(e){}return null};
// ---------- the bowl: four sides of stands, each a list of rows of seats ----------
// a side is described in its own axes: u runs along the stand, w goes from the front wall out to the back.
// toW(u,w) turns that into field yards. Sideline rows grow longer the higher they go, so the corners are closed.
function pcsBuild(){const hm=pcsHome(),op=pcsOpp(),key=hm+':'+(op==null?'-':op)+':'+pcsCols(hm).join()+':'+(op==null?'':pcsCols(op).join());
 if(PCS.sides&&PCS.key===key)return PCS.sides;PCS.key=key;
 const P0=typeof FANKIT=='object'?FANKIT.palette(4111+hm*37,pcsCols(hm),op!=null?pcsCols(op):null,64,24):null,r=typeof FANKIT=='object'?FANKIT.rng(9001+hm*13):Math.random;
 const defs=[
  {id:'N',toW:(u,w)=>[u,PCS_Y0-w],u0:r0=>PCS_X0-r0,u1:r0=>120-PCS_X0+r0},          // far sideline (benches side)
  {id:'S',toW:(u,w)=>[u,FW-PCS_Y0+w],u0:r0=>PCS_X0-r0,u1:r0=>120-PCS_X0+r0},       // near sideline
  {id:'W',toW:(u,w)=>[PCS_X0-w,u],u0:()=>PCS_Y0,u1:()=>FW-PCS_Y0},                 // behind the left end zone
  {id:'E',toW:(u,w)=>[120-PCS_X0+w,u],u0:()=>PCS_Y0,u1:()=>FW-PCS_Y0}];             // behind the right end zone (away fans)
 const sides=defs.map(d=>{const rows=[];
  for(let k=0;k<PCS_R;k++){const w=(k+.5)*PCS_RD,z=PCS_WALL+.3+k*PCS_RISE,a=d.u0(w),b=d.u1(w),row=[];
   for(let u=a+.5;u<b-.4;u+=1.02){if(r()<.08)continue;const uu=u+(r()-.5)*.25,p=d.toW(uu,w+(r()-.5)*.12);
    const away=P0&&P0.away.length&&((d.id=='E'&&Math.abs(uu-FW/2)<18&&r()<.75)||r()<.05);
    const L=P0?(away?P0.away[r()*P0.away.length|0]:P0.home[r()*P0.home.length|0]):null;
    row.push({x:p[0],y:p[1],z,k:(r()*997)|0,a:Math.atan2(p[1]-FW/2,(p[0]-60)*.45),L})}
   rows.push(row)}
  const wB=PCS_R*PCS_RD,zB=PCS_WALL+PCS_R*PCS_RISE;
  return{id:d.id,toW:d.toW,rows,fa:d.toW(d.u0(0),0),fb:d.toW(d.u1(0),0),ba:d.toW(d.u0(wB),wB),bb:d.toW(d.u1(wB),wB),zB,
   c:d.toW((d.u0(0)+d.u1(0))/2,wB/2)}});
 PCS.sides=sides;return sides}
// the sky matches the stadium picture the sideline view uses (sampled once per picture)
function pcsSky(){let pic=null;try{const s=typeof stadGet=='function'?stadGet():null;pic=s&&s.full?s.full:(typeof STANDS!='undefined'&&STANDS?STANDS:null)}catch(e){}
 if(pic&&pic===PCS.skyKey&&PCS.sky)return PCS.sky;PCS.skyKey=pic;let top='#0b1626',bot='#1d3348';
 try{if(pic&&pic.getContext){const g=pic.getContext('2d'),px=(y)=>{const d=g.getImageData(Math.floor(pic.width*.37),Math.max(0,Math.floor(y)),1,1).data;return'#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('')};
  top=px(1);bot=px(pic.height*.1)}}catch(e){}
 PCS.sky=[top,bot];return PCS.sky}
// ---------- drawing the stands ----------
// far-away fans (a few pixels tall) are two rectangles each, collected by color and filled in one go per row:
// thousands of tiny pictures cost far more than they show
const PCS_LOD=9,PCS_B=new Map();
function pcsAdd(c,x,y,w,h){let a=PCS_B.get(c);if(!a){a=[];PCS_B.set(c,a)}const x0=Math.round(x),y0=Math.round(y);a.push(x0,y0,Math.max(1,Math.round(x+w)-x0),Math.max(1,Math.round(y+h)-y0))}
function pcsFar(x,y,h,L,up){const k=L.sz*(L.kid?.74:1),hh=h*k,sw=hh*.29*L.w;
 pcsAdd(L.top,x-sw,y-hh*.56,sw*2,hh*.56);
 pcsAdd(L.style=='cap'||L.style=='beanie'?L.hat:L.sk,x-hh*.13,y-hh*.98,hh*.26,hh*.42);
 if(up){pcsAdd(L.top,x-sw*1.25,y-hh*1.15,sw*.35,hh*.6);pcsAdd(L.top,x+sw*.9,y-hh*1.15,sw*.35,hh*.6)}}
function pcsFlush(dim){if(!PCS_B.size)return;X.globalAlpha=dim<1?Math.max(.15,dim):1;
 PCS_B.forEach((a,c)=>{if(!a.length)return;X.fillStyle=c;for(let i=0;i<a.length;i+=4)X.fillRect(a[i],a[i+1],a[i+2],a[i+3]);a.length=0});X.globalAlpha=1}
function pcsLiving(){try{return typeof XV=='object'&&typeof feat=='function'&&feat('crowd2')}catch(e){return false}}
function pcStadium(){if(!PC||!PC.c||!feat('pcstad'))return false;const sides=pcsBuild(),c=PC.c,f=PC.f,hz=PC.cy-f*Math.tan(c.p),now=performance.now()/1000;
 const hm=pcsHome(),HC=pcsCols(hm),night=!!(G&&G.night),sky=pcsSky();
 // sky, then the ground out to the stands
 const gr=X.createLinearGradient(0,0,0,Math.max(1,hz));gr.addColorStop(0,sky[0]);gr.addColorStop(1,sky[1]);X.fillStyle=gr;X.fillRect(0,0,W,Math.max(0,hz)+1);
 X.fillStyle='#174f21';X.fillRect(0,hz,W,H-hz+2);
 // camera basis, worked out once for the thousands of fans
 const ch=Math.cos(c.h),sh=Math.sin(c.h),cp=Math.cos(c.p),sp=Math.sin(c.p),cx=c.x,cy=c.y,cz=c.z,W2=W/2,CY=PC.cy;
 const T=(x,y,z,o)=>{const dx=x-cx,dy=y-cy,fw=dx*ch+dy*sh,up=z-cz;o[0]=-dx*sh+dy*ch;o[1]=up*cp+fw*sp;o[2]=fw*cp-up*sp;return o};
 // crowd mood (the same numbers the sideline view's living crowd uses)
 let e=0,wave=null;if(pcsLiving()){try{const h=vHome();e=Math.min(1,(XV.ex[h]||0)+.3*(XV.ex[vOth(h)]||0));if(XV.wave)wave=-Math.PI+2*Math.PI*XV.wave.t/XV.wave.d}catch(err){}}
 const v=[0,0,0],dim0=night?.78:1;
 // light towers in the corners, drawn first: the stands cover their poles
 const wB=PCS_R*PCS_RD,zT=PCS_WALL+PCS_R*PCS_RISE+12;
 [[PCS_X0-wB*.7,PCS_Y0-wB*.7],[120-PCS_X0+wB*.7,PCS_Y0-wB*.7],[PCS_X0-wB*.7,FW-PCS_Y0+wB*.7],[120-PCS_X0+wB*.7,FW-PCS_Y0+wB*.7]].forEach(([x,y])=>{
  if(T(x,y,zT,v)[2]<2)return;const k=f/v[2];X.strokeStyle='#64748b';X.lineWidth=Math.max(1,.5*k);X.beginPath();pcSeg(x,y,0,x,y,zT);X.stroke();
  const s0=pcSP(v),bw=4.2*k,bh=2.2*k;X.fillStyle='#1f2937';X.fillRect(s0[0]-bw/2,s0[1]-bh,bw,bh);
  X.fillStyle=night?'#fffbe6':'#e5e7eb';for(let i=0;i<4;i++)for(let j=0;j<2;j++)X.fillRect(s0[0]-bw/2+bw*(i+.15)/4,s0[1]-bh+bh*(j+.15)/2,bw*.7/4,bh*.7/2);
  if(night){const g=X.createRadialGradient(s0[0],s0[1]-bh/2,0,s0[0],s0[1]-bh/2,bw*1.6);g.addColorStop(0,'rgba(255,250,220,.45)');g.addColorStop(1,'rgba(255,250,220,0)');X.fillStyle=g;X.fillRect(s0[0]-bw*1.6,s0[1]-bh/2-bw*1.6,bw*3.2,bw*3.2)}});
 // far sides first, so the nearer stands overlap them at the corners
 const order=sides.map(s=>[Math.hypot(s.c[0]-cx,s.c[1]-cy),s]).sort((a,b)=>b[0]-a[0]);
 order.forEach(([,s])=>{
  // skip a side that is wholly behind the camera
  const pts=[[s.fa[0],s.fa[1],0],[s.fb[0],s.fb[1],0],[s.bb[0],s.bb[1],s.zB+3],[s.ba[0],s.ba[1],s.zB+3]];if(pts.every(p=>T(p[0],p[1],p[2],v)[2]<PCN))return;
  // the back wall and rim, the concrete risers, the padded front wall
  pcPoly([[s.ba[0],s.ba[1],s.zB],[s.bb[0],s.bb[1],s.zB],[s.bb[0],s.bb[1],s.zB+3.2],[s.ba[0],s.ba[1],s.zB+3.2]],typeof FANKIT=='object'?FANKIT.shade(HC[0],.45):'#1e293b');
  pcPoly([[s.ba[0],s.ba[1],s.zB+2.6],[s.bb[0],s.bb[1],s.zB+2.6],[s.bb[0],s.bb[1],s.zB+3.2],[s.ba[0],s.ba[1],s.zB+3.2]],HC[0]);
  pcPoly([[s.fa[0],s.fa[1],PCS_WALL],[s.fb[0],s.fb[1],PCS_WALL],[s.bb[0],s.bb[1],s.zB],[s.ba[0],s.ba[1],s.zB]],'#3a404d');
  X.strokeStyle='rgba(0,0,0,.28)';X.lineWidth=1;X.beginPath();
  for(let k=1;k<PCS_R;k+=1){const w=k*PCS_RD,z=PCS_WALL+k*PCS_RISE,a=s.toW(s.id=='N'||s.id=='S'?PCS_X0-w:PCS_Y0,w),b=s.toW(s.id=='N'||s.id=='S'?120-PCS_X0+w:FW-PCS_Y0,w);pcSeg(a[0],a[1],z,b[0],b[1],z)}X.stroke();
  pcPoly([[s.fa[0],s.fa[1],0],[s.fb[0],s.fb[1],0],[s.fb[0],s.fb[1],PCS_WALL],[s.fa[0],s.fa[1],PCS_WALL]],'#0f172a');
  pcPoly([[s.fa[0],s.fa[1],.2],[s.fb[0],s.fb[1],.2],[s.fb[0],s.fb[1],PCS_WALL-.25],[s.fa[0],s.fa[1],PCS_WALL-.25]],HC[0]);
  X.strokeStyle=HC[1];X.lineWidth=1.5;X.beginPath();pcSeg(s.fa[0],s.fa[1],PCS_WALL-.1,s.fb[0],s.fb[1],PCS_WALL-.1);X.stroke();
  // fans, back rows first
  if(typeof FANKIT!='object')return;
  for(let k=s.rows.length-1;k>=0;k--){const row=s.rows[k],dim=dim0*(1-Math.min(.22,k*.014));
   for(let i=0;i<row.length;i++){const q=row[i];T(q.x,q.y,q.z,v);const d=v[2];if(d<1.2)continue;const sx=W2+f*v[0]/d;if(sx<-30||sx>W+30)continue;
    let lift=0,up=false;
    if(e>.04){lift=Math.abs(Math.sin(now*(7+q.k%5)+q.k*.37+k))*.32*e;up=e>.45&&(q.k*7+k)%3!=0}
    if(wave!=null){let da=q.a-wave;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;da=Math.abs(da);if(da<.32){const kk=1-da/.32;lift=Math.max(lift,kk*.45);if(kk>.3)up=true}}
    const sy=CY-f*(v[1]+lift*cp)/d,h=PCS_FH*f/d;if(sy<-h*2||sy>H+h)continue;
    if(h<PCS_LOD){pcsFar(sx,sy,h,q.L,up);continue}
    FANKIT.blit(X,sx,sy,h,q.L,{up,dim})}
   if(k%4==0)pcsFlush(dim)}});
 return true}
// ---------- the sideline: benches, players, coaches and the TV camera ----------
const pcsBenchOn=()=>{try{return typeof bchOn=='function'&&bchOn()}catch(e){return false}};
function pcsBenches(){const by=typeof BCH=='object'?BCH.by:-2.75;
 [['U',33,57],['C',63,87]].forEach(([t,x0,x1])=>{const T=TEAM[t]||{j:'#334155'},m=(x0+x1)/2;
  [[x0+1,m-.6],[m+.6,x1-1]].forEach(([a,b])=>{const y0=by,y1=by-.45;
   pcPoly([[a,y0,.45],[b,y0,.45],[b,y0,0],[a,y0,0]],'#4b5563');                 // front of the seat
   pcPoly([[a,y0,.45],[b,y0,.45],[b,y1,.5],[a,y1,.5]],'#9ca3af');               // the seat
   pcPoly([[a,y1,.5],[b,y1,.5],[b,y1-.05,1.05],[a,y1-.05,1.05]],T.j)})});      // a team-colored back
 // the coaching-box line and the team areas
 X.strokeStyle='#ffffffb0';X.lineWidth=1.5;X.setLineDash([5,5]);gline(20,-1.83,100,-1.83);X.setLineDash([]);
 X.strokeStyle='#fde68aa0';X.lineWidth=1;[[33,57],[63,87]].forEach(([a,b])=>{gline(a,-3.6,a,-1.83);gline(b,-3.6,b,-1.83)})}
function pcSidelines(){if(!PC||!PC.c||!feat('pcstad')||typeof XV!='object'||!pcsLiving()||!P||!G)return;
 try{if(pcsBenchOn())pcsBenches();
  // reuse the sideline view's people (and its animation), nearest drawn last; vFig scales each one to its distance
  const keep=XV.sl;if(!keep)return;const c=PC.c,ch=Math.cos(c.h),sh=Math.sin(c.h),dep=o=>(o.x-c.x)*ch+(o.y-c.y)*sh;
  const srt=keep.slice().sort((a,b)=>dep(b)-dep(a));if(keep.bch)srt.bch=keep.bch;
  PCS.in=1;XV.sl=srt;try{vSideline(performance.now()/1000)}finally{XV.sl=keep;PCS.in=0}}catch(e){console.error(e);PCS.in=0}}
// the first frame in a player camera may come before the sideline view ever built its people
{const _vs=typeof vSideline=='function'?vSideline:null;if(_vs){const prev=pcSidelines;pcSidelines=function(){try{if(typeof XV=='object'&&pcsLiving()&&(!XV.sl||!!XV.sl.bch!==pcsBenchOn())){if(pcsBenchOn()&&typeof bchBuild=='function')XV.sl=bchBuild();else if(typeof slBuild=='function')XV.sl=slBuild()}}catch(e){}return prev()}}}
// a figure on the sideline, scaled to its distance from the camera (it was drawn at the sideline view's fixed size)
if(typeof vFig=='function'){const _vf=vFig;vFig=function(o,...a){if(!PCS.in||!PC.on)return _vf.call(this,o,...a);
  const v=pcCS(o.x,o.y,0);if(v[2]<1)return;const s=pcSP(v);if(s[0]<-80||s[0]>W+80)return;const k=pcK(v[2])/.8;
  X.save();try{X.translate(s[0],s[1]);X.scale(k,k);X.translate(-s[0],-s[1]);return _vf.call(this,o,...a)}finally{X.restore()}}}
// bench.js paints its flat ground (wall, turf, benches) in screen rows of the sideline view: not in a player camera
if(typeof bchGround=='function'){const _bg=bchGround;bchGround=function(...a){if(PCS.in)return;return _bg.apply(this,a)}}
