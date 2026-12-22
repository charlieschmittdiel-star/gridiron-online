'use strict';
// Gridiron Lab, Online franchise, part 6: more ways to build a team (online/franchise.html, after onf-plus.js).
//   Counteroffers       a new offer that takes the place of the one it answers (onfTrade in onf-host.js, m.ctr)
//   The trade block     each person's list of players they would move (seat.blk)
//   3-team trades       R.onf.t3: everybody in it has to say yes; a computer team says what it thinks of its part
//   The fantasy draft   a new league where every player is picked (R.stage 'fan', R.onf.fan)

// ---------- counteroffers ----------
function onfCounter(id){const x=(R.onf.tr||[]).find(o=>o.id===id&&o.t===0);if(!x)return offersUI();VW.tr={t:x.f,a:x.b.slice(),b:x.a.slice(),pa:x.pb.slice(),pb:x.pa.slice(),ctr:x.id};tradeUI()}
{const f=tradeUI;tradeUI=function(...a){if(ONF.on&&R.stage=='fan')return onfFanUI();const r=f.apply(this,a),tr=VW.tr,p=$('mainpg');if(ONF.on&&!ONF.ctx&&tr&&tr.ctr&&p&&p.querySelector('h1'))p.querySelector('h1').insertAdjacentHTML('afterend',`<p class="onfw">Your counteroffer to ${esc(onfNm(tr.t))}. Change it, then send it: it takes the place of their offer.</p>`);return r}}

// ---------- the trade block ----------
ONF.rx.blk=(k,m)=>{const s=R.onf.seats[k],id=+m.id,p=R.pl.find(q=>q.id===id&&q.tid===k);if(!p)return 0;s.blk=(s.blk||[]).filter(x=>x!==id);if(m.v)s.blk=s.blk.concat([id]).slice(-12)};
{const f=onfTrim;onfTrim=function(){f();const own=new Map(R.pl.map(p=>[p.id,p.tid]));onfHumans().forEach(k=>{const s=R.onf.seats[k];if(s.blk&&s.blk.some(id=>own.get(id)!==k))s.blk=s.blk.filter(id=>own.get(id)===k)});
 if((R.onf.t3||[]).length)R.onf.t3=R.onf.t3.filter(x=>onfHum(x.f)&&onfTrOpen()&&onfT3Get(x)&&x.ts.every(t=>onfHum(t)||x.ok[t]));
 if((R.onf.gs||[]).length)R.onf.gs=R.onf.gs.filter(g=>onfHum(g.a)&&onfHum(g.b))}}
const onfPlT=p=>`${esc(p.g)} ${esc(p.n)}`,onfPlI=p=>`${ovr(p)} overall, age ${p.age}, ${M$(p.sal)} thru ${p.exp}`;
function onfBlockUI(){VW.page='ol';const mine=(R.onf.seats[0].blk||[]);
 modal(`${nav()}<h1>Trade block</h1><p class="dim">Show your friends which players you would trade.</p>
 ${onfHumans().filter(k=>k).map(k=>{const L=(R.onf.seats[k].blk||[]).map(id=>R.pl.find(p=>p.id===id)).filter(Boolean);return`<h3>${esc(onfNm(k))} (${esc(R.lg.t[k].n)})</h3>${L.length?`<table>${L.map(p=>`<tr><td>${plink(p,onfPlT(p))}</td><td>${onfPlI(p)}</td><td>${onfTrOpen()?B(`VW.tr={t:${k},a:[],b:[${p.id}],pa:[],pb:[]};tradeUI()`,'Make an offer','go'):''}</td></tr>`).join('')}</table>`:'<p class="dim">Nobody on the block.</p>'}`}).join('')||'<p class="dim">No friends in the league yet.</p>'}
 <h3>Your players</h3><table>${teamPl(0).sort((a,b)=>ovr(b)-ovr(a)).map(p=>{const on=mine.includes(p.id);return`<tr class="${on?'me':''}"><td>${plink(p,onfPlT(p))}</td><td>${onfPlI(p)}</td><td>${B(`onfSend({t:'blk',id:${p.id},v:${on?0:1}});if(ONF.host)onfBlockUI()`,on?'Take off':'Put on the block')}</td></tr>`}).join('')}</table>
 <div class="btns">${B('onfUI()','Back to the league page')}</div>`);onfMark('onfBlockUI')}

