'use strict';
// Gridiron Lab, Online franchise, part 5: running the league and keeping it lively (online/franchise.html, after onf.js).
//
//   Time limits and pushes    a clock for weeks and draft picks (R.onf.tm), the host's "do it for them", nudges
//   Alerts                    a sound, the tab's title and (if you allow it) a notification when it is your turn
//   Backups and moving        the league as a file, opening one, and handing the league to another player's computer
//   Watching                  anybody in the league can watch two others play (match.js, role 'watch')
//   Chat                      R.ochat, the last ONF_CHATN lines, with the league's own headlines in between
//   Rivals and trophies       R.ohist: head-to-head records and how everybody's seasons ended
//
// Messages: ONF.rx[type](team, m) runs on the host (return 0 if the league did not change), ONF.gx[type](m) on the page a
// message was sent to. onf-sync.js explains the rest.
const ONF_WKT=[[0,'No limit'],[10,'10 minutes'],[20,'20 minutes'],[30,'30 minutes'],[60,'1 hour'],[120,'2 hours']],ONF_PKT=[[0,'No limit'],[30,'30 seconds'],[60,'1 minute'],[120,'2 minutes'],[300,'5 minutes']];
const onfT=n=>n>=3600?`${n/3600|0}:${String((n%3600)/60|0).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`:`${n/60|0}:${String(n%60).padStart(2,'0')}`;
const onfDraftish=()=>R.stage=='draft'||R.stage=='fan';

// ---------- time limits (the host's clock; everybody else gets the time left) ----------
// what is being timed right now: a draft pick, or the league's current step (a week, re-signing, a day of free agency)
function onfClockKey(){if(R.stage=='fan')return R.onf.fan.on?'fan'+R.onf.fan.i:'';if(R.stage=='draft')return R.dr?'dr'+R.season+'.'+R.dr.cur:'';return R.stage?R.stage+R.season+(R.stage=='fa'?R.fa.day:''):onfKey()}
function onfClock(){
 if(!onfHost()||!R.onf)return;const tm=R.onf.tm||{},k=onfClockKey(),lim=onfDraftish()?(tm.pk|0)*1000:(tm.wk|0)*60000,on=k&&lim&&onfHumans().length>1&&onfWaitL().length,c=ONF.ck||{};
 if(!on){if(c.k){ONF.ck=null;onfClockSay()}return}
 if(c.k!==k||c.lim!==lim){ONF.ck={k,lim,end:Date.now()+lim};onfClockSay();return}
 if(!c.w&&c.end-Date.now()<Math.min(60000,lim/3)){c.w=1;onfWaitL().forEach(x=>onfTell(x,{t:'note',x:onfDraftish()?'Pick soon: the clock is running out.':'Almost out of time: finish up, or the computer does it for you.',bad:1,ring:1}))}
 if(Date.now()<c.end)return;
 // time is up. Somebody in the middle of a game may finish it
 const busy=x=>{const h=(R.onf.hh||[]).find(q=>q.a===x||q.b===x);return!R.stage&&(R.onf.seats[x].pl||(h&&h.run!=null))},l=onfWaitL().filter(x=>!busy(x));
 if(l.length){l.forEach(x=>onfForce(x,1));if(!onfDraftish()&&ONF.post)ONF.post(`Time is up: the computer did it for ${onfWho0(l)}.`);onfCheck();if(ONF.ck&&ONF.ck.k===onfClockKey())ONF.ck.end=Date.now()+(onfDraftish()?lim:20000)}}
const onfWho0=l=>l.map(onfNm).join(', ').replace(/, ([^,]*)$/,' and $1');
function onfClockSay(id){const c=ONF.ck,m={t:'clk',ms:c?Math.max(0,c.end-Date.now()):-1};if(id)return netSend(m,id);onfAll(m)}
ONF.gx.clk=m=>{ONF.dl=m.ms>=0?Date.now()+Math.min(m.ms,864e5):0;onfClockDraw()};
{const f=onfFull;onfFull=function(g,w){f(g,w);const x=onfGuest(g.k);if(x)onfClockSay(x[0])}}
const onfLeft=()=>ONF.dl?Math.max(0,Math.ceil((ONF.dl-Date.now())/1000)):0;
function onfClockDraw(){const s=ONF.dl?onfT(onfLeft()):'';document.querySelectorAll('.onfclk').forEach(e=>{if(e.textContent!==s){e.textContent=s;e.classList.toggle('low',!!s&&onfLeft()<=20)}})}
setInterval(()=>{try{onfClock();onfClockDraw()}catch(e){console.error(e)}},500);
{const f=onfPill;onfPill=function(...a){const r=f.apply(this,a),e=$('onfpill');if(e&&!e.hidden&&!ONF.lost&&!ONF.shut){e.insertAdjacentHTML('beforeend',' <i class="onfclk"></i>');onfClockDraw()}return r}}

