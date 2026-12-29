'use strict';
// Hardwood Lab and Pitch Lab online: friendlies (online/hoops.html and online/soccer.html, after cp2.js). The court
// games' version of lobby.js. Between games Player 2 picks a team and says ready; the host starts the friendly. It does
// not count: no result, no stats. The host can always start a season game instead.
//   guest -> host {t:'lob',tm,r}      host -> guests, in 'st' when it changes: lb {tm, r, T [team names], f, h the host's name}
const GLB={tm:-1,r:0,lb:null,pick:-1,sig:''};
const glbT=()=>(R&&Array.isArray(R.t)?R.t:[]),glbCar=()=>typeof CAREER=='function'&&CAREER();
const glbCan=()=>GOL.role=='host'&&!!GP2.id&&!GP2.hold&&GLB.r&&GLB.tm>=1&&GLB.tm<glbT().length&&!(G&&G.live)&&!glbCar()&&!(typeof CMT!='undefined'&&CMT);
{const f=gp2Set;gp2Set=function(id){const t=GP2.tok,r=f(id);if(id?GP2.tok!==t:!GP2.hold){GLB.tm=-1;GLB.r=0}return r}}
{const f=golP2HostMsg;golP2HostMsg=function(m,id){if(m.t!='lob')return f(m,id);if(id!==GP2.id)return;const n=glbT().length;if(Number.isInteger(m.tm)&&m.tm>=1&&m.tm<n)GLB.tm=m.tm;GLB.r=m.r&&GLB.tm>=1?1:0;golUI()}}
{const f=golP2Extra;golP2Extra=function(id,g){const o=f(id,g),lb={tm:GLB.tm,r:GLB.r,f:G&&G.olf?1:0,h:GOL.name,T:glbCar()?[]:glbT().map(t=>t.n)},j=JSON.stringify(lb);if(g&&g.lb!==j){g.lb=j;o.lb=lb}return o}}
function glbStart(){if(!glbCan())return;const tm=GLB.tm;GLB.r=0;newGame(0,tm,{qlen:R.qlen,hlen:R.hlen});G.olf=1;G.olt=tm;G.diff=R.diff;$('ui').hidden=true;$('gamewrap').hidden=false;closeModal();hResize();runLoop();golUI()}
function glbEnd(re){const tm=G&&G.olt;G=null;if(LOOP)cancelAnimationFrame(LOOP);LOOP=null;closeModal();if(re&&GP2.id&&tm>=1){GLB.tm=tm;GLB.r=1;return glbStart()}homeUI();golUI()}
{const f=endUI;endUI=function(...a){if(!(G&&G.olf))return f.apply(this,a);const s=G.sc,n=gp2Nm();
 modal(`<h2>Online friendly: ${s[0]>s[1]?'you win!':s[0]<s[1]?golEsc(n)+' wins!':'a draw.'}</h2><p>${golEsc(R.t[0].n)} ${s[0]} - ${s[1]} ${golEsc(R.t[G.olt].n)}. Friendlies don't count toward your season.</p><div class="row">${GP2.id?B('glbEnd(1)','Rematch','big'):''}${B('glbEnd()','Back')}</div>`);$('modal').onclick=null;const c=$('modal').querySelector('.mclose');if(c)c.remove()}}
{const f=gameMenu;gameMenu=function(...a){const r=f.apply(this,a);if(G&&G.olf){const e=$('modal').querySelector('.row');if(e)e.insertAdjacentHTML('beforeend',B('glbEnd()','Quit the friendly'))}return r}}
{const f=golP2UI;golP2UI=function(el){f(el);if(GOL.role!='host'||!GP2.id||GP2.hold||(G&&G.live)||glbCar()||(typeof CMT!='undefined'&&CMT))return;
 const t=glbT()[GLB.tm],d=document.createElement('div');d.className='golrow golsub';d.innerHTML=`<span>Friendly: you vs ${golEsc(gp2Nm())} as <b>${GLB.tm>=1&&t?golEsc(t.n):'(picking a team)'}</b> · ${GLB.r?'ready ✓':'not ready yet'}</span><button id="glbgo" class="golbig" ${glbCan()?'':'disabled'}>Start the friendly</button>`;el.appendChild(d);$('glbgo').onclick=glbStart}}
// Player 2's side: the bar at the bottom between games
{const f=golP2St;golP2St=function(m){f(m);if(m.lb&&typeof m.lb=='object'){GLB.lb=golClean(m.lb);if(!GOL.host&&GLB.lb.h){GOL.host=String(GLB.lb.h).slice(0,16);golUI()}}}}
{const f=gp2Bar;gp2Bar=function(){const lb=GLB.lb,el=$('gp2bar');if(!gp2Mine()||GP2.act||!lb||!Array.isArray(lb.T)||lb.T.length<2||(typeof CMT!='undefined'&&CMT)){if(GLB.sig){GLB.sig='';GP2.bar='';if(el)el.classList.remove('glb')}return f()}
 if(!el)return f();if(GLB.pick<1||GLB.pick>=lb.T.length)GLB.pick=lb.tm>=1?lb.tm:1+Math.floor(Math.random()*(lb.T.length-1));
 const s=JSON.stringify([lb.tm,lb.r,GLB.pick,lb.T.length]);if(s===GLB.sig)return;GLB.sig=s;GP2.bar='lobby';el.style.display='block';el.classList.add('glb');
 el.innerHTML=`<div class="gp2h">You're Player 2 · friendly vs ${golEsc(GOL.host||'the host')}</div><div class="gp2k"><label>Your team <select id="glbtm">${lb.T.map((n,i)=>i?`<option value="${i}" ${i===GLB.pick?'selected':''}>${golEsc(n)}</option>`:'').join('')}</select></label> <button id="glbr">${lb.r?'Ready ✓ (press to undo)':"I'm ready"}</button></div><div class="gp2k">The host starts when you're ready, or picks a season game instead.</div>`;
 $('glbtm').onchange=e=>{GLB.pick=+e.target.value;netSend({t:'lob',tm:GLB.pick,r:0})};$('glbr').onclick=()=>netSend({t:'lob',tm:GLB.pick,r:lb.r?0:1})}}

// the panel before you are in a room: the way to the other online mode
{const f=golUI;golUI=function(){f();const el=$('golp');if(!el||GOL.role||!GOL.open||(typeof CRT_IN!='undefined'&&CRT_IN)||el.querySelector('#glbl'))return;
 const u=new URL('../online/'+GOL_SPORT+'-league.html',document.baseURI),q=new URLSearchParams(location.search);NET_PASS.forEach(k=>{if(q.has(k))u.searchParams.set(k,q.get(k))});
 const d=document.createElement('div');d.className='golsub';d.innerHTML='Or play a whole league together: <a id="glbl" style="color:#93c5fd">Online franchise</a>';d.firstElementChild.href=u.href;el.appendChild(d)}}
