'use strict';
// Gridiron Lab, Online franchise, part 2: the host's side (online/franchise.html). See onf-sync.js for how it fits together.
//
// Everything that moves the league along happens here, and only when every human team is ready:
//   a week / a playoff round   when each human's game is played (or simmed)   onfWeek, onfPoRound
//   the draft                  computer teams pick by themselves, each human makes their own picks   onfDraft
//   re-signing                 when everybody pressed Done
//   free agency                to the day everybody has asked for (the smallest one)
// onfCheck() looks at where the league is and does whatever is ready. It is called after anything that could matter.
//
// The game's own functions do the work. They were written for one human (team 0), so for each other human the parts
// about "your team" run again with their team swapped into place 0 (onfCtx): finances, morale, news, the owner.
// A human team is never run by the computer's team logic (cpuSign and friends skip it).

const ONF_HOLD=60000;   // how long a dropped friend's team waits for them before the computer takes over
const onfHum=k=>!!(R&&R.onf&&R.onf.seats&&R.onf.seats[k]);
const onfHumans=()=>Object.keys(R.onf.seats).map(Number).sort((a,b)=>a-b);
const onfNm=k=>onfHum(k)?R.onf.seats[k].n:R.lg.t[k].n;
const onfHost=()=>ONF.on&&ONF.host&&!ONF.ctx;
const onfKey=()=>R.season+'|'+(R.lg.po?'p'+R.lg.po.rd:R.lg.wk);   // which round of games this is

// ---------- as team k ----------
function onfCtx(k,fn){
 if(!k)return fn();
 const mine=onfPrivTake(),lm=lastMsg,pv=ONF.priv[k]=ONF.priv[k]||{};
 onfSwapAll(k);onfPrivPut(pv);lastMsg=pv._msg||'';ONF.ctx=1;
 try{return fn()}finally{
  const np=onfPrivTake();np._msg=lastMsg;np._md=np._msg!==pv._msg||pv._md;ONF.priv[k]=np;
  onfSwapAll(k);onfPrivPut(mine);lastMsg=lm;ONF.ctx=0;R.onfh.priv=ONF.priv}}
// a small change to somebody's own things: fn gets an object with them (R itself for the host)
function onfMine(k,fn){if(!k)fn(R);else if(ONF.priv[k])fn(ONF.priv[k])}
function onfNews(k,t){if(!k)return addNews(t);onfMine(k,o=>{o.news=o.news||[];o.news.unshift({s:R.season,w:R.lg.wk,t});if(o.news.length>30)o.news.length=30})}
const onfNewsAll=t=>onfHumans().forEach(k=>onfNews(k,t));
// a new person's own things, for the team that is in place 0 right now (called inside onfCtx)
function onfFresh(hist){const c=(R.cst&&R.cst[0])||{oc:0,dc:0};
 Object.assign(R,{pts:3,st:{oc:c.oc,dc:c.dc,sc:0},depth:{},dAuto:{},dead:[],news:[],hist:hist||[]});R.lg.res=[];
 gmInit();if(R.fin&&typeof f2Ensure=='function')f2Ensure();
 try{pwSnap();devSnap(R.lg.wk-1)}catch(e){}
 lastMsg='Welcome to the league.';addNews(`Welcome to ${R.lg.t[0].n} football. Your friends are watching.`)}

// ---------- the computer leaves human teams alone ----------
['cpuInSeason','cpuResign','cpuSign','cpuFill'].forEach(n=>{const f=globalThis[n];globalThis[n]=function(t,...a){return ONF.on&&onfHum(t)?0:f.call(this,t,...a)}});
{const f=genOffer;genOffer=function(...a){const r=f.apply(this,a);if(ONF.on)R.offers=(R.offers||[]).filter(o=>!onfHum(o.t));return r}}   // humans make their own offers
{const f=dvAiCamp;dvAiCamp=function(...a){if(!ONF.on)return f.apply(this,a);const was=R.pl.filter(p=>p.tid>0&&onfHum(p.tid)).map(p=>[p,{...p.sk}]);
 try{return f.apply(this,a)}finally{was.forEach(([p,s])=>{p.sk=s})}}}
{const f=achGet;achGet=function(...a){if(!ONF.ctx)return f.apply(this,a)}}   // achievements are for the person at this computer

// ---------- results ----------
// the game team k plays this round: [a,b], or null (a bye, out of the playoffs, the offseason)
function onfMatch(k){const lg=R.lg;if(R.stage)return null;const has=m=>m.includes(k);
 if(!lg.po)return(lg.sched[lg.wk]||[]).find(has)||null;const po=lg.po;
 if(po.rd>3)return null;if(po.rd==3){const m=[po.al[0][0],po.al[1][0]];return has(m)?m:null}
 for(const L of po.al)if(L.includes(k))return pairs(L,po.rd).find(has)||null;return null}
const onfRec=m=>m?(R.onf.gm||[]).find(g=>(g.a===m[0]&&g.b===m[1])||(g.a===m[1]&&g.b===m[0])):null;
const onfPending=k=>{const m=onfMatch(k);return!!m&&!onfRec(m)};
const onfOpp=(m,k)=>m[0]===k?m[1]:m[0];
function onfRecord(k,o,sc,w){R.onf.gm=(R.onf.gm||[]).concat([{a:k,b:o,sa:sc[0],sb:sc[1],w}]);
 R.onf.hh=(R.onf.hh||[]).filter(h=>h.a!==k&&h.b!==k&&h.a!==o&&h.b!==o);[k,o].forEach(x=>{if(onfHum(x))delete R.onf.seats[x].pl});onfGsDel(k,o)}