// ---------- doing it for somebody (the host, or the clock) ----------
const onfForceN=()=>!R.stage?'Sim their game':onfDraftish()?'Pick for them':R.stage=='resign'?'Finish for them':'Move them on';
function onfForce(k,quiet){
 const s=R.onf.seats[k];if(!s||!onfWaitL().includes(k))return;
 if(!R.stage){const m=onfMatch(k);if(!m||onfRec(m))return;const o=onfOpp(m,k);if(onfHum(o))onfStop(k,'The game was simmed.');onfSim(k);
  [k,o].forEach(x=>{if(onfHum(x))onfTell(x,{t:'skip',x:quiet?'Time ran out: your game was simmed.':'The host simmed your game.'})});return}
 if(R.stage=='fan')onfFanPick(k,onfFanBest(k));
 else if(R.stage=='draft'){const p=cpuDraftPick(k);if(p)onfDrafted(k,p)}
 else if(R.stage=='resign')s.rdy=1;
 else if(R.stage=='fa')s.fa=Math.max(R.fa.day+1,...onfHumans().map(x=>R.onf.seats[x].fa||0));
 onfTell(k,{t:'note',x:onfDraftish()?'The computer picked for you.':'You were moved on: the others are ready.',bad:1})}
function onfForceGo(k){if(R.stage||confirm(`Sim ${onfNm(k)}'s game this week?`)){onfForce(k);onfCheck();onfUI()}}
// the game was simmed while somebody was playing it
ONF.gx.skip=m=>{if(G&&G.live&&!G.prac&&!G.chal){G.live=0;G.phase='over';lobby()}onfToast(onfTxt(String(m.x||'')),1)};
// anybody can nudge the ones everybody waits for (one nudge every 15 seconds)
ONF.rx.nudge=(k,m)=>{const t=m.k|0,n=ONF.ng=ONF.ng||{};if(!onfHum(t)||t===k||!onfWaitL().includes(t)||Date.now()-(n[k]||0)<15000)return 0;n[k]=Date.now();
 onfTell(t,{t:'note',x:`${onfNm(k)} nudges you: everybody is waiting for you!`,go:'home',ring:1});onfTell(k,{t:'note',x:`You nudged ${onfNm(t)}.`});return 0};
const onfNudge=k=>onfSend({t:'nudge',k:onfSw(k,ONF.me)});
function onfTm(k,v){R.onf.tm=R.onf.tm||{};R.onf.tm[k]=v|0;ONF.ck=null;save();onfFlush();onfUI()}

// ---------- alerts ----------
const ONAL={s:1,n:0,k:'',t0:document.title,q:''};
try{Object.assign(ONAL,JSON.parse(localStorage.getItem('onfAl')||'{}'))}catch(e){}
function onfAlSet(k,v){ONAL[k]=v?1:0;try{localStorage.setItem('onfAl',JSON.stringify({s:ONAL.s,n:ONAL.n}))}catch(e){}}
async function onfAlNote(on){if(on){let p='denied';try{p=await Notification.requestPermission()}catch(e){}if(p!='granted'){on=0;onfToast('Your browser blocks notifications for this page.',1)}}onfAlSet('n',on);onfUI()}
function onfBeep(){if(!ONAL.s)return;try{const C=ONAL.c=ONAL.c||new(window.AudioContext||window.webkitAudioContext)();if(C.state=='suspended')C.resume();const t=C.currentTime;[660,880].forEach((f,i)=>{const o=C.createOscillator(),g=C.createGain();o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(.0001,t+i*.14);g.gain.exponentialRampToValueAtTime(.16,t+i*.14+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.14+.3);o.connect(g).connect(C.destination);o.start(t+i*.14);o.stop(t+i*.14+.32)})}catch(e){}}
addEventListener('pointerdown',()=>{try{if(ONAL.c&&ONAL.c.state=='suspended')ONAL.c.resume()}catch(e){}},true);
function onfAlert(t){
 onfBeep();if(!document.hidden)return;ONAL.q=t;
 if(ONAL.n&&typeof Notification!='undefined'&&Notification.permission=='granted'){const o={body:t,icon:'icon-192.png',tag:'onf'};
  try{new Notification('Online franchise',o)}catch(e){try{navigator.serviceWorker.getRegistration().then(r=>r&&r.showNotification('Online franchise',o)).catch(()=>{})}catch(x){}}}}   // (phones only allow the second way)
