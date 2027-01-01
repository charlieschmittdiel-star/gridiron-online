'use strict';
// Guess the play (football defense). Before the snap, the "Guess play" button (or G) opens a small menu in the bottom
// right corner: A pass, D run up the middle, W and S outside runs (up and down the screen), T trick play. The same key
// again, or C, takes the guess back; G closes the menu and keeps the guess; Esc takes it back and closes. The menu goes
// away at the snap, and every down starts without a guess.
//  - Right: the whole defense reacts much quicker. Pass: no biting on fakes, they stick to cuts and break on the throw.
//    Run: linebackers and safeties go to the hole at the snap and blocks come off easier. Nobody has to wait and see.
//  - Wrong: they are late. They go the wrong way for a moment first. The right run on the wrong side costs less.
//  - Trick play: if it's wrong they hardly lose a step. If it's right nobody falls for it: receivers stay covered, and
//    on a reverse the defense is already waiting where the ball ends up.
//  - RPOs and read options are only judged once the ball is handed off, kept or thrown.
// G.guess is the guess of the side on defense ('p' pass, 'm' middle, 'u' / 'd' outside up / down, 't' trick). P._dg is how
// it turned out for this play. With no guess nothing here changes the play, and it never rolls the game's dice.
// Online each player has their own (GV_OWN in online/p2view.js). Two players on one screen: off, the other one would see it.
// Wraps setup, snap, cpu4th, step, mv, cutLag, throwAt, RR, RS, hit, ui, draw, kbCtx, kbMap, keyHint, padBtn and ctlPage. Load it late.
{const add=[['On the field','dguess','Guess the play on defense','Before the snap on defense, press G (or Guess play) and call what is coming: pass, run up the middle, an outside run either way, or a trick play. Guess right and your defense reacts much quicker. Guess wrong and they are a step late (hardly at all for a trick play).']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{t2Cat('def','dguess')}catch(e){}
const DGC={
 quick:{run:1.6,pass:2.4,trick:3.2},   // right: how long (seconds) they are ahead of the play
 spd:{run:1.05,pass:1.05,trick:1.09},  // ... and how much faster they move in that time
 shed:{run:12,pass:10,trick:8},        // ... and how much better they get off blocks (rating points)
 rt:.35,                               // right on a pass: share of their normal reaction time once the ball is thrown
 late:{pass:.7,run:.95,lane:.6,trick:.12},   // wrong: how long they go the wrong way, by what it was (lane: right run, wrong side)
 slow:.72,                             // wrong: the pass rush and the man you control, for a shorter time
 stuck:8};                             // wrong: how much worse they get off blocks
const DG_L=[['p','KeyA','Pass'],['m','KeyD','Run up the middle'],['u','KeyW','Outside run'],['d','KeyS','Outside run'],['t','KeyT','Trick play']];
const DGU={open:0,sig:'',P:null,pad:0};

// ---------- who may guess, and the guess itself ----------
function dgOK(){return !!(feat('dguess')&&G&&P&&P.off&&G.phase=='pre'&&!G.ch&&G.poss!='U'&&!P.kr&&!P.kk&&!P.moDone&&!G.tut&&!G.drill&&!G.rp&&!couch2()&&!autoMode()&&(!CAR()||myUnitOn()))}
const dgCan=()=>{try{return dgOK()&&$('modal').hidden}catch(e){return false}};
// 'dgp', 'dgm'... is a guess, 'dg0' takes it back (they go through hit() like every key, so Player 2's reach the host)
{const _h=hit;hit=function(k,...a){if(typeof k=='string'&&/^dg[pmudt0]$/.test(k)){if(dgOK()){if(k=='dg0'){if(G.guess)G.guess=''}else G.guess=k[2];ui()}return}return _h.call(this,k,...a)}}
function dgPick(k){if(!dgCan())return;hit('dg'+(k==G.guess?'0':k))}
function dgToggle(){if(!dgCan())return;DGU.open=DGU.open?0:1;if(DGU.open)DGU.P=P;dgDraw()}
function dgQuit(){if(G.guess)hit('dg0');DGU.open=0;dgDraw()}
{const _su=setup;setup=function(...a){if(G&&G.guess)G.guess='';return _su.apply(this,a)}}
// the guess of whoever is on defense, and a line for that player (online/p2view.js adds Player 2 to these three)
function dgCall(){return G.poss!='U'&&G.guess||''}
function dgSay(t){G.msg=t}
// is a person moving this defender right now?
function dgHand(p){return G.poss!='U'&&p===cd&&!autoMode()&&!!inp()[2]}

// ---------- what the offense is really running ----------
// where a run is designed to go: -1 up (outside), 0 the middle, 1 down; near: the other answer that is close enough
function dgLane(){const O=P.off,h=O[P.ho==null?5:P.ho],off=y=>y-26.5,f=P.pf||{};
 if(P.jet&&P.jet.j)return{lane:P.jet.dir};
 if(h&&h.mo&&h.mo.length)return{lane:Math.sign(h.mo[h.mo.length-1][1]-h.sy)||1};
 if(f.ctr)return{lane:0,near:(f.ctr>0?1:-1)*offUp()};   // (he fakes wide, and then it hits inside)
 // a path drawn for the runner: where he is 3 yards past the line
 if(P.pf2&&h&&h.route&&h.route.length){let a=[h.sx,h.sy],y=a[1];const x=P.L+G.dir*3;
  for(const w of h.route){y=w[1];if((w[0]-x)*G.dir>=0){const k=(x-a[0])/((w[0]-a[0])||1);y=a[1]+(w[1]-a[1])*clamp(k,0,1);break}a=w}
  const o=off(y),s=Math.sign(o);return Math.abs(o)>=6?{lane:s}:Math.abs(o)>=3.5?{lane:0,near:s}:{lane:0}}
 const n=P.name||'',wide=/Toss|Sweep|Pitch|Outside|Stretch/i.test(n),s=/\bLt\b|\bLeft\b/i.test(n)?-offUp():/\bRt\b|\bRight\b/i.test(n)?offUp():h?Math.sign(off(h.sy)):0;
 return h&&(wide&&s||Math.abs(off(h.sy))>=4.4)?{lane:wide&&s?s:Math.sign(off(h.sy))}:{lane:0}}
// {k: 'pass' 'run' 'trick' or 'wait' (an RPO or read option: nobody knows yet)}
function dgTruth(){const f=P.pf||{};
 if(f.rev){const w=P.off[f.rev];return{k:'trick',rev:1,lane:w?-(Math.sign(w.sy-26.5)||1):0}}
 if(f.flea||f.hbp||f.wrp||f.hkl)return{k:'trick'};
 if(P._dgf)return{k:'trick',fake:1,run:P.run?1:0,...(P.run?dgLane():{})};
 if(f.rpo||f.opt)return{k:'wait'};
 return P.run?{k:'run',...dgLane()}:{k:'pass'}}
const DG_Y={m:0,u:-1,d:1};
// 1 right, 0 close enough (nothing happens), -1 wrong
function dgJudge(g,T){const run=g in DG_Y,y=DG_Y[g];
 if(T.k=='trick'){if(g=='t')return 1;if(T.fake)return dgJudge(g,T.run?{...T,k:'run'}:{k:'pass'});return T.rev?(run&&y===T.lane?0:-1):g=='p'?0:-1}
 if(g=='t')return -1;if(T.k=='pass')return g=='p'?1:-1;
 if(!run)return -1;return y===T.lane||T.any&&y?1:y===T.near?0:-1}

// ---------- the snap ----------
// a fake punt is decided inside the snap: note it before the message is gone
{const _c4=cpu4th;cpu4th=function(...a){const r=_c4.apply(this,a);try{P._dgf=!r&&/FAKE PUNT/i.test(G.msg||'')?1:0}catch(e){}return r}}
{const _sn=snap;snap=function(...a){const was=G&&G.phase;if(was=='pre'&&P&&G.poss=='U'&&G.fake)P._dgf=1;const r=_sn.apply(this,a);
 if(was!='play')dgStart();return r}}
// (online Player 2's snap runs with the field turned around: gvOffSnap in online/p2view.js calls this once it is back)
function dgStart(){try{if(typeof GV!='undefined'&&GV.as||G.phase!='play'||!P||P.kr||P.kk||P.over)return;P._dg=null;const g=dgCall();if(g&&feat('dguess')){P._dg={g,T:null,ok:0,t0:0,def:P.def};dgSet(dgTruth())}}catch(e){console.error(e)}}
function dgSet(T){const S=P._dg;S.T=T;S.t0=P.t;S.ok=T.k=='wait'?0:dgJudge(S.g,T);S.said=S.ok?0:1;S.late=0;if(!S.ok)return;
 if(S.ok>0){S.k=T.k=='trick'?'trick':T.k;S.q=DGC.quick[S.k];
  P.def.forEach(p=>{p.smart=true;p.bite=Math.min(p.bite||0,0);p.pl5c=0});return}
 // wrong: everybody who isn't rushing is caught going the wrong way for a moment
 const lane=T.k=='run'&&S.g in DG_Y;S.k=S.g=='t'?'trick':lane?'lane':T.k=='run'||T.rev||T.run?'run':'pass';
 S.late=Math.max(.15,DGC.late[S.k]-(S.g=='t'?0:S.t0));   // (an option is found out late: less time to be fooled)
 P.def.forEach(p=>{if(!p.rush)p.bite=Math.max(p.bite||0,S.late*(p.pos=='CB'&&S.k=='pass'?.7:p.pos=='S'&&S.k=='lane'?.5:1))})}
// RPOs and options: once the ball goes somewhere
function dgWait(){const S=P._dg,b=P.b;
 if(S.T.k=='wait'){if(P.rpoX||b.st=='air'||b.st=='qb'&&!P.run)return dgSet({k:'pass'});
  if(b.st=='carry')return dgSet(b.c===P.off[0]?{k:'run',lane:null,any:1}:{k:'run',...dgLane()});return}
 if(S.T.k=='run'&&P.rpoX&&!P.run)dgSet({k:'pass'})}   // (pulled back out of his belly)

// ---------- while the play runs ----------
const dgLive=()=>{const S=P&&P._dg;return S&&G.phase=='play'&&!P.over&&!P.kr&&P.def===S.def&&P.b&&!/^(loose|dead|kick)$/.test(P.b.st)?S:null};
const dgAhead=()=>{const S=dgLive();return S&&S.ok>0&&P.t-S.t0<S.q?S:null};
const dgLate=()=>{const S=dgLive();return S&&S.ok<0&&P.t-S.t0<S.late*.75?S:null};
{const _mv=mv;mv=function(p,tx,ty,sp,dt,...a){if(p&&p.s=='D'&&P&&P._dg&&P.def.includes(p)){const A=dgAhead();if(A)sp*=DGC.spd[A.k];else if(dgLate()&&(p.rush||dgHand(p)))sp*=P._dg.k=='trick'?.9:DGC.slow}return _mv.call(this,p,tx,ty,sp,dt,...a)}}
const dgBlk=(t,v)=>{if(!P||!P._dg||!t||t.s!='D')return v;const A=dgAhead();return A?v+DGC.shed[A.k]:dgLate()&&P._dg.k!='trick'?v-DGC.stuck:v};
{const _rr=RR;RR=function(t,...a){return dgBlk(t,_rr.call(this,t,...a))}}
{const _rs=RS;RS=function(t,...a){return dgBlk(t,_rs.call(this,t,...a))}}
// right on a pass: a cut doesn't shake them, and they break as soon as the ball is out
const dgPass=()=>{const S=dgLive();return S&&S.ok>0&&!P.run&&(S.k=='pass'||S.k=='trick')?S:null};
{const _cl=cutLag;cutLag=function(p,v,...a){return dgPass()&&P.t<4?false:_cl.call(this,p,v,...a)}}
{const _ta=throwAt;throwAt=function(...a){const was=P&&P.b&&P.b.st,r=_ta.apply(this,a);try{if(was=='qb'&&P.b.st=='air'&&dgPass())P.def.forEach(p=>{p.rt*=DGC.rt})}catch(e){}return r}}
// where a defender goes instead of waiting to see what it is (null: he does his normal job)
function dgGo(p,S){const d=G.dir,L=P.L,O=P.off,b=P.b,T=S.T,tt=P.t-S.t0;if(p.eng||p.fall||p.gone)return null;
 if(S.ok<0){if(!(p.bite>.02)||p.rush||S.k=='trick')return null;
  // expected a run: up to the line. Expected a pass: dropping. Expected the other side: over there
  if(S.k=='pass')return[L+d*1.5,p.y+((S.g in DG_Y?26.5+DG_Y[S.g]*9:26.5)-p.y)*.3,.5];
  if(S.k=='run')return[p.x+d*5,p.y,.45];return[p.x-d*1.5,26.5+DG_Y[S.g]*8,.4]}
 if(tt>S.q||p.rush)return null;
 if(S.k=='run'||T.fake&&T.run){if(b.st!='qb'||p.pos=='CB')return null;const y=26.5+(T.lane||0)*(p.pos=='S'?12:9);return[L+d*(p.pos=='S'?4.5:1.2),y,p.pos=='S'?.85:.95]}
 if(S.k!='trick'||T.fake)return null;const f=P.pf||{};
 // a reverse: the safeties and the far linebacker never take their eyes off the man who gets it. The others chase the back
 if(T.rev){const w=O[f.rev],far=P.def.filter(q=>q.pos=='LB').sort((a,c)=>dist(a,w)-dist(c,w))[0];if(P.revDone||p.pos!='S'&&p!==far||b.st!='qb'&&b.st!='carry')return null;return[L+d*(p.pos=='S'?4:.8),w.y+w.vy*.25,1]}
 // the ball comes back for a pass: stay with the receivers, whatever the back does with it
 if(b.st=='carry'&&(f.flea&&!P.fleaDone||f.hbp&&!P.hbDone)){const m=dgMan(p);return m?[m.x+m.vx*.4+d*2,m.y+m.vy*.4,1]:null}
 // the lateral: two men are already on the one who gets it
 if(f.hkl&&b.st=='carry'&&!P.hklDone&&b.c===O[f.hkl[0]]){const t=O[f.hkl[1]];if(t&&P.def.filter(q=>!q.rush&&!q.eng&&!q.fall).sort((a,c)=>dist(a,t)-dist(c,t)).indexOf(p)<2)return[t.x+d*1,t.y,1]}
 return null}
// his receiver: his man, the one in his zone, or the nearest
function dgMan(p){const O=P.off.slice(1,6).filter(r=>r!==P.b.c&&!r.fall&&!r.gone&&r.route.length);if(p.cover&&O.includes(p.cover))return p.cover;if(p.zm&&O.includes(p.zm))return p.zm;return O.sort((a,b)=>dist(a,p)-dist(b,p))[0]||null}
{const _st=step;step=function(dt,...a){let S=null,sv=null;
  try{S=P&&P._dg&&dgLive();if(S){dgWait();
    if(S.ok>0&&P.t-S.t0<S.q)P.def.forEach(p=>{if(p.bite>.05)p.bite=0;if(S.k!='run'&&p.cover&&!P.run)p.cx=p.cy=null});   // (nobody bites; no lag behind his man)
    if(S.ok)sv=P.def.map(p=>{const q=dgHand(p)?null:dgGo(p,S);return q&&[p,p.x,p.y,q]}).filter(Boolean);
    if(!S.said&&P.t-S.t0>=(S.ok>0?0:S.late)){S.said=1;const w=S.T.k=='trick'?'a trick play':S.T.k=='pass'?'a pass':'a run';dgSay(S.ok>0?`Called it! Your defense is all over ${w}.`:S.k=='lane'?'Guessed wrong: the run went somewhere else.':`Guessed wrong: it was ${w}.`)}}}catch(e){console.error(e)}
  const P0=P,r=_st.call(this,dt,...a);
  try{if(sv&&P===P0&&dgLive())sv.forEach(([p,x,y,q])=>{if(p.eng||p.fall||p.gone||S.ok<0&&!(p.bite>0))return;p.x=x;p.y=y;mv(p,q[0],clamp(q[1],2,51),p.spd*q[2],dt)})}catch(e){console.error(e)}return r}}

// ---------- the menu ----------
{const css=document.createElement('style');css.textContent=`#dgm{position:absolute;right:12px;bottom:14px;z-index:7;width:212px;display:none;flex-direction:column;gap:4px;padding:9px;border-radius:12px;background:#0b1626f0;color:#f1f5f9;box-shadow:0 0 0 1px #ffffff26,0 12px 34px #000a;font:600 14px/1.2 var(--body,"Trebuchet MS",sans-serif);touch-action:manipulation}
#dgm.on{display:flex}#dgm .h{display:flex;justify-content:space-between;align-items:center;padding:0 2px 3px;font-weight:700}
html body #dgm button{display:flex;align-items:center;gap:9px;width:100%;margin:0;padding:8px 9px;border:0;border-radius:8px;background:#ffffff14;color:inherit;font:inherit;text-align:left;cursor:pointer;box-shadow:none}
html body #dgm button:hover{background:#ffffff26}html body #dgm button.on{background:#ffd84d;color:#14221b}
html body #dgm .h button{width:auto;padding:4px 8px;font-size:12px}html body #dgm button.c{justify-content:center;background:#b3261e;color:#fff}html body #dgm button.c:hover{background:#d13a31}
html body #dgm button.c[disabled]{background:#ffffff0d;color:#ffffff80;cursor:default}
#dgm kbd{flex:none;min-width:20px;padding:3px 5px;border:0;border-radius:4px;background:#ffd84d;color:#0b1626;font:700 11px/1.2 sans-serif;text-align:center}#dgm button.on kbd{background:#14221b;color:#ffd84d}
#dgm .n{padding:1px 2px 0;font-size:11.5px;font-weight:500;color:#cbd5e1}
body.desk #plays [data-dg]::before{content:attr(data-dg)!important;padding:2px 5px!important}html body #plays [data-dg].on{outline:2px solid #ffd84d;outline-offset:-2px}
body.trn #dgm,body.hdon #dgm{display:none!important}
@media (pointer:coarse){#dgm kbd{display:none}#dgm{width:186px;bottom:10px}}
@media (max-height:460px){#dgm{padding:6px;gap:3px}html body #dgm button{padding:6px 8px;font-size:13px}#dgm .n{display:none}}`;document.head.appendChild(css);
 $('wrap').insertAdjacentHTML('beforeend','<div id="dgm" role="group" aria-label="Guess the play"></div>')}
$('dgm').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const k=b.dataset.g;b.blur();if(k=='x')dgToggle();else if(k=='0'){if(G.guess&&dgCan())hit('dg0');dgDraw()}else{dgPick(k);dgDraw()}});
// the way an outside run goes on your screen: up or down from the side, left or right from behind
function dgWay(s){try{if(typeof PC!='undefined'&&PC.on&&PC.c){const a=P2(P.L,26.5-4),b=P2(P.L,26.5+4);if(Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]))return(b[0]>a[0])==(s>0)?'right':'left'}}catch(e){}return s>0?'down':'up'}
const DG_AR={up:'↑',down:'↓',left:'←',right:'→'},DG_PAD={p:'◀',m:'▶',u:'▲',d:'▼',t:'Y'};
const dgPadOn=()=>typeof isPad=='function'&&isPad();
const dgKey=c=>dgPadOn()?(c=='KeyG'?'X':c=='KeyC'?'B':DG_PAD[(DG_L.find(x=>x[1]==c)||[])[0]]):rmkName(rmkPhys(c));
const dgName=([k,,n])=>k=='u'||k=='d'?`${n} ${DG_AR[dgWay(DG_Y[k])]} ${dgWay(DG_Y[k])}`:n;
function dgDraw(){const m=$('dgm');if(!m)return;if(DGU.open&&(DGU.P!==P||!G||G.phase!='pre'))DGU.open=0;
 // (online Player 2's guess comes back from the host after the buttons were drawn)
 if(G&&G.phase=='pre'){const b=$('plays').querySelector('[data-dg]'),x=G.guess&&DG_L.find(x=>x[0]==G.guess),t=b&&dgLbl(x);if(b&&b.textContent!=t){b.textContent=t;b.classList.toggle('on',!!x)}}
 const on=DGU.open&&dgCan(),g=on&&G.guess||'',sig=on?[g,dgWay(1),dgKey('KeyG'),DG_L.map(x=>dgKey(x[1])).join()].join('|'):'';if(sig===DGU.sig)return;DGU.sig=sig;
 m.classList.toggle('on',!!on);if(!on)return;
 m.innerHTML=`<div class="h"><span>Guess the play</span><button data-g="x" aria-label="Close"><kbd>${dgKey('KeyG')}</kbd>Close</button></div>`+
  DG_L.map(x=>`<button data-g="${x[0]}" class="${g==x[0]?'on':''}" aria-pressed="${g==x[0]}"><kbd>${dgKey(x[1])}</kbd>${dgName(x)}</button>`).join('')+
  `<button class="c" data-g="0" ${g?'':'disabled'}><kbd>${dgKey('KeyC')}</kbd>Cancel guess</button><div class="n">${g=='t'?'Wrong barely costs you. Right blows it up.':g?'Right: they react much quicker. Wrong: a step late.':'Pick one, or play it straight.'}</div>`}
{const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{dgDraw()}catch(e){}return r}}
// the button in the bar
const dgLbl=x=>x?'Guess: '+dgName(x):'Guess play';
{const _ui=ui;ui=function(...a){const r=_ui.apply(this,a);try{const pl=$('plays');if(pl&&dgOK()&&!pl.querySelector('[data-dg]')){const x=DG_L.find(x=>x[0]==G.guess);
  pl.insertAdjacentHTML('afterbegin',`<button onclick="dgToggle()" data-dg="${dgKey('KeyG')}" class="${x?'on':''}">${dgLbl(x)}</button>`)}dgDraw()}catch(e){console.error(e)}return r}}

