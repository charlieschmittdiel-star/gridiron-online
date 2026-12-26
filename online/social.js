'use strict';
// Gridiron Lab online: quick chat, who came and went, and "even out lag" (online/football.html, after lobby.js).
//
// QUICK CHAT: a short list of set lines and emoji (GOL_CHAT), no typing, so there is nothing to clean up or moderate.
//   guest -> host  {t:'chat',i}             line i of GOL_CHAT (at most one every GOL_CHAT_MS per person)
//   host -> guests {t:'chat',n,i}           who said it, which line
// WHO CAME AND WENT: the host tells everyone when a friend joins, leaves, or is back after a dropped connection.
//   host -> guests {t:'note',k,n}           k: join | left | back, n: their name
// Both show for a few seconds at the right of the field (plain text: textContent). The guest's panel says how many are
// in the room.
// EVEN OUT LAG (the host's choice, off by default): the host's game runs on the host's computer, so the host's keys
// count at once while Player 2's take half a ping to arrive. With this on, the host's keys are held back by that same
// half ping (at most 150 ms) while a friend is Player 2, so both wait the same. Keyboard only: touch controls aren't held.
const GOL_CHAT=['Nice!','Nice catch!','What a hit!','Good game','Unlucky','Wow','lol','Let’s go!','Oops','🔥','😂','👏','😮','🙈'];
const GOL_CHAT_MS=1200,GOL_EVEN_MAX=150;
const GSO={open:0,last:new Map(),gone:new Map(),even:0,evDue:0,mine:new WeakSet()};

// ---------- the notes at the right of the field ----------
function golToast(text,kind){
 let box=$('golchat');if(!box){box=document.createElement('div');box.id='golchat';document.body.appendChild(box)}
 const d=document.createElement('div');d.className='golt'+(kind?' '+kind:'');d.textContent=String(text).slice(0,80);box.appendChild(d);
 while(box.children.length>5)box.firstChild.remove();
 setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),400)},kind=='chat'?4500:3500)}
const golNoteText=(k,n)=>k=='join'?n+' joined':k=='left'?n+' left':k=='back'?n+' is back':'';

// ---------- host ----------
function golChatSay(i,from,name){
 if(!Number.isInteger(i)||i<0||i>=GOL_CHAT.length)return;
 const now=performance.now(),k=from||'h';if(now-(GSO.last.get(k)||0)<GOL_CHAT_MS)return;GSO.last.set(k,now);
 netSend({t:'chat',n:name,i});golToast(name+': '+GOL_CHAT[i],'chat')}
function golSocHostMsg(m,id){
 if(m.t!='chat')return false;const g=GOL.guests.get(id);if(g)golChatSay(m.i,id,g.name);return true}
function golSocJoin(id){
 const g=GOL.guests.get(id);if(!g)return;const t=g.tok&&GSO.gone.get(g.tok),k=t&&Date.now()-t<60000?'back':'join';
 if(g.tok)GSO.gone.delete(g.tok);netSend({t:'note',k,n:g.name});golToast(golNoteText(k,g.name),'note')}
function golSocLeave(id){
 const g=GOL.guests.get(id);if(!g)return;if(g.tok&&!g.bye)GSO.gone.set(g.tok,Date.now());   // (dropped: they may be back)
 GSO.last.delete(id);const others=[...GOL.guests.keys()].filter(x=>x!==id);
 others.forEach(x=>netSend({t:'note',k:'left',n:g.name},x));golToast(golNoteText('left',g.name),'note')}

// ---------- guest ----------
function golSocGuestMsg(m){
 if(m.t=='chat'){const i=m.i;if(Number.isInteger(i)&&i>=0&&i<GOL_CHAT.length)golToast(golTxt(String(m.n||'').slice(0,16))+': '+GOL_CHAT[i],'chat');return true}
 if(m.t=='note'){const t=golNoteText(String(m.k),golTxt(String(m.n||'').slice(0,16)));if(t)golToast(t,'note');return true}
 return false}

// ---------- the chat button and its list (both sides, in the panel) ----------
function golChatSend(i){if(GOL.role=='host')golChatSay(i,'h',GOL.name||'Host');else if(GOL.role=='guest'){
 const now=performance.now();if(now-(GSO.last.get('me')||0)<GOL_CHAT_MS)return;GSO.last.set('me',now);netSend({t:'chat',i})}}
{const _ui=golUI;golUI=function(){_ui();
 const el=$('golp');if(!el||!GOL.role||GOL.mini)return;
 const row=el.querySelector('.golrow');if(!row)return;
 if(GOL.role=='guest'&&Array.isArray(GOL.who)){const s=document.createElement('span');s.className='golkb';s.textContent=GOL.who.length+' in the room';row.insertBefore(s,row.querySelector('#golx'))}
 if(GOL.role=='host'&&!GOL.guests.size)return;
 const b=document.createElement('button');b.id='golcb';b.title='Quick chat';b.textContent=GSO.open?'💬 ✕':'💬';row.insertBefore(b,row.querySelector('#golx'));
 b.onclick=()=>{GSO.open=GSO.open?0:1;golUI()};
 if(GSO.open){const l=document.createElement('div');l.className='golrow golsub golcl';
  GOL_CHAT.forEach((t,i)=>{const c=document.createElement('button');c.textContent=t;c.onclick=()=>golChatSend(i);l.appendChild(c)});row.after(l)}
 // the host's "even out lag" switch, while a friend is Player 2
 if(GOL.role=='host'&&GP2.id){const r=document.createElement('label');r.className='golrow golsub golev';
  const ms=golEvenMs();r.innerHTML=`<input type="checkbox" id="golev" ${GSO.even?'checked':''}> Even out lag: hold my keys back ${ms!=null?'about '+Math.round(ms)+' ms':'by half the ping'}, so ${golEsc((GOL.guests.get(GP2.id)||{}).name||'Player 2')} and I wait the same`;
  el.appendChild(r);$('golev').onchange=e=>{GSO.even=e.target.checked?1:0;golUI()}}}}
