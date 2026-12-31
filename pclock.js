'use strict';
// Game management (football): a 40-second play clock you have to snap before (5-yard delay of game if it runs out),
// a Timeout button you can use before any snap, and a Fair catch button for kickoffs and punts that replaces the old
// "Fair Catch" return play. Each part has its own switch on the Game features page.
{const add=[['On the field','pclock','Play clock','A 40-second play clock runs before every snap (it shows next to the game clock). Snap before it hits zero or it is a 5-yard delay of game. On defense nothing runs while you line up: the ball is snapped when you press Snap, and the play clock and game clock drop by however long the offense wanted to take.'],
 ['On the field','tobtn','Timeout button','A Timeout button (or press Y) before any snap, on offense or defense, whenever you have timeouts left. It stops the game clock and resets the play clock.'],
 ['Playbook','audf','Audibles stay in formation','After you call a play, an audible can only switch to a play from the same or a similar formation: at most one player lines up somewhere else (a tight end flexing out to make trips, a back splitting out wide, a receiver crossing to the other side). Your players shift over to the new spots. Plays you can\'t switch to are dimmed, and the formation is set until the snap.'],
 ['On the field','fcbtn','Fair catch button','The Fair Catch return play is gone. While a kickoff or punt is in the air, click Fair catch (or press F) to call one. Click it again to call it off.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
// where they show on the Game features page
const pclCat=(id,k)=>{try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]==id);if(c&&!c[2].split(' ').includes(k))c[2]+=' '+k}catch(e){}};
pclCat('kick','fcbtn');
const PCL_LEN=40;
const pclAuto=()=>typeof autoMode=='function'&&autoMode();
const pclTipUp=()=>{const t=$('tip');return!!(t&&t.style.display=='block')};
// the play clock only runs while someone is lining up for a snap in a real game (not tutorials, practice or replays)
const pclOn=()=>feat('pclock')&&G&&G.live&&!G.tut&&!G.prac&&!G.rp&&!G.paused&&!G.drill&&P&&G.phase=='pre'&&!G.ch&&$('modal').hidden&&!pclAuto()&&!pclTipUp();

// ---------- the play clock ----------
const pclDef=()=>G.poss=='C'&&!(typeof p2on=='function'&&p2on());
function pclTick(dt){if(!pclOn())return;
 if(P.pcl==null){P.pcl=PCL_LEN;P.pcR=G.run}
 // the game clock just stopped before the snap (two-minute warning, a timeout): a fresh play clock
 if(P.pcR&&!G.run){P.pcl=PCL_LEN;P.pcF=0}P.pcR=G.run;
 if(P.pcF||pclDef())return;P.pcl=Math.max(0,P.pcl-dt);
 if(P.pcl<=0){P.pcF=1;pclZero()}}
