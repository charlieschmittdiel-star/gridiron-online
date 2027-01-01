'use strict';
// Gridiron Lab: play calling and play quality (F6).
// 1) Coach's suggestions now think about running: short yardage, the goal line, being backed up, a late lead (milk
//    the clock), a light box, plus the down, distance, score and clock. Passing downs still get passes.
// 2) RPOs have a real read: one defender (the "read" man, ringed in yellow for you) either crashes on the run or sits
//    in the throwing lane. Crashes = pull it and throw behind him. Sits = hand it off. CPU quarterbacks read it too
//    (better QBs read it right more often). You still pull it yourself (pull back on the field, tap, or 1-5).
//    Switch RPO_PULL_ON_CRASH to 0 to flip the read the other way.
// 3) Jet sweeps: the motion man is snapped while he's still at full speed, gets the ball as he crosses the QB (not
//    half a second later from a standstill), and heads for the edge on the side he's running to. Defensive ends on
//    that side now stay home to set the edge, so it's a good play, not a cheat code.
// 4) Play action: a real fake. The QB turns and sticks the ball in the back's belly, the back carries out the fake into
//    the line, the QB pulls it back out, and only then can he throw (a throw you start during the fake waits for it).
//    Linebackers who bite step up toward the line instead of just freezing.
// 5) Trick plays are a gamble now: defenders with good awareness don't fall for them as often, every extra exchange can
//    be fumbled, and a non-quarterback's throw is a lot less accurate.
//    And they work once: after a team's first trick play of the game the defense expects every other one (any of them),
//    see TRK_ below. The same for you, the CPU and a friend online.
// Loaded at the end. Wraps coachSug0, snap, step, motionStep, cpuRun, throwAt and drawField; nothing else changes.
const PL4_ON=1,RPO_PULL_ON_CRASH=1;
const pl4IsRun=v=>!!(v&&v.run&&!(v.flea||v.hbp||v.wrp||v.hkl||v.rev));
const pl4Trick=v=>!!(v&&(v.flea||v.hbp||v.wrp||v.hkl||v.rev));
// has side t ('U' you, 'C' the other team) run a trick play this game? (section 5)
const trkSeen=t=>!!(G&&G.trkN&&G.trkN[t=='U'?0:1]),TRK_MSG='Trick play again: they have seen one from you, and the whole defense is ready for it.';

// ---------- 1) the coach likes to run, when it makes sense ----------
function pl4RunBias(side){const d=G.dir,dg=Math.round(((d>0?110:10)-(P?P.L:G.los))*d),lead=side=='U'?G.sc[0]-G.sc[1]:G.sc[1]-G.sc[0],dn=G.down,y=G.ytg,q=G.q,c=G.clk;let b=0,why='';
 if(y<=2&&dn>=2){b+=2.4;why=`${ord(dn)} and ${y}: just pound it`}else if(y<=3){b+=1.4;why=`${ord(dn)} and short`}else if(dn==2&&y<=6){b+=.9;why='2nd and manageable: stay on schedule'}else if(dn==1&&y>=10)b+=.5;
 if(dn>=3&&y>=7)b-=2.6;else if(dn==2&&y>=9)b-=.7;
 if(dg<=3){b+=1.3;why=why||'at the goal line: run it in'}else if(dg>=95){b+=1;why=why||'backed up: keep it safe'}
 if(q>=4&&lead>0){b+=1+(c<=300?1.2:0)+(c<=120?.8:0);why=`you're up ${lead}: run the ball and run the clock`}
 if((q==2||q>=4)&&c<=120&&lead<=0)b-=2.2;else if(q>=4&&lead<-8)b-=1.2;
 const h=P&&P.hint||'';if(/safeties sitting deep/.test(h)){b+=.7;why=why||'light box: their safeties are deep'}if(/linebackers crowding/.test(h))b-=.5;
 // haven't run in a while? the coach wants to keep them honest
 const k=G.pl4rp;if(k&&k.p>=5&&k.r==0&&b>-1){b+=.8;why=why||'keep them honest: you haven\'t run in a while'}
 return{b,why}}