// ---------- keys ----------
// while the menu is up its keys are its own, and G (an old extra key for "press") opens it before the snap
{const _kc=kbCtx;kbCtx=function(...a){return DGU.open&&dgCan()?null:_kc.apply(this,a)}}
{const _km=kbMap;kbMap=function(c,...a){const m=_km.call(this,c,...a);if(c=='def'&&dgCan())delete m.g;return m}}
addEventListener('keydown',e=>{try{if(e.ctrlKey||e.metaKey||e.altKey||e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k!='g'&&!DGU.open||!dgCan())return;
  const x=DG_L.find(x=>rmkKey(x[1])==k);if(k=='g'){if(!e.repeat)dgToggle()}else if(x){if(!e.repeat)dgPick(x[0])}else if(k=='c'||k=='backspace')hit('dg0');else if(k=='escape')dgQuit();else return;
  e.preventDefault();e.stopImmediatePropagation();dgDraw()}catch(err){console.error(err)}},true);
// controller: X opens it, then the d-pad, Y (trick play) and B (cancel)
{const _pb=padBtn;padBtn=function(i,...a){if(dgCan()){if(i==2)return dgToggle();if(DGU.open){const k={14:'p',15:'m',12:'u',13:'d',3:'t'}[i];if(k)return dgPick(k);if(i==1)return hit('dg0')}}return _pb.call(this,i,...a)}}
{const _kh=keyHint;keyHint=function(...a){const t=_kh.apply(this,a);try{if(t&&dgCan())return`${dgKey('KeyG')} guess the play · ${t}`}catch(e){}return t}}
{const _cp=ctlPage;ctlPage=function(...a){const r=_cp.apply(this,a);try{const t=[...$('modal').querySelectorAll('table.ctl tr')].find(t=>/^Defensive disguise/.test(t.textContent));
  if(t)t.insertAdjacentHTML('afterend','<tr><td>Guess the play (defense): A pass, D middle, W / S outside, T trick, C cancel</td><td><kbd>G</kbd></td><td>X, then the d-pad, Y, B</td></tr>')}catch(e){console.error(e)}return r}}
