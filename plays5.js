'use strict';
// Gridiron Lab (football): bootlegs, misdirection plays, and arrows that show where runs are going.
//
// 1) BOOTLEGS ("Bootleg Rt/Lt", "Waggle Rt/Lt", "Boot Throwback Rt/Lt"): the quarterback fakes the handoff one way (the same fake
//    as play action: linebackers and safeties can bite) and then rolls out the other way, behind the line, so he can throw on
//    the move. The end on the far side (the backside) can crash in on the fake and leave the QB's side open. You can steer the
//    QB yourself at any time (any movement input takes over from the automatic roll).
// 2) MISDIRECTION: "Counter Rt/Lt" and "Counter Trey Rt/Lt" (the back starts one way, then cuts back the other way, and defenders
//    flowing with the fake can be a step late) and "Fake Jet Pass" (a motion man fakes the sweep to pull the edge defenders
//    and linebackers one way, then the QB throws). Smart defenders bite less often (same rule as play action).
// 3) RUN ARROWS: before the snap, a run play shows an arrow for where the ball carrier is going (in every camera and in the
//    playbook cards). A read option / zone read shows a separate arrow for the QB (the keep) and for the back (the handoff),
//    and rings the read key (the end he is reading) with the way he is expected to crash.
// Loaded near the end. Wraps applyPlay, snap, step, cpuRun, cpuPlay, coachSit, offSVG, drawField and pcField.
{const add=[['Playbook','plays5','Bootlegs and misdirection','On by default. Adds bootleg, waggle and throwback plays (the QB fakes one way and rolls out the other) and counter and fake-jet plays (the defense flows one way, the play goes the other). Smart defenders fall for them less often.'],
 ['Presentation','runarrows','Run direction arrows','On by default. Before the snap, run plays show an arrow where the ball carrier is going. Read options show one arrow for the QB (keep) and one for the back (handoff) and ring the defender who is being read.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}

// ---------- the plays ----------
// [formation, routes for players 1-5, run?, who gets the handoff, flags, coach tags, back's spot, motion {player: path}]
// boot:+1 = the QB rolls toward the bigger-y side of the field (+1) or the smaller-y side (-1); ctr = the way the counter cuts back;
// fj = the side the fake jet motion goes. pa:1 turns on the play-action fake (the back or motion man carries it out).
const P5OFF={
 'Bootleg Rt':['single',[[[12,0],[13,26]],[[17,0]],[[2,0],[3,6]],[[5,0],[6,8]],[]],0,5,{pa:1,boot:1},['Base','Red zone','Beats man','Bootleg'],[-6.5,23]],
 'Bootleg Lt':['single',[[[17,0]],[[12,0],[13,-26]],[[5,0],[6,-17]],[[5,0],[6,-8]],[]],0,5,{pa:1,boot:-1},['Base','Red zone','Beats man','Bootleg'],[-6.5,30]],
 'Waggle Rt':['iform',[[[20,0]],[[9,0],[10,-9]],[[14,0],[15,-10]],[[2,0],[3,8]],[[1,0],[4,10]]],0,5,{pa:1,boot:1},['Beats zone','Deep shot','Bootleg'],[-7.5,22]],
 'Waggle Lt':['iform',[[[9,0],[10,9]],[[20,0]],[[14,0],[15,10]],[[2,0],[3,-8]],[[1,0],[4,-10]]],0,5,{pa:1,boot:-1},['Beats zone','Deep shot','Bootleg'],[-7.5,31]],
 'Boot Throwback Rt':['single',[[[8,0],[9,6]],[[22,0]],[[16,0],[18,6]],[[2,0],[5,-13]],[[-1,-5],[-1,-9]]],0,5,{pa:1,boot:1,tb:1},['Trick','Beats man','Bootleg','Misdirection'],[-6.5,23]],
 'Boot Throwback Lt':['single',[[[22,0]],[[8,0],[9,-6]],[[2,0],[5,-13]],[[16,0],[18,-6]],[[-1,5],[-1,9]]],0,5,{pa:1,boot:-1,tb:1},['Trick','Beats man','Bootleg','Misdirection'],[-6.5,30]],
 // misdirection runs: the back starts the wrong way, then cuts back
 'Counter Rt':['single',[[[10,0]],[[10,0]],[[6,0]],[],[]],1,5,{ctr:1},['Base','Short yardage','Misdirection'],[-6.5,23]],
 'Counter Lt':['single',[[[10,0]],[[10,0]],[[6,0]],[],[]],1,5,{ctr:-1},['Base','Short yardage','Misdirection'],[-6.5,30]],
 'Counter Trey Rt':['iform',[[[10,0]],[[10,0]],[],[],[]],1,5,{ctr:1},['Short yardage','Goal line','Misdirection'],[-7,23.5]],
 'Counter Trey Lt':['iform',[[[10,0]],[[10,0]],[],[],[]],1,5,{ctr:-1},['Short yardage','Goal line','Misdirection'],[-7,29.5]],
 // the motion man fakes the sweep, then the QB throws
 'Fake Jet Pass':['single',[[[14,0],[16,10]],[[20,0]],[],[[6,0],[6,8]],[[2,-6]]],0,3,{pa:1,fj:-1},['Beats man','Beats zone','Misdirection'],null,{3:[[0,-8],[0,-16]]}]};
const P5NAMES=Object.keys(P5OFF);
function p5Mk(s){const pl=p3Mk(s[0],s[1],s[2],s[3],s[4],s[6]);if(s[7])for(const k in s[7])if(pl.p[k])pl.p[k][4]=s[7][k];return pl}
function p5Load(){const on=feat('plays5');for(const n of P5NAMES){if(on)PRE[n]=p5Mk(P5OFF[n]);else delete PRE[n]}
 P5NAMES.forEach(n=>{P3TAGS[n]=P5OFF[n][5]})}
['Bootleg','Misdirection'].forEach(t=>{if(typeof OTAGS!='undefined'&&!OTAGS.includes(t))OTAGS.push(t);if(typeof TAGS!='undefined'&&!TAGS.includes(t))TAGS.push(t)});
p5Load();{const _ot=optT;optT=function(k){_ot(k);if(k=='plays5')p5Load()}}
// the flags go with the play into the live play state (P.pf)
{const _ap=applyPlay;applyPlay=function(n,...a){const r=_ap.call(this,n,...a);try{const pl=allP()[n]||{};if(P){P.pf=P.pf||{};P.pf.boot=feat('plays5')?pl.boot:0;P.pf.ctr=feat('plays5')?pl.ctr:0;P.pf.fj=feat('plays5')?pl.fj:0;P.fk=null;P.bt=null;P.ct=null}}catch(e){console.error(e)}return r}}
// the coach likes them when the linebackers are crowding the box or you are near the goal
{const _cs=coachSit;coachSit=function(off,side){const s=_cs.call(this,off,side);try{if(off&&s&&s.w&&feat('plays5')){const add=(t,v,y)=>{s.w[t]=(s.w[t]||0)+v;if(y)s.why[t]=y};const h=P&&P.hint||'';
  if(/linebackers crowding/.test(h))add('Misdirection',1.8,'the linebackers are crowding the line: send them the wrong way');
  if(s.dg<=20&&s.dg>4)add('Bootleg',1.3,'a bootleg is a good red zone call');if(G.down<=2&&G.ytg<=6)add('Misdirection',.5)}}catch(e){}return s}}
// the CPU calls them now and then
{const _cp=cpuPlay;cpuPlay=function(...a){let n=_cp.apply(this,a);try{if(feat('plays5')&&!P.kr){const iq=IQ();if(rnd()<.05+.07*iq){const pool=P5NAMES.filter(x=>PRE[x]&&(G.ytg<=4?/Counter/.test(x):G.ytg>=8&&G.down>=3?/Waggle|Bootleg Rt|Throwback/.test(x):true));if(pool.length)n=pool[rnd()*pool.length|0]}}}catch(e){}return n}}

// ---------- the fakes and the roll ----------
// who bites on a fake that goes toward `side` (-1 / +1 across the field): linebackers, safeties and the ends, less often for smart ones
function p5Bite(side,wide){const D=P.def,d=[];D.forEach((p,i)=>{if(p.rush&&i>3)return;if(!(i<=3||(i>=4&&i<=6)||i>=9)||p.gone)return;
  const near=Math.sign(p.y-26.5)==side,c=(cpuT(p.t)?1.3-.6*IQ():1)*clamp(.72-((p.sk&&p.sk.awr)||60)/170+(near?.14:-.06)+(wide?.08:0),.06,.65);if(rnd()<c){p.bite=Math.max(p.bite||0,.55);d.push(p)}});return d}
{const _sn=snap;snap=function(...a){const was=G&&G.phase,r=_sn.apply(this,a);try{if(was=='pre'&&G.phase=='play'&&P&&!P.kr&&P.pf&&feat('plays5')){const f=P.pf,L=P.L,d=G.dir;P.def.forEach(p=>{p.pl5c=0});
   if(f.boot){const dir=f.boot>0?1:-1;P.bt={dir};P.fk={side:-dir,bit:p5Bite(-dir),wide:0,t:0};
    // the backside end crashes down the line on the fake and the QB runs away from him (unless he is smart)
    const be=P.def.filter((p,i)=>i==0||i==3).filter(p=>Math.sign(p.y-26.5)==-dir||Math.abs(p.y-26.5)<2).sort((a,b)=>Math.abs(b.y-26.5)-Math.abs(a.y-26.5))[0];
    if(be&&!be.eng&&rnd()<clamp(.55-((be.sk&&be.sk.awr)||60)/200+(cpuT(be.t)?-.2*IQ():0),.08,.5)){be.pl5c=1;P.fk.bit.push(be)}
    if(G.poss=='U'&&(typeof pl4Me!='function'||pl4Me()))G.msg=f.tb?'Boot throwback! Roll out, then look back across the field.':'Bootleg! Fake the handoff and roll out.'}
   else if(f.ctr){const dir=f.ctr>0?1:-1;P.ct={dir,ht:null};P.fk={side:-dir,bit:p5Bite(-dir,1),wide:1,t:0};if(G.poss=='U'&&(typeof pl4Me!='function'||pl4Me()))G.msg='Counter! The back goes one way, then cuts back.'}
   else if(f.fj){P.fk={side:f.fj>0?1:-1,bit:p5Bite(f.fj>0?1:-1,1),wide:1,t:0};if(G.poss=='U'&&(typeof pl4Me!='function'||pl4Me()))G.msg='Fake jet! The sweep is a decoy.'}}}catch(e){console.error(e)}return r}}
{const _st=step;step=function(dt,...a){const live=P&&G&&G.phase=='play'&&!P.over&&!P.kr&&(P.bt||P.fk),b=live?P.b:null;let sq=null,sv=[];
  try{if(live&&b){const q=P.off[0];if(P.bt&&b.st=='qb'&&P.t>.3&&P.t<2.8)sq=[q.x,q.y];
    if(P.fk&&P.t<.9)P.fk.bit.forEach(p=>{if(!p.eng&&!p.fall&&(p.bite>.1||p.pl5c))sv.push([p,p.x,p.y])})}}catch(e){}
  const r=_st.call(this,dt,...a);
  try{if(live&&b&&G.phase=='play'&&!P.over){const d=G.dir,L=P.L,q=P.off[0],rb=P.off[P.ho||5];
    // biters step toward the fake instead of standing still; the crashing end dives down the line
    sv.forEach(([p,x,y])=>{if(p.eng||p.fall)return;p.x=x;p.y=y;const fy=P.fk.side*5+26.5,ty=p.pl5c?clamp(q.y-(P.bt?P.bt.dir:0)*3,2,51):(P.fk.wide?fy:rb?rb.y:26.5);mv(p,L+d*(p.pl5c?-.5:1.2),ty,p.spd*(p.pl5c?.8:.55),dt)});
    // the quarterback rolls out (your steering takes over)
    if(sq&&P.b.st=='qb'){const user=G.poss=='U'&&typeof qbIsMe=='function'&&qbIsMe()&&!(typeof autoMode=='function'&&autoMode()),steer=user&&inp()[2];
     if(!(steer&&P.t>.9)&&!(user&&P.aim&&P.t>.9)){q.x=sq[0];q.y=sq[1];mv(q,L-d*2.2,clamp(26.5+P.bt.dir*12.5,5,48),q.spd*.8,dt)}}
    // counter: remember when the back got the ball (the CPU back cuts back for a moment)
    if(P.ct&&P.ct.ht==null&&b.st=='carry'&&b.c===rb)P.ct.ht=P.t}}catch(e){console.error(e)}return r}}
{const _cr=cpuRun;cpuRun=function(c,dt,...a){try{const C=P&&P.ct;if(C&&C.ht!=null&&c===P.off[P.ho||5]&&P.t-C.ht<.75&&!P.over)return mv(c,P.L+G.dir*1.6,clamp(26.5+C.dir*7.5,2,51),c.spd,dt)}catch(e){}return _cr.call(this,c,dt,...a)}}

// ---------- arrows: where is the run going? ----------
// A play's arrows in "play space": [yards downfield of the line (negative = backfield), y across the field]. kinds: run (solid), fake (dashed),
// qb (the quarterback's own path). Works from the play card alone, so it also draws the playbook thumbnails.
const p5Cl=y=>clamp(y,2,51);
function p5Arrows(pl,nm,live){if(!pl||!pl.p)return[];nm=nm||'';const out=[],h=pl.ho||5,e=pl.p[h],qe=pl.p[0];if(!e||!qe)return out;
 const sx=Math.min(e[0],-.5),sy=live&&live.rb?live.rb[1]:e[1],qx=Math.min(qe[0],-.5),qy=live&&live.qb?live.qb[1]:qe[1];
 const side0=/ Lt$|Lt\b/.test(nm)?-1:/ Rt$|Rt\b/.test(nm)?1:0,dir=side0||(Math.abs(sy-26.5)>1.2?Math.sign(sy-26.5):0);
 if(pl.boot){const D=pl.boot>0?1:-1;out.push({k:'qb',who:'QB',pts:[[qx,qy],[-3.2,qy],[-2.2,qy+D*6],[-2.2,p5Cl(26.5+D*12.5)]],col:'#4ade80'});
  if(pl.tb)out.push({k:'qb',who:'THROW BACK',pts:[[-3,26.5+D*9],[2,26.5-D*3],[6,26.5-D*8]],col:'#c084fc',dash:1});
  out.push({k:'fake',who:'FAKE',pts:[[sx,sy],[-1.2,sy-D*3],[1.4,sy-D*6]],col:'#ffd84d'});return out}
 if(pl.fj){const w=pl.p[h],mo=w&&w[4]&&w[4].length?w[4]:[[0,-8],[0,-16]];const pts=[[Math.min(w[0],-.5),w[1]]];mo.forEach(([a,b])=>pts.push([Math.min(w[0]+a,-.5),p5Cl(w[1]+b)]));
  out.push({k:'fake',who:'FAKE SWEEP',pts:[...pts,[-1.2,26.5+Math.sign(pts[pts.length-1][1]-26.5)*-1.5],[1.6,p5Cl(26.5+(pl.fj>0?1:-1)*9)]],col:'#ffd84d'});
  out.push({k:'qb',who:'QB',pts:[[qx,qy],[-5,qy],[-6.5,qy]],col:'#4ade80',dash:1});return out}
 if(!pl.run)return out;
 if(pl.opt){const dr=Math.sign(sy-26.5)||1;
  out.push({k:'run',who:'HANDOFF',pts:[[sx,sy],[0,sy+dr*2.5],[5,sy+dr*7],[10,p5Cl(sy+dr*11)]],col:'#ffd84d'});
  out.push({k:'qb',who:'KEEP',pts:[[qx,qy],[0,qy-dr*4],[5,qy-dr*10],[10,p5Cl(qy-dr*15)]],col:'#4ade80'});return out}
 if(pl.rev){const w=pl.p[pl.rev],sd=w?Math.sign(w[1]-26.5)||1:1;if(w){out.push({k:'fake',who:'',pts:[[sx,sy],[-2.5,26.5+sd*6]],col:'#ffd84d',dash:1});
  out.push({k:'run',who:'REVERSE',pts:[[Math.min(w[0],-.5),w[1]],[-3.5,26.5+sd*3],[-2.8,26.5-sd*4],[-1,p5Cl(26.5-sd*15)],[6,p5Cl(26.5-sd*18)]],col:'#ffd84d'});return out}}
 if(e[4]&&e[4].length){const pts=[[sx,sy]];e[4].forEach(([a,b])=>pts.push([Math.min(e[0]+a,-.5),p5Cl(e[1]+b)]));const last=pts[pts.length-1],sd=Math.sign(last[1]-sy)||1;
  out.push({k:'run',who:'SWEEP',pts:[...pts,[-1,p5Cl(26.5+sd*8)],[3,p5Cl(26.5+sd*17)],[8,p5Cl(26.5+sd*21)]],col:'#ffd84d'});return out}
 if(pl.ctr){const c=pl.ctr>0?1:-1;
  out.push({k:'fake',who:'FAKE',pts:[[sx,sy],[-1.2,sy-c*2.5]],col:'#ff9f43',dash:1});
  out.push({k:'run',who:'COUNTER',pts:[[-1.2,sy-c*2.5],[0,26.5+c*.5],[4,p5Cl(26.5+c*7)],[9,p5Cl(26.5+c*11)]],col:'#ffd84d'});return out}
 const wide=/Toss|Sweep|Pitch/.test(nm),zone=/Outside|Stretch/.test(nm),draw=/Draw/.test(nm);
 let pts;
 if(wide)pts=[[sx,sy],[-1,p5Cl(sy+(dir||1)*7)],[3,p5Cl(sy+(dir||1)*13)],[8,p5Cl(sy+(dir||1)*17)]];
 else if(zone)pts=[[sx,sy],[0,p5Cl(sy+(dir||1)*4)],[4,p5Cl(sy+(dir||1)*9)],[9,p5Cl(sy+(dir||1)*12)]];
 else pts=[[sx,sy],[0,p5Cl(sy+dir*1.5)],[4,p5Cl(sy+dir*2.5)],[9,p5Cl(sy+dir*3.5)]];
 out.push({k:'run',who:draw?'DRAW':'',pts,col:'#ffd84d',dash:draw?1:0});return out}

// ---------- on the field (every camera) ----------
const p5Pt=(x,y)=>{if(typeof PC!='undefined'&&PC.on&&PC.c){const v=pcCS(x,y,0);if(v[2]<PCN+.15)return null;return pcSP(v)}return P2(x,y)};
function p5Draw(){if(!feat('runarrows')||!G||!P||!P.off||G.poss!='U'||P.kr||P.kk||G.drill||G.rp)return;
 const ph=G.phase,pre=ph=='pre'||ph=='motion',early=ph=='play'&&P.b&&P.b.st=='qb'&&P.t<.55&&!P.over;if(!pre&&!early)return;
 const pl=allP()[P.name];if(!pl||!(pl.run||pl.boot||pl.fj))return;
 const d=G.dir,L=P.L,h=pl.ho||5,rbP=P.off[h],qP=P.off[0];if(!rbP||!qP)return;
 const arrows=p5Arrows(pl,P.name,{rb:[rbP.sx,rbP.sy],qb:[qP.sx,qP.sy]});if(!arrows.length)return;
 const t=performance.now()/1000;X.save();X.lineCap='round';X.lineJoin='round';
 arrows.forEach(a=>{const pts=a.pts.map(([dx,y])=>[L+d*dx,y]);
  const sp=pts.map(q=>p5Pt(q[0],q[1])),al=early?Math.max(.25,1-P.t/.55):1;if(sp.some(s=>!s))return;
  X.globalAlpha=.9*al;X.strokeStyle=a.col;X.fillStyle=a.col;X.lineWidth=5;X.setLineDash(a.dash||a.k=='fake'?[8,6]:[]);if(a.dash||a.k=='fake')X.lineDashOffset=-t*18;
  X.beginPath();sp.forEach((s,i)=>i?X.lineTo(s[0],s[1]):X.moveTo(s[0],s[1]));X.stroke();X.setLineDash([]);
  if(a.k=='fake'&&!/FAKE|SWEEP/.test(a.who))return;
  // arrowhead: a small triangle at the tip, built in field yards so it lines up in every camera
  const n=pts.length,A=pts[n-2],B=pts[n-1],ux=B[0]-A[0],uy=B[1]-A[1],m=Math.hypot(ux,uy)||1,fx=ux/m,fy=uy/m;
  const hd=[[B[0]+fx*1.1,B[1]+fy*1.1],[B[0]-fx*.6-fy*1,B[1]-fy*.6+fx*1],[B[0]-fx*.6+fy*1,B[1]-fy*.6-fx*1]].map(q=>p5Pt(q[0],q[1]));
  if(a.k!='fake'&&hd.every(s=>s)){X.beginPath();hd.forEach((s,i)=>i?X.lineTo(s[0],s[1]):X.moveTo(s[0],s[1]));X.closePath();X.fill()}
  const lb=sp[Math.max(1,sp.length-2)];if(a.who&&lb){X.font='bold 12px "Trebuchet MS",sans-serif';X.textAlign='center';X.lineWidth=3;X.strokeStyle='rgba(0,0,0,.7)';X.strokeText(a.who,lb[0],lb[1]-9);X.fillStyle=a.col;X.fillText(a.who,lb[0],lb[1]-9)}});
 // read option: ring the read key (the end next to the back) and show how he is expected to crash
 if(pl.opt&&pre){const D=P.def,key=[D[0],D[3]].filter(Boolean).reduce((a,p)=>dist(p,rbP)<dist(a,rbP)?p:a);
  if(key){const ring=[];for(let k=0;k<=24;k++){const a=k/24*Math.PI*2;ring.push([key.x+Math.cos(a)*1.5,key.y+Math.sin(a)*1.5])}const rs=ring.map(q=>p5Pt(q[0],q[1]));
   if(rs.every(s=>s)){X.globalAlpha=.95;X.strokeStyle='#ff5a4d';X.lineWidth=3;X.beginPath();rs.forEach((s,i)=>i?X.lineTo(s[0],s[1]):X.moveTo(s[0],s[1]));X.closePath();X.stroke()}
   const tip=[L+d*1.2,rbP.sy+(key.y-rbP.sy)*.15],kp=p5Pt(key.x,key.y),tp=p5Pt(tip[0],tip[1]);
   if(kp&&tp){X.strokeStyle='#ff5a4d';X.fillStyle='#ff5a4d';X.lineWidth=3;X.setLineDash([5,5]);X.lineDashOffset=-t*14;X.beginPath();X.moveTo(kp[0],kp[1]);X.lineTo(tp[0],tp[1]);X.stroke();X.setLineDash([]);
    const ux=tip[0]-key.x,uy=tip[1]-key.y,m=Math.hypot(ux,uy)||1,fx=ux/m,fy=uy/m,hd=[[tip[0]+fx*.9,tip[1]+fy*.9],[tip[0]-fy*.8,tip[1]+fx*.8],[tip[0]+fy*.8,tip[1]-fx*.8]].map(q=>p5Pt(q[0],q[1]));
    if(hd.every(s=>s)){X.beginPath();hd.forEach((s,i)=>i?X.lineTo(s[0],s[1]):X.moveTo(s[0],s[1]));X.closePath();X.fill()}
    X.font='bold 11px "Trebuchet MS",sans-serif';X.textAlign='center';X.lineWidth=3;X.strokeStyle='rgba(0,0,0,.7)';const tx=kp[0],ty=kp[1]+22;X.strokeText('READ KEY',tx,ty);X.fillText('READ KEY',tx,ty);
    X.fillStyle='#ffffffcc';X.font='10px "Trebuchet MS",sans-serif';X.strokeText('crashes: keep it · stays: hand off',tx,ty+12);X.fillText('crashes: keep it · stays: hand off',tx,ty+12)}}}
 X.restore();X.textAlign='left'}
{const _df=drawField;drawField=function(...a){const r=_df.apply(this,a);try{p5Draw()}catch(e){}return r}}
if(typeof pcField=='function'){const _pf=pcField;pcField=function(...a){const r=_pf.apply(this,a);try{p5Draw()}catch(e){}return r}}

// ---------- the playbook cards ----------
// the old red stub on a run play is replaced by the real direction arrows (and a separate keep arrow on a read option)
{const _os=offSVG;offSVG=function(pl,...a){let s=_os.call(this,pl,...a);try{if(!feat('runarrows')||!pl||!(pl.run||pl.boot||pl.fj))return s;
  const all=allP(),nm=Object.keys(all).find(k=>all[k]===pl)||'',X0=y=>6+clamp(y,0,53)*1.9,Y0=dx=>58-dx*1.45,ar=p5Arrows(pl,nm);if(!ar.length)return s;
  s=s.replace(/<line [^>]*stroke="#ff5a4d"[^>]*\/>/,'');let g='';
  ar.forEach(a=>{const pts=a.pts.map(([dx,y])=>[X0(y),clamp(Y0(dx),3,78)]);if(pts.length<2)return;const n=pts.length,A=pts[n-2],B=pts[n-1],ux=B[0]-A[0],uy=B[1]-A[1],m=Math.hypot(ux,uy)||1,fx=ux/m,fy=uy/m;
   g+=`<polyline points="${pts.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${a.col}" stroke-width="2.2" ${a.dash||a.k=='fake'?'stroke-dasharray="3 2"':''}/>`;
   if(a.k!='fake')g+=`<polygon points="${[[B[0]+fx*5,B[1]+fy*5],[B[0]-fy*3.2-fx*1,B[1]+fx*3.2-fy*1],[B[0]+fy*3.2-fx*1,B[1]-fx*3.2-fy*1]].map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${a.col}"/>`});
  return s.replace('</svg>',g+'</svg>')}catch(e){console.error(e)}return s}}
