'use strict';
// Gridiron Lab, Online franchise, part 3: the page (online/franchise.html): starting, joining and leaving a league, what
// the game's own buttons do in one, and everything on screen about it. onf-sync.js explains how it fits together,
// onf-host.js is what the host's browser does.
//
// Start screen -> "Create": pick settings and a team, get a join code. "Join": type a code, pick a team nobody has.
// "Open": a league you created before, with the same code. The page address keeps it: ?host=CODE / ?join=CODE.

// ---------- the game's own functions, changed for an online league ----------
// What moves the league along becomes a message to the host (onfSend). On the host's own page that goes straight to onfRecv.
onDepth();
ONF.result=result;ONF.pick=makePick;ONF.draftEnd=draftEnd;ONF.faDay=faDay;ONF.season=newSeason;
result=function(res,oi,sc,...a){if(!ONF.on)return ONF.result(res,oi,sc,...a);onfSend({t:'res',key:onfKey(),sc:[sc[0],sc[1]],w:res,box:(G&&G.box)||{},gp:(G&&G.gp)||[]})};
{const f=mergeBox;mergeBox=function(...a){if(!ONF.on)return f.apply(this,a)}}   // (the host adds the stats: onfMerge)
{const f=save;save=function(...a){if(!ONF.on)return f.apply(this,a);if(ONF.ctx)return;try{dsSyncAll()}catch(e){}onfSaved()}}
{const f=lobby;lobby=function(...a){if(ONF.ctx)return;return f.apply(this,a)}}
{const f=startGame;startGame=function(...a){if(!ONF.on)return f.apply(this,a);
 if(R.stage)return playNext();const m=onfMatch(0);if(!m)return onfToast(R.lg.po?'No game for you this round.':'No game this week.');if(onfRec(m))return onfToast('You already played this one. '+onfWait());
 const o=onfOpp(m,0);if(onfHum(o))return onfSend({t:'here',v:'play'}),lobby();
 if(ONF.lost)return onfToast('Wait until you are connected again.',1);
 const r=f.apply(this,a);if(G&&G.live)onfSend({t:'live',v:1});return r}}
simGame=function(){const m=onfMatch(0);if(m&&!onfRec(m))onfSend({t:'sim'});lobby()};simRest=simGame;
{const f=byeAdvance;byeAdvance=function(...a){if(!ONF.on)return f.apply(this,a);onfToast(onfWait()||'Nothing to do right now.')}}
{const f=playNext;playNext=function(...a){if(ONF.on&&!R.stage&&!onfPending(0))return lobby();return f.apply(this,a)}}
{const f=playLabel;playLabel=function(...a){if(!ONF.on||R.stage)return f.apply(this,a);const m=onfMatch(0);return!m?'No game right now':onfRec(m)?'Waiting for the others':onfHum(onfOpp(m,0))?`Play ${esc(onfNm(onfOpp(m,0)))}`:'Play next game'}}
makePick=function(p){if(!ONF.on)return ONF.pick(p);if(p)onfSend({t:'pick',id:p.id})};
draftRun=function(stop){if(!stop)onfSend({t:'auto',v:1})};
draftEnd=function(){if(!ONF.on)return ONF.draftEnd()};
resignDone=function(){onfSend({t:'rdy',v:1});resignUI()};
faDay=function(n){onfSend({t:'fa',v:Math.min(30,R.fa.day+n)})};
faEnd=function(){onfSend({t:'fa',v:31});if(R.stage=='fa')faUI()};
undoSim=function(){};newLeagueUI=function(){settingsUI()};newLeagueGo=function(){};
try{LCH_PAGE=()=>false}catch(e){}   // no cheat codes in a league with friends

// trades: another person's team decides for itself, so what the computer would think doesn't matter (the cap and roster limits do)
{const f=tradeEval;tradeEval=function(tr,...a){const e=f.call(this,tr,...a);if(!ONF.on||!onfHum(tr.t)||!(tr.a.length+tr.b.length+tr.pa.length+tr.pb.length))return e;
 if(e.ok||/^They say no|^They would/.test(e.msg))return{...e,ok:true,msg:`${onfNm(tr.t)} runs this team. Send the offer and they decide.`};return e}}
{const f=tradeDo;tradeDo=function(...a){const tr=VW.tr;if(!ONF.on||!tr||!onfHum(tr.t))return f.apply(this,a);if(!tradeEval(tr).ok)return tradeUI();
 onfSend({t:'tr',ctr:tr.ctr,...onfTrOut(tr)});VW.tr=null;offersUI()}}
{const f=tradeFix;tradeFix=function(...a){if(ONF.on&&VW.tr&&onfHum(VW.tr.t))return tradeUI();return f.apply(this,a)}}
// my view's numbers -> league numbers
const onfTrOut=tr=>{const k=ONF.me;return{to:onfSw(tr.t,k),a:tr.a,b:tr.b,pa:tr.pa.map(q=>onfSwPk(q,k)),pb:tr.pb.map(q=>onfSwPk(q,k))}};

// ---------- sending ----------
let onfFlT=null,onfRfT=null;
function onfSaved(){if(ONF.busy)return;if(ONF.host)onfSaveSoon();if(!onfFlT)onfFlT=setTimeout(onfFlush,50)}
function onfFlush(){clearTimeout(onfFlT);onfFlT=null;if(!ONF.on||ONF.ctx||ONF.busy)return;
 if(ONF.host)return onfPush();if(ONF.lost)return;const d=onfMyDiff();if(d)netSend({t:'pt',ep:ONF.ep,sv:ONF.sv,...d})}