// ---------- 3-team trades ----------
// everything that moves, looked up: [[player or pick, from, to]], or null when something has moved since
function onfT3Get(x){const o=[];for(const[c,id,a,b]of x.mv){const q=c=='p'?R.pl.find(p=>p.id===id&&p.tid===a):R.picks.find(k=>pkKey(k)===id&&k.own===a);if(!q)return null;o.push([c,q,a,b])}return o}
// is it allowed (cap, roster size), and would computer team t do it? returns '' or what is wrong
function onfT3Bad(x,pay){const g=onfT3Get(x);if(!g)return'Somebody in it has moved.';const T=[x.f,...x.ts],iq=IQ(),mar=[-.12,.04,.14,.26][R.diff];
 for(const t of T){const inn=g.filter(m=>m[3]===t),out=g.filter(m=>m[2]===t),nm=R.lg.t[t].n,sal=l=>l.reduce((s,m)=>s+(m[0]=='p'?m[1].sal:0),0),cnt=l=>l.filter(m=>m[0]=='p').length,v=l=>l.reduce((s,m)=>s+(m[0]=='p'?pval(m[1],iq):pickVal(m[1],iq)),0);
  if(!inn.length||!out.length)return`The ${nm} have to give something and get something.`;
  if(sal(inn)>sal(out)&&pay(t)-sal(out)+sal(inn)>R.cap)return`That puts the ${nm} over the salary cap.`;
  if(cnt(inn)>cnt(out)&&teamPl(t).length-cnt(out)+cnt(inn)>MAXROS)return`That gives the ${nm} too many players (${MAXROS} at most).`;
  if(!onfHum(t)&&v(inn)<v(out)*(1+mar)+.5)return`The ${nm} say no: they want more value back.`}
 return''}
ONF.rx.t3=(k,m)=>{const no=w=>{onfTell(k,{t:'note',x:w,bad:1});return 0};if(!onfTrOpen())return no('Trading is closed right now.');
 const ts=(Array.isArray(m.ts)?m.ts:[]).map(Number),T=[k,...ts];if(ts.length!=2||new Set(T).size!=3||!ts.every(t=>Number.isInteger(t)&&t>=0&&t<32)||!ts.some(onfHum))return no('Pick two other teams, one of them a friend.');
 const mv=(Array.isArray(m.mv)?m.mv:[]).slice(0,60).map(q=>[q[0]=='k'?'k':'p',q[0]=='k'?String(q[1]):+q[1],+q[2],+q[3]]);if(!mv.every(q=>T.includes(q[2])&&T.includes(q[3])&&q[2]!==q[3])||new Set(mv.map(q=>q[0]+q[1])).size!=mv.length)return no("That trade doesn't work.");
 const x={id:0,f:k,ts,mv,ok:{[k]:1}},bad=onfT3Bad(x,onfPay);if(bad)return no(bad);ts.forEach(t=>{if(!onfHum(t))x.ok[t]=1});
 R.onf.t3=(R.onf.t3||[]).filter(o=>o.f!==k);x.id=R.onf.trn=(R.onf.trn||0)+1;R.onf.t3.push(x);
 ts.filter(onfHum).forEach(t=>onfTell(t,{t:'note',x:`${onfNm(k)} wants a 3-team trade with you.`,go:'offers'}));onfTell(k,{t:'note',x:'3-team trade sent. It happens when everybody says yes.'})};
