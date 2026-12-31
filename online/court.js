'use strict';
// Hardwood Lab (basketball) and Pitch Lab (soccer) online: watch a friend's game live (online/hoops.html and
// online/soccer.html). Player 2 (a friend takes the other team) is cp2.js and cview.js. Football has its own version of this file
// (watch.js); this one is shared by the two "court" games, which are built the same way: one object G holds the whole
// game (G.ent the players on the court or pitch, G.b the ball), hStep() runs the rules, hEvents() plays the sounds and
// pop-ups queued in G.ev, hDraw() draws.
//
// HOST: plays the real game on this page, exactly as usual. 20 times a second it sends each guest what changed in G:
// every value, every player's values, and everyone's position (a few hundred bytes). Who is on the court comes once, at
// the start (the "cast": the host's league with just the players in this game, and the host's settings, so the guest
// sees the same teams, names, colours and features). The sounds and pop-ups the host's game queued (G.ev) go with the
// next update. An instant replay goes once, when it starts (its frames), then each update says where the playhead is.
// GUEST: never runs the rules. Its own copy of the game draws what the host sends, with all the visual extras, a tenth
// of a second in the past so it can glide players between updates.
//
// Nothing a guest does while watching is saved: watching switches saving off on that page until it is closed, so the
// host's league can never end up in the guest's save. Leaving reloads the page.
// The connection is net.js; who comes back after a dropped connection is rejoin.js; quick chat is social.js (both the
// same files football uses, which is why the names here match watch.js's).
//
// The page sets GOL_PAGE (this page, from the game's folder) and GOL_SPORT ('hoops' or 'soccer') before this file.

const GOL_SNAP_MS=50,GOL_DELAY=110,GOL_CAST_MS=120000;   // (the cast goes again at once when the players change)
// Not sent: the replay recording (the guest records nothing; a replay is sent when it starts), saved highlights, the
// replay itself (sent its own way), the sound queue (sent as ev), and values the drawing works out by itself (found by
// watching which values change while the game draws: the ball-preview spot, the referee, the pitch lines). Names
// starting with _ are never sent either.
const GOL_SKIP_G=new Set(['rec','hls','rp','ev','pvBT','pvBZ','lines','ref','camX','camY','camOn','gfxOn','gfxErr','refl',
 'trk','trkCur','mkfx']);   // (the ball's arc and the made-shot burst: the guest makes its own, golFxGuest)
const GOL_SKIP_E=new Set(['x','y','z','fa','bh','ph','tx','ty']);   // (x y z fa go in pos, every time; tx ty: where the rules steer
// a player, which nothing drawn reads)
// values that only need to be roughly right for drawing (1: whole numbers, 10: tenths), with everything inside them:
// speeds, a player's cooldowns (to a quarter second), everyone's stamina (a bar) and minutes played (the box score)
const GOL_ROUGH={vx:10,vy:10,vz:10,cd:4},GOL_ROUGH_G={st:1,secs:1,mom:10,b:10,clk:1000};
const GOL={role:null,name:'',
 // host
 hG:null,gg:0,eg:0,eSig:'',eid:new WeakMap(),eN:0,rpid:new WeakMap(),rpN:0,guests:new Map(),castPl:[],lastSnap:0,castSig:'',castT:0,rate:0,rateB:0,
 fx:[],mk:[],idleT:0,
 // guest
 host:'',q:[],cur:{gg:-1,eg:-1,tm:0,pos:null,rpi:null},off:null,menu:0,cast:0,got:0,em:new Map(),rpl:new Map(),rset:new Set(),
 evq:[],rpf:null,pbpL:undefined};
const golKeep=k=>!!k&&k[0]!='_';
const golR2=v=>Number.isInteger(v)?v:Math.round(v*100)/100;
// the clocks, sent the way they are shown (the game clock rounded down, the shot clock up), so a stopped one reads the same
const golClk=(k,v)=>typeof v!='number'||!isFinite(v)?v:k=='clk'?Math.floor(v*1000+1e-6)/1000:k=='shot'?Math.ceil(v*100-1e-6)/100:v;
const golGameOn=()=>!!G&&!!G.ent&&!$('gamewrap').hidden;