if(PL4_ON){
 // same scoring as the coach always used, plus the run/pass read of the situation
 coachSug0=function(off,side){const s=coachSit(off,side),all=off?allP():DALL(),hist=side=='U'&&off?R.pst||{}:{},rb=off?pl4RunBias(side):{b:0,why:''};
  const out=Object.keys(all).map(n=>{const tg=off?offTags(n):defTags(n),v=all[n];let sc=0;const hit=[];tg.forEach(t=>{const w=s.w[t]||0;sc+=w;if(w>0&&s.why[t])hit.push(t)});
   const h=hist[n];let rec='';if(h&&h[0]>=3){const r=h[2]/h[0];sc+=(r-.45)*2.2;rec=`worked ${h[2]} of ${h[0]} times`}
   if(off&&s.dg<=3&&!v.run&&!tg.includes('Goal line'))sc-=.4;if(n==(off?G.lastCall:G.lastDCall))sc-=.8;if(!tg.length)sc-=.5;
   const why=hit.map(t=>s.why[t]);
   if(off&&pl4Trick(v)&&trkSeen(side))sc-=4;
   if(off&&!pl4Trick(v)){const rn=pl4IsRun(v),part=rn?(v.rpo||v.opt?.7:1):0;if(rn){sc+=rb.b*part;if(rb.b>.4&&rb.why)why.unshift(rb.why)}else sc-=Math.max(0,rb.b)*.35}
   return{n,sc:sc+rnd()*.35,hit,rec,why,run:off&&pl4IsRun(v)}}).sort((a,b)=>b.sc-a.sc);
  // when running makes sense, at least one run is in the top three
  if(off&&rb.b>.3&&!out.slice(0,3).some(x=>x.run)){const i=out.findIndex(x=>x.run);if(i>2){const r=out.splice(i,1)[0];if(rb.why&&!r.why.includes(rb.why))r.why.unshift(rb.why);out.splice(rb.b>1.5?0:2,0,r)}}
  return out.slice(0,40)};
 // count your recent runs and passes (for "keep them honest")
 {const _sn=snap;snap=function(...a){const was=G&&G.phase;const r=_sn.apply(this,a);try{if(was=='pre'&&G.phase=='play'&&P&&!P.kr&&G.poss=='U'){const k=G.pl4rp=G.pl4rp||{r:0,p:0};if(P.run){k.r++;k.p=0}else{k.p++;if(k.p>=8)k.r=0}}}catch(e){}return r}}
}

// ---------- shared helpers ----------
const pl4Me=()=>G.poss=='U'&&typeof qbIsMe=='function'&&qbIsMe()&&!(typeof autoMode=='function'&&autoMode());
function pl4Tgt(){const O=P.off,d=G.dir;let best=null,bs=1e9;for(let i=1;i<5;i++){const r=O[i];if(!r||!r.route||!r.route.length)continue;const w=r.route[0],dep=(w[0]-P.L)*d+Math.hypot(w[0]-r.x,w[1]-r.y)*.15;if(dep<bs){bs=dep;best=r}}return best||O[1]}