function onfSend(m){
 if(!ONF.on)return;onfFlush();if(ONF.host)return onfRecv(0,m);
 if(ONF.lost){if(m.t=='res'||m.t=='hres'){ONF.out=m;onfToast('Your result is kept and goes out when you are connected again.')}return}
 netSend(m)}

// ---------- receiving (a friend's page; the host gets the notes to them here too) ----------
function onfGot(m){
 if(!m)return;
 if(m.t=='note'){onfToast(onfTxt(String(m.x||'')),m.bad,m.go);return}
 if(m.t=='hgo')return onfPlayGo(m);if(m.t=='hjoin')return onfPlayJoin(m);if(m.t=='hx')return onfPlayStop(m.x&&onfTxt(String(m.x)));if(m.t=='hend')return onfPlayEnd(m);if(Object.hasOwn(ONF.gx,m.t))return ONF.gx[m.t](m);
 if(ONF.host)return;
 if(m.t=='no'){onfBye();return onfStart(onfTxt(String(m.x||'')),1)}
 if(m.t=='bye'){ONF.gone=1;return}
 if(m.t=='lobby'){ONF.lob=onfClean(m);ONF.lost=0;return onfPickUI()}
 if(m.t=='out'){ONF.on=0;onfPlayStop();ONF.out=null;if(G)G.live=0;return onfToast(onfTxt(String(m.x||'')),1)}
 if(m.t=='full'){const live=G&&G.live;onfTakeFull(m);const first=!ONF.on;ONF.on=1;ONF.lost=0;ONF.lob=null;onfOv('');onfUrl({join:ONF.code});
  if(first||!ONF.name0){ONF.name0=1;try{localStorage.setItem('onfLast',JSON.stringify({code:ONF.code,host:onfNm(onfSw(0,ONF.me)),team:R.lg.t[0].n,when:Date.now()}))}catch(e){}}
  if(m.why)onfToast(onfTxt(String(m.why)),1);const o=ONF.out;ONF.out=null;if(o&&(o.t!='res'||o.key===onfKey()))netSend(o);else if(live&&!G.prac&&!G.chal)netSend({t:'live',v:1});
  if(!live){VW.tr=null;lobby()}onfPill();return}
 if(!ONF.on)return;
 if(m.t=='pt'){onfFlush();const st=R.stage,sn=R.season,rk=onfKey();onfTakePatch(m);
  if((st!==R.stage||sn!==R.season)&&!(G&&G.live)){if(R.stage=='resign')resignUI();else if(R.stage=='fa')faUI();else if(!R.stage)lobby()}
  else if(rk!==onfKey()&&!(G&&G.live))onfToast(lastMsg||onfWhere());
  return onfSoon()}
 if(m.t=='ev'&&!(G&&G.live)){if(m.k=='season')onfSeasonUI();else if(m.k=='newseason')lobby()}}

// ---------- the connection (a friend's side) ----------
const onfCb={
 onStatus:(t,k)=>onfStatus(t,k),
 onJoined(){ONF.code=NET.code;ONF.tries=0;ONF.gone=0},
 onLeave(){onfLost()},
 onMsg:m=>{try{onfGot(m)}catch(e){console.error(e);if(ONF.on)netSend({t:'again'})}}};
function onfJoin(code,name){ONF.host=0;ONF.name=name;ONF.code=code;netJoin(code,onfCb,name,{tok:ONF.tok,lv:ONF_V})}
// the connection dropped, or the host closed the league
function onfLost(){
 if(ONF.gone||!ONF.on){const was=ONF.on;onfBye();return onfStart(was?`The host closed the league. It is saved on their computer: when they open it again, join with the same code (${ONF.code}) and your team is yours again.`:'The host closed the league.',1,ONF.code)}
 onfPlayStop();ONF.lost=1;ONF.until=Date.now()+90000;onfToast('Connection lost. Getting back in...',1);onfPill();ONF.rt=setTimeout(onfRetry,1200)}
function onfRetry(){if(!ONF.lost)return;if(Date.now()>ONF.until){const live=G&&G.live;if(live){ONF.until=Date.now()+90000}else{onfBye();return onfStart(`Couldn't get back in. The host may have closed the page. When they open the league again, join with ${ONF.code}.`,1,ONF.code)}}
 onfJoin(ONF.code,ONF.name)}
function onfBye(){ONF.on=0;ONF.lost=0;clearTimeout(ONF.rt);if(NET.role)netLeave()}
function onfStatus(t,k){
 ONF.st=[t||'',k||''];
 if(ONF.lost&&k=='bad'){clearTimeout(ONF.rt);ONF.rt=setTimeout(onfRetry,2500)}
 const e=$('onfst');if(e){e.textContent=t||'';e.className=k||''}
 if(ONF.on&&ONF.host&&k=='bad'){ONF.shut=1;clearTimeout(ONF.rt);ONF.rt=setTimeout(()=>{if(ONF.on&&ONF.host&&!NET.code)netHost(onfHostCb,ONF.name,0,ONF.code)},15000)}
 onfPill()}

// ---------- the host: open the league ----------
function onfHostUp(){ONF.on=1;ONF.host=1;ONF.me=0;ONF.hold=new Map();R.onf.hh=[];R.onfh=R.onfh||{tok:{},gone:{},priv:{}};ONF.priv=R.onfh.priv;ONF.pvB={};ONF.pvSv={};ONF.chg=new Map();
 onfHumans().forEach(k=>{const s=R.onf.seats[k];s.on=k?0:1;delete s.pl;if(!k)s.n=ONF.name||s.n});onfPush0();onfOv('');lobby();onfPill()}