// ---------- turning the game into plain data (host) ----------
// refs: a player on the court -> 'e' + a number that stays his for the whole game (subs get new numbers), a career
// player (R.pl) -> 'r' + id, a team (R.t) -> 't' + its index, and G itself. Inside another value (the ball handler, a
// defender's man, the career record behind a player) they go as {$:'e3'}, so they stay the same object on the guest.
function golEid(e){let n=GOL.eid.get(e);if(!n){n=++GOL.eN;GOL.eid.set(e,n)}return n}
function golEnc(v,refs,path,depth,q){
 if(typeof v=='number')return isFinite(v)?(q?Math.round(v*q)/q:golR2(v)):null;
 if(v==null||typeof v!='object')return typeof v=='function'||typeof v=='symbol'||typeof v=='bigint'?undefined:v;
 const r=refs.get(v);if(r)return{$:r};
 if(depth>8||path.has(v)||(typeof Node!='undefined'&&v instanceof Node)||v instanceof Map||v instanceof Set||ArrayBuffer.isView(v))return undefined;
 // a player of this game we haven't numbered (a placeholder from a replay, say): leave him out
 if(v.p&&v.cd&&typeof v.t=='number'&&'fa' in v)return null;
 path.add(v);let out;
 if(Array.isArray(v))out=v.map(x=>{const e=golEnc(x,refs,path,depth+1,q);return e===undefined?null:e});
 else{out={};for(const k in v){if(!golKeep(k))continue;const e=golEnc(v[k],refs,path,depth+1,q);if(e!==undefined)out[k]=e}}
 path.delete(v);return out}
// (GOL.tr, GOL.skip, GOL.tid: set while the picture is made for Player 2, who sees the court from the other end with
// their own team as "you": cview.js.)
// The whole picture right now: key -> [JSON text, value]. Keys: 'G.sc', 'e12.act' (player 12), 'ents' (who is on the
// court, in order), 'G.rp' (the replay being watched, in short). Positions go separately in pos, every time.
function golState(){
 const m=new Map(),refs=new Map(),path=new Set(),ents=G.ent||[];
 GOL.castPl.forEach(r=>refs.set(r,'r'+r.id));(R&&R.t||[]).forEach((t,i)=>{if(t&&typeof t=='object')refs.set(t,'t'+(GOL.tid?GOL.tid(i):i))});
 refs.set(G,'G');const ids=ents.map(e=>{const n=golEid(e);refs.set(e,'e'+n);return n});
 const put=(k,v,q)=>{let e=golEnc(v,refs,path,0,q);if(e===undefined)e=null;if(GOL.tr&&e!==null)e=GOL.tr(k,e);m.set(k,[JSON.stringify(e),e])};
 put('ents',ids);   // first: who is on the court, so the links that follow find them
 for(const k in G)if(golKeep(k)&&k!='ent'&&k!='b'&&!GOL_SKIP_G.has(k)&&!(GOL.skip&&GOL.skip.has(k)))put('G.'+k,golClk(k,G[k]),GOL_ROUGH_G[k]);
 // the ball, without where it is (that goes in pos)
 if(G.b){const b={};for(const k in G.b)if(k!='x'&&k!='y'&&k!='z')b[k]=G.b[k];put('G.b',b,GOL_ROUGH_G.b)}
 if(G.rp&&Array.isArray(G.rp.fr))put('G.rp',golRpNote(G.rp));
 ents.forEach((e,i)=>{const c='e'+ids[i]+'.';for(const k in e){if(!golKeep(k)||GOL_SKIP_E.has(k))continue;
  put(c+k,e[k],GOL_ROUGH[k])}});
 const sig=ids.join(',');if(sig!==GOL.eSig){GOL.eSig=sig;GOL.eg++}
 let pos=[];ents.forEach(e=>pos.push(golR2(+e.x||0),golR2(+e.y||0),golR2(+e.z||0),golR2(+e.fa||0)));
 const b=G.b;if(b)pos.push(golR2(+b.x||0),golR2(+b.y||0),golR2(+b.z||0));
 if(GOL.tr)pos=GOL.tr('pos',pos);
 return{m,pos,ne:ents.length}}
// the replay being watched: which one (a number; its frames go once, golRpFrames), where its playhead is, the controls
function golRpNote(r){let n=GOL.rpid.get(r.fr);if(!n){n=++GOL.rpN;GOL.rpid.set(r.fr,n)}return{n,sp:r.sp==null?1:r.sp,pz:r.pause?1:0,title:String(r.title||'Replay').slice(0,60)}}
// The league data a guest needs to draw this game: the host's league without its big lists (every player, old box
// scores...), plus the players in this game and the host's own player.
function golCast(){
 const r={};for(const k in R){if(k=='pl')continue;let n=0;try{n=JSON.stringify(R[k]).length}catch(e){continue}if(n<30000)r[k]=R[k]}
 r.pl=GOL.castPl;return{t:'cast',R:r,OPT:typeof OPT!='undefined'?OPT:{},name:GOL.name}}
function golCastIds(){
 const ids=new Set((G.ent||[]).map(e=>e.p&&e.p.id));
 const add=a=>{if(Array.isArray(a))a.forEach(x=>Array.isArray(x)?add(x):ids.add(x&&typeof x=='object'?x.id:x))};
 add(G.rot);add(G.bench);add(G.xi);add(G.subs);if(G.bx)Object.keys(G.bx).forEach(k=>ids.add(+k));if(G.st)Object.keys(G.st).forEach(k=>ids.add(+k));
 if(R&&R.me!=null&&typeof R.me=='number')ids.add(R.me);if(R&&R.car&&R.car.id!=null)ids.add(R.car.id);
 return ids}
