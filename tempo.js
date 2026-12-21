'use strict';
// Tempo (football): Normal, No huddle and Chew clock, picked in the play bar where the Hurry-up button was (H cycles them).
//  - Walk-up time: after each play your offense has to get to the new spot. The farther the ball went, the longer it
//    takes the line and everyone else to get downfield, and that time comes off the play clock (and off the game clock
//    when it is running) before you even pick a play.
//      Normal:     normal walk-up (about 5 s plus 0.3 s a yard), any play. With the game clock running, calling a
//                  play leaves 20 s on the play clock.
//      No huddle:  much shorter walk-up (about 2 s plus 0.1 s a yard), but you can only call plays from the same
//                  formation as the last play (like an audible). The defense also can't change its call (old hurry-up).
//      Chew clock: slow walk-up, your players lose less stamina running plays, and calling a play with the game clock
//                  running leaves 10 s on the play clock, so you don't have to sit and wait it out yourself.
//    In both, if less is already left on the play clock, nothing more comes off. A play you never pick (you just snap
//    the one already selected) counts as called at the snap.
//  - The tempo you pick before a play decides the walk-up after it. The play clock target uses the tempo when the play is called; stamina uses the tempo at the snap.
// Only for you on offense when you call the plays, in real games (not practice, tutorials or drills).
// Wraps setup, snap, clockAtSnap, pickPlay, suggest, careerLoop, step, chg, applyPlay, pbHTML, ui, draw and hit; G.hurry stays in step with No huddle.
// All the numbers are in TPO.
{const a=['On the field','tempo','Tempo: no huddle and chew clock','Pick Normal, No huddle or Chew clock in the play bar (or press H). After every play your offense needs time to walk to the new spot, more the farther the ball went, and it comes off the play clock. No huddle gets there much faster but only lets you call plays from the same formation. Chew clock walks up slowly and uses less stamina. With the game clock running, calling a play leaves 20 seconds on the play clock in Normal and 10 in Chew clock.'];
 if(!FEATS.some(f=>f[1]==a[1])){let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)}}
try{if(typeof pclCat=='function')pclCat('rules','tempo')}catch(e){}
const TPO={
 walk:{n:[5,.3,20],nh:[2,.1,7],cc:[7,.45,26]},   // seconds: base + per yard the ball moved, capped
 leave:{n:20,cc:10},// calling a play runs the play clock down to this many seconds (never adds time)
 ccStam:.35,        // chew clock: share of the stamina your offense would lose running a play that it keeps
 name:{n:'Normal',nh:'No huddle',cc:'Chew clock'}};
const tpOn=()=>feat('tempo')&&G&&P;
const tpReal=()=>G.live&&!G.tut&&!G.prac&&!G.drill&&!G.rp&&!(typeof autoMode=='function'&&autoMode());
const tpMine=()=>G.poss=='U'&&typeof qbIsMe=='function'&&qbIsMe();
const tpGet=()=>G.tempo||(G.hurry?'nh':'n');
function tpSet(t){G.tempo=t;G.hurry=t=='nh'?1:0;
 G.msg=t=='nh'?'No huddle: after this play your offense hurries to the line. Same formation only.':t=='cc'?'Chew clock: slow walk-up, less stamina used, and calling a play leaves 10 s on the play clock.':'Normal tempo: normal walk-up, call any play. Calling one leaves 20 s on the play clock.'}

// ---------- walk-up time ----------
const tpWalk=(t,y)=>{const w=TPO.walk[t]||TPO.walk.n;return Math.min(w[2],w[0]+w[1]*y)};
// where the last real snap was (so the next setup knows how far everyone has to walk)
{const _sn=snap;snap=function(...a){const was=G&&G.phase;const r=_sn.apply(this,a);
  try{if(was!='play'&&G.phase=='play'&&P&&!P.kr&&!G.two){G.wk={L:P.L,q:G.q,dir:G.dir,poss:G.poss};
    P.ccPlay=tpOn()&&tpReal()&&tpMine()&&tpGet()=='cc'}}catch(e){console.error(e)}return r}}
{const _su=setup;setup=function(...a){const r=_su.apply(this,a);
  try{const w=G.wk;G.wk=null;if(!tpOn()||!tpReal()||!tpMine()||G.two||G.ch||P.kr||!w)return r;
   if(w.poss!='U'||w.q!==G.q||w.dir!==G.dir||!(G.drv>0))return r;
   const t=tpGet(),y=Math.round(Math.abs(P.L-w.L));P.wk={t,y,s:Math.round(tpWalk(t,y))};
   if(t=='nh')P.nh={S:typeof audNow=='function'?audNow():null,F:G.form||null}}catch(e){console.error(e)}return r}}
