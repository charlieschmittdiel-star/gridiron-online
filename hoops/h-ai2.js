'use strict';
// B8: smarter players on both ends (for the CPU team and for your own teammates).
// Defense
//  - switches on screens: a defender about to get screened swaps men with the screener's defender (CPU defense
//    reads it more often on higher difficulties); you see a little "SWITCH" over them
//  - closes out hard on a shooter who catches it open (sprint, hand up, don't fly by)
//  - picks up the ball in transition: if the ball handler's own man is way behind, the closest defender takes him
//  - help defense was already there (help, paint) and stays as it was
// Offense
//  - nobody stands still: players off the ball relocate around the arc every few seconds, lift and drift when the
//    ball is driven, and bigs slide to the dunker spot
//  - basket cuts when their man turns his head (more often than before), and a cutter who gets open gets the ball
//  - the ball handler uses a screen: when his man is caught on it, he attacks the gap
//  - shoot when open and space the floor were already handled (h-feel.js) and are kept
// Difficulty: Rookie / Pro / All-Star / Hall of Fame now also change how often the CPU switches, closes out, cuts
// and reads your moves (all through IQ), plus a small shooting edge (-3% / 0 / +1% / +2%).
{const add=[['On the court','ai2','Smarter teammates and CPU','Switching on screens, hard closeouts, picking up the ball in transition, off-ball movement, cuts and using screens. Difficulty changes how sharp the CPU is.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const ai2=()=>feat('ai2');
const userE=e=>G&&!G.auto&&(e===G.ctl||(G.ctl2&&e===G.ctl2));
const AI2={swCD:2.2,relo:[3.5,6],closeK:1.22,pick:10,cutK:.45,diffShot:[-.03,0,.01,.02]};
function aiFx(e,t){if(typeof mvFx=='function')mvFx(e,t,'#c4b5fd',.8)}
// ---------- switching on screens ----------
{const _ma=moveAll;moveAll=function(dt,slow){if(ai2()&&G&&G.phase=='live'&&G.b.st=='held'&&!(G.swT>0)){const h=G.b.h,k=opp(h.t);
   G.ent.forEach(sc=>{if(sc.t!==h.t||sc===h||!(sc.scr>0||sc.roll>0))return;const d=onT(k).find(x=>x.man===h);if(!d||userE(d)||dist(d,sc)>2.8)return;const o=sc.man;if(!o||o===d||userE(o)||dist(o,h)>9)return;
    if(rnd()<.3+.55*IQ(k)){o.man=h;d.man=sc;h.man=o;sc.man=d;G.swT=AI2.swCD;aiFx(o,'SWITCH')}})}
  if(G&&G.swT>0)G.swT-=dt;return _ma(dt,slow)}}
// ---------- defense: closeouts and picking up the ball ----------
{const _d=defAI;defAI=function(e,dt){if(!ai2()||!G||G.phase!='live'||userE(e)&&G.ctlInput)return _d(e,dt);const b=G.b,k=e.t,m=e.man,iq=IQ(k);
  if(b.st=='held'&&b.h.t!==k&&m){const h=b.h,s=G.dir[opp(k)],hx=hoopX(s);
   // transition: stop the ball if his own defender is trailing the play
   if(h!==m&&!(G.pkT>0)){const hd=onT(k).find(x=>x.man===h);const dh=Math.hypot(h.x-hx,h.y-25);
    if(hd&&dh<44&&dist(hd,h)>AI2.pick&&((hd.x-h.x)*(hx-h.x)+(hd.y-h.y)*(25-h.y))<0){const near=onT(k).filter(x=>!userE(x)).sort((a,c)=>dist(a,h)-dist(c,h))[0];
     if(near===e&&dist(e,h)<dist(hd,h)-4&&rnd()<.4+.5*iq){const mine=e.man;e.man=h;hd.man=mine;if(mine)mine.man=hd;h.man=e;G.pkT=1.5;aiFx(e,'GOT HIM')}}}
   // a shooter just caught it open: sprint at him with a hand up, under control
   if(h===m&&e.cd&&!(e.bite>0)&&!(e.stun>0)){const info=shotInfo(m,m.x,m.y),shooter=(info.three&&m.p.sk.thr>=62)||(!info.three&&info.d>12&&m.p.sk.mid>=66);const dd=dist(e,m);
    if(shooter&&dd>4.5&&dd<16&&info.d<27){const ux=hx-m.x,uy=25-m.y,l=Math.hypot(ux,uy)||1;e.hu=.6;return seek(e,m.x+ux/l*2.8,m.y+uy/l*2.8,AI2.closeK*(.85+iq*.2))}}}
  return _d(e,dt)}}
{const _st=hStep;hStep=function(dt){_st(dt);if(G&&G.pkT>0)G.pkT-=dt}}
// ---------- offense: off-ball movement ----------
// spots around the arc and inside, as [feet from the hoop toward half court, feet across]
const RELO=[[24,25],[21,40],[21,10],[4,46],[4,4],[14,42],[14,8],[6,32],[6,18],[17,25]];
function reloSpot(e){const s=G.dir[e.t],hx=hoopX(s),b=G.b,T=onT(e.t).filter(o=>o!==e),big=e.p.pos=='C'||e.p.pos=='PF';
 const pool=RELO.filter(([u,y])=>big?u<16:u>10||y<6||y>44).map(([u,y])=>[hx-s*u,y]);
 const taken=T.map(o=>o.ofs&&o.ofs.t>0?[o.ofs.x,o.ofs.y]:[o.x,o.y]);
 const ok=pool.filter(([x,y])=>taken.every(([a,c])=>Math.hypot(a-x,c-y)>9)&&Math.hypot(b.x-x,b.y-y)>8);const L=ok.length?ok:pool;
 return pick(L.sort((p,q)=>Math.hypot(p[0]-e.x,p[1]-e.y)-Math.hypot(q[0]-e.x,q[1]-e.y)).slice(0,3))}
{const _o=offAI;offAI=function(e,dt){const r=_o(e,dt);try{if(!ai2()||G.phase!='live'||userE(e))return r;const b=G.b;if(b.st!='held'||b.h.t!==e.t||b.h===e)return r;
  if(e.scr>0||e.roll>0||e.cut>0||e.pst>0)return r;const s=G.dir[e.t],hx=hoopX(s),h=b.h;if(Math.abs(h.x-hx)>40)return r;if(offMod(e.t).spots)return r;
  const iq=IQ(e.t);
  // their man looks at the ball: cut to the rim (base cuts only rarely)
  e.cd.cut2=(e.cd.cut2||0)-dt;if(e.cd.cut2<=0){e.cd.cut2=1.4;const m=e.man;if(m&&dist(m,e)>4&&Math.hypot(e.x-hx,e.y-25)>10&&rnd()<AI2.cutK*iq){e.cut=1.1;aiFx(e,'CUT');return r}}
  // the ball is driven: perimeter players drift to an open spot, bigs to the dunker spot
  if(h.drv>0||Math.hypot(h.vx,h.vy)>9&&Math.hypot(h.x-hx,h.y-25)<20){if(!e.drift){e.drift=1;const big=e.p.pos=='C'||e.p.pos=='PF';e.ofs={x:big?hx-s*4:hx-s*(Math.abs(e.y-25)>14?3:22),y:big?(e.y<25?18:32):(e.y<25?3:47),t:1.6}}}else e.drift=0;
  if(!e.ofs||e.ofs.t<=0){e.ofs=null;e.rlT=(e.rlT||0)-dt;if(e.rlT<=0){e.rlT=AI2.relo[0]+rnd()*(AI2.relo[1]-AI2.relo[0]);const sp=reloSpot(e);if(sp)e.ofs={x:sp[0],y:sp[1],t:2.2}}}
  if(e.ofs&&e.ofs.t>0){e.ofs.t-=dt;seek(e,e.ofs.x,e.ofs.y,.8)}}catch(err){}return r}}
// ---------- offense: the ball handler uses the screen and finds cutters ----------
{const _h=handlerAI;handlerAI=function(e,dt){if(ai2()&&G.phase=='live'&&!userE(e)&&G.b.st=='held'&&G.b.h===e&&!(e.drv>0)){const m=e.man,iq=IQ(e.t);
   if(m&&(m.bite>0||m.stun>0)&&onT(e.t).some(sc=>(sc.scr>0||sc.roll>0)&&dist(sc,m)<3)&&rnd()<.5+.4*iq){e.drv=1.2}
   // a cutter is open on the way to the rim: hit him
   const c=onT(e.t).find(r=>r!==e&&r.cut>0&&openness(r)>4.5&&passRisk(e,r)<.25);if(c&&rnd()<dt*3*iq){passTo(e,c);return}}
  return _h(e,dt)}}
// ---------- difficulty: a small shooting edge for the CPU team ----------
{const _sa=shotAdj;shotAdj=function(e,typ,info){let a=_sa(e,typ,info);if(ai2()&&G&&!G.auto&&e.t===1&&!G.ctl2){const d=G.diff!=null?G.diff:(R?R.diff:1);a+=AI2.diffShot[d]||0}return a}}