setInterval(()=>{if(!document.hidden)ONAL.q='';const t=ONAL.q&&(Date.now()/1000|0)%2?'● '+ONAL.q:ONAL.t0;if(document.title!==t)document.title=t},1000);
{const f=onfToast;onfToast=function(t,bad,go,ring){f(t,bad,go);if(t&&(go||ring))onfAlert(t)}}
{const f=onfGot;onfGot=function(m){if(m&&m.t=='note')return onfToast(onfTxt(String(m.x||'')),m.bad,m.go,m.ring);return f(m)}}
// is it my turn now? (a pick of mine, or I am the last one everybody waits for)
function onfTurn(){
 if(!ONF.on||(G&&G.live)||ONF.fr)return;const w=onfWaitL(),me=w.includes(0),k=me&&(onfDraftish()||(w.length==1&&onfHumans().length>1))?onfDraftish()?'pick'+onfDraftNo():(R.stage||onfKey())+(R.fa?R.fa.day:''):'';
 if(k&&k!==ONAL.k)onfAlert(onfDraftish()?'You are on the clock.':'Everybody is waiting for you.');ONAL.k=k}
const onfDraftNo=()=>R.stage=='fan'?R.onf.fan.i:R.dr?R.dr.cur:0;
{const f=onfPill;onfPill=function(...a){const r=f.apply(this,a);try{onfTurn()}catch(e){}return r}}

