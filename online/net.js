'use strict';
// Online play: rooms with short codes, connected through PeerJS (WebRTC, browser to browser).
//
// One browser HOSTS: it runs the real game. Friends JOIN with the room code: they send only their inputs and draw
// what the host sends back. Nothing in this file knows about football; the dot test (online/dot.html) and the game
// (online/football.html + watch.js) both use it.
//
//   netHost(cb, name, 0, code)  make a room. NET.code is the code to give your friends. code (optional): open the room
//                            with this code instead of a random one (an online franchise keeps its code).
//   netJoin(code, cb, name, hello)  join a room. hello: more values for the host's onJoin (a rejoin token, say).
//   netSend(msg, toId)       host: to one guest (toId) or to everyone (no toId). Guest: to the host.
//   netLeave()               close everything.
//
//   cb (all optional): onStatus(text, kind) onJoin(id, name, hello) onJoined(myId) onLeave(id) onMsg(msg, fromId)
//                      onPageHide() (the page is closing: a last chance to send something)
//   The host's id is always 'h'; guests are 'g1', 'g2', ...
//
// Both sides must run the same NET_PROTO. Bump it whenever the messages change, so a friend with an old cached copy
// is told to refresh instead of getting a game that behaves strangely.
//
// The free public PeerJS server only introduces the two browsers to each other; after that the game data goes
// directly between them (or through a relay, below). Add ?broker=host:port to the page address to use your own PeerJS
// server instead.
//
// How the browsers reach each other (WebRTC "ICE"): every path is tried at once and the best one that works is kept:
//   same network (Wi-Fi at home), direct across the internet (a STUN server tells each browser its public address),
//   and, last, a relay (a TURN server) that passes the data along when routers or firewalls block a direct link. A
//   relay adds a little ping, but it connects where nothing else does. netVia(id) says which path a connection took.
// NET_ICE is PeerJS's own default list (Google's STUN, PeerJS's free public relay on UDP port 3478), plus Cloudflare's
// STUN and tries at the same relay over TCP, for networks that block UDP (ignored if the relay does not take TCP).
// The free relay is shared and best-effort. For a dependable one (e.g. a paid TURN service, or your own coturn), put
// it in NET_ICE_MINE: it is tried first. A relay on TCP port 443 ("turns:...:443?transport=tcp") gets through almost
// any firewall. For a quick try without editing: ?turn=turn:host:port&tu=user&tp=password on the page address.
// ?relay=1 makes every connection use a relay (to test one).
const NET_ICE_MINE=[
    {
      urls: "stun:stun.relay.metered.ca:80",
    },
    {
      urls: "turn:global.relay.metered.ca:80",
      username: "ea6d414180688979e91a7298",
      credential: "nwyb8bnjROF6TwqJ",
    },
    {
      urls: "turn:global.relay.metered.ca:80?transport=tcp",
      username: "ea6d414180688979e91a7298",
      credential: "nwyb8bnjROF6TwqJ",
    },
    {
      urls: "turn:global.relay.metered.ca:443",
      username: "ea6d414180688979e91a7298",
      credential: "nwyb8bnjROF6TwqJ",
    },
    {
      urls: "turns:global.relay.metered.ca:443?transport=tcp",
      username: "ea6d414180688979e91a7298",
      credential: "nwyb8bnjROF6TwqJ",
    },
  ];   // e.g. [{urls:'turns:relay.example.com:443?transport=tcp',username:'...',credential:'...'}]