// applied on the first frame before the snap: off the play clock, and off the running game clock (real-time clock on)
function tpApply(){const k=P.wk;if(!k||k.done||G.phase!='pre'||G.ch||!$('modal').hidden||G.paused)return;k.done=1;
 if(feat('pclock')){P.pcl=Math.max(5,PCL_LEN-k.s);P.pcR=G.run;P.pcF=0}
 const rt=typeof RTC=='function'&&RTC();let note=`${TPO.name[k.t]}: ${k.s} s to get to the ball${k.y?` (${k.y} yds downfield)`:''}.`;
 if(G.run&&rt&&k.s>0){const was=G.clk;G.clk=Math.max(0,was-k.s);
  if((G.q==2||G.q==4)&&!G['w'+G.q]&&was>120&&G.clk<=120){G['w'+G.q]=1;G.clk=120;G.run=false;if(feat('pclock')){P.pcl=PCL_LEN;P.pcR=false}note+=' Two-minute warning. The clock is stopped.'}
  else if(G.clk<=0){G.clk=0;P.over=1;P.ranoff=1;G.msg='Time runs out before the snap.';G.phase='post';G.pt=1.4;G.next='same';G.nl=P.L;ui();return}}
 G.msg=note+' '+(G.msg||'');ui()}
{const _cl=careerLoop;careerLoop=function(dt){try{if(P&&P.wk&&!P.wk.done&&tpOn())tpApply()}catch(e){console.error(e)}return _cl(dt)}}

// ---------- calling a play: run the play clock down to the tempo's target ----------
function tpBurn(s){const was=G.clk;G.clk=Math.max(0,was-s);
 if((G.q==2||G.q==4)&&!G['w'+G.q]&&was>120&&G.clk<=120){G['w'+G.q]=1;G.clk=120;G.run=false;if(feat('pclock')){P.pcl=PCL_LEN;P.pcR=false;P.pcF=0}G.msg='Two-minute warning. The clock is stopped.';ui();return true}
 if(G.clk<=0){G.clk=0;P.over=1;P.ranoff=1;G.msg='You chew the rest of the clock. Time runs out.';G.phase='post';G.pt=1.4;G.next='same';G.nl=P.L;ui();return true}
 return false}
// once per play, only while the game clock runs. Returns true when it stopped the snap (two-minute warning, time out).
function tpLeave(){const t=tpGet(),to=TPO.leave[t];
 if(to==null||!tpOn()||!tpReal()||!tpMine()||G.phase!='pre'||G.ch||!G.run||P.ranoff||P.lvDone)return false;
 if(P.wk&&!P.wk.done)return false;
 const rt=typeof RTC=='function'&&RTC(),pc=feat('pclock')&&P.pcl!=null?P.pcl:Math.max(0,PCL_LEN-(P.wk?P.wk.s:0)-(P.rtT||0));
 // real-time clock: the game clock has been running all along, so only the difference comes off. Without it, nothing
 // has come off the game clock yet, so the whole used part of the play clock does (and replaces the usual runoff).
 const left=Math.min(pc,to),s=Math.round(rt?pc-left:PCL_LEN-left);
 // Normal tempo never ends the half by itself
 if(t=='n'&&s>=G.clk)return false;
 P.lvDone=1;if(!rt)P.ranoff=1;if(s<=0)return false;
 if(feat('pclock')){if(P.pcl==null)P.pcR=G.run;P.pcl=left}
 if(tpBurn(s))return true;
 G.msg=`${TPO.name[t]}: ${s} s off the clock, ${Math.round(left)} on the play clock.`;return false}
