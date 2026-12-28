'use strict';
// Hardwood Lab and Pitch Lab, Online franchise, part 2: the pages (after crt.js). The start screen (make, open, join),
// the league page (who we wait for, offers, chat, host tools, rivals, backup), what the game's own pages show differently
// online, and the "your turn" sound. Everything here only reads the league; what people do goes through crAsk (crt.js).
const crE=s=>esc(String(s==null?'':s)),crBtn=(f,t,c)=>`<button class="${c||''}" onclick="${f}">${t}</button>`;
const crHref=o=>{const q=new URLSearchParams(location.search),x=new URLSearchParams();NET_PASS.forEach(k=>{if(q.has(k))x.set(k,q.get(k))});for(const k in o)x.set(k,o[k]);return new URL(`../online/${GOL_SPORT}-league.html`+(x.size?'?'+x:''),document.baseURI).href};
function crOv(h,pop){let e=$('crov');if(!e){e=document.createElement('div');e.id='crov';document.body.appendChild(e)}e.className=pop?'pop':'';e.innerHTML=h?`<div class="crin">${h}</div>`:'';e.hidden=!h}
function crToast(x,bad){let e=$('crtoast');if(!e){e=document.createElement('div');e.id='crtoast';e.setAttribute('role','status');document.body.appendChild(e)}const d=document.createElement('div');d.textContent=crTxt(x,220);if(bad)d.className='bad';e.appendChild(d);while(e.children.length>4)e.firstChild.remove();setTimeout(()=>d.remove(),bad?8000:5000)}
function crRing(){try{if(localStorage.getItem('crMute')!=='1'){snd(660,.14,'sine',.1);setTimeout(()=>snd(880,.22,'sine',.1),150)}}catch(e){}}
function crStatus(t,k){CRT.st=[t||'',k||''];const e=$('crst');if(e){e.textContent=t||'';e.className=k||''}
 if(CRT.lost&&k=='bad')setTimeout(crRetry,2500);
 if(CRT.on&&CRT.host&&k=='bad'){clearTimeout(CRT.rt);CRT.rt=setTimeout(()=>{if(CRT.on&&CRT.host&&!NET.code)netHost(crHostCb,CRT.name,0,CRT.code||R.onl.code)},15000)}crPill()}
const crSt=()=>`<p id="crst" class="${CRT.st[1]}" role="status">${crE(CRT.st[0])}</p>`;

// ---------- the start screen ----------
function crName(){const e=$('crn');if(e){CRT.name=crTxt(e.value,16).trim();try{localStorage.setItem('goName',CRT.name)}catch(x){}}if(!CRT.name){crToast('Type your name first.',1);if(e)e.focus();return false}return true}
async function crStart(msg,bad,code){CRT.st=['',''];let L=[];try{L=await crList()}catch(e){}if(CRT.on)return;closeModal();
 crOv(`<p>${crBtn('olSwitch()','Offline')}</p><h1>Online franchise</h1><p>One league, and everybody runs a team. Play your games when you like; the next day starts when everyone is done.</p>${msg?`<p class="crnote ${bad?'bad':''}">${crE(msg)}</p>`:''}
 <label>Your name <input id="crn" maxlength="16" value="${crE(CRT.name)}"></label><div class="crtwo"><div><h2>Join a friend</h2><label>Code <input id="crc" class="crcode" maxlength="4" autocomplete="off" value="${crE(code||'')}"></label>${crBtn('crJoinGo()','Join','go')}</div><div><h2>Make a league</h2><p>You are the host: the league is saved in this browser and is open while you have it open.</p>${crBtn('crNewUI()','New league','go')}</div></div>${crSt()}
 <h2>Your leagues</h2>${L.map(v=>`<div class="crsv"><b class="crcode">${crE(v.code)}</b><span>${crE(v.info.team)}, season ${v.info.season|0}<small>${v.info.who.length?'with '+crE(v.info.who.join(', ')):'nobody else yet'}</small></span>${crBtn(`crOpenGo('${crE(v.code)}')`,'Open','go')}${crBtn(`crDel('${crE(v.code)}')`,'Delete')}</div>`).join('')||'<p class="dim">None in this browser yet.</p>'}
 <p><label class="crfile">Open a backup file <input type="file" id="crf" accept=".json" onchange="crRestore(this)"></label></p>`);
 $('crc').onkeydown=e=>{if(e.key=='Enter')crJoinGo()}}