function pclZero(){const two=typeof p2on=='function'&&p2on();
 if(G.poss=='U'||two){if(typeof penApply=='function')penApply({s:'O',n:'Delay of game',y:5});
  else{const d=G.dir,own=d>0?10:110,y=Math.max(0,Math.min(5,Math.floor((P.L-own)*d/2)));P.over=1;G.run=false;G.nl=P.L-d*y;G.ytg+=y;G.next='same';G.msg=`FLAG: Delay of game. ${y} yards, replay ${ord(G.down)} down.`;G.phase='post';G.pt=2.4;save();ui()}}
 else{G.msg='The play clock runs out: the offense snaps it.';snap()}}
{const _cl=careerLoop;careerLoop=function(dt){try{pclTick(dt)}catch(e){console.error(e)}return _cl(dt)}}
// On defense the CPU offense doesn't make you wait: when you press Snap it "uses" the time it wanted (a normal huddle,
// milking the clock with a lead, hurrying when behind) all at once, off the play clock and the running game clock.
function pclWant(){const iq=IQ(),lead=G.sc[1]-G.sc[0];if(G.run&&typeof cpuRunoff=='function')return Math.min(39,cpuRunoff());
 if(lead<0&&((G.q>=4&&G.clk<=360)||(G.q==2&&G.clk<=120))&&rnd()<iq+.15)return 6+(rnd()*4|0);return 10+(rnd()*15|0)}
{const _ca=clockAtSnap;clockAtSnap=function(...a){if(!(feat('pclock')&&G&&G.live&&P&&pclDef()&&!pclAuto()&&!G.tut&&!G.prac))return _ca.apply(this,a);
  if(P.ranoff)return false;const w=pclWant();P.pcUse=w;P.pcl=Math.max(1,PCL_LEN-w);
  if(G.run){const burn=Math.max(0,w-(P.rtT||0)),was=G.clk;
   if((G.q==2||G.q==4)&&!G['w'+G.q]&&was>120&&was-burn<=120){G['w'+G.q]=1;G.clk=120;G.run=false;P.ranoff=0;P.rtT=0;P.pcl=PCL_LEN;P.pcUse=null;G.msg='Two-minute warning. The clock is stopped.';ui();return true}
   G.clk=Math.max(0,was-burn);if(G.clk<=0){G.clk=0;P.over=1;G.msg='Time runs out.';G.phase='post';G.pt=1.4;G.next='same';G.nl=P.L;ui();return true}}
  P.ranoff=1;P.rtGo=1;P.rtHold=0;return false}}
{const _sn=snap;snap=function(...a){const was=G&&G.phase;const r=_sn.apply(this,a);try{if(was=='pre'&&G.phase=='play'&&P&&P.pcUse!=null&&pclDef()&&feat('pclock')){G.msg=`They snap it with ${Math.round(P.pcl)} on the play clock.`;P.pcUse=null}}catch(e){}return r}}
// shown inside the scoreboard next to the game clock, red in the last five seconds
function pclShow(){const sb=$('sb');if(!sb)return;let el=sb.querySelector('.pclk');const on=feat('pclock')&&G&&G.live&&P&&G.phase=='pre'&&!G.ch&&P.pcl!=null&&!G.tut&&!G.prac&&!pclAuto()&&!pclDef();
 if(!on){if(el&&el.style.display!='none')el.style.display='none';return}
 if(!el){const m=sb.querySelector('.mid');if(!m)return;m.insertAdjacentHTML('afterend','<div class="pclk"><small>PLAY</small><b></b></div>');el=sb.querySelector('.pclk')}
 const s=Math.ceil(P.pcl),t=String(s),low=s<=5;if(el.style.display!='flex')el.style.display='flex';
 const b=el.lastElementChild;if(b.textContent!==t)b.textContent=t;if(el.classList.contains('low')!==low)el.classList.toggle('low',low)}
{const _sb=sbTick;sbTick=function(...a){const r=_sb.apply(this,a);try{pclShow()}catch(e){}return r}}

// ---------- timeouts ----------
// You can call one whenever the play is not live (the game clock may already be stopped: it still saves a delay of game).
const tobCan=()=>feat('tobtn')&&G&&G.live&&P&&G.phase=='pre'&&!G.ch&&G.to&&G.to[0]>0&&$('modal').hidden&&!pclAuto()&&!G.tut&&(!CAR()||qbIsMe()||G.poss!='U');
{const _ct=callTO;callTO=function(s){let r;if(feat('tobtn')&&s===0&&G&&G.phase=='pre'&&!G.run&&G.to[0]>=1){G.run=true;r=_ct(s);if(!r)G.run=false}else r=_ct(s);
  try{if(r&&P){P.pcl=PCL_LEN;P.pcF=0;P.pcR=false}}catch(e){}return r}}
function tobCall(){if(!tobCan())return;if(callTO(0)){G.msg='Timeout! The clock is stopped and you get a fresh play clock.';ui()}}
// the button sits in the play bar (where the old one only showed while the clock was running)
function tobShow(){const pl=$('plays');if(!pl)return;let el=pl.querySelector('[data-a="to"]');const on=tobCan();
 if(!on){if(el&&feat('tobtn'))el.remove();return}
 const t=`Timeout (${G.to[0]})`;if(!el){pl.insertAdjacentHTML('beforeend',`<button data-a="to" title="Call a timeout (Y)">${t}</button>`);return}if(el.textContent!==t)el.textContent=t}
{const _ui=ui;ui=function(...a){const r=_ui.apply(this,a);try{if(G&&P)tobShow()}catch(e){}return r}}
addEventListener('keydown',e=>{try{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key.toLowerCase()!='y')return;const tg=e.target&&e.target.tagName;if(tg=='INPUT'||tg=='SELECT'||tg=='TEXTAREA')return;if(!tobCan())return;
 e.preventDefault();e.stopImmediatePropagation();tobCall()}catch(err){}},true);

