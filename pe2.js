'use strict';
// Play designer, part 2 (football):
// - Keep going (the arrow): a player keeps running the way his last leg points, all the way to the sideline or the back
//   of the end zone, so you don't have to draw a line down the whole field.
// - Ball carrier paths: on run plays the ball carrier's route is the path he runs after he gets the ball. If you carry
//   it yourself he follows the path until you steer with WASD; a CPU carrier follows it, then reads the defense.
// - QB runs: the QB keeps it (a draw, a power run, a bootleg: draw his path), a QB sneak (under center, straight ahead
//   right at the snap) and a tush push (a QB sneak with two players behind him shoving the pile forward).
// - Stock plays: QB Sneak, Tush Push, QB Draw, QB Power and QB Keeper.
// Loaded after pe.js. It wraps applyPlay, step, inp, cpuRun, cpuPlay, tackleMod and the designer (peUI, pedraw,
// pePath), so the original code stays untouched.
{const add=[['Playbook','pe2','More play designer options','Keep-going arrows (a player keeps running that way after his last point), ball carrier paths on runs, and QB runs, QB sneaks and the tush push, in the designer and in the playbook.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]=='book');if(c&&!c[2].split(' ').includes('pe2'))c[2]+=' pe2'}catch(e){}}
const pe2On=()=>typeof feat=='function'&&feat('pe2');
const pe2Kind=pl=>pl&&pl.run?(pl.tush?'tp':pl.qsn?'sn':pl.qbk?'qb':'ho'):'ho';
// ---------- stock QB plays ----------
function pe2Mk(o){const p=FOX.map((x,i)=>[x,FOY[i],[],-1,null]);Object.keys(o.at||{}).forEach(i=>{p[i][0]=o.at[i][0];p[i][1]=o.at[i][1]});Object.keys(o.r||{}).forEach(i=>{p[i][2]=o.r[i]});(o.arw||[]).forEach(i=>p[i][5]=1);
 const pl={run:1,ho:5,p};['qbk','qsn','tush'].forEach(k=>{if(o[k])pl[k]=o[k]});return pl}
const PE2_STOCK={
 'QB Sneak':pe2Mk({qbk:1,qsn:1,at:{0:[-1.9,26.5],5:[-5.5,26.5],4:[-1,32.5]},r:{1:[[12,0]],2:[[12,0]],3:[[10,0]]}}),
 'Tush Push':pe2Mk({qbk:1,qsn:1,tush:[5,4],at:{0:[-1.9,26.5],5:[-2.9,26.5],4:[-3.85,26.5],1:[-1,14],2:[-1,39],3:[-1,19]},r:{1:[[4,0]],2:[[4,0]],3:[[4,0]]}}),
 'QB Draw':pe2Mk({qbk:1,at:{0:[-5,26.5],5:[-5,29.5]},r:{0:[[5,0],[10,0]],1:[[16,0]],2:[[16,0]],3:[[12,0]]},arw:[0]}),
 'QB Power':pe2Mk({qbk:1,at:{0:[-5,26.5],5:[-5,23.8]},r:{0:[[2,3.5],[6,5],[12,5]],1:[[14,0]],2:[[14,0]],3:[[10,0]]},arw:[0]}),
 'QB Keeper':pe2Mk({qbk:1,at:{0:[-1.9,26.5],5:[-6,26.5]},r:{0:[[0,-5],[5,-11]],5:[[1,6],[4,9]],1:[[14,0]],2:[[8,0],[8,6]],3:[[10,0]]},arw:[0]})};
function pe2Stock(){for(const n in PE2_STOCK){if(pe2On())PRE[n]=clone(PE2_STOCK[n]);else delete PRE[n]}}
pe2Stock();{const _ot=optT;optT=function(k,...a){const r=_ot.call(this,k,...a);if(k=='pe2')pe2Stock();return r}}
// the CPU only sneaks on short yardage
{const _cp=cpuPlay;cpuPlay=function(...a){let n=_cp.apply(this,a);try{for(let i=0;i<4;i++){const v=allP()[n]||{};if(!(v.qsn&&G&&G.ytg>2))break;n=_cp.apply(this,a)}}catch(e){}return n}}
// ---------- in the game ----------
// keep going: add a far point in the direction of his last leg (stops at the sideline or the back of the end zone)
function pe2Ext(p){const r=p.route;if(!r.length)return;const a=r.length>1?r[r.length-2]:(p.mo&&p.mo.length?p.mo[p.mo.length-1]:[p.sx,p.sy]),b=r[r.length-1];
 let dx=b[0]-a[0],dy=b[1]-a[1];const m=Math.hypot(dx,dy);if(m<.1)return;dx/=m;dy/=m;let t=90;
 if(dx>1e-3)t=Math.min(t,(118.5-b[0])/dx);if(dx<-1e-3)t=Math.min(t,(1.5-b[0])/dx);if(dy>1e-3)t=Math.min(t,(51.6-b[1])/dy);if(dy<-1e-3)t=Math.min(t,(1.4-b[1])/dy);
 if(t>1)r.push([b[0]+dx*t,b[1]+dy*t])}
{const _ap=applyPlay;applyPlay=function(n,...a){const r=_ap.call(this,n,...a);try{const pl=allP()[n];if(!P)return r;P.pf2=null;P.pfDone=0;P.pfOff=0;if(!pl||!pe2On())return r;
  P.pf2={qbk:pl.run&&pl.qbk?1:0,qsn:pl.run&&pl.qsn?1:0,tush:pl.run&&pl.tush&&pl.tush.length?pl.tush.slice():null};if(P.pf2.qbk)P.ho=0;
  pl.p.forEach((e,i)=>{const p=P.off[i];if(p&&i<6&&e[5])pe2Ext(p)})}catch(e){console.error(e)}return r}}
// the designed path of the ball carrier on a run, one waypoint at a time (null when he's not on it)
function pe2Way(cpu){if(!pe2On()||!G||!P||!P.pf2||G.phase!='play'||P.kr||!P.run||P.pfDone||P.pfOff)return null;const b=P.b;if(b.st!='carry')return null;
 const c=b.c;if(!c||c!==P.off[P.ho]||P.rec||!c.route||!c.route.length)return null;
 while(c.ri<c.route.length&&Math.hypot(c.route[c.ri][0]-c.x,c.route[c.ri][1]-c.y)<.7)c.ri++;
 if(c.ri>=c.route.length){P.pfDone=1;return null}
 // a CPU runner leaves the path when a tackler is right in front of him
 if(cpu){const d=G.dir;if((c.x-P.L)*d>1||P.def.some(p=>!p.eng&&!p.fall&&dist(p,c)<3.2&&(p.x-c.x)*d>-.3)){P.pfDone=1;return null}}
 const w=c.route[c.ri],dx=w[0]-c.x,dy=w[1]-c.y,m=Math.hypot(dx,dy)||1;return[dx/m,dy/m,1]}
const pe2Mine=c=>G.poss=='U'&&(!CAR()||(c&&c.pid===R.me&&!(typeof autoMode=='function'&&autoMode())));
// you carry it: he follows the path until you steer (any WASD input hands him back to you for the rest of the play)
{const _in=inp;inp=function(...a){const r=_in.apply(this,a);try{if(P&&P.pf2&&G.phase=='play'&&P.b.st=='carry'&&pe2Mine(P.b.c)){if(r[2]){if(!P.pfDone&&P.b.c===P.off[P.ho])P.pfOff=1;return r}const w=pe2Way(0);if(w)return w}}catch(e){}return r}}
{const _cr=cpuRun;cpuRun=function(c,dt,...a){try{if(P&&P.pf2&&P.b.c===c){const w=pe2Way(1);if(w)return mv(c,c.x+w[0]*5,c.y+w[1]*5,c.spd*.95,dt)}}catch(e){}return _cr.call(this,c,dt,...a)}}
// tush push: the two pushers stay glued to the QB's back and the pile moves forward for a moment
function pe2Push(){const f=P&&P.pf2;if(!f||!f.tush||G.phase!='play'||P.kr||P.over)return null;const b=P.b,q=P.off[0];if(b.st!='carry'||b.c!==q||P.t>2.4||(q.x-P.L)*G.dir>2.5)return null;return q}
function pe2Tush(dt){const q=pe2Push();
 // the pile stops moving: forward progress, whistle (unless he squirted out of it)
 if(!q){const c=P.b.c;if(P.tushOn&&!P.over&&G.phase=='play'&&P.b.st=='carry'&&c===P.off[0]&&P.def.some(p=>!p.fall&&dist(p,c)<1.8)){P.tushOn=0;if(c.pid===R.me||G.poss=='U')G.msg='Forward progress.';endPlay('tackle',c.x)}else P.tushOn=0;return}P.tushOn=1;const O=P.off,d=G.dir,ps=P.pf2.tush.map(i=>O[i]).filter(p=>p&&!p.fall&&!p.gone);
 ps.forEach((p,k)=>{const tx=q.x-d*(.95+k*.95),ty=q.y,f=Math.min(1,dt*14);p.x+=(tx-p.x)*f;p.y+=(ty-p.y)*f;p.fa=d>0?0:Math.PI;p.vx=q.vx;p.vy=q.vy;p.eng=null;p.tush=1});
 const fr=P.def.filter(p=>!p.fall&&(p.x-q.x)*d>-.4&&(p.x-q.x)*d<2.2&&Math.abs(p.y-q.y)<2),str=p=>(p.sk&&p.sk.str)||60,
  push=ps.reduce((s,p)=>s+str(p),0)+str(q)*.7+P.off.slice(6).filter(o=>o.eng).length*12,res=fr.reduce((s,p)=>s+str(p)*(p.eng?.4:1),0),v=clamp(1.1+(push-res)/90,.25,2)*(1-Math.min(.6,P.t/4));
 q.x=clamp(q.x+d*v*dt,.5,119.5);fr.forEach(p=>{p.x=clamp(p.x+d*v*dt*.8,.5,119.5)})}
{const _tm=tackleMod;tackleMod=function(p,h,...a){let m=_tm.call(this,p,h,...a);try{if(pe2On()&&h&&pe2Push()===h)m*=P.t<1.2?.26:.5}catch(e){}return m}}
{const _st=step;step=function(dt,...a){const f=P&&P.pf2;if(!f||!pe2On()||G.phase!='play'||P.kr)return _st.call(this,dt,...a);
 const O=P.off,b=P.b;let stash=null;
 try{if(P.run&&b.st=='qb'){
   if(f.qsn){const q=O[0];b.st='carry';b.c=q;P.rusher=q;if(typeof sRec=='function')sRec(q,'ra');P.ho=0}
   else if(P.ho>0){const r=O[P.ho];if(r&&r.route.length){stash=[r,r.route];r.route=[]}}}}catch(e){console.error(e)}
 const r=_st.call(this,dt,...a);
 try{if(stash){stash[0].route=stash[1];stash[0].ri=0}pe2Tush(dt)}catch(e){console.error(e)}return r}}
// the QB's path on a QB run, before the snap (the other routes are drawn by the field already)
{const _df=drawField;drawField=function(...a){const r=_df.apply(this,a);try{if(pe2On()&&G&&P&&P.pf2&&P.pf2.qbk&&G.poss=='U'&&G.phase=='pre'&&!G.stPre){const q=P.off[0];if(q.route.length){X.strokeStyle='#7dd3fc';X.lineWidth=2.5;X.setLineDash([7,4]);gpath([[q.sx,q.sy],...q.route]);X.setLineDash([])}}}catch(e){}return r}}
// ---------- in the designer ----------
const PE2_D={ho:'The ball goes to the player picked below. Give him a path with the Route tool: he runs it after the handoff.',
 qb:'The QB keeps it (a draw, power or bootleg). Give him a path with the Route tool, or steer him yourself.',
 sn:'The QB lines up under center and goes straight ahead at the snap.',
 tp:'A QB sneak with the back and the tight end right behind him, shoving the pile forward.'};
function pe2NoHo(pl){return pe2On()&&pl&&pl.run&&(pl.qbk||(pl.p[pl.ho||5]&&pl.p[pl.ho||5][2].length>0))}
function pe2Set(k){const pl=PE.pl;pePush();delete pl.qbk;delete pl.qsn;delete pl.tush;if(k!='ho'&&typeof peClrTr=='function')peClrTr();pl.run=1;
 if(k!='ho'){pl.qbk=1}if(k=='sn'||k=='tp'){pl.qsn=1;pl.p[0][0]=-1.9;pl.p[0][1]=26.5;pl.p[0][4]=null}
 if(k=='tp'){pl.tush=[5,4];[[5,-2.9],[4,-3.85]].forEach(([i,x])=>{const q=pl.p[i];q[0]=x;q[1]=26.5;q[2]=[];q[3]=-1;q[4]=null;q.length=Math.min(q.length,5)})}
 if(k!='ho')PE.sel=0;peUI()}
function pe2Arw(){const q=PE.pl.p[PE.sel];if(!q)return;pePush();if(q[5])q.length=5;else{while(q.length<5)q.push(null);q[5]=1}peUI()}
{const _pt=peType;peType=function(r,...a){if(!r&&PE&&PE.pl){delete PE.pl.qbk;delete PE.pl.qsn;delete PE.pl.tush}return _pt.call(this,r,...a)}}
{const _tr=peTr;peTr=function(k,...a){if(k&&PE&&PE.pl){delete PE.pl.qbk;delete PE.pl.qsn;delete PE.pl.tush}return _tr.call(this,k,...a)}}
{const _pu=peUI;peUI=function(...a){const r=_pu.apply(this,a);try{if(pe2On()&&$('pe'))pe2Side()}catch(e){console.error(e)}return r}}
function pe2Side(){const pl=PE.pl,i=PE.sel,q=pl.p[i],side=$('pe-side');if(!side)return;const cards=side.querySelectorAll('.pe-card');
 if(q&&i<6&&cards[0]){let row=cards[0].querySelector('.pe-row');if(!row){cards[0].insertAdjacentHTML('beforeend','<div class="pe-row"></div>');row=cards[0].querySelector('.pe-row')}
  row.insertAdjacentHTML('afterbegin',`<button class="${q[5]?'on':''}" onclick="pe2Arw()" title="After his last point he keeps running that way, to the sideline or the end zone">&#10140; Keep going${q[5]?': on':''}</button>`)}
 if(pl.run&&cards[1]){const k=pe2Kind(pl),c=cards[1];if(k!='ho'){const pk=c.querySelector('.pe-pick');if(pk)pk.remove()}
  c.insertAdjacentHTML('beforeend',`<div class="pe-ct" style="margin-top:8px">Who runs it</div><div class="pe-seg">${[['ho','Handoff'],['qb','QB run'],['sn','QB sneak'],['tp','Tush push']].map(([v,n])=>`<button class="${k==v?'on':''}" onclick="pe2Set('${v}')">${n}</button>`).join('')}</div><p>${PE2_D[k]}</p>`)}
 const h=$('pe-hint');if(h&&!PE.msg){const k=pe2Kind(pl);if(PE.mode=='route'&&pl.run)h.innerHTML=`Run play: click the field to give the ball carrier (${k=='ho'?PO[pl.ho||5]:'QB'}) a path; he runs it once he has the ball (steer with WASD to take over). Turn on <b>Keep going</b> and he keeps running that way after the last point.`;
  else if(PE.mode=='route')h.innerHTML+=' Turn on <b>Keep going</b> and the player keeps running the way his last leg points.'}}
// draw: keep-going arrows, carrier tags
{const _pd=pedraw;pedraw=function(...a){const r=_pd.apply(this,a);try{if(pe2On()&&peCv&&!PE.prev)pe2Draw()}catch(e){console.error(e)}return r}}
function pe2Draw(){const g=peCv.getContext('2d'),X_=peSx,Y_=peSy,pl=PE.pl,k=pe2Kind(pl);g.save();g.setTransform(2,0,0,2,0,0);
 pl.p.forEach((q,i)=>{if(i>5||!q[5])return;const s0=peStart(q),pts=[s0].concat(q[2].map(w=>[s0[0]+w[0],s0[1]+w[1]]));if(pts.length<2)return;
  const b=pts[pts.length-1],a=pts[pts.length-2],dx=b[0]-a[0],dy=b[1]-a[1],m=Math.hypot(dx,dy)||1,e=[clamp(b[0]+dx/m*7,PE_BOT+1,PE_TOP-.5),clamp(b[1]+dy/m*7,.5,52.8)];
  const sx=X_(b[1]),sy=Y_(b[0]),ex=X_(e[1]),ey=Y_(e[0]),an=Math.atan2(ey-sy,ex-sx),col=i==PE.sel?'#ffd84d':'#ffffffd0';
  g.strokeStyle=col;g.fillStyle=col;g.lineWidth=2.6;g.setLineDash([3,5]);g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.stroke();g.setLineDash([]);
  g.beginPath();g.moveTo(ex+Math.cos(an)*6,ey+Math.sin(an)*6);g.lineTo(ex-Math.cos(an-.5)*8,ey-Math.sin(an-.5)*8);g.lineTo(ex-Math.cos(an+.5)*8,ey-Math.sin(an+.5)*8);g.closePath();g.fill()});
 const tag=(i,t,c,side)=>{const q=pl.p[i];if(!q)return;const sx=X_(q[1])+(side?46:0),sy=Y_(q[0])+(side?4:22);g.font='bold 9px sans-serif';const w=g.measureText(t).width+10;g.fillStyle=c;g.beginPath();g.roundRect?g.roundRect(sx-w/2,sy-9,w,13,6):g.rect(sx-w/2,sy-9,w,13);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText(t,sx,sy+1)};
 if(k=='qb')tag(0,'QB RUN','#0284c7');if(k=='sn')tag(0,'SNEAK','#0284c7');if(k=='tp'){const t=(pl.tush||[])[0];tag(t!=null?t:0,'TUSH PUSH','#ea580c',1)}
 if(k=='ho'&&pl.run&&pl.p[pl.ho||5]&&pl.p[pl.ho||5][2].length)tag(pl.ho||5,'BALL','#0284c7');g.restore()}
// preview: QB runs, sneaks, the push, designed paths and keep-going arrows
{const _pp=pePath;pePath=function(q,i,pl,...a){const r=_pp.call(this,q,i,pl,...a);try{if(!pe2On())return r;const k=pe2Kind(pl),ho=pl.ho||5,pts=r.pts;
  if(pl.run&&k!='ho'&&i==0){pts.length=r.mo+1;const s=pts[pts.length-1];if(k=='qb')pts.push([s[0]-1,s[1]]);if(q[2].length)q[2].forEach(w=>pts.push([q[0]+w[0],q[1]+w[1]]));else pts.push([s[0]+(k=='qb'?10:3),s[1]])}
  else if(k=='tp'&&(pl.tush||[]).includes(i)){pts.length=1;pts.push([q[0]+3,q[1]])}
  else if(pl.run&&k=='ho'&&i==ho&&q[2].length){pts.length=r.mo+1;const s0=pts[pts.length-1];pts.push([-4,26.5+(s0[1]-26.5)*.2]);q[2].forEach(w=>pts.push([s0[0]+w[0],s0[1]+w[1]]))}
  if(q[5]&&i<6&&pts.length>1){const a2=pts[pts.length-2],b=pts[pts.length-1],dx=b[0]-a2[0],dy=b[1]-a2[1],m=Math.hypot(dx,dy)||1;pts.push([clamp(b[0]+dx/m*14,-12,40),clamp(b[1]+dy/m*14,1,52)])}}catch(e){}return r}}