function onfPush0(){onfBase()}
// the room is open: the first time that is when the league gets its code
function onfOpen(){
 ONF.shut=0;
 if(!ONF.on){ONF.code=NET.code;R.onf.code=ONF.code;onfHostUp();onfSaveNow();onfUrl({host:ONF.code});onfCodeUI()}
 onfCheck();onfPill()}
function onfUrl(set){try{const u=new URL('online/franchise.html',document.baseURI),q=new URLSearchParams(location.search);NET_PASS.forEach(k=>{if(q.has(k))u.searchParams.set(k,q.get(k))});
  for(const k in set)u.searchParams.set(k,set[k]);history.replaceState(null,'',u.pathname+u.search)}catch(e){}}
const onfHref=set=>{const u=new URL('online/franchise.html',document.baseURI),q=new URLSearchParams(location.search);NET_PASS.forEach(k=>{if(q.has(k))u.searchParams.set(k,q.get(k))});for(const k in set)u.searchParams.set(k,set[k]);return u.href};
// open a saved league: hand it over and load the page with it, so the game starts up with it like any save (box.js)
async function onfOpenSave(code){
 try{const v=await mlGet(onfSaveKey(code));if(!v||!v.data)return onfStart('That league is not on this computer.',1);
  ONF.code=code;if(!onfHand(v.data,v.when))return onfStart('Could not open the league: the browser has no room for it.',1);ONF.host=0;location.href=onfHref({host:code})}
 catch(e){onfStart('Could not open the league: '+(e&&e.message||e),1)}}
// off: on to the offline game (the Offline button), else back to the start screen
function onfLeave(off){
 const host=ONF.host,others=ONF.on?onfHumans().filter(k=>k&&R.onf.seats[k].on).length:0;
 if(!confirm((off?'Go offline? ':'')+(host?`Close the league? It is saved in your Online franchise saves.${others?' Your friends are sent out, and get their teams back when you open it again with the same code.':''}`:`Leave the league? The computer takes over the ${R.lg.t[0].n}. You can take them back later with the same code, unless somebody else has them.`)))return;
 const go=()=>{ONF.on=0;try{sessionStorage.removeItem('onfHand');localStorage.removeItem('onfLast')}catch(e){}netLeave();location.href=off?new URL('index.html',document.baseURI).href:onfHref({})};
 onfFlush();netSend({t:'bye'});if(host){ONF.closing=1;onfSaveNow().then(()=>setTimeout(go,250))}else setTimeout(go,250)}
addEventListener('pagehide',()=>{if(ONF.on&&ONF.host&&!ONF.ctx&&!ONF.closing)onfHand()});
addEventListener('beforeunload',e=>{if(ONF.on&&!ONF.closing&&(ONF.fr||(G&&G.live&&!G.prac&&!G.chal))){e.preventDefault();e.returnValue=''}});

// ---------- a game between two people (match.js runs it in a frame over this page) ----------
function onfPlayGo(m){ONF.vs=onfTxt(String(m.n||''));if(m.run)onfFrame({role:'run',snap:m.snap||null,save:JSON.stringify({...R,onfh:undefined}),me:ONF.name,vs:ONF.vs});else{onfFrame(null);onfCover(`${ONF.vs} is opening the stadium...`)}}
function onfPlayJoin(m){if(ONF.fr&&!ONF.fr.f&&/^[A-Z0-9]{4}$/.test(m.code))onfFrame({role:'join',code:m.code,me:ONF.name,vs:onfTxt(String(m.n||''))})}
function onfFrame(o){
 onfPlayStop(null,1);const d=document.createElement('div');d.id='onffr';d.innerHTML=`<div class="onfbar"><b>${o&&o.role=='watch'?`Watching ${esc(o.vs)}`:`You vs ${esc(ONF.vs||'')}`}</b><span id="onfcv"></span><button onclick="onfPlayQuit()">Leave game</button></div>`;document.body.appendChild(d);ONF.fr={d,w:o&&o.role=='watch'?1:0};
 if(!o)return;
 window.ONFM={...o,
  onCode:c=>onfSend({t:'hcode',code:c}),
  onSnap:s=>{if(ONF.fr&&!ONF.fr.sent)onfSend({t:'hsnap',s:onfClone(s)})},
  onDone:r=>{if(!ONF.fr||ONF.fr.sent)return;ONF.fr.sent=1;['r1g','moments'].forEach(k=>{if(r[k])R[k]=onfClone(r[k])});onfSend({t:'hres',sc:r.sc,w:r.w,box:onfClone(r.box),gp:onfClone(r.gp),xb:onfClone(r.xb)})},
  onClose:()=>{const s=ONF.fr&&(ONF.fr.sent||o.role=='watch');onfPlayStop();if(!s)onfSend({t:'hout'});lobby()}};
 const q=new URLSearchParams(location.search),u=new URL('online/football.html?match=1',document.baseURI);NET_PASS.forEach(k=>{if(q.has(k))u.searchParams.set(k,q.get(k))});
 const f=ONF.fr.f=document.createElement('iframe');f.allow='autoplay; fullscreen; gamepad';f.src=u.href;f.onload=()=>{try{f.contentWindow.focus()}catch(e){}};d.appendChild(f)}
