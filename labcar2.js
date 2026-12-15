'use strict';
// Career pack 2 for Hardwood Lab and Pitch Lab (football has its own copy in fcar2.js). Three switches (Career):
//  - The coach runs the team ("Career: the coach runs the team"): in a player career you can't manage the team any
//    more. No substitutions, tactics, play calls, timeouts or half-time plans in games, and no training, selling,
//    buying, releasing, signing, trading, contracts or staff for other players. You play; the coach and the club decide.
//  - Career stories ("Career stories"): when you create a player you pick a story, each with its own difficulty and
//    its own storyline: Top prospect (easy), Hometown kid (normal), Underdog (hard), Late bloomer (hard) and Comeback
//    (very hard). The story sets where you start (ratings, age, trust, fame, contract, even an injury) and gives you a
//    chapter-by-chapter storyline on your career page, with goals to reach and rewards for reaching them.
//  - Potential range ("Potential is a range"): instead of one potential number, the scouts give a big range your player
//    could end up in (for example 64 to 92). Each season it gets narrower. If you played well that season it narrows
//    toward the top; if you played badly, toward the bottom. Your ratings can never grow past the top of the range.
// Uses each game's own career functions (me, ovr, pot, careerGo, careerHome, lcWeek, newSeason...). Load it after labcar.js.
{const add=[['Career','carnomg','Career: the coach runs the team','In a player career you can\'t sub, call plays, set tactics, call timeouts or manage other players: the coach and the club do that.'],
 ['Career','carstory','Career stories','Pick a story when you create your player (Top prospect, Hometown kid, Underdog, Late bloomer, Comeback), each with its own difficulty, start and storyline goals.'],
 ['Career','potrange','Potential is a range','Your potential is a range that narrows every season: toward the top if you play well, toward the bottom if you don\'t.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='career');if(c)['carnomg','carstory','potrange'].forEach(k=>{if(!c[2].split(' ').includes(k))c[2]+=' '+k})}catch(e){}
const LC2G=typeof CA!='undefined'?CA.sport:(/\/soccer\//.test(location.pathname)?'soccer':'hoops');
const lc2Car=()=>typeof CAREER=='function'&&CAREER()&&!!R&&!!R.car;
const lc2Me=()=>{try{return typeof me=='function'?me():null}catch(e){return null}};
const lc2T=(a,b)=>LC2G=='soccer'?b:a;     // hoops word, soccer word
// =============================== the coach runs the team ===============================
const lc2NoMg=()=>feat('carnomg')&&lc2Car();
function lc2No(){const t='In your career the coach runs the team.';try{if(G&&G.live&&!$('gamewrap').hidden)say(t,1.6);else toast(t)}catch(e){}}
// functions that manage the team: blocked in a career (ones that take a player are allowed for your own player)
const LC2BLOCK={subUI:0,subDo:0,squadUI:0,buyUI:1,sellUI:1,signFA:1,releaseUI:1,tradeUI:0,doTrade:0,offersUI:0,offerYes:0,offerNo:0,staffUI:0,staffUp:0,hireStaff:0,
 finUI:0,stadUp:0,campUI:0,campGo:0,planUI:0,tacUI:0,talkUI:0,giveTalk:0,playbookUI:0,callTO:0,cycleCall:0,cycleTac:0,useCoach:0,fdUI:0,fdSave:0,ccForm:0,toUI:0,trainUI:1,negOffer:1,buyUpg:0};
Object.keys(LC2BLOCK).forEach(n=>{const f=globalThis[n];if(typeof f!='function')return;const byId=LC2BLOCK[n];
 globalThis[n]=function(...a){try{if(lc2NoMg()){const m=lc2Me();if(byId&&m&&a[0]===m.id)return f.apply(this,a);
    // the timeout screen the game shows by itself: just carry on
    if(n=='toUI'){try{closeModal()}catch(e){}if(G)G.paused=false;return}
    if(n=='talkUI'){if(G)G.paused=false;return}
    if(n=='callTO'&&a[0]!==0)return f.apply(this,a);
    lc2No();return}}catch(e){console.error(e)}return f.apply(this,a)}});
// the pause menu: no substitutions, playbook, tactics or timeout buttons
{const _gm=gameMenu;gameMenu=function(){const r=_gm();try{if(lc2NoMg())$('modal').querySelectorAll('button').forEach(b=>{const o=b.getAttribute('onclick')||'';if(/subUI|playbookUI|callTO|tacUI/.test(o))b.remove()})}catch(e){}return r}}
// player pages: nothing to do for other players (yours keeps its own buttons)
{const _pu=playerUI;playerUI=function(id){const r=_pu(id);try{if(lc2NoMg()){const m=lc2Me();if(!m||id!==m.id)$('modal').querySelectorAll('button').forEach(b=>{const o=b.getAttribute('onclick')||'';if(!/closeModal|playerUI|teamUI/.test(o))b.remove()})}}catch(e){}return r}}
// basketball half time: the coach picks the plan; you just carry on
if(typeof halfUI=='function'){const _hu=halfUI;halfUI=function(){const r=_hu();try{if(lc2NoMg()){const m=$('modal');[...m.querySelectorAll('h3')].filter(h=>/plan/i.test(h.textContent)).forEach(h=>h.remove());m.querySelectorAll('button').forEach(b=>{const o=b.getAttribute('onclick')||'';if(/G\.plan|playbookUI/.test(o))b.remove()});
   const row=m.querySelector('.row')||m.querySelector('.mbox');if(row)row.insertAdjacentHTML('beforeend',B("closeModal();G.paused=false",'Start the second half','big'))}}catch(e){console.error(e)}return r}}
// play calls and timeouts on the keyboard (C / V / X, and T in basketball) do nothing in a career
{const _hk=hKey;hKey=function(code,down){if(lc2NoMg()&&G&&G.live&&(code=='KeyC'||code=='KeyV'||code=='KeyX'||(code=='KeyT'&&LC2G=='hoops'))&&!G.paused){if(down)lc2No();return}return _hk(code,down)}}
// =============================== stories ===============================
const LC2S={
 star:{n:'Top prospect',dif:'Easy',d:lc2T('The number one prospect in the draft. Everyone expects big things.','The academy\'s brightest talent in years. Everyone expects big things.'),sk:5,trust:65,fans:40,age:0,inj:0,pr:[16,30],
  ch:[['All eyes on you','Cameras everywhere and a big shoe... er, boot deal waiting. First, get on the '+lc2T('court','pitch')+'.',{k:'gp',n:3},{fans:3,xp:30}],
   ['Live up to the hype','The critics are waiting for you to slip. Shut them up.',{k:'good',n:3},{trust:8,xp:60}],
   ['Rookie of the year race','Big performances win awards.',{k:'big',n:2},{fans:6,xp:100}],
   ['Face of the '+lc2T('franchise','club'),'Grow into the star they drafted.',{k:'ovr',n:8},{fans:8,xp:120}]]},
 home:{n:'Hometown kid',dif:'Normal',d:'You grew up ten minutes from the '+lc2T('arena','stadium')+'. Now you play for the team you cheered for.',sk:0,trust:null,fans:null,age:0,inj:0,pr:[10,28],
  ch:[['Home sweet home','Your whole family has tickets. Get into a '+lc2T('game','match')+' or two.',{k:'gp',n:2},{fans:2,xp:20}],
   ['Earn your place','The coach wants proof before you start.',{k:'good',n:4},{trust:10,xp:60}],
   ['Local hero','Give the town a night to remember.',{k:'big',n:1},{fans:6,xp:80}],
   ['One of our own','Help your '+lc2T('team','club')+' win.',{k:'wins',n:lc2T(20,10)},{fans:5,xp:100}]]},
 under:{n:'Underdog',dif:'Hard',d:lc2T('Undrafted. You made the team on a minimum deal and start at the end of the bench.','Released by two academies. You got a trial and a minimum deal, and you start at the back of the queue.'),sk:-5,trust:15,fans:5,age:0,inj:0,pr:[6,32],undrafted:1,
  ch:[['Nobody picked you','Every minute you get is a gift. Get into some '+lc2T('games','matches')+'.',{k:'gp',n:3},{trust:6,xp:30}],
   ['Prove them wrong','Show the coach he was right to keep you.',{k:'good',n:3},{trust:10,xp:80}],
   ['Too good to ignore','Keep getting better until they can\'t leave you out.',{k:'ovr',n:6},{fans:6,xp:100}],
   ['From nowhere to somewhere','Have the kind of '+lc2T('game','match')+' people remember.',{k:'big',n:2},{fans:8,xp:140}]]},
 late:{n:'Late bloomer',dif:'Hard',d:'Overlooked for years. At last someone gave you a one-year trial contract. Make it count.',sk:-2,trust:25,fans:8,age:4,inj:0,pr:[4,18],shortDeal:1,
  ch:[['Better late than never','Get on the '+lc2T('court','pitch')+' and show you belong.',{k:'gp',n:4},{trust:6,xp:40}],
   ['Make the most of it','Every good '+lc2T('game','match')+' counts double for you.',{k:'good',n:4},{trust:8,xp:80}],
   ['Still getting better','You\'re older than the other new faces, but you can still improve.',{k:'ovr',n:5},{fans:6,xp:100}]]},
 back:{n:'Comeback',dif:'Very hard',d:'A serious injury nearly ended your career before it started. You begin the season still hurt, a step slower than you were.',sk:-6,trust:35,fans:25,age:1,inj:lc2T(6,3),pr:[9,25],
  ch:[['The long road back','Get healthy and get back on the '+lc2T('court','pitch')+'.',{k:'gp',n:1},{trust:4,xp:30}],
   ['Shaking off the rust','Find your rhythm again.',{k:'good',n:3},{trust:8,xp:70}],
   ['Back to your best','Get back what the injury took from you.',{k:'ovr',n:7},{fans:6,xp:110}],
   ['Comeback player of the year','Remind everyone who you are.',{k:'big',n:2},{fans:8,xp:140}]]}};
const lc2St=()=>feat('carstory')&&lc2Car()&&R.car.story&&LC2S[R.car.story.id]?R.car.story:null;
{const _cc=careerCreateHTML;careerCreateHTML=function(){let h=_cc();try{if(!feat('carstory'))return h;const opts=Object.keys(LC2S).map(k=>`<option value="${k}" ${k=='home'?'selected':''}>${LC2S[k].n} (${LC2S[k].dif})</option>`).join('');
  const sel=`<label>Story <select id="cstory" onchange="$('cstoryd').textContent=LC2S[this.value].d">${opts}</select></label><p class="small" id="cstoryd">${esc(LC2S.home.d)}</p>`;
  const i=h.indexOf('<label>Difficulty');h=i>=0?h.slice(0,i)+sel+h.slice(i):h.replace('</h3>','</h3>'+sel)}catch(e){console.error(e)}return h}}
{const _go=careerGo;careerGo=function(...a){const sel=document.getElementById('cstory'),sid=sel&&feat('carstory')?sel.value:null;const r=_go.apply(this,a);try{if(sid&&LC2S[sid])lc2Begin(sid);else lc2Range()}catch(e){console.error(e)}return r}}
function lc2Begin(sid){const S=LC2S[sid],p=lc2Me(),C=R.car;if(!p)return;
 Object.keys(p.sk).forEach(k=>{p.sk[k]=clamp(p.sk[k]+S.sk,20,85);p.mx[k]=Math.max(p.mx[k],p.sk[k])});
 if(S.age)p.age+=S.age;if(S.trust!=null)C.trust=S.trust;if(S.fans!=null)C.fans=S.fans;if(S.inj)p.inj=S.inj;if(S.shortDeal)p.exp=R.season;
 if(S.undrafted&&p.draft){p.draft=null;p.sal=Math.min(p.sal||1,LC2G=='soccer'?.3:1)}
 p.s0=ovr(p);C.story={id:sid,ch:0,o0:ovr(p),w0:(R.t[0].w||0),prog:0,done:0};lc2Range(S.pr);
 addNews(`${p.n}: ${S.n}. ${S.d}`,1);hSave();
 setTimeout(()=>{try{modal(`<h2>${esc(S.n)} <small>(${S.dif})</small></h2><p>${esc(S.d)}</p><p>You start as a <b>${ovr(p)}</b> overall.${feat('potrange')?` The scouts think you could end up anywhere from <b>${C.pr.lo}</b> to <b>${C.pr.hi}</b>.`:''}</p><p>Your story goals are on your career page.</p>`);careerHome()}catch(e){}},120)}
// how far along the current goal is
function lc2Prog(S){const g=LC2S[S.id].ch[S.ch];if(!g)return[0,0];const G0=g[2],p=lc2Me();
 if(G0.k=='ovr')return[Math.max(0,ovr(p)-S.o0),G0.n];if(G0.k=='wins')return[Math.max(0,(R.t[0].w||0)-S.w0),G0.n];return[S.prog,G0.n]}
function lc2After(line,won,sim){const S=lc2St();if(!S||S.done)return;const g=LC2S[S.id].ch[S.ch];if(!g)return;const k=g[2].k;
 if(line){const pf=CA.perf(line);if(k=='gp')S.prog++;else if(k=='good'&&pf>=1.25)S.prog++;else if(k=='big'&&CA.big(line))S.prog++}
 const [v,n]=lc2Prog(S);if(v>=n)lc2Next(S)}
function lc2Next(S){const L=LC2S[S.id],g=L.ch[S.ch],rw=g[3],C=R.car,p=lc2Me();
 if(rw.fans)C.fans=clamp((C.fans||0)+rw.fans,0,100);if(rw.trust)C.trust=clamp((C.trust||0)+rw.trust,0,100);if(rw.xp&&typeof addXP=='function')addXP(rw.xp);
 addNews(`${p.n} completes "${g[0]}" (${L.n}).`,1);S.ch++;S.prog=0;S.o0=ovr(p);S.w0=R.t[0].w||0;
 if(S.ch>=L.ch.length){S.done=1;try{toast(`Story complete: ${L.n}!`)}catch(e){}}else{try{toast(`Chapter done: ${g[0]}. Next: ${L.ch[S.ch][0]}`)}catch(e){}}}
// =============================== potential as a range ===============================
const lc2PR=()=>feat('potrange')&&lc2Car()&&!!lc2Me();
// make his top possible rating equal hi (his ratings can't grow past it)
function lc2Cap(p,hi){for(let i=0;i<4;i++){const d=hi-pot(p);if(Math.abs(d)<.5)break;Object.keys(p.mx).forEach(k=>{p.mx[k]=clamp(Math.round(p.mx[k]+d),p.sk[k],99)})}}
function lc2Range(rel){const p=lc2Me(),C=R&&R.car;if(!p||!C)return;const o=ovr(p);
 if(rel){C.pr={lo:clamp(o+rel[0],o+1,96),hi:clamp(o+rel[1],o+5,99),sum:0,n:0}}
 else if(!C.pr){const pt=pot(p);C.pr={lo:clamp(Math.min(pt-2,o+Math.round((pt-o)*.4)),o,98),hi:Math.max(pt,o+2),sum:0,n:0}}
 if(C.pr.hi-C.pr.lo<2)C.pr.lo=Math.max(o,C.pr.hi-2);if(feat('potrange'))lc2Cap(p,C.pr.hi)}
// after each game, remember how well he played (the season's average decides where the range narrows)
if(typeof lcWeek=='function'){const _lw=lcWeek;lcWeek=function(line,won,sim){const r=_lw(line,won,sim);try{if(lc2Car()){if(line&&lc2PR()){lc2Range();const C=R.car;C.pr.sum+=CA.perf(line)*(sim?.6:1)+(sim?.4:0);C.pr.n++}lc2After(line,won,sim)}}catch(e){console.error(e)}return r}}
// a new season: the range narrows toward how you played
{const _ns=newSeason;newSeason=function(...a){try{if(lc2PR()){lc2Range();const p=lc2Me(),C=R.car,P=C.pr,o=ovr(p),w=P.hi-P.lo,avg=P.n?P.sum/P.n:1,c=(P.lo+P.hi)/2;
   const nw=Math.max(2,Math.round(w*.6)),sh=clamp((avg-1)*w*.55,-w*.4,w*.4);let lo=Math.round(c+sh-nw/2),hi=lo+nw;if(hi>99){lo-=hi-99;hi=99}lo=Math.max(lo,o);if(hi<lo+1)hi=Math.min(99,lo+1);
   const was=`${P.lo}-${P.hi}`;C.pr={lo,hi,sum:0,n:0};lc2Cap(p,hi);addNews(`Scouts update ${p.n}'s potential: ${lo}-${hi} (was ${was})${avg>=1.15?', after a strong season':avg<=.85?', after a poor season':''}.`,1)}}catch(e){console.error(e)}
  return _ns.apply(this,a)}}
// your own player page shows the range
{const _pu=playerUI;playerUI=function(id){const r=_pu(id);try{if(lc2PR()){const p=lc2Me();if(p&&id===p.id){lc2Range();const sm=[...$('modal').querySelectorAll('small')].find(s=>/^potential \d+$/.test(s.textContent.trim()));if(sm)sm.textContent=`potential ${R.car.pr.lo}-${R.car.pr.hi}`}}}catch(e){}return r}}
// =============================== the career page ===============================
{const _ch=careerHome;careerHome=function(){const r=_ch();try{if(!lc2Car())return r;const m=document.querySelector('.main .head')||document.querySelector('.main');if(!m)return r;let h='';
  if(lc2PR()){lc2Range();const P=R.car.pr,p=lc2Me(),o=ovr(p),f=x=>clamp((x-40)/59*100,0,100);
   h+=`<div class="card"><h3>Potential</h3><p>Scouts' range: <b>${P.lo} to ${P.hi}</b> (you are ${o} now). It narrows every season: toward the top if you play well, toward the bottom if you don't.</p>
   <div style="position:relative;height:12px;background:#33415566;border-radius:6px;margin:6px 0"><div style="position:absolute;left:${f(P.lo)}%;width:${Math.max(1,f(P.hi)-f(P.lo))}%;top:0;bottom:0;background:linear-gradient(90deg,#fbbf24,#4ade80);border-radius:6px"></div><div style="position:absolute;left:${f(o)}%;top:-3px;width:3px;height:18px;background:#fff"></div></div>
   ${P.n?`<p class="small">This season so far: ${P.n} ${CA.term.games}, ${(P.sum/P.n)>=1.15?'playing well':(P.sum/P.n)<=.85?'struggling':'about average'}.</p>`:''}</div>`}
  const S=lc2St();if(S&&!S.done){const [v0,n0]=lc2Prog(S);if(v0>=n0){lc2Next(S);hSave()}}if(S){const L=LC2S[S.id];if(S.done)h+=`<div class="card"><h3>Your story: ${esc(L.n)} <small>(${L.dif})</small></h3><p>Story complete. Every chapter done.</p></div>`;
   else{const g=L.ch[S.ch],[v,n]=lc2Prog(S),gl={gp:`Play in ${n} ${CA.term.games}`,good:`Have ${n} good ${CA.term.games}`,big:`Have ${n} big ${CA.term.games} (${CA.bigTxt()})`,ovr:`Raise your overall by ${n}`,wins:`Win ${n} ${CA.term.games} with your ${CA.term.team}`}[g[2].k];
    h+=`<div class="card hot"><h3>Your story: ${esc(L.n)} <small>(${L.dif} · chapter ${S.ch+1} of ${L.ch.length})</small></h3><p><b>${esc(g[0])}</b>: ${esc(g[1])}</p><p>Goal: ${gl} · <b>${Math.min(v,n)} / ${n}</b></p>
    <div style="height:8px;background:#33415566;border-radius:4px"><div style="height:8px;width:${Math.round(Math.min(1,v/n)*100)}%;background:#4ade80;border-radius:4px"></div></div></div>`}}
  if(h)m.insertAdjacentHTML('afterend',h)}catch(e){console.error(e)}return r}}