// ---------- 2) RPO: a real read ----------
if(PL4_ON){
 {const _sn=snap;snap=function(...a){const was=G&&G.phase;const r=_sn.apply(this,a);try{if(was&&G.phase=='play'&&P&&P.pf&&P.pf.rpo&&P.run&&!P.kr){const D=P.def,O=P.off,d=G.dir,L=P.L,t=pl4Tgt();
   // the read man: the linebacker or safety nearest the quick throw (blitzers count; they crash for sure)
   let rd=null,bs=1e9;D.forEach((p,i)=>{if(i<4)return;const s=dist(p,t)+(i>=7&&i<=8?6:0);if(s<bs){bs=s;rd=p}});if(!rd)return r;
   const nm=(P.dpn||'').toLowerCase(),runD=/blitz|goal|run/.test(nm),passD=/cover|prevent|tampa|nickel|man|zone/.test(nm)&&!runD,iq=IQ();
   let pc=rd.rush?1:runD?.72:passD?.3:.5;if(cpuT(rd.t))pc=clamp(pc+(rnd()-.5)*(1-iq)*.4,0,1);   // smart CPU defenses disguise it better
   P.rpoR={d:rd,crash:rnd()<pc,tgt:t,sv:null};P.rpoDone=1;   // our read replaces the old box count (yours to pull is still open)
   if(pl4Me())G.msg=`RPO: watch the ringed ${rd.pos}. He crashes on the run? Pull it and throw. He sits? Let the back have it.`}}catch(e){console.error(e)}return r}}
 {const _st=step;step=function(dt,...a){const rp=P&&P.rpoR,live=rp&&!rp.done&&G.phase=='play'&&P.b&&(P.b.st=='qb'||(P.b.st=='carry'&&P.t<.9)||(P.b.st=='air'&&P.rpoX&&!rp.crash));let de=null,sv=null;
  try{if(live){de=rp.d;if(de.eng){if(de.eng.eng===de)de.eng.eng=null;de.eng=null}sv=[de.x,de.y]}}catch(e){}
  const r=_st.call(this,dt,...a);
  try{if(de&&sv&&G.phase=='play'&&!P.over){const d=G.dir,L=P.L,rb=P.off[P.ho||5],t=rp.tgt;de.x=sv[0];de.y=sv[1];
    // crash: he attacks the mesh. sit: he drops under the quick throw, and if the ball comes his way anyway he plays it
    if(rp.crash)mv(de,rb.x+d*.8,rb.y,de.spd*1.02,dt);else if(P.b.st=='air'){const q=P.off[0],tx=P.b.tx!=null?P.b.tx:t.x,ty=P.b.ty!=null?P.b.ty:t.y;mv(de,q.x+(tx-q.x)*.85,q.y+(ty-q.y)*.85,de.spd,dt)}
    else{const q=P.off[0];mv(de,q.x+(t.x-q.x)*.75,q.y+(t.y-q.y)*.75,de.spd*.85,dt)}
    if(P.t>1.1&&P.b.st!='air')rp.done=1;
    // the CPU quarterback (or your coach) makes the read just before the handoff
    if(!rp.dec&&P.b.st=='qb'&&P.run&&P.t>=.38&&!pl4Me()){rp.dec=1;const q=P.off[0],aw=(q.sk&&q.sk.awr)||65,right=rnd()<clamp(.66+(aw-60)/100,.55,.95),pull=(RPO_PULL_ON_CRASH?rp.crash:!rp.crash)==right;
     if(pull){P.run=0;P.scr=0;P.rusher=null;P.rpoX=1;throwTo(t);if(G.poss=='U')G.msg=rp.crash?'He crashed - pulled it and threw it behind him!':'Pulled it... into a sitting linebacker. Risky!'}
     else if(G.poss=='U')G.msg=rp.crash?'Handed off right into the crash. Oof.':'He sat back - handed it off.'}
    if(pl4Me()&&P.rpoX&&!rp.uMsg){rp.uMsg=1;G.msg=rp.crash?'Good read! He crashed - throw it!':'Uh oh, he sat in the lane. Careful where you throw.'}}}catch(e){console.error(e)}return r}}
 // the yellow ring on the read man (only when you're the one reading it)
 {const _df=drawField;drawField=function(...a){const r=_df.apply(this,a);try{const rp=P&&P.rpoR;if(rp&&!rp.done&&!rp.dec&&!P.rpoX&&G.phase=='play'&&pl4Me()&&P.t<1){const p=rp.d,s=P2(p.x,p.y);
   X.save();X.strokeStyle='#ffd84d';X.lineWidth=3;X.globalAlpha=.9;X.beginPath();X.ellipse(s[0],s[1],16,7,0,0,7);X.stroke();X.font='bold 11px "Trebuchet MS",sans-serif';X.fillStyle='#ffd84d';X.textAlign='center';X.fillText('READ',s[0],s[1]+20);X.restore();X.textAlign='left'}}catch(e){}return r}}
}