// a player vs player game that stopped halfway: where it was (R.onf.gs, for everybody) and the game itself (R.onfh.snap)
const onfPair=(l,k,o)=>(l||[]).find(x=>(x.a===k&&x.b===o)||(x.a===o&&x.b===k));
function onfGsDel(k,o){R.onf.gs=(R.onf.gs||[]).filter(x=>x!==onfPair(R.onf.gs,k,o));const h=R.onfh;if(h&&h.snap)h.snap=h.snap.filter(x=>x!==onfPair(h.snap,k,o))}
function onfGsClear(){R.onf.gs=[];if(R.onfh)R.onfh.snap=[]}
// a game somebody played: its stats go to both teams' players
function onfMerge(box,gp,ts){const by=new Map(R.pl.map(p=>[p.id,p])),n=newSS().length,ok=id=>{const p=by.get(+id);return p&&ts.includes(p.tid)?p:null};
 for(const id in box||{}){const p=ok(id),s=box[id];if(p&&Array.isArray(s))for(let i=0;i<n;i++)p.ss[i]+=Math.max(-99,Math.min(999,Math.round(+s[i]||0)))}
 new Set(gp||[]).forEach(id=>{const p=ok(id);if(p)p.ss[0]++})}
// games that were played keep their score when the round is worked out; the rest are simmed as always
{const f=playSim;playSim=function(a,b,po,noRec){const g=onfHost()?onfRec([a,b]):null;if(!g)return f.call(this,a,b,po,noRec);
 const T=R.lg.t,pa=g.a===a?g.sa:g.sb,pb=g.a===a?g.sb:g.sa;
 if(!po&&!noRec){T[a].pf+=pa;T[a].pa+=pb;T[b].pf+=pb;T[b].pa+=pa;if(g.w===a)rec(a,b);else if(g.w===b)rec(b,a);else{T[a].t++;T[b].t++}}
 return{w:g.w>=0?g.w:a,pa,pb}};
 ONF.sim=f}
function onfSim(k){const m=onfMatch(k);if(!m||onfRec(m))return;const o=onfOpp(m,k);autoFill(k);autoFill(o);
 const s=ONF.sim(k,o,!!R.lg.po,true);[k,o].forEach(x=>{if(onfHum(x))onfMine(x,q=>{q.pts=(q.pts||0)+2})});
 onfRecord(k,o,[s.pa,s.pb],R.lg.po?s.w:s.pa>s.pb?k:s.pa<s.pb?o:-1)}
// k's view of their result this round
function onfMyRes(k){const m=onfMatch(k),g=onfRec(m);if(!g)return null;const o=onfOpp(m,k),sc=g.a===k?[g.sa,g.sb]:[g.sb,g.sa];return{o,sc,res:g.w===k?1:g.w===o?-1:0}}
const onfWon=(r,a,b)=>r>0?a:r<0?b:'Tied';

// ---------- a week ----------
function onfWeek(){
 const wk=R.lg.wk,hs=onfHumans(),mine=onfMyRes(0),inj=new Set(R.pl.filter(p=>p.inj>0).map(p=>p.id)),ln=(R.lnews||[])[0],best={},rs={};
 hs.filter(k=>k).forEach(k=>{const r=rs[k]=onfMyRes(k);onfCtx(k,()=>{const o=onfSw(r.o,k),T=R.lg.t;
  try{gmWeek(r.res,o,r.sc,wk,false,false)}catch(e){console.error(e)}
  R.lg.res=(R.lg.res||[]).concat([{wk,o,a:r.sc[0],b:r.sc[1]}]);addNews(`${onfWon(r.res,'Beat','Lost to')} ${T[o].n} ${r.sc[0]}-${r.sc[1]}`);
  best[k]=onfPotw()})});
 ONF.result(mine.res,mine.o,mine.sc,1);   // the host's week, and everybody else's games (playSim above keeps the played ones)
 if(R.lnews)for(const n of R.lnews){if(n===ln)break;n.t=n.t.replace(/^Your team, the /,'The ')}
 R.onf.gm=[];R.onf.hh=[];onfGsClear();
 hs.filter(k=>k).forEach(k=>onfCtx(k,()=>{const r=rs[k],o=onfSw(r.o,k),T=R.lg.t;
  const hurt=teamPl(0).filter(p=>p.inj>0&&!inj.has(p.id)).map(p=>`${p.g} ${p.n} is injured (${p.inj} wk)`);hurt.forEach(addNews);
  if(best[k]){const{p,line}=best[k];p.potw=(p.potw||[]).concat([[R.season,wk+1,line]]);R.potwL={id:p.id,s:R.season,w:wk+1,line};addNews(`Player of the week: ${p.g} ${p.n} (${line}).`)}
  try{if(feat('potw'))pwSnap();if(feat('dev2'))devSnap(wk)}catch(e){}
  lastMsg=`${onfWon(r.res,'Won','Lost')} ${r.sc[0]}-${r.sc[1]} against ${T[o].n}. `+(hurt.length?hurt.join('. ')+'. ':'')}));
 if(R.lg.po)hs.forEach(k=>{const s=R.lg.po.sd[k];onfCtx(k,()=>{lastMsg=lastMsg.replace(/You made the playoffs.*$/,'')+(s!=null?`You made the playoffs as the #${s+1} seed!${s==0?' That earns you a bye.':''}`:'You missed the playoffs. ')})})}
// the best player of team 0 this week (rp2.js does this for the host inside weekly())
function onfPotw(){let b=null;try{if(!feat('potw'))return null;const base=R.pwS&&R.pwS.s==R.season?R.pwS.ss:{};teamPl(0).forEach(p=>{const o=base[p.id]||[],d=p.ss.map((x,i)=>x-(o[i]||0));if(!(d[0]>0))return;
 const sc=pwScore(d);if(sc>(b?b.sc:4))b={p,sc,line:boxLine(d)}})}catch(e){}return b}