function golHostSend(now){
 if(!golGameOn()){   // in the menus (or between games): a short note now and then, so guests know
  if(now-GOL.idleT>500){GOL.idleT=now;GOL.guests.forEach((g,id)=>netSend({t:'st',idle:1,mn:1,...golP2Extra(id,g)},id))}return}
 if(G!==GOL.hG){GOL.hG=G;GOL.gg++;GOL.eSig=''}
 const ids=golCastIds(),sig=[...ids].sort().join(',')+'|'+(G.tm||'');
 if(sig!=GOL.castSig||now-GOL.castT>GOL_CAST_MS){GOL.castSig=sig;GOL.castT=now;
  GOL.castPl=(R.pl||[]).filter(p=>ids.has(p.id));GOL.guests.forEach(g=>{g.cast=0})}
 // two pictures at most: the host's side (for friends who watch), and Player 2's (cview.js), each only if somebody needs it
 const pics=[],casts=[],pic=v=>pics[v]||(pics[v]=v?cvState():golState()),cast=v=>casts[v]||(casts[v]=v?cvCast(golCast()):golCast());
 const menu=!$('modal').hidden||G.paused?1:0,fx=GOL.fx,mk=GOL.mk;GOL.fx=[];GOL.mk=[];
 GOL.guests.forEach((g,id)=>{
  const v=cvView(id),st=pic(v),rp=st.m.get('G.rp'),gg=GOL.gg*2+v;
  if(g.view!==v){g.view=v;g.cast=0;g.rpn=null}   // took the seat, or left it: the other picture, from the start
  if(!g.cast){netSend(cast(v),id);g.cast=1}
  // a replay this guest hasn't got yet: its frames first (once; net.js cuts them into pieces)
  if(rp&&rp[1]&&g.rpn!==rp[1].n){g.rpn=rp[1].n;netSend({t:'rpf',n:rp[1].n,fr:v?cvFrames(G.rp.fr):G.rp.fr},id)}
  const full=!g.base||g.gg!==gg,s=[],d=[];   // a new game: send everything
  st.m.forEach((v,k)=>{
   const b=!full?g.base.get(k):null;if(b&&b[0]===v[0])return;
   // a list that only grew (the play-by-play): just the new end
   if(b&&Array.isArray(v[1])&&Array.isArray(b[1])&&b[1].length&&v[1].length>b[1].length&&v[0].startsWith(b[0].slice(0,-1)+','))return s.push(k,{$a:v[1].slice(b[1].length),n:b[1].length});
   s.push(k,v[1])});
  if(g.base&&!full)g.base.forEach((v,k)=>{if(!st.m.has(k))d.push(k)});
  const pj=JSON.stringify(st.pos),pos=full||pj!==g.pos?st.pos:undefined;
  const msg={t:'st',tm:now,gg,eg:GOL.eg,s,d,pos,mn:v&&menu?cvMn():menu,f:full?1:0};
  if(G.rp&&typeof G.rp.i=='number')msg.rpi=Math.round(G.rp.i*10)/10;   // the replay's playhead
  if(fx.length)msg.ev=fx;
  if(mk.length)msg.mk=v?cvMk(mk):mk;
  Object.assign(msg,golP2Extra(id,g));   // Player 2 (cp2.js)
  netSend(msg,id);
  g.base=st.m;g.gg=gg;g.pos=pj})}
// the host's sounds and pop-ups: whatever the rules queued in G.ev since the last frame (hEvents empties it)
{const _he=hEvents;hEvents=function(...a){
 if(GOL.role=='host'&&GOL.guests.size&&G&&Array.isArray(G.ev)&&G.ev.length&&GOL.fx.length<60)G.ev.forEach(x=>{if(typeof x=='string'&&GOL.fx.length<60)GOL.fx.push(x.slice(0,30))});
 return _he.apply(this,a)}}

// Hardwood Lab's made-shot burst (h-trace.js): the host says where one starts ({hx, pts, big}); the guest makes its own
// (its sparkles are only for looks), turns the ball's arc green, and runs both every frame (golFxGuest)
if(typeof mkSpawn=='function'){const _mk=mkSpawn;mkSpawn=function(hx,pts,big,...a){
 if(GOL.role=='host'&&GOL.guests.size&&GOL.mk.length<4)GOL.mk.push([golR2(+hx||0),pts|0,big?1:0]);return _mk.call(this,hx,pts,big,...a)}}
function golMkGuest(a){
 if(!Array.isArray(a)||typeof mkSpawn!='function'||!G)return;const hx=Math.min(100,Math.max(-5,+a[0]||0)),pts=Math.min(4,Math.max(0,a[1]|0));
 try{if(pts>=2&&G.trkCur&&G.trkCur.live)G.trkCur.made=true;if(feat('makefx'))mkSpawn(hx,pts,!!a[2])}catch(e){}}