// ---------- 3) jet sweeps ----------
const pl4Jet=()=>P&&P.run&&!P.kr&&!(P.pf&&(P.pf.rpo||P.pf.opt||P.pf.flea||P.pf.hbp))&&(P.ho||5)!==5&&P.off[P.ho]&&P.off[P.ho].mo&&P.off[P.ho].mo.length;
if(PL4_ON){
 // snap it while he's still moving, a few steps before he crosses the quarterback
 {const _ms=motionStep;motionStep=function(dt,...a){const r=_ms.call(this,dt,...a);try{if(G.phase=='motion'&&pl4Jet()&&!P.jet){const j=P.off[P.ho],q=P.off[0],v=Math.hypot(j.vx||0,j.vy||0),dy=j.mo[j.mo.length-1][1]-j.sy;
   if(v>2&&Math.abs(j.y-q.y)<4.5&&Math.sign(q.y-j.y)==Math.sign(dy)){P.jet={dir:Math.sign(dy)||1,v};G.phase='pre';snap();if(G.phase!='play')P.jet=null}}}catch(e){console.error(e)}return r}}
 {const _sn=snap;snap=function(...a){const r=_sn.apply(this,a);try{if(G.phase=='play'&&P&&P.jet&&pl4Jet()){const j=P.off[P.ho],side=P.jet.dir;P.jet.edge=side>0?48:5;P.jet.j=j;
   // the end on the sweep side plays contain (stays wide instead of crashing inside)
   P.def.forEach((p,i)=>{if(i==0||i==3){if(Math.sign(p.y-26.5)==side)p.pl4c=1}
    // linebackers keying the back lose a beat to the speed motion (smart ones less often)
    if(i>=4&&i<=6&&!p.rush&&rnd()<clamp(.9-((p.sk&&p.sk.awr)||60)/140-(cpuT(p.t)?.15*IQ():0),.15,.6))p.bite=.3+rnd()*.15});
   // the back leads the way: he takes the linebacker on the sweep side
   const rb=P.off[5],lb=P.def.filter((p,i)=>i>=4&&i<=6&&!p.rush).sort((a,b)=>Math.abs(a.y-(26.5+side*6))-Math.abs(b.y-(26.5+side*6)))[0];if(rb&&lb&&rb!==j){rb.tg=lb;rb.blk=P.def.indexOf(lb)}}}catch(e){console.error(e)}return r}}
 {const _st=step;step=function(dt,...a){const J=P&&P.jet,on=J&&J.j&&G.phase=='play'&&!P.over;let sv=null,cs=[];
  try{if(on&&P.b.st=='qb')sv=[J.j.x,J.j.y];if(on&&P.t<1.2)P.def.forEach(p=>{if(p.pl4c&&!p.eng)cs.push([p,p.x,p.y])})}catch(e){}
  const r=_st.call(this,dt,...a);
  try{if(on&&G.phase=='play'&&!P.over){const d=G.dir,L=P.L,j=J.j,q=P.off[0];
    if(sv&&P.b.st=='qb'){j.x=sv[0];j.y=sv[1];mv(j,L-d*1.3,q.y+J.dir*8,j.spd,dt);
     if(Math.abs(j.y-q.y)<1.4||(j.y-q.y)*J.dir>0){P.b={st:'carry',c:j,x:j.x,y:j.y};P.rusher=j;P.scr=1;J.ht=P.t;sRec(j,'ra');if(G.poss=='U'&&pl4Me())G.msg='Jet sweep! Get to the edge.'}}
    else if(sv&&P.b.st=='carry'&&P.b.c===j&&J.ht==null){J.ht=P.t}
    cs.forEach(([p,x,y])=>{if(p.eng||P.b.st!='carry')return;p.x=x;p.y=y;mv(p,L+d*1.2,clamp(J.edge+(26.5-J.edge)*.18,2,51),p.spd*.9,dt)})}}catch(e){console.error(e)}return r}}
 // a CPU runner (or your coach's) stays flat behind the line until he's outside the tackles, then turns it up; everybody
 // else blocks for him (receivers stalk-block, like on a scramble)
 {const _cr=cpuRun;cpuRun=function(c,dt,...a){try{const J=P&&P.jet;if(J&&J.j===c&&J.ht!=null&&P.t-J.ht<.9&&Math.abs(c.y-26.5)<8.5)return mv(c,P.L-G.dir*.6,clamp(26.5+J.dir*11,2,51.3),c.spd,dt)}catch(e){}return _cr.call(this,c,dt,...a)}}
}

