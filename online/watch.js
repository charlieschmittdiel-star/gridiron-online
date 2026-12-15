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

const GOL_SNAP_MS=50,GOL_DELAY=110,GOL_CAST_MS=30000;
const GOL_SKIP=new Set(['pbT','cv','rin']);
// Not sent (yet): the instant replay. P.rf is the play's recording (a frame every frame, up to 1600 of them), G.rp the
// replay being watched and G.lastP the play before. A guest keeps seeing the field while the host watches a replay.
const GOL_SKIP_P=new Set(['rf']),GOL_SKIP_G=new Set(['rp','lastP']);
// countdowns that keep going below zero every frame; anything below zero is sent as -1 so they stop costing bandwidth
const GOL_TIMERS=new Set(['cool','jk','jc','ml','boost','hcool','hk','hawk','swat','swk','brk','bite','stun','hs','mt','ft','rt','rt2','mc','spin','trk','hrd','hrdL','rm','fk','burst','dvcd','dvd']);
// player values that only need to be roughly right for drawing: stamina (a bar) to whole points, speeds to a tenth
const GOL_ROUGH={stm:1,vx:10,vy:10,svx:10,svy:10};
const GOL={role:null,name:'',
 // host
 hG:null,hP:null,gg:0,pg:0,guests:new Map(),castPl:[],lastSnap:0,castSig:'',castT:0,rate:0,rateB:0,rateT:0,
 // guest
 host:'',q:[],cur:{gg:-1,pg:-1,tm:0,pos:null},off:null,menu:0,cast:0,got:0,pls:new Set(),rpl:new Map(),rset:new Set()};
const golKeep=k=>!!k&&k[0]!='_'&&!GOL_SKIP.has(k);
const golR2=v=>Number.isInteger(v)?v:Math.round(v*100)/100;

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
 if(G)for(const k in G)if(golKeep(k)&&!GOL_SKIP_G.has(k))put('G.'+k,G[k]);
 if(P){for(const k in P)if(golKeep(k)&&!GOL_SKIP_P.has(k)&&k!='off'&&k!='def')put('P.'+k,P[k]);
  const each=(arr,c)=>(arr||[]).forEach((p,i)=>{for(const k in p){if(!golKeep(k)||k=='x'||k=='y'||k=='fa')continue;
   let v=p[k];if(typeof v=='number'){if(v<0&&GOL_TIMERS.has(k))v=-1;else if(GOL_ROUGH[k])v=Math.round(v*GOL_ROUGH[k])/GOL_ROUGH[k]}
   put(c+i+'.'+k,v)}});
  each(P.off,'o');each(P.def,'d')}
 put('cd',refs.has(cd)?cd:null);put('sel',sel);
 const pos=[];pl.forEach(p=>pos.push(golR2(+p.x||0),golR2(+p.y||0),golR2(+p.fa||0)));
 if(P&&P.b)pos.push(golR2(+P.b.x||0),golR2(+P.b.y||0));
 return{m,pos,no:P&&P.off?P.off.length:0,nd:P&&P.def?P.def.length:0}}
// The career data a guest needs to draw this game: everything but the league's players, plus the players in it.
function golCast(){
 const r={};for(const k in R)if(k!='pl')r[k]=R[k];r.pl=GOL.castPl;
 return{t:'cast',R:r,OPT:typeof OPT!='undefined'?OPT:{},name:GOL.name}}