function onfCover(t){const e=$('onfcv');if(e)e.textContent=t}
function onfPlayQuit(){if(ONF.fr&&(ONF.fr.sent||ONF.fr.w)){onfPlayStop();return lobby()}if(!confirm('Leave the game? It stops for both of you and picks up from the last play when you are both back.'))return;onfPlayStop();onfSend({t:'hout'});lobby()}
function onfPlayStop(why,quiet){const had=ONF.fr;if(had){had.d.remove();ONF.fr=null}window.ONFM=null;if(quiet)return;if(why)onfToast(why,1);if(had&&!(G&&G.live)){if(ONF.on)lobby()}}
// the game is over (the one who joined it hears it from the host)
function onfPlayEnd(m){onfPlayStop();const w=m.w>0?'You beat':m.w<0?'You lost to':'You tied';
 if(!(G&&G.live))modal(`<h1>Final: ${m.w>0?'Win':m.w<0?'Loss':'Tie'} ${m.sc[0]|0}-${m.sc[1]|0}</h1><p>${w} ${esc(ONF.vs||'')}. ${esc(onfWait())}</p><div class="btns">${B('boxesUI()','Box scores')}${B('lobby()','Continue','go')}</div>`)}

// ---------- who is everybody waiting for? ----------
function onfWaitL(){if(!ONF.on)return[];const hs=onfHumans(),s=R.onf.seats;
 if(!R.stage)return hs.filter(onfPending);
 if(R.stage=='draft'){const d=R.dr,k=d&&d.order[d.cur]&&d.order[d.cur].own;return k!=null&&onfHum(k)?[k]:[]}
 if(R.stage=='fan')return onfFanWait();
 if(R.stage=='resign')return hs.filter(k=>!s[k].rdy);
 if(R.stage=='fa'){const m=Math.min(...hs.map(k=>s[k].fa||0));return hs.filter(k=>(s[k].fa||0)===m&&m<=R.fa.day)}return[]}
const onfWho=l=>l.map(k=>k?onfNm(k):'you').join(', ').replace(/, ([^,]*)$/,' and $1');
function onfWait(){const l=onfWaitL().filter(k=>k);return l.length?`Waiting for ${onfWho(l)}.`:''}
function onfDoing(k){const s=R.onf.seats[k];if(k&&!s.on)return'<span class="onfo">offline, their team is waiting</span>';
 if(!R.stage){const m=onfMatch(k),g=onfRec(m);if(!m)return'<span class="dim">no game right now</span>';if(g)return'<span class="onfk">played</span>';if(s.pl)return'playing now';
  const h=(R.onf.hh||[]).find(x=>x.a===k||x.b===k);if(h&&h.run!=null)return'playing now';if(h&&h.i[k])return'in the locker room';return'<span class="onfo">still has to play</span>'}
 if(R.stage=='draft')return onfWaitL().includes(k)?'<span class="onfo">on the clock</span>':s.auto?'auto drafting':'<span class="dim">drafting</span>';
 if(R.stage=='fan')return!R.onf.fan.on?'<span class="dim">waiting for the draft</span>':onfWaitL().includes(k)?'<span class="onfo">on the clock</span>':s.auto?'auto drafting':'<span class="dim">drafting</span>';
 if(R.stage=='resign')return s.rdy?'<span class="onfk">done</span>':'<span class="onfo">re-signing players</span>';
 if(R.stage=='fa')return s.fa>30?'<span class="onfk">ready for the season</span>':s.fa>R.fa.day?`<span class="onfk">ready for day ${s.fa}</span>`:'<span class="onfo">signing players</span>';return''}

// ---------- pages ----------
const onfMark=f=>{const p=$('mainpg');if(p&&!$('onfpg'))p.insertAdjacentHTML('beforeend',`<i id="onfpg" data-f="${f}" hidden></i>`)};
['dashHome','draftUI','resignUI','faUI','offersUI'].forEach(n=>{const f=globalThis[n];globalThis[n]=function(...a){const r=f.apply(this,a);if(ONF.on&&!ONF.ctx&&!(G&&G.live))try{onfDeco(n);onfMark(n)}catch(e){console.error(e)}return r}});
function onfDeco(n){
 const m=$('modal'),top=h=>{const x=m.querySelector('#mainpg h1');if(x)x.insertAdjacentHTML('afterend',h)},s=R.onf.seats[0],w=esc(onfWait());
 if(n=='draftUI'&&R.stage=='draft'){const mine=R.dr&&R.dr.order[R.dr.cur]&&R.dr.order[R.dr.cur].own===0;
  m.querySelectorAll('#mainpg .row button').forEach(b=>{const o=b.getAttribute('onclick')||'';if(/draftRun\(1\)/.test(o))b.remove();else if(/draftRun\(0\)/.test(o)){b.textContent=s.auto?'Auto draft is on (press to stop)':'Auto draft my picks';if(s.auto)b.setAttribute('onclick',"onfSend({t:'auto',v:0})")}});
  top(`<p class="onfw">${mine?'<b>You are on the clock.</b>':w||'The computer teams are picking.'}</p>`)}
 if(n=='resignUI'&&R.stage=='resign'){const b=[...m.querySelectorAll('button')].find(x=>/resignDone/.test(x.getAttribute('onclick')||''));
  if(b&&s.rdy){b.textContent='Not done yet';b.setAttribute('onclick',"onfSend({t:'rdy',v:0});resignUI()")}else if(b)b.textContent="I'm done";
  top(`<p class="onfw">${s.rdy?'You are done. ':'Free agency starts when everybody is done. Press <b>I\'m done</b> below. '}${w}</p>`)}
 if(n=='faUI'&&R.stage=='fa'){const f=s.fa||0;
  m.querySelectorAll('button').forEach(b=>{const o=b.getAttribute('onclick')||'';if(/faDay\(1\)/.test(o))b.textContent='Ready for tomorrow';else if(/faDay\(7\)/.test(o))b.textContent='Ready for next week';else if(/faEnd/.test(o))b.textContent="I'm done, start the season"});
  top(`<p class="onfw">${f>R.fa.day?`You are ready for ${f>30?'the season':'day '+f}. ${B("onfSend({t:'fa',v:0});faUI()",'Wait, not yet')} `:'Days pass when everybody is ready. '}${w}</p>`)}
 if(n=='offersUI'){const L=(R.onf.tr||[]);top(L.length?`<h3>From your friends</h3>${L.filter(x=>x.t===0||x.f===0).map(onfTrHTML).join('')||'<p class="dim">Nothing right now.</p>'}<h3>From computer teams</h3>`:'')}
 if(n=='dashHome')onfHome()}