// ---------- 4) play action ----------
if(PL4_ON){
 {const _sn=snap;snap=function(...a){const r=_sn.apply(this,a);try{if(G.phase=='play'&&P&&P.pf&&P.pf.pa&&!P.run&&!P.kr){const q=P.off[0],rb=P.off[P.ho||5],d=G.dir;if(!rb||rb===q)return r;
   const side=Math.sign(rb.y-q.y)||1;P.paF={rb,mx:q.x-d*1.2,my:q.y+side*1.1,t1:.2,t2:.5,side,bit:[]};P.paDone=1}}catch(e){console.error(e)}return r}}
 {const _st=step;step=function(dt,...a){const f=P&&P.paF,on=f&&!f.done&&G.phase=='play'&&P.b&&P.b.st=='qb';let svR=null,svB=[];
  try{if(on){svR=[f.rb.x,f.rb.y];if(f.bit.length)f.bit.forEach(p=>svB.push([p,p.x,p.y]))}}catch(e){}
  const r=_st.call(this,dt,...a);
  try{if(on&&G.phase=='play'&&!P.over){const d=G.dir,L=P.L,q=P.off[0],rb=f.rb;
    // the back runs through the mesh and carries out the fake into the line
    rb.x=svR[0];rb.y=svR[1];if(P.t<f.t2)mv(rb,f.mx+d*.4,f.my,rb.spd*.95,dt);else mv(rb,L+d*1.2,f.my,rb.spd*.9,dt);
    if(P.t<f.t1+.12&&!(G.poss=='U'&&pl4Me()&&P.aim))mv(q,f.mx-d*.3,q.y+(f.my-f.side*.9-q.y)*.5,3.2,dt);
    if(P.t>=f.t1&&!f.mesh){f.mesh=1;P.mesh=rb;P.meshAt=P.t;q.an={k:'hand',t:0,d:.3};
     // who bites: linebackers and safeties with less awareness (smart CPU defenses bite less)
     P.def.forEach((p,i)=>{if(!((i>=4&&i<=6)||i>=9)||p.rush)return;const c=(cpuT(p.t)?1.3-.6*IQ():1)*clamp(.85-((p.sk&&p.sk.awr)||60)/150,.12,.6);if(rnd()<c){p.bite=.5;f.bit.push(p)}});
     if(G.poss=='U'&&pl4Me())G.msg='Fake handoff...'}
    // biters step up toward the fake instead of standing still
    svB.forEach(([p,x,y])=>{if(p.eng||p.bite<=.2)return;p.x=x;p.y=y;mv(p,L+d*1.5,rb.y+(p.y-rb.y)*.4,p.spd*.55,dt)});
    if(P.t>=f.t2){f.done=1;if(P.mesh===rb)P.mesh=null;if(G.poss=='U'&&pl4Me())G.msg=f.bit.length?`${f.bit.length} bit on the fake! Throw it.`:'Nobody bit. Throw it anyway!';
     if(f.q){const t=f.q;f.q=null;throwAt(t[0],t[1])}}}}catch(e){console.error(e)}return r}}
 // no throwing in the middle of the fake: the throw goes as soon as the QB pulls the ball back out
 {const _ta=throwAt;throwAt=function(tx,ty,...a){try{const f=P&&P.paF;if(f&&!f.done&&G.phase=='play'&&P.b&&P.b.st=='qb'){f.q=[tx,ty];return}}catch(e){}return _ta.call(this,tx,ty,...a)}}
}

