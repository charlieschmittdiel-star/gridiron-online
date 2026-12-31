'use strict';
// Gridiron Lab online, milestone 1: watch a friend's game live (online/football.html). Milestone 2 (a friend plays as
// Player 2) is p2.js, which this file calls where it says so.
//
// HOST: plays the real game on this page, exactly as usual. 20 times a second it sends each guest what changed in
// the game: G (score, clock, down...), P (the play: players, ball...), the controlled defender and the selected
// receiver. Who is on the field comes once, at the start (the "cast": the career data for the players in this game,
// and the host's settings, so the guest sees the same features and uniforms).
// GUEST: never runs the game's rules (gameTick is switched off). Its own copy of the game draws what the host sends,
// with all the visual extras, a tenth of a second in the past so it can glide players between updates.
//
// Nothing a guest does while watching is saved: watching switches saving off on that page until it is closed, so the
// host's team can never end up in the guest's save. Leaving reloads the page.
// The connection is net.js. Values whose names start with _ and pbT, cv, rin are worked out while drawing, so the
// guest's own drawing makes them and they are not sent (the same list as build/replay/replay.js).
//
// Pop-ups and sounds: anything the game draws from G and P (the result banner, the crowd level, the scoreboard) the
// guest draws by itself. A few things are started by the rules instead: a sound, a stat card ("SACK"), a dust puff,
// confetti, a screen shake. The host notes those calls (GOL_FXN) and sends them with the next update, and the guest
// makes the same calls when it shows that update. The play-by-play line pops up when a new line arrives.
// Instant replays: the guest records each play itself, from what it shows, on the host's play clock (P.rT). When the
// host starts a replay, the guest plays its own recording, following the host's playhead (pause, rewind, speed).

const GOL_SNAP_MS=50,GOL_DELAY=110,GOL_CAST_MS=30000;
const GOL_SKIP=new Set(['pbT','cv','rin']);
// Not sent as they are: P.rf is the play's recording (a frame every frame, up to 1600 of them; the guest makes its own),
// G.lastP the play before (the guest keeps its own) and G.rp the replay being watched (sent as a short note, golRpNote).
const GOL_SKIP_P=new Set(['rf']),GOL_SKIP_G=new Set(['rp','lastP']);
// game functions the rules call that show or play something; the guest repeats them (see golFxRun for what each gets)
const GOL_FXN=['sfx','sReact','ltShow','xBanner','xConf','puff'];
// countdowns that keep going below zero every frame; anything below zero is sent as -1 so they stop costing bandwidth
const GOL_TIMERS=new Set(['cool','jk','jc','ml','boost','hcool','hk','hawk','swat','swk','brk','bite','stun','hs','mt','ft','rt','rt2','mc','spin','trk','hrd','hrdL','rm','fk','burst','dvcd','dvd']);
// player values that only need to be roughly right for drawing: stamina (a bar) to whole points, speeds to a tenth
const GOL_ROUGH={stm:1,vx:10,vy:10,svx:10,svy:10};
const GOL={role:null,name:'',
 // host
 hG:null,hP:null,gg:0,pg:0,guests:new Map(),castPl:[],lastSnap:0,castSig:'',castT:0,rate:0,rateB:0,rateT:0,fx:[],fxIn:0,drawing:0,shk:0,
 // guest
 host:'',q:[],cur:{gg:-1,pg:-1,tm:0,pos:null,rt:null,rpt:null},off:null,menu:0,cast:0,got:0,pls:new Set(),rpl:new Map(),rset:new Set(),
 pbpL:undefined,lastP:null,recT:-1};
const golKeep=k=>!!k&&k[0]!='_'&&!GOL_SKIP.has(k);
const golR2=v=>Number.isInteger(v)?v:Math.round(v*100)/100;
// the clocks: shown rounded up to a second, so sent rounded up too (54.003 as 54.00 would read a second less there)
const golUp=v=>typeof v=='number'&&isFinite(v)?Math.ceil(v*100-1e-6)/100:v;

// ---------- turning the game into plain data (host) ----------
// refs: player on the field -> 'o3' / 'd5', career player (from R.pl) -> 'r' + id, and G and P themselves. Inside another
// value (the ball carrier, a blocker's man, the career record behind a player) they go as {$:'o3'}, so they stay the
// same object on the guest too.
function golEnc(v,refs,path,depth){
 if(typeof v=='number')return isFinite(v)?golR2(v):null;
 if(v==null||typeof v!='object')return typeof v=='function'||typeof v=='symbol'||typeof v=='bigint'?undefined:v;
 const r=refs.get(v);if(r)return{$:r};
 if(depth>8||path.has(v)||(typeof Node!='undefined'&&v instanceof Node)||v instanceof Map||v instanceof Set||ArrayBuffer.isView(v))return undefined;
 path.add(v);let out;
 if(Array.isArray(v))out=v.map(x=>{const e=golEnc(x,refs,path,depth+1);return e===undefined?null:e});
 else{out={};for(const k in v){if(!golKeep(k))continue;const e=golEnc(v[k],refs,path,depth+1);if(e!==undefined)out[k]=e}}
 path.delete(v);return out}
