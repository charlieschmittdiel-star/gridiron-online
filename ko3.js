'use strict';
// Kickoffs are plays (football). Switch: "Kickoffs are plays" (On the field), on by default.
//  - Before every kickoff both teams line up and you call it like any other play: the kick or return cards sit in the
//    play bar and the playbook (1-9 or a click picks one, the coach's pick is called to start with), the field shows
//    the call's formation, and nothing happens until you press Snap (Enter). Receiving, Snap means "ready".
//  - New kicks: Deep Left and Deep Right (into a corner), Pooch (high and short, to the 22), Mortar (high and deep, to
//    the 6) and Surprise Onside (no onside formation, so they don't see it coming).
//  - New returns, including trick plays with two returners: Two Deep (two men back, the other one leads), Reverse (the
//    catcher runs at the other returner, who takes the handoff the other way behind a wall), Fake Reverse (same look,
//    the catcher keeps it while the coverage chases the decoy), Throwback (run one way to pull the coverage, then throw
//    a lateral back across the field to the other returner; the Lateral key, or the CPU does it for you) and Hands Team
//    (sure hands up front for an onside kick; deep kicks are fair-caught).
//  - Onside kicks depend on the calls: an onside kick into the Hands Team rarely works, a surprise onside against a
//    normal return often does. The CPU picks from all of these too (and finally onside kicks when it's behind late).
//  - Less finicky: a returner within a few steps of the ball when it comes down catches it (while you steer under a
//    kick he is pulled toward the spot near the end, so a small miss no longer turns into a loose ball), and a kick
//    caught in your end zone becomes a touchback if you just stand there for a moment (run out to return it).
// Wraps startKick, stPick, stUI, stMenuHTML, stMenuList, stCpuRet, stCpuKick, onside, retSVG, snap, hit, krSetup
// and step. Load it after kickoff2.js, st3.js, stpre.js, kmove.js and xfer.js.
{const add=[['On the field','ko3','Kickoffs are plays','Line up and call every kickoff like a normal play, then press Snap: deep, corner, pooch, mortar, squib, sky and onside kicks; returns including trick plays with two returners (reverse, fake reverse, throwback) and a hands team. A returner near the ball always catches it, and a kick caught in your end zone is a touchback if you stand still.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=FCATS.find(c=>c[0]=='kick');if(c&&!c[2].split(' ').includes('ko3'))c[2]+=' ko3'}catch(e){}}
const K3_ON=()=>{try{return feat('ko3')&&stRetOn()}catch(e){return false}};
const K3_REACH=4.5;   // a returner this close to where the kick comes down catches it
// ---------- the new kicks and returns ----------
{const o={},S=SK_STOCK;o['Deep']=S['Deep'];o['Deep Left']={t:'deep',ax:1,ay:8};o['Deep Right']={t:'deep',ax:1,ay:45.3};o['Squib']=S['Squib'];o['Pooch']={t:'sky',ax:22};
 o['Sky Kick']=S['Sky Kick'];o['Mortar']={t:'sky',ax:6};o['Onside']=S['Onside'];o['Surprise Onside']={t:'onside',sur:1};
 for(const k in S)if(!(k in o))o[k]=S[k];for(const k in S)delete S[k];Object.assign(S,o)}
const K3_KINFO={'Deep Left':'Deep into their left corner: the sideline is a defender.','Deep Right':'Deep into their right corner: the sideline is a defender.',
 'Pooch':'High and short to about the 22. Your coverage is there when it comes down.','Mortar':'A high, deep kick to the 6. Long hang time: tackle him inside the 20.',
 'Surprise Onside':'An onside kick from your normal kickoff look. Works about half the time if they are not ready for it.'};
{const RM=SR_STOCK['Return Middle'],RR=SR_STOCK['Return Right'],FCp=SR_STOCK['Fair Catch'],o={};
 ['Return Middle','Return Left','Return Right','Wedge'].forEach(n=>o[n]=SR_STOCK[n]);
 // r2 = the second returner's spot (returner's view: yards in front of the catch, across from the returner's left);
 // lane2 = where the ball goes after the handoff or the throwback
 o['Two Deep']={k3:'two',r2:[0,38],p:RM.p,lane:RM.lane};
 o['Reverse']={k3:'rev',r2:[0,15],p:RR.p,lane:[[2,18],[2.5,13]],lane2:RR.lane};
 o['Fake Reverse']={k3:'fake',r2:[0,15],p:RM.p,lane:[[2,18],[6,23],[20,27],[45,27]]};
 o['Throwback']={k3:'tb',r2:[-1,47],p:RR.p,lane:[[3,18],[6,12],[8,9]],lane2:[[6,46],[25,47],[50,47]]};
 o['Hands Team']={k3:'hands',fc:1,p:FCp.p,lane:[]};
 o['Fair Catch']=SR_STOCK['Fair Catch'];
 for(const k in SR_STOCK)if(!(k in o))o[k]=SR_STOCK[k];for(const k in SR_STOCK)delete SR_STOCK[k];Object.assign(SR_STOCK,o)}
Object.assign(SR_INFO,{'Two Deep':'Two returners back: whoever does not catch it leads the way.','Reverse':'Trick play: run at the other returner and he takes the handoff the other way, behind a wall.',
 'Fake Reverse':'Trick play: run at the other returner, fake the handoff and keep it while they chase him.','Throwback':'Trick play: run one way, then throw a lateral back across the field to the other returner.',
 'Hands Team':'Onside kick defense: sure hands up front. A deep kick is fair-caught.'});
// trick plays need the full menu: no surprise onside without the fakes switch, and the return list keeps its order
{const _ml=stMenuList;stMenuList=function(recv,...a){const r=_ml.call(this,recv,...a);try{if(!recv&&!feat('fakes'))return r.filter(n=>n!='Surprise Onside')}catch(e){}return r}}
// ---------- the cards ----------
{const _rs=retSVG;retSVG=function(pl,...a){let s=_rs.call(this,pl,...a);try{if(pl&&pl.k3=='hands')return s.replace('FAIR CATCH','HANDS TEAM');if(!pl||!pl.r2)return s;const X=y=>2+y*108/53.3,Y=x=>74-clamp(x,-2,36)*68/37;let e='';
  if(pl.lane2&&pl.lane2.length)e+=`<path d="M${X(pl.r2[1])} ${Y(pl.r2[0])} ${pl.lane2.map(w=>'L'+X(w[1])+' '+Y(w[0])).join(' ')}" fill="none" stroke="#c084fc" stroke-width="2" stroke-dasharray="4 3"/>`;
  e+=`<circle cx="${X(pl.r2[1])}" cy="${Y(pl.r2[0])}" r="3.4" fill="#c084fc" stroke="#0b1410" stroke-width="1"/>`;
  if(pl.k3=='rev'||pl.k3=='fake'||pl.k3=='tb')e+=`<text x="56" y="20" fill="#c084fc" font-size="10" font-weight="800" text-anchor="middle" font-family="sans-serif">${pl.k3=='tb'?'THROWBACK':pl.k3=='fake'?'FAKE':'REVERSE'}</text>`;
  return s.replace('</svg>',e+'</svg>')}catch(err){return s}}}
{const _mh=stMenuHTML;stMenuHTML=function(recv,...a){let h=_mh.call(this,recv,...a);try{const c=G&&G.ch;if(!c||!c.ko3)return h;const d=document.createElement('div');d.innerHTML=h;
  d.querySelectorAll('.card[data-st]').forEach(el=>{const n=el.dataset.st,i=K3_KINFO[n];if(!recv&&i){const sm=el.querySelector('.p3t');if(sm)sm.textContent=i.split('.')[0]}if(n===G.k3c)el.classList.add('k3on')});
  const hd=d.querySelector('h3 span');if(hd)hd.textContent=recv?'Kickoff return: call your return, then press Snap':'Kickoff: call your kick, then press Snap';
  const go=d.querySelector('.p3go');if(go)go.innerHTML='Call it';return d.innerHTML}catch(err){return h}}}
// ---------- the call before the kick ----------
function k3Msg(){const c=G.ch;if(!c||!c.ko3)return;const recv=c.k=='krc',n=G.k3c,info=recv?SR_INFO[n]:(K3_KINFO[n]||SK_INFO[(SK_ALL()[n]||{}).t]);
 G.msg=(recv?`Kickoff return: ${n}. `:`Your kickoff: ${n}. `)+(info?info.split('.')[0]+'. ':'')+(TOUCH()?'Tap Snap when ready.':'Pick another (1-9, B for the playbook), or press Snap (Enter) when ready.')}
{const _sk=startKick;startKick=function(kind,kt,spot,...a){try{if(kind=='ko'&&G&&!G.live&&!G.stKO)G.k3pend=[kind,kt,spot];
  if(kind=='ko'&&K3_ON()&&G&&G.live&&!G.stKO&&!G.ch&&stMenuOK()){const recv=kt=='C';G.k3pend=null;
  G.ch={k:recv?'krc':'kc',a:[kind,kt,spot],ko3:1};G.phase='pre';G.run=false;G.pbOpen=true;
  const all=recv?SR_ALL():SK_ALL(),sg=stMenuSug(recv);G.k3c=sg&&all[sg.n]?sg.n:stMenuList(recv)[0];k3Msg();
  if(typeof stpKoLine=='function'&&typeof stpOn=='function'&&stpOn())stpKoLine(kt);k3Form();ui();return}}catch(e){console.error(e)}
 return _sk.call(this,kind,kt,spot,...a)}}
// the opening kickoff is set up before the game goes live (newGame), so it is called again once it is
{const k3Open=()=>{try{const pd=G&&G.k3pend;if(!pd||!G.live||!K3_ON()||!stMenuOK()||G.q!=1||G.sc[0]+G.sc[1]||G.ch)return;G.k3pend=null;startKick(...pd)}catch(e){console.error(e)}};
 const _sg=startGame;startGame=function(...a){const r=_sg.apply(this,a);k3Open();return r};
 if(typeof mToss=='function'){const _mt=mToss;mToss=function(rec,...a){try{if(G&&G.ch&&G.ch.ko3&&!rec)G.ch=null}catch(e){}return _mt.call(this,rec,...a)}}}
// the call's formation on the field (lined up by stpre.js first)
function k3Form(){const c=G.ch;if(!c||!c.ko3||!P||!P.b||P.b.st!='kick')return;const recv=c.k=='krc',n=G.k3c,O=P.off,D=P.def;
 if(typeof stpKoLine=='function'&&typeof stpOn=='function'&&stpOn()){const ch=G.ch,msg=G.msg,po=G.pbOpen;stpKoLine(c.a[1]);G.ch=ch;G.msg=msg;G.pbOpen=po}
 const d=G.dir,own=d>0?10:110,K=(d>0?110:10)-d*35;
 if(recv){const pl=SR_ALL()[n]||{},ret=O[5],r2=O[0];
  if(pl.r2&&ret&&r2){const off=(d>0?1:-1)*(pl.r2[1]-26.5);ret.x=ret.sx=own+d*6;ret.y=ret.sy=26.5-off*.3;r2.x=r2.sx=own+d*(6+pl.r2[0]);r2.y=r2.sy=clamp(26.5+off*.8,4,49.3)}
  if(pl.k3=='hands'){[1,2,3,4,6,7,8,9,10].forEach((i,j)=>{const p=O[i];if(!p)return;p.x=p.sx=K-d*(11+(j%2)*2.5);p.y=p.sy=8+j*4.7});if(O[0]){O[0].x=O[0].sx=K-d*19;O[0].y=O[0].sy=26.5}}}
 else{const pl=SK_ALL()[n]||{};if(pl.t=='onside'&&!pl.sur){let j=0;D.forEach((p,i)=>{if(i==5)return;p.x=p.sx=K+d*1;p.y=p.sy=clamp(30+j*2.3,3,51);j++})}}}
// picking a card calls it (it doesn't kick yet)
{const _pk=stPick;stPick=function(n,...a){const c=G&&G.ch;if(c&&c.ko3){const all=c.k=='krc'?SR_ALL():SK_ALL();if(!all[n])return;G.k3c=n;G.pbOpen=false;k3Msg();k3Form();ui();return}return _pk.call(this,n,...a)}}
// Snap kicks it with the call
function k3Go(){const c=G&&G.ch;if(!c||!c.ko3)return;const recv=c.k=='krc',n=G.k3c;
 if(recv){G.rcKO=n;G.k3r=n;G.k3vis=null}else{G.kcKO=n;G.k3vis=(SK_ALL()[n]||{}).t=='onside'&&!(SK_ALL()[n]||{}).sur?'onside':null;G.k3r=null}
 G.ch=null;G.stKO=1;G.pbOpen=false;try{$('snap').textContent='Snap'}catch(e){}startKick(...c.a)}
{const _sn=snap;snap=function(...a){if(G&&G.ch&&G.ch.ko3){if(G.phase=='pre')k3Go();return}return _sn.apply(this,a)}}
{const _su=stUI;stUI=function(...a){const r=_su.apply(this,a);try{const c=G&&G.ch;if(c&&c.ko3){showEl('snap',1);$('snap').textContent=c.k=='krc'?'Ready':'Kick off';
  $('plays').querySelectorAll('[data-st]').forEach(b=>b.classList.toggle('k3on',b.dataset.st===G.k3c));if(!G.pbOpen)showEl('pb',0)}}catch(e){console.error(e)}return r}}
{const s=document.createElement('style');s.textContent='#pb .card.k3on{outline:3px solid #ffd84d;outline-offset:-3px}#plays button.k3on{background:#ffd84d!important;color:#14211a!important;font-weight:800}';document.head.appendChild(s)}
// ---------- the CPU's calls ----------
const k3Late=side=>{try{const lead=side=='U'?G.sc[0]-G.sc[1]:G.sc[1]-G.sc[0];return typeof koLate=='function'?koLate(lead):G.q>=4&&G.clk<300&&lead<0&&lead>=-16}catch(e){return false}};
{const _cr=stCpuRet;stCpuRet=function(recv,kind,...a){let r=_cr.call(this,recv,kind,...a);try{if(kind=='ko'&&K3_ON()){const kick=recv=='C'?'U':'C',x=rnd();
  if((G.k3vis=='onside'&&rnd()<.45+.45*IQ())||(k3Late(kick)&&rnd()<.3+.5*IQ()))r='Hands Team';
  else if(x<.05)r='Reverse';else if(x<.08)r='Throwback';else if(x<.11)r='Fake Reverse';else if(x<.2)r='Two Deep';
  G.k3r=r}}catch(e){console.error(e)}return r}}
{const _ck=stCpuKick;stCpuKick=function(...a){let r=_ck.apply(this,a);try{if(K3_ON()){const all=SK_ALL(),hands=G.k3r=='Hands Team';
  if(k3Late('C')&&all.Onside&&rnd()<.85)return hands||rnd()<.5?'Onside':'Surprise Onside';
  if(r=='Deep'){const x=rnd();if(!hands&&all.Onside&&x<.012*(1+IQ()))return'Surprise Onside';if(x<.11)return'Deep Left';if(x<.22)return'Deep Right';if(x<.27)return'Mortar';if(x<.3)return'Pooch'}}}catch(e){console.error(e)}return r}}
// onside kicks: the odds depend on both calls
{const _on=onside;onside=function(kt,...a){if(!K3_ON()||!G)return _on.call(this,kt,...a);try{const kc=G.kcNow,rc=G.k3r,sur=kc=='Surprise Onside',hands=rc=='Hands Team';
  let p=sur?(hands?.2:.55):(hands?.14:.3);try{const k=kickerOf(kt);if(k&&k.skl)p+=(k.skl-70)/400}catch(e){}
  return k3Onside(kt,clamp(p,.05,.7),sur)}catch(e){console.error(e);return _on.call(this,kt,...a)}}}
function k3Onside(kt,p,sur){G.ch=null;G.koOK=0;const rt=kt=='U'?'C':'U',dR=rt=='U'?1:-1,dK=-dR,kOwn=dK>0?10:110,spot=kOwn+dK*(35+10+rnd()*2.5),got=rnd()<p;
 G.clk=Math.max(0,G.clk-4);G.run=false;G.down=1;G.ytg=10;G.los=clamp(spot,11,109);
 if(got){G.poss=kt;G.dir=dK}else{G.poss=rt;G.dir=dR}
 G.phase='pre';setup();const ours=(kt=='U')==got,hands=G.k3r=='Hands Team';G.k3r=null;G.k3vis=null;
 G.msg=got?`${sur?'SURPRISE ONSIDE! ':''}ONSIDE KICK RECOVERED by ${kt=='U'?'your team':'the CPU'}!`:`${sur?'Surprise onside':'Onside kick'} fails${hands?': the hands team was ready':''}. ${rt=='U'?'You take':'They take'} over.`;
 if(typeof xBanner=='function')xBanner(got?(sur?'SURPRISE ONSIDE!':'ONSIDE RECOVERED'):'ONSIDE FAILS','',ours?'good':'bad');
 if(typeof xLog=='function')xLog(`${tAbbr(kt=='U'?R.lg.t[0].n:G.opp.n)}: ${sur?'surprise ':''}onside kick ${got?'recovered by the kicking team!':'recovered by the return team.'}`);
 if(typeof xMom=='function')xMom(kt=='U',got?14:-5);ui()}
// ---------- trick returns on the field ----------
// a real player for the second returner (the quarterback's slot is empty on returns): the fastest man not on the field
function k3Who(p){p.pos='KR';try{const tid=p.t=='U'?0:G.opp.i,on=new Set(P.off.concat(P.def).map(q=>q.pid));
  const c=R.pl.filter(q=>q.tid===tid&&!on.has(q.id)&&!q.inj&&['RB','WR','CB','S'].includes(q.g)).sort((a,b)=>(b.sk.spd||0)-(a.sk.spd||0))[0];
  if(!c)return;p.pid=c.id;p.sk=c.sk;p.o=typeof ovr=='function'?ovr(c):p.o;p.spd=1.15*(5.6+(c.sk.spd||70)*.03)}catch(e){}}
{const _kr=krSetup;krSetup=function(lx,d,kind,...a){const r=_kr.call(this,lx,d,kind,...a);try{k3Setup(kind,d)}catch(e){console.error(e)}return r}}
function k3Setup(kind,d){if(!P)return;P.k3=null;P.k3still=0;if(kind!='ko'||!K3_ON())return;const rp=P.stR,f=P.kf;if(!rp||!rp.pl||!rp.pl.k3||!rp.pl.r2||!f)return;
 const O=P.off,r2=O[0],ret=f.ret;if(!r2||r2===ret)return;k3Who(r2);r2.gone=0;r2.eng=null;r2.blk=-1;r2.tg=null;
 const off=(d>0?1:-1)*(rp.pl.r2[1]-26.5);let y=clamp(f.ty+off,3,50.3);if(Math.abs(y-f.ty)<6)y=clamp(f.ty-off,3,50.3);
 const x=clamp(f.tx+d*rp.pl.r2[0],.5,119.5);f.spots[0]=[x,y];r2.x=r2.sx=x+d*4;r2.y=r2.sy=y;r2.vx=r2.vy=0;r2.fa=d>0?0:Math.PI;
 if(rp.pl.k3!='two'&&rp.job)delete rp.job[0];
 // the plan's lanes are mirrored to the side the second returner is on
 const side=Math.sign(y-f.ty)||1,want=Math.sign(fyS(rp.pl.r2[1],d)-26.5)||1;
 if(side!==want){rp.pl=clone(rp.pl);const m=q=>{const r=q.slice();r[1]=53.3-q[1];if(r[2]=='m')r[3]=10-q[3];return r};rp.pl.p=rp.pl.p.map(m);rp.pl.lane=(rp.pl.lane||[]).map(w=>[w[0],53.3-w[1]]);if(rp.pl.lane2)rp.pl.lane2=rp.pl.lane2.map(w=>[w[0],53.3-w[1]])}
 // blockers head for the (mirrored) spots while the ball is up
 if(rp.job)for(const k in rp.job){const q=rp.pl.p[rp.job[k]];if(q&&+k!==0)f.spots[+k]=[clamp(f.tx+d*q[0],.5,119.5),clamp(fyS(q[1],d),1,52.3)]}
 // a CPU return team that called a trick play runs it (no fair catch)
 if(G.poss=='C'&&rp.pl.k3!='two')f.cpuD=1;
 P.k3={t:rp.pl.k3,r2,ret,side,t0:null,done:0,wy:clamp(y+side*2,2,51.3)}}
const k3User=c=>G.poss=='U'&&!(typeof autoMode=='function'&&autoMode())&&(!CAR()||(c&&c.pid===R.me));
const k3LatKey=()=>{try{return KN(kbBind(KA.find(x=>x[0]=='lat')))}catch(e){return'L'}};
function k3Hand(g,r,msg){P.b.c=r;P.b.x=r.x;P.b.y=r.y;r.jk=0;r.eng=null;r.tg=null;r.blk=-1;G.msg=msg;try{if(typeof sfx=='function')sfx('catch')}catch(e){}
 try{if(typeof xLog=='function'&&feat('pbp'))xLog(`${msg.replace(/!$/,'')}: ${xNm(g)} to ${xNm(r)}.`)}catch(e){}if(typeof stRetEnd=='function')stRetEnd()}
// the throwback: a lateral across the field to the other returner
function k3Throw(){const k=P&&P.k3;if(!k||k.done||k.t!='tb'||P.b.st!='carry')return false;const c=P.b.c,r2=k.r2,d=G.dir;if(c!==k.ret)return false;
 if((r2.x-c.x)*d>1.2){G.msg=`${xNm(r2)} is in front of you: run past him first (a lateral can't go forward).`;return true}
 k.done=1;const near=P.def.some(p=>!p.eng&&!p.fall&&dist(p,r2)<1.6),far=dist(c,r2)>24;
 if((near&&rnd()<.3)||(far&&rnd()<.1)){if(typeof looseStart=='function'){G.msg='The throwback is off target - LOOSE BALL!';looseStart(r2,'lat');return true}}
 k3Hand(c,r2,'THROWBACK!');k.after={c:r2,t:P.t};return true}
function k3Tick(dt){const k=P.k3;if(!k||!P.kr||P.over||P.kf)return;const b=P.b,D=P.def,d=G.dir,r2=k.r2,ret=k.ret,c=b.st=='carry'?b.c:null;
 // after a handoff or a throwback, a CPU carrier heads for the open side for a moment
 if(k.after){const a=k.after;if(c===a.c&&P.t-a.t<1.1&&!k3User(c)&&!c.eng)mv(c,c.x+d*2.5,clamp(c.y+Math.sign(c.y-ret.y||1)*3,2,51.3),c.spd*.4,dt);if(P.t-a.t>1.1)k.after=null}
 if(k.decoy){const a=k.decoy;if(!a.p.eng&&P.t-a.t<1.2)mv(a.p,a.p.x+d*1.5,clamp(a.p.y-k.side*4,2,51.3),a.p.spd*.95,dt);if(P.t-a.t>1.2)k.decoy=null}
 if(k.done)return;if(!c||c!==ret){k.done=1;return}
 if(k.t0==null){k.t0=P.t;k.user=k3User(c);k.wy=clamp(r2.y,2,51.3);
  if(k.user){const nm=xNm(r2);G.msg=k.t=='rev'?`Reverse: run at ${nm} (follow the yellow lane) and he takes the handoff the other way.`:k.t=='fake'?`Fake reverse: run at ${nm}, fake it to him and keep going.`:k.t=='tb'?`Throwback: run away from ${nm} to pull the coverage, then press ${TOUCH()?'Lateral':k3LatKey()} to throw it back to him.`:G.msg;ui()}
  if(k.t=='two'){k.done=1;return}}
 const el=P.t-k.t0;
 if(k.t=='rev'||k.t=='fake'){if(!r2.eng&&!r2.fall)mv(r2,c.x-d*.5,c.y,r2.spd*.97,dt);
  if(dist(r2,c)<1.9&&el>.2){k.done=1;
   if(k.t=='rev'){k3Hand(c,r2,'REVERSE!');k.after={c:r2,t:P.t}}
   else{let n=0;D.forEach(p=>{if(!p.eng&&!p.fall&&dist(p,r2)<11&&rnd()<.5+.35*(cpuT(p.t)?IQ():.6)){p.bite=.7;p.cool=Math.max(p.cool||0,.6);n++}});k.decoy={p:r2,t:P.t};G.msg=n?'Fake reverse! They bit on it.':'Fake reverse!'}}
  else if(el>2.6)k.done=1}
 else if(k.t=='tb'){if(!r2.eng&&!r2.fall)mv(r2,ret.x-d*2,k.wy,r2.spd*.55,dt);
  if(!k.user&&(el>1.5||(el>.6&&D.some(p=>!p.eng&&!p.fall&&dist(p,c)<2.6))))k3Throw();
  if(!k.done&&el>4.5)k.done=1}}
// the second returner's job after a handoff: the returns plan has ended, so the blockers block whoever is closest
{const _h=hit;hit=function(k,...a){try{const c=G&&G.ch;
  if(c&&c.ko3&&$('modal').hidden&&G.phase=='pre'){if(k=='enter'||k==' '){k3Go();return}
   if(/^[1-9]$/.test(k)){const n=stMenuList(c.k=='krc')[+k-1];if(n)stPick(n);return}
   if(k=='b'){G.pbOpen=!G.pbOpen;ui();return}
   if(k!='escape'&&k!='p')return}
  if(k=='l'&&P&&P.k3&&P.k3.t=='tb'&&!P.k3.done&&$('modal').hidden&&G.phase=='play'&&P.b.st=='carry'&&P.b.c===P.k3.ret&&k3User(P.b.c)&&k3Throw())return}catch(e){console.error(e)}
 return _h(k,...a)}}
// ---------- less finicky ----------
{const _st=step;step=function(dt,...a){let f=null,had=false;
 // a returner within reach when the ball comes down is under it (checked before the kick code decides catch or muff)
 try{f=P&&P.kf;had=!!f;if(f&&K3_ON()&&G.phase=='play'&&f.ret&&!P.over&&f.t+dt>=f.T){const r=f.ret;if(Math.hypot(r.x-f.tx,r.y-f.ty)<K3_REACH){r.x=f.tx;r.y=f.ty;r.vx=r.vy=0}}}catch(e){}
 const P0=P,res=_st(dt,...a);
 try{if(P!==P0||!P||G.phase!='play'||P.over||!K3_ON())return res;
  // steering under a kick: near the end he is pulled toward the spot
  if(f&&P.kf===f&&f.kmS&&f.ret){const r=f.ret,k=f.t/f.T,dd=Math.hypot(r.x-f.tx,r.y-f.ty);if(k>.45&&dd<9&&dd>.25)mv(r,f.tx,f.ty,r.spd*(k>.8?.6:.3),dt)}
  // just caught in the end zone: say how to take the touchback
  if(had&&!P.kf&&P.koEZ&&P.b.st=='carry'&&k3User(P.b.c)&&!(P.k3&&!P.k3.done&&P.k3.t!='two')){G.msg=`Caught in the end zone: run it out, or stand still (or pull back) to take a knee for a touchback at the ${typeof KO2_TB!='undefined'?KO2_TB:25}.`;ui()}
  if(P.kf&&P.k3&&G.poss=='C'&&P.k3.t!='two'&&P.kf.fc)P.kf.fc=0;
  k3Tick(dt);k3Kneel(dt)}catch(e){console.error(e)}return res}}
// stand still in your end zone after the catch: he takes a knee
function k3Kneel(dt){if(!P.koEZ||!P.kr||P.over||P.kf||P.b.st!='carry')return;const c=P.b.c,d=G.dir,own=d>0?10:110;if(!c||(c.x-own)*d>=0||!k3User(c))return;
 if(P.k3&&!P.k3.done&&P.k3.t!='two')return;let v=[0,0,0];try{v=inp()}catch(e){}if(v[2]){P.k3still=-9;return}
 if(P.k3still<0)return;P.k3still=(P.k3still||0)+dt;if(P.k3still>.9&&typeof koKneel=='function')koKneel(c)}