function golFxGuest(dt){
 if(!G||G.rp||!G.b||typeof trState!='function')return;
 try{trState();if(feat('arc')&&typeof trSample=='function')trSample(dt);if(feat('makefx')&&typeof mkStep=='function')mkStep(dt)}catch(e){}}

// ---------- drawing what the host sends (guest) ----------
// Text from the host ends up in this page's menus and labels, some built as HTML. So no text from the host may carry
// the characters HTML (or an onclick="...('...')") needs: < > " ` go, ' becomes ’ (names like O'Neil still read right).
const golTxt=t=>t.replace(/"([^"<>]*)"/g,'\u201c$1\u201d').replace(/[<>"`]/g,'').replace(/'/g,'’');
function golClean(v){
 if(typeof v=='string')return golTxt(v);if(!v||typeof v!='object')return v;
 if(Array.isArray(v))return v.map(golClean);
 const o={};for(const k in v)o[golTxt(k)]=golClean(v[k]);return o}
function golEnt(n){n=+n;if(!(n>0))return null;let e=GOL.em.get(n);if(!e){e={cd:{},act:null};GOL.em.set(n,e);GOL.eset.add(e)}return e}
function golDec(v){
 if(typeof v=='string')return golTxt(v);if(!v||typeof v!='object')return v;
 if(Array.isArray(v))return v.map(golDec);
 if(typeof v.$=='string'&&Object.keys(v).length==1){const t=v.$,i=+t.slice(1);
  if(t=='G')return G;if(t[0]=='e')return golEnt(i);if(t[0]=='r')return GOL.rpl.get(i)||null;if(t[0]=='t')return(R&&R.t&&R.t[i])||null;return null}
 const o={};for(const k in v)o[golTxt(k)]=golDec(v[k]);return o}
// set obj[k]=v, but keep the same object where there is one (drawing may have stored its own _values on it)
function golPut(obj,k,v){
 const o=obj[k],plain=x=>x&&typeof x=='object'&&!Array.isArray(x)&&!GOL.rset.has(x)&&x!==G&&!GOL.eset.has(x)&&!(x.p&&x.cd&&typeof x.t=='number');
 if(plain(o)&&plain(v)){for(const kk in o)if(golKeep(kk)&&!(kk in v))delete o[kk];for(const kk in v)golPut(o,kk,v[kk])}
 else obj[k]=v}
GOL.ents=new Set();GOL.eset=new WeakSet();   // (every player object golEnt made: a link, never merged into)
function golTarget(k){
 const i=k.indexOf('.');if(i<0)return null;const a=k.slice(0,i),f=k.slice(i+1);
 if(a=='G')return[G,f];if(a[0]=='e'){const e=golEnt(a.slice(1));return e?[e,f]:null}return null}
// a new game: the guest's own game sets itself up for this matchup (crowd, arena, uniforms, all the bits worked out
// once at tip-off or kickoff), then the host's values replace its own
function golNewGame(s){
 let home=null,tm=null;for(let i=0;i<s.length;i+=2){if(s[i]=='G.home')home=s[i+1];if(s[i]=='G.tm')tm=s[i+1]}
 GOL.em=new Map();GOL.ents=new Set();GOL.rpf=null;
 try{if(R&&Array.isArray(tm)&&typeof home=='number'){const away=home===0?tm[1]:0;newGame(home,away,{qlen:R.qlen,hlen:R.hlen})}else G=null}catch(e){G=null}
 if(!G||!G.ent)G={ent:[],b:{x:47,y:25,z:0},sc:[0,0],ev:[],live:1};
 G.ent=[];G.ev=[];G.rp=null;G.rec=null;G.paused=false;try{closeModal()}catch(e){}}
// late: the update is long overdue (the tab was in the background), so its sounds are skipped
function golApply(m,late){
 if(m.idle){GOL.menu=1;return}
 if(m.gg!==GOL.cur.gg){GOL.cur.gg=m.gg;golNewGame(m.s)}
 for(let i=0;i<m.s.length;i+=2){const k=golTxt(String(m.s[i])),v=golDec(m.s[i+1]);
  if(k=='ents'){if(Array.isArray(v)){G.ent=v.map(golEnt).filter(Boolean);GOL.ents=new Set(G.ent);
    for(const n of[...GOL.em.keys()])if(!v.includes(n))GOL.em.delete(n)}continue}   // (subs: players who left)
  if(k=='G.rp'){golRp(v);continue}
  const t=golTarget(k);if(!t||!t[0])continue;
  if(v&&Array.isArray(v.$a)&&typeof v.n=='number'){   // the new end of a list
   const a=t[0][t[1]];if(Array.isArray(a)&&a.length===v.n)a.push(...v.$a);else golResync();continue}
  golPut(t[0],t[1],v)}
 for(const k of m.d){if(k=='G.rp'){G.rp=null;continue}const t=golTarget(golTxt(String(k)));if(t&&t[0])delete t[0][t[1]]}
 const c=GOL.cur;c.tm=m.tm;c.eg=m.eg;if(m.pos)c.pos=m.pos;c.rpi=typeof m.rpi=='number'?m.rpi:null;
 GOL.menu=m.mn;GOL.got=1;
 if(Array.isArray(m.ev)&&!late)m.ev.slice(0,30).forEach(x=>{if(typeof x=='string')GOL.evq.push(golTxt(x.slice(0,30)))});
 if(Array.isArray(m.mk)&&!late)m.mk.slice(0,4).forEach(golMkGuest)}
// the guest's copy went out of step (it should not): ask the host for everything again
function golResync(){const t=performance.now();if(t-(GOL.rsT||0)<1000)return;GOL.rsT=t;netSend({t:'rs'})}
// the host's replay note -> the guest's own replay of the frames the host sent when it started
function golRp(v){
 if(!v||!GOL.rpf||GOL.rpf.n!==v.n){G.rp=null;GOL.rpMiss=!!v;return}GOL.rpMiss=false;
 let r=G.rp;if(!r||r._n!==v.n)r=G.rp={fr:GOL.rpf.fr,i:0,sp:1,title:'Replay',pause:0,_n:v.n,after:null};
 r.sp=Math.min(2,Math.max(.1,+v.sp||1));r.pause=v.pz?1:0;r.title=String(v.title||'Replay').slice(0,60)}
function golRpFrames(m){
 if(!Array.isArray(m.fr)||m.fr.length>2000||!(+m.n>0))return;
 GOL.rpf={n:+m.n,fr:golClean(m.fr).filter(f=>f&&typeof f=='object'&&Array.isArray(f.e))}}
// glide everyone between the update we are showing and the next one
function golLerp(nx,rt){
 const a=GOL.cur.pos;if(!a||!G||!G.ent)return;
 const c=GOL.cur,same=nx&&!nx.idle&&nx.gg===c.gg&&nx.eg===c.eg&&nx.tm>c.tm;let b=null,k=0;
 if(same)k=Math.min(1,Math.max(0,(rt-c.tm)/(nx.tm-c.tm)));
 if(same&&(!nx.pos||nx.pos.length===a.length))b=nx.pos||a;
 G.ent.forEach((e,i)=>{const j=i*4;if(a.length<j+4)return;let x=a[j],y=a[j+1],z=a[j+2],f=a[j+3];
  if(b){x+=(b[j]-x)*k;y+=(b[j+1]-y)*k;z+=(b[j+2]-z)*k;let df=b[j+3]-f;df=Math.atan2(Math.sin(df),Math.cos(df));f+=df*k}
  e.x=x;e.y=y;e.z=z;e.fa=f});
 const j=G.ent.length*4;if(G.b&&a.length>=j+3){let x=a[j],y=a[j+1],z=a[j+2];if(b){x+=(b[j]-x)*k;y+=(b[j+1]-y)*k;z+=(b[j+2]-z)*k}G.b.x=x;G.b.y=y;G.b.z=z}
 // the replay's playhead glides the same way
 const r=G.rp;if(r&&c.rpi!=null){let i=c.rpi;if(same&&typeof nx.rpi=='number'&&nx.rpi>=i)i+=(nx.rpi-i)*k;r.i=Math.min(r.fr.length-1,Math.max(0,i))}}
// the guest's loop, in place of the game's own: show the updates that are due, glide, sounds, draw
function golGuestFrame(){
 if(!document.body.classList.contains('golw'))return;requestAnimationFrame(golGuestFrame);
 const now=performance.now();
 if(GOL.off!=null&&G){const rt=now-GOL.off-GOL_DELAY,q=GOL.q;
  cvBefore();   // what Player 2 changed in the game's own menus (cview.js)
  while(q.length&&q[0].tm<=rt){const m=q.shift();try{golApply(m,rt-m.tm>500)}catch(e){console.error(e);golResync()}}
  golLerp(q[0],rt);
  if(typeof gp2Pred=='function')try{gp2Pred(now)}catch(e){}   // Player 2's own player, moved ahead (cp2.js)
  cvAfter(now);
  const dt=Math.min(.1,(now-(GOL.ft||now))/1000);GOL.ft=now;
  if(G.ent&&G.ent.length){
   golFxGuest(dt);
   try{G.ev=GOL.evq.splice(0);hEvents()}catch(e){}
   if(!Array.isArray(G.ev))G.ev=[];
   try{hDraw()}catch(e){if(!GOL.drawErr){GOL.drawErr=1;console.error(e)}}}}
 golOverlay()}

// ---------- watch mode: the guest's own game steps aside ----------
function golWatchOn(){
 if(document.body.classList.contains('golw'))return;
 document.body.classList.add('golw');
 // never save anything on this page from now on (the host's league is about to be loaded in place of yours)
 try{const S=Storage.prototype;S.setItem=function(){};S.removeItem=function(){};S.clear=function(){}}catch(e){}
 try{hSave=function(){}}catch(e){}try{optSave=function(){}}catch(e){}
 // the guest's own game never runs here: no game loop, no menus, no games of its own (Player 2's menus are cview.js)
 cvWatchOn();
 try{if(typeof LOOP!='undefined'&&LOOP)cancelAnimationFrame(LOOP)}catch(e){}
 try{runLoop=function(){}}catch(e){}try{playGame=function(){}}catch(e){}try{simRest=function(){}}catch(e){}
 try{endUI=function(){}}catch(e){}try{gameMenu=function(){}}catch(e){}
 // keys and touch buttons that still reach the game (its touch buttons, a gamepad) go to the host as Player 2's (cview.js)
 try{const _k=hKey;hKey=function(code,down){if(document.body.classList.contains('golw')){cvKeyOut(code,down);return}return _k(code,down)}}catch(e){}
 // the help line at the bottom is about the host's own keys
 try{HIDEHELP=true}catch(e){}
 G=null;$('ui').hidden=true;$('gamewrap').hidden=false;$('modal').hidden=true;
 try{hResize()}catch(e){}
 addEventListener('pointerdown',golAudio,true);addEventListener('resize',()=>{try{hResize()}catch(e){}});
 requestAnimationFrame(golGuestFrame)}
// sound needs a click or a key on this page first
function golAudio(){try{if(typeof AC!='undefined'&&AC&&AC.state=='suspended')AC.resume()}catch(e){}}
// every key on this page comes here first (a little script in the page, ahead of the game's own handlers). While
// watching, none reach the guest's own game; Player 2's do (golP2Key says yes, cview.js), and hKey above passes them on
// to the host. Typing in the online panel works as usual.
function golKeyFirst(e){
 if(GOL.role=='host'&&CVG.keyFirst&&cvOn())return CVG.keyFirst(e);
 if(!document.body.classList.contains('golw')||(e.target&&e.target.closest&&e.target.closest('#golp')))return;
 if(e.type=='keydown')golAudio();
 if(golP2Key(e))return;
 e.stopImmediatePropagation();if(e.type=='keydown'&&(e.key==' '||e.key.startsWith('Arrow')||e.key=='Tab'))e.preventDefault()}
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
function golHere(set){const u=new URL(GOL_PAGE,document.baseURI),q=new URLSearchParams(location.search);
 NET_PASS.forEach(k=>{if(q.has(k))u.searchParams.set(k,q.get(k))});for(const k in set)if(set[k]!=null)u.searchParams.set(k,set[k]);return u.pathname+u.search}

// ---------- connection callbacks ----------
const golHostCb={
 onStatus:(t,k)=>golStatus(t,k),
 onJoined(){GOL.role='host';GOL.mini=null;golUI()},
 onJoin(id,name,hello){
  // tok: the guest's rejoin token (letters and numbers), so a friend who drops can get their seat back (rejoin.js)
  const tok=hello&&typeof hello.tok=='string'&&/^[A-Za-z0-9]{6,16}$/.test(hello.tok)?hello.tok:null;
  GOL.guests.set(id,{name,base:null,cast:0,tok});if(GOL.mini==null)GOL.mini=1;
  if(typeof golRjJoin=='function')golRjJoin(id);if(typeof golSocJoin=='function')golSocJoin(id);golWho();golUI()},
 onLeave(id){if(typeof golRjLeave=='function')golRjLeave(id);if(typeof golSocLeave=='function')golSocLeave(id);
  if(typeof golP2Left=='function')golP2Left(id);GOL.guests.delete(id);golWho();golUI()},
 onPageHide(){netSend({t:'bye'})},
 onMsg(m,id){
  if(!m||typeof m!='object')return;
  if(m.t=='rs'){const g=GOL.guests.get(id);if(g){g.base=null;g.rpn=null}return}   // a guest asks for everything again
  if(m.t=='bye'){const g=GOL.guests.get(id);if(g)g.bye=1;return}   // leaving on purpose: no waiting for them
  if(typeof golSocHostMsg=='function'&&golSocHostMsg(m,id))return;   // chat (social.js)
  if(typeof golP2HostMsg=='function')golP2HostMsg(m,id)}};   // otherwise guests only send what Player 2 does (cp2.js)
const golGuestCb={
 onStatus:(t,k)=>golStatus(t,k),
 // open, so "Play as Player 2" is in sight; it shrinks to its pill after a few seconds, off the scoreboard (golFrame)
 onJoined(){GOL.role='guest';GOL.mini=0;GOL.autoMini=performance.now()+8000;if(typeof golRjJoined=='function')golRjJoined();golWatchOn();golUI()},
 // the connection dropped: try to get back in (rejoin.js), unless the host closed the room on purpose
 onLeave(){if(!GOL.bye&&typeof golRejoin=='function'&&golRejoin())return;golLeave(GOL.bye?'closed':'host')},
 onPageHide(){netSend({t:'bye'})},
 onMsg(m){
  if(!m||typeof m!='object')return;
  if(m.t=='bye'){GOL.bye=1;return}
  if(typeof golSocGuestMsg=='function'&&golSocGuestMsg(m))return;   // chat, who joined (social.js)
  if(m.t=='cast'){m=golClean(m);GOL.host=String(m.name||'Host').slice(0,16);
   try{if(m.R&&Array.isArray(m.R.pl)){R=m.R;GOL.rpl=new Map(R.pl.map(p=>[p.id,p]));GOL.rset=new Set(R.pl);if(m.me&&CVG.board)CVG.board()}}catch(e){}
   // the host's settings, but couch mode off (its keyboard hints are for a second keyboard, not for us); Player 2 keeps
   // their own for how it looks and plays (cview.js)
   try{if(m.OPT&&typeof m.OPT=='object'){OPT=cvOpt(m);OPT.p2=0;if(!m.me)OPT.touch=0}}catch(e){}
   GOL.cast=1;golAudio();golUI();return}
  if(m.t=='rpf'){golRpFrames(m);return}
  if(m.t=='who'){GOL.who=Array.isArray(m.list)?golClean(m.list):null;golUI();return}
  if(m.t!='st'){if(typeof golP2GuestMsg=='function')golP2GuestMsg(m);return}
  if(typeof golP2St=='function')golP2St(m);
  cvNote(m);
  if(m.idle){GOL.menu=1;if(!GOL.got)GOL.idle=1;return}
  if(!Array.isArray(m.s)||!Array.isArray(m.d)||typeof m.tm!='number')return;
  const now=performance.now(),off=now-m.tm;
  GOL.off=GOL.off==null||off<GOL.off?off:GOL.off+(off-GOL.off)*.01;   // the host's clock vs ours; see dot.js
  // a full update (a new game, or everything again): catch up on everything before it at once
  if(m.f)while(GOL.q.length)golApply(GOL.q.shift());
  if(!G&&!m.f)return golResync();   // (we have nothing to apply this to)
  if(!G)golApply(m);else GOL.q.push(m);GOL.rateB++}};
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
  const n=GOL.guests.size,who=[...GOL.guests].map(([id,g])=>{const r=netRtt(id);return`${golEsc(g.name)} (${r==null?'...':Math.round(r)+' ms'}${golVia(id,', ')})`}).join(', ');
  const p2=gp2Live()?'':golP2Pill();   // (short during a game with Player 2: it stays off the scoreboard)
  if(GOL.mini){el.innerHTML=`<button id="golm" class="golpill" title="Show the room">● ${NET.code} · ${n} in the room${p2}</button>${s}`;$('golm').onclick=()=>{GOL.mini=0;golUI()};return}
  el.innerHTML=`<div class="golrow"><button id="golm" title="Make this small">–</button><span class="golcode">${NET.code}</span><span>${n?who+' watching':'Give a friend the code'}</span>
   ${n&&GOL.rate?`<span class="golkb">${Math.round(GOL.rate*10)/10} KB/s</span>`:''}<button id="golcp">Invite link</button><button id="golx">Close room</button></div>${s}`;
  // the invite link carries this page's broker and relay settings (NET_PASS): a friend needs the same ones
  $('golcp').onclick=()=>{const l=new URL(GOL_PAGE+'?join='+NET.code,document.baseURI),q=new URLSearchParams(location.search);
   NET_PASS.forEach(k=>{if(q.has(k))l.searchParams.set(k,q.get(k))});const u=l.href,ask=()=>prompt('Invite link',u);
   try{navigator.clipboard.writeText(u).then(()=>golStatus('Invite link copied.','ok'),ask)}catch(e){ask()}};
  $('golx').onclick=()=>{golLeave();golStatus('Room closed.')};$('golm').onclick=()=>{GOL.mini=1;golUI()};
  if(n)golP2UI(el);else{const r=document.createElement('div');r.className='golsub';r.textContent='Start a game as usual. Friends see it live, and one of them can take the other team.';el.appendChild(r)}return}
 if(GOL.role=='guest'){
  const r=NET.rtt,p2=golP2Pill(),on=gp2Play();
  if(GOL.mini){el.innerHTML=`<button id="golm" class="golpill" title="Show more">● ${on?'Playing':'Watching'} ${golEsc(GOL.host||'...')}${on?p2.replace(' (you are Player 2)',''):p2}</button>${s}`;$('golm').onclick=()=>{GOL.mini=0;golUI()};return}
  el.innerHTML=`<div class="golrow"><button id="golm" title="Make this small">–</button><b>${on?'Playing':'Watching'} ${golEsc(GOL.host||'...')}</b><span>ping ${r==null?'...':Math.round(r)+' ms'}${golVia('h',' · ')}</span><button id="golx">Leave</button></div>${s}`;
  $('golx').onclick=()=>golLeave('left');$('golm').onclick=()=>{GOL.mini=1;golUI()};
  if(GOL.cast||GOL.idle)golP2UI(el);return}   // (idle: no game yet, but there is the lobby, clobby.js)
 if(!GOL.open){el.innerHTML=`<button id="golo">Friends</button>${s}`;$('golo').onclick=()=>{GOL.open=1;golUI()};return}
 el.innerHTML=`<div class="golrow"><b>Online</b><input id="goln" placeholder="Your name" maxlength="16" value="${golEsc(GOL.name)}">
  <button id="golh" class="golbig">Host a room</button><span>or</span><input id="golc" class="golci" placeholder="CODE" maxlength="4" value="${golEsc(GOL.code||'')}"><button id="golj">Watch</button><button id="golc2">✕</button></div>
  <div class="golsub">Host: you play, friends watch live or take the other team. Watch: type a friend's room code.</div>${s}`;
 const nm=()=>{GOL.name=($('goln').value.trim()||'Player').slice(0,16);try{localStorage.setItem('goName',GOL.name)}catch(e){}return GOL.name};
 $('golc').oninput=()=>{GOL.code=$('golc').value};
 $('golh').onclick=()=>netHost(golHostCb,nm());
 $('golj').onclick=()=>netJoin($('golc').value,golGuestCb,nm(),{tok:GOL.tok});
 $('golc').onkeydown=e=>{if(e.key=='Enter')$('golj').click()};
 $('golc2').onclick=()=>{GOL.open=0;golUI()}}