// ---------- the league as a file ----------
const onfInfo=(R,who)=>{const T=R.lg.t[0];return{name:T.n,team:T.n,season:R.season,rec:`${T.w}-${T.l}${T.t?'-'+T.t:''}`,who}};
const onfWhoOf=R=>Object.keys(R.onf.seats).filter(k=>+k).map(k=>R.onf.seats[k].n);
function onfBackup(){onfFlush();const u=URL.createObjectURL(new Blob([JSON.stringify({gridiron:'online-league',v:1,code:ONF.code,when:Date.now(),save:R})],{type:'application/json'})),a=document.createElement('a');
 a.href=u;a.download=`gridiron-league-${ONF.code}-season-${R.season}${R.stage?'-'+R.stage:'-week-'+(R.lg.wk+1)}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);onfToast('Backup saved to your downloads.')}
// a file or a handed-over league -> this computer's online saves. Text in it is cleaned like everything from other people.
async function onfKeep(code,S,ask){
 S=onfClean(S);code=String(code||'').toUpperCase();
 if(!/^[A-Z0-9]{4}$/.test(code)||!S||!Array.isArray(S.pl)||!S.lg||!Array.isArray(S.lg.t)||S.lg.t.length!=32||!S.onf||!S.onf.seats||!S.onf.seats[0]||!S.onfh)throw new Error('that is not a league file');
 S.onf.code=code;S.saved=Date.now();const old=await mlGet(onfSaveKey(code)).catch(()=>null);
 if(ask&&old&&old.data&&!confirm(`League ${code} is already on this computer (${old.info?`season ${old.info.season}, ${old.info.rec}`:'saved'}). Replace it with season ${S.season} from the file?`))return false;
 await mlPut(onfSaveKey(code),{data:JSON.stringify(S),when:S.saved,code,info:onfInfo(S,onfWhoOf(S))});return true}
async function onfFile(inp){const f=inp.files&&inp.files[0];if(!f)return;inp.value='';
 try{const o=JSON.parse(await f.text());if(o.gridiron!='online-league')throw new Error('that is not a league file');if(await onfKeep(o.code,o.save,1))onfStart(`League ${String(o.code).replace(/[^A-Z0-9]/g,'')} is ready. Press Open to start it.`)}
 catch(e){onfStart('Could not open that file: '+(e&&e.message||e),1)}}
async function onfStartMore(){const b=$('onfst');if(!b||$('onffile')||!$('onfcd'))return;b.insertAdjacentHTML('beforebegin','<p><button onclick="$(\'onffile\').click()">Open a backup file</button><input id="onffile" type="file" accept=".json,application/json" onchange="onfFile(this)" hidden></p>');
 // leagues that were handed to somebody else: this copy is only a spare
 try{for(const x of await olList())if(x.info.moved)document.querySelectorAll('#onfov td.onfcode').forEach(e=>{if(e.textContent==x.code)e.parentElement.querySelector('.small').textContent=`old copy: ${x.info.moved} hosts it now`})}catch(e){}}
{const f=onfStart;onfStart=async function(...a){const r=await f.apply(this,a);onfStartMore();return r}}
{let n=0;const t=setInterval(()=>{onfStartMore();if($('onffile')||ONF.on||++n>150)clearInterval(t)},200)}   // (the first start screen may be drawn before this file loads, or, on a slow computer, a good while after)
{const f=onfOpenSave;onfOpenSave=async function(code){try{const v=await mlGet(onfSaveKey(code));if(v&&v.info&&v.info.moved&&!confirm(`${v.info.moved} hosts this league now, so this copy is out of date. Open it anyway?`))return onfStart()}catch(e){}return f(code)}}

// ---------- handing the league to another player's computer ----------
// The league is written in the host's team numbers. The new host's team has to become team 0, so everybody's numbers
// change: the league swaps 0 and k. One person's own things are in their own view's numbers: the old and new host's stay
// right as they are, everybody else's (seat j) have j and k swapped.
function onfPrivSw(o,a,b){if(!o)return o;const s=t=>t===a?b:t===b?a:t,ks=x=>{if(!x)return x;const r={};for(const q in x)r[s(+q)]=x[q];return r};
 if(o.riv)o.riv=ks(o.riv);(o.offers||[]).forEach(x=>{x.t=s(x.t)});(o._res||[]).forEach(x=>{x.o=s(x.o)});(o.box||[]).forEach(x=>{x.o=s(x.o)});
 if(o.prk)['cur','prev'].forEach(q=>{if(Array.isArray(o.prk[q]))o.prk[q]=o.prk[q].map(s)});return o}
function onfMoved(k){   // the whole save, as the player of team k would have it as the host
 const keep=R,S=onfClone(R);try{R=S;const h=S.onfh,mine=onfPrivTake(),p=h.priv[k]||{};
  onfSwapAll(k);delete h.tok[k];h.tok[k]=ONF.tok;
  Object.keys(h.priv).forEach(j=>{if(+j!==k)onfPrivSw(h.priv[j],+j,k)});h.priv[k]=mine;onfPrivPut(p);
  for(const t in h.gone){const g=h.gone[t];if(g.k===k)delete h.gone[t];else onfPrivSw(g.priv,g.k,k)}
  (h.snap||[]).forEach(x=>{['a','b','run'].forEach(q=>{x[q]=onfSw(x[q],k)})});h.snap=(h.snap||[]).filter(x=>x.run&&x.run!==k);   // (the games themselves are in the runner's numbers: keep the ones that still fit)
  R.onf.gs=(R.onf.gs||[]).filter(g=>onfPair(h.snap,g.a,g.b));R.onf.hh=[];return S}finally{R=keep}}
function onfGive(k){const g=onfGuest(k);if(!g)return onfToast('They have to be online for that.',1);if((R.onf.hh||[]).some(h=>h.run!=null)||G&&G.live)return onfToast('Finish the games that are being played first.',1);
 if(!confirm(`Hand the league to ${onfNm(k)}? It moves to their computer and they become the host. Your team stays yours. Everybody reconnects by itself, with the same code.`))return;ONF.giv=k;netSend({t:'handq',n:onfNm(0)},g[0]);onfToast(`Asking ${onfNm(k)}...`)}
ONF.gx.handq=m=>{if(ONF.host)return;const live=G&&G.live;netSend({t:'handa',v:!live&&confirm(`${onfTxt(String(m.n||'The host'))} wants to hand the league to you. It is then saved on this computer, and it is open while you have it open. Take it?`)?1:0})};
ONF.rx.handa=(k,m)=>{if(ONF.giv!==k)return 0;const g=onfGuest(k);if(!m.v||!g){ONF.giv=0;onfToast(`${onfNm(k)} doesn't want to host right now.`,1);return 0}
 onfFlush();netSend({t:'hand',code:ONF.code,S:onfMoved(k)},g[0]);return 0};
