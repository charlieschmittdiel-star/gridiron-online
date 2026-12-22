'use strict';
// Gridiron Lab, Online franchise, part 1: keeping everybody's copy of the league the same (online/franchise.html).
//
// THE IDEA. One browser (the league's creator, the HOST) owns the league: the save is in their browser and everything that
// moves the league along (weeks, playoffs, the draft, free agency) is worked out there (onf-host.js). The game itself
// was written for one person whose team is always team 0. So each friend gets the same league with their own team swapped
// into place 0 (and team 0 into theirs): every page of the game then works for them as it is.
//   "league numbers" = the host's team numbers. "view" = a friend's copy, with 0 and their number k swapped (onfSw).
//
// WHAT IS WHOSE. R (the save) holds two kinds of things:
//   ONF_PRIV    one person's own things (training points, depth chart, news, finances, coaches...). Each person has their
//               own set; the host keeps a copy of everybody's (R.onfh.priv), so nothing is lost when a friend goes offline.
//   the rest    the league: players, teams, schedule, picks... the same for everybody.
//
// STAYING THE SAME. Whenever the game saves, onfFlush() compares the league with how it was the last time (ONF.base) and
// sends only what changed:
//   host -> friends   {t:'pt',sv,pl,nw,rm,k}   sv: a counter. pl: changed values per player, nw / rm: new and gone players, k: other parts
//   friend -> host    {t:'pt',ep,sv,pl,nw,pk,tm,pv}  what they did: players, picks, their team's name and colors, their own things
// The host checks a friend's change (only their own team, free agents and computer teams; the player must still be where the
// friend saw him) and passes it on. If two people wanted the same player, the first one gets him, and the other gets the
// whole league again ('full') with a note. ep counts those, so changes made on the old copy are ignored.
//
// R.onf is the shared online part of the save:
//   code, seats {team: {n: name, on: connected, dp: depth chart, rdy, fa, auto, pl}}, gm [finished games of this round
//   {a,b,sa,sb,w}], tr [trade offers {id,f,t,a,b,pa,pb}], hh [player vs player games being set up {a,b,i:{team:'play'|'sim'},run,code}],
//   gs [how far a player vs player game is {a,b,q,clk,sa,sb}: the score while it is on, and where it picks up if it stopped],
//   t3 [3-team trades {id,f,ts,mv:[[p|k, player id or pick, from, to]],ok:{team:1}}], fan (the fantasy draft: ord, i, n, on, log),
//   tm {wk: minutes for a week, pk: seconds for a pick}
// R.ochat (the league chat) and R.ohist (head-to-head records, trophies) are shared too; they name people by a number
// that stays theirs (seat.pid), not by team, so there is nothing to swap in them.
// R.onfh is only in the host's save: tok {team: whose seat it is}, priv {team: ONF_PRIV}, gone {token: a seat somebody left}.
const ONF_V=2;   // raise it when the messages change: an old copy is told to refresh
const ONF_PRIV=['pts','st','depth','dAuto','dead','news','hist','fin','own','riv','offers','coach','cand','roh','dyn','r1g','recaps','moments','camp','plan','pwS','potwL','pst','box','dsLast','dsc','prk'];
const ONF_LOCAL=new Set(['uid','saved','ver','mode','tmPick','cht','fired','press','me','onfh',...ONF_PRIV]);
const ONF_MINE=new Set(['neg','scouted','fz']);   // on a player, but about one person: contract talks and scouting trips
const ONF={on:0,host:0,me:0,code:'',name:'',tok:'',sv:0,ep:0,base:null,pvBase:null,priv:{},chg:new Map(),pvSv:{},g:new Map(),ctx:0,busy:0,
 rx:{},gx:{}};   // more messages (onf-plus.js, onf-deals.js): rx[type](team, m) on the host, gx[type](m) on the page it was sent to
const onfClone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));