function golHostSend(now){
 if(!G)return;
 if(G!==GOL.hG){GOL.hG=G;GOL.gg++}if(P!==GOL.hP){GOL.hP=P;GOL.pg++}
 const sig=JSON.stringify((G&&G.gp)||[])+'|'+(G&&G.opp&&G.opp.n);
 if(sig!=GOL.castSig||now-GOL.castT>GOL_CAST_MS){GOL.castSig=sig;GOL.castT=now;
  const ids=new Set((G&&G.gp)||[]);GOL.castPl=(R.pl||[]).filter(p=>ids.has(p.id)||p.id===R.me);const c=golCast();GOL.guests.forEach((g,id)=>{netSend(c,id);g.cast=1})}
 const st=golState(),menu=!$('modal').hidden?1:0;
 GOL.guests.forEach((g,id)=>{
  if(!g.cast){netSend(golCast(),id);g.cast=1}
  const full=!g.base||g.gg!==GOL.gg||g.pg!==GOL.pg,s=[],d=[];   // a new game or a new play: send everything
  st.m.forEach((v,k)=>{if(full||!g.base.has(k)||g.base.get(k)[0]!==v[0])s.push(k,v[1])});
  if(g.base)g.base.forEach((v,k)=>{if(!st.m.has(k))d.push(k)});   // (also when sending everything: G outlives a play)
  const pj=JSON.stringify(st.pos),pos=full||pj!==g.pos?st.pos:undefined;   // nobody moved (between plays): no positions
  const msg={t:'st',tm:now,gg:GOL.gg,pg:GOL.pg,no:st.no,nd:st.nd,s,d,pos,mn:menu,f:full?1:0};
  if(typeof golP2Extra=='function')Object.assign(msg,golP2Extra(id,g));   // Player 2 (p2.js)
  netSend(msg,id);
  g.base=st.m;g.gg=GOL.gg;g.pg=GOL.pg;g.pos=pj})}

