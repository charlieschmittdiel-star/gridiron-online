'use strict';
// Special teams line up before the snap (football), like every other play:
// - You call Punt, Pooch Punt or Field Goal: the kick team runs on and sets up in its formation, and the kick starts
//   when you snap (Enter, the Snap button or a drag on the field). Pick any other play to send the offense back out.
// - The CPU (or your coach in career mode) is going to punt or kick: its kick team comes out before the snap, so you
//   see it and can call your return or block. If you call a return or a block, your unit lines up for it right away.
// - Kickoffs: while you pick the kick or the return, both teams are already lined up on the field.
// Loaded after kick.js, special.js, stplays.js, st3.js and tw.js. It wraps doPunt, doFG, snap, setup, applyPlay,
// applyDef, fakeSet, cpu4th, coach4th and startKick, so the original code stays untouched.
{const add=[['Playbook','stpre','Special teams line up before the snap','Punts, field goals and kickoffs line up on the field as soon as they are called, like normal plays: you see the formation, then snap. When the CPU is going to punt or kick, its kick team comes out before the snap too, so you can call your return or block.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]=='kick');if(c&&!c[2].split(' ').includes('stpre'))c[2]+=' stpre'}catch(e){}}
const stpOn=()=>typeof feat=='function'&&feat('stpre');
let STP_GO=0;                                   // 1 while the real kick is being started, so the wrappers below let it through
const stpKey=()=>G.poss+'|'+G.down+'|'+Math.round(P.L*10)+'|'+G.ytg;
const stpAuto=()=>typeof autoMode=='function'&&autoMode();
// ---------- you call the kick: line it up, wait for the snap ----------
function stpUserCall(){return stpOn()&&!STP_GO&&G&&P&&G.phase=='pre'&&!G.ch&&G.poss=='U'&&!G.two&&!G.drill&&!(CAR()&&!qbIsMe())&&!stpAuto()}
function stpSnap(){return{off:P.off.map(p=>({pid:p.pid,sk:p.sk,o:p.o,pos:p.pos,x:p.x,y:p.y,sx:p.sx,sy:p.sy,fa:p.fa,route:p.route,ri:p.ri,mo:p.mo,mi:p.mi,blk:p.blk,tg:p.tg})),
 def:P.def.map(p=>({x:p.x,y:p.y,sx:p.sx,sy:p.sy,fa:p.fa})),run:P.run,b:P.b,msg:G.msg}}
function stpMsg(k,pooch){return k=='fg'?`Field goal unit is out: a ${fgDist()}-yard try. Snap when you're set, or pick another play.`:`${pooch?'Pooch punt':'Punt'} team is out. Snap when you're set, or pick another play.`}
function stpArm(k){const pooch=k=='punt'&&G.pooch?1:0;
 if(G.stPre&&G.stPre.u){if(G.stPre.k==k&&G.stPre.pooch==pooch){G.pbOpen=false;return ui()}stpDisarm()}
 const sn=stpSnap();kForm(k);P.run=1;P.b={st:'pre',x:P.L-G.dir*.6,y:26.5};
 G.stPre={u:1,k,pooch,sn,key:stpKey()};G.pooch=0;G.pbOpen=false;G.msg=stpMsg(k,pooch);ui()}
function stpDisarm(){const s=G&&G.stPre;if(!s)return;G.stPre=null;if(!s.u||!s.sn||!P)return;
 P.off.forEach((p,i)=>Object.assign(p,s.sn.off[i]));P.def.forEach((p,i)=>Object.assign(p,s.sn.def[i]));P.run=s.sn.run;P.b=s.sn.b;G.pooch=0;if(s.sn.msg!=null)G.msg=s.sn.msg}
{const _dp=doPunt;doPunt=function(...a){if(stpUserCall())return stpArm('punt');return _dp.apply(this,a)}}
{const _df=doFG;doFG=function(...a){if(stpUserCall())return stpArm('fg');return _df.apply(this,a)}}
// the snap starts the kick you lined up
{const _sn=snap;snap=function(...a){try{const s=G&&G.stPre;if(s&&s.u&&G.phase=='pre'&&!G.ch&&G.poss=='U'){
   if(!stpOn()||s.key!==stpKey())stpDisarm();
   else{G.stPre=null;G.pooch=s.pooch;P.aim=null;STP_GO=1;try{s.k=='fg'?doFG():doPunt()}finally{STP_GO=0}return}}}catch(e){console.error(e);STP_GO=0}
 return _sn.apply(this,a)}}
// any other play (or a fake) sends the offense back out
{const _ap=applyPlay;applyPlay=function(...a){try{if(G&&G.stPre&&G.stPre.u&&!STP_GO)stpDisarm()}catch(e){console.error(e)}return _ap.apply(this,a)}}
{const _fk=fakeSet;fakeSet=function(...a){try{if(G&&G.stPre&&G.stPre.u)stpDisarm()}catch(e){console.error(e)}return _fk.apply(this,a)}}
// keep the kick call on screen while it's lined up
{const _ui=ui;ui=function(...a){const r=_ui.apply(this,a);try{const s=G&&G.stPre;if(s&&G.phase=='pre'&&!G.ch&&!G.pbOpen){const h=$('hint');if(h)h.textContent=G.msg||''}}catch(e){}return r}}
// ---------- the CPU (or your career coach) is going to kick: its kick team comes out before the snap ----------
// The 4th-down decision is made now instead of at the snap (same math), then used at the snap.
function stpPlan(){if(!stpOn()||!G||!P||G.phase!='pre'||G.ch||G.down!=4||G.two||G.drill||P.kr)return;
 const cpu=G.poss=='C',coach=G.poss=='U'&&CAR()&&!qbIsMe();if(!cpu&&!coach)return;
 const dp=doPunt,df=doFG,xl=typeof xLog=='function'?xLog:null,msg=G.msg,pooch0=G.pooch;let k='go';
 doPunt=()=>{k='punt'};doFG=()=>{k='fg'};if(xl)xLog=()=>{};
 try{cpu?cpu4th():coach4th()}catch(e){console.error(e)}finally{doPunt=dp;doFG=df;if(xl)xLog=xl}
 const fake=k=='go'&&/FAKE PUNT/i.test(G.msg||'')?1:0,pooch=k=='punt'&&G.pooch?1:0;G.msg=msg;G.pooch=pooch0;
 G.st4={key:stpKey(),k,pooch,fake};if(k=='go')return;
 // their kick team lines up; your defense stays in the call you have until you pick a return or block
 const keep=cpu?P.def.map(p=>({x:p.x,y:p.y,sx:p.sx,sy:p.sy,fa:p.fa})):null;kForm(k);P.run=1;P.b={st:'pre',x:P.L-G.dir*.6,y:26.5};
 if(keep&&!G.stc)P.def.forEach((p,i)=>Object.assign(p,keep[i]));
 G.msg=cpu?`They're sending out the ${k=='fg'?'field goal':'punt'} team. Call your ${k=='fg'?'block':'return'}, then snap.`:`The coach sends out the ${k=='fg'?'field goal':'punt'} team.`;ui()}
function stpPlanned(){const s=G&&G.st4;return stpOn()&&s&&P&&s.key===stpKey()?s:null}
function stpDo(s){G.st4=null;if(s.k=='go'){if(s.fake){G.msg='FAKE PUNT by the CPU!';if(typeof xLog=='function'&&G.opp)xLog(`${tAbbr(G.opp.n)}: fake punt!`)}return false}
 if(s.pooch)G.pooch=1;STP_GO=1;try{s.k=='fg'?doFG():doPunt()}finally{STP_GO=0}return true}
{const _c4=cpu4th;cpu4th=function(...a){const s=stpPlanned();if(s&&G.poss=='C')return stpDo(s);return _c4.apply(this,a)}}
{const _c4=coach4th;coach4th=function(...a){const s=stpPlanned();if(s&&G.poss=='U')return stpDo(s);return _c4.apply(this,a)}}
{const _se=setup;setup=function(...a){if(G){G.stPre=null;G.st4=null}const r=_se.apply(this,a);try{stpPlan()}catch(e){console.error(e)}return r}}
// you call a return or a block against their kick team: your unit lines up for the kick
{const _ad=applyDef;applyDef=function(...a){const r=_ad.apply(this,a);try{const s=stpPlanned();if(s&&s.k!='go'&&G.poss=='C'&&G.phase=='pre'&&G.stc){
  const keep=P.off.map(p=>({pid:p.pid,sk:p.sk,o:p.o,pos:p.pos,x:p.x,y:p.y,sx:p.sx,sy:p.sy,fa:p.fa,route:p.route,mo:p.mo,blk:p.blk})),run=P.run,b=P.b;
  kForm(s.k);P.off.forEach((p,i)=>Object.assign(p,keep[i]));P.run=run;P.b=b}}catch(e){console.error(e)}return r}}
// ---------- kickoffs: both teams line up while you pick the kick or the return ----------
function stpKoLine(kt){const rt=kt=='U'?'C':'U',d=rt=='U'?1:-1,own=d>0?10:110,K=(d>0?110:10)-d*35,ch=G.ch,msg=G.msg;
 G.ch=null;G.poss=rt;G.dir=d;G.down=1;G.ytg=10;G.los=own+d*25;G.phase='pre';setup();G.ch=ch;G.msg=msg;
 const O=P.off,D=P.def,ret=O[5];
 D.forEach((p,i)=>{p.x=p.sx=K+d*1;p.y=p.sy=4+i*4.5;p.fa=d>0?Math.PI:0});D[5].x=D[5].sx=K+d*6;D[5].y=D[5].sy=26.5;
 [6,7,8,9,10,1,2,3,4].forEach((i,j)=>{const p=O[i];p.x=p.sx=K-d*(j<5?11:24);p.y=p.sy=j<5?16+j*5.2:8+(j-5)*12.5});
 ret.x=ret.sx=own+d*7;ret.y=ret.sy=26.5;O[0].x=O[0].sx=own+d*9;O[0].y=O[0].sy=34.5;
 O.forEach(p=>{p.route=[];p.mo=null;p.fa=d>0?0:Math.PI});P.run=1;P.kr=1;P.b={st:'kick',x:K,y:26.5,z:.2};ui()}
{const _sk=startKick;startKick=function(kind,kt,...a){const r=_sk.call(this,kind,kt,...a);try{if(stpOn()&&kind=='ko'&&G&&G.ch&&(G.ch.k=='kc'||G.ch.k=='krc')&&P)stpKoLine(kt)}catch(e){console.error(e)}return r}}