// ---------- fair catch button ----------
// Kickoffs use the kickoff fair catch (pass3.js); punts use the punt fair catch call. A fair catch is now only called
// with the button (or F) while the ball is in the air, so the "Fair Catch" return play and the "Punt Safe" card are gone.
const fcMine=()=>{try{if(!CAR())return true;const r=lineup(0).O[5];return!!(r&&r.id===R.me)}catch(e){return false}};
const fcKO=()=>{const f=P&&P.kf;return!!(f&&G.phase=='play'&&G.poss=='U'&&!f.sq&&(!CAR()||(f.ret&&f.ret.pid===R.me)))};
const fcPunt=()=>{const kk=P&&P.kk;return!!(kk&&kk.kind=='punt'&&G.phase=='kick'&&G.poss=='C'&&!kk.blk&&(kk.st=='snap'||kk.st=='plant'||kk.st=='fly')&&fcMine())};
const fcAvail=()=>feat('fcbtn')&&G&&G.live&&P&&$('modal').hidden&&!pclAuto()&&(fcKO()||fcPunt());
function fcIsOn(){return fcKO()?!!P.kf.fc:fcPunt()?!!P.kk.fcCall:false}
function fcToggle(){if(!fcAvail())return;let on;if(fcKO()){const f=P.kf;f.fc=!f.fc;on=f.fc}else{const kk=P.kk;kk.fcCall=!kk.fcCall;on=kk.fcCall}
 G.msg=on?'Fair catch called: he will wave and catch it.':'Fair catch called off. Get ready to return it.';ui()}
function fcShow(){let el=$('fcb');const on=fcAvail();if(!el){const w=$('wrap');if(!w||!on)return;w.insertAdjacentHTML('beforeend','<button id="fcb"></button>');el=$('fcb');el.onpointerdown=e=>{e.preventDefault();e.stopPropagation();fcToggle()}}
 if(!on){if(el.style.display!='none')el.style.display='none';return}if(el.style.display!='block')el.style.display='block';const c=fcIsOn(),t=c?'Fair catch called (F to cancel)':'Fair catch (F)';if(el.textContent!==t)el.textContent=t;if(el.classList.contains('on')!==c)el.classList.toggle('on',c)}