// OR (easier, and the logins expire by themselves): NET_ICE_URL, a web address that hands out relay logins. TURN services
// give you one (Metered: https://YOURAPP.metered.live/api/v1/turn/credentials?apiKey=YOURKEY). The page fetches it once
// when you host or join (4 seconds at most, then it goes on without) and tries those relays first. It may answer a list of
// servers, or {iceServers:[...]}. To try one without editing: ?iceurl=ADDRESS on the page address.
const NET_ICE_URL='';
const NET_ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},
 {urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478','turn:eu-0.turn.peerjs.com:3478?transport=tcp','turn:us-0.turn.peerjs.com:3478?transport=tcp'],username:'peerjs',credential:'peerjsp'}];
// page-address settings that a friend needs too (the invite link carries them along)
const NET_PASS=['solo','broker','turn','tu','tp','relay','iceurl'];
// NET_GAME (set by the page before this file: 'hoops-', 'soccer-'; football sets none) keeps each game's rooms apart,
// so a basketball code never lands you in a football game. NET_LIMIT (also set by the page) is the most players in a room.
const NET_PROTO=10,NET_PREFIX='gridiron-online-'+(typeof NET_GAME=='string'?NET_GAME:''),NET_MAX=typeof NET_LIMIT=='number'?NET_LIMIT:4,NET_TIMEOUT=6000,NET_CHUNK=15000;
const NET_CHARS='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L, so codes are easy to read out loud
const NET={iceX:null,iceU:'',iceGot:0,peer:null,role:null,code:null,myId:null,conns:new Map(),host:null,n:0,rtt:null,lag:0,cb:{},timer:null,sent:0,pk:0};

function netCode(){let s='';for(let i=0;i<4;i++)s+=NET_CHARS[Math.floor(Math.random()*NET_CHARS.length)];return s}
// relay logins from NET_ICE_URL (or ?iceurl=): fetched once, kept for 20 minutes (they expire), then fn() goes on.
// Only well-formed entries are kept: stun:/turn:/turns: addresses, text logins, at most 8 servers.
function netIceOk(list){
 if(list&&!Array.isArray(list))list=list.iceServers||(list.v&&list.v.iceServers);if(!Array.isArray(list))return[];
 const ok=u=>typeof u=='string'&&/^(stun|turns?):[^\s]{3,200}$/.test(u),out=[];
 for(const e of list.slice(0,8)){if(!e||typeof e!='object')continue;const urls=(Array.isArray(e.urls)?e.urls:[e.urls||e.url]).filter(ok).slice(0,6);
  if(!urls.length)continue;const o={urls};if(typeof e.username=='string')o.username=e.username.slice(0,300);if(typeof e.credential=='string')o.credential=e.credential.slice(0,300);out.push(o)}
 return out}
function netIce(fn){
 const u=new URLSearchParams(location.search).get('iceurl')||NET_ICE_URL;
 if(!u||!/^https:\/\//.test(u)||(NET.iceGot&&NET.iceU===u&&performance.now()-NET.iceGot<20*60000))return fn();
 netStatus('Getting the relay ready...');
 const ac=typeof AbortController=='function'?new AbortController():null,t=setTimeout(()=>{if(ac)ac.abort()},4000);let done=0;
 const go=list=>{if(done)return;done=1;clearTimeout(t);NET.iceX=list;NET.iceU=u;NET.iceGot=list.length?performance.now():0;fn()};
 fetch(u,{signal:ac?ac.signal:undefined,credentials:'omit',cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>go(netIceOk(j))).catch(()=>go([]))}
function netOpts(){
 const q=new URLSearchParams(location.search),b=q.get('broker'),t=q.get('turn'),ice=[...(NET.iceX||[]),...NET_ICE_MINE];
 if(t)ice.push({urls:/^turns?:/.test(t)?t:'turn:'+t,username:q.get('tu')||'',credential:q.get('tp')||''});
 const o={debug:0,config:{iceServers:ice.concat(NET_ICE),iceTransportPolicy:q.get('relay')=='1'?'relay':'all'}};
 if(b){const[host,port]=b.split(':'),p=+port||443;Object.assign(o,{host,port:p,path:'/',secure:p==443})}
 return o}
// Which path a connection took, from the browser's own connection stats: {kind:'lan' (same network) | 'direct' (across
// the internet) | 'relay', proto:'udp' | 'tcp' | 'tls'}. Checked every few seconds: WebRTC can change paths.
async function netPath(c){
 const pc=c&&c.peerConnection;if(!pc||!pc.getStats)return;
 try{const st=await pc.getStats();let pair=null;
  st.forEach(r=>{if(r.type=='transport'&&r.selectedCandidatePairId)pair=st.get(r.selectedCandidatePairId)});
  if(!pair)st.forEach(r=>{if(!pair&&r.type=='candidate-pair'&&(r.selected||(r.nominated&&r.state=='succeeded')))pair=r});   // (Firefox)
  if(!pair)return;const l=st.get(pair.localCandidateId)||{},r=st.get(pair.remoteCandidateId)||{};
  const relay=l.candidateType=='relay'||r.candidateType=='relay';
  c.path={kind:relay?'relay':l.candidateType=='host'&&r.candidateType=='host'?'lan':'direct',proto:String((relay&&l.relayProtocol)||l.protocol||'udp')}}catch(e){}}
function netVia(id){const c=NET.role=='guest'?NET.host:NET.conns.get(id);return(c&&c.path)||null}
// for the panel: a short label, and a sentence for its tooltip
function netViaText(v){
 if(!v)return['',''];
 if(v.kind=='lan')return['direct, same network','Connected directly, on the same network.'];
 if(v.kind=='direct')return['direct','Connected directly, browser to browser.'];
 return['relayed'+(v.proto=='udp'?'':' ('+v.proto.toUpperCase()+')'),'Connected through a relay server: a direct link was blocked (a router or firewall), so a relay passes the data along. It works, with a little more ping.']}
function netStatus(text,kind){if(NET.cb.onStatus)NET.cb.onStatus(text,kind||'')}
function netErr(e){
 const t=e&&e.type;
 if(t=='peer-unavailable')return"No room with that code. Check it, or the host's page may have closed.";
 if(t=='network'||t=='server-error'||t=='socket-error'||t=='socket-closed')return"Can't reach the matchmaking server. Check your internet and try again.";
 if(t=='browser-incompatible')return"This browser can't do online play. Try Chrome, Edge, Firefox or Safari.";
 return'Connection problem: '+((e&&e.message)||t||'unknown')}
// every send goes through here, so "pretend lag" can hold messages back. PeerJS quietly drops any message longer than
// about 16 KB, so a big one (a whole team, say) is cut into pieces that each stay under NET_CHUNK once written out.
function netRaw(c,m){if(!c||!c.open)return;
 const s=JSON.stringify(m),out=[];NET.sent+=s.length;
 if(s.length<=NET_CHUNK)out.push(m);
 else{const k=++NET.pk,parts=[];
  for(let i=0,n=NET_CHUNK*.75|0;i<s.length;){const p=s.slice(i,i+n);
   if(n>500&&JSON.stringify(p).length>NET_CHUNK-100){n=n/2|0;continue}  // lots of quotes: written out, the piece grew too big
   parts.push(p);i+=p.length}
  parts.forEach((p,i)=>out.push({t:'_pt',k,i,n:parts.length,s:p}))}
 const go=()=>{for(const x of out)if(c.open)c.send(x)};
 if(NET.lag>0)setTimeout(go,NET.lag);else go()}
// put a cut-up message back together. Returns the whole message, or null while pieces are still on the way.
function netPart(c,m){if(m.t!='_pt')return m;
 const P=c.parts=c.parts||{},e=P[m.k]=P[m.k]||{n:m.n,got:0,s:[]};
 if(e.s[m.i]==null){e.s[m.i]=String(m.s);e.got++}
 if(e.got<e.n)return null;delete P[m.k];
 try{return JSON.parse(e.s.join(''))}catch(x){return null}}
// ping/pong: measures the round trip (rtt) to each connection. Returns true if the message was one of these.
function netSys(c,m){
 if(m.t=='ping'){netRaw(c,{t:'pong',a:m.a});return true}
 if(m.t=='pong'){const r=performance.now()-m.a;c.rtt=c.rtt==null?r:c.rtt*.7+r*.3;if(c===NET.host)NET.rtt=c.rtt;return true}
 return false}
function netTick(){
 const now=performance.now(),all=NET.role=='host'?[...NET.conns.values()]:NET.host?[NET.host]:[];
 all.forEach(c=>{
  if(c.seen&&now-c.seen>NET_TIMEOUT){c.close();return}  // nothing heard for 6 seconds: treat as gone
  netRaw(c,{t:'ping',a:now});
  if(!c.path||now-(c.pathT||0)>4000){c.pathT=now;netPath(c)}})}
function netTimers(){clearInterval(NET.timer);NET.timer=setInterval(netTick,1000)}

function netHost(cb,name,tries,fix){
 netLeave();NET.cb=cb||{};NET.role='host';NET.myId='h';tries=tries||0;
 const me=NET.seq=(NET.seq||0)+1;netIce(()=>{if(NET.seq===me&&NET.role=='host')netHost2(cb,name,tries,fix)})}
function netHost2(cb,name,tries,fix){
 const me=NET.seq,code=fix||netCode(),peer=new Peer(NET_PREFIX+code,netOpts());NET.peer=peer;
 netStatus('Making a room...');
 peer.on('open',()=>{NET.code=code;netTimers();netStatus('Room '+code+' is open. Give your friend the code.','ok');if(NET.cb.onJoined)NET.cb.onJoined('h')});
 peer.on('error',e=>{
  if(e.type=='unavailable-id'&&fix&&tries<20){   // our own code, but the matchmaking server still has the old room (a page just closed)
   peer.destroy();netStatus('Opening room '+fix+'... (its last session is still closing)');
   return setTimeout(()=>{if(NET.seq===me&&NET.role=='host')netHost2(cb,name,tries+1,fix)},3000)}
  if(e.type=='unavailable-id'&&fix)return netStatus('Room '+fix+' is already open somewhere else. Close it there first.','bad');
  if(e.type=='unavailable-id'&&tries<5){peer.destroy();return netHost2(cb,name,tries+1)}  // someone has that code: pick another
  if(e.type=='peer-unavailable')return;
  netStatus(netErr(e),'bad')});
 // losing the matchmaking server does not break games already running, but nobody new can join until it is back
 peer.on('disconnected',()=>{if(NET.peer===peer&&!peer.destroyed)setTimeout(()=>{if(!peer.destroyed)peer.reconnect()},2000)});
 peer.on('connection',netGreet)}
function netGreet(c){
 let id=null;const t=setTimeout(()=>{if(!id)c.close()},8000);
 c.on('data',m=>{
  if(!m||typeof m!='object')return;c.seen=performance.now();m=netPart(c,m);if(!m)return;
  if(!id){
   if(m.t!='hello')return;clearTimeout(t);netPath(c);
   if(m.proto!==NET_PROTO){netRaw(c,{t:'reject',why:'You and the host have different versions of the game. Both of you refresh the page, then try again.'});return setTimeout(()=>c.close(),500)}
   if(NET.conns.size>=NET_MAX-1){netRaw(c,{t:'reject',why:'That room is full.'});return setTimeout(()=>c.close(),500)}
   id='g'+(++NET.n);c.id=id;NET.conns.set(id,c);
   netRaw(c,{t:'welcome',id,proto:NET_PROTO});
   if(NET.cb.onJoin)NET.cb.onJoin(id,String(m.name||'Friend').slice(0,16),m);return}
  if(netSys(c,m))return;
  if(NET.cb.onMsg)NET.cb.onMsg(m,id)});
 c.on('close',()=>{clearTimeout(t);if(id&&NET.conns.get(id)===c){NET.conns.delete(id);if(NET.cb.onLeave)NET.cb.onLeave(id)}});
 c.on('error',()=>{})}

function netJoin(code,cb,name,hello){
 netLeave();NET.cb=cb||{};NET.role='guest';
 code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(code.length!=4){netStatus('Room codes are 4 letters or numbers.','bad');return}
 const me=NET.seq=(NET.seq||0)+1;netIce(()=>{if(NET.seq===me&&NET.role=='guest')netJoin2(code,name,hello)})}
function netJoin2(code,name,hello){
 const peer=new Peer(netOpts());NET.peer=peer;netStatus('Connecting to room '+code+'...');
 // the room was found but no path went through (not even the relay): say so, instead of "the host left"
 const noWay="Found room "+code+", but couldn't connect to it. Some networks (school or work Wi-Fi, some phone networks) block this, and the free relay may be busy. Try again, or try another network.";
 const fail=why=>{if(NET.peer!==peer||NET.myId)return;clearTimeout(t);const cb=NET.cb;netLeave();if(cb.onStatus)cb.onStatus(why,'bad')};
 const t=setTimeout(()=>fail(NET.host?noWay:"Can't reach the matchmaking server. Check your internet and try again."),20000);
 peer.on('open',()=>{
  const c=peer.connect(NET_PREFIX+code,{serialization:'json',reliable:true});NET.host=c;
  c.on('open',()=>{c.seen=performance.now();netRaw(c,{...(hello||{}),t:'hello',proto:NET_PROTO,name});netPath(c)});
  c.on('data',m=>{
   if(!m||typeof m!='object')return;c.seen=performance.now();m=netPart(c,m);if(!m)return;
   if(m.t=='welcome'){clearTimeout(t);NET.myId=m.id;NET.code=code;netTimers();netStatus('Joined room '+code+'.','ok');if(NET.cb.onJoined)NET.cb.onJoined(m.id);return}
   if(m.t=='reject'){clearTimeout(t);const cb=NET.cb;netLeave();if(cb.onStatus)cb.onStatus(m.why,'bad');return}
   if(netSys(c,m))return;
   if(NET.cb.onMsg)NET.cb.onMsg(m,'h')});
  c.on('close',()=>{if(NET.host!==c)return;if(!NET.myId)return fail(noWay);
   clearTimeout(t);const cb=NET.cb;netLeave();if(cb.onStatus)cb.onStatus('The host left, or the connection dropped.','bad');if(cb.onLeave)cb.onLeave('h')});
  c.on('error',e=>{if(!NET.myId&&e&&e.type=='negotiation-failed')fail(noWay)})});
 peer.on('error',e=>{if(NET.peer!==peer)return;clearTimeout(t);netStatus(netErr(e),'bad')})}

function netSend(m,to){
 if(NET.role=='host'){if(to)netRaw(NET.conns.get(to),m);else NET.conns.forEach(c=>netRaw(c,m))}
 else if(NET.role=='guest')netRaw(NET.host,m)}
function netRtt(id){if(NET.role=='guest')return id=='h'?NET.rtt:null;const c=NET.conns.get(id);return c?c.rtt:null}
function netLeave(){
 NET.seq=(NET.seq||0)+1;clearInterval(NET.timer);NET.timer=null;
 const p=NET.peer;Object.assign(NET,{peer:null,role:null,code:null,myId:null,host:null,n:0,rtt:null,cb:{}});NET.conns=new Map();
 if(p&&!p.destroyed)p.destroy()}
addEventListener('pagehide',()=>{if(!NET.peer)return;try{if(NET.cb.onPageHide)NET.cb.onPageHide()}catch(e){}netLeave()});