ONF.gx.hand=async m=>{if(ONF.host||m.code!==ONF.code)return;try{await onfKeep(m.code,m.S);ONF.closing=1;netSend({t:'handok'});onfOv(`<h1>You are the host now</h1><p>Opening the league on this computer...</p>${onfSt()}`);setTimeout(()=>{ONF.on=0;location.href=onfHref({host:ONF.code})},2500)}catch(e){ONF.closing=0;onfToast('Could not take the league: '+(e&&e.message||e),1);netSend({t:'handa',v:0})}};
ONF.rx.handok=k=>{if(ONF.giv!==k)return 0;const n=onfNm(k),code=ONF.code;ONF.closing=1;clearTimeout(onfSaveT);
 (async()=>{try{const v=await mlGet(onfSaveKey(code));if(v){v.info=v.info||{};v.info.moved=n;await mlPut(onfSaveKey(code),v)}sessionStorage.removeItem('onfHand')}catch(e){}
  ONF.on=0;netLeave();location.href=onfHref({join:code,back:1})})();return 0};   // (no goodbye: everybody else keeps trying until the new host is up)
if(new URLSearchParams(location.search).get('back')&&!ONF.on){const c=(new URLSearchParams(location.search).get('join')||'').toUpperCase().slice(0,4);
 if(c)setTimeout(()=>{if(ONF.on)return;ONF.code=c;ONF.lost=1;ONF.until=Date.now()+90000;onfOv(`<h1>Moving the league...</h1><p>Joining it on the new host's computer.</p>${onfSt()}`);onfRetry()},600)}

// ---------- watching two others play ----------
const onfGsOf=m=>m?onfPair(R.onf.gs,m[0],m[1]):null,onfGsT=g=>`${g.q>4?'OT':'Q'+(g.q|0)} ${onfT(g.clk|0)}`;
const onfGsLine=m=>{const g=onfGsOf(m);if(!g)return'';const s=g.a===0?[g.sa,g.sb]:[g.sb,g.sa];return`<p class="onfk">The game stopped at ${onfGsT(g)}, you ${s[0]|0}-${s[1]|0}. It picks up from there. ${ONF.host?B("onfOver()",'Start it over'):''}</p>`};
function onfOver(){const m=onfMatch(0);if(!m||!confirm('Throw away the stopped game and start from the kickoff?'))return;onfGsDel(m[0],m[1]);onfCheck();lobby()}
function onfLiveHTML(){const L=(R.onf.hh||[]).filter(h=>h.run!=null);return L.length?`<h3>On right now</h3>${L.map(h=>{const g=onfPair(R.onf.gs,h.a,h.b),sa=g?g.a===h.a?[g.sa,g.sb]:[g.sb,g.sa]:[0,0];
  return`<div class="onftr"><b>${esc(R.lg.t[h.a].n)} ${sa[0]|0} - ${sa[1]|0} ${esc(R.lg.t[h.b].n)}</b><p class="dim">${esc(onfNm(h.a))} vs ${esc(onfNm(h.b))}${g?' · '+onfGsT(g):' · just started'}</p>${h.code&&h.a&&h.b?`<div class="btns">${B(`onfWatch('${h.code}')`,'Watch','go')}</div>`:''}</div>`}).join('')}`:''}
function onfWatch(code){const h=(R.onf.hh||[]).find(x=>x.code===code&&x.run!=null);if(!h||(G&&G.live)||ONF.fr&&!ONF.fr.w)return;if(h.a===0||h.b===0)return;onfFrame({role:'watch',code,me:ONF.name,vs:`${onfNm(h.a)} vs ${onfNm(h.b)}`})}

// ---------- chat ----------
const ONF_CHATN=80,ONF_EMO=['👏','😂','🔥','😮','😭','GG','Nice!','Let’s go!','Hurry up!'];
ONF.post=t=>{const L=R.ochat=R.ochat||[];L.push({id:R.ochatN=(R.ochatN||0)+1,s:R.season,w:R.lg.wk,t:onfTxt(String(t)).slice(0,300)});if(L.length>ONF_CHATN)L.splice(0,L.length-ONF_CHATN);onfPush();onfSaveSoon()};
ONF.rx.chat=(k,m)=>{const t=onfTxt(String(m.x||'')).replace(/\s+/g,' ').trim().slice(0,200),l=ONF.cht=ONF.cht||{};if(!t||Date.now()-(l[k]||0)<700)return 0;l[k]=Date.now();
 const L=R.ochat=R.ochat||[];L.push({id:R.ochatN=(R.ochatN||0)+1,n:onfNm(k),p:onfPid(k),t});if(L.length>ONF_CHATN)L.splice(0,L.length-ONF_CHATN);onfPush();onfSaveSoon();return 0};