// The whole picture right now: key -> [JSON text, value]. Keys: 'G.score', 'P.b', 'o3.stm' (offense player 3), 'd5.pos',
// 'cd', 'sel'. Player positions and facing go separately in pos, every time, because they change every frame.
function golState(){
 const m=new Map(),refs=new Map(),path=new Set(),pl=P&&P.off&&P.def?[...P.off,...P.def]:[];
 GOL.castPl.forEach(r=>refs.set(r,'r'+r.id));if(G)refs.set(G,'G');if(P)refs.set(P,'P');   // (a throw keeps a link to P)
 P&&P.off&&P.off.forEach((p,i)=>refs.set(p,'o'+i));P&&P.def&&P.def.forEach((p,i)=>refs.set(p,'d'+i));
 const put=(k,v)=>{let e=golEnc(v,refs,path,0);if(e===undefined)e=null;m.set(k,[JSON.stringify(e),e])};
 if(G){for(const k in G)if(golKeep(k)&&!GOL_SKIP_G.has(k))put('G.'+k,k=='clk'?golUp(G[k]):G[k]);if(G.rp)put('G.rp',golRpNote(G.rp))}
 if(P){for(const k in P)if(golKeep(k)&&!GOL_SKIP_P.has(k)&&k!='off'&&k!='def')put('P.'+k,k=='pcl'?golUp(P[k]):P[k]);
  const each=(arr,c)=>(arr||[]).forEach((p,i)=>{for(const k in p){if(!golKeep(k)||k=='x'||k=='y'||k=='fa')continue;
   let v=p[k];if(typeof v=='number'){if(v<0&&GOL_TIMERS.has(k))v=-1;else if(GOL_ROUGH[k])v=Math.round(v*GOL_ROUGH[k])/GOL_ROUGH[k]}
   put(c+i+'.'+k,v)}});
  each(P.off,'o');each(P.def,'d')}
 put('cd',refs.has(cd)?cd:null);put('sel',sel);
 const pos=[];pl.forEach(p=>pos.push(golR2(+p.x||0),golR2(+p.y||0),golR2(+p.fa||0)));
 if(P&&P.b)pos.push(golR2(+P.b.x||0),golR2(+P.b.y||0),golR2(+P.b.t||0));   // (b.t: how far along a throw is, for its height)
 return{m,pos,no:P&&P.off?P.off.length:0,nd:P&&P.def?P.def.length:0}}
// the replay being watched, in short: which play (this one or the one before; '' for anything else, like a highlight
// reel) and the replay controls. Where the playhead is goes in every update (rpt).
function golRpNote(r){return{s:r.P===P?'P':r.P===G.lastP?'LP':'',sp:r.sp==null?1:r.sp,cam:r.cam|0,pz:r.pz?1:0,pc:r.pc?1:0}}
// The career data a guest needs to draw this game: everything but the league's players, plus the players in it.
function golCast(){
 const r={};for(const k in R)if(k!='pl')r[k]=R[k];r.pl=GOL.castPl;
 return{t:'cast',R:r,OPT:typeof OPT!='undefined'?OPT:{},name:GOL.name}}