function crJoinGo(){if(!crName())return;const c=$('crc').value.trim().toUpperCase();if(!/^[A-Z0-9]{4}$/.test(c))return crToast('The code is 4 letters or numbers.',1);crJoin(c)}
async function crOpenGo(c){if(!crName())return;try{const v=await crDo(0,s=>s.get(crKey(c)));if(!v)throw Error('It is not in this browser.');crOv(`<h1>Opening your league...</h1>${crSt()}`);crOpen(v.data,c)}catch(e){crStart('That league could not be opened: '+(e&&e.message||e),1)}}
async function crDel(c){if(!confirm(`Delete league ${c} from this browser? This can't be undone.`))return;try{await crDo(1,s=>s.delete(crKey(c)))}catch(e){}crStart()}
function crNewUI(){if(!crName())return;crOv(`<p>${crBtn('crStart()','&larr; Back')}</p><h1>New league</h1><div class="crset"><label>${crS?'Halves':'Quarters'} <select id="crq">${[2,3,4,6,8].map(q=>`<option value="${q}" ${q==3?'selected':''}>${q} minutes</option>`).join('')}</select></label>
 <label>Season <select id="crl">${(crS?[[1,'19 matches'],[2,'38 matches']]:[[20,'20 games'],[30,'30 games'],[50,'50 games'],[82,'82 games']]).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label><label>Difficulty <select id="crd">${DIFFN.map((d,i)=>`<option value="${i}" ${i==1?'selected':''}>${d}</option>`).join('')}</select></label>${crBtn('crNewGo()','Next: pick your team','go')}</div>`)}
function crNewGo(){const q=+$('crq').value,l=+$('crl').value,d=+$('crd').value;crMake(crS?{rounds:l,hlen:q,diff:d,name:pick(CITIES)+' '+pick(SUFF)}:{slen:l,qlen:q,diff:d});
 crOv(`<p>${crBtn('crNewUI()','&larr; Back')}</p><h1>Pick your team</h1>${crGrid(R.t.map((t,i)=>({n:t.n,ab:t.ab,c:t.col,r:teamOvr(i),d:t.dv||0,by:''})),'crMineIs',1)}`)}
function crMineIs(i){crOv(`<h1>Opening your league...</h1>${crSt()}`);crBegin(i)}
const crCol=c=>/^#[0-9a-f]{3,8}$/i.test(c)?c:'#334155';
function crGrid(T,f,own){const one=(t,i)=>`<button ${t.by||!own&&i===0?'disabled':''} onclick="${f}(${i})"><i style="background:${crCol(t.c&&t.c[0])};border-color:${crCol(t.c&&t.c[1])}">${crE(t.ab)}</i><b>${crE(t.n)}</b><small>${t.by?crE(t.by)+' has it':'team '+(t.r|0)}</small></button>`,g=d=>`<div class="crg">${T.map((t,i)=>(t.d||0)===d||d<0?one(t,i):'').join('')}</div>`;
 return T.some(t=>t.d==2)?`<h2>Division 1</h2>${g(1)}<h2>Division 2</h2>${g(2)}`:g(-1)}
