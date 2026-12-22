'use strict';
// Hardwood Lab and Pitch Lab, Online franchise, part 1: one league, everybody runs a team (online/hoops-league.html and
// online/soccer-league.html; the same files for both games). See online/README.md. Part 2, the pages, is crt-ui.js.
//
// THE LEAGUE. The host's R is the league. Both games are written for one person whose team is always team 0, so everybody
// sees the league with their own team as team 0: crSwap(R,k) trades the places of teams 0 and k everywhere. Team numbers
// that travel or are stored in R.onl are always the host's ("seats"); crV(i) turns a seat into a number on this page.
//   CRG      the parts of R that are the same for everybody. Everything else (money, news, box scores, staff...) belongs
//            to one person: the host's is in R itself, a friend's in R.onlh.priv[seat] (never sent to anyone else)
//   R.onl    seats {k:{n name, on, auto}}, n (the step we are on), done {k:n}, to {k:...} (sim ahead), ad {k:1} (auto
//            draft), off (trade offers), lv (games between friends right now), chat, log
// A STEP is a day, a cup round, a playoff day, the contracts, a free agency day or the new season. It is made when
// everybody is done (played, simmed or said so). The host makes it once for the league and then again from each friend's
// side, on a copy with the same results, and keeps only that friend's own things from the copy (crStep): so everything
// the game does "for your team" (money, morale, staff, news, achievements) works for every one of them.
//   host -> friend   {t:'u',d,p,full}  what changed in the league (d) and in your own things (p)
//   friend -> host   {t:'pt',...}      what you changed on your own team; the host checks it (crPatch) or sends it all again
//                    done, to, ad, dp (draft pick), live, res (a result), want, mc/mx (a game between friends), off, ans, say
const CRTV=1,crS=GOL_SPORT=='soccer',CRG=new Set((crS?'ver sport uid season pl t sched sched2 day rounds hlen diff hist stage cup hof rec cupHist potm moves win legacy xi bn onl'
 :'ver uid season pl t sched day slen qlen diff po stage hist fa ts wk pk recs prPrev as poTeams dr dp hof legacy nextSlen poBest rot onl').split(' ')),CRSKIP=new Set(['onlh','saved','me']);