ONF.rx.t3a=(k,m)=>{const x=(R.onf.t3||[]).find(o=>o.id===(m.id|0)),T=x?[x.f,...x.ts]:[];if(!x||!T.includes(k)||!onfHum(k))return 0;const drop=()=>{R.onf.t3=R.onf.t3.filter(o=>o!==x)},all=(w,b)=>T.filter(onfHum).forEach(t=>onfTell(t,{t:'note',x:w,bad:b}));
 if(!m.ok){drop();all(x.f===k?`${onfNm(k)} took back the 3-team trade.`:`${onfNm(k)} turned down the 3-team trade.`,1);return}
 x.ok[k]=1;if(!T.every(t=>x.ok[t])){all(`${onfNm(k)} said yes to the 3-team trade.`);return}
 const bad=onfTrOpen()?onfT3Bad(x,onfPay):'Trading is closed right now.';drop();if(bad)return all('The 3-team trade is off. '+bad,1);
 const g=onfT3Get(x),say=t=>g.filter(q=>q[3]===t).map(q=>q[0]=='p'?q[1].g+' '+q[1].n:`a ${q[1].s} round ${q[1].rd} pick`).join(', ');g.forEach(([c,q,a,b])=>{if(c=='p'){q.tid=b;q.yt=0}else q.own=b});
 const t=`3-team trade: ${T.map(t=>`the ${R.lg.t[t].n} get ${say(t)}`).join('; ')}.`;onfNewsAll(t);all('The 3-team trade is done!');ONF.post(t)};
function onfT3HTML(x){const T=[x.f,...x.ts],mine=x.ok[0],nm=t=>t?esc(onfHum(t)?`${onfNm(t)} (${R.lg.t[t].n})`:R.lg.t[t].n):'You',g=onfT3Get(x)||[];
 return`<div class="onftr"><b>3-team trade from ${x.f?esc(onfNm(x.f)):'you'}</b>${T.map(t=>`<div><span>${nm(t)} get ${x.ok[t]?'· said yes':'· has to answer'}</span><p>${g.filter(q=>q[3]===t).map(q=>(q[0]=='p'?`${plink(q[1],onfPlT(q[1]))} (${onfPlI(q[1])})`:esc(pkName(q[1])))+` <span>from ${q[2]?esc(R.lg.t[q[2]].n):'you'}</span>`).join('<br>')}</p></div>`).join('')}
 <div class="btns">${!mine?B(`onfSend({t:'t3a',id:${x.id|0},ok:1});if(ONF.host)offersUI()`,'Accept','go'):''}${B(`onfSend({t:'t3a',id:${x.id|0},ok:0});if(ONF.host)offersUI()`,x.f===0?'Take it back':'Decline')}</div></div>`}
{const f=onfDeco;onfDeco=function(n){f(n);if(n=='offersUI'){const L=(R.onf.t3||[]).filter(x=>x.f===0||x.ts.includes(0)),h=$('modal').querySelector('#mainpg h1');if(h&&L.length)h.insertAdjacentHTML('afterend',`<h3>3-team trades</h3>${L.map(onfT3HTML).join('')}`)}}}
function onfT3UI(){VW.page='ol';if(!onfTrOpen())return modal(`${nav()}<h1>3-team trade</h1><p>Trading is closed right now.</p>${B('onfUI()','Back')}`);
 const hs=onfHumans().filter(k=>k);if(!hs.length)return modal(`${nav()}<h1>3-team trade</h1><p>You need a friend in the league for this.</p>${B('onfUI()','Back')}`);
 const x=VW.t3=VW.t3||{ts:[hs[0],hs[1]||R.lg.t.findIndex((t,i)=>i&&i!==hs[0])],mv:{}},T=[0,...x.ts],nm=t=>t?R.lg.t[t].n:'You',sel=i=>`<select onchange="VW.t3.ts[${i}]=+this.value;VW.t3.mv={};onfT3UI()">${R.lg.t.map((t,j)=>j&&j!==x.ts[1-i]?`<option value="${j}" ${j===x.ts[i]?'selected':''}>${esc(t.n)}${onfHum(j)?` (${esc(onfNm(j))})`:''}</option>`:'').join('')}</select>`;
 const mv=onfT3Mv(),bad=mv.length?x.ts.some(onfHum)?onfT3Bad({f:0,ts:x.ts,mv},t=>payroll(t)):'One of the two has to be a friend.':'Say where each player or pick goes.';
 const pick=(key,t,l)=>`<label class="ck"><select onchange="onfT3Set('${key}',this.value)"><option value="">stays</option>${T.filter(q=>q!==t).map(q=>`<option value="${q}" ${x.mv[key]&&x.mv[key][1]===q?'selected':''}>to ${q?esc(R.lg.t[q].ab||tAbbr(R.lg.t[q].n)):'you'}</option>`).join('')}</select> ${l}</label>`;
 modal(`${nav()}<h1>3-team trade</h1><div class="row">You, ${sel(0)} and ${sel(1)}</div><p class="${bad?'warn':'good'}"><b>${bad?esc(bad):'Ready to send.'}</b></p><div class="btns"><button class="go" ${bad?'disabled':''} onclick="onfT3Go()">Send it</button>${B('VW.t3.mv={};onfT3UI()','Clear')}${B('VW.t3=null;onfUI()','Back')}</div>
 <div class="cols">${T.map(t=>`<div><h3>${esc(nm(t))}</h3>${teamPl(t).sort((a,b)=>ovr(b)-ovr(a)).map(p=>pick('p:'+p.id+':'+t,t,`${onfPlT(p)} ${p.age}y ${ovr(p)} ${M$(p.sal)}`)).join('')}${R.picks.filter(k=>k.own===t).map(k=>pick('k:'+pkKey(k)+':'+t,t,esc(pkName(k)))).join('')}</div>`).join('')}</div>`)}