function crPickUI(L){L=golClean2(L);crOv(`<p>${crBtn("netLeave();crStart()",'&larr; Leave')}</p><h1>${crE(L.host)}'s league</h1><p>Season ${L.s|0}. Pick a team nobody runs.</p>${crGrid(L.T||[],'crTake1')}${crSt()}`)}
const golClean2=o=>JSON.parse(JSON.stringify(o));
function crTake1(i){netSend({t:'take',i});crStatus('Getting your team ready...')}
function crOpened(){CRT.st=['',''];crOv('');crSaveNow();try{history.replaceState(null,'',crHref({host:CRT.code}))}catch(e){}crHome();crCheck();crPill();
 if(crKs().length<2)crOv(`<h1>Your league is open</h1><p>Friends open Online franchise in ${crS?'Pitch Lab':'Hardwood Lab'}, type this code and pick a team.</p><p class="crbig">${crE(CRT.code)}</p><div class="row">${crBtn('crCopy()','Copy invite link','go')}${crBtn("crOv('')",'Go to my team')}</div><p class="dim">They can join any time while you have the league open.</p>`,1)}
function crCopy(){const u=crHref({join:CRT.code}),a=()=>prompt('Invite link',u);try{navigator.clipboard.writeText(u).then(()=>crToast('Invite link copied.'),a)}catch(e){a()}}

// ---------- on the game's pages ----------
let crMinePrev=0;
const crMyTurn=()=>CRT.on&&!CRT.live&&!CRT.fr&&crWait().includes(CRT.me);
function crPill(){let e=$('crpill');if(!e){e=document.createElement('button');e.id='crpill';e.onclick=()=>{if(CRT.on&&!G)crUI()};document.body.appendChild(e)}e.hidden=!CRT.on||!!G||!!CRT.fr;if(!CRT.on)return;
 const w=crWait(),me=crMyTurn();e.className=CRT.lost?'bad':me?'me':'';e.textContent=CRT.lost?'Getting back in...':`${CRT.code} · ${me?'your turn':w.length?'waiting for '+w.filter(k=>k!==CRT.me).map(crNm).join(' and '):'...'}`;
 document.title=(me?'● Your turn · ':'')+(crS?'Pitch Lab':'Hardwood Lab')+' league';if(me&&!crMinePrev&&document.hidden)crRing();crMinePrev=me}
// draw the page people are on again, unless they are busy with something on it
function crPaint(){crPill();if(!CRT.on||CRT.ctx||G||CRT.fr||!$('modal').hidden||!R)return;const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.id!='crsayi')return;
 const y=scrollY,t=a&&a.id=='crsayi'?a.value:null;try{if(PAGE=='onl')crUI();else if(PAGE=='off')offUI();else if((PAGE=='fa'||PAGE=='draft')&&!R.stage)homeUI();else{const n=NAV.find(n=>n[0]==PAGE);if(n)(0,eval)(n[2]);else homeUI()}}catch(e){console.error(e)}scrollTo(0,y);if(t!=null&&$('crsayi')){$('crsayi').value=t;$('crsayi').focus()}}
let crPT=null;const crPaintSoon=()=>{if(!crPT)crPT=setTimeout(()=>{crPT=null;crPaint()},200)};
const crHome=()=>{try{R.stage?offUI():homeUI()}catch(e){console.error(e)}crPill()};
NAV.splice(1,0,['onl','Online league','crUI()']);{const f=navOK;navOK=function(k){if(k=='onl')return!!CRT.on;if(CRT.on&&['slots','edit','mc','acad','undo'].includes(k))return false;return f(k)}}
function crWaitTxt(){const w=crWait().filter(k=>k!==CRT.me);return w.length?`Waiting for ${w.map(k=>crE(crNm(k))).join(' and ')}.`:'Everybody is done.'}
// "Play the game" once you are done, or against a friend
function crFix(){if(!CRT.on||CRT.ctx||!R.onl)return;const m=document.querySelector('#ui .main');if(!m)return;const O=R.onl,k=CRT.me,done=crDone(k),t=O.to[k];
 const q=f=>[...m.querySelectorAll('button')].filter(b=>(b.getAttribute('onclick')||'').startsWith(f));
 if(R.stage=='draft'){q('autoDraft').forEach(b=>{b.textContent=O.ad[k]?'Stop auto-drafting':'Auto-draft for me'});q('cpuDraft').forEach(b=>{const w=crWait()[0];b.outerHTML=`<b>${w!=null?crE(crNm(w))+' is picking.':'...'}</b>`});return}
 const g=!R.stage&&crGame(0),o=g?crV(g[0]===0?g[1]:g[0]):-1,rows=new Set(['playGame','simGameUI','poDayUI','cupPlay','resignDone','renewDone','faDay','windowDay'].flatMap(f=>q(f).map(b=>b.closest('.row')||b.parentNode)));
 rows.forEach(r=>{if(done){r.innerHTML=`<p class="crw"><b>You're done.</b> ${crWaitTxt()} ${t?crBtn('crStop()','Stop simming ahead','xs'):''}</p>`;return}if(crHum(o)&&g)r.insertAdjacentHTML('afterend',`<p class="crw">${crE(O.seats[o].n)} runs that team. ${O.seats[o].on?'Press Play when you are both here.':'They are not here right now.'} Simming counts only when both of you sim.</p>`)});
 q('faFinish').concat(q('winFinish')).forEach(b=>{b.textContent=t?'Finishing...':'Finish: I\'m done signing'});q('simDaysUI(999)').forEach(b=>{if(t)b.disabled=true});
 if(PAGE=='home'){const h=m.querySelector('.head');if(h)h.insertAdjacentHTML('afterend',crOffHTML()+crLiveHTML())}}