function golHostSend(now){
 if(!G)return;
 if(G!==GOL.hG){GOL.hG=G;GOL.gg++}if(P!==GOL.hP){GOL.hP=P;GOL.pg++}
 const sig=JSON.stringify((G&&G.gp)||[])+'|'+(G&&G.opp&&G.opp.n);
 if(sig!=GOL.castSig||now-GOL.castT>GOL_CAST_MS){GOL.castSig=sig;GOL.castT=now;
  const ids=new Set((G&&G.gp)||[]);GOL.castPl=(R.pl||[]).filter(p=>ids.has(p.id)||p.id===R.me);GOL.guests.forEach(g=>{g.cast=0})}
 const sid=typeof gvSeat=='function'?gvSeat():null,all=golState(),mine=sid?gvState():null,menu=!$('modal').hidden?1:0,fx=GOL.fx;GOL.fx=[];
 if(typeof shakeT=='number'){if(shakeT>GOL.shk+.02)fx.push(['shake',[golR2(shakeT),golR2(shakeA)]]);GOL.shk=shakeT}
 let cast=null;
 GOL.guests.forEach((g,id)=>{
  // Player 2 gets the picture from their own side (p2view.js), numbered apart (odd), so the two never mix
  const p2=id===sid?1:0,st=p2?mine:all,gg=GOL.gg*2+p2,pg=GOL.pg*2+p2;if(g.p2!==p2){g.p2=p2;g.cast=0;g.base=null}
  if(!g.cast){netSend(p2?gvCast():cast=cast||golCast(),id);g.cast=1}
  const full=!g.base||g.gg!==gg||g.pg!==pg,s=[],d=[];   // a new game or a new play: send everything
  st.m.forEach((v,k)=>{
   // what the guest still has: everything in the same play; on a new play, only G (unless it points into the old play)
   const b=g.base&&g.gg===gg&&(g.pg===pg||(k[0]=='G'&&!v[0].includes('{"$":')))?g.base.get(k):null;
   if(b&&b[0]===v[0])return;
   // a list that only grew (the play-by-play, up to 400 lines): just the new end
   if(b&&Array.isArray(v[1])&&Array.isArray(b[1])&&b[1].length&&v[1].length>b[1].length&&v[0].startsWith(b[0].slice(0,-1)+','))return s.push(k,{$a:v[1].slice(b[1].length),n:b[1].length});
   s.push(k,v[1])});
  if(g.base)g.base.forEach((v,k)=>{if(!st.m.has(k))d.push(k)});   // (also when sending everything: G outlives a play)
  const pj=JSON.stringify(st.pos),pos=full||pj!==g.pos?st.pos:undefined;   // nobody moved (between plays): no positions
  const msg={t:'st',tm:now,gg,pg,no:st.no,nd:st.nd,s,d,pos,mn:menu,f:full?1:0};
  if(P&&P.rf&&typeof P.rT=='number')msg.rt=golR2(P.rT);   // the play clock, while the play is being recorded
  if(G.rp&&typeof G.rp.t=='number')msg.rpt=golR2(G.rp.t);   // the replay's playhead
  if(fx.length)msg.fx=p2?fx.map(([n,a])=>[n,gvFx(n,a)]):fx;
  if(typeof golP2Extra=='function')Object.assign(msg,golP2Extra(id,g));   // Player 2 (p2.js)
  netSend(msg,id);
  g.base=st.m;g.gg=gg;g.pg=pg;g.pos=pj})}

// The host notes the calls in GOL_FXN that do not come from drawing (the guest's own drawing makes those), and only the
// outermost one (sfx('big') plays a crowd 'ooh' itself). Players go as {pid}: a stat card only needs to know who.
function golFxArg(v){
 if(typeof v=='number')return isFinite(v)?golR2(v):0;if(typeof v=='string')return v.slice(0,200);
 return v&&typeof v=='object'&&v.pid!=null?{pid:v.pid}:null}
GOL_FXN.forEach(n=>{const f=globalThis[n];if(typeof f!='function')return;
 globalThis[n]=function(...a){
  if(GOL.role=='host'&&!GOL.drawing&&!GOL.fxIn&&GOL.guests.size&&GOL.fx.length<60)GOL.fx.push([n,a.slice(0,4).map(golFxArg)]);
  GOL.fxIn++;try{return f.apply(this,a)}finally{GOL.fxIn--}}});
{const _d=draw;draw=function(...a){GOL.drawing++;try{return _d.apply(this,a)}finally{GOL.drawing--}}}
// the guest, showing an update: the same calls. Numbers are kept small; text is cleaned like all text from the host.
const golNum=(v,lo,hi)=>Math.min(hi,Math.max(lo,+v||0));
const GOL_FXF={
 sfx:a=>sfx(String(a[0])),sReact:a=>sReact(String(a[0]),a[1]==null?undefined:golNum(a[1],0,2)),
 ltShow:a=>a[0]&&ltShow({pid:a[0].pid},String(a[1]||'')),xBanner:a=>xBanner(String(a[0]||''),String(a[1]||''),String(a[2]||'')),
 xConf:()=>xConf(),puff:a=>puff(golNum(a[0],-20,140),golNum(a[1],-20,80),golNum(a[2],0,20)|0,golNum(a[3],0,4)),
 shake:a=>{shakeT=Math.max(shakeT,golNum(a[0],0,1));shakeA=golNum(a[1],0,12)}};
function golFxRun(fx){
 if(!Array.isArray(fx))return;
 for(const e of fx.slice(0,60)){if(!Array.isArray(e)||!Object.hasOwn(GOL_FXF,e[0]))continue;
  try{GOL_FXF[e[0]](golClean(Array.isArray(e[1])?e[1]:[]))}catch(err){}}}

