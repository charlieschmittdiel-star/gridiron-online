'use strict';
// Career pack 2 for Gridiron Lab (the same ideas as ../labcar2.js for basketball and soccer). Three switches (Career):
//  - The coach runs the team ("Career: the coach runs the team"): in a player career you can't manage the team. The
//    depth chart, trades, free agents, signings, contracts for other players, the draft board, scouting trips,
//    coaching staff and the defensive playbook are closed (and their buttons are gone). As a QB you still call your
//    own plays: that's part of playing.
//  - Career stories ("Career stories"): pick a story when you create your player, each with its own difficulty and
//    storyline: Top prospect (easy), Hometown kid (normal), Underdog (hard), Late bloomer (hard), Comeback (very hard).
//    The story sets where you start (ratings, age, draft spot, contract, fame, an injury) and gives you chapter goals on
//    your career page with rewards (XP and fame).
//  - Potential is a range ("Potential is a range"): instead of a flat potential, scouts give a big range your player
//    could end up in. It narrows every season: toward the top after a good season, toward the bottom after a bad one.
//    Your ratings can't grow past the top of it. (The old game-by-game potential changes are replaced by this.)
// Wraps careerCreate, careerStart, careerHub, careerXP, newSeason, upgrade, potGame, rosterUI and the team pages.
// Load it after every other football file.
{const add=[['Career','carnomg','Career: the coach runs the team','In a player career the depth chart, trades, signings, other players\' contracts, the draft board, scouting, staff and defensive playbook are closed. QBs still call their plays.'],
 ['Career','carstory','Career stories','Pick a story when you create your player (Top prospect, Hometown kid, Underdog, Late bloomer, Comeback), each with its own difficulty, start and storyline goals.'],
 ['Career','potrange','Potential is a range','Your potential is a range that narrows every season: toward the top if you play well, toward the bottom if you don\'t.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='career');if(c)['carnomg','carstory','potrange'].forEach(k=>{if(!c[2].split(' ').includes(k))c[2]=(c[2]+' '+k).trim()})}catch(e){}
const fc2Car=()=>typeof CAR=='function'&&!!R&&CAR();
const fc2Me=()=>{try{return meRow()}catch(e){return null}};
const fc2Pot=p=>ovr(p,1);
// =============================== the coach runs the team ===============================
const fc2NoMg=()=>feat('carnomg')&&fc2Car();
function fc2No(){try{modal(`${typeof nav=='function'?nav():''}<h1>The coach runs the team</h1><p>In your career you play; the coach and the front office handle the depth chart, trades, signings, the draft and the staff.</p><div class="btns">${B('lobby()','Back','go')}</div>`)}catch(e){}}
const FC2BLOCK={depthUI:0,deditor:0,draftUI:0,faUI:0,signFA:1,staff:0,hire:0,hireC:0,offersUI:0,offerDo:0,negOffer:1,resign:1,tradeUI:0,tradeDo:0,scoutTrip:0,dsTrain:0,posChange:1};
Object.keys(FC2BLOCK).forEach(n=>{const f=globalThis[n];if(typeof f!='function')return;const byId=FC2BLOCK[n];
 globalThis[n]=function(...a){try{if(fc2NoMg()){const m=fc2Me();if(byId&&m&&(a[0]===m.id||a[0]==m.id))return f.apply(this,a);
    // the offseason moves through these by itself
    if(R.stage&&(n=='draftUI'||n=='faUI'))return f.apply(this,a);
    fc2No();return}}catch(e){console.error(e)}return f.apply(this,a)}});
// the roster page: no depth chart button and no buttons that manage other players
{const _ru=rosterUI;rosterUI=function(...a){const r=_ru.apply(this,a);try{if(fc2NoMg())document.querySelectorAll('#modal button, .modal button, button').forEach(b=>{const o=b.getAttribute('onclick')||'';if(/depthUI|tradeUI|signFA|negOffer|resign\(|posChange|dsTrain/.test(o))b.remove()})}catch(e){}return r}}
// =============================== stories ===============================
const FC2S={
 star:{n:'Top prospect',dif:'Easy',d:'The first overall pick. Every camera in the building is on you.',sk:5,age:0,inj:0,fans:35,pk:1,pr:[14,28],
  ch:[['All eyes on you','Get on the field and get a feel for the league.',{k:'gp',n:2},{fans:3,xp:40}],
   ['Live up to the hype','The critics are waiting for you to slip.',{k:'good',n:3},{xp:80}],
   ['Rookie of the year race','Big games win awards.',{k:'big',n:2},{fans:6,xp:120}],
   ['Face of the franchise','Grow into the star they drafted.',{k:'ovr',n:6},{fans:8,xp:150}]]},
 home:{n:'Hometown kid',dif:'Normal',d:'Drafted by the team you grew up watching. The whole town knows your name.',sk:0,age:0,inj:0,fans:15,pk:null,pr:[9,26],
  ch:[['Home sweet home','Your family has season tickets now. Get into a game.',{k:'gp',n:2},{fans:2,xp:30}],
   ['Earn your snaps','The coach wants proof before he trusts you.',{k:'good',n:3},{xp:70}],
   ['Local hero','Give the town a Sunday to remember.',{k:'big',n:1},{fans:6,xp:90}],
   ['One of our own','Help your team win.',{k:'wins',n:8},{fans:5,xp:120}]]},
 under:{n:'Underdog',dif:'Hard',d:'Undrafted. You made the team as a free agent on a minimum deal, at the bottom of the depth chart.',sk:-5,age:0,inj:0,fans:3,pk:'udfa',pr:[5,30],
  ch:[['Nobody picked you','Every snap is a gift. Get on the field.',{k:'gp',n:3},{xp:40}],
   ['Prove them wrong','Show them they missed on you.',{k:'good',n:3},{fans:3,xp:90}],
   ['Too good to bench','Keep getting better until they have to start you.',{k:'ovr',n:6},{fans:5,xp:110}],
   ['From nowhere to somewhere','Have the kind of game people remember.',{k:'big',n:2},{fans:8,xp:150}]]},
 late:{n:'Late bloomer',dif:'Hard',d:'A 25-year-old walk-on on a one-year deal. Older than the other rookies, and out of chances.',sk:-2,age:4,inj:0,fans:5,pk:'udfa',shortDeal:1,pr:[3,16],
  ch:[['Better late than never','Get on the field and show you belong.',{k:'gp',n:4},{xp:50}],
   ['Make the most of it','Every good game counts double for you.',{k:'good',n:4},{fans:4,xp:90}],
   ['Still getting better','You can still improve.',{k:'ovr',n:4},{fans:5,xp:110}]]},
 back:{n:'Comeback',dif:'Very hard',d:'A serious college injury dropped you down the draft. You start the season still hurt, a step slower than you were.',sk:-6,age:1,inj:3,fans:20,pk:'late',pr:[8,24],
  ch:[['The long road back','Get healthy and get back on the field.',{k:'gp',n:1},{xp:30}],
   ['Shaking off the rust','Find your rhythm again.',{k:'good',n:3},{xp:80}],
   ['Back to your best','Get back what the injury took from you.',{k:'ovr',n:6},{fans:6,xp:120}],
   ['Comeback player of the year','Remind everyone who you are.',{k:'big',n:2},{fans:8,xp:160}]]}};
const fc2St=()=>feat('carstory')&&fc2Car()&&R.story&&FC2S[R.story.id]?R.story:null;
{const _cc=careerCreate;careerCreate=function(...a){const r=_cc.apply(this,a);try{if(!feat('carstory'))return r;const g=document.querySelector('#modal .grid')||[...document.querySelectorAll('.grid')].pop();if(!g)return r;
  g.insertAdjacentHTML('beforebegin',`<p>Story <select id="cstory" onchange="document.getElementById('cstoryd').textContent=FC2S[this.value].d">${Object.keys(FC2S).map(k=>`<option value="${k}" ${k=='home'?'selected':''}>${FC2S[k].n} (${FC2S[k].dif})</option>`).join('')}</select></p><p class="dim" id="cstoryd">${FC2S.home.d}</p>`)}catch(e){console.error(e)}return r}}
{const _cs=careerStart;careerStart=function(...a){const sel=document.getElementById('cstory'),sid=sel&&feat('carstory')?sel.value:null;const r=_cs.apply(this,a);try{if(sid&&FC2S[sid])fc2Begin(sid);else fc2Range()}catch(e){console.error(e)}return r}}
function fc2Begin(sid){const S=FC2S[sid],p=fc2Me();if(!p)return;
 ST.forEach(k=>{p.sk[k]=clamp(p.sk[k]+S.sk,35,85);p.mx[k]=Math.max(p.mx[k],p.sk[k])});if(S.age)p.age+=S.age;if(S.inj)p.inj=S.inj;R.fans=S.fans;
 if(S.pk===1&&p.draft)p.draft.pk=1;else if(S.pk=='udfa'){p.draft=null;p.sal=typeof MINSAL!='undefined'?MINSAL:p.sal}else if(S.pk=='late'&&p.draft){p.draft.rd=4;p.draft.pk=100+(rnd()*20|0);p.sal=typeof MINSAL!='undefined'?Math.max(MINSAL,p.sal*.4):p.sal}
 if(S.shortDeal)p.exp=R.season;R.story={id:sid,ch:0,o0:ovr(p),w0:T_()[0].w||0,prog:0,done:0};fc2Range(S.pr);
 addNews(`${p.n}: ${S.n}. ${S.d}`);lastMsg=`${S.n} (${S.dif}): ${S.d}`;save();careerHub()}
function fc2Prog(S){const g=FC2S[S.id].ch[S.ch];if(!g)return[0,0];const G0=g[2],p=fc2Me();if(G0.k=='ovr')return[Math.max(0,ovr(p)-S.o0),G0.n];if(G0.k=='wins')return[Math.max(0,(T_()[0].w||0)-S.w0),G0.n];return[S.prog,G0.n]}
function fc2Next(S){const L=FC2S[S.id],g=L.ch[S.ch],rw=g[3],p=fc2Me();if(rw.fans)R.fans=clamp((R.fans||0)+rw.fans,0,100);if(rw.xp)R.xp=(R.xp||0)+rw.xp;
 addNews(`${p.n} completes "${g[0]}" (${L.n}).`);S.ch++;S.prog=0;S.o0=ovr(p);S.w0=T_()[0].w||0;if(S.ch>=L.ch.length)S.done=1;R.fc2Msg=S.done?`Story complete: ${L.n}!`:`Chapter done: ${g[0]} (+${rw.xp||0} XP). Next: ${L.ch[S.ch][0]}.`}
// how well he played in one game: 1 is about an average starter's game at his position
function fc2Perf(s){const p=fc2Me();if(!p)return 1;const v=k=>s[SI[k]]||0;let x,b;
 if(p.g=='QB'){x=v('py')/10+v('ptd')*10-v('pi')*8+v('ry')/5+v('rtd')*10;b=40}else if(p.g=='RB'){x=v('ry')/4+v('rtd')*12+v('ty')/5+v('tt')*12;b=28}
 else if(p.g=='WR'||p.g=='TE'){x=v('ty')/4+v('tt')*12+v('rc')*2;b=p.g=='TE'?16:22}else{x=v('tk')*4+v('sk')*15+v('in')*20;b=20}return x/b}
// =============================== potential is a range ===============================
const fc2PR=()=>feat('potrange')&&fc2Car()&&!!fc2Me();
function fc2Cap(p,hi){for(let i=0;i<4;i++){const d=hi-fc2Pot(p);if(Math.abs(d)<.5)break;ST.forEach(k=>{p.mx[k]=clamp(Math.round(p.mx[k]+d),p.sk[k],99)})}}
// Rookies are not expected to be great: the top of the range can only sit so far above where he is now, and the room
// shrinks every year he ages (about +15 at 21, +11 at 23, +4 at 26 and older).
const fc2Room=p=>Math.max(4,Math.round(4+(26-(p.age||21))*2.2));
function fc2Range(rel){const p=fc2Me();if(!p)return;const o=ovr(p),room=fc2Room(p);
 if(rel)R.pr={lo:clamp(o+rel[0],o+1,96),hi:clamp(Math.min(o+rel[1],o+room+3),o+5,99),sum:0,n:0};
 else if(!R.pr){const pt=fc2Pot(p),hi=Math.max(Math.min(pt,o+room),o+2);R.pr={lo:clamp(Math.min(hi-2,o+Math.round((hi-o)*.35)),o,98),hi,sum:0,n:0}}
 if(R.pr.lo<o)R.pr.lo=o;if(R.pr.hi<R.pr.lo+1)R.pr.hi=Math.min(99,R.pr.lo+1);if(feat('potrange'))fc2Cap(p,R.pr.hi)}
// after every game: story goals, and how well he played this season
{const _cx=careerXP;careerXP=function(s,won,sim){const r=_cx(s,won,sim);try{if(fc2Car()&&s){const p=fc2Me(),pf=fc2Perf(s),played=!sim||s.some(x=>x>0);
   if(fc2PR()){fc2Range();R.pr.sum+=pf*(sim?.6:1)+(sim?.4:0);R.pr.n++}
   const S=fc2St();if(S&&!S.done&&played){const k=FC2S[S.id].ch[S.ch][2].k;if(k=='gp')S.prog++;else if(k=='good'&&pf>=1.3)S.prog++;else if(k=='big'&&pf>=2.1)S.prog++;const [v,n]=fc2Prog(S);if(v>=n)fc2Next(S)}}}catch(e){console.error(e)}return r}}
// upgrades stop at the top of the range
{const _up=upgrade;upgrade=function(k){try{if(fc2PR()){fc2Range();const p=fc2Me();if(p&&p.sk[k]>=p.mx[k]){R.potMsg=`That's as high as your potential range (${R.pr.lo}-${R.pr.hi}) lets it go. Play well to push the range up.`;return careerHub()}}}catch(e){console.error(e)}
  const r=_up(k);try{if(fc2PR())fc2Range()}catch(e){}return r}}
// the range replaces the old game-by-game potential changes
if(typeof potGame=='function'){const _pg=potGame;potGame=function(...a){if(fc2PR())return'';return _pg.apply(this,a)}}
// a new season: the range narrows toward how he played
{const _ns=newSeason;newSeason=function(...a){try{if(fc2PR()){fc2Range();const p=fc2Me(),P=R.pr,o=ovr(p),w=P.hi-P.lo,avg=P.n?P.sum/P.n:1,c=(P.lo+P.hi)/2;
   const nw=Math.max(2,Math.round(w*.6)),sh=clamp((avg-1)*w*.55,-w*.4,w*.4);let lo=Math.round(c+sh-nw/2),hi=lo+nw;const rm=o+fc2Room(p);if(hi>rm){lo-=hi-rm;hi=rm}if(hi>99){lo-=hi-99;hi=99}lo=Math.max(lo,o);if(hi<lo+1)hi=Math.min(99,lo+1);
   const was=`${P.lo}-${P.hi}`;R.pr={lo,hi,sum:0,n:0};fc2Cap(p,hi);addNews(`Scouts update ${p.n}'s potential: ${lo}-${hi} (was ${was})${avg>=1.15?', after a strong season':avg<=.85?', after a poor season':''}.`)}}catch(e){console.error(e)}
  return _ns.apply(this,a)}}
// =============================== the career page ===============================
{const _ch=careerHub;careerHub=function(...a){const r=_ch.apply(this,a);try{if(!fc2Car()||!document.querySelector('.dash'))return r;const d=document.querySelector('.dash');let h='';
  const S=fc2St();if(S&&!S.done){const [v0,n0]=fc2Prog(S);if(v0>=n0){fc2Next(S);save()}}
  if(fc2PR()){fc2Range();const P=R.pr,o=ovr(fc2Me()),f=x=>clamp((x-40)/59*100,0,100);
   h+=card('Potential',`<p>Scouts' range: <b>${P.lo} to ${P.hi}</b> (you are ${o} now). It narrows every season: toward the top if you play well, toward the bottom if you don't.</p>
   <div style="position:relative;height:12px;background:#33415566;border-radius:6px;margin:6px 0"><div style="position:absolute;left:${f(P.lo)}%;width:${Math.max(1,f(P.hi)-f(P.lo))}%;top:0;bottom:0;background:linear-gradient(90deg,#fbbf24,#4ade80);border-radius:6px"></div><div style="position:absolute;left:${f(o)}%;top:-3px;width:3px;height:18px;background:#fff"></div></div>
   ${P.n?`<p class="dim">This season: ${P.n} games, ${(P.sum/P.n)>=1.15?'playing well':(P.sum/P.n)<=.85?'struggling':'about average'}.</p>`:''}`)}
  if(S){const L=FC2S[S.id];if(S.done)h+=card(`Your story: ${L.n}`,`<p>Story complete. Every chapter done.</p>`);
   else{const g=L.ch[S.ch],[v,n]=fc2Prog(S),gl={gp:`Play in ${n} games`,good:`Have ${n} good games`,big:`Have ${n} big games`,ovr:`Raise your overall by ${n}`,wins:`Win ${n} games with your team`}[g[2].k];
    h+=card(`Your story: ${L.n} · ${L.dif} · chapter ${S.ch+1} of ${L.ch.length}`,`${R.fc2Msg?`<p class="good">${R.fc2Msg}</p>`:''}<p><b>${g[0]}</b>: ${g[1]}</p><p>Goal: ${gl} · <b>${Math.min(v,n)} / ${n}</b></p><div class="bar sm"><i style="width:${Math.round(Math.min(1,v/n)*100)}%"></i></div>`)}}
  R.fc2Msg=null;if(h){const first=d.firstElementChild;if(first)first.insertAdjacentHTML('afterend',h);else d.insertAdjacentHTML('afterbegin',h)}}catch(e){console.error(e)}return r}}