const crStop=()=>{crAsk({t:'stop'});if(!CRT.host){delete CRT.C.onl.to[CRT.me];CRT.dirty=1;crTake()}crPaint()};
{const f=shell;shell=function(...a){const r=f.apply(this,a);try{crFix()}catch(e){console.error(e)}return r}}
// homeUI adds its cards after shell(): the waiting text once more on those
{const f=homeUI;homeUI=function(...a){const r=f.apply(this,a);if(CRT.on)document.querySelectorAll('#ui .main .card').forEach(c=>{if(c.querySelector('[onclick^="tutStart"]'))c.remove()});if(CRT.on&&!CRT.ctx&&crS&&R.onl.cp)try{const m=document.querySelector('#ui .main'),b=m&&[...m.querySelectorAll('button')].find(b=>/^cupPlay/.test(b.getAttribute('onclick')||''));if(b&&!m.querySelector('.crw'))crFixCup(b.closest('.row'))}catch(e){}return r}}
function crFixCup(r){const g=crGame(0);if(!g)return;const o=crV(g[0]===0?g[1]:g[0]);if(crDone(CRT.me))r.innerHTML=`<p class="crw"><b>You're done.</b> ${crWaitTxt()}</p>`;else if(crHum(o))r.insertAdjacentHTML('afterend',`<p class="crw">${crE(R.onl.seats[o].n)} runs that team. Press Play when you are both here.</p>`)}

// trades with a friend are offers. Basketball: the trade page. Soccer: a bid for one player (his page, or the market)
if(!crS){const f=tradeUI;tradeUI=function(...a){const r=f.apply(this,a);if(!CRT.on||CRT.ctx||!crHum(crV(TR.t)))return r;const c=[...document.querySelectorAll('#mainpg .card')].pop(),s=R.onl.seats[crV(TR.t)];if(c)c.innerHTML=`<p><b>${crE(s.n)}</b> runs this team, so it's up to them. Pick the players for both sides and send it.</p>${crBtn('crSend()','Send the offer','big')}`;return r}}
function crSend(){const own=(L,t)=>L.filter(id=>R.pl.some(p=>p.id===id&&p.tid===t));crMine();crAsk({t:'off',b:crV(TR.t),give:own(TR.give,0),get:own(TR.get,TR.t),ctr:CRT.ctr||0});CRT.ctr=0;TR={t:TR.t,give:[],get:[]};tradeUI()}
if(typeof doTrade=='function'){const f=doTrade;doTrade=function(...a){return CRT.on&&!CRT.ctx&&crHum(crV(TR.t))?crSend():f.apply(this,a)}}
if(typeof buyUI=='function'){const f=buyUI;buyUI=function(id){const p=R.pl.find(q=>q.id===id),k=p&&p.tid>0?crV(p.tid):-1;if(!CRT.on||!crHum(k))return f(id);
 const v=prompt(`${crTxt(R.onl.seats[k].n)} runs ${R.t[p.tid].n}. How many millions do you offer for ${p.n}? (value ${money(valueOf(p))}, you have ${money(R.cash)})`,valueOf(p));if(v==null)return;const n=+String(v).replace(',','.');if(!(n>0)||n>R.cash)return crToast('That is not an amount you can pay.',1);crMine();crAsk({t:'off',b:k,give:[],get:[id],fee:n})}}