// ---------- text from other people ----------
// It ends up in pages built as HTML, so the characters HTML needs are taken out (the same rule as online/watch.js).
const onfTxt=t=>t.replace(/[<>"`]/g,'').replace(/'/g,'\u2019');
function onfClean(v){
 if(typeof v=='string')return onfTxt(v);if(!v||typeof v!='object')return v;
 if(Array.isArray(v)){for(let i=0;i<v.length;i++)v[i]=onfClean(v[i]);return v}
 const o={};for(const k in v){if(k=='__proto__')continue;o[onfTxt(k)]=onfClean(v[k])}return o}
const onfName=s=>onfTxt(String(s||'')).replace(/&/g,'').trim().slice(0,16)||'Player';

// ---------- 0 <-> k ----------
const onfSw=(t,k)=>t===0?k:t===k?0:t;
const onfSwArr=(a,k)=>{if(Array.isArray(a)&&a.length>k){const x=a[0];a[0]=a[k];a[k]=x}return a};
const onfSwKeys=(o,k)=>{if(!o)return o;const r={};for(const x in o)r[onfSw(+x,k)]=o[x];return r};
const onfSwPk=(s,k)=>{const a=String(s).split('-');a[2]=onfSw(+a[2],k);return a.join('-')};   // a pick's name (pkKey): season-round-team
function onfSwPl(p,k){if(!k)return p;
 if(typeof p.tid=='number')p.tid=onfSw(p.tid,k);
 if(Array.isArray(p.car))p.car.forEach(c=>{c[1]=onfSw(c[1],k)});
 if(p.draft&&typeof p.draft.tid=='number')p.draft.tid=onfSw(p.draft.tid,k);return p}
// one part of the league (R[key]); changes it in place and returns it
function onfSwTop(key,v,k){if(!k||v==null)return v;const s=t=>onfSw(t,k);
 if(key=='lg'){onfSwArr(v.t,k);(v.sched||[]).forEach(w=>w.forEach(m=>{m[0]=s(m[0]);m[1]=s(m[1])}));const po=v.po;
  if(po){po.al=po.al.map(L=>L.map(s));po.sd=onfSwKeys(po.sd,k);if(po.champ!=null)po.champ=s(po.champ);for(const r in po.br||{})po.br[r].forEach(g=>{g.a=s(g.a);g.b=s(g.b);g.w=s(g.w)})}}
 else if(key=='picks')v.forEach(x=>{x.own=s(x.own);x.orig=s(x.orig)});
 else if(key=='dr')(v.order||[]).forEach(x=>{x.own=s(x.own);x.orig=s(x.orig)});
 else if(key=='awards')v.forEach(A=>{if(A.champ!=null)A.champ=s(A.champ);(A.list||[]).forEach(x=>{x.tid=s(x.tid)})});
 else if(key=='prevWP')return onfSwKeys(v,k);
 else if(key=='cst'||key=='nstk')onfSwArr(v,k);
 else if(key=='lnews')v.forEach(n=>{if(n.ids)n.ids=n.ids.map(s)});
 else if(key=='onf'){v.seats=onfSwKeys(v.seats,k);(v.gm||[]).forEach(g=>{g.a=s(g.a);g.b=s(g.b);g.w=s(g.w)});(v.gs||[]).forEach(g=>{g.a=s(g.a);g.b=s(g.b)});
  if(v.fan&&v.fan.ord)v.fan.ord=v.fan.ord.map(s);(v.t3||[]).forEach(x=>{x.f=s(x.f);x.ts=x.ts.map(s);x.ok=onfSwKeys(x.ok,k);x.mv.forEach(m=>{if(m[0]=='k')m[1]=onfSwPk(m[1],k);m[2]=s(m[2]);m[3]=s(m[3])})});
  (v.hh||[]).forEach(h=>{h.a=s(h.a);h.b=s(h.b);h.i=onfSwKeys(h.i,k);if(h.run!=null)h.run=s(h.run)});
  (v.tr||[]).forEach(x=>{x.f=s(x.f);x.t=s(x.t);x.pa=x.pa.map(q=>onfSwPk(q,k));x.pb=x.pb.map(q=>onfSwPk(q,k))})}
 return v}
const onfTops=()=>Object.keys(R).filter(k=>k!='pl'&&!ONF_LOCAL.has(k)&&R[k]!==undefined);
function onfSwapAll(k){if(!k)return;R.pl.forEach(p=>onfSwPl(p,k));onfTops().forEach(x=>{R[x]=onfSwTop(x,R[x],k)})}

// ---------- one person's own things ----------
function onfPrivTake(){const o={};ONF_PRIV.forEach(k=>{if(R[k]!==undefined)o[k]=R[k]});o._res=R.lg.res||[];return o}
function onfPrivPut(o){ONF_PRIV.forEach(k=>{if(o[k]!==undefined)R[k]=o[k];else delete R[k]});R.lg.res=o._res||[]}
const onfPrivJson=o=>{const r={};for(const k in o)if(k!='_msg')r[k]=JSON.stringify(o[k]);return r};
// what changed in somebody's things since base (a {key: text}); updates base. null: nothing
function onfPrivDiff(o,base){const d={};let n=0;ONF_PRIV.concat('_res').forEach(k=>{const j=o[k]===undefined?undefined:JSON.stringify(o[k]);if(j===base[k])return;n++;d[k]=o[k]===undefined?null:o[k];if(j===undefined)delete base[k];else base[k]=j});return n?d:null}

// ---------- what changed in the league ----------
const onfTopJson=k=>k=='lg'?JSON.stringify({...R.lg,res:undefined}):JSON.stringify(R[k]);
function onfBase(){const b={pl:new Map(),k:{}};R.pl.forEach(p=>b.pl.set(p.id,JSON.stringify(p)));onfTops().forEach(k=>{b.k[k]=onfTopJson(k)});ONF.base=b}
// players: {pl:{id:{f:changed values,x:[removed values],o:team before}},nw:[new players],rm:[ids]}
function onfPlDiff(){const b=ONF.base.pl,d={pl:{},nw:[],rm:[],n:0},seen=new Set();
 for(const p of R.pl){seen.add(p.id);const s=JSON.stringify(p),o=b.get(p.id);if(s===o)continue;b.set(p.id,s);
  if(o==null){d.nw.push(p);d.n++;continue}
  const q=JSON.parse(o),f={},x=[];for(const k in p){if(p[k]===undefined||ONF_MINE.has(k))continue;if(JSON.stringify(p[k])!==JSON.stringify(q[k]))f[k]=p[k]}
  for(const k in q)if(p[k]===undefined&&!ONF_MINE.has(k))x.push(k);
  if(!x.length&&!Object.keys(f).length)continue;d.n++;d.pl[p.id]={f,o:q.tid};if(x.length)d.pl[p.id].x=x}
 if(b.size>seen.size)[...b.keys()].forEach(id=>{if(!seen.has(id)){b.delete(id);d.rm.push(id);d.n++}});
 return d}
function onfPatchPl(p,e){for(const k in e.f)if(k!='id')p[k]=e.f[k];(e.x||[]).forEach(k=>{if(k!='id')delete p[k]})}
// host: everything that changed, in league numbers. null: nothing
function onfHostDiff(){const d=onfPlDiff(),b=ONF.base.k,k={},kx=[];let n=d.n;
 onfTops().forEach(x=>{const j=onfTopJson(x);if(j===b[x])return;b[x]=j;k[x]=x=='lg'?{...R.lg,res:undefined}:R[x];n++});
 for(const x in b)if(R[x]===undefined){delete b[x];kx.push(x);n++}
 return n?{pl:d.pl,nw:d.nw,rm:d.rm,k,kx}:null}
// friend: what I did, in my view's numbers. null: nothing
function onfMyDiff(){const d=onfPlDiff(),o={};let n=0;
 if(Object.keys(d.pl).length){o.pl=d.pl;n++}if(d.nw.length){o.nw=d.nw;n++}
 const pj=onfTopJson('picks');if(pj!==ONF.base.k.picks){const was={};JSON.parse(ONF.base.k.picks||'[]').forEach(x=>{was[pkKey(x)]=x.own});
  const pk=R.picks.filter(x=>was[pkKey(x)]!==undefined&&was[pkKey(x)]!==x.own).map(x=>[pkKey(x),was[pkKey(x)],x.own]);if(pk.length){o.pk=pk;n++}ONF.base.k.picks=pj}
 const lj=onfTopJson('lg');if(lj!==ONF.base.k.lg){const a=JSON.parse(ONF.base.k.lg).t[0],c=R.lg.t[0],pick=t=>({n:t.n,col:t.col,ab:t.ab,tm:t.tm});
  if(JSON.stringify(pick(a))!==JSON.stringify(pick(c))){o.tm=pick(c);n++}ONF.base.k.lg=lj}
 const pv=onfPrivDiff(onfPrivTake(),ONF.pvBase);if(pv){o.pv=pv;n++}
 return n?o:null}

// ---------- a friend's page: taking in what the host sends ----------
function onfTakeFull(m){
 const k=ONF.me=m.me|0,r=onfClean(m.R);r.pl=(r.pl||[]).filter(p=>p&&typeof p.id=='number'&&typeof p.tid=='number');
 R=r;R.mode='franchise';R.ver=SAVE_VER;R.uid=2e8+Math.floor(Math.random()*7e8);   // (players made up here get numbers nobody else uses)
 R.lg.res=[];onfSwapAll(k);onfPrivPut(onfClean(m.pv||{}));
 ONF.sv=m.sv;ONF.ep=m.ep;onfBase();ONF.pvBase=onfPrivJson(onfPrivTake());lastMsg=onfTxt(String(m.msg||''))}
function onfTakePatch(m){
 const k=ONF.me,by=new Map(R.pl.map(p=>[p.id,p])),b=ONF.base;ONF.sv=m.sv;
 if(m.rm&&m.rm.length){const s=new Set(m.rm);R.pl=R.pl.filter(p=>!s.has(p.id));m.rm.forEach(id=>b.pl.delete(id))}
 (m.nw||[]).forEach(p=>{if(!p||typeof p.id!='number'||typeof p.tid!='number')return;p=onfSwPl(onfClean(p),k);const o=by.get(p.id);
  if(o)Object.assign(o,p);else R.pl.push(p);b.pl.set(p.id,JSON.stringify(o||p))});
 for(const id in m.pl||{}){const p=by.get(+id);if(!p)continue;const e=onfClean(m.pl[id]);onfSwPl(e.f,k);onfPatchPl(p,e);b.pl.set(p.id,JSON.stringify(p))}
 for(const x in m.k||{}){if(ONF_LOCAL.has(x)||x=='pl')continue;const v=onfSwTop(x,onfClean(m.k[x]),k);
  if(x=='lg'){const res=R.lg.res;R.lg=v;R.lg.res=res}else R[x]=v;b.k[x]=onfTopJson(x)}
 (m.kx||[]).forEach(x=>{if(!ONF_LOCAL.has(x)&&!['pl','lg','picks','onf'].includes(x)){delete R[x];delete b.k[x]}});
 if(m.pv)onfTakePriv(m.pv);if(m.msg!=null)lastMsg=onfTxt(String(m.msg))}
function onfTakePriv(pv){pv=onfClean(pv);
 for(const x in pv){if(x!='_res'&&!ONF_PRIV.includes(x))continue;const v=pv[x];
  if(x=='_res')R.lg.res=v||[];else if(v==null)delete R[x];else R[x]=v;
  const j=x=='_res'?JSON.stringify(R.lg.res):JSON.stringify(R[x]);if(j===undefined)delete ONF.pvBase[x];else ONF.pvBase[x]=j}}