// F calls it on punts (kickoffs already listen for F when the kickoff fair catch is on)
addEventListener('keydown',e=>{try{if(e.repeat||e.key.toLowerCase()!='f'||!fcAvail())return;if(fcKO()&&feat('kofc'))return;e.preventDefault();e.stopImmediatePropagation();fcToggle()}catch(err){}},true);
// a kickoff fair catch still ends the play when the kickoff fair catch switch is off
{const _st=step;step=function(dt){const f=P&&P.kf;const r=_st(dt);try{if(f&&f.fc&&feat('fcbtn')&&!feat('kofc')&&P&&!P.kf&&P.b&&P.b.st=='carry'&&P.b.c===f.ret&&!P.over&&typeof kofcEnd=='function')kofcEnd(f.ret)}catch(e){console.error(e)}return r}}
// punts: with the button on, your returner only fair-catches when you call it (no random fair catches for you), and a
// called fair catch can't be "downed" by the coverage first (with two players: the same for Player 2's returner)
{const _ke=kEnd;kEnd=function(...a){const kk=P&&P.kk,P0=P;let h=null,pr=null;
 try{if(kk&&kk.kind=='punt'&&feat('fcbtn')&&!pclAuto()&&(G.poss=='C'?fcMine():twoP())){if(kk.fcCall){pr=P.prc;P.prc=1}else{h=kk.hang;kk.realHang=h;kk.hang=Math.min(kk.hang,3.35)}}}catch(e){}
 try{return _ke.apply(this,a)}finally{if(h!=null&&kk)kk.hang=h;if(pr!=null&&P===P0)P.prc=pr}}}
{const _kr=kReturn;kReturn=function(lx,ly,hang){try{const kk=P&&P.kk;if(kk&&kk.realHang!=null){hang=kk.realHang;kk.realHang=null}}catch(e){}return _kr(lx,ly,hang)}}
// the Fair Catch return play and the Punt Safe call come out of the menus (the CPU can still use them)
{const _ml=stMenuList;stMenuList=function(recv){const l=_ml(recv);return recv&&feat('fcbtn')?l.filter(n=>n!=='Fair Catch'):l}}
const fcStrip=(h,sel)=>{const box=document.createElement('div');box.innerHTML=h;const c=box.querySelector(sel);if(!c)return h;c.remove();
 const tch=typeof TOUCH=='function'&&TOUCH();box.querySelectorAll('.cards').forEach(cs=>[...cs.querySelectorAll('.card')].forEach((e,i)=>{const k=e.querySelector('kbd');if(k)k.remove();if(i<9&&!tch)e.insertAdjacentHTML('afterbegin',`<kbd>${i+1}</kbd>`)}));return box.innerHTML};
{const _mh=stMenuHTML;stMenuHTML=function(recv){const h=_mh(recv);try{if(recv&&feat('fcbtn'))return fcStrip(h,'.card[data-st="Fair Catch"]')}catch(e){console.error(e)}return h}}
{const _dc=stDefCards;stDefCards=function(...a){const h=_dc.apply(this,a);try{if(feat('fcbtn')){const box=document.createElement('div');box.innerHTML=h;const c=box.querySelector('[data-d="Punt Safe"]');if(c){c.remove();return box.innerHTML}}}catch(e){}return h}}
{const _rs=stRetSug;stRetSug=function(recv,kind){const s=_rs(recv,kind);try{if(recv=='U'&&feat('fcbtn')&&s&&s.n=='Fair Catch')return{n:'Return Middle',why:'protect the lead: field it cleanly, and hit Fair catch if the coverage is on you'}}catch(e){}return s}}
// a kickoff hint that mentions the button
{const _st=step;step=function(dt){const r=_st(dt);try{if(feat('fcbtn')&&fcKO()&&/press F for a fair catch/.test(G.msg||''))G.msg='Kickoff! Get under it. Fair catch button (or F) to call a fair catch.'}catch(e){}return r}}
{const _ks=kickStart;kickStart=function(kind,...a){const r=_ks(kind,...a);try{if(kind=='punt'&&feat('fcbtn')&&fcPunt())G.msg='Punt coming. Fair catch button (or F) to call a fair catch.'}catch(e){}return r}}

// ---------- the buttons follow the game every frame ----------
{const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{if(G&&P){tobShow();fcShow()}}catch(e){}return r}}
// the Controls page lists the new keys
addEventListener('load',()=>{try{const _cp=ctlPage;ctlPage=function(...a){const r=_cp.apply(this,a);try{const t=[...document.querySelectorAll('#modal table td')].find(x=>x.textContent=='Pause / lobby');
 if(t){const n=t.parentElement.children.length,pad='<td></td>'.repeat(Math.max(0,n-2));let h='';if(feat('tobtn'))h+=`<tr><td>Timeout</td><td><kbd>Y</kbd></td>${pad}</tr>`;if(feat('fcbtn'))h+=`<tr><td>Fair catch (kickoff or punt in the air)</td><td><kbd>F</kbd></td>${pad}</tr>`;if(h)t.parentElement.insertAdjacentHTML('afterend',h)}}catch(e){}return r};try{$('hlp').onclick=()=>ctlPage()}catch(e){}}catch(e){}});