// ---------- drawing what the host sends (guest) ----------
// Text from the host ends up in this page's menus and labels, some built as HTML. So no text from the host may carry
// the characters HTML (or an onclick="...('...')") needs: < > " ` go, ' becomes ’ and a "quote" “quote” (names like O'Neil still read right).
const golTxt=t=>t.replace(/"([^"<>]*)"/g,'\u201c$1\u201d').replace(/[<>"`]/g,'').replace(/'/g,'\u2019');
function golClean(v){
 if(typeof v=='string')return golTxt(v);if(!v||typeof v!='object')return v;
 if(Array.isArray(v))return v.map(golClean);
 const o={};for(const k in v)o[golTxt(k)]=golClean(v[k]);return o}
function golDec(v){
 if(typeof v=='string')return golTxt(v);if(!v||typeof v!='object')return v;
 if(Array.isArray(v))return v.map(golDec);
 if(typeof v.$=='string'&&Object.keys(v).length==1){const t=v.$,i=+t.slice(1);
  if(t=='G')return G;if(t=='P')return P;if(t[0]=='r')return GOL.rpl.get(i)||null;const a=t[0]=='o'?P.off:P.def;return(a&&a[i])||null}
 const o={};for(const k in v)o[golTxt(k)]=golDec(v[k]);return o}
// set obj[k]=v, but keep the same object where there is one (drawing may have stored its own _values on it)
function golPut(obj,k,v){
 const o=obj[k],plain=x=>x&&typeof x=='object'&&!Array.isArray(x)&&!GOL.pls.has(x)&&!GOL.rset.has(x)&&x!==G&&x!==P;
 if(plain(o)&&plain(v)){for(const kk in o)if(golKeep(kk)&&!(kk in v))delete o[kk];for(const kk in v)golPut(o,kk,v[kk])}
 else obj[k]=v}
function golTarget(k){
 const i=k.indexOf('.');if(i<0)return null;const a=k.slice(0,i),f=k.slice(i+1);
 if(a=='G')return[G,f];if(a=='P')return[P,f];
 const arr=a[0]=='o'?P.off:a[0]=='d'?P.def:null,p=arr&&arr[+a.slice(1)];return p?[p,f]:null}
// late: the update is long overdue (the tab was in the background), so its sounds and pop-ups are skipped
function golApply(m,late){
 if(m.gg!==GOL.cur.gg){G={};GOL.cur.gg=m.gg;GOL.newG=1;GOL.lastP=null}
 if(m.pg!==GOL.cur.pg||!P||!P.off){if(P&&P.rf&&P.rf.length>12)GOL.lastP=P;   // the play before, for a replay of it
  P={off:[],def:[]};GOL.cur.pg=m.pg;GOL.recT=-1}
 const size=(a,n)=>{while(a.length<n)a.push({});a.length=n};size(P.off,m.no);size(P.def,m.nd);
 GOL.pls=new Set([...P.off,...P.def]);
 for(let i=0;i<m.s.length;i+=2){const k=m.s[i],v=golDec(m.s[i+1]);
  if(k=='cd'){cd=v||P.def[0]||null;continue}if(k=='sel'){sel=+v||0;continue}if(k=='G.rp'){golRp(v);continue}
  const t=golTarget(golTxt(String(k)));if(!t)continue;
  if(v&&Array.isArray(v.$a)&&typeof v.n=='number'){   // the new end of a list
   const a=t[0][t[1]];if(Array.isArray(a)&&a.length===v.n)a.push(...v.$a);else golResync();continue}
  golPut(t[0],t[1],v)}
 for(const k of m.d){const t=golTarget(k);if(t)delete t[0][t[1]]}
 const c=GOL.cur;c.tm=m.tm;if(m.pos)c.pos=m.pos;c.rt=typeof m.rt=='number'?m.rt:null;c.rpt=typeof m.rpt=='number'?m.rpt:null;
 GOL.menu=m.mn;GOL.got=1;
 if(GOL.newG){GOL.newG=0;golFresh()}
 // a new play-by-play line pops up for a few seconds, as on the host (not the one already there when you join)
 const pb=G&&G.pbp,l=Array.isArray(pb)&&pb.length?pb[pb.length-1]:null;
 if(l!==GOL.pbpL){if(GOL.pbpL!==undefined&&l&&!late)G.pbT=4.5;GOL.pbpL=l}
 if(m.fx&&!late)golFxRun(m.fx)}
// the guest's copy went out of step (it should not): ask the host for everything again
function golResync(){const t=performance.now();if(t-(GOL.rsT||0)<1000)return;GOL.rsT=t;netSend({t:'rs'})}
// the host's replay note (golRpNote) -> the guest's own replay of its own recording of that play
function golRp(v){
 const src=v&&v.s=='P'?P:v&&v.s=='LP'?GOL.lastP:null;
 if(!src||!src.rf||src.rf.length<2){G.rp=null;return}
 let r=G.rp;if(!r||r.P!==src)r=G.rp={P:src,t:src.rf[0].t,i:0,ph:G.phase,msg:G.msg,hold:0};
 r.sp=golNum(v.sp,0,2)|0;r.cam=golNum(v.cam,0,2)|0;r.pz=v.pz?1:0;r.pc=v.pc?1:0;r.man=1}
// record what we show, as the host records the play (extras.js xRec), on the host's play clock
function golRec(rt){
 if(rt==null||!P||!Array.isArray(P.rp)||!P.rp.length||rt<GOL.recT+1/70||typeof xRec!='function')return;
 if(!P.rf)P.rf=[];GOL.recT=rt;P.rT=rt;try{xRec(0)}catch(e){}}
// after a new game (or new cast) arrives: the bits of the game that are worked out once, at kickoff
function golFresh(){
 if(!G||!G.opp)return;
 try{LU=lineup(0);LUc=lineup(G.opp.i)}catch(e){}
 try{if(typeof uniforms=='function')uniforms()}catch(e){}}
// After an interception or a fumble the play goes on, but the two teams trade places in the lists (P.off, P.def).
// golIds: the players in an update's list, by id (ids: those in the update before it; the same list if nobody moved).
function golIds(m,ids){
 if(m._ids!==undefined)return m._ids||ids;let r=null;
 for(let i=0;i<m.s.length;i+=2){const k=/^([od])(\d+)\.pid$/.exec(m.s[i]);if(k){r=r||ids.slice();r[(k[1]=='o'?0:m.no)+ +k[2]]=m.s[i+1]}}
 m._ids=r&&r.join()!==ids.join()?r:null;return m._ids||ids}
// ... and where each player we show is in the next update (-1: gone), so everybody glides to his own next place
function golMoved(nx,pl){const now=pl.map(p=>p.pid),n=golIds(nx,now);return n===now?null:now.map(id=>n.indexOf(id))}
// glide everyone between the update we are showing and the next one
function golLerp(nx,rt){
 const a=GOL.cur.pos;if(!a||!P||!P.off)return;
 const c=GOL.cur,pl=[...P.off,...P.def],same=nx&&nx.gg===c.gg&&nx.pg===c.pg&&nx.tm>c.tm;let b=null,k=0;
 if(same)k=Math.min(1,Math.max(0,(rt-c.tm)/(nx.tm-c.tm)));
 if(same&&(!nx.pos||nx.pos.length===a.length))b=nx.pos||a;
 const mix=(u,v)=>v==null?u:u+(v-u)*k,to=b&&b!==a?golMoved(nx,pl):null;
 pl.forEach((p,i)=>{const j=i*3,n=to?to[i]*3:j;let x=a[j],y=a[j+1],f=a[j+2];
  if(b&&n>=0){x+=(b[n]-x)*k;y+=(b[n+1]-y)*k;let df=b[n+2]-f;df=Math.atan2(Math.sin(df),Math.cos(df));f+=df*k}
  p.x=x;p.y=y;p.fa=f});
 const j=pl.length*3;if(P.b&&a.length>j+2){let x=a[j],y=a[j+1],t=a[j+2];if(b){x+=(b[j]-x)*k;y+=(b[j+1]-y)*k;if(b[j+2]>=t)t+=(b[j+2]-t)*k}
  P.b.x=x;P.b.y=y;if(typeof P.b.t=='number')P.b.t=t}
 // the play clock (recording) and the replay's playhead glide the same way
 if(c.rt!=null)golRec(mix(c.rt,same?nx.rt:null));
 const r=G&&G.rp;if(r&&c.rpt!=null&&r.P&&r.P.rf&&r.P.rf.length){const rf=r.P.rf;r.t=mix(c.rpt,same?nx.rpt:null);
  while(r.i>0&&rf[r.i].t>r.t)r.i--;while(r.i<rf.length-1&&rf[r.i+1].t<=r.t)r.i++;if(r.i>rf.length-1)r.i=rf.length-1}}
// takes the place of the game's gameTick while watching
function golGuestTick(){
 const now=performance.now();if(GOL.off==null)return golOverlay();
 const rt=now-GOL.off-GOL_DELAY,q=GOL.q;
 while(q.length&&q[0].tm<=rt){const m=q.shift();golApply(m,rt-m.tm>500)}
 golLerp(q[0],rt);
 if(typeof gp2Pred=='function')try{gp2Pred(now)}catch(e){}   // Player 2's own player, moved ahead (p2.js)
 golOverlay()}

// ---------- watch mode: the guest's own game steps aside ----------
function golWatchOn(){
 if(document.body.classList.contains('golw'))return;
 document.body.classList.add('golw');
 // never save anything on this page from now on (the host's team is about to be loaded in place of yours)
 try{const S=Storage.prototype;S.setItem=function(){};S.removeItem=function(){};S.clear=function(){}}catch(e){}
 try{save=function(){}}catch(e){}try{if(typeof optSave=='function')optSave=function(){}}catch(e){}
 gameTick=golGuestTick;
 // replays: the host decides when one ends (its G.rp goes away), and the "any key to skip" note is not for us
 try{rpEnd=function(){}}catch(e){}
 try{const _rd=rpDraw;rpDraw=function(...a){const ft=X.fillText;
  X.fillText=function(t,...b){if(t==='any key to skip'||t==='tap to skip')t=(GOL.host||'Host')+'\u2019s replay';return ft.call(this,t,...b)};
  try{return _rd.apply(this,a)}finally{X.fillText=ft}}}catch(e){}
 addEventListener('pointerdown',golAudio,true);
 $('modal').hidden=true}
// sound needs a click or a key on this page first; keys never reach the game here, so start it ourselves
function golAudio(){try{if(typeof sInit=='function')sInit();if(typeof AC!='undefined'&&AC&&AC.state=='suspended')AC.resume()}catch(e){}}
// every key on this page comes here first (a little script in football.html, ahead of the game's own handlers). While
// watching, none reach the guest's own game. Player 2's do: they play it (p2view.js). Typing in the online panel works as usual.
function golKeyFirst(e){
 if(!document.body.classList.contains('golw')||(e.target&&e.target.closest&&e.target.closest('#golp,#gp2bar')))return;
 if(e.type=='keydown')golAudio();
 if(typeof golP2Key=='function'&&golP2Key(e))return;   // Player 2: the game's own keys
 e.stopImmediatePropagation();if(e.type=='keydown'&&(e.key==' '||e.key.startsWith('Arrow')))e.preventDefault()}
// Leaving on purpose says so first ('bye'), so the other side doesn't wait for you to reconnect (rejoin.js). The
// connection is closed a moment later, so the 'bye' gets there.
function golLeave(why){
 const g=NET.role=='guest',pr=NET.peer;if(NET.role&&why!='host')netSend({t:'bye'});
 const close=()=>{if(NET.peer===pr)netLeave()};
 // a guest's page holds the host's game now, so start it fresh; a host just closes the room and plays on
 if(g||document.body.classList.contains('golw')){GOL.role=null;return setTimeout(()=>{close();location.replace(golHere({bye:why||'left'}))},why=='host'?0:200)}
 setTimeout(close,250);
 if(typeof golRjClear=='function')golRjClear();
 if(typeof golP2Left=='function')golP2Left(null);GOL.role=null;GOL.guests.clear();golUI()}
// this page's address with other settings (and the broker and relay settings, NET_PASS, kept)
function golHere(set){const u=new URL('online/football.html',document.baseURI),q=new URLSearchParams(location.search);
 NET_PASS.forEach(k=>{if(q.has(k))u.searchParams.set(k,q.get(k))});for(const k in set)if(set[k]!=null)u.searchParams.set(k,set[k]);return u.pathname+u.search}

// ---------- connection callbacks ----------
const golHostCb={
 onStatus:(t,k)=>golStatus(t,k),
 onJoined(){GOL.role='host';GOL.mini=null;golUI()},
 onJoin(id,name,hello){
  // tok: the guest's rejoin token (letters and numbers), so a friend who drops can get their seat back (rejoin.js)
  const tok=hello&&typeof hello.tok=='string'&&/^[A-Za-z0-9]{6,16}$/.test(hello.tok)?hello.tok:null;
  GOL.guests.set(id,{name,base:null,cast:0,tok,mw:hello&&hello.mw?1:0});   // (mw: only here to watch a league game, match.js)
  if(GOL.mini==null)GOL.mini=1;
  if(typeof golRjJoin=='function')golRjJoin(id);if(typeof golSocJoin=='function')golSocJoin(id);golWho();golUI()},
 onLeave(id){if(typeof golRjLeave=='function')golRjLeave(id);if(typeof golSocLeave=='function')golSocLeave(id);
  if(typeof golP2Left=='function')golP2Left(id);GOL.guests.delete(id);golWho();golUI()},
 onPageHide(){netSend({t:'bye'})},
 onMsg(m,id){
  if(m&&m.t=='rs'){const g=GOL.guests.get(id);if(g)g.base=null;return}   // a guest asks for everything again
  if(m&&m.t=='bye'){const g=GOL.guests.get(id);if(g)g.bye=1;return}   // leaving on purpose: no waiting for them
  if(m&&typeof golSocHostMsg=='function'&&golSocHostMsg(m,id))return;   // chat (social.js)
  if(m&&typeof golLobbyHostMsg=='function'&&golLobbyHostMsg(m,id))return;   // the lobby (lobby.js)
  if(typeof golP2HostMsg=='function')golP2HostMsg(m,id)}};   // otherwise guests only send what Player 2 does (p2.js)
const golGuestCb={
 onStatus:(t,k)=>golStatus(t,k),
 onJoined(){GOL.role='guest';GOL.mini=0;if(typeof golRjJoined=='function')golRjJoined();golWatchOn();golUI()},   // open, so "Play as Player 2" is in sight
 // the connection dropped: try to get back in (rejoin.js), unless the host closed the room on purpose
 onLeave(){if(!GOL.bye&&typeof golRejoin=='function'&&golRejoin())return;golLeave(GOL.bye?'closed':'host')},
 onPageHide(){netSend({t:'bye'})},
 onMsg(m){
  if(m.t=='bye'){GOL.bye=1;return}
  if(typeof golSocGuestMsg=='function'&&golSocGuestMsg(m))return;   // chat, who joined (social.js)
  if(m.t=='cast'){m=golClean(m);GOL.host=String(m.name||'Host').slice(0,16);
   try{if(m.R&&m.R.pl){R=m.R;GOL.rpl=new Map(R.pl.map(p=>[p.id,p]));GOL.rset=new Set(R.pl)}}catch(e){}
   // the host's settings, but couch mode off: its "PLAYER 2: I J K L" sign is for a second keyboard, not for us
   // (Player 2: the rules are the host's, how it looks is their own choice. gvCastIn)
   try{if(typeof gvCastIn=='function')gvCastIn(m);if(m.OPT&&typeof OPT!='undefined'){OPT=m.OPT;OPT.p2=0}}catch(e){}
   GOL.cast=1;golFresh();golAudio();golUI();return}   // (the host's settings may have sound on where ours had it off)
  if(m.t=='who'){GOL.who=m.list;golUI();return}
  if(m.t!='st'){if(typeof golP2GuestMsg=='function')golP2GuestMsg(m);return}
  if(typeof golP2St=='function')golP2St(m);
  const now=performance.now(),off=now-m.tm;
  GOL.off=GOL.off==null||off<GOL.off?off:GOL.off+(off-GOL.off)*.01;   // the host's clock vs ours; see dot.js
  // a full update (a new play): catch up on everything before it at once, so the new play starts on time
  if(m.f)while(GOL.q.length)golApply(GOL.q.shift());
  GOL.q.push(m);GOL.rateB++}};
function golWho(){netSend({t:'who',list:[GOL.name,...[...GOL.guests.values()].map(g=>g.name)]})}

// ---------- the online panel ----------
function golStatus(t,k){GOL.status=[t,k||''];GOL.statusT=performance.now();golUI()}
// how a connection goes (net.js netVia): "direct" or "relayed", with a tooltip that says what it means
function golVia(id,sep){const[t,tip]=netViaText(netVia(id));return t?`${sep}<span class="golvia${t.startsWith('relayed')?' golrl':''}" title="${golEsc(tip)}">${t}</span>`:''}
const golEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function golUI(){
 const el=$('golp');if(!el)return;
 if(GOL.role&&GOL.status&&performance.now()-GOL.statusT>4000)GOL.status=null;   // in a room, notes fade after a few seconds
 const st=GOL.status||['',''],s=st[0]?`<div class="gols ${st[1]}">${golEsc(st[0])}</div>`:'';
 if(GOL.role=='host'&&NET.code){
  // each guest: name (ping, how connected: direct / relayed)
  const n=GOL.guests.size,who=[...GOL.guests].map(([id,g])=>{const r=netRtt(id);return`${golEsc(g.name)} (${r==null?'...':Math.round(r)+' ms'}${golVia(id,', ')})`}).join(', ');
  const p2=typeof golP2Pill=='function'?golP2Pill():'';
  if(GOL.mini){el.innerHTML=`<button id="golm" class="golpill" title="Show the room">● ${NET.code} · ${n} in the room${p2}</button>${s}`;$('golm').onclick=()=>{GOL.mini=0;golUI()};return}
  el.innerHTML=`<div class="golrow"><button id="golm" title="Make this small">–</button><span class="golcode">${NET.code}</span><span>${n?who+' watching':'Give a friend the code'}</span>
   ${n&&GOL.rate?`<span class="golkb">${Math.round(GOL.rate)} KB/s</span>`:''}<button id="golcp">Invite link</button><button id="golx">Close room</button></div>${s}`;
  // the invite link carries this page's broker and relay settings (NET_PASS): a friend needs the same ones
  $('golcp').onclick=()=>{const l=new URL('online/football.html?join='+NET.code,document.baseURI),q=new URLSearchParams(location.search);
   NET_PASS.forEach(k=>{if(q.has(k))l.searchParams.set(k,q.get(k))});const u=l.href,ask=()=>prompt('Invite link',u);
   try{navigator.clipboard.writeText(u).then(()=>golStatus('Invite link copied.','ok'),ask)}catch(e){ask()}};   // (no clipboard: show it)
  $('golx').onclick=()=>{golLeave();golStatus('Room closed.')};$('golm').onclick=()=>{GOL.mini=1;golUI()};
  if(n&&typeof golP2UI=='function')golP2UI(el);return}
 if(GOL.role=='guest'){
  const r=NET.rtt,on=typeof gvMine=='function'&&gvMine();
  const p2=typeof golP2Pill=='function'?golP2Pill():'';
  if(GOL.mini){el.innerHTML=`<button id="golm" class="golpill" title="Show more">● ${on?'Playing':'Watching'} ${golEsc(GOL.host||'...')}${on?p2.replace(' (you are Player 2)',''):p2}</button>${s}`;$('golm').onclick=()=>{GOL.mini=0;golUI()};return}
  el.innerHTML=`<div class="golrow"><button id="golm" title="Make this small">–</button><b>${on?'Playing':'Watching'} ${golEsc(GOL.host||'...')}</b><span>ping ${r==null?'...':Math.round(r)+' ms'}${golVia('h',' · ')}</span><button id="golx">Leave</button></div>${s}`;
  $('golx').onclick=()=>golLeave('left');$('golm').onclick=()=>{GOL.mini=1;golUI()};
  if(GOL.cast&&typeof golP2UI=='function')golP2UI(el);return}
 if(!GOL.open){el.innerHTML=`<button id="golo">Online</button>${s}`;$('golo').onclick=()=>{GOL.open=1;golUI()};return}
 el.innerHTML=`<div class="golrow"><b>Online</b><input id="goln" placeholder="Your name" maxlength="16" value="${golEsc(GOL.name)}">
  <button id="golh" class="golbig">Host a room</button><span>or</span><input id="golc" class="golci" placeholder="CODE" maxlength="4" value="${golEsc(GOL.code||'')}"><button id="golj">Watch</button><button id="golc2">✕</button></div>
  <div class="golsub">Host: you play, friends watch live or take the other team. Watch: type a friend's room code.</div>${s}`;
 const nm=()=>{GOL.name=($('goln').value.trim()||'Player').slice(0,16);try{localStorage.setItem('goName',GOL.name)}catch(e){}return GOL.name};
 $('golc').oninput=()=>{GOL.code=$('golc').value};
 $('golh').onclick=()=>netHost(golHostCb,nm());
 $('golj').onclick=()=>netJoin($('golc').value,golGuestCb,nm(),{tok:GOL.tok});
 $('golc').onkeydown=e=>{if(e.key=='Enter')$('golj').click()};
 $('golc2').onclick=()=>{GOL.open=0;golUI()}}