// the "waiting" / "in the menus" sign over the court while watching, and for the host while Player 2 has a menu open
// (plain text: textContent)
function golOverlay(){
 const o=$('golov');if(!o)return;let t='';
 if(GOL.role=='guest'){if(!GOL.cast||(!GOL.got&&!GOL.idle))t='Waiting for the game...';else if(GOL.menu||!GOL.got)t=GOL.host+' is in the menus...';
  else if(GOL.rpMiss)t=GOL.host+' is watching a replay...'}
 t=cvSign(t);
 if(o._t!==t){o._t=t;o.textContent=t;o.style.display=t?'':'none'}}

// ---------- the loop: host sends, both refresh the panel now and then ----------
let golLastUI=0;
function golFrame(now){
 if(GOL.role=='host'){
  try{gameTick();cvHostTick(now);golOverlay()}catch(e){console.error(e)}   // Player 2's seat and the rejoin wait (cp2.js, rejoin.js)
  if(NET.code&&GOL.guests.size&&now-GOL.lastSnap>=GOL_SNAP_MS){
   GOL.lastSnap=Math.max(GOL.lastSnap+GOL_SNAP_MS,now-GOL_SNAP_MS);   // a steady 20 a second
   try{golHostSend(now)}catch(e){console.error(e)}}}
 if(GOL.autoMini&&now>GOL.autoMini&&GOL.role=='guest'){const p=$('golp');if(!GOL.mini&&p&&!p.matches(':hover')&&!p.contains(document.activeElement)){GOL.autoMini=0;GOL.mini=1;golUI()}else if(GOL.mini)GOL.autoMini=0}
 // the panel's pill steps aside while one of the game's own menus is open in a game, and in a replay; golgm: a game is showing
 {const on=!!G&&!!G.live&&G.phase!='over',mo=on&&(!!G.rp||!!GOL.role&&!!GOL.mini&&!$('modal').hidden),gm=!$('gamewrap').hidden,k=(mo?1:0)+(gm?2:0);
  if(k!==GOL.mo){GOL.mo=k;document.body.classList.toggle('golmo',mo);document.body.classList.toggle('golgm',gm)}}
 if(now-golLastUI>1000){golLastUI=now;
  if(GOL.role=='host'){GOL.rate=(NET.sent-GOL.rateB)/1024;GOL.rateB=NET.sent}
  if(GOL.role)golUI()}
 requestAnimationFrame(golFrame)}
{const p=document.createElement('div');p.id='golp';document.body.appendChild(p);
 const o=document.createElement('div');o.id='golov';o.style.display='none';$('gamewrap').appendChild(o);
 try{GOL.name=localStorage.getItem('goName')||''}catch(e){}
 const q=new URLSearchParams(location.search),j=q.get('join'),bye=q.get('bye');
 if(j){GOL.open=1;GOL.code=j.toUpperCase().slice(0,4)}   // invite links: online/hoops.html?join=CODE
 if(bye){GOL.open=1;GOL.status=[bye=='host'?'The host left, or the connection dropped.':bye=='closed'?'The host closed the room.':'You left the room.',bye=='left'?'':'bad']}
 // a rejoin token for this page: the same one after a reconnect (rj on the address), else a new one
 GOL.tok=/^[A-Za-z0-9]{6,16}$/.test(q.get('rj')||'')?q.get('rj'):Array.from({length:10},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join('');
 golUI();requestAnimationFrame(golFrame)}