const ONCH={open:0,seen:null};
function onfChatSay(x){if(!ONF.on)return;if(ONF.lost)return onfToast('Wait until you are connected again.',1);onfSend({t:'chat',x})}
function onfChatGo(){const i=$('onfci'),x=i.value.trim();if(!x)return;i.value='';onfChatSay(x)}
function onfChatT(){ONCH.open=ONCH.open?0:1;onfChatDraw();if(ONCH.open)setTimeout(()=>{const i=$('onfci');if(i)i.focus()},30)}
function onfChatDraw(){
 const b=$('onfcb'),w=$('onfcw');if(!b)return;const off=!ONF.on||!$('onfov').hidden||(G&&G.live&&$('modal').hidden)||(ONF.fr&&!ONF.fr.w);b.hidden=off;if(off)ONCH.open=0;w.hidden=!ONCH.open;if(!ONF.on)return;
 const L=R.ochat||[],top=L.length?L[L.length-1].id:0;if(ONCH.seen==null||ONCH.seen>top)ONCH.seen=top;if(ONCH.open)ONCH.seen=top;
 const n=L.filter(x=>x.id>ONCH.seen&&x.n).length,t=n?`💬 ${n}`:'💬';if(b.textContent!==t)b.textContent=t;b.classList.toggle('new',!!n);
 if(!ONCH.open||ONCH.sig===top+ONF.code)return;ONCH.sig=top+ONF.code;const l=$('onfcl'),end=l.scrollHeight-l.scrollTop-l.clientHeight<60;l.textContent='';
 L.forEach(x=>{const d=document.createElement('p');if(x.n){const s=document.createElement('b');s.textContent=x.n+' ';d.appendChild(s)}else d.className='sys';d.appendChild(document.createTextNode(String(x.t)));l.appendChild(d)});if(end)l.scrollTop=l.scrollHeight}
{const d=document.createElement('div');d.innerHTML=`<button id="onfcb" hidden title="League chat" aria-label="League chat" onclick="onfChatT()">💬</button><div id="onfcw" hidden><div class="onfbar"><b>League chat</b><span></span><button onclick="onfChatT()">Close</button></div><div id="onfcl" aria-live="polite"></div><div id="onfce">${ONF_EMO.map((x,i)=>`<button onclick="onfChatSay(ONF_EMO[${i}])">${x}</button>`).join('')}</div><div id="onfcf"><input id="onfci" maxlength="200" placeholder="Say something" aria-label="Your message"><button onclick="onfChatGo()">Send</button></div></div>`;while(d.firstChild)document.body.appendChild(d.firstChild);
 ['keydown','keyup','keypress'].forEach(t=>$('onfci').addEventListener(t,e=>{e.stopPropagation();if(t=='keydown'&&e.key=='Enter')onfChatGo();if(t=='keydown'&&e.key=='Escape')onfChatT()}));
 setInterval(()=>{try{onfChatDraw()}catch(e){console.error(e)}},400)}

// ---------- rivals and trophies (the host writes it) ----------
// R.ohist: ppl {pid: name}, h2h {'low|high': [wins of low, wins of high, ties, points of low, points of high, last games]},
// se [{s, champ, rows:[[pid, team, record, how it ended]]}]. pid: a person's own number; it follows their rejoin token.
function onfPid(k){const s=R.onf.seats[k];if(!s)return 0;const h=R.onfh;if(!s.pid&&h){h.pid=h.pid||{};const t=k?h.tok[k]:ONF.tok;s.pid=t&&h.pid[t]||(R.onf.pn=(R.onf.pn||0)+1);if(t)h.pid[t]=s.pid}
 if(h&&s.pid){const H=onfHs();if(H.ppl[s.pid]!==s.n)H.ppl[s.pid]=s.n}return s.pid||0}