// the regular season is over: set the bracket up, and go on even if the host's team is out
{const f=startPO;startPO=function(...a){if(!onfHost())return f.apply(this,a);const lg=R.lg,al=[seeds(0),seeds(1)],sd={};al.forEach(L=>L.forEach((t,i)=>sd[t]=i));lg.po={rd:0,al,sd};return false}}
function onfPoRound(){
 const po=R.lg.po,rd=po.rd,nm=RD[rd],hs=onfHumans(),gm=(R.onf.gm||[]).slice(),rs={},alive=k=>po.al.some(L=>L.includes(k));
 hs.forEach(k=>{const r=rs[k]=onfMyRes(k);if(r)onfCtx(k,()=>{try{gmWeek(r.res,onfSw(r.o,k),r.sc,R.lg.wk,true,false)}catch(e){console.error(e)}})});
 const bye=hs.filter(k=>!rs[k]&&alive(k));
 stepRound(null);
 ((po.br||{})[rd]||[]).forEach(g=>{const x=gm.find(q=>(q.a===g.a&&q.b===g.b)||(q.a===g.b&&q.b===g.a));if(x)g.sc=x.a===g.a?[x.sa,x.sb]:[x.sb,x.sa]});
 R.onf.gm=[];R.onf.hh=[];onfGsClear();
 hs.forEach(k=>{const r=rs[k];if(r||bye.includes(k))onfCtx(k,()=>{lastMsg=!r?'Bye week. ':r.res>0?`Won the ${nm} ${r.sc[0]}-${r.sc[1]}! `:`Eliminated in the ${nm} (${r.sc[0]}-${r.sc[1]}). `})})}

// ---------- the end of a season ----------
// finishSeason() is about "your" season and the league's at once. For each other human it runs on a copy: only their own
// things (record, finances, the owner, their recap) are kept, then the league is put back and it runs for real.
function onfFinish(){
 const hs=onfHumans().filter(k=>k),snap=hs.length?JSON.stringify(onfShared()):null,ds=draftStart;
 hs.forEach(k=>{draftStart=()=>{};try{onfCtx(k,()=>ONF.finish())}catch(e){console.error(e)}finally{draftStart=ds}
  const o=JSON.parse(snap);onfTops().forEach(x=>{if(!(x in o))delete R[x]});const res=R.lg.res;Object.assign(R,o);R.lg.res=res;onfSpare(k)});
 ONF.finish();onfSpare(0);onfReady0();onfNote('season')}
// the owner can't fire you online (your friends would lose you): one more season, on thin ice
function onfSpare(k){let f=0;if(!k){f=R.fired;delete R.fired}else if(R.fired){f=1;delete R.fired}
 if(f)onfMine(k,o=>{if(o.own){o.own.sat=30;o.own.warn=1}o.news.unshift({s:R.season,w:R.lg.wk,t:'The owner nearly fired you, then gave you one more season.'})})}
const onfReady0=()=>onfHumans().forEach(k=>{const s=R.onf.seats[k];delete s.rdy;delete s.fa;delete s.auto;delete s.pl});
{const f=finishSeason;ONF.finish=f;finishSeason=function(...a){return onfHost()?onfFinish():f.apply(this,a)}}

// ---------- the offseason ----------
function onfDraft(){const d=R.dr;let n=0;while(d.cur<d.order.length){const k=d.order[d.cur].own;if(onfHum(k)&&!R.onf.seats[k].auto)break;
  const p=cpuDraftPick(k);if(!p)break;onfDrafted(k,p);n++}
 if(d.cur<d.order.length&&R.pl.some(p=>p.tid==-2))return n;onfReady0();ONF.draftEnd();return n+1}
function onfDrafted(k,p){const rd=R.dr.order[R.dr.cur].rd,n=R.dr.cur+1;ONF.pick(p);if(k&&onfHum(k))onfNews(k,`Drafted ${p.g} ${p.n} (round ${rd}, pick ${n})`)}
function onfResigned(){R.pl.forEach(p=>{if(onfHum(p.tid)&&p.exp<=R.season)toFA(p)});onfReady0();faStart()}
function onfDays(to){const n=Math.min(30,to)-R.fa.day;if(n>0)ONF.faDay(n);if(to>30)onfSeason()}
function onfSeason(){
 for(let t=0;t<32;t++)cpuFill(t);
 const before=R.pl.slice(),tid=new Map(before.map(p=>[p.id,p.tid])),hs=onfHumans().filter(k=>k);
 onfReady0();R.onf.gm=[];R.onf.hh=[];R.onf.tr=[];
 ONF.season();const now=new Set(R.pl.map(p=>p.id));
 hs.forEach(k=>{const ret=before.filter(p=>tid.get(p.id)===k&&!now.has(p.id)).map(p=>onfSwPl(onfClone(p),k));onfCtx(k,()=>{try{onfMySeason(ret)}catch(e){console.error(e)}})});
 onfNote('newseason')}
