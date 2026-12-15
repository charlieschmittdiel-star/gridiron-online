'use strict';
// Manager career (Pitch Lab). Start a save by picking a real club from the league instead of making your own: you get
// their squad, their money and the board's expectations. Every season goes into your career record (finish, W-D-L,
// trophies), your reputation goes up or down, and bigger clubs come calling when you do well. Do really badly and the
// board sacks you, so you take a job somewhere smaller. A "Career" page in the menu shows all of it.
// Also: "Ratings move with form": during the season, young players who play well creep up a point now and then, and
// players past 30 slowly lose a bit of pace. Works in every mode.
// A manager career is a normal manager save with R.mc set, so every manager feature (cup, board, transfers, contracts,
// tactics, play or sim each match) works the same. Old saves have no R.mc and are not touched.
// This file wraps existing functions and leaves the originals alone. Load it after sc-set.js.
{const add=[['Franchise','mcjobs','Manager career: job offers','In a manager career (you picked a real club), do well and bigger clubs offer you their job; miss the board\'s target badly and you get the sack. Off: you stay at your club.'],
 ['Franchise','formdev','Ratings move with form','During the season, young players who keep playing well creep up a point now and then (never past their potential), and players past 30 slowly lose a bit of pace. Small and slow.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='office');if(c&&!/\bmcjobs\b/.test(c[2]))c[2]+=' mcjobs formdev'}catch(e){}
const MC=()=>!!(R&&R.mc&&!R.mc.pending&&!(typeof CAREER=='function'&&CAREER()));
// every club ranked by strength (both divisions: Division 1 clubs first)
function mcRank(){return R.t.map((_,i)=>i).sort((a,b)=>divOf(a)-divOf(b)||teamOvr(b)-teamOvr(a))}
function mcDivRank(t){return R.t.map((_,i)=>i).filter(i=>divOf(i)===divOf(t)).sort((a,b)=>teamOvr(b)-teamOvr(a)).indexOf(t)+1}
function mcExpect(r,n,dv){if(dv==2)return r<=3?'Promotion favourites':r<=8?'Push for promotion':'Mid-table';return r<=2?'Title favourites':r<=5?'Top-four push':r<=12?'Mid-table':r<=16?'Stay up comfortably':'Survival scrap'}
function mcMoney(t){const dv=divOf(t),n=R.t.filter((_,i)=>divOf(i)===dv).length,r=mcDivRank(t),f=n>1?(n-r)/(n-1):.5;return Math.round((dv==2?6+f*14:12+f*58)*10)/10}
function mcSeats(t){const dv=divOf(t),n=R.t.filter((_,i)=>divOf(i)===dv).length,r=mcDivRank(t),f=n>1?(n-r)/(n-1):.5;return Math.round((dv==2?8000+f*9000:18000+f*40000)/1000)*1000}
// ---------- moving the user's club to slot 0 (the game always treats club 0 as yours) ----------
function mcRelabel(i){if(!i||!R.t[i])return;const sw=t=>t===0?i:t===i?0:t,swA=a=>Array.isArray(a)?a.map(sw):a;
 [R.t[0],R.t[i]]=[R.t[i],R.t[0]];
 R.pl.forEach(p=>{p.tid=sw(p.tid);(p.car||[]).forEach(c=>{c[1]=sw(c[1])})});
 if(R.xi){const a=R.xi[0],b=R.xi[i];R.xi[0]=b||null;R.xi[i]=a||null}if(R.bn){const a=R.bn[0],b=R.bn[i];R.bn[0]=b||null;R.bn[i]=a||null}
 const swS=S=>S&&S.forEach(d=>d.forEach(g=>{g[0]=sw(g[0]);g[1]=sw(g[1])}));swS(R.sched);swS(R.sched2);
 (R.hist||[]).forEach(h=>{h.champ=sw(h.champ);h.table=swA(h.table);h.table2=swA(h.table2);if(Array.isArray(h.rec)){const a=h.rec[0];h.rec[0]=h.rec[i];h.rec[i]=a}});
 const C=R.cup;if(C){C.alive=swA(C.alive);C.bye=swA(C.bye);if(C.ties)C.ties=C.ties.map(swA);(C.res||[]).forEach(r=>{r.a=sw(r.a);r.b=sw(r.b);r.w=sw(r.w)});if(C.win!=null)C.win=sw(C.win)}
 (R.cupHist||[]).forEach(h=>{h.w=sw(h.w);if(h.f){h.f.a=sw(h.f.a);h.f.b=sw(h.f.b);h.f.w=sw(h.f.w)}});
 if(R.moves){R.moves.up=swA(R.moves.up);R.moves.down=swA(R.moves.down)}if(R.recap&&R.recap.champ!=null)R.recap.champ=sw(R.recap.champ);
 R.offers=[];R.pwPrev=null;R.box=[];uniqAb()}
// what changes when you arrive at a club: its money, its stadium, a new board
function mcArrive(){R.cash=mcMoney(0);if(R.fin){R.fin.cap=mcSeats(0);R.fin.lv=0}R.xi[0]=null;R.board=null;try{boardNew()}catch(e){}if(R.board)R.board.conf=60;R.offers=[]}
// ---------- starting a manager career ----------
{const _su=startUI;startUI=function(){_su();try{if(typeof CAREER=='function'&&CAREER())return;const c=$('ui').querySelector('.start');if(!c)return;const nl=[...c.querySelectorAll('.card')].find(x=>x.querySelector('#nn'));
  const h=`<div class="card" id="mccard"><h3>Manager career</h3><p>Pick a real club from the league and take over: their squad, their money and what the board expects. Play or sim every match, climb the table, win trophies, and get headhunted by bigger clubs (or sacked). Uses the difficulty, season and half length above.</p>${B('mcStart()','Pick a club','big')}</div>`;
  if(nl)nl.insertAdjacentHTML('afterend',h);else c.insertAdjacentHTML('beforeend',h)}catch(e){console.error(e)}}}
function mcStart(){const v=(id,d)=>{const el=$(id);return el?+el.value:d};newLeague({rounds:v('ns',2),hlen:v('nq',4),diff:v('nd',1)});R.mc={pending:1};hSave();mcPickUI()}
function mcPickUI(){if(!R||!R.mc)return startUI();$('ui').hidden=false;$('gamewrap').hidden=true;const dvs=[...new Set(R.t.map((_,i)=>divOf(i)))].sort();
 const rows=dv=>{const ids=R.t.map((_,i)=>i).filter(i=>divOf(i)===dv).sort((a,b)=>teamOvr(b)-teamOvr(a)),n=ids.length;return ids.map((t,j)=>{const T=R.t[t],st=teamPl(t).sort((a,b)=>ovr(b)-ovr(a))[0];
   return`<tr><td>${typeof logoSVG=='function'&&feat('logos')?logoSVG(t,18)+' ':''}<b>${esc(T.n)}</b></td><td>${ovrPill(teamOvr(t))}</td><td>${st?esc(st.n)+' '+ovrPill(ovr(st)):''}</td><td>${money(mcMoney(t))}</td><td><small>${mcExpect(j+1,n,dv)}</small></td><td>${B(`mcPick(${t})`,'Take the job','xs')}</td></tr>`}).join('')};
 $('ui').innerHTML=`<div class="start" style="max-width:900px"><div class="hero"><div class="sball"></div><h1>Pick your club</h1><p>Big club, big budget, big expectations. Small club, small budget, nobody expects a thing. Your call, gaffer.</p></div>
 <div class="card"><label>Your name <input id="mcn" maxlength="24" value="${esc(R.mc.name||(pick(FN)+' '+pick(LN)))}"></label></div>
 ${dvs.map(dv=>`<div class="card"><h3>${dvs.length>1?'Division '+dv:'The league'}</h3><div class="tw"><table class="t"><tr><th>Club</th><th>Team</th><th>Best player</th><th>Budget</th><th>The board expects</th><th></th></tr>${rows(dv)}</table></div></div>`).join('')}
 <p class="row">${B('mcReroll()','New league (different clubs)')}${B('mcBack()','Back')}</p></div>`}
function mcReroll(){const o={rounds:R.rounds,hlen:R.hlen,diff:R.diff},n=$('mcn')?$('mcn').value:'';newLeague(o);R.mc={pending:1,name:n};hSave();mcPickUI()}
function mcBack(){lsDel(slotKey());R=null;startUI()}
function mcPick(i){if(!R||!R.mc)return;const name=($('mcn')&&$('mcn').value.trim())||'The Gaffer';mcRelabel(i);const two=R.t.some(t=>t.dv==2);if(two&&typeof setScheds=='function')setScheds();
 try{if(feat('cup'))cupNew()}catch(e){}mcArrive();R.potm={from:R.day,snap:typeof potmSnap=='function'?potmSnap():{}};
 R.mc={name,rep:30,s0:R.season,log:[],clubs:[R.t[0].n],offers:null,sacked:0,joined:R.season};
 addNews(`${name} is the new manager of ${R.t[0].n}.`,1);hSave();homeUI();
 setTimeout(()=>{try{modal(`<h2>Welcome to ${esc(R.t[0].n)}, boss</h2><p>The board's target: <b>${esc(boardTxt())}</b>. You have <b>${money(R.cash)}</b> to spend.</p><p>Your career record, reputation and any job offers live on the <b>Career</b> page in the menu. Win games and bigger clubs will notice. Lose a lot and, well, the board will notice too.</p>${B('closeModal()','Let\'s go','big')}`)}catch(e){}},60)}
// a save left on the pick screen comes back to it
{const _hu=homeUI;homeUI=function(){if(R&&R.mc&&R.mc.pending&&!(typeof CAREER=='function'&&CAREER()))return mcPickUI();return _hu()}}
// ---------- the end of a season: record, reputation, offers, the sack ----------
function mcRepTarget(rep){const L=mcRank();return clamp(Math.round((1-rep/100)*(L.length-1)),0,L.length-1)}
function mcOffers(n,worse){const L=mcRank(),cur=L.indexOf(0),tgt=worse?Math.min(L.length-1,Math.max(cur+4,mcRepTarget(R.mc.rep)+3)):mcRepTarget(R.mc.rep);
 const pool=L.filter((t,j)=>t!==0&&Math.abs(j-tgt)<=6&&(worse?j>cur:j<cur+2)).sort(()=>rnd()-.5);
 if(worse&&pool.length<n)L.slice(cur+1).forEach(t=>{if(!pool.includes(t))pool.push(t)});return pool.slice(0,n)}
{const _be=boardEnd;boardEnd=function(){if(!MC()||!feat('mcjobs')||!feat('board')||!R.board)return _be();const pos=table().indexOf(0)+1,b=R.board,d=b.tgt-pos,c=clamp(b.conf+d*4,0,100);
  if(c<=15&&d<0){b.conf=0;R.mc.sacked=1;const v=`The board has seen enough: ${R.mc.name} is sacked. Time to find a new club.`;addNews(v,1);return v}return _be()}}
{const _se=seasonEnd;seasonEnd=function(){_se();if(!MC())return;try{const M=R.mc,T=R.t[0],dv=divOf(0),tb=table(dv),pos=tb.indexOf(0)+1,b=R.board,mv=R.moves||{};
  const cupW=R.cup&&R.cup.s===R.season&&R.cup.win===0,title=pos===1,up=(mv.up||[]).includes(0),down=(mv.down||[]).includes(0),tgt=b?b.tgt:10;
  const cupTxt=R.cup&&R.cup.s===R.season?(cupW?'Won it':(()=>{const r=(R.cup.res||[]).filter(x=>x.a===0||x.b===0).pop();return r?'Out in the '+cupName(r.rd).toLowerCase():''})()):'';
  let dr=(tgt-pos)*2.5+(title?(dv==1?14:8):0)+(cupW?8:0)+(up?8:0)-(down?10:0)+(dv==1?1:-1);if(M.sacked)dr-=8;dr=Math.round(clamp(dr,-20,25));M.rep=clamp(Math.round(M.rep+dr),1,99);
  const tro=[];if(title)tro.push(dv==1?'League title':'Division 2 title');if(cupW)tro.push('Cup');if(up)tro.push('Promotion');
  M.log.push({s:R.season,n:T.n,ab:T.ab,dv,pos,of:tb.length,w:T.w,d:T.d,l:T.l,gf:T.gf,ga:T.ga,pts:tpts(0),cup:cupTxt,tro,up,down,sacked:M.sacked?1:0,rd:dr,tgt});if(M.log.length>60)M.log.shift();
  M.offers=null;if(feat('mcjobs')){if(M.sacked)M.offers=mcOffers(3,true);else{const good=dr>=6,n=good?(rnd()<.75?ri(1,2):0):(rnd()<.2?1:0);if(n){const o=mcOffers(n,false).filter(t=>mcRank().indexOf(t)<mcRank().indexOf(0)+3);if(o.length)M.offers=o}}}
  if(M.offers&&M.offers.length&&!M.sacked)addNews(`Job offer${M.offers.length>1?'s':''}: ${M.offers.map(t=>R.t[t].n).join(' and ')} want ${M.name} as their manager.`,1)}catch(e){console.error(e)}}}
// the season recap gets a manager line
{const _ru=recapUI;recapUI=function(){_ru();try{if(!MC())return;const L=R.mc.log[R.mc.log.length-1];if(!L)return;const box=$('modal').querySelector('.mbox')||$('modal'),btn=[...box.querySelectorAll('button')].find(b=>b.textContent.trim()=='Continue');
  const t=`<div class="card"><b>${esc(R.mc.name)}</b>: reputation ${R.mc.rep} (${L.rd>=0?'+':''}${L.rd}).${R.mc.sacked?' <b class="l">You have been sacked.</b> Pick a new club on the Career page.':R.mc.offers&&R.mc.offers.length?` <b>${R.mc.offers.length} job offer${R.mc.offers.length>1?'s':''}</b> on the Career page.`:''}</div>`;if(btn)btn.insertAdjacentHTML('beforebegin',t);else box.insertAdjacentHTML('beforeend',t)}catch(e){}}}
// taking a new job (only between seasons)
function mcTake(t){const M=R.mc;if(!M||!M.offers||!M.offers.includes(t)||!R.stage)return;const from=R.t[0].n;mcRelabel(t);mcArrive();M.offers=null;M.sacked=0;M.joined=R.season+1;if(!M.clubs.includes(R.t[0].n))M.clubs.push(R.t[0].n);
 const L=M.log[M.log.length-1];if(L)L.left=R.t[0].n;addNews(`${M.name} leaves ${from} to take over at ${R.t[0].n}.`,1);hSave();toast(`Welcome to ${R.t[0].n}!`);mcUI()}
function mcStay(){const M=R.mc;if(!M||M.sacked)return;M.offers=null;hSave();toast('You stay. The fans love loyalty.');mcUI()}
// sacked: you have to pick a new club before the club's contracts and the transfer window
{const _ou=offUI;offUI=function(){if(MC()&&R.mc.sacked&&R.mc.offers&&R.mc.offers.length)return mcUI();return _ou()}}
// ---------- the Career page ----------
function mcOfferHTML(){const M=R.mc;if(!M||!M.offers||!M.offers.length||!R.stage)return'';
 return`<div class="card hot"><h3>${M.sacked?'You\'ve been sacked. Pick your next club':'Job offers'}</h3><p class="small">${M.sacked?'The board showed you the door. These clubs will give you another go.':'Bigger things? Or stay loyal? Your squad, budget and board come with the club you pick.'}</p><table class="t">${M.offers.map(t=>{const T=R.t[t],dv=divOf(t),n=R.t.filter((_,i)=>divOf(i)===dv).length;
  return`<tr><td>${typeof logoSVG=='function'&&feat('logos')?logoSVG(t,18)+' ':''}<b>${esc(T.n)}</b>${R.t.some(x=>x.dv==2)?` <small>Division ${dv}</small>`:''}</td><td>Team ${ovrPill(teamOvr(t))}</td><td>${money(mcMoney(t))} budget</td><td><small>${mcExpect(mcDivRank(t),n,dv)}</small></td><td>${B(`mcTake(${t})`,'Take the job','xs')}</td></tr>`}).join('')}</table>${M.sacked?'':B('mcStay()',`Stay at ${esc(R.t[0].n)}`)}</div>`}
function mcUI(){if(!MC())return homeUI();PAGE='mc';const M=R.mc,L=M.log,tot=L.reduce((a,x)=>{a.w+=x.w;a.d+=x.d;a.l+=x.l;return a},{w:0,d:0,l:0}),T=R.t[0];if(!R.stage){tot.w+=T.w;tot.d+=T.d;tot.l+=T.l}
 const gp=tot.w+tot.d+tot.l,tro=L.flatMap(x=>x.tro.map(t=>`Season ${x.s}: ${t} (${x.ab})`)),repTxt=M.rep>=85?'World famous':M.rep>=70?'Top-flight name':M.rep>=50?'Well respected':M.rep>=30?'Up and coming':'Unknown';
 shell(`<div class="head"><h1>${esc(M.name)}</h1><p>Manager of ${tlink(0)}${R.t.some(x=>x.dv==2)?` (Division ${divOf(0)})`:''} since season ${M.joined} · ${L.length} season${L.length==1?'':'s'} finished · ${M.clubs.length} club${M.clubs.length==1?'':'s'}</p></div>
 ${mcOfferHTML()}
 <div class="grid3"><div class="card"><h3>Reputation</h3><div class="bar"><i style="width:${M.rep}%;background:${M.rep>=60?'#4ade80':M.rep>=30?'#fbbf24':'#f87171'}"></i></div><p><b>${M.rep}</b>/100 · ${repTxt}</p><p class="small">Goes up when you beat the board's target and win things. Bigger clubs only call managers with a big name.</p></div>
 <div class="card"><h3>Record</h3><p><b>${tot.w}-${tot.d}-${tot.l}</b> in the league${gp?` · ${Math.round(tot.w/gp*100)}% wins`:''}</p><p class="small">${R.stage?'Last season':'This season so far'}: ${rec(0)}, ${table().indexOf(0)+1}${ord(table().indexOf(0)+1)}${R.board?` · target: ${esc(boardTxt())}`:''}</p></div>
 <div class="card"><h3>Trophies</h3>${tro.length?`<ul class="news">${tro.map(t=>`<li>🏆 ${esc(t)}</li>`).join('')}</ul>`:'<p class="small">None yet. Go and get one.</p>'}</div></div>
 <div class="card"><h3>Season by season</h3><div class="tw"><table class="t"><tr><th>Season</th><th>Club</th><th>Finished</th><th>W-D-L</th><th>Goals</th><th>Pts</th><th>Cup</th><th>Rep</th><th></th></tr>
 ${L.slice().reverse().map(x=>`<tr><td>${x.s}</td><td>${esc(x.n)}${R.t.some(t=>t.dv==2)?` <small>(Div ${x.dv})</small>`:''}</td><td><b>${x.pos}${ord(x.pos)}</b> of ${x.of} <small>(target ${x.tgt}${ord(x.tgt)})</small></td><td>${x.w}-${x.d}-${x.l}</td><td>${x.gf}-${x.ga}</td><td>${x.pts}</td><td><small>${esc(x.cup||'')}</small></td><td class="${x.rd>=0?'w':'l'}">${x.rd>=0?'+':''}${x.rd}</td><td><small>${x.tro.map(esc).join(', ')}${x.up?' ⬆':''}${x.down?' ⬇':''}${x.sacked?' sacked':''}${x.left?' → '+esc(x.left):''}</small></td></tr>`).join('')||'<tr><td colspan="9">Finish a season and it shows up here.</td></tr>'}</table></div></div>`)}
{const i=NAV.findIndex(n=>n[0]=='home');if(!NAV.some(n=>n[0]=='mc'))NAV.splice(i+1,0,['mc','Career','mcUI()'])}
{const _no=navOK;navOK=function(k){if(k=='mc')return MC();return _no(k)}}
// the home page: offers between seasons, and a line about the job
{const _hu=homeUI;homeUI=function(){_hu();try{if(!MC()||PAGE!=='home')return;const head=document.querySelector('.main .head');if(!head)return;const o=mcOfferHTML();if(o)head.insertAdjacentHTML('afterend',o);
  const p=head.querySelector('p');if(p)p.insertAdjacentHTML('beforeend',` · Manager <b>${esc(R.mc.name)}</b> (rep ${R.mc.rep})`)}catch(e){console.error(e)}}}
// ---------- ratings move with form ----------
function formTick(res){if(!feat('formdev')||!res||!res.T)return;const meId=R.car&&R.car.id;
 res.T.forEach(S=>S.ps.forEach((p,i)=>{const b=S.box[i];if(!b||!b[SI.gp]||(b[SI.min]||0)<30||p.id===meId||p.tid<0)return;const r=b[SI.rat]||6,a=p.age,o0=p.tid===0?ovr(p):0;
  if(a<=24&&r>=7.2&&rnd()<.07)hUp(p,bestGroup(p),1);else if(a>=25&&a<=30&&r>=7.8&&rnd()<.03)hUp(p,bestGroup(p),1);
  if(a>=31&&rnd()<.018*(a-29)){const k=pick(['spd','acc','sta']);p.sk[k]=Math.max(20,p.sk[k]-1)}
  if(p.tid===0&&ovr(p)!==o0){const up=ovr(p)>o0;if(up&&rnd()<.6)addNews(`${p.n} is in great form: now ${ovr(p)} overall.`,1);else if(!up&&rnd()<.4)addNews(`${p.n} (${a}) is losing a yard of pace: now ${ovr(p)} overall.`,1)}}))}
{const _rg=recGame;recGame=function(a,b,res,played){_rg(a,b,res,played);try{formTick(res)}catch(e){console.error(e)}}}