// ---------- audibles stay in formation ----------
// Once you've called a play, changing it is an audible, and an audible has to come from the same or a similar
// formation. A formation is how many players are split out left, split out right, in the backfield and tight to the
// line (the QB can still move under center or back); a similar one has at most one player in a different group, so a
// tight end can flex out to make trips, a back can split out to go empty, or one receiver can cross to the other side.
// Moving two or more (say, from three wide to goal line) is too big a change at the line. audshift.js shifts the players.
pclCat('book','audf');
const AUD={cap:0,n:null};
function audSig(pts){const c={L:0,R:0,B:0,T:0};for(let i=1;i<=5;i++){const q=pts[i];if(!q)continue;const lat=q[1]-26.5,dep=-q[0];if(lat<-7.5)c.L++;else if(lat>7.5)c.R++;else if(dep>2.2)c.B++;else c.T++}return`${c.L}-${c.R}-${c.B}-${c.T}`}
function audNow(){const d=G.dir,L=P.L;return audSig(P.off.map(p=>[(p.sx-L)*d,p.sy]))}
function audOf(n){const pl=allP()[n];if(!pl)return null;const pts=pl.p.map(e=>[Math.min(e[0],-.5),clamp(e[1],1,52)]);
 if(typeof FORMS!='undefined'&&feat('form')&&G.form&&FORMS[G.form]){const f=FORMS[G.form];for(const k in f)if(pts[k])pts[k]=[f[k][0],f[k][1]]}return audSig(pts)}
const audOn=()=>feat('audf')&&G&&P&&G.called&&G.poss=='U'&&G.phase=='pre'&&!G.ch;
// how many players line up in a different group between two formations (0 = the same formation)
function audGap(a,b){if(!a||!b)return 9;const x=a.split('-').map(Number),y=b.split('-').map(Number);let d=0;for(let i=0;i<4;i++)d+=Math.abs((x[i]||0)-(y[i]||0));return d/2}
const audOK=n=>!audOn()||n===P.name||audGap(audOf(n),P.audS||(P.audS=audNow()))<=1;
const audName=s=>{const[l,r,b]=s.split('-').map(Number),w=l+r;return(w>=4?(b?'4-wide':'empty'):l>=3||r>=3?'trips':w==3?'3-wide':w==2?(b>=2?'2-back':'2-wide'):'heavy')+' set'};
{const _ap=applyPlay;applyPlay=function(n,...a){if(AUD.cap){AUD.n=n;return}
  // the formation button is locked once the play is called
  if(audOn()&&n===P.name&&P.audF!==undefined&&(G.form||null)!==(P.audF||null)){G.form=P.audF;G.msg='The play is called: the formation is set until the snap.';return}
  return _ap.call(this,n,...a)}}
{const _cg=chg;chg=function(fn){if(!audOn())return _cg((...x)=>{const r=fn(...x);try{if(P&&G.poss=='U'){P.audS=audNow();P.audF=G.form||null}}catch(e){}return r});
  const rn=P.run;AUD.cap=1;AUD.n=null;try{fn()}catch(e){}finally{AUD.cap=0;P.run=rn}const n=AUD.n;
  if(n&&!audOK(n)){G.msg=`Audibles have to stay close to this formation (${audName(P.audS||audNow())}). ${n} moves too many players.`;ui();return}
  return _cg(fn)}}
// plays you can't audible to are dimmed in the playbook and the play bar
function audDim(root){if(!root)return;const on=audOn();root.querySelectorAll('[data-p]').forEach(b=>{const no=on&&!audOK(b.dataset.p);if(b.classList.contains('noaud')!==no){b.classList.toggle('noaud',no);if(no)b.title='Too far from this formation';else if(b.title=='Too far from this formation')b.title=''}})}
{const _pb=pbHTML;pbHTML=function(u,...a){let h=_pb.call(this,u,...a);try{if(u&&audOn()){h=h.replace('(changing it uses an audible:',`(same or similar formation: ${audName(P.audS||audNow())} · changing it uses an audible:`);const box=document.createElement('div');box.innerHTML=h;audDim(box);h=box.innerHTML}}catch(e){console.error(e)}return h}}
{const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{if(G&&P&&G.phase=='pre'){audDim($('plays'))}}catch(e){}return r}}