// a new season for the team in place 0: the "your team" parts of newSeason and gmSeason (gm.js)
function onfMySeason(ret){
 R.lg.res=[];R.pts=(R.pts||0)+3;R.dead=(R.dead||[]).filter(x=>x.exp>=R.season);
 lastMsg=`Season ${R.season} begins. Your players aged a year and developed.`+(ret.length?` Retired: ${ret.map(p=>p.n).join(', ')}.`:'');
 ret.forEach(p=>{const w0=(p.car||[]).filter(r=>r[1]===0).length;if(w0>=4&&hofScore(hofTot(p),p)>=22){R.roh=R.roh||[];R.roh.push({n:p.n,g:p.g,s:R.season-1,num:jNum(p)});addNews(`${R.lg.t[0].n} retire #${jNum(p)} for ${p.n}.`)}});
 if(feat('fin')&&R.fin){const c=R.fin.bud.coach;if(c!=2)teamPl(0).forEach(p=>{if(p.age<=27)ST.forEach(k=>{p.sk[k]=clamp(Math.round(p.sk[k]+(c-2)*rnd()*.9),25,Math.max(p.sk[k],p.mx[k]))})});
  R.fin.cur={tix:0,att:0,g:0};R.fin.lastPay=null;if(typeof f2Ensure=='function')f2Ensure()}
 if(feat('morale'))teamPl(0).forEach(p=>{p.mor=clamp(Math.round((morOf(p)+60)/2),0,100);if(p.hold)p.hold=0;
  if(ovr(p)>=74&&p.exp>R.season&&p.sal<askFor(p,0,1)*.6&&rnd()<.3){p.hold=1;addNews(`${p.g} ${p.n} is holding out for a new contract.`)}});
 Object.keys(R.riv||{}).forEach(k=>{R.riv[k]=Math.round(R.riv[k]*.85*10)/10});R.offers=[];
 try{pwSnap();devSnap(-1)}catch(e){}}

// ---------- does the league move on? ----------
function onfCheck(){
 if(!onfHost()||ONF.busy)return;ONF.busy=1;
 // a practice game or a challenge on the host's screen stays on screen, whatever the league does behind it
 const m=$('modal'),live=G&&G.live,hid=m.hidden,pre=[R.stage,R.season,onfKey()].join();
 try{for(let i=0;i<60;i++)if(!onfStep())break}catch(e){console.error(e)}finally{ONF.busy=0}
 if(live&&hid)m.hidden=true;
 onfTrim();onfPush();onfSaveSoon();
 if(pre!==[R.stage,R.season,onfKey()].join())ONF.moved=1}
function onfStep(){
 const hs=onfHumans(),st=R.stage;
 if(!st){if(hs.some(onfPending))return false;const po=R.lg.po;
  if(!po){onfWeek();return true}
  if(po.rd<4){onfPoRound();return true}
  onfFinish();return true}
 if(st=='draft'){if(!R.dr)draftStart();return onfDraft()>0&&R.stage!='draft'}
 if(st=='resign'){if(!hs.every(k=>R.onf.seats[k].rdy))return false;onfResigned();return true}
 if(st=='fa'){const to=Math.min(...hs.map(k=>R.onf.seats[k].fa||0));if(to<=R.fa.day)return false;onfDays(to);return true}
 return false}

// ---------- trades between people ----------
const onfDead=k=>k?((ONF.priv[k]||{}).dead||[]).filter(x=>x.exp>=R.season+(offS()?1:0)).reduce((a,x)=>a+x.amt,0):0;
const onfPay=k=>payroll(k)+onfDead(k);
const onfTrOpen=()=>R.stage?R.stage!='fan':!R.lg.po&&R.lg.wk<12;
function onfTrGet(x){const P=(ids,t)=>ids.map(id=>R.pl.find(p=>p.id===id&&p.tid===t)),K=(ks,t)=>ks.map(q=>R.picks.find(k=>pkKey(k)===q&&k.own===t));
 const a=P(x.a,x.f),b=P(x.b,x.t),pa=K(x.pa,x.f),pb=K(x.pb,x.t);return[a,b,pa,pb].every(l=>l.every(Boolean))?{a,b,pa,pb}:null}
function onfTrim(){if(R.onf.tr&&R.onf.tr.length)R.onf.tr=R.onf.tr.filter(x=>onfHum(x.f)&&onfHum(x.t)&&onfTrOpen()&&onfTrGet(x))}
function onfTrade(f,m){
 const ids=v=>(Array.isArray(v)?v:[]).slice(0,60),x={id:0,f,t:m.to|0,a:ids(m.a).map(Number),b:ids(m.b).map(Number),pa:ids(m.pa).map(String),pb:ids(m.pb).map(String)};
 const was=(R.onf.tr||[]).find(o=>o.id===(m.ctr|0)&&o.t===f&&o.f===x.t);   // the offer this one answers (a counteroffer)
 if(!onfHum(x.t)||x.t===f)return;if(!onfTrOpen())return onfTell(f,{t:'note',x:'Trading is closed right now.',bad:1});
 if(!(x.a.length+x.b.length+x.pa.length+x.pb.length)||!onfTrGet(x))return onfTell(f,{t:'note',x:'That trade has changed: someone in it has moved. Look again.',bad:1});
 R.onf.tr=(R.onf.tr||[]).filter(o=>o!==was&&!(o.f===f&&o.t===x.t));   // one open offer per pair: a new one replaces it
 x.id=R.onf.trn=(R.onf.trn||0)+1;R.onf.tr.push(x);
 onfTell(x.t,{t:'note',x:was?`${onfNm(f)} sent a counteroffer.`:`${onfNm(f)} sent you a trade offer.`,go:'offers'});onfTell(f,{t:'note',x:`Trade offer sent to ${onfNm(x.t)}. It's up to them now.`})}