function onfTrHTML(x){const inn=x.t===0,o=inn?x.f:x.t,P=(ids,ks)=>ids.map(id=>{const p=R.pl.find(q=>q.id===id);return p?`${plink(p,esc(p.g+' '+p.n))} (${ovr(p)}, ${M$(p.sal)}, age ${p.age})`:'?'}).concat(ks.map(q=>{const k=R.picks.find(y=>pkKey(y)===q);return k?esc(pkName(k)):'a pick'})).join('<br>')||'nothing';
 const get=inn?P(x.a,x.pa):P(x.b,x.pb),give=inn?P(x.b,x.pb):P(x.a,x.pa);
 return`<div class="onftr"><b>${inn?`${esc(onfNm(o))} (${esc(R.lg.t[o].n)}) offers you`:`You offered ${esc(onfNm(o))} (${esc(R.lg.t[o].n)})`}</b><div><span>You get</span><p>${get}</p></div><div><span>You give</span><p>${give}</p></div>
  <div class="btns">${inn?B(`onfTrAns(${x.id|0},1)`,'Accept','go')+B(`onfCounter(${x.id|0})`,'Counter')+B(`onfTrAns(${x.id|0},0)`,'Decline'):B(`onfTrAns(${x.id|0},0)`,'Take it back')}</div></div>`}
