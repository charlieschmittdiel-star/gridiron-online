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

// ---------- Player 2's timeouts and substitutions ----------
//   guest -> host {t:'to'} (basketball) and {t:'sub',o,i} (player ids: out, in). The host does it for their team (team 1):
//   a basketball substitution waits for the next whistle. After Player 2's first own change the computer coach leaves
//   that team alone (hurt and fouled-out players are still replaced).
const P2S={q:[],man:null,on:0,out:null,sig:''},p2sH=GOL_SPORT!='soccer';
const p2sPl=id=>(R.pl||[]).find(p=>p.id===id),p2sTell=t=>netSend({t:'p2m',x:t},GP2.id);
function p2sDo(o,i){const e=onT(1).find(x=>x.p.id===o),p=p2sPl(i);if(!e||!p||!G.bench[1].includes(i))return'';
 if(!p2sH){if(p.pos=='GK'!==(e.pos=='GK'))return'A keeper can only change with a keeper.';if(!subOn(1,e,p))return'No substitutions left.';const n=onT(1).find(x=>x.p.id===i);if(G.ctl2===e)G.ctl2=n;return'Done.'}
 if(p.inj>0||(G.bx[i]&&G.bx[i][SI.pf]>=6))return'He can\'t play.';
 G.bench[1]=G.bench[1].filter(x=>x!==i).concat([o]);const n=mkEnt(p,1,e.i);n.x=e.x;n.y=e.y;n.fa=e.fa;G.ent[G.ent.indexOf(e)]=n;['h','tgt','to','sh'].forEach(k=>{if(G.b[k]===e)G.b[k]=n});if(G.ctl2===e)G.ctl2=n;if(G.ft&&G.ft.e===e)G.ft.e=n;assignMen();say(`${p.ln} in for ${e.p.ln}`,1.5);return'Done.'}
{const f=golP2HostMsg;golP2HostMsg=function(m,id){if(m.t!='to'&&m.t!='sub')return f(m,id);if(id!==GP2.id||!gp2Live()||G.rp)return;
 if(m.t=='to'){if(p2sH&&!G.paused&&!callTO(1))p2sTell(G.to&&G.to[1]<=0?'No timeouts left.':'You can call a timeout when you have the ball or it is dead.');return}
 const o=+m.o,i=+m.i;if(p2sH&&G.phase=='live'){P2S.q=P2S.q.filter(x=>x[1]!==o&&x[2]!==i).concat([[G,o,i]]).slice(-5);p2sTell('He comes in at the next whistle.');return}
 const r=p2sDo(o,i);if(r=='Done.')P2S.man=G;if(r)p2sTell(r)}}
{const f=gameTick;gameTick=function(...a){const r=f.apply(this,a);if(P2S.q.length){if(!G||P2S.q[0][0]!==G)P2S.q=[];else if(G.phase=='dead'&&gp2Live()){const q=P2S.q;P2S.q=[];q.forEach(x=>{const t=p2sDo(x[1],x[2]);if(t=='Done.')P2S.man=G;else if(t)p2sTell(t)})}}return r}}
if(p2sH){const f=subs;subs=function(...a){if(!(P2S.man===G&&gp2Live())||onT(1).some(e=>e.fouledOut||e.hurt))return f.apply(this,a);const b=G.bench[1];G.bench[1]=[];try{return f.apply(this,a)}finally{G.bench[1]=b}}}
else{const f=cpuSubs;cpuSubs=function(k,...a){if(k===1&&P2S.man===G&&gp2Live()&&!onT(1).some(e=>e.hurt))return;return f.call(this,k,...a)}}
// guest: B opens the bench, T is a timeout (and buttons, for touch)
{const f=golP2GuestMsg;golP2GuestMsg=function(m){if(m.t=='p2m'){golStatus(golTxt(String(m.x||'')).slice(0,80));return}return f(m)}}
{const f=golP2Key;golP2Key=function(e){if(gp2Mine()&&GP2.act&&e.type=='keydown'&&!e.repeat){if(e.code=='KeyB'){p2sT();return}if(e.code=='KeyT'&&p2sH){netSend({t:'to'});return}}return f(e)}}
function p2sT(){P2S.on=P2S.on?0:1;P2S.out=null;p2sDraw()}
function p2sPick(id,on){if(on)P2S.out=P2S.out===id?null:id;else if(P2S.out!=null){netSend({t:'sub',o:P2S.out,i:id});P2S.out=null;P2S.on=0}p2sDraw()}
function p2sDraw(){let d=$('p2sub'),b=$('p2sb');if(!d){document.body.insertAdjacentHTML('beforeend','<div id="p2sub" hidden></div><div id="p2sb" hidden></div>');d=$('p2sub');b=$('p2sb');b.innerHTML=`<button onclick="p2sT()">Bench (B)</button>${p2sH?`<button onclick="netSend({t:'to'})">Timeout (T)</button>`:''}`}
 const on=gp2Mine()&&GP2.act&&G&&G.ent&&Array.isArray(G.bench);b.hidden=!on;if(!on)P2S.on=0;d.hidden=!P2S.on;if(!P2S.on){P2S.sig='';return}
 const st=id=>Math.round(G.st&&G.st[id]!=null?G.st[id]:100),row=(p,c)=>p?`<button class="${P2S.out===p.id?'on':''}" onclick="p2sPick(${p.id|0},${c})">${golEsc(p.pos)} <b>${golEsc(p.ln||p.n)}</b> ${ovr(p)} <i>${st(p.id)}%</i></button>`:'';
 const h=`<div><b>${P2S.out==null?'Who comes out?':'Who comes in?'}</b> <button onclick="p2sT()">Close</button></div><div class="p2c"><div>${G.ent.filter(e=>e.t===1).map(e=>row(e.p,1)).join('')}</div><div>${(G.bench[1]||[]).map(i=>row(p2sPl(i),0)).join('')}</div></div>`;if(h!==P2S.sig){P2S.sig=h;d.innerHTML=h}}
setInterval(()=>{try{if(GOL.role=='guest')p2sDraw()}catch(e){}},400);

// the panel before you are in a room: the way to the other online mode
{const f=golUI;golUI=function(){f();const el=$('golp');if(!el||GOL.role||!GOL.open||(typeof CRT_IN!='undefined'&&CRT_IN)||el.querySelector('#glbl'))return;
 const u=new URL('../online/'+GOL_SPORT+'-league.html',document.baseURI),q=new URLSearchParams(location.search);NET_PASS.forEach(k=>{if(q.has(k))u.searchParams.set(k,q.get(k))});
 const d=document.createElement('div');d.className='golsub';d.innerHTML='Or play a whole league together: <a id="glbl" style="color:#93c5fd">Online franchise</a>';d.firstElementChild.href=u.href;el.appendChild(d)}}