function onfTradeAns(k,id,ok){
 const x=(R.onf.tr||[]).find(o=>o.id===id);if(!x||(x.t!==k&&x.f!==k))return;
 const drop=()=>{R.onf.tr=R.onf.tr.filter(o=>o!==x)},no=(w,o)=>{onfTell(k,{t:'note',x:w,bad:1});if(o)onfTell(o,{t:'note',x:w,bad:1})};
 if(x.f===k){drop();return onfTell(k,{t:'note',x:'Offer taken back.'})}
 if(!ok){drop();onfTell(x.f,{t:'note',x:`${onfNm(k)} turned down your trade offer.`,bad:1});return}
 const g=onfTrGet(x);if(!g||!onfTrOpen()){drop();return no('That trade is off: someone in it has moved.')}
 const sum=l=>l.reduce((s,p)=>s+p.sal,0),sa=sum(g.a),sb=sum(g.b),n=t=>teamPl(t).length;
 const over=(t,out,inn)=>inn>out&&onfPay(t)-out+inn>R.cap,big=(t,o,i)=>n(t)-o+i>MAXROS&&i>o;
 if(over(x.f,sa,sb)||over(x.t,sb,sa))return no(`That trade puts the ${R.lg.t[over(x.f,sa,sb)?x.f:x.t].n} over the salary cap.`);
 if(big(x.f,g.a.length,g.b.length)||big(x.t,g.b.length,g.a.length))return no(`That trade gives the ${R.lg.t[big(x.f,g.a.length,g.b.length)?x.f:x.t].n} too many players (${MAXROS} at most).`);
 g.a.forEach(p=>{p.tid=x.t;p.yt=0});g.b.forEach(p=>{p.tid=x.f;p.yt=0});g.pa.forEach(q=>{q.own=x.t});g.pb.forEach(q=>{q.own=x.f});drop();
 const say=(ps,ks)=>ps.map(p=>p.g+' '+p.n).concat(ks.map(q=>`a ${q.s} round ${q.rd} pick`)).join(', ')||'nothing';
 const t=`Trade: the ${R.lg.t[x.f].n} send ${say(g.a,g.pa)} to the ${R.lg.t[x.t].n} for ${say(g.b,g.pb)}.`;onfNewsAll(t);
 onfHumans().forEach(q=>onfTell(q,{t:'note',x:q===x.f?`${onfNm(k)} accepted your trade!`:t}));if(ONF.post)ONF.post(t)}

// ---------- a game between two people ----------
// Both press "I'm here". When both are in, one of them runs the game on their computer (the host if it is the host's
// game) and the other one joins it (match.js); the runner sends the result.
function onfHere(k,v){
 const m=onfMatch(k);R.onf.hh=R.onf.hh||[];if(!m||onfRec(m))return;const o=onfOpp(m,k);if(!onfHum(o))return;
 let h=R.onf.hh.find(x=>x.a===k||x.b===k);if(!h){h={a:Math.min(k,o),b:Math.max(k,o),i:{}};R.onf.hh.push(h)}
 if(h.run!=null)return;if(v!=='play'&&v!=='sim')delete h.i[k];else h.i[k]=v;
 if(!Object.keys(h.i).length){R.onf.hh=R.onf.hh.filter(x=>x!==h);return}
 if(!h.i[o]){if(h.i[k])onfTell(o,{t:'note',x:v=='play'?`${onfNm(k)} is in the locker room, waiting to play you.`:`${onfNm(k)} wants to sim your game. It only happens if you want that too.`,go:'home'});return}
 if(h.i[k]!==h.i[o])return;
 if(v=='sim'){onfSim(k);return}
 autoFill(k);autoFill(o);const sn=onfPair((R.onfh||{}).snap,k,o),old=sn&&sn.key===onfKey()?sn:null;h.run=old?old.run:h.a;h.key=onfKey();onfPush();
 [k,o].forEach(x=>onfTell(x,{t:'hgo',run:h.run===x?1:0,n:onfNm(x===k?o:k),snap:old&&h.run===x?old.s:undefined}))}
// after each play the computer that runs the game sends where it is: the score for everybody, and the game to pick up later
function onfSnap(k,m){const h=(R.onf.hh||[]).find(x=>x.run===k),s=m.s;if(!h||h.key!==onfKey()||!s||typeof s!='object')return;const o=h.a===k?h.b:h.a,sc=onfScore(s.sc),q=s.q|0,clk=Math.max(0,Math.round(+s.clk||0));
 if(!sc||q<1||q>9||JSON.stringify(s).length>150000)return;const H=R.onfh;
 H.snap=(H.snap||[]).filter(x=>x!==onfPair(H.snap,k,o)).concat([{a:k,b:o,run:k,key:onfKey(),s}]);
 R.onf.gs=(R.onf.gs||[]).filter(x=>x!==onfPair(R.onf.gs,k,o)).concat([{a:k,b:o,q,clk,sa:sc[0],sb:sc[1]}])}
// the game stops before it is over (somebody left it, or lost the connection to the league)
function onfStop(k,why){const h=(R.onf.hh||[]).find(x=>x.a===k||x.b===k);if(!h)return;const was=h.run!=null;R.onf.hh=R.onf.hh.filter(x=>x!==h);
 if(was)[h.a,h.b].forEach(x=>onfTell(x,{t:'hx',x:x===k?'':why||`${onfNm(k)} left the game. It picks up from the last play when you're both ready.`}))}
function onfMatchDone(k,m){
 const h=(R.onf.hh||[]).find(x=>x.run===k);if(!h||h.key!==onfKey())return;const o=h.a===k?h.b:h.a,sc=onfScore(m.sc);if(!sc)return;
 const w=sc[0]>sc[1]?1:sc[0]<sc[1]?-1:R.lg.po?(m.w>0?1:-1):0;
 onfMerge(m.box,m.gp,[k,o]);onfRecord(k,o,sc,w>0?k:w<0?o:-1);
 [[k,w],[o,-w]].forEach(([x,r])=>onfMine(x,q=>{q.pts=(q.pts||0)+(r>0?5:r<0?2:3)}));
 // the box score, from each side
 const b=m.xb&&typeof m.xb=='object'?onfClean(onfClone(m.xb)):null;
 if(b&&Array.isArray(b.lines)&&Array.isArray(b.tot)){const put=(x,e)=>onfMine(x,q=>{q.box=(q.box||[]).concat([e]);if(q.box.length>24)q.box.splice(0,q.box.length-24)});
  put(k,{...b,o:onfSw(o,k),on:R.lg.t[o].n});put(o,{...b,o:onfSw(k,o),on:R.lg.t[k].n,a:b.b,b:b.a,lines:[b.lines[1],b.lines[0]],tot:[b.tot[1],b.tot[0]]})}
 onfTell(o,{t:'hend',sc:[sc[1],sc[0]],w:-w})}
