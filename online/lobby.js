'use strict';
// Gridiron Lab online: the lobby, for an "online friendly" (online/football.html, after p2.js).
//
// Between games, Player 2 picks the team they want to be (any team in the host's league but the host's own) and
// presses Ready. The host sees the pick in the panel and starts the friendly when Player 2 is ready. A friendly is
// played like a challenge game: it doesn't count toward the host's season (no result, no standings, no season stats),
// neither team's coaches add anything (G.olf: ov in game.js, dev2.js), a coin decides who gets the ball first,
// and at the end both get the final score, with a rematch button for the host. The host can still start a season or
// exhibition game from the normal menus instead; Player 2 plays that one as the CPU team, as before.
//   guest -> host  {t:'lob',tm,r}     Player 2's pick (a team number) and whether they are ready
//   host -> guests in each 'st' (when it changes): lb {tm (Player 2's pick, or -1), r (ready), ql (minutes per
//                  quarter), df (difficulty: how good the CPU players on both teams are), f (a friendly is on)}
// Quarter length and difficulty are the host's own settings (Settings): the lobby just shows them.
const GLB={tm:-1,r:0,last:null,   // host: Player 2's pick, ready, the last friendly's team (for a rematch)
 lb:null,pick:-1};                 // guest: what the host says, the team picked in the list

// ---------- host ----------
// (the league as the host numbers it: on Player 2's page their own team is number 0, see p2view.js)
const glbTeams=()=>gvTeams(R&&R.lg&&Array.isArray(R.lg.t)?R.lg.t:[]);
function golLobbyHostMsg(m,id){
 if(m.t!='lob')return false;if(id!==GP2.id)return true;   // only Player 2 picks
 const n=glbTeams().length,tm=Number.isInteger(m.tm)&&m.tm>=1&&m.tm<n?m.tm:GLB.tm;
 if(tm!==GLB.tm){GLB.tm=tm;GLB.r=0}
 GLB.r=m.r&&GLB.tm>=1?1:0;golUI();return true}
function glbReset(){GLB.tm=-1;GLB.r=0}
// a new Player 2 starts the lobby fresh
// (but someone who drops and comes back keeps their pick: same rejoin token)
{const _s=gp2Set;gp2Set=function(id){const tok=GP2.tok,r=_s(id);if(id?GP2.tok!==tok:!GP2.hold)glbReset();return r}}
function glbCanStart(){return GOL.role=='host'&&gp2Ready()&&GLB.r&&GLB.tm>=1&&!(G&&G.live)&&!CAR()}
const gp2Ready=()=>!!GP2.id&&!GP2.hold;
// start the friendly: like a challenge game (gm.js chStart), against Player 2's team
function glbStart(tm){
 const T=glbTeams();if(!(tm>=1&&tm<T.length)||(G&&G.live)||CAR())return;
 const t=T[tm],nm=(GOL.guests.get(GP2.id)||{}).name||'Player 2',me=rnd()<.5;autoFill(0);autoFill(tm);newGame({n:t.n,r:Math.round(teamR(tm)),i:tm});
 G.live=1;G.olf=1;G.po='';G.adj=G.adjC=null;$('modal').hidden=1;GLB.last=tm;GLB.r=0;
 G.recv=me?'U':'C';startKick('ko',me?'C':'U');   // a coin toss: who gets the ball first
 G.msg=`Online friendly vs ${nm} (${t.n}). ${me?'You won':nm+' won'} the toss. `+G.msg;try{ui()}catch(e){}golUI()}
// the end of a friendly: the final score, no season bookkeeping
{const _eg=endGame;endGame=function(...a){if(!(G&&G.olf))return _eg.apply(this,a);
 const a0=G.sc[0],b0=G.sc[1],opp=G.opp.n,tm=G.opp.i,p2=(GOL.guests.get(GP2.id)||{}).name||'Player 2';
 G.live=0;G.olf=0;G.phase='over';
 const res=a0>b0?'You win!':a0<b0?p2+' wins!':"It's a tie.";
 modal(`<h1>Online friendly: ${golEsc(res)}</h1><p>You ${a0} - ${b0} ${golEsc(p2)} (${golEsc(opp)}). Friendlies don't count toward your season.</p>
  <div class="grid">${GP2.id?`<button class="big" onclick="glbStart(${tm|0})">Rematch</button>`:''}<button onclick="lobby()">Back to the lobby</button></div>`)}}