// ---------- 5) trick plays are a gamble ----------
if(PL4_ON){
 const TR_FUM={flea:.09,rev:.06,hkl:.09,wrp:.06};
 // after the first one: chance that the exchange is fumbled, how much wilder the throw is, chance a rusher comes free
 const TRK_FUM={flea:.33,rev:.25,hkl:.7,wrp:.3,hbp:.28},TRK_ERR=3,TRK_FREE=.8;
 // count them when the ball is snapped: G.trkN = [yours, theirs] (turned around online: gvFlip, online/p2view.js)
 {const _sn=snap;snap=function(...a){const r=_sn.apply(this,a);try{if(G.phase=='play'&&P&&!P.kr&&!P.trkC&&pl4Trick(P.pf)&&!G.prac&&!G.tut&&!G.drill){
   const n=G.trkN=G.trkN||[0,0],i=G.poss=='U'?0:1;P.trkC=1;P.trkR=n[i]++;if(P.trkR&&!i&&pl4Me())G.msg=TRK_MSG}}catch(e){console.error(e)}return r}}
 // told when you pick one; the CPU and the coaches leave them alone
 {const _ap=applyPlay;applyPlay=function(...a){const r=_ap.apply(this,a);try{if(G.phase=='pre'&&G.poss=='U'&&P&&trkSeen('U')&&pl4Trick(P.pf))G.msg=TRK_MSG}catch(e){}return r}}
 const trkNot=(f,t)=>function(...a){let n=f.apply(this,a);try{for(let i=0;i<8&&trkSeen(t)&&pl4Trick(allP()[n]);i++)n=f.apply(this,a)}catch(e){}return n};
 cpuPlay=trkNot(cpuPlay,'C');coachPlay=trkNot(coachPlay,'U');
 // the defense stays home: until the throw, whoever is in coverage keeps on top of his man or his zone instead of coming up
 // for the run, and on a reverse the linebackers go with the receiver who is coming around
 {const _st=step;step=function(dt,...a){const f=P&&P.pf;let sv=null;
  try{if(f&&P.trkR&&G.phase=='play'&&!P.over&&P.b.st!='air'&&(f.rev?P.run&&!P.revDone:(f.flea||f.hbp||f.wrp)&&(P.run||P.b.st=='qb')))
   sv=P.def.filter((p,i)=>!p.eng&&!p.fall&&!p.gone&&!(p.stun>0)&&!ctlD(p)&&(f.rev?i>=4&&i<=6:!p.rush)).map(p=>[p,p.x,p.y])}catch(e){}
  const r=_st.call(this,dt,...a);
  try{if(sv&&G.phase=='play'&&!P.over&&P.b.st!='air'&&!P.revDone){const d=G.dir,L=P.L;sv.forEach(([p,x,y])=>{if(p.eng||p.fall)return;p.x=x;p.y=y;p.bite=0;
    const v=f.rev?P.off[f.rev]:p.cover||p.zm,z=p.zone;
    if(f.rev)mv(p,L+d*1.5,v.y,p.spd*.95,dt);
    else if(v){mv(p,v.x+(v.vx||0)*.3+d*((v.vx||0)*d>3?3:1.4),v.y+(v.vy||0)*.3,p.spd,dt);p.cx=v.x;p.cy=v.y}
    else if(z)mv(p,z[0],z[1],p.spd*.9,dt)})}}catch(e){console.error(e)}return r}}
 {const _st=step;step=function(dt,...a){const f=P&&P.pf,pre=f&&G.phase=='play'&&!P.over?{flea:P.fleaDone,rev:P.revDone,hkl:P.hklDone,wrp:P.wrpDone,hb:P.hbDone,b:P.b&&P.b.c}:null;
  const r=_st.call(this,dt,...a);
  try{if(pre&&G.phase=='play'&&!P.over){const fired=Object.keys(TR_FUM).filter(k=>f[k]&&!pre[k]&&P[k+'Done']);if(pre.hb==null&&f.hbp&&P.hbDone)fired.push('hbp');
    if(fired.length){P.trk=1;
     // good defenders don't fall for it as often
     P.def.forEach(p=>{if(p.bite>0&&(P.trkR||rnd()<clamp(((p.sk&&p.sk.awr)||60)/110-.15+(cpuT(p.t)?.25*IQ():0),.1,.75)))p.bite=0});
     // the second time nobody falls for it, and the lineman nearest the ball slips his block
     if(P.trkR){const b=P.b.st=='carry'?P.b.c:P.off[0],t=P.def.filter(p=>p.eng).sort((a,c)=>dist(a,b)-dist(c,b))[0];P.def.forEach(p=>{if(!p.eng)p.boost=Math.max(p.boost||0,1)});
      if(t&&rnd()<TRK_FREE){const o=t.eng;if(t.helper){t.helper.help=null;t.helper=null}o.eng=t.eng=null;t.cool=.25;t.boost=1.2;o.cool=.9;o.stun=.4;o.rt=0}}
     // and every extra exchange can go on the ground
     const F=P.trkR?TRK_FUM:TR_FUM,k=fired.find(x=>F[x]);if(k&&rnd()<F[k]&&typeof looseStart=='function'){const c=P.b.st=='carry'?P.b.c:P.off[0];if(c){G.msg='The exchange is fumbled! LOOSE BALL!';looseStart(c,'lat')}}}}}catch(e){console.error(e)}return r}}
 // hook and lateral: the catcher actually hooks up and waits a beat for the trailer (that's where the risk is: the
 // defense closes in while he waits) instead of just turning it into a free deep catch-and-run
 {const _st=step;step=function(dt,...a){let c=null,sv=null;try{const f=P&&P.pf;if(f&&f.hkl&&!P.hklDone&&G.phase=='play'&&P.b&&P.b.st=='carry'){const k=P.off[f.hkl[0]];if(k&&P.b.c===k&&P.rec===k){P.hkW=(P.hkW||0)+dt;if(P.hkW<.5){c=k;sv=[k.x,k.y]}}}}catch(e){}
  const r=_st.call(this,dt,...a);
  try{if(c&&sv&&G.phase=='play'&&!P.over&&P.b.c===c){const nx=sv[0]+(c.x-sv[0])*.35,ny=sv[1]+(c.y-sv[1])*.35;c.x=nx;c.y=ny;P.b.x=nx;P.b.y=ny}}catch(e){}return r}}
 // a CPU quarterback (or your coach) running hook and lateral throws to the hook man, not straight to the trailer
 {const _tt=throwTo;throwTo=function(t,...a){try{const f=P&&P.pf;if(f&&f.hkl&&!P.hklDone&&!pl4Me()&&t===P.off[f.hkl[1]]&&P.off[f.hkl[0]])t=P.off[f.hkl[0]]}catch(e){}return _tt.call(this,t,...a)}}
 // throws by a non-quarterback, or after the trick, are less accurate
 {const _ta=throwAt;throwAt=function(tx,ty,...a){try{if(P&&P.trk&&P.b&&P.b.st=='qb'){const q=P.off[0],dd=Math.hypot(tx-q.x,ty-q.y),notQB=q.pos!='QB'&&q.pos!='H',e=(.6+dd*.035)*(notQB?1.7:1)*(P.trkR?TRK_ERR:1);tx+=gauss()*e;ty=clamp(ty+gauss()*e,1,52)}}catch(e){}return _ta.call(this,tx,ty,...a)}}
}