const onfScore=s=>Array.isArray(s)&&s.length==2&&s.every(v=>Number.isInteger(v)&&v>=0&&v<200)?[s[0],s[1]]:null;

// ---------- what people send (the host's own buttons come through here too, as team 0) ----------
function onfRecv(k,m){
 const seat=R.onf.seats[k];if(!seat)return;const was=onfKey();
 if(m.t=='res'){   // a game against the computer
  const mt=onfMatch(k),sc=onfScore(m.sc);if(!mt||onfRec(mt)||!sc||m.key!==was)return;const o=onfOpp(mt,k);if(onfHum(o))return;
  onfMerge(m.box,m.gp,[k,o]);const w=sc[0]>sc[1]?k:sc[0]<sc[1]?o:R.lg.po?(m.w>0?k:o):-1;onfRecord(k,o,sc,w)}
 else if(m.t=='sim'){const mt=onfMatch(k);if(mt&&!onfHum(onfOpp(mt,k)))onfSim(k);else if(mt)onfHere(k,'sim')}
 else if(m.t=='live'){if(m.v)seat.pl=1;else delete seat.pl}
 else if(m.t=='here')onfHere(k,m.v);
 else if(m.t=='hcode'){const h=(R.onf.hh||[]).find(x=>x.run===k);if(h&&/^[A-Z0-9]{4}$/.test(m.code)){h.code=m.code;onfTell(h.a===k?h.b:h.a,{t:'hjoin',code:m.code,n:onfNm(k)});onfPush();onfSaveSoon()}return}
 else if(m.t=='hsnap'){onfSnap(k,m);onfPush();onfSaveSoon();return}
 else if(m.t=='hres')onfMatchDone(k,m);
 else if(m.t=='hout')onfStop(k);
 else if(m.t=='rdy'){if(R.stage!='resign')return;if(m.v)seat.rdy=1;else delete seat.rdy}
 else if(m.t=='fa'){if(R.stage!='fa')return;const v=Math.max(0,Math.min(31,m.v|0));if(v>R.fa.day)seat.fa=v;else delete seat.fa}
 else if(m.t=='pick'){const d=R.dr;if(R.stage!='draft'||!d||d.cur>=d.order.length||d.order[d.cur].own!==k)return;const p=R.pl.find(q=>q.id===m.id&&q.tid==-2);
  if(!p)return onfTell(k,{t:'note',x:'He was just taken.',bad:1});onfDrafted(k,p)}
 else if(m.t=='auto'){if(R.stage!='draft')return;if(m.v)seat.auto=1;else delete seat.auto}
 else if(m.t=='tr')onfTrade(k,m);
 else if(m.t=='tra')onfTradeAns(k,m.id|0,!!m.ok);
 else if(Object.hasOwn(ONF.rx,m.t)){if(ONF.rx[m.t](k,m)===0)return}   // (0: nothing in the league changed)
 else return;
 onfCheck()}

// ---------- people ----------
const onfGuest=k=>{for(const[id,g]of ONF.g)if(g.k===k)return[id,g];return null};
function onfTell(k,m){if(!k)return onfGot(m);const g=onfGuest(k);if(g)netSend(m,g[0])}
function onfAll(m){onfHumans().forEach(k=>onfTell(k,m))}
const onfNote=k=>{ONF.evq=(ONF.evq||[]).concat(k)};   // something everybody gets a page or a message about (sent after the next push)
// the league without anybody's own things, in league numbers
function onfShared(){const o={pl:R.pl};onfTops().forEach(k=>{o[k]=k=='lg'?{...R.lg,res:undefined}:R[k]});return o}
function onfFull(g,why){onfPush();g.ep=(g.ep||0)+1;const pv=ONF.priv[g.k]||{},id=onfGuest(g.k)[0];
 netSend({t:'full',ep:g.ep,sv:ONF.sv,me:g.k,R:onfShared(),pv,msg:pv._msg||'',why:why||''},id);ONF.pvB[g.k]=onfPrivJson(pv);pv._md=0}
// send what changed. skip: a friend whose own change this is; they only get what is news to them (echo)
function onfPush(skip,seen){
 if(!onfHost())return;
 onfHumans().forEach(k=>{const o=k?ONF.priv[k]:R,s=R.onf.seats[k];if(!o)return;s.dp={depth:o.depth||{},dAuto:o.dAuto||{}};if(R.cst&&R.cst[k]&&o.st)R.cst[k]={oc:o.st.oc||0,dc:o.st.dc||0}});
 const d=onfHostDiff();
 if(d){const sv=++ONF.sv,echo={};if(skip)for(const id in d.pl)if((ONF.chg.get(+id)||0)>seen)echo[id]=d.pl[id];
  Object.keys(d.pl).forEach(id=>ONF.chg.set(+id,sv));
  ONF.g.forEach((g,id)=>{if(g.k!=null)netSend(g===skip?{t:'pt',sv,pl:echo,k:d.k,kx:d.kx}:{t:'pt',sv,...d},id)})}
 onfHumans().forEach(k=>{if(!k||!ONF.priv[k])return;const o=ONF.priv[k],g=onfGuest(k);if(!g)return;const p=onfPrivDiff(o,ONF.pvB[k]=ONF.pvB[k]||{});if(!p&&!o._md)return;
  const sv=++ONF.sv,ks=ONF.pvSv[k]=ONF.pvSv[k]||{};for(const x in p||{})ks[x]=sv;netSend({t:'pt',sv,pv:p||undefined,msg:o._md?o._msg:undefined},g[0]);o._md=0});
 const q=ONF.evq||[];ONF.evq=[];q.forEach(e=>ONF.g.forEach((g,id)=>{if(g.k!=null)netSend({t:'ev',k:e},id)}));
 if(d)ONF.g.forEach((g,id)=>{if(g.k==null&&g.ok)onfLobby(id)});
 if(d||q.length)onfSoon()}