const CRT={on:0,host:0,me:0,code:'',name:'',tok:'',ctx:0,g:new Map(),last:null,C:null,P:{},fr:null,live:0,st:['','']};
const crCl=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o)),crHum=k=>!!(R&&R.onl&&R.onl.seats[k]),crKs=()=>Object.keys(R.onl.seats).map(Number);
const crV=i=>i===0?CRT.me:i===CRT.me?0:i,crNm=k=>k===CRT.me?'you':(R.onl.seats[k]||{}).n||R.t[crV(k)].n;
const crTxt=(s,n)=>String(s==null?'':s).replace(/[<>"`]/g,'').replace(/'/g,'\u2019').slice(0,n||200);

// ---------- the same league from another side ----------
function crSwap(R,k){
 if(k){const f=t=>t===0?k:t===k?0:t,L=a=>Array.isArray(a)?a.map(f):a,O=o=>{if(!o)return;const a=o[0],b=o[k];if(b===undefined)delete o[0];else o[0]=b;if(a===undefined)delete o[k];else o[k]=a},two=o=>{if(o){o.a=f(o.a);o.b=f(o.b);if(typeof o.w=='number')o.w=f(o.w)}};
  const dv=t=>R.t[t].dv||1;if(crS&&R.sched2&&dv(0)!==dv(k))[R.sched,R.sched2]=[R.sched2,R.sched];
  [R.t[0],R.t[k]]=[R.t[k],R.t[0]];R.pl.forEach(p=>crSwapP(p,f));['sched','sched2'].forEach(s=>{if(R[s])R[s]=R[s].map(d=>d.map(L))});
  ['rot','xi','bn','ts'].forEach(o=>O(R[o]));R.prPrev=L(R.prPrev);R.poTeams=L(R.poTeams);if(R.prPrev===undefined)delete R.prPrev;if(R.poTeams===undefined)delete R.poTeams;
  if(R.po){const P=R.po;P.ser.forEach(two);if(P.seeds)P.seeds=P.seeds.map(L);(P.hist||[]).forEach(r=>r&&r.forEach(two));if(P.champ!=null)P.champ=f(P.champ)}
  R.hist.forEach(h=>{if(h.champ!=null)h.champ=f(h.champ);if(Array.isArray(h.rec))[h.rec[0],h.rec[k]]=[h.rec[k],h.rec[0]];if(h.table)h.table=L(h.table);if(h.table2){h.table2=L(h.table2)}if(h.div)h.div=h.table2&&h.table2.includes(0)?2:1});
  if(R.dr)R.dr.picks.forEach(p=>{p.t=f(p.t);if(p.orig!=null)p.orig=f(p.orig)});
  if(R.pk){const o={};for(const q in R.pk){const a=q.split('-');o[a[0]+'-'+a[1]+'-'+f(+a[2])]=f(R.pk[q])}R.pk=o}
  if(R.cup){const C=R.cup;['alive','bye'].forEach(x=>{if(C[x])C[x]=L(C[x])});if(C.ties)C.ties=C.ties.map(L);(C.res||[]).forEach(two);if(C.win!=null)C.win=f(C.win)}
  (R.cupHist||[]).forEach(h=>{if(h.w!=null)h.w=f(h.w);two(h.f)});if(R.moves){R.moves.up=L(R.moves.up);R.moves.down=L(R.moves.down)}
  (R.legacy||[]).forEach(c=>{if(typeof c.main=='number')c.main=f(c.main)})}
 if(R.cup)R.cup.pend=!!(R.onl.cp&&R.cup.ties&&R.cup.ties.some(t=>t[0]===0||t[1]===0));   // "your cup match is next"
 return R}
function crSwapP(p,f){p.tid=f(p.tid);if(p.draft)p.draft.t=f(p.draft.t);(p.car||[]).forEach(c=>{c[1]=f(c[1])})}
const crGlob=()=>{const o={};for(const k in R)if(CRG.has(k))o[k]=R[k];return o},crPriv=R=>{const o={};for(const k in R)if(!CRG.has(k)&&!CRSKIP.has(k))o[k]=R[k];return o};
function crFixPend(){if(R.cup)crSwap(R,0)}

// ---------- what changed ----------
// a picture of the league to compare with: {k:{key:text}, p:Map(id -> text), t:[text]}
function crPic(R){const o={k:{},p:new Map(),t:R.t.map(t=>JSON.stringify(t))};for(const k in R)if(CRG.has(k)&&k!='pl'&&k!='t')o.k[k]=JSON.stringify(R[k]);R.pl.forEach(p=>o.p.set(p.id,JSON.stringify(p)));return o}
// an array that only grew at the end (and lost some at the front) is sent as what is new
function crVal(a,b){if(a&&a[0]=='['&&b[0]=='['&&b.length>4000){const x=JSON.parse(a).map(e=>JSON.stringify(e)),y=JSON.parse(b).map(e=>JSON.stringify(e));
  for(let s=0;s<Math.min(8,x.length);s++){const n=x.length-s;if(n<=y.length&&n>0&&y[0]===x[s]&&y[n-1]===x[x.length-1]&&x.slice(s).every((e,i)=>e===y[i]))return{$a:s,v:y.slice(n).map(e=>JSON.parse(e))}}}return JSON.parse(b)}
const crSet=(o,k,v)=>{o[k]=v&&typeof v=='object'&&'$a' in v&&Array.isArray(o[k])?o[k].slice(v.$a).concat(v.v):v};
function crFld(a,b){const x=a?JSON.parse(a):{},y=JSON.parse(b),o={},d=[];for(const k in y)if(JSON.stringify(x[k])!==JSON.stringify(y[k]))o[k]=y[k];for(const k in x)if(!(k in y))d.push(k);if(d.length)o.$d=d;return o}
const crPut=(o,f)=>{for(const k in f)if(k!='$d')o[k]=f[k];(f.$d||[]).forEach(k=>delete o[k]);return o};
function crDiff(a,b){const o={};let n=0;const s=(k,i,v)=>{(o[k]=o[k]||{})[i]=v;n++};
 for(const k in b.k)if(b.k[k]!==a.k[k])s('k',k,crVal(a.k[k],b.k[k]));for(const k in a.k)if(!(k in b.k)){(o.kd=o.kd||[]).push(k);n++}
 b.p.forEach((v,i)=>{const u=a.p.get(i);if(u!==v)s('p',i,crFld(u,v))});a.p.forEach((v,i)=>{if(!b.p.has(i)){(o.pd=o.pd||[]).push(i);n++}});
 b.t.forEach((v,i)=>{if(a.t[i]!==v)s('t',i,crFld(a.t[i],v))});return n?o:null}
function crPDiff(a,b){const o={};let n=0;for(const k in b)if(a[k]!==b[k]){(o.k=o.k||{})[k]=crVal(a[k],b[k]);n++}for(const k in a)if(!(k in b)){(o.d=o.d||[]).push(k);n++}return n?o:null}
const crTx=o=>{const r={};for(const k in o){const s=JSON.stringify(o[k]);if(s!==undefined)r[k]=s}return r};
function crApply(C,d){for(const k in d.k||{})crSet(C,k,d.k[k]);(d.kd||[]).forEach(k=>delete C[k]);
 if(d.pd){const x=new Set(d.pd);C.pl=C.pl.filter(p=>!x.has(p.id))}if(d.p){const m=new Map(C.pl.map(p=>[p.id,p]));for(const i in d.p){const p=m.get(+i);if(p)crPut(p,d.p[i]);else C.pl.push(crPut({},d.p[i]))}}
 for(const i in d.t||{})C.t[i]=crPut(C.t[i]||{},d.t[i])}

// ---------- the host tells everybody ----------
let crPushT=null;const crSoon=()=>{if(CRT.host&&CRT.on&&!CRT.ctx&&!crPushT)crPushT=setTimeout(crPush,60)};
function crPush(){clearTimeout(crPushT);crPushT=null;if(!CRT.host||!CRT.on||CRT.ctx)return;
 const now=crPic(R),d=crDiff(CRT.last,now);CRT.last=now;
 CRT.g.forEach((g,id)=>{if(!g.k)return;const q=crTx(R.onlh.priv[g.k]),p=crPDiff(g.pb,q);g.pb=q;if(d||p)netSend({t:'u',d,p},id)});crSave()}
function crFull(id,why){const g=CRT.g.get(id);if(!g||!g.k)return;crPush();g.pb=crTx(R.onlh.priv[g.k]);netSend({t:'u',full:1,k:g.k,code:CRT.code,G:crGlob(),p:R.onlh.priv[g.k],why:why||''},id)}
const crIdOf=k=>{for(const[id,g]of CRT.g)if(g.k===k)return id;return null};
const crTo=(k,m)=>{if(k===0)return crGot(m);const id=crIdOf(k);if(id!=null)netSend(m,id)},crNote=(x,not)=>crKs().forEach(k=>{if(k!==not)crTo(k,{t:'note',x})});
function crAsk(m){if(CRT.host)crHear(0,m);else netSend(m)}   // from this page's person to the host

// ---------- making a step ----------
const crOrg={};   // the game's own functions
const crKind=()=>R.stage||(R.po?'po':R.onl.cp?'cup':'day');
// the game somebody (a team number in this R) has in this step: [home, away]
function crGame(i){if(!R||R.stage)return null;const has=g=>g[0]===i||g[1]===i;
 if(R.po){const s=R.po.ser.find(s=>!serDone(s)&&(s.a===i||s.b===i));if(!s)return null;return(s.w[0]+s.w[1])%2==0?[s.a,s.b]:[s.b,s.a]}
 if(R.onl.cp)return(R.cup.ties||[]).find(has)||null;return(R.sched[R.day]||[]).find(has)||((R.sched2||[])[R.day]||[]).find(has)||null}
function crDone(k){const o=R.onl,s=o.seats[k];if(!s||o.done[k]===o.n||s.auto||(o.away&&!s.on))return true;
 if(!R.stage&&!crGame(crV(k)))return true;const t=o.to[k];if(!t)return false;
 return t.k=='d'?!R.stage&&!R.po&&t.s===R.season&&R.day<t.d:t.k=='ser'?!!R.po&&R.po.rd===t.d&&t.s===R.season:t.k=='po'?!!R.po&&!R.stage:t.k=='fa'?R.stage=='fa'||R.stage=='window':false}
const crWait=()=>R.stage=='draft'?(R.dr&&R.dr.picks[R.dr.i]&&crHum(crV(R.dr.picks[R.dr.i].t))?[crV(R.dr.picks[R.dr.i].t)]:[]):crKs().filter(k=>!crDone(k));
let crChkT=null;const crCheck=()=>{if(CRT.host&&CRT.on&&!crChkT)crChkT=setTimeout(crCheckNow,40)};
function crCheckNow(){crChkT=null;if(!CRT.on||!CRT.host||CRT.ctx)return;if(R.stage=='draft')return crDraft();
 if(crWait().length||CRT.live&&!crDone(0)){crPaint();return}
 try{crStep()}catch(e){console.error(e);CRT.ctx=0;crToast('Something went wrong making this day: '+(e&&e.message||e),1);return}
 crPush();crPaint();crCheck()}
// run something as the game would, quietly
const CRQ=['toast','modal','closeModal','homeUI','offUI','hSave','recapUI','unlockToast'].filter(n=>typeof globalThis[n]=='function');
function crQuiet(f){const was={};CRQ.forEach(n=>{was[n]=globalThis[n];globalThis[n]=()=>{}});CRT.ctx++;const g=G;G=null;try{return f()}finally{CRT.ctx--;G=g;CRQ.forEach(n=>{globalThis[n]=was[n]})}}
function crAs(V,f){const r=R;R=V;try{return f()}finally{R=r}}
function crView(txt,k){const V=JSON.parse(txt);crSwap(V,k);Object.assign(V,crCl(R.onlh.priv[k]));return V}
// a result, as plain numbers in the host's team numbers (f: this page's numbers -> the host's), and back
const crPack=(r,f)=>({sc:r.sc.slice(),ot:r.ot,poss:r.poss,pens:r.pens,pl:r.pl,T:r.T.map(S=>({t:f(S.t),p:S.ps.map(p=>p.id),b:S.box.map(x=>x.slice())}))});
function crUnpack(r,f){const m=new Map(R.pl.map(p=>[p.id,p]));const o={sc:r.sc.slice(),ot:r.ot||0,pl:r.pl,T:r.T.map(S=>{const ps=[],box=[];S.p.forEach((id,i)=>{const p=m.get(id);if(p){ps.push(p);box.push(S.b[i].slice())}});return{t:f(S.t),ps,box,xi:ps.slice(0,11)}})};if(r.poss)o.poss=r.poss.slice();if(r.pens)o.pens=r.pens.slice();return o}
let CRR=null;   // while a step is made: {f, res, rec, draw, cup, base}
{const f=simGame;crOrg.simGame=f;simGame=function(a,b,...z){const Q=CRR;if(!CRT.ctx||!Q)return f.call(this,a,b,...z);const k=(Q.cup?'c':'')+Q.f(a)+'-'+Q.f(b),h=Q.res[k]||Q.rec[k];if(h)return crUnpack(h,Q.f);const r=f.call(this,a,b,...z);if(Q.base){r.T.forEach((S,i)=>{if(S.t==null)S.t=i?b:a});Q.rec[k]=crPack(r,Q.f)}return r}}
{const f=recGame;recGame=function(a,b,res,...z){const r=f.call(this,a,b,res,...z);if(CRT.ctx&&res&&res.pl&&(a===0||b===0)&&R.box.length)R.box[R.box.length-1].played=true;return r}}
if(crS){
 {const f=cupSimTie;cupSimTie=function(...a){if(!CRR)return f.apply(this,a);CRR.cup=1;try{return f.apply(this,a)}finally{CRR.cup=0}}}
 {const f=cupPens;cupPens=function(a,b){if(!CRR||a==null)return f.call(this,a,b);const k='p'+CRR.f(a)+'-'+CRR.f(b);return(CRR.rec[k]=CRR.rec[k]||f.call(this,a,b)).slice()}}
 {const f=cupDraw;cupDraw=function(...a){if(!CRR)return f.apply(this,a);const C=R.cup,L=x=>x&&x.map(t=>Array.isArray(t)?t.map(CRR.f):CRR.f(t));
  if(CRR.base){f.apply(this,a);CRR.draw.push(crCl({ties:C.ties,bye:C.bye,win:C.win,rd:C.rd}));R.onl.cp=C.ties.some(t=>crHum(t[0])||crHum(t[1]))?1:0;C.pend=!!R.onl.cp;return}
  const d=CRR.draw[CRR.di++];if(!d)return f.apply(this,a);C.ties=L(d.ties);if(d.bye)C.bye=L(d.bye);C.win=d.win==null?null:CRR.f(d.win);C.rd=d.rd;C.pend=C.ties.some(t=>crHum(CRR.f(t[0]))||crHum(CRR.f(t[1])))}}}
else{const f=seeds;seeds=function(c){const L=f.call(this,c),S=CRR&&!CRR.base&&CRR.sd&&CRR.sd[c];if(!S)return L;const m=S.map(CRR.f);return m.concat(L.filter(t=>!m.includes(t)))}}
// other teams don't sign or buy for a team somebody runs
['cpuSign','cpuBuy'].forEach(n=>{const f=globalThis[n];if(typeof f=='function')globalThis[n]=function(t,...a){if(CRT.ctx&&CRR&&t!==0&&crHum(CRR.f(t)))return false;return f.call(this,t,...a)}});
function crRun(kind,n){
 if(kind=='day')return crOrg.simDay(false);if(kind=='po')return crOrg.poDay(false);
 if(kind=='cup'){R.cup.pend=true;R.cup.ties.forEach(([a,b])=>cupSimTie(a,b));return cupRoundEnd()}
 if(kind=='resign')return crOrg.resignDone();if(kind=='renew')return crOrg.renewDone();
 if(n)return(crS?crOrg.windowDay:crOrg.faDay)(n);
 crOrg.newSeason();if(crS)R.cash+=25+Math.max(0,10-table().indexOf(0))*2}
function crStep(){
 const O=R.onl,kind=crKind(),ks=crKs().filter(k=>k),D=R.stage=='fa'?R.fa:R.stage=='window'?R.win:null;
 // free agency goes to the end at once when everybody said so
 const n=D&&D.day<30?(crKs().every(k=>O.done[k]!==O.n)?30-D.day:1):0,txt=JSON.stringify(crGlob()),had=new Map(ks.map(k=>[k,new Set(R.pl.filter(p=>p.tid===k).map(p=>p.id))]));
 const boxN=R.box.length?JSON.stringify(R.box[R.box.length-1]).slice(0,60):'',Q={res:R.onlh.res||{},rec:{},draw:[],di:0,base:1,cup:0,f:t=>t};
 crQuiet(()=>{
  const V=new Map(ks.map(k=>[k,crView(txt,k)])),sw=k=>t=>t===0?k:t===k?0:t;
  // games friends sim: from their side, so their game plan and tactics count
  if(kind=='day'||kind=='po'||kind=='cup')ks.forEach(k=>{const g=crGame(k);if(!g||g.includes(0))return;const key=(kind=='cup'?'c':'')+g[0]+'-'+g[1];if(Q.res[key]||Q.rec[key])return;const f=sw(k);
   Q.rec[key]=crAs(V.get(k),()=>{const a=f(g[0]),b=f(g[1]),r=crOrg.simGame(a,b);r.T.forEach((S,i)=>{if(S.t==null)S.t=i?b:a});return crPack(r,f)})});
  CRR=Q;try{
   if(n)R.pl.forEach(p=>{if(p.tid>0&&crHum(p.tid))p.tid=-50-p.tid});   // out of the market
   if(kind=='cup')O.cp=0;const po=!!R.po;crRun(kind,n);
   if(n)R.pl.forEach(p=>{if(p.tid<=-50)p.tid=-50-p.tid});
   if(!crS&&R.po&&!po)Q.sd=crCl(R.po.seeds);
   ks.forEach(k=>{const v=V.get(k);Q.base=0;Q.di=0;Q.f=sw(k);const cp=O.cp;crAs(v,()=>crRun(kind,n));O.cp=cp;crKeep(k,v,had.get(k),Q.f)})
  }finally{CRR=null}});
 const no=(o,f)=>!o||!crHum(f(o.t));if(Array.isArray(R.offers))R.offers=R.offers.filter(o=>no(o,t=>t));if(R.offer&&!no(R.offer,t=>t))R.offer=null;
 R.onlh.res={};O.n++;O.lv=[];CRT.want={};ks.concat(0).forEach(k=>{const t=O.to[k];if(t&&!crDone(k))delete O.to[k]});crBud();crFixPend();
 crLog(kind,Q);
 const b=R.box[R.box.length-1];if(b&&JSON.stringify(b).slice(0,60)!==boxN&&!R.onl.to[0])crToast(crRes(b))}
// a friend's own things, from their side's copy
function crKeep(k,V,ids,f){const m=new Map(V.pl.map(p=>[p.id,p])),at=new Map(R.pl.map((p,i)=>[p.id,i])),gone=new Set();
 ids.forEach(id=>{const p=m.get(id);if(!p){gone.add(id);return}crSwapP(p,f);const i=at.get(id);if(i==null)R.pl.push(p);else R.pl[i]=p});if(gone.size)R.pl=R.pl.filter(p=>!gone.has(p.id));
 const dv=R.t[k].dv;R.t[k]=V.t[0];if(dv!=null)R.t[k].dv=dv;['rot','xi','bn'].forEach(o=>{if(R[o])R[o][k]=V[o]&&V[o][0]||null});
 if(Array.isArray(V.offers))V.offers=V.offers.filter(o=>!crHum(f(o.t)));if(V.offer&&crHum(f(V.offer.t)))V.offer=null;R.onlh.priv[k]=crCl(crPriv(V))}
// a team somebody runs has no computer's budget: so nobody can sell players to it behind their back (soccer)
function crBud(){if(crS)crKs().forEach(k=>{if(k)R.t[k].bud=0})}
const crRes=b=>{const m=b.a===0?0:1,s=b.sc[m],o=b.sc[1-m];return`${s>o?'Won':s<o?'Lost':'Drew'} ${s}-${o} against ${R.t[m?b.a:b.b].n}.`};
// chat and history: games between friends, titles
function crLog(kind,Q){const O=R.onl,all={...Q.rec,...Q.res};for(const k in all){const m=/^c?(\d+)-(\d+)$/.exec(k);if(!m)continue;const a=+m[1],b=+m[2];if(!crHum(a)||!crHum(b))continue;const r=all[k];O.log.push({s:R.season,a:O.seats[a].n,b:O.seats[b].n,sc:r.sc});crChat(0,`${O.seats[a].n} ${r.sc[0]}-${r.sc[1]} ${O.seats[b].n}`)}
 if(O.log.length>300)O.log=O.log.slice(-300);const h=R.hist[R.hist.length-1];if(h&&h.s===R.season&&O.ch!==h.s){O.ch=h.s;const w=O.seats[h.champ];O.titles.push({s:h.s,n:w?w.n:'',t:R.t[h.champ].n});crChat(0,`${R.t[h.champ].n}${w?` (${w.n})`:''} are the champions of season ${h.s}!`)}}
function crChat(n,x){const c=R.onl.chat;c.push([n,crTxt(x,200),Date.now()%1e9]);if(c.length>60)c.splice(0,c.length-60)}

// ---------- the draft (basketball) ----------
function crBest(){return R.pl.filter(p=>p.tid===-2).sort((a,b)=>(pot(b)*.6+ovr(b)*.4)-(pot(a)*.6+ovr(a)*.4)+gauss()*2)[0]}
function crDraft(){const D=R.dr;let n=0;crQuiet(()=>{while(D&&D.i<D.picks.length){const t=D.picks[D.i].t,s=R.onl.seats[t];if(s&&!(R.onl.ad[t]||s.auto||(R.onl.away&&!s.on)))break;const p=crBest();if(!p)break;crPick(t,p.id);n++}
  if(!D||D.i>=D.picks.length||!crBest()){if(D)D.i=D.picks.length;crOrg.draftEnd();R.onl.n++;R.onl.ad={}}});crPush();crPaint();if(R.stage!='draft')crCheck()}
function crPick(t,id){const p=R.pl.find(q=>q.id===id),k=R.dr.picks[R.dr.i];crOrg.draftPick(t,id);if(t&&crHum(t)&&p)R.onlh.priv[t].news.unshift({s:R.season,d:R.day,t:`You drafted ${p.pos} ${p.n} (#${k.no}, round ${k.rd}).`,m:1})}

// ---------- the host hears from somebody (k: their seat) ----------
const crInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
function crHear(k,m){const O=R.onl,s=O.seats[k];if(!s)return;
 if(m.t=='done'){if(m.n!==O.n||R.stage=='draft')return;O.done[k]=O.n;delete (CRT.want||{})[k]}
 else if(m.t=='to'){if(m.n!==O.n)return;const d=m.k=='d'?R.day+(crInt(m.d,1,999)?m.d:1):m.k=='ser'&&R.po?R.po.rd:0;if(!['d','ser','po','fa'].includes(m.k))return;O.to[k]={k:m.k,d,s:R.season}}
 else if(m.t=='stop')delete O.to[k];
 else if(m.t=='ad'){if(m.v)O.ad[k]=1;else delete O.ad[k]}
 else if(m.t=='dp'){const D=R.dr,p=R.stage=='draft'&&D&&D.picks[D.i];if(!p||p.t!==k||!R.pl.some(q=>q.id===m.id&&q.tid===-2))return;crQuiet(()=>crPick(k,m.id))}
 else if(m.t=='live'){if(m.v)s.live=1;else delete s.live}
 else if(m.t=='res')crResIn(k,m);
 else if(m.t=='want')crWant(k,m);
 else if(m.t=='mc'){const v=O.lv.find(x=>x.r===k);if(v&&/^[A-Z0-9]{4}$/.test(m.c)){v.c=m.c;crTo(v.r===v.a?v.b:v.a,{t:'mg',role:'join',c:m.c,vs:s.n})}}
 else if(m.t=='mx'){const v=O.lv.find(x=>x.a===k||x.b===k);if(!v)return;O.lv=O.lv.filter(x=>x!==v);CRT.want={};[v.a,v.b].forEach(x=>{delete O.seats[x].live;crTo(x,{t:'mz'})})}
 else if(m.t=='off')crOffer(k,m);
 else if(m.t=='ans')crAnswer(k,m);
 else if(m.t=='say'){const x=crTxt(m.x,160).trim();if(x){crChat(s.n,x);crKs().forEach(j=>{if(j!==k)crTo(j,{t:'chat',n:s.n,x})})}}
 else if(m.t=='nudge'){const j=m.k;if(crHum(j)&&crWait().includes(j)){crTo(j,{t:'note',x:`${s.n} is waiting for you!`,ring:1})}}
 else if(k===0&&m.t=='force'){if(crHum(m.k)&&!O.seats[m.k].live){if(R.stage=='draft')O.ad[m.k]=1;else O.done[m.k]=O.n;crTo(m.k,{t:'note',x:'The host moved your team along.'})}}
 else if(k===0&&m.t=='auto'){if(crHum(m.k)){if(m.v)O.seats[m.k].auto=1;else delete O.seats[m.k].auto}}
 else if(k===0&&m.t=='away')O.away=m.v?1:0;
 else if(k===0&&m.t=='kick'&&m.k)return crKick(m.k);
 else return;
 crSoon();crCheck();crPaint()}
// a finished game: is it really theirs, in this step, with sane numbers and their own players?
function crResIn(k,m){const O=R.onl,r=m.r,g=crGame(k);delete O.seats[k].live;const bad=()=>{crTo(k,{t:'note',x:'That game no longer counts: the league went on without it.'});crFull(crIdOf(k))};
 if(m.n!==O.n||!g||O.done[k]===O.n||!r||r.a!==g[0]||r.b!==g[1])return bad();const o=g[0]===k?g[1]:g[0];if(crHum(o)&&!O.lv.some(v=>v.r===k))return bad();
 const num=v=>typeof v=='number'&&isFinite(v)&&v>=-50&&v<=2000,L=newSS().length;
 if(!Array.isArray(r.sc)||r.sc.length!==2||!r.sc.every(v=>crInt(v,0,400))||(!crS&&r.sc[0]===r.sc[1])||!Array.isArray(r.T)||r.T.length!==2||!r.T.every((S,i)=>S&&S.t===g[i]&&Array.isArray(S.p)&&Array.isArray(S.b)&&S.p.length===S.b.length&&S.p.length<40&&S.p.every(id=>R.pl.some(p=>p.id===id&&p.tid===g[i]))&&S.b.every(b=>Array.isArray(b)&&b.length===L&&b.every(num))))return bad();
 const x={sc:r.sc.slice(),ot:r.ot|0,pl:1,T:r.T.map(S=>({t:S.t,p:S.p.slice(),b:S.b.map(b=>b.slice())}))};if(crS)x.poss=Array.isArray(r.poss)&&r.poss.length==2&&r.poss.every(num)?r.poss.slice():[50,50];
 if(Array.isArray(r.pens)&&r.pens.length===2&&r.pens.every(v=>crInt(v,0,60))&&r.pens[0]!==r.pens[1])x.pens=r.pens.slice();
 R.onlh.res=R.onlh.res||{};R.onlh.res[(R.onl.cp?'c':'')+g[0]+'-'+g[1]]=x;O.done[k]=O.n;if(crHum(o)){O.done[o]=O.n;O.lv=O.lv.filter(v=>v.r!==k);delete O.seats[o].live}}
// two friends who play each other: the game starts when both want it
function crWant(k,m){const O=R.onl,g=crGame(k);if(!g||m.n!==O.n)return;const o=g[0]===k?g[1]:g[0];if(!crHum(o)||O.done[k]===O.n)return;const no=x=>crTo(k,{t:'note',x});
 if(crDone(o))return no(`${O.seats[o].n} simmed this one, so it can only be simmed.`);if(!O.seats[o].on)return no(`${O.seats[o].n} isn't here right now.`);
 CRT.want=CRT.want||{};CRT.want[k]=O.n;if(CRT.want[o]!==O.n){crTo(o,{t:'note',x:`${O.seats[k].n} is ready to play you!`,ring:1});return no(`Waiting for ${O.seats[o].n} to press Play too.`)}
 if(O.lv.some(v=>v.a===k||v.b===k)||O.seats[k].live||O.seats[o].live)return;const r=Math.min(k,o);CRT.want={};O.lv.push({a:g[0],b:g[1],r,c:''});O.seats[k].live=O.seats[o].live=1;crPush();crTo(r,{t:'mg',role:'run',vs:O.seats[r===k?o:k].n})}

// what a friend changed on their own page
const CRMINE=new Set(['n','ab','col','form','bud','acad']),CRNOT=new Set(['id','ss','ps','cs2','car','aw','draft','tid']);
function crPatch(id,m){const g=CRT.g.get(id),k=g.k,P=[],bad=w=>{crFull(id,w)},O=R.onl;
 for(const i in m.p||{}){const p=R.pl.find(q=>q.id===+i),c=m.p[i];if(!p||!c||typeof c.f!='object')return bad('That player is not there any more.');const f=c.f,to='tid' in f?f.tid:p.tid;
  if(p.tid!==c.o)return bad('Too late: somebody else got there first.');
  if(p.tid===-2&&to===-2){P.push([p,{...('sc' in f?{sc:f.sc}:{})},to]);continue}
  if(p.tid!==k&&to!==k)continue;if(p.tid!==k&&(p.tid===-2||crHum(p.tid)))return bad('That player belongs to a friend: send them an offer.');
  if(!Number.isInteger(to)||(to!==k&&to!==-1&&(to<0||to>=R.t.length||crHum(to))))return bad('That player can\u2019t go there.');
  if(f.sk&&!Object.values(f.sk).every(v=>typeof v=='number'&&v>=0&&v<=99))return bad('');const x={};for(const q in f)if(!CRNOT.has(q))x[q]=f[q];P.push([p,x,to])}
 const T=new Set();P.forEach(([p,x,to])=>{if(p.tid!==to){T.add(p.tid);T.add(to);p.tid=to}crPut(p,x)});
 T.forEach(t=>{if(t>=0&&t!==k)['rot','xi'].forEach(o=>{if(R[o])R[o][t]=null})});
 for(const i in m.f||{}){const t=R.t[i];if(!t)continue;for(const q in m.f[i])if(+i===k?CRMINE.has(q)&&q!='bud':q=='bud'&&!crHum(+i)&&isFinite(m.f[i][q]))t[q]=m.f[i][q]}
 ['rot','xi','bn'].forEach(o=>{if(m[o]!==undefined&&CRG.has(o)){R[o]=R[o]||{};R[o][k]=Array.isArray(m[o])?m[o].filter(Number.isInteger).slice(0,40):null}});
 if(m.pk&&R.pk)for(const q in m.pk)if(q in R.pk&&crInt(m.pk[q],0,R.t.length-1)&&(R.pk[q]===k&&!crHum(m.pk[q])||m.pk[q]===k&&!crHum(R.pk[q])))R.pk[q]=m.pk[q];
 if(m.v){const v=R.onlh.priv[k];for(const q in m.v.k||{})if(!CRG.has(q)&&!CRSKIP.has(q)&&!/^__/.test(q))crSet(v,q,m.v.k[q]);(m.v.d||[]).forEach(q=>{if(!CRG.has(q))delete v[q]});g.pb=crTx(v)}
 crPush();   // (at once: what is sent next is compared with this)
 crCheck();crPaintSoon()}

// ---------- offers between friends ----------
// {id, a from, b to, give [ids of a's], get [ids of b's], fee}   fee (soccer): money from a to b
function crOffer(k,m){const O=R.onl,L=x=>Array.isArray(x)?[...new Set(x.filter(Number.isInteger))].slice(0,8):[],o={id:(O.oid=(O.oid||0)+1),a:k,b:m.b,give:L(m.give),get:L(m.get),fee:crS&&isFinite(m.fee)?Math.max(0,Math.round(m.fee*10)/10):0};
 if(!crHum(o.b)||o.b===k)return;const w=crOffBad(o);if(w)return crTo(k,{t:'note',x:w});O.off=O.off.filter(x=>!(x.a===k&&x.b===o.b)&&!(m.ctr&&x.id===m.ctr&&x.b===k)).concat([o]).slice(-30);
 crTo(o.b,{t:'note',x:`${O.seats[k].n} sent you an offer.`,ring:1});crTo(k,{t:'note',x:`Offer sent to ${O.seats[o.b].n}. It's up to them now.`})}
const crCash=k=>k?R.onlh.priv[k].cash:R.cash,crMax=crS?26:15,crMin=crS?16:10;
function crOffBad(o){const O=R.onl,own=(L,t)=>L.every(id=>R.pl.some(p=>p.id===id&&p.tid===t));if(!o.give.length&&!o.get.length||!crS&&(!o.give.length||!o.get.length))return'Pick players first.';if(!own(o.give,o.a)||!own(o.get,o.b))return'One of those players has moved.';
 if(!crS&&R.stage&&R.stage!='fa')return'Trades open again after the draft and re-signing.';if(O.seats[o.a].live||O.seats[o.b].live)return'One of you is in a game. Try again after it.';
 const n=(t,d)=>teamPl(t).length+d,x=o.get.length-o.give.length;if(n(o.a,x)>crMax||n(o.b,-x)>crMax)return'That would be too many players on one team.';if(x<0&&n(o.a,x)<crMin||x>0&&n(o.b,-x)<crMin)return'That would leave one team with too few players.';
 if(o.fee&&crCash(o.a)<o.fee)return'There isn\u2019t enough money for that.';return''}
function crAnswer(k,m){const O=R.onl,o=O.off.find(x=>x.id===m.id);if(!o||(o.b!==k&&o.a!==k))return;const drop=()=>{O.off=O.off.filter(x=>x!==o)};
 if(o.a===k)return drop();if(!m.v){drop();return crTo(o.a,{t:'note',x:`${O.seats[k].n} said no to your offer.`})}const w=crOffBad(o);if(w)return crTo(k,{t:'note',x:w});
 const nm=L=>L.map(id=>R.pl.find(p=>p.id===id).n).join(', '),gv=nm(o.give),gt=nm(o.get),mv=(L,t)=>L.forEach(id=>{const p=R.pl.find(q=>q.id===id);p.tid=t;delete p.req;if(typeof fixNum=='function')fixNum(p,t)});mv(o.give,o.b);mv(o.get,o.a);
 if(o.fee){const c=(k,d)=>{const x=k?R.onlh.priv[k]:R;x.cash=Math.round((x.cash+d)*10)/10};c(o.a,-o.fee);c(o.b,o.fee)}['rot','xi','bn'].forEach(q=>{if(R[q])R[q][o.a]=R[q][o.b]=null});
 const ids=new Set(o.give.concat(o.get));O.off=O.off.filter(x=>x!==o&&!x.give.concat(x.get).some(i=>ids.has(i)));const t=`Trade: ${R.t[o.a].n} send ${[gv,o.fee?money(o.fee):''].filter(Boolean).join(' and ')} to ${R.t[o.b].n} for ${gt||'nothing'}.`;
 crChat(0,t);crNote(t);[o.a,o.b].forEach(j=>{const N=j?R.onlh.priv[j].news:R.news;N.unshift({s:R.season,d:R.day,t:'Trade: '+t,m:1})})}

// ---------- seats ----------
function crSeat(id,k){const g=CRT.g.get(id);R.onl.seats[k]={n:g.name,on:1};R.onlh.tok[k]=g.tok;g.k=k;crFresh(k);crBud();crFull(id);crChat(0,`${g.name} joined and runs ${R.t[k].n}.`);crNote(`${g.name} joined: ${R.t[k].n}.`,k);crSoon();crCheck();crPaint()}
// a new person's own things: as in a new league
function crFresh(k){const V=JSON.parse(JSON.stringify(crGlob()));crSwap(V,k);Object.assign(V,crCl(R.onlh.p0),{news:[],box:[]});if(crS)V.board=null;else['owner','riv'].forEach(q=>delete V[q]);
 crQuiet(()=>crAs(V,()=>{try{if(typeof ensureR=='function')ensureR();if(typeof franInit=='function')franInit();if(!crS&&typeof pickRival=='function')R.riv=pickRival()}catch(e){console.error(e)}}));R.onlh.priv[k]=crCl(crPriv(V))}
function crKick(k){const id=crIdOf(k),O=R.onl;crChat(0,`The computer runs ${R.t[k].n} now.`);['done','to','ad'].forEach(o=>delete O[o][k]);delete O.seats[k];delete R.onlh.tok[k];delete R.onlh.priv[k];O.off=O.off.filter(o=>o.a!==k&&o.b!==k);O.lv=O.lv.filter(v=>v.a!==k&&v.b!==k);if(crS)R.t[k].bud=20;
 if(id!=null){CRT.g.get(id).k=0;netSend({t:'out',x:'The host gave your team to the computer.'},id)}crSoon();crCheck();crPaint()}
const crLobby=id=>netSend({t:'lob',host:CRT.name,s:R.season,T:R.t.map((t,i)=>({n:t.n,ab:t.ab,c:t.col,r:teamOvr(i),d:t.dv||0,by:crHum(i)?R.onl.seats[i].n:''}))},id);
const crHostCb={onStatus:(t,k)=>crStatus(t,k),onJoined(){CRT.code=NET.code;R.onl.code=NET.code;crStatus('');crOpened()},
 onJoin(id,name,h){h=h||{};const tok=typeof h.tok=='string'&&/^[A-Za-z0-9]{8,24}$/.test(h.tok)?h.tok:'x'+id,g={name:crTxt(name,16)||'Friend',tok,k:0,pb:{}};CRT.g.set(id,g);if(h.v!==CRTV)return netSend({t:'out',x:'You and the host have different versions of the game. Refresh the page, both of you.'},id);
  const k=Object.keys(R.onlh.tok).map(Number).find(x=>R.onlh.tok[x]===tok);if(!k||!crHum(k))return crLobby(id);const o=crIdOf(k);if(o!=null&&o!==id){CRT.g.get(o).k=0;const c=NET.conns.get(o);if(c)try{c.close()}catch(e){}}
  const s=R.onl.seats[k];s.on=1;s.n=g.name;delete s.live;g.k=k;crFull(id);crNote(g.name+' is back.',k);crSoon();crCheck();crPaint()},
 onLeave(id){const g=CRT.g.get(id);CRT.g.delete(id);if(!g||!g.k||!crHum(g.k))return;const s=R.onl.seats[g.k];s.on=0;delete s.live;const v=R.onl.lv.find(x=>x.a===g.k||x.b===g.k);if(v)crHear(g.k,{t:'mx'});crNote(`${g.name} left. Their team is waiting for them.`);crSoon();crCheck();crPaint()},
 onMsg(m,id){const g=CRT.g.get(id);if(!g||!m||typeof m!='object')return;if(m.t=='take'&&!g.k){if(crInt(m.i,1,R.t.length-1)&&!crHum(m.i)&&crKs().length<8)crSeat(id,m.i);else crLobby(id);return}
  if(!g.k)return;try{if(m.t=='pt')crPatch(id,m);else if(m.t=='again')crFull(id);else crHear(g.k,m)}catch(e){console.error(e);crFull(id)}}};   // (a refresh is not closing the league: the friends wait and come back; crClose says 'bye')

// ---------- a friend's page ----------
const crCb={onStatus:(t,k)=>crStatus(t,k),onJoined(){CRT.code=NET.code;CRT.bye=0},onLeave(){crLost()},onMsg(m){try{crGot(m)}catch(e){console.error(e);if(CRT.on)netSend({t:'again'})}}};
function crJoin(code){CRT.host=0;netJoin(code,crCb,CRT.name,{tok:CRT.tok,v:CRTV})}
// what the host says to somebody (on the host's own page too, for seat 0)
function crGot(m){
 if(m.t=='u'){if(m.full){const back=CRT.on;CRT.C=m.G;CRT.P=m.p;CRT.me=m.k;CRT.code=m.code;CRT.on=1;CRT.lost=0;CRT.dirty=1;crTake();if(m.why)crToast(m.why,1);if(!back||!m.why){crOv('');if(CRT.res){netSend(CRT.res);CRT.res=null}if(CRT.live)netSend({t:'live',v:1})}if(!G)crHome();return}
  if(!CRT.on)return;crMine();const n=CRT.C.onl.n,bx=JSON.stringify((R.box||[]).slice(-1));if(m.d)crApply(CRT.C,m.d);if(m.p){for(const k in m.p.k||{})crSet(CRT.P,k,m.p.k[k]);(m.p.d||[]).forEach(k=>delete CRT.P[k])}CRT.dirty=1;crTake();
  const b=(R.box||[]).slice(-1);if(!G&&n!==CRT.C.onl.n&&b[0]&&JSON.stringify(b)!==bx&&!CRT.C.onl.to[CRT.me])crToast(crRes(b[0]));crPaint();return}
 if(m.t=='note'){crToast(m.x);if(m.ring)crRing();return}
 if(m.t=='chat'){crToast(m.n+': '+m.x);return}
 if(m.t=='mg')return crFrame(m);if(m.t=='mz')return crFrameEnd();
 if(CRT.host)return;
 if(m.t=='lob')return crPickUI(m);if(m.t=='bye'){CRT.bye=1;return}if(m.t=='out'){CRT.bye=1;CRT.on=0;netLeave();return crStart(m.x,1)}}
// the league as this person sees it, from the host's (not in the middle of a game: it waits until that is over)
function crTake(){if(CRT.host||!CRT.dirty||G)return;CRT.dirty=0;const V=crCl(CRT.C);crSwap(V,CRT.me);Object.assign(V,crCl(CRT.P));V.me=0;R=V}
// what I changed here since then -> the host
function crMine(){if(!CRT.on||CRT.host||CRT.ctx||CRT.dirty||G||CRT.lost)return;const k=CRT.me,V=crCl(crGlob());crSwap(V,k);const a=crPic(CRT.C),d=crDiff(a,crPic(V)),m={t:'pt'};let n=0;
 if(d){for(const i in d.p||{}){const o=CRT.C.pl.find(p=>p.id===+i),f=d.p[i];if(!o)continue;const to='tid' in f?f.tid:o.tid;if(o.tid!==k&&to!==k&&!(o.tid===-2&&'sc' in f))continue;(m.p=m.p||{})[i]={o:o.tid,f};n++}
  for(const i in d.t||{}){const f={};for(const q in d.t[i])if(+i===k?CRMINE.has(q)&&q!='bud':q=='bud')f[q]=d.t[i][q];if(Object.keys(f).length){(m.f=m.f||{})[i]=f;n++}}
  if(d.k){['rot','xi','bn'].forEach(o=>{if(o in d.k){const x=V[o]&&V[o][k]||null;if(JSON.stringify(x)!==JSON.stringify(CRT.C[o]&&CRT.C[o][k]||null)){m[o]=x;n++}}});if(d.k.pk){m.pk={};for(const q in V.pk)if(V.pk[q]!==CRT.C.pk[q]){m.pk[q]=V.pk[q];n++}}}
  // the same here, so it isn't sent twice (the host's answer may still overrule it)
  for(const i in m.p||{})crPut(CRT.C.pl.find(p=>p.id===+i),m.p[i].f);for(const i in m.f||{})crPut(CRT.C.t[i],m.f[i]);['rot','xi','bn'].forEach(o=>{if(o in m){CRT.C[o]=CRT.C[o]||{};CRT.C[o][k]=m[o]}});if(m.pk)Object.assign(CRT.C.pk,m.pk)}
 const v=crPDiff(crTx(CRT.P),crTx(crPriv(R)));if(v){m.v=v;CRT.P=crCl(crPriv(R));n++}if(n)netSend(m)}
let crMineT=null;function crTouch(){if(!CRT.on||CRT.ctx)return;if(CRT.host){crGuard();return crSoon()}clearTimeout(crMineT);crMineT=setTimeout(()=>{try{crMine()}catch(e){console.error(e)}},120)}
// the host's own clicks can't move a friend's players either
function crGuard(){if(!CRT.last)return;let bad=0;R.pl.forEach(p=>{const s=CRT.last.p.get(p.id);if(!s)return;const m=/"tid":(-?\d+)/.exec(s),t=m?+m[1]:p.tid;if(t!==p.tid&&(t>0&&crHum(t)||p.tid>0&&crHum(p.tid)))bad=1});if(!bad)return;
 CRT.last.p.forEach((s,id)=>{const p=R.pl.find(q=>q.id===id),o=JSON.parse(s);if(p&&p.tid!==o.tid)crPut(p,o)});crToast('That player belongs to a friend: send them an offer.',1)}
{const f=hSave;hSave=function(...a){if(!CRT.on)return f.apply(this,a);if(!CRT.ctx)crTouch()}}
['click','change'].forEach(t=>addEventListener(t,()=>{if(CRT.on)setTimeout(crTouch,0)}));
function crLost(){if(CRT.bye===2)return;   // (told already: a close can be reported twice)
 if(CRT.bye||!CRT.on){const w=CRT.on;CRT.bye=2;CRT.on=0;crFrameEnd();return crStart(w?`The host closed the league. It is saved on their computer: when they open it again, join with the same code (${CRT.code}).`:'The host closed the league.',1,CRT.code)}
 CRT.lost=1;CRT.until=Date.now()+90000;crFrameEnd();crToast('Connection lost. Getting back in...',1);setTimeout(crRetry,1200)}
function crRetry(){if(!CRT.lost)return;if(Date.now()>CRT.until&&!G){CRT.on=0;CRT.lost=0;if(NET.role)netLeave();return crStart('Couldn\u2019t get back in. Try the code again when the host is there.',1,CRT.code)}crJoin(CRT.code)}

// ---------- playing ----------
// the game's own buttons that make time go by now ask the host
const crTook=(n,f)=>{if(typeof globalThis[n]!='function')return;const o=crOrg[n]=globalThis[n];globalThis[n]=function(...a){return CRT.on&&!CRT.ctx?f.apply(this,a):o.apply(this,a)}};
const crSay=(t,o)=>{const m={t,n:R.onl.n,...o};if(!CRT.host)crMine();crAsk(m);if(!CRT.host){const O=CRT.C.onl;if(t=='done')O.done[CRT.me]=O.n;if(t=='to')O.to[CRT.me]={k:o.k,d:o.k=='ser'?R.po&&R.po.rd:R.day+(o.d||0),s:R.season};if(t=='ad'){if(o.v)O.ad[CRT.me]=1;else delete O.ad[CRT.me]}CRT.dirty=1;crTake()}crPaint()};
crTook('simDay',()=>{});crTook('poDay',()=>{});crTook('draftEnd',()=>{});crTook('newSeason',()=>{});crTook('cpuDraftUntilUser',()=>{});crTook('cpuOffer',()=>{});
crTook('simGameUI',()=>crSay('done'));crTook('simDaysUI',n=>crSay('to',{k:'d',d:Math.min(999,n|0)}));crTook('simSeriesUI',()=>crSay('to',{k:'ser'}));crTook('poDayUI',()=>crSay('done'));crTook('poAllUI',()=>crSay('to',{k:'po'}));crTook('cupSimMine',()=>crSay('done'));
crTook('resignDone',()=>crSay('done'));crTook('renewDone',()=>crSay('done'));crTook('faDay',()=>crSay('done'));crTook('windowDay',()=>crSay('done'));crTook('faFinish',()=>crSay('to',{k:'fa'}));crTook('winFinish',()=>crSay('to',{k:'fa'}));
crTook('draftPick',(t,id)=>{if(t===0&&R.dr&&R.dr.picks[R.dr.i]&&R.dr.picks[R.dr.i].t===0)crAsk({t:'dp',id})});crTook('autoDraft',()=>crSay('ad',{v:R.onl.ad[CRT.me]?0:1}));
['undoGo','takeJob','resetUI','importSave','slotNew','slotLoad','slotGo'].forEach(n=>crTook(n,()=>crToast('Not in an online league.')));
const crPlayTook=f=>function(){const g=crGame(0),O=R.onl;if(!g||crDone(CRT.me)&&O.done[CRT.me]===O.n)return crToast('You are done here. Waiting for the others.');if(CRT.live)return;const o=g[0]===0?g[1]:g[0];
 if(crHum(crV(o))){crSay('want');return}crMine();CRT.live=1;CRT.ln=O.n;crAsk({t:'live',v:1});CRT.ctx++;try{crOrg[f]()}finally{CRT.ctx--}if(!G){CRT.live=0;crAsk({t:'live',v:0})}};
crTook('playGame',crPlayTook('playGame'));crTook('cupPlay',crPlayTook('cupPlay'));
crTook('doneGame',()=>{const r=gameResult();if(!crS&&typeof scaleRes=='function'&&feat('pscale')&&G.ql<720)scaleRes(r.res,720/G.ql);const m={t:'res',n:CRT.ln,r:{a:crV(r.a),b:crV(r.b),...crPack(Object.assign(r.res,{pens:G.pens||undefined}),crV)}};crGameOver();
 if(CRT.lost)CRT.res=m;else crAsk(m);if(!CRT.host){CRT.C.onl.done[CRT.me]=CRT.ln;CRT.dirty=1;crTake()}crHome()});
function crGameOver(){G=null;if(LOOP)cancelAnimationFrame(LOOP);LOOP=null;CRT.live=0;closeModal();crTake()}
function crQuit(){if(!confirm('Leave this game? It starts over the next time.'))return;crGameOver();crAsk({t:'live',v:0});crHome()}
{const f=gameMenu;gameMenu=function(...a){const r=f.apply(this,a);if(CRT.on&&CRT.live&&G){const e=$('modal').querySelector('.row');if(e)e.insertAdjacentHTML('beforeend',B('crQuit()','Leave the game'))}return r}}
// a game between two friends (or watching one) is in a frame: the friendly's page, run by cmatch.js
function crFrame(m){if(G||CRT.fr)return;const x=new URLSearchParams({match:1}),q=new URLSearchParams(location.search);NET_PASS.forEach(k=>{if(q.has(k))x.set(k,q.get(k))});CRT.ln=R.onl.n;
 const V=crCl(crPriv(R));for(const k in R)if(k!='onlh'&&k!='onl')V[k]=R[k];const s=JSON.stringify(V);
 window.CRLM={role:m.role,code:m.c,vs:m.vs,me:CRT.name,save:s,onCode:c=>crAsk({t:'mc',c}),
  onDone:r=>{const u={t:'res',n:CRT.ln,r:{...r,a:crV(r.a),b:crV(r.b),T:r.T.map(S=>({...S,t:crV(S.t)}))}};if(CRT.lost)CRT.res=u;else crAsk(u)},onClose:()=>{const j=m.role;crFrameEnd();if(j!='watch')crAsk({t:'mx'})}};
 const d=document.createElement('div');d.id='crfr';d.innerHTML=`<div class="crbar"><b>${esc(m.role=='watch'?m.vs:'You vs '+m.vs)}</b><button>Leave game</button></div><iframe allow="autoplay" title="The game"></iframe>`;document.body.appendChild(d);d.querySelector('button').onclick=()=>{if(m.role=='watch'||confirm('Leave the game? It stops for both of you.'))window.CRLM.onClose()};
 d.querySelector('iframe').src=new URL(`../online/${GOL_SPORT}.html?`+x,document.baseURI).href;CRT.fr=d}
function crFrameEnd(){if(!CRT.fr)return;const d=CRT.fr;CRT.fr=null;window.CRLM=null;d.querySelector('iframe').src='about:blank';setTimeout(()=>d.remove(),50);if(CRT.on)crPaint()}

// ---------- saving (the host's browser) ----------
const crDB=()=>new Promise((ok,no)=>{const q=indexedDB.open('crtOnline',1);q.onupgradeneeded=()=>q.result.createObjectStore('l');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const crDo=async(w,f)=>{const db=await crDB();try{return await new Promise((ok,no)=>{const t=db.transaction('l',w?'readwrite':'readonly'),q=f(t.objectStore('l'));if(w){t.oncomplete=()=>ok();t.onerror=()=>no(t.error)}else{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}})}finally{db.close()}};
const crKey=c=>GOL_SPORT+':'+c;let crSaveT=null;function crSave(){if(!crSaveT)crSaveT=setTimeout(crSaveNow,500)}
async function crSaveNow(){clearTimeout(crSaveT);crSaveT=null;if(!CRT.on||!CRT.host||CRT.ctx||!CRT.code)return;try{await crDo(1,s=>s.put({data:JSON.stringify(R),when:Date.now(),sp:GOL_SPORT,code:CRT.code,info:{team:R.t[0].n,season:R.season,who:crKs().filter(k=>k).map(k=>R.onl.seats[k].n)}},crKey(CRT.code)))}catch(e){crToast('Saving the league failed: '+(e&&e.message||e),1)}}
const crList=async()=>(await crDo(0,s=>s.getAll())).filter(v=>v&&v.sp===GOL_SPORT&&v.code).sort((a,b)=>b.when-a.when);

// ---------- a new league, or opening one again ----------
function crMake(o){newLeague(o);['offers','offer'].forEach(k=>{if(R[k]!=null)R[k]=k=='offers'?[]:null})}
function crBegin(i){const h={priv:{},tok:{},res:{},p0:{}};R.onl={v:1,seats:{},n:1,done:{},to:{},ad:{},off:[],lv:[],chat:[],log:[],titles:[],cp:0};crSwap(R,i);R.onlh=h;h.p0=crCl({cash:R.cash,pts:R.pts});
 R.onl.seats[0]={n:CRT.name,on:1};crFresh0();crUp();netHost(crHostCb,CRT.name)}
function crFresh0(){const g=crGlob(),h=R.onlh;crFresh(0);const p=h.priv[0];delete h.priv[0];for(const k in R)if(!CRG.has(k)&&!CRSKIP.has(k))delete R[k];Object.assign(R,g,p)}
function crUp(){CRT.on=1;CRT.host=1;CRT.me=0;CRT.g=new Map();CRT.want={};R.onl.lv=[];crKs().forEach(k=>{const s=R.onl.seats[k];s.on=k?0:1;delete s.live});R.onl.seats[0].n=CRT.name||R.onl.seats[0].n;crFixPend();CRT.last=crPic(R)}
function crOpen(txt,code){R=JSON.parse(txt);crUp();netHost(crHostCb,CRT.name,0,code||R.onl.code)}
// somebody else becomes the host (from a backup): their team takes the first place
function crRoot(k){if(!k||!crHum(k))return;const a=crCl(crPriv(R)),h=R.onlh,b=h.priv[k],O=R.onl;crSwap(R,k);for(const q in R)if(!CRG.has(q)&&!CRSKIP.has(q))delete R[q];Object.assign(R,b);h.priv[k]=a;const f=t=>t===0?k:t===k?0:t,s=o=>{const x=o[0],y=o[k];delete o[0];delete o[k];if(y!==undefined)o[0]=y;if(x!==undefined)o[k]=x};
 [O.seats,O.done,O.to,O.ad,h.tok].forEach(s);O.off.forEach(o=>{o.a=f(o.a);o.b=f(o.b)});h.res={};delete h.tok[0];h.tok[k]=h.ht||'';crFixPend()}