function onfTrAns(id,ok){onfSend({t:'tra',id,ok});if(ONF.host)offersUI();else onfToast(ok?'Accepting...':'Answered.')}
function onfHome(){
 const d=$('modal').querySelector('.dash');if(!d)return;const nx=[...d.querySelectorAll('section.cardx')].find(s=>s.querySelector('button[onclick="startGame()"],button[onclick="playNext()"]')),b=nx&&nx.querySelector('.btns');
 const m=onfMatch(0),g=onfRec(m),w=esc(onfWait());let h='';
 if(!R.stage&&nx&&b){
  if(g){const r=onfMyRes(0);h=`<div class="onfres ${r.res>0?'w':r.res<0?'l':''}">${r.res>0?'Won':r.res<0?'Lost':'Tied'} ${r.sc[0]}-${r.sc[1]}</div><p class="onfw">${w||'Working out the rest of the games...'}</p>`}
  else if(!m)h=`<p class="onfw">${w}</p>`;
  else{const o=onfOpp(m,0);if(onfHum(o)){const e=(R.onf.hh||[]).find(x=>x.a===0||x.b===0),i=e?e.i:{},n=esc(onfNm(o)),off=!R.onf.seats[o].on;
    h=`${onfGsLine(m)}<p class="onfw"><b>${n}</b> runs this team. ${off?`${n} is offline right now.`:i[0]=='play'?`You're in the locker room. The game starts as soon as ${n} is in too.`:i[0]=='sim'?`You want to sim it. It happens if ${n} wants that too.`:i[o]=='play'?`${n} is in the locker room, waiting for you!`:i[o]=='sim'?`${n} wants to sim it.`:'You both have to be here for it to start.'}</p>
     <div class="btns">${i[0]=='play'?B("onfSend({t:'here',v:0});lobby()",'Leave the locker room'):B('startGame()',i[o]=='play'?'Play now':"I'm ready to play",'go')}${i[0]=='sim'?B("onfSend({t:'here',v:0});lobby()","Don't sim"):B('simGame()',i[o]=='sim'?'Yes, sim it':'Sim it')}</div>`}
   else{b.querySelectorAll('button').forEach(x=>{if(/simRest/.test(x.getAttribute('onclick')||''))x.remove()});const l=onfWaitL();b.insertAdjacentHTML('afterend',`<p class="onfw">The week ends when everybody has played. ${l.length>1?`Still to play: ${esc(onfWho(l))}.`:l[0]===0&&onfHumans().length>1?'Everybody else is waiting for you.':''}</p>`)}}
  if(h){b.insertAdjacentHTML('beforebegin',h);b.remove()}}
 else if(b&&R.stage&&w)b.insertAdjacentHTML('afterend',`<p class="onfw">${w}</p>`);
 const inn=(R.onf.tr||[]).filter(x=>x.t===0).length;
 const c=card('Online league',`<p>Join code <b class="onfcode">${esc(ONF.code)}</b></p><table class="mini">${onfHumans().map(k=>`<tr${k?'':' class="me"'}><td>${esc(onfNm(k))}</td><td class="dim">${esc(R.lg.t[k].ab||tAbbr(R.lg.t[k].n))}</td><td>${onfDoing(k)}</td></tr>`).join('')}</table>
  ${inn?`<p class="onfo">${inn} trade offer${inn>1?'s':''} from a friend. ${B('offersUI()','Look','go')}</p>`:''}<div class="btns">${B('onfUI()','League page')}</div>`);
 if(nx)nx.insertAdjacentHTML('afterend',c);else d.insertAdjacentHTML('afterbegin',c)}
function onfUI(){VW.page='ol';ctx='hub';const host=ONF.host,hs=onfHumans();
 modal(`${nav()}<h1>Online league</h1><div class="onfjoin"><span>Join code</span><b>${esc(ONF.code)}</b>${B('onfCopy()','Copy invite link','go')}</div>
 <p class="dim">Anyone with the code can join and take a team nobody has. ${R.stage?`Right now: ${onfWhere()}.`:`Season ${R.season}, ${onfWhere()}.`} ${esc(onfWait())}</p>
 <table><tr><th>Player</th><th>Team</th><th>Record</th><th>Now</th><th></th></tr>${hs.map(k=>`<tr${k?'':' class="me"'}><td><b>${esc(onfNm(k))}</b>${onfSw(k,ONF.me)===0?' <span class="dim">(host)</span>':''}${k?'':' <span class="dim">(you)</span>'}</td><td><a href="#" onclick="rosterUI(${k});return false">${esc(R.lg.t[k].n)}</a></td><td>${rec3(R.lg.t[k])}</td><td>${onfDoing(k)}</td>
  <td>${k?B(`VW.tr=null;tradeUI(${k})`,'Trade'):''}${k&&host?B(`onfKick(${k})`,'Give their team to the computer'):''}</td></tr>`).join('')}</table>
 <h3>How it works</h3><p class="small">Everybody plays (or sims) their own game each week, and the next week starts when all of them are done. If two of you play each other, you both have to be there. A trade offer to a friend is theirs to accept or decline. ${host?'If a friend leaves, the computer takes their team. The league is saved on this computer, and it is only open while you have it open. When you come back, open it from your Online franchise saves: the code stays the same.':"If you leave, the computer takes your team. The league lives on the host's computer, so it is open when they have it open."}</p>
 <div class="btns">${B('onfLeave()',host?'Save and close the league':'Leave the league')}</div>`);onfMark('onfUI')}
function onfKick(k){if(confirm(`Give the ${R.lg.t[k].n} to the computer? ${onfNm(k)} can take them back later with the join code.`)){onfAi(k,'is out');onfUI()}}
function onfCopy(){const u=onfHref({join:ONF.code}),ask=()=>prompt('Invite link',u);try{navigator.clipboard.writeText(u).then(()=>onfToast('Invite link copied.'),ask)}catch(e){ask()}}
// the season is over: the awards, for everybody but the host (the game shows the host its own page)
function onfSeasonUI(){const A=(R.awards||[]).slice(-1)[0];if(!A)return lobby();
 modal(`<h1>Season ${A.s} is over</h1><p>${lastMsg}</p><h3>Awards</h3><table>${A.list.map(x=>`<tr><td>${x.a}</td><td>${x.g} ${x.n}</td><td>${TN(x.tid)}</td><td>${x.line}</td></tr>`).join('')}</table><p>Next up: the draft. Everybody makes their own picks. Then you re-sign your players and free agency opens.</p><div class="grid">${B('draftUI()','Go to the draft','big')}</div>`)}
NAVF.splice(1,0,['ol','onfUI()','Online league']);
{const f=shellHTML;shellHTML=function(...a){let r=f.apply(this,a);const n=ONF.on?(R.onf.tr||[]).filter(x=>x.t===0).length:0;if(n)r=r.replace(/(onclick="offersUI\(\)">)([^<]*)/,`$1$2 <b class="onfn">${n}</b>`);return r}}
// settings: the offline save tools don't belong here, and the league's own settings are the host's
{const f=settingsUI;settingsUI=function(...a){const r=f.apply(this,a);if(ONF.on)try{const pg=$('mainpg')||$('modal').firstElementChild,cut=[/^Your save/,/^Saves/,/slots$/,/^Backups/,/^Game mode/,/^Cheats/,/^New (league|career)/];if(!ONF.host)cut.push(/^Difficulty/,/^Quarter length/);let off=0;
 [...pg.children].forEach(e=>{if(e.tagName=='H3')off=cut.some(x=>x.test(e.textContent));if(off)e.remove()});
 const h=pg.querySelector('h1');if(h)h.insertAdjacentHTML('afterend',`<p class="small dim">${ONF.host?'You are the host: difficulty and quarter length are for the whole league. It saves by itself on this computer.':'Difficulty and quarter length are up to the host.'}</p>`)}catch(e){console.error(e)}return r}}
{const f=firedUI;firedUI=function(...a){if(ONF.on){delete R.fired;return lobby()}return f.apply(this,a)}}

// keep the page on screen up to date, without taking anything out of your hands
function onfSoon(){if(!onfRfT)onfRfT=setTimeout(()=>{onfRfT=null;try{onfRefresh()}catch(e){console.error(e)}},60)}
function onfRefresh(){onfPill();if(!ONF.on||ONF.fr||(G&&G.live)||$('modal').hidden)return;const e=$('onfpg');if(!e)return;
 const a=document.activeElement;if(a&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)&&$('modal').contains(a)&&a.type!='checkbox')return;
 const p=$('mainpg'),y=p?p.scrollTop:0;let f=e.dataset.f;if(/draftUI|resignUI/.test(f))f=R.stage=='draft'?'draftUI':R.stage=='resign'?'resignUI':R.stage=='fa'?'faUI':'dashHome';globalThis[f]();const q=$('mainpg');if(q)q.scrollTop=y}

// ---------- the little status button, and notes ----------
function onfPill(){const e=$('onfpill');if(!e)return;const live=G&&G.live&&$('modal').hidden;if(!ONF.on||ONF.fr||live&&!ONF.lost){e.hidden=true;return}e.hidden=false;
 const w=onfWaitL(),n=onfHumans().length;e.className=ONF.lost||ONF.shut?'bad':'';
 e.innerHTML=ONF.lost?'Reconnecting...':ONF.shut?`Room closed: ${esc((ONF.st||[''])[0])}`:`<b>${esc(ONF.code)}</b> · ${n} player${n==1?'':'s'}${w.length?` · ${w.includes(0)?'your turn':'waiting for '+esc(onfWho(w))}`:''}`}
function onfToast(t,bad,go){if(!t)return;const b=$('onftoast');if(!b)return;const e=document.createElement(go?'button':'div');e.className=bad?'bad':'';e.textContent=t;
 if(go)e.onclick=()=>{e.remove();if(!(G&&G.live)&&!ONF.fr)go=='offers'?offersUI():lobby()};b.appendChild(e);while(b.children.length>4)b.firstChild.remove();setTimeout(()=>e.remove(),bad||go?8000:5000)}

// ---------- the start screens (over the page) ----------
function onfOv(h,cls){const o=$('onfov');o.hidden=!h;o.className=cls||'';o.innerHTML=h?`<div class="onfbox">${h}</div>`:'';if(h)o.scrollTop=0}
const onfSt=()=>`<p id="onfst"></p>`;
async function onfStart(note,bad,code){
 let L=[];try{L=await olList()}catch(e){}let last=null;try{last=JSON.parse(localStorage.getItem('onfLast'))}catch(e){}
 if(last&&(!last.code||L.some(x=>x.code===last.code)))last=null;code=code||'';
 onfOv(`<button onclick="olSwitch()">Offline</button><h1>Online franchise</h1><p class="dim">One league, you and your friends. Everybody runs a team, everybody plays their games, and the week ends when you are all done.</p>
 ${note?`<p class="onfnote ${bad?'bad':''}">${esc(note)}</p>`:''}
 <label class="onfl">Your name <input id="onfnm" maxlength="16" value="${esc(ONF.name)}" placeholder="Player"></label>
 <div class="onfcols"><section><h2>New league</h2><p>You are the host. You get a join code for your friends, and the league is saved on this computer.</p><button class="go" onclick="onfNewUI()">Create a league</button></section>
 <section><h2>Join a friend</h2><p>Type the code they gave you.</p><input id="onfcd" class="onfcin" maxlength="4" placeholder="CODE" value="${esc(code)}" autocapitalize="characters" autocomplete="off" onkeydown="if(event.key=='Enter')onfJoinGo()"><button class="go" onclick="onfJoinGo()">Join</button></section></div>
 ${last?`<p class="small dim">Last time: ${esc(onfTxt(String(last.team||'')))} in ${esc(onfTxt(String(last.host||'')))}'s league. <button onclick="$('onfcd').value='${esc(String(last.code).replace(/[^A-Z0-9]/g,''))}';onfJoinGo()">Join it again</button></p>`:''}
 <h2>Your leagues</h2>${L.length?`<table>${L.map(x=>`<tr><td><b>${esc(x.info.team)}</b><div class="small dim">${x.info.who&&x.info.who.length?'with '+esc(x.info.who.join(', ')):'just you so far'}</div></td><td>Season ${x.info.season|0} · ${esc(x.info.rec)}</td><td class="onfcode">${x.code}</td><td><button class="go" onclick="onfNmGet();onfOpenSave('${x.code}')">Open</button><button onclick="onfDel('${x.code}')">Delete</button></td></tr>`).join('')}</table>`:'<p class="dim">Leagues you create show up here.</p>'}
 ${onfSt()}`)}
function onfNmGet(){const e=$('onfnm');if(e){ONF.name=onfName(e.value);try{localStorage.setItem('goName',ONF.name)}catch(x){}}return ONF.name}
async function onfDel(c){if(!confirm(`Delete league ${c}? This cannot be undone.`))return;try{await mlDel(onfSaveKey(c))}catch(e){}onfStart()}
function onfJoinGo(){const c=($('onfcd').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!=4)return onfStatus('Codes are 4 letters or numbers.','bad');onfJoin(c,onfNmGet())}
// a new league: settings, then a team
const ONFN={ql:2,df:1,sl:17,k:-1,fd:0,wk:0,pk:0};
function onfNewUI(){onfNmGet();const sel=(k,o)=>`<select onchange="ONFN.${k}=+this.value">${o.map(([v,n])=>`<option value="${v}" ${ONFN[k]==v?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
 const T=R.lg.t.map((t,i)=>({i:t.tm!=null?t.tm:i,n:t.n,ab:t.ab||tAbbr(t.n),col:teamCol(i),r:Math.round(teamR(i)),c:t.c,d:t.d}));
 onfOv(`<button onclick="onfStart()">&larr; Back</button><h1>New league</h1><div class="onfset"><label>Quarters ${sel('ql',[[1,'1 min'],[2,'2 min'],[3,'3 min'],[4,'4 min'],[6,'6 min'],[8,'8 min']])}</label><label>Difficulty ${sel('df',DIFFS.map((x,i)=>[i,x.n]))}</label><label>Season ${sel('sl',[[17,'17 games'],[12,'12 games'],[8,'8 games']])}</label><label>Rosters ${sel('fd',[[0,'The normal teams'],[1,'Fantasy draft: pick every player']])}</label><label>Time for a week ${sel('wk',ONF_WKT)}</label><label>Time for a draft pick ${sel('pk',ONF_PKT)}</label></div>
 <h2>Pick your team</h2>${onfGrid(T,'onfMake')}${onfSt()}`)}
function onfGrid(T,fn){let h='';for(const c of[0,1])for(const d of[0,1,2,3]){const l=T.filter(t=>t.c===c&&t.d===d);if(!l.length)continue;
  h+=`<div class="onfg">${l.map(t=>{const col=(Array.isArray(t.col)?t.col:[]).map(x=>/^#[0-9a-f]{3,8}$/i.test(x)?x:'#334155'),off=t.by||t.busy;return`<button ${off?'disabled':''} onclick="${fn}(${t.i|0})" style="border-color:${col[2]||'#334155'}"><i style="background:linear-gradient(135deg,${col[0]||'#334155'},${col[1]||'#1e293b'})">${esc(t.ab||'')}</i><b>${esc(t.n)}</b><small>rating ${t.r|0}${t.rec&&t.rec!='0-0'?' · '+esc(t.rec):''}</small>${t.by?`<em>${esc(t.by)}</em>`:t.busy?'<em>in a game right now</em>':''}</button>`}).join('')}</div>`}return h}
function onfMake(k){
 if(ONF.on||ONF.making)return;ONF.making=1;
 if(R.tmPick)tmPick(k);   // your team moves into place 0, with its division
 R.diff=ONFN.df;R.qlen=ONFN.ql;if(ONFN.sl<17){R.slen=ONFN.sl;R.lg.sched=mkSched(ONFN.sl)}
 if(R.cst&&R.cst[0]){R.st={oc:R.cst[0].oc,dc:R.cst[0].dc,sc:0};['oc','dc'].forEach(x=>{if(R.coach&&R.coach[x])R.coach[x].lv=R.st[x]})}   // everybody starts with the coaches their team has
 try{pwSnap();devSnap(-1)}catch(e){}
 R.onf={code:'',seats:{0:{n:ONF.name,on:1}},gm:[],tr:[],hh:[],gs:[],t3:[],tm:{wk:ONFN.wk,pk:ONFN.pk}};R.onfh={tok:{},gone:{},priv:{},pid:{},snap:[]};
 if(ONFN.fd)onfFanMake();
 onfOv(`<h1>Opening your league...</h1>${onfSt()}<div class="btns"><button onclick="netHost(onfHostCb,ONF.name)">Try again</button><button onclick="location.href=onfHref({})">Back</button></div>`);netHost(onfHostCb,ONF.name)}
function onfCodeUI(){onfOv(`<h1>Your league is open</h1><p>Give your friends this code. They press <b>Online</b>, type it, and pick a team.</p><div class="onfbig">${esc(ONF.code)}</div>
 <div class="btns"><button class="go" onclick="onfCopy()">Copy invite link</button><button onclick="onfOv('');lobby()">Go to my team</button></div><p class="small dim">Friends can join any time while you have the league open. You find the code again on the League page.</p>`,'pop')}
// a friend who joined: pick a team
function onfPickUI(){const L=ONF.lob;if(!L)return;const who=(L.teams||[]).filter(t=>t.by);
 onfOv(`<button onclick="netSend({t:'bye'});setTimeout(()=>location.href=onfHref({}),200)">&larr; Leave</button><h1>${esc(L.host)}'s league</h1><p>Season ${L.season|0}, ${esc(L.where)}. Already in: ${esc(who.map(t=>`${t.by} (${t.ab||t.n})`).join(', '))}.</p><h2>Pick your team</h2>${onfGrid(L.teams||[],'onfTake')}${onfSt()}`)}
function onfTake(i){netSend({t:'take',i});onfStatus('Getting your team ready...')}

// ---------- start ----------
(function(){
 const q=new URLSearchParams(location.search),P=document.createElement('div');P.innerHTML='<button id="onfpill" hidden onclick="onfUI()"></button><div id="onftoast"></div><div id="onfov" hidden></div>';while(P.firstChild)document.body.appendChild(P.firstChild);
 try{ONF.name=onfName(localStorage.getItem('goName')||'');if(ONF.name=='Player')ONF.name='';ONF.tok=localStorage.getItem('onfTok')||'';
  if(!/^[A-Za-z0-9]{8,24}$/.test(ONF.tok)){ONF.tok=Array.from({length:16},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join('');localStorage.setItem('onfTok',ONF.tok)}}catch(e){}
 const host=(q.get('host')||'').toUpperCase(),join=(q.get('join')||'').toUpperCase().slice(0,4);
 if(host&&ONHAND&&R&&R.onf&&R.onf.code===host){ONF.code=host;ONF.name=ONF.name||R.onf.seats[0].n;
  // the copy in this tab can be older than the save (another tab had the league open since): then start from the save
  mlGet(onfSaveKey(host)).catch(()=>null).then(v=>{if(v&&v.when>ONHAND.when+2000)return onfOpenSave(host);onfHostUp();onfSaveSoon();netHost(onfHostCb,ONF.name,0,host)});onfOv(`<h1>Opening your league...</h1>${onfSt()}`);return}
 if(host){onfOv('<h1>Opening your league...</h1>');onfOpenSave(host);return}
 onfStart('',0,join).then(()=>{let l=null;try{l=JSON.parse(localStorage.getItem('onfLast'))}catch(e){}
  if(join&&ONF.name&&l&&l.code===join)onfJoinGo();else if(q.get('new'))onfNewUI()})})();