// a play picked in the play bar or the playbook, with the number keys, or from the coach's suggestion
const tpCalled=()=>{try{if(tpLeave())return;if(P&&P.lvDone)ui()}catch(e){console.error(e)}};
['plays','pb'].forEach(id=>{const el=$(id);if(el)el.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-p]');if(b&&P&&b.dataset.p===P.name)tpCalled()})});
if(typeof pickPlay=='function'){const _pp=pickPlay;pickPlay=function(n,u,...a){const r=_pp.call(this,n,u,...a);if(u&&P&&P.name===n)tpCalled();return r}}
if(typeof suggest=='function'){const _sg=suggest;suggest=function(...a){const r=_sg.apply(this,a);if(G&&G.called&&G.poss=='U')tpCalled();return r}}
{const _ca=clockAtSnap;clockAtSnap=function(...a){
  try{if(tpLeave())return true}catch(e){console.error(e)}
  return _ca.apply(this,a)}}
// chew clock: your offense keeps part of the stamina it would lose running the play
{const _st=step;step=function(dt,...a){const on=P&&P.ccPlay&&G.phase=='play'&&G.poss=='U';const pl=on?P.off.slice():null,sv=on?pl.map(p=>p.stm):null;
  const r=_st.call(this,dt,...a);
  try{if(on&&P&&P.off)pl.forEach((p,i)=>{const b=sv[i];if(b!=null&&p.stm!=null&&p.stm<b)p.stm=b-(b-p.stm)*(1-TPO.ccStam)})}catch(e){}return r}}

// ---------- no huddle: same formation only ----------
const nhOn=()=>tpOn()&&P.nh&&G.poss=='U'&&G.phase=='pre'&&!G.ch;
const nhOK=n=>!nhOn()||n===P.name||!P.nh.S||typeof audOf!='function'||audOf(n)===P.nh.S;
const nhName=()=>typeof audName=='function'&&P.nh&&P.nh.S?audName(P.nh.S):'this formation';
const NHC={cap:0,n:null};
{const _ap=applyPlay;applyPlay=function(n,...a){if(NHC.cap){NHC.n=n;return}
  try{if(nhOn()&&n===P.name&&(G.form||null)!==(P.nh.F||null)){G.form=P.nh.F;G.msg='No huddle: the formation stays the same until the snap.';return}}catch(e){}
  return _ap.call(this,n,...a)}}
{const _cg=chg;chg=function(fn){if(!nhOn())return _cg(fn);
  const rn=P.run;NHC.cap=1;NHC.n=null;try{fn()}catch(e){}finally{NHC.cap=0;P.run=rn}const n=NHC.n;
  if(n&&!nhOK(n)){G.msg=`No huddle: you can only call plays from this formation (${nhName()}). ${n} lines up differently.`;ui();return}
  return _cg(fn)}}
function nhDim(root){if(!root)return;const on=nhOn();root.querySelectorAll('[data-p]').forEach(b=>{const no=on&&!nhOK(b.dataset.p);
 if(no&&!b.classList.contains('noaud')){b.classList.add('noaud');b.title='No huddle: not in this formation';b.dataset.nh=1}
 else if(!no&&b.dataset.nh){delete b.dataset.nh;b.title='';if(!(typeof audOK=='function'&&!audOK(b.dataset.p)))b.classList.remove('noaud')}})}
{const _pb=pbHTML;pbHTML=function(u,...a){let h=_pb.call(this,u,...a);try{if(u&&nhOn()){h=h.replace('Call a play',`Call a play (no huddle: ${nhName()} only)`);const box=document.createElement('div');box.innerHTML=h;nhDim(box);h=box.innerHTML}}catch(e){console.error(e)}return h}}
{const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{if(G&&P&&G.phase=='pre')nhDim($('plays'))}catch(e){}return r}}

// ---------- the three buttons, where the Hurry-up button was ----------
{const _ui=ui;ui=function(...a){const r=_ui.apply(this,a);
  try{if(!tpOn()||G.phase!='pre'||G.ch||!tpMine())return r;const pl=$('plays'),old=pl&&pl.querySelector('[data-a="hurry"]');if(!old)return r;const t=tpGet();
   old.insertAdjacentHTML('beforebegin',['n','nh','cc'].map(k=>`<button data-a="tempo" data-tm="${k}" class="${t==k?'on':''}" title="Tempo (H)">${TPO.name[k]}</button>`).join(''));old.remove();
   const h=$('hint');if(h&&nhOn()&&!/No huddle:/.test(h.textContent))h.textContent+=` No huddle: ${nhName()} plays only.`}catch(e){console.error(e)}return r}}
$('plays').addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-tm]');if(!el||!tpOn())return;tpSet(el.dataset.tm)},true);
// H cycles Normal, No huddle, Chew clock
{const _h=hit;hit=function(k,...a){try{if(k=='h'&&tpOn()&&G.phase=='pre'&&!G.ch&&tpMine()&&$('modal').hidden){const o=['n','nh','cc'];tpSet(o[(o.indexOf(tpGet())+1)%3]);ui();return}}catch(e){console.error(e)}return _h.call(this,k,...a)}}
// the Controls page says what H does now
addEventListener('load',()=>{try{const _cp=ctlPage;ctlPage=function(...a){const r=_cp.apply(this,a);try{if(feat('tempo'))document.querySelectorAll('#modal td').forEach(td=>{if(td.textContent=='Hurry-up')td.textContent='Tempo (normal, no huddle, chew clock)'})}catch(e){}return r}}catch(e){}});