const onfHs=()=>R.ohist=R.ohist||{ppl:{},h2h:{},se:[]};
{const f=onfRecord;onfRecord=function(k,o,sc,w){
 try{const T=R.lg.t,hk=onfHum(k),ho=onfHum(o);if(hk&&ho){const a=onfPid(k),b=onfPid(o),lo=Math.min(a,b),hi=Math.max(a,b),x=onfHs().h2h[lo+'|'+hi]=onfHs().h2h[lo+'|'+hi]||[0,0,0,0,0,[]],s=a===lo?sc:[sc[1],sc[0]],wp=w===k?a:w===o?b:0;
   x[wp===lo?0:wp===hi?1:2]++;x[3]+=s[0];x[4]+=s[1];x[5].unshift([R.season,R.lg.po?RD[Math.min(3,R.lg.po.rd)]:'Week '+(R.lg.wk+1),s[0],s[1]]);x[5].length=Math.min(x[5].length,8);
   ONF.post(wp?`${onfNm(w)} beat ${onfNm(w===k?o:k)} ${Math.max(...sc)}-${Math.min(...sc)}.`:`${onfNm(k)} and ${onfNm(o)} tied ${sc[0]}-${sc[1]}.`)}
  else if(w>=0){const l=w===k?o:k,d=teamR(l)-teamR(w);if(d>=5)ONF.post(`Upset! The ${T[w].n}${onfHum(w)?` (${onfNm(w)})`:''} beat the ${T[l].n}${onfHum(l)?` (${onfNm(l)})`:''} ${Math.max(...sc)}-${Math.min(...sc)}.`)}}catch(e){console.error(e)}
 return f(k,o,sc,w)}}
{const f=onfFinish;onfFinish=function(...a){
 try{const po=R.lg.po,ch=po?po.champ:-1,out=k=>{if(k===ch)return'Champion';if(!po||!po.sd||po.sd[k]==null)return'Missed the playoffs';for(let r=0;r<4;r++)if(((po.br||{})[r]||[]).some(g=>(g.a===k||g.b===k)&&g.w!==k))return'Lost in the '+RD[r];return'Playoffs'};
  const T=R.lg.t,se={s:R.season,champ:ch>=0?T[ch].n:'',cp:ch>=0&&onfHum(ch)?onfPid(ch):0,rows:onfHumans().map(k=>[onfPid(k),T[k].n,rec3(T[k]),out(k)])};const H=onfHs();H.se=(H.se||[]).filter(x=>x.s!==se.s).concat([se]).slice(-30);
  if(ch>=0)ONF.post(se.cp?`${onfNm(ch)} won the title with the ${T[ch].n}!`:`The ${T[ch].n} won the title.`)}catch(e){console.error(e)}
 const r=f.apply(this,a);onfTell(0,{t:'note',x:'Season over. A good moment for a backup of the league (League page).'});return r}}
{const f=onfSeat;onfSeat=function(g,k,back){f(g,k,back);onfPid(k);ONF.post(`${onfNm(k)} ${back?'is back with':'joined and runs'} the ${R.lg.t[k].n}.`)}}
{const f=onfAi;onfAi=function(k,why){const s=R.onf.seats[k],n=s&&s.n,t=k&&s&&R.lg.t[k].n;f(k,why);if(t&&!R.onf.seats[k])ONF.post(`${n} is out. The computer runs the ${t}.`)}}
function onfHistUI(){VW.page='ol';const H=R.ohist||{ppl:{},h2h:{},se:[]},n=p=>esc(H.ppl[p]||'?'),me=(R.onf.seats[0]||{}).pid,se=(H.se||[]).slice().reverse(),pp=Object.keys(H.ppl).map(Number);
 const tr=pp.map(p=>{const r=se.flatMap(x=>x.rows.filter(q=>q[0]===p));return{p,t:r.filter(q=>q[3]=='Champion').length,po:r.filter(q=>q[3]!='Missed the playoffs').length,w:r.reduce((a,q)=>a+(parseInt(q[2])||0),0),n:r.length}}).filter(x=>x.n).sort((a,b)=>b.t-a.t||b.po-a.po||b.w-a.w);
 modal(`${nav()}<h1>Rivals and trophies</h1><h3>Trophy case</h3>${tr.length?`<table><tr><th>Player</th><th>Titles</th><th>Playoffs</th><th>Wins</th><th>Seasons</th></tr>${tr.map(x=>`<tr class="${x.p===me?'me':''}"><td><b>${n(x.p)}</b></td><td>${x.t?'🏆'.repeat(Math.min(x.t,8))+' '+x.t:'0'}</td><td>${x.po}</td><td>${x.w}</td><td>${x.n}</td></tr>`).join('')}</table>`:'<p class="dim">Finish a season to fill it.</p>'}
 <h3>Head to head</h3>${Object.keys(H.h2h).length?`<table><tr><th>Rivals</th><th>Record</th><th>Points</th><th>Last games</th></tr>${Object.keys(H.h2h).map(k=>{let[a,b]=k.split('|').map(Number),x=H.h2h[k],f=b===me;if(f)[a,b]=[b,a];const v=f?[x[1],x[0],x[4],x[3]]:[x[0],x[1],x[3],x[4]];
   return`<tr class="${a===me?'me':''}"><td><b>${n(a)}</b> vs <b>${n(b)}</b></td><td>${v[0]}-${v[1]}${x[2]?'-'+x[2]:''}</td><td>${v[2]}-${v[3]}</td><td class="small">${x[5].slice(0,4).map(g=>`S${g[0]} ${esc(g[1])}: ${f?g[3]+'-'+g[2]:g[2]+'-'+g[3]}`).join('<br>')}</td></tr>`}).join('')}</table>`:'<p class="dim">Nobody has played a friend yet.</p>'}
 <h3>Season by season</h3>${se.map(x=>`<p><b>Season ${x.s|0}</b> · champion: ${esc(x.champ)}${x.cp?` (${n(x.cp)})`:''}</p><table class="mini">${x.rows.map(r=>`<tr><td>${n(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('')}</table>`).join('')||'<p class="dim">Nothing yet.</p>'}
 <div class="btns">${B('onfUI()','Back to the league page')}</div>`)}

// ---------- the league page: the new buttons ----------
{const f=onfUI;onfUI=function(...a){const r=f.apply(this,a),p=$('mainpg');if(!p||!ONF.on)return r;const w=onfWaitL(),host=ONF.host,tm=R.onf.tm||{};
 if(ONF.dl)p.querySelector('.onfjoin').insertAdjacentHTML('afterend','<p class="onfw">Time left: <b class="onfclk"></b></p>');
 const tb=p.querySelector('table'),hs=onfHumans();[...tb.rows].slice(1).forEach((row,i)=>{const k=hs[i],c=row.cells[4];if(k==null||!k)return;if(w.includes(k))c.insertAdjacentHTML('beforeend',B(`onfNudge(${k})`,'Nudge')+(host?B(`onfForceGo(${k})`,onfForceN()):''));if(host&&R.onf.seats[k].on)c.insertAdjacentHTML('beforeend',B(`onfGive(${k})`,'Make them the host'))});
 tb.insertAdjacentHTML('afterend',`${onfLiveHTML()}<div class="btns">${B('onfHistUI()','Rivals and trophies')}${B('onfBlockUI()','Trade block')}${B('onfT3UI()','3-team trade')}${host?B('onfBackup()','Download a backup'):''}</div>`);
 const sel=(k,o)=>`<select onchange="onfTm('${k}',+this.value)" ${host?'':'disabled'}>${o.map(([v,n])=>`<option value="${v}" ${(tm[k]|0)==v?'selected':''}>${n}</option>`).join('')}</select>`;
 p.insertAdjacentHTML('beforeend',`<h3>Time limits</h3><p><label>A week ${sel('wk',ONF_WKT)}</label> &nbsp; <label>A draft pick ${sel('pk',ONF_PKT)}</label></p><p class="small dim">When time is up the computer finishes for whoever is left. A game that is being played may finish.${host?'':' The host sets these.'}</p>
 <h3>When it's your turn</h3><p><label><input type="checkbox" ${ONAL.s?'checked':''} onchange="onfAlSet('s',this.checked);onfBeep()"> Play a sound</label> &nbsp; ${typeof Notification=='undefined'?'':`<label><input type="checkbox" ${ONAL.n?'checked':''} onchange="onfAlNote(this.checked)"> Notify me when I'm in another tab</label>`}</p>`);
 onfClockDraw();return r}}
// the home page: games you can watch, and the clock
{const f=onfHome;onfHome=function(...a){const r=f.apply(this,a),d=$('modal').querySelector('.dash');try{const h=onfLiveHTML();if(d&&h&&!(R.onf.hh||[]).some(x=>x.run!=null&&(x.a===0||x.b===0)))d.insertAdjacentHTML('afterbegin',card('Live',h.replace(/^<h3>[^<]*<\/h3>/,'')));if(d&&ONF.dl){const c=d.querySelector('.onfcode');if(c)c.parentElement.insertAdjacentHTML('beforeend',' · time left <b class="onfclk"></b>')}onfClockDraw()}catch(e){console.error(e)}return r}}