const crMineOff=()=>R.onl.off.filter(o=>o.a===CRT.me||o.b===CRT.me);
function crOffHTML(){const nm=L=>L.map(id=>{const p=R.pl.find(q=>q.id===id);return p?`${plink(p)} (${p.pos}, ${ovr(p)}, age ${p.age}, ${money(p.sal)})`:'?'}).join(', ');
 return crMineOff().map(o=>{const a=o.a===CRT.me,x=R.onl.seats[a?o.b:o.a];return`<div class="card hot croff"><h3>${a?`Your offer to ${crE(x.n)}`:`Offer from ${crE(x.n)}`}</h3><p>You get: ${[nm(a?o.get:o.give),o.fee&&!a?money(o.fee):''].filter(Boolean).join(' and ')||'nothing'}<br>You give: ${[nm(a?o.give:o.get),o.fee&&a?money(o.fee):''].filter(Boolean).join(' and ')||'nothing'}</p><div class="row">${a?crBtn(`crAns(${o.id},0)`,'Take it back'):crBtn(`crAns(${o.id},1)`,'Accept','big')+crBtn(`crAns(${o.id},0)`,'No thanks')+(crS?'':crBtn(`crCtr(${o.id})`,'Counteroffer'))}</div></div>`}).join('')}
const crAns=(id,v)=>{crMine();crAsk({t:'ans',id,v})};
function crCtr(id){const o=R.onl.off.find(x=>x.id===id);if(!o)return;CRT.ctr=id;TR={t:crV(o.a),give:o.get.slice(),get:o.give.slice()};tradeUI();crToast('Change it, then send it. It takes the place of their offer.')}
const crLiveHTML=()=>R.onl.lv.filter(v=>v.c&&v.a!==CRT.me&&v.b!==CRT.me).map(v=>`<div class="card"><h3>Live</h3><p>${crE(R.onl.seats[v.a].n)} vs ${crE(R.onl.seats[v.b].n)}</p>${crBtn(`crLook('${v.c}')`,'Watch','big')}</div>`).join('');
function crLook(c){const v=R.onl.lv.find(x=>x.c===c);if(v)crFrame({role:'watch',c,vs:`${R.onl.seats[v.a].n} vs ${R.onl.seats[v.b].n}`})}