// ---------- drawing what the host sends (guest) ----------
// Text from the host ends up in this page's menus and labels, some built as HTML. So no text from the host may carry
// the characters HTML (or an onclick="...('...')") needs: < > " ` go, ' becomes ’ (names like O'Neil still read right).
const golTxt=t=>t.replace(/[<>"`]/g,'').replace(/'/g,'\u2019');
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
function golApply(m){
 if(m.gg!==GOL.cur.gg){G={};GOL.cur.gg=m.gg;GOL.newG=1}
 if(m.pg!==GOL.cur.pg||!P||!P.off){P={off:[],def:[]};GOL.cur.pg=m.pg}
 const size=(a,n)=>{while(a.length<n)a.push({});a.length=n};size(P.off,m.no);size(P.def,m.nd);
 GOL.pls=new Set([...P.off,...P.def]);
 for(let i=0;i<m.s.length;i+=2){const k=m.s[i],v=golDec(m.s[i+1]);
  if(k=='cd'){cd=v||P.def[0]||null;continue}if(k=='sel'){sel=+v||0;continue}
  const t=golTarget(golTxt(String(k)));if(t)golPut(t[0],t[1],v)}
 for(const k of m.d){const t=golTarget(k);if(t)delete t[0][t[1]]}
 GOL.cur.tm=m.tm;if(m.pos)GOL.cur.pos=m.pos;GOL.menu=m.mn;GOL.got=1;
 if(GOL.newG){GOL.newG=0;golFresh()}}
// after a new game (or new cast) arrives: the bits of the game that are worked out once, at kickoff
function golFresh(){
 if(!G||!G.opp)return;
 try{LU=lineup(0);LUc=lineup(G.opp.i)}catch(e){}
 try{if(typeof uniforms=='function')uniforms()}catch(e){}}
// glide everyone between the update we are showing and the next one
function golLerp(nx,rt){
 const a=GOL.cur.pos;if(!a||!P||!P.off)return;
 const c=GOL.cur,pl=[...P.off,...P.def];let b=null,k=0;
 if(nx&&nx.gg===c.gg&&nx.pg===c.pg&&nx.tm>c.tm&&(!nx.pos||nx.pos.length===a.length)){b=nx.pos||a;k=Math.min(1,Math.max(0,(rt-c.tm)/(nx.tm-c.tm)))}
 pl.forEach((p,i)=>{const j=i*3;let x=a[j],y=a[j+1],f=a[j+2];
  if(b){x+=(b[j]-x)*k;y+=(b[j+1]-y)*k;let df=b[j+2]-f;df=Math.atan2(Math.sin(df),Math.cos(df));f+=df*k}
  p.x=x;p.y=y;p.fa=f});
 const j=pl.length*3;if(P.b&&a.length>j){let x=a[j],y=a[j+1];if(b){x+=(b[j]-x)*k;y+=(b[j+1]-y)*k}P.b.x=x;P.b.y=y}}
// takes the place of the game's gameTick while watching
function golGuestTick(){
 const now=performance.now();if(GOL.off==null)return golOverlay();
 const rt=now-GOL.off-GOL_DELAY,q=GOL.q;
 while(q.length&&q[0].tm<=rt)golApply(q.shift());
 golLerp(q[0],rt);golOverlay()}

// ---------- watch mode: the guest's own game steps aside ----------
function golWatchOn(){
 if(document.body.classList.contains('golw'))return;
 document.body.classList.add('golw');
 // never save anything on this page from now on (the host's team is about to be loaded in place of yours)
 try{const S=Storage.prototype;S.setItem=function(){};S.removeItem=function(){};S.clear=function(){}}catch(e){}
 try{save=function(){}}catch(e){}try{if(typeof optSave=='function')optSave=function(){}}catch(e){}
 gameTick=golGuestTick;
 $('modal').hidden=true}
// every key on this page comes here first (a little script in football.html, ahead of the game's own handlers). While
// watching, none reach the guest's own game; Player 2's keys go to p2.js. Typing in the online panel works as usual.
function golKeyFirst(e){
 if(!document.body.classList.contains('golw')||(e.target&&e.target.closest&&e.target.closest('#golp')))return;
 if(typeof golP2Key=='function')golP2Key(e);
 e.stopImmediatePropagation();if(e.type=='keydown'&&(e.key==' '||e.key.startsWith('Arrow')))e.preventDefault()}
function golLeave(why){
 const g=NET.role=='guest';netLeave();
 // a guest's page holds the host's game now, so start it fresh; a host just closes the room and plays on
 if(g||document.body.classList.contains('golw'))return location.replace('online/football.html?bye='+(why||'left'));
 if(typeof golP2Left=='function')golP2Left(null);GOL.role=null;GOL.guests.clear();golUI()}

// ---------- connection callbacks ----------
const golHostCb={
 onStatus:golStatus,
 onJoined(){GOL.role='host';GOL.mini=null;golUI()},
 onJoin(id,name){GOL.guests.set(id,{name,base:null,cast:0});if(GOL.mini==null)GOL.mini=1;golWho();golUI()},
 onLeave(id){if(typeof golP2Left=='function')golP2Left(id);GOL.guests.delete(id);golWho();golUI()},
 onMsg(m,id){if(typeof golP2HostMsg=='function')golP2HostMsg(m,id)}};   // guests only send what Player 2 does (p2.js)
const golGuestCb={
 onStatus:golStatus,
 onJoined(){GOL.role='guest';GOL.mini=0;golWatchOn();golUI()},   // open, so "Play as Player 2" is in sight
 onLeave(){golLeave('host')},
 onMsg(m){
  if(m.t=='cast'){m=golClean(m);GOL.host=String(m.name||'Host').slice(0,16);
   try{if(m.R&&m.R.pl){R=m.R;GOL.rpl=new Map(R.pl.map(p=>[p.id,p]));GOL.rset=new Set(R.pl)}}catch(e){}
   // the host's settings, but couch mode off: its "PLAYER 2: I J K L" sign is for a second keyboard, not for us
   try{if(m.OPT&&typeof OPT!='undefined'){OPT=m.OPT;OPT.p2=0}}catch(e){}
   GOL.cast=1;golFresh();golUI();return}
  if(m.t=='who'){GOL.who=m.list;golUI();return}
  if(m.t!='st'){if(typeof golP2GuestMsg=='function')golP2GuestMsg(m);return}
  if(typeof golP2St=='function')golP2St(m);
  const now=performance.now(),off=now-m.tm;
  GOL.off=GOL.off==null||off<GOL.off?off:GOL.off+(off-GOL.off)*.01;   // the host's clock vs ours; see dot.js
  // a full update makes everything before it unnecessary
  if(m.f)GOL.q=GOL.q.filter(x=>x.tm>m.tm);
  GOL.q.push(m);GOL.rateB++}};
function golWho(){netSend({t:'who',list:[GOL.name,...[...GOL.guests.values()].map(g=>g.name)]})}

// ---------- the online panel ----------
function golStatus(t,k){GOL.status=[t,k||''];GOL.statusT=performance.now();golUI()}
const golEsc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function golUI(){
 const el=$('golp');if(!el)return;
 if(GOL.role&&GOL.status&&performance.now()-GOL.statusT>4000)GOL.status=null;   // in a room, notes fade after a few seconds
 const st=GOL.status||['',''],s=st[0]?`<div class="gols ${st[1]}">${golEsc(st[0])}</div>`:'';
 if(GOL.role=='host'&&NET.code){
  const n=GOL.guests.size,who=[...GOL.guests.values()].map(g=>golEsc(g.name)).join(', '),
   pings=[...GOL.guests.keys()].map(id=>{const r=netRtt(id);return r==null?'...':Math.round(r)+' ms'}).join(', ');
  const p2=typeof golP2Pill=='function'?golP2Pill():'';
  if(GOL.mini){el.innerHTML=`<button id="golm" class="golpill" title="Show the room">● ${NET.code} · ${n} in the room${p2}</button>${s}`;$('golm').onclick=()=>{GOL.mini=0;golUI()};return}
  el.innerHTML=`<div class="golrow"><button id="golm" title="Make this small">–</button><span class="golcode">${NET.code}</span><span>${n?who+' watching · ping '+pings:'Give a friend the code'}</span>
   ${n&&GOL.rate?`<span class="golkb">${Math.round(GOL.rate)} KB/s</span>`:''}<button id="golcp">Invite link</button><button id="golx">Close room</button></div>${s}`;
  $('golcp').onclick=()=>{const u=new URL('online/football.html?join='+NET.code,document.baseURI).href;try{navigator.clipboard.writeText(u);golStatus('Invite link copied.','ok')}catch(e){prompt('Invite link',u)}};
  $('golx').onclick=()=>{golLeave();golStatus('Room closed.')};$('golm').onclick=()=>{GOL.mini=1;golUI()};
  if(n&&typeof golP2UI=='function')golP2UI(el);return}
 if(GOL.role=='guest'){
  const r=NET.rtt;
  const p2=typeof golP2Pill=='function'?golP2Pill():'';
  if(GOL.mini){el.innerHTML=`<button id="golm" class="golpill" title="Show more">● Watching ${golEsc(GOL.host||'...')}${p2}</button>${s}`;$('golm').onclick=()=>{GOL.mini=0;golUI()};return}
  el.innerHTML=`<div class="golrow"><button id="golm" title="Make this small">–</button><b>Watching ${golEsc(GOL.host||'...')}</b><span>ping ${r==null?'...':Math.round(r)+' ms'}</span><button id="golx">Leave</button></div>${s}`;
  $('golx').onclick=()=>golLeave('left');$('golm').onclick=()=>{GOL.mini=1;golUI()};
  if(GOL.cast&&typeof golP2UI=='function')golP2UI(el);return}
 if(!GOL.open){el.innerHTML=`<button id="golo">Online</button>${s}`;$('golo').onclick=()=>{GOL.open=1;golUI()};return}
 el.innerHTML=`<div class="golrow"><b>Online</b><input id="goln" placeholder="Your name" maxlength="16" value="${golEsc(GOL.name)}">
  <button id="golh" class="golbig">Host a room</button><span>or</span><input id="golc" class="golci" placeholder="CODE" maxlength="4" value="${golEsc(GOL.code||'')}"><button id="golj">Watch</button><button id="golc2">✕</button></div>
  <div class="golsub">Host: you play, friends watch live. Watch: type a friend's room code. (Playing together comes next.)</div>${s}`;
 const nm=()=>{GOL.name=($('goln').value.trim()||'Player').slice(0,16);try{localStorage.setItem('goName',GOL.name)}catch(e){}return GOL.name};
 $('golc').oninput=()=>{GOL.code=$('golc').value};
 $('golh').onclick=()=>netHost(golHostCb,nm());
 $('golj').onclick=()=>netJoin($('golc').value,golGuestCb,nm());
 $('golc').onkeydown=e=>{if(e.key=='Enter')$('golj').click()};
 $('golc2').onclick=()=>{GOL.open=0;golUI()}}
// the "waiting" / "in the menus" sign over the field while watching
function golOverlay(){
 const o=$('golov');if(!o)return;let t='';
 if(GOL.role=='guest'){if(!GOL.got||!GOL.cast)t='Waiting for the game...';else if(GOL.menu)t=golEsc(GOL.host)+' is in the menus...'}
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
 if(bye){GOL.open=1;GOL.status=[bye=='host'?'The host left, or the connection dropped.':'You left the room.',bye=='host'?'bad':'']}
 golUI();requestAnimationFrame(golFrame)}