function onfT3Set(k,v){const m=VW.t3.mv;if(v==='')delete m[k];else m[k]=[+k.split(':')[2],+v];onfT3UI()}
const onfT3Mv=()=>Object.keys(VW.t3.mv).map(k=>{const[c,id]=k.split(':'),[a,b]=VW.t3.mv[k];return[c,c=='p'?+id:id,a,b]});
function onfT3Go(){const k=ONF.me;onfSend({t:'t3',ts:VW.t3.ts.map(t=>onfSw(t,k)),mv:onfT3Mv().map(q=>[q[0],q[0]=='k'?onfSwPk(q[1],k):q[1],onfSw(q[2],k),onfSw(q[3],k)])});VW.t3=null;offersUI()}
{const f=onfHome;onfHome=function(...a){const r=f.apply(this,a),n=(R.onf.t3||[]).filter(x=>x.ts.includes(0)&&!x.ok[0]).length,c=$('modal').querySelector('.dash .onfcode');if(n&&c)c.closest('section').insertAdjacentHTML('beforeend',`<p class="onfo">A 3-team trade needs your answer. ${B('offersUI()','Look','go')}</p>`);return r}}

// ---------- the fantasy draft ----------
// Every player goes into one pool (tid -2, like draft prospects) and the 32 teams pick in a snake: 1 to 32, then 32 to 1.
// R.onf.fan {on, ord [teams], i: the pick we are at, n: rounds, log}. The host starts it when the friends are in.
const onfFanAt=(F,i)=>{const r=i/32|0,c=i%32;return F.ord[r%2?31-c:c]},onfFanOn=()=>R.stage=='fan'&&!!R.onf.fan.on;
const onfFanV=p=>(ovr(p)*.62+ovr(p,1)*.38)*Math.sqrt(POSV[p.g]);
function onfFanMake(){   // (called when a league is made, before it opens)
 const ord=[...Array(32).keys()];for(let i=31;i>0;i--){const j=rnd()*(i+1)|0;[ord[i],ord[j]]=[ord[j],ord[i]]}let n=0;
 R.pl.forEach(p=>{if(p.tid>=0){p.tid=-2;p.fz=[0,0];p.yt=0;n++}});R.depth={};R.dAuto={};R.stage='fan';R.onf.fan={on:0,ord,i:0,n:Math.ceil(n/32),log:[]}}