// ---------- the league page ----------
function crNow(k){const s=R.onl.seats[k];return!s.on&&!s.auto?'away':s.live?'playing':R.stage=='draft'?(crWait()[0]===k?'<b class="w">picking</b>':R.onl.ad[k]?'auto-drafting':'drafting'):crDone(k)?(R.onl.to[k]?'simming ahead':s.auto?'on auto':'done'):'<b>still has to '+(R.stage?'finish':'play')+'</b>'}
function crUI(){if(!CRT.on)return;PAGE='onl';const O=R.onl,H=CRT.host,w=crWait(),where=R.stage?({draft:'the draft',resign:'contracts',renew:'contracts',fa:'free agency',window:'the transfer window'})[R.stage]:R.po?'the playoffs':O.cp?'cup day':`day ${R.day+1} of ${R.sched.length}`;
 const rows=crKs().map(k=>{const s=O.seats[k],me=k===CRT.me;return`<tr class="${me?'me':''}"><td><b>${crE(s.n)}</b>${me?' (you)':k===0?' (host)':''}</td><td>${tlink(crV(k))}</td><td>${rec(crV(k))}</td><td>${crNow(k)}</td><td class="crb">${me?'':[w.includes(k)&&s.on?crBtn(`crAsk({t:'nudge',k:${k}});crToast('Nudged.')`,'Nudge','xs'):'',H&&w.includes(k)&&!s.live?crBtn(`crAsk({t:'force',k:${k}})`,R.stage=='draft'?'Auto-draft for them':R.stage?'Move on without them':'Sim their game','xs'):'',H?crBtn(`crAsk({t:'auto',k:${k},v:${s.auto?0:1}})`,s.auto?'Stop auto':'Auto','xs'):'',H?crBtn(`if(confirm('Remove them from the league? The computer takes over their team.'))crAsk({t:'kick',k:${k}})`,'Remove','xs'):''].join('')}</td></tr>`}).join('');
 shell(`<div class="head"><h1>Online league</h1><p>Season ${R.season}, ${where}. ${w.length?`Waiting for ${w.map(k=>crE(crNm(k))).join(' and ')}.`:''}</p><div class="row"><b class="crcode">${crE(CRT.code)}</b>${crBtn('crCopy()','Copy invite link')}</div></div>
 <div class="card"><div class="tw"><table class="t"><tr><th>Player</th><th>Team</th><th>Record</th><th>Now</th><th></th></tr>${rows}</table></div>${H?`<label class="crck"><input type="checkbox" ${O.away?'checked':''} onchange="crAsk({t:'away',v:this.checked?1:0})"> Don't wait for people who are away: the computer sims for them</label>`:''}</div>${crOffHTML()}${crLiveHTML()}
 <div class="card"><h3>Chat</h3><div id="crchat">${O.chat.slice(-30).map(c=>c[0]?`<p><b>${crE(c[0])}</b> ${crE(c[1])}</p>`:`<p class="dim">${crE(c[1])}</p>`).join('')||'<p class="dim">Nothing yet.</p>'}</div><div class="row">${['👏','😂','🔥','😮','GG','Hurry up!'].map(x=>crBtn(`crSpeak('${x}')`,x,'xs')).join('')}</div><form class="row" onsubmit="crSpeak($('crsayi').value);$('crsayi').value='';return false"><input id="crsayi" maxlength="160" placeholder="Say something" aria-label="Say something"><button>Send</button></form></div>
 <div class="cols"><div class="card"><h3>Head to head</h3>${crH2H()}</div><div class="card"><h3>Champions</h3>${O.titles.slice().reverse().map(t=>`<p>Season ${t.s|0}: <b>${crE(t.t)}</b>${t.n?` (${crE(t.n)})`:''}</p>`).join('')||'<p class="dim">Finish a season first.</p>'}</div></div>
 <div class="card"><h3>More</h3><label class="crck"><input type="checkbox" ${(()=>{try{return localStorage.getItem('crMute')!=='1'}catch(e){return 1}})()?'checked':''} onchange="try{localStorage.setItem('crMute',this.checked?'0':'1')}catch(e){}"> Play a sound when it's my turn</label><p class="small">Everybody plays or sims their own game, and the next day starts when all are done. If two of you play each other, you play it live together. The league is saved in the host's browser${H?'':`, and is open while ${crE(O.seats[0].n)} has it open`}.</p><div class="row">${H?crBtn('crBackup()','Download a backup')+crBtn('crClose()','Save and close the league'):crBtn('crBye()','Leave for now')}</div>${H?'<p class="small">A backup also hands the league over: whoever opens the file is the host and says which team is theirs.</p>':''}</div>`);const c=$('crchat');if(c)c.scrollTop=c.scrollHeight}
const crSpeak=x=>{x=String(x).trim();if(x){crAsk({t:'say',x});if(!CRT.host){CRT.C.onl.chat.push([CRT.name,x,0]);CRT.dirty=1;crTake();crPaint()}}};
function crH2H(){const m={};R.onl.log.forEach(g=>{const[x,y]=[g.a,g.b].sort(),k=x+'\n'+y,o=m[k]=m[k]||{x,y,w:[0,0,0],l:[]},d=g.sc[0]-g.sc[1],w=d>0?g.a:d<0?g.b:null;o.w[w==null?2:w===x?0:1]++;o.l.push(g.a===x?g.sc.join('-'):g.sc[1]+'-'+g.sc[0])});const L=Object.values(m);
 return L.length?`<table class="t">${L.map(o=>`<tr><td><b>${crE(o.x)}</b> vs <b>${crE(o.y)}</b></td><td>${o.w[0]}-${o.w[1]}${o.w[2]?'-'+o.w[2]:''}</td><td><small>${crE(o.l.slice(-4).join(', '))}</small></td></tr>`).join('')}</table>`:'<p class="dim">Nobody has met yet.</p>'}
function crBackup(){const s=JSON.stringify({kind:'court-league',v:1,sport:GOL_SPORT,code:CRT.code,R}),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'application/json'}));a.download=`${GOL_SPORT}-league-${CRT.code}-season-${R.season}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
async function crRestore(e){const f=e.files[0];e.value='';if(!f||!crName())return;try{const o=JSON.parse(await f.text());if(o.kind!='court-league'||!o.R||!o.R.onl||!Array.isArray(o.R.pl))throw Error('That is not a league backup.');if(o.sport!==GOL_SPORT)throw Error('That is a backup from the other game.');if(!/^[A-Z0-9]{4}$/.test(o.code))throw Error('The code is missing.');
  if(await crDo(0,s=>s.get(crKey(o.code)))&&!confirm(`League ${o.code} is already in this browser. Replace it with the backup?`))return;
  R=o.R;CRT.bk=o.code;const S=R.onl.seats;crOv(`<h1>Which team is yours?</h1><div class="crset">${Object.keys(S).map(k=>crBtn(`crRestoreGo(${k|0})`,`${crE(S[k].n)}: ${crE(R.t[k|0].n)}`,'go')).join('')}</div>`)}catch(x){R=null;crStart('The backup could not be opened: '+(x&&x.message||x),1)}}
function crRestoreGo(k){const c=CRT.bk;crRoot(k);R.onlh.res={};R.onl.off=[];crOv(`<h1>Opening your league...</h1>${crSt()}`);crUp();CRT.code=c;netHost(crHostCb,CRT.name,0,c)}
// to: where next (the start screen if left out)
async function crClose(to){await crSaveNow();netSend({t:'bye'});setTimeout(()=>location.href=to||crHref({}),200)}
function crBye(to){netSend({t:'bye'});setTimeout(()=>location.href=to||crHref({}),200)}
// the Offline button (olSwitch in ../courtlink.js) while a league is open
function crOffline(){const u=new URL(`../${GOL_SPORT}/index.html`,document.baseURI).href;
 if(!confirm(CRT.host?'Go offline? The league is saved and closes for everybody until you open it again.':'Go offline? You leave the league for now. Come back any time with the same code.'))return;
 CRT.host?crClose(u):crBye(u)}
addEventListener('beforeunload',e=>{if(CRT.on&&(CRT.live||CRT.fr))e.preventDefault()});addEventListener('pagehide',()=>{if(CRT.host)crSaveNow()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)crPill()});

// ---------- starting up ----------
{try{CRT.name=localStorage.getItem('goName')||'';CRT.tok=localStorage.getItem('crTok')||''}catch(e){}if(!/^[A-Za-z0-9]{8,24}$/.test(CRT.tok)){CRT.tok=Array.from({length:16},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join('');try{localStorage.setItem('crTok',CRT.tok)}catch(e){}}
 const q=new URLSearchParams(location.search),ok=c=>/^[A-Z0-9]{4}$/.test(c||'')?c:'',j=ok((q.get('join')||'').toUpperCase()),h=ok((q.get('host')||'').toUpperCase());crOv('<h1>Online franchise</h1>');
 addEventListener('load',()=>{if(h&&CRT.name)crDo(0,s=>s.get(crKey(h))).then(v=>{if(!v)return crStart();crOv(`<h1>Opening your league...</h1>${crSt()}`);crOpen(v.data,h)},()=>crStart());else crStart('',0,j)})}