// a friend's change: check all of it first, then make it
function onfPatch(g,m){
 if(m.ep!==g.ep||g.k==null)return;const k=g.k,seen=m.sv|0,by=new Map(R.pl.map(p=>[p.id,p]));
 const ok=t=>t===-1||t===k||(Number.isInteger(t)&&t>=0&&t<32&&!onfHum(t));onfPush();let bad='';const pl=[],pk=[],nw=[];
 for(const id in m.pl||{}){let e=m.pl[id];const p=by.get(+id);if(!e||!e.f)continue;e={f:onfSwPl(onfClean(e.f),k),x:Array.isArray(e.x)?e.x.map(String):[],o:onfSw(e.o,k)};
  if('tid' in e.f){if(!p||p.tid!==e.o)bad=`${p?p.g+' '+p.n:'That player'} was just signed or moved by somebody else.`;else if(!ok(e.o)||!ok(e.f.tid))bad="That move wasn't allowed.";else pl.push([p,e])}
  else if(p&&p.tid!=-2&&(p.tid<0||ok(p.tid)))pl.push([p,e])}
 (m.pk||[]).forEach(q=>{const key=onfSwPk(q[0],k),x=R.picks.find(y=>pkKey(y)===key),a=onfSw(q[1],k),b=onfSw(q[2],k);if(!x||x.own!==a)bad='That draft pick has already moved.';else if(!ok(a)||!ok(b)||b<0)bad="That move wasn't allowed.";else pk.push([x,b])});
 (m.nw||[]).forEach(p=>{if(p&&typeof p.id=='number'&&!by.has(p.id)){p=onfSwPl(onfClean(p),k);if(ok(p.tid)&&p.sk&&p.ss)nw.push(p)}});
 const pv=ONF.priv[k],ks=ONF.pvSv[k]||{},mine=m.pv?onfClean(m.pv):{},late=[];
 for(const x in mine){if(x!='_res'&&!ONF_PRIV.includes(x)){delete mine[x];continue}if((ks[x]||0)>seen){if(x=='news')late.push(x);else bad='The league moved on just then.'}}
 if(bad)return onfFull(g,bad+' Here is how things stand now.');
 pl.forEach(([p,e])=>onfPatchPl(p,e));pk.forEach(([x,b])=>{x.own=b});R.pl.push(...nw);
 if(m.tm&&typeof m.tm=='object'){const T=R.lg.t[k],c=m.tm.col;if(m.tm.n)T.n=onfTxt(String(m.tm.n)).slice(0,32);if(Array.isArray(c)&&c.length==3&&c.every(v=>/^#[0-9a-f]{3,8}$/i.test(v)))T.col=c.slice();T.ab=m.tm.ab?onfTxt(String(m.tm.ab)).slice(0,4):null;if(Number.isInteger(m.tm.tm))T.tm=m.tm.tm}
 const B=ONF.pvB[k]=ONF.pvB[k]||{};
 for(const x in mine){if(late.includes(x)){const have=new Set((pv.news||[]).map(n=>n.t));pv.news=mine.news.filter(n=>!have.has(n.t)).concat(pv.news||[]).slice(0,30);continue}
  if(mine[x]==null)delete pv[x];else pv[x]=mine[x];if(pv[x]===undefined)delete B[x];else B[x]=JSON.stringify(pv[x])}
 onfPush(g,seen);onfCheck()}

// who can be picked, for somebody who has just joined
function onfLobby(id){const seat=R.onf.seats,g=ONF.g.get(id);if(!g)return;
 const busy=new Set();onfHumans().forEach(k=>{if(seat[k].pl){const m=onfMatch(k);if(m)busy.add(onfOpp(m,k))}});
 const L={t:'lobby',host:seat[0].n,season:R.season,where:onfWhere(),teams:R.lg.t.map((t,i)=>({i,n:t.n,ab:t.ab||'',col:teamCol(i),r:Math.round(teamR(i)),rec:rec3(t),by:onfHum(i)?seat[i].n:'',busy:busy.has(i)?1:0,c:t.c,d:t.d}))};
 const j=JSON.stringify(L);if(j===g.lob)return;g.lob=j;netSend(L,id)}
const onfWhere=()=>R.stage?{fan:'the fantasy draft',draft:'the draft',resign:'re-signing players',fa:'free agency'}[R.stage]:R.lg.po?RD[Math.min(3,R.lg.po.rd)]:'week '+(R.lg.wk+1);
function onfSeat(g,k,back){   // g sits down at team k
 const s=R.onf.seats[k]={n:g.name,on:1},h=R.onfh;h.tok[k]=g.tok;g.k=k;ONF.hold.delete(k);
 if(back){ONF.priv[k]=back.priv;if(back.s!==R.season)ONF.priv[k]._res=[];delete h.gone[g.tok]}
 else{ONF.priv[k]={};const cr=R.clubRec||[],nm=R.lg.t[k].n;   // the seasons before they came: this team's record, and who won
  const hist=(R.hist||[]).map(x=>{const c=cr.find(q=>q.s===x.s),r=c&&c.r.find(q=>q[0]===nm);return{s:x.s,rec:r?`${r[1]}-${r[2]}`:'-',champ:x.champ}});onfCtx(k,()=>onfFresh(hist))}
 h.priv=ONF.priv;ONF.pvB[k]={};ONF.pvSv[k]={};
 if(R.stage=='draft'&&!R.dr)draftStart();
 onfFull(g,'');onfNewsAll(`${s.n} ${back?'is back and':'joined the league and'} runs the ${R.lg.t[k].n}.`);
 onfHumans().forEach(x=>{if(x!==k)onfTell(x,{t:'note',x:`${s.n} ${back?'is back':'joined'}: ${R.lg.t[k].n}.`})});onfCheck()}
// the computer takes over team k
function onfAi(k,why){
 const s=R.onf.seats[k],h=R.onfh;if(!k||!s)return;onfStop(k);const g=onfGuest(k);
 if(h.tok[k])h.gone[h.tok[k]]={k,n:s.n,s:R.season,priv:ONF.priv[k]};const old=Object.keys(h.gone);if(old.length>40)delete h.gone[old[0]];
 delete R.onf.seats[k];delete h.tok[k];delete ONF.priv[k];ONF.hold.delete(k);h.priv=ONF.priv;
 if(R.stage=='resign')cpuResign(k);if(R.stage!='draft'&&R.stage!='fan')cpuFill(k);
 const t=`${s.n} ${why||'left'}. The computer runs the ${R.lg.t[k].n} now.`;onfNewsAll(t);onfAll({t:'note',x:t});
 if(g){g[1].k=null;netSend({t:'out',x:'The host gave your team to the computer. You can pick a team again, or take this one back.'},g[0]);g[1].lob='';setTimeout(()=>onfLobby(g[0]),50)}
 onfCheck()}
function onfDrop(id){const g=ONF.g.get(id);ONF.g.delete(id);if(!g||g.k==null||!onfHum(g.k))return;const k=g.k,s=R.onf.seats[k];
 if(g.bye)return onfAi(k);
 s.on=0;delete s.pl;onfStop(k,`${s.n} lost the connection. It picks up from the last play when you're both back.`);ONF.hold.set(k,Date.now()+ONF_HOLD);
 onfAll({t:'note',x:`${s.n} lost the connection. Their team waits a minute for them.`,bad:1});onfCheck()}
setInterval(()=>{if(!onfHost()||!ONF.hold)return;ONF.hold.forEach((t,k)=>{if(Date.now()>t)onfAi(k,"didn't come back")})},1000);

const onfHostCb={
 onStatus:(t,k)=>onfStatus(t,k),
 onJoined(){onfStatus('');onfOpen()},
 onJoin(id,name,hello){
  const tok=typeof hello.tok=='string'&&/^[A-Za-z0-9]{8,24}$/.test(hello.tok)?hello.tok:'x'+id+Date.now(),g={name:onfName(name),tok,k:null,ep:0,ok:1},h=R.onfh;
  ONF.g.set(id,g);
  if(hello.lv!==ONF_V){g.ok=0;return netSend({t:'no',x:'You and the host have different versions of the game. Both of you refresh the page, then try again.'},id)}
  const k=Object.keys(h.tok).map(Number).find(x=>h.tok[x]===tok);
  if(k&&onfHum(k)){   // their seat is still theirs: a dropped connection, a refresh, or the league was closed and opened again
   ONF.g.forEach((o,oid)=>{if(oid!==id&&o.k===k){o.k=null;const c=NET.conns.get(oid);if(c)try{c.close()}catch(e){}}});
   const s=R.onf.seats[k];s.on=1;s.n=g.name;delete s.pl;g.k=k;ONF.hold.delete(k);ONF.pvB[k]={};ONF.pvSv[k]={};onfFull(g,'');onfHumans().forEach(x=>{if(x!==k)onfTell(x,{t:'note',x:s.n+' is back.'})});onfCheck();return}
  const b=h.gone[tok];if(b&&!onfHum(b.k)&&!onfTaken(b.k))return onfSeat(g,b.k,b);
  onfLobby(id)},
 onLeave:id=>onfDrop(id),
 onMsg(m,id){const g=ONF.g.get(id);if(!g||!m)return;
  if(m.t=='bye'){g.bye=1;return}
  if(m.t=='take'){const i=m.i|0;if(g.k!=null||!g.ok||i<1||i>31)return;if(onfHum(i)||onfTaken(i)){g.lob='';return onfLobby(id)}return onfSeat(g,i)}
  if(g.k==null)return;
  if(m.t=='again'){onfFull(g,'');return}
  try{if(m.t=='pt')onfPatch(g,m);else onfRecv(g.k,m)}catch(e){console.error(e);onfFull(g,'')}}};
// a computer team somebody is playing against right now can't be taken until that game is over
const onfTaken=i=>onfHumans().some(k=>{const m=R.onf.seats[k].pl&&onfMatch(k);return!!m&&m.includes(i)});

// ---------- saving (the host's browser, IndexedDB, next to the offline save slots: key online:CODE) ----------
let onfSaveT=null;
const onfSaveKey=c=>'online:'+c;
function onfSaveSoon(){if(!onfHost()||onfSaveT)return;onfSaveT=setTimeout(onfSaveNow,700)}
async function onfSaveNow(){clearTimeout(onfSaveT);onfSaveT=null;if(!ONF.on||!ONF.host||ONF.ctx||ONF.busy)return;
 try{R.saved=Date.now();const T=R.lg.t[0];await mlPut(onfSaveKey(ONF.code),{data:JSON.stringify(R),when:R.saved,code:ONF.code,info:{name:T.n,team:T.n,season:R.season,rec:rec3(T),who:onfHumans().filter(k=>k).map(onfNm)}});ONF.saveBad=0}
 catch(e){if(!ONF.saveBad)onfToast('Saving the league failed: '+(e&&e.message||e),1);ONF.saveBad=1}}
// closing or refreshing: a copy that is ready at once the next time this tab opens the league (box.js)
function onfHand(s,when){try{sessionStorage.setItem('onfHand',JSON.stringify({code:ONF.code,when:when||Date.now(),z:storePack(s||JSON.stringify(R))}));return true}catch(e){return false}}