// the "waiting" / "in the menus" sign over the field while watching (plain text: textContent)
function golOverlay(){
 const o=$('golov');if(!o)return;let t='';
 if(GOL.role=='guest'){if(!GOL.got||!GOL.cast)t='Waiting for the game...';else if(GOL.menu)t=GOL.host+' is in the menus...';
  else if(G&&G.phase=='replay'&&!G.rp)t=GOL.host+' is watching a replay...'}   // (one we did not see the whole of)
 if(o._t!==t){o._t=t;o.textContent=t;o.style.display=t?'':'none'}}

// ---------- the loop: host sends, both refresh the panel now and then ----------
let golLastUI=0;
function golFrame(now){
 if(GOL.role=='host'&&NET.code&&GOL.guests.size&&now-GOL.lastSnap>=GOL_SNAP_MS){
  GOL.lastSnap=Math.max(GOL.lastSnap+GOL_SNAP_MS,now-GOL_SNAP_MS);   // a steady 20 a second
  try{golHostSend(now)}catch(e){console.error(e)}}
 if(now-golLastUI>1000){golLastUI=now;
  if(GOL.role=='host'){GOL.rate=(NET.sent-GOL.rateB)/1024;GOL.rateB=NET.sent}
  if(GOL.role)golUI()}
 requestAnimationFrame(golFrame)}
{const p=document.createElement('div');p.id='golp';document.body.appendChild(p);
 const o=document.createElement('div');o.id='golov';o.style.display='none';$('wrap').appendChild(o);
 try{GOL.name=localStorage.getItem('goName')||''}catch(e){}
 const q=new URLSearchParams(location.search),j=q.get('join'),bye=q.get('bye');
 if(j){GOL.open=1;GOL.code=j.toUpperCase().slice(0,4)}   // invite links: online/football.html?join=CODE
 if(bye){GOL.open=1;GOL.status=[bye=='host'?'The host left, or the connection dropped.':bye=='closed'?'The host closed the room.':'You left the room.',bye=='left'?'':'bad']}
 // a rejoin token for this page: the same one after a reconnect (rj on the address), else a new one
 GOL.tok=/^[A-Za-z0-9]{6,16}$/.test(q.get('rj')||'')?q.get('rj'):Array.from({length:10},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join('');
 golUI();requestAnimationFrame(golFrame)}