// the pause menu during a friendly: a way out
{const _gl=gameLobby;gameLobby=function(...a){const r=_gl.apply(this,a);if(G&&G.olf){const g=$('modal').querySelector('.gmenu,.grid');
 if(g&&!g.querySelector('[data-olq]'))g.insertAdjacentHTML('beforeend',`<button data-olq="1" onclick="G.live=0;G.olf=0;G.phase='over';lobby()">Quit the friendly</button>`)}return r}}
// what each 'st' tells the guests about the lobby (only when it changes)
{const _x=golP2Extra;golP2Extra=function(id,g){const o=_x(id,g);
 const lb={tm:GLB.tm,r:GLB.r,ql:(R&&R.qlen)||2,df:(DIFFS[R&&R.diff!=null?R.diff:1]||{}).n||'',f:G&&G.olf?1:0},j=JSON.stringify(lb);
 if(j!==g.lb){g.lb=j;o.lb=lb}return o}}
// the host's panel: the friendly row, under "X is Player 2"
{const _ui=golP2UI;golP2UI=function(el){_ui(el);
 if(GOL.role!='host'||!gp2Ready()||(G&&G.live)||CAR())return;
 const T=glbTeams(),n=(GOL.guests.get(GP2.id)||{}).name||'Player 2',t=GLB.tm>=1&&T[GLB.tm]?T[GLB.tm].n:null;
 const row=document.createElement('div');row.className='golrow golsub';
 row.innerHTML=`<span>Online friendly: you vs ${golEsc(n)} as <b>${t?golEsc(t):'(picking a team)'}</b> · ${GLB.r?'<span class="golok">ready ✓</span>':'not ready yet'}</span>
  <button id="glbgo" class="golbig" ${glbCanStart()?'':'disabled'}>Start the friendly</button>`;
 el.appendChild(row);$('glbgo').onclick=()=>{if(glbCanStart())glbStart(GLB.tm)}}}

// ---------- guest ----------
{const _st=golP2St;golP2St=function(m){_st(m);if(m.lb&&typeof m.lb=='object')GLB.lb=golClean(m.lb)}}
// Player 2's bar between games (p2.js asks this first). Returns true if it showed the lobby.
function golLobbyBar(el){
 if(!gp2Mine()||!GLB.lb||(G&&G.live))return false;
 const T=glbTeams(),lb=GLB.lb,host=golEsc(GOL.host||'The host');
 if(GLB.pick<1||GLB.pick>=T.length)GLB.pick=lb.tm>=1&&lb.tm<T.length?lb.tm:(T.length>1?1+Math.floor(Math.random()*(T.length-1)):-1);
 const sig=JSON.stringify([lb,GLB.pick,T.length]);if(sig===GP2.bar)return true;GP2.bar=sig;el.style.display='block';
 if(T.length<2){el.innerHTML=`<div class="gp2h">You're Player 2. Waiting for ${host} to start a game.</div>`;return true}
 el.innerHTML=`<div class="gp2h">You're Player 2 · Online friendly vs ${host}</div>
  <div class="gp2p glb"><label>Your team <select id="glbtm">${T.map((t,i)=>i?`<option value="${i}" ${i==GLB.pick?'selected':''}>${golEsc(t.n)}</option>`:'').join('')}</select></label>
  <button id="glbr" class="${lb.r?'on':'gp2go'}">${lb.r?'Ready ✓ (press to undo)':"I'm ready"}</button></div>
  <div class="glbs">${lb.ql} min quarters · ${golEsc(lb.df)} difficulty (${host}'s settings) · ${lb.r?`waiting for ${host} to start`:`${host} starts when you're ready`}, or picks a season game instead (you play the CPU team)</div>`;
 const sel=$('glbtm');sel.onchange=()=>{GLB.pick=+sel.value;netSend({t:'lob',tm:GLB.pick,r:0})};
 $('glbr').onclick=()=>netSend({t:'lob',tm:GLB.pick,r:lb.r?0:1});
 return true}