function onfFanCnt(k){const c={};R.pl.forEach(p=>{if(p.tid===k)c[p.g]=(c[p.g]||0)+1});return c}
function onfFanBest(k,pool){const c=onfFanCnt(k),left=R.onf.fan.n-Object.values(c).reduce((a,b)=>a+b,0),must=GR.reduce((a,g)=>a+Math.max(0,NEED[g]-(c[g]||0)),0);let b=null,bs=-1e9;
 for(const p of pool||R.pl){if(p.tid!==-2)continue;const h=c[p.g]||0;if(h>=DEPTH[p.g]||(left<=must&&h>=NEED[p.g]))continue;const v=onfFanV(p)+(h<NEED[p.g]?6:0)-(h>=NEED[p.g]?5:0)+rnd()*3;if(v>bs){bs=v;b=p}}
 return b||R.pl.find(p=>p.tid===-2)||null}
function onfFanPick(k,p){const F=R.onf.fan;if(!onfFanOn()||onfFanAt(F,F.i)!==k||!p||p.tid!==-2)return false;p.tid=k;delete p.fz;p.yt=0;F.log.unshift([F.i+1,R.lg.t[k].ab||tAbbr(R.lg.t[k].n),p.g+' '+p.n,ovr(p)]);F.log.length=Math.min(F.log.length,16);F.i++;return true}
// host: the computer teams (and friends on auto) pick until somebody has to choose. true: the draft is over
function onfFanRun(){const F=R.onf.fan;if(!onfFanOn())return false;const pool=R.pl.filter(p=>p.tid===-2);
 while(F.i<F.n*32&&pool.some(p=>p.tid===-2)){const k=onfFanAt(F,F.i);if(onfHum(k)&&!R.onf.seats[k].auto)return false;onfFanPick(k,onfFanBest(k,pool))}
 // done: fill holes, and make every team fit under the cap (the salaries came with the players)
 R.pl.forEach(p=>{if(p.tid===-2){p.tid=-1;delete p.fz}});R.stage=null;delete R.onf.fan;for(let t=0;t<32;t++)autoFill(t);
 for(let t=0;t<32;t++){const pay=payroll(t),lim=R.cap*.96;if(pay>lim)teamPl(t).forEach(p=>{p.sal=Math.max(MINSAL,Math.round(p.sal*lim/pay*10)/10)})}
 onfHumans().forEach(k=>onfCtx(k,()=>{R.depth={};R.dAuto={};try{pwSnap();devSnap(R.lg.wk-1)}catch(e){}addNews('The fantasy draft is over. Season 1 begins.')}));onfReady0();ONF.post('The fantasy draft is over. Good luck!');onfNote('newseason');return true}
{const f=onfStep;onfStep=function(){return R.stage=='fan'?onfFanRun():f()}}
ONF.rx.fgo=k=>{if(k||R.stage!='fan'||R.onf.fan.on)return 0;R.onf.fan.on=1;onfAll({t:'note',x:'The fantasy draft has started!',ring:1})};
ONF.rx.fpick=(k,m)=>{const p=R.pl.find(q=>q.id===m.id),F=R.onf.fan;if(!onfFanOn()||onfFanAt(F,F.i)!==k)return 0;if(!onfFanPick(k,p)){onfTell(k,{t:'note',x:'He was just taken.',bad:1});return 0}};
ONF.rx.fauto=(k,m)=>{if(R.stage!='fan')return 0;if(m.v)R.onf.seats[k].auto=1;else delete R.onf.seats[k].auto};
const onfFanWait=()=>{const F=R.onf.fan;if(!F.on)return[];const k=onfFanAt(F,F.i);return onfHum(k)?[k]:[]};
function onfFanUI(){VW.page='off';const F=R.onf.fan;if(R.stage!='fan'||!F)return lobby();const s=R.onf.seats[0],mine=F.on&&onfFanAt(F,F.i)===0,c=onfFanCnt(0),me=teamPl(0).length;let nx=-1;for(let i=F.i;i<F.n*32;i++)if(onfFanAt(F,i)===0){nx=i-F.i;break}
 const pool=R.pl.filter(p=>p.tid===-2&&(!VW.fpos||p.g==VW.fpos)).sort((a,b)=>onfFanV(b)-onfFanV(a)).slice(0,40);
 modal(`${nav()}<h1>Fantasy draft</h1>${!F.on?`<p>All players are in the pool. ${F.n} rounds, and the order turns around every round. You pick ${nth(F.ord.indexOf(0)+1)}.</p>${ONF.host?`<p class="onfw">Start it when your friends are in (${onfHumans().length} so far). The join code is <b class="onfcode">${esc(ONF.code)}</b>.</p><div class="btns">${B("onfSend({t:'fgo'})",'Start the draft','go')}</div>`:'<p class="onfw">The host starts the draft when everybody is in.</p>'}`
  :`<p>Pick ${F.i+1} of ${F.n*32}, round ${(F.i/32|0)+1}. ${mine?'<b class="onfw">You are on the clock.</b>':`${esc(onfNm(onfFanAt(F,F.i)))} is picking.${nx>=0?` You pick in ${nx}.`:''}`} <b class="onfclk"></b></p>`}
 <div class="btns">${B(`onfSend({t:'fauto',v:${s.auto?0:1}});onfToast('${s.auto?'You pick yourself again.':'The computer picks for you now.'}')`,s.auto?'Auto draft is on (press to stop)':'Auto draft my picks')}<select onchange="VW.fpos=this.value;onfFanUI()"><option value="">All positions</option>${GR.map(g=>`<option ${VW.fpos==g?'selected':''}>${g}</option>`).join('')}</select></div>
 <p>Your team (${me}): ${GR.map(g=>`<span class="${(c[g]||0)<NEED[g]?'onfo':'dim'}">${g} ${c[g]||0}/${NEED[g]}</span>`).join(' · ')}</p>
 <table><tr><th>Pos</th><th>Name</th><th>Age</th><th>OVR</th><th>POT</th><th>Salary</th><th></th></tr>${pool.map(p=>`<tr><td>${p.g}</td><td>${plink(p,esc(p.n))}</td><td>${p.age}</td><td>${ovr(p)}</td><td>${ovr(p,1)}</td><td>${M$(p.sal)}</td><td>${mine?B(`onfSend({t:'fpick',id:${p.id}})`,'Draft','go'):''}</td></tr>`).join('')}</table>
 <h3>Last picks</h3><p class="small">${F.log.map(l=>`#${l[0]} ${esc(l[1])}: ${esc(l[2])} (${l[3]})`).join('<br>')||'No picks yet.'}</p>`);onfClockDraw();onfMark('onfFanUI')}
['dashHome','draftUI','resignUI','faUI','playNext'].forEach(n=>{const f=globalThis[n];globalThis[n]=function(...a){return ONF.on&&!ONF.ctx&&R&&R.stage=='fan'?onfFanUI():f.apply(this,a)}});
{const f=onfRefresh;onfRefresh=function(){const e=$('onfpg'),n=e&&e.dataset.f;if(ONF.on&&n=='onfFanUI'&&R.stage!='fan'&&!ONF.fr&&!$('modal').hidden){onfPill();return lobby()}return f()}}
{const f=shellHTML;shellHTML=function(...a){const r=f.apply(this,a);return ONF.on&&R.stage=='fan'?r.replace('>Offseason</button>','>Fantasy draft</button>'):r}}
// the scrimmage running behind the menus needs full teams: it stands still while nobody has players yet
{const f=gameTick;gameTick=function(...a){if(ONF.on&&R&&R.stage=='fan'&&!(G&&G.live))return;return f.apply(this,a)}}