// Player 2 sees whether the host evens out lag
{const _x=golP2Extra;golP2Extra=function(id,g){const o=_x(id,g),ev=GSO.even&&GP2.id==id?1:0;if(ev!==g.ev){g.ev=ev;o.ev=ev}return o}}
{const _st=golP2St;golP2St=function(m){_st(m);if('ev' in m){GSO.ev=m.ev?1:0;golUI()}}}
{const _p=golP2Pill;golP2Pill=function(){const s=_p();return GOL.role=='guest'&&GP2.me&&GSO.ev?s+' · lag evened':s}}

// ---------- even out lag (host) ----------
// half of Player 2's ping, while a friend plays and the switch is on (null: off)
function golEvenMs(){if(GOL.role!='host'||!GSO.even||!GP2.id||!(typeof gp2Live=='function'&&gp2Live()))return null;
 const r=netRtt(GP2.id);return r==null?null:Math.min(GOL_EVEN_MAX,Math.max(0,r/2))}
// Every key goes through here first (registered as early as it can be; the game's own key handlers come later, on the
// way back up). A held-back key is sent again, unchanged, a moment later; keys keep their order.
// One queue with one timer, not a timer per key: browsers don't promise that timers a fraction of a millisecond apart
// fire in order, and a key-up arriving before its key-down leaves a key stuck (the test caught exactly that).
GSO.q=[];GSO.qT=0;
function golEvenFlush(){
 GSO.qT=0;const now=performance.now(),q=GSO.q;
 while(q.length&&q[0].due<=now+1){const k=q.shift(),ev=new KeyboardEvent(k.type,k.init);GSO.mine.add(ev);(k.tg&&k.tg.isConnected?k.tg:document.body).dispatchEvent(ev)}
 if(q.length)GSO.qT=setTimeout(golEvenFlush,Math.max(0,q[0].due-performance.now()))}
['keydown','keyup'].forEach(type=>addEventListener(type,e=>{
 if(GSO.mine.has(e))return;const ms=golEvenMs();
 // switched off (or the ping is tiny): keys go straight through, unless some are still queued (they must go first)
 if((ms==null||ms<5)&&!GSO.q.length)return;
 const tg=e.target;if(tg&&(tg.tagName=='INPUT'||tg.tagName=='SELECT'||tg.tagName=='TEXTAREA'||(tg.closest&&tg.closest('#golp'))))return;
 e.stopImmediatePropagation();if(type=='keydown'&&(e.key==' '||e.key.startsWith('Arrow')||e.key=='Tab'))e.preventDefault();
 const now=performance.now(),due=Math.max(now+(ms||0),GSO.evDue);GSO.evDue=due;
 const init={key:e.key,code:e.code,location:e.location,repeat:e.repeat,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,altKey:e.altKey,metaKey:e.metaKey,bubbles:true,cancelable:true};
 GSO.q.push({type,init,tg,due});if(!GSO.qT)GSO.qT=setTimeout(golEvenFlush,Math.max(0,GSO.q[0].due-now))},true));

// ---------- the panel's boxes fade ----------
// Left alone for GOL_FADE_MS, the boxes turn see-through so they don't hide the game. They come back under the mouse,
// at a tap, while typing in them, and when something changes (a new note, someone joins or leaves).
const GOL_FADE_MS=5000;
{const el=$('golp');if(el){
 const s=document.createElement('style');
 s.textContent='#golp{transition:opacity .6s}#golp.golfade{opacity:.25}#golp.golfade:hover,#golp.golfade:focus-within{opacity:1;transition-duration:.15s}';
 document.head.appendChild(s);
 let last='',since=performance.now();
 const wake=()=>{since=performance.now();el.classList.remove('golfade')};
 ['pointerdown','pointermove','pointerleave','keydown','input'].forEach(t=>el.addEventListener(t,wake));
 setInterval(()=>{
  const now=[GOL.role,GOL.mini,GOL.open,GOL.status&&GOL.status[0],GOL.guests.size,(GOL.who||[]).length,GP2.id,GP2.me,GP2.who].join('|');
  if(now!==last){last=now;wake()}
  else if(!GSO.open&&performance.now()-since>GOL_FADE_MS)el.classList.add('golfade')},250)}}
