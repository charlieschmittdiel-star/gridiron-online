'use strict';
// League data, players, contracts and the save system. Loaded first.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// The game's dice. Everything that decides what happens (kicks, catches, tackles, CPU calls, weather, the league)
// rolls rnd, and only rnd. Screen shake, crowd and weather effects roll vrnd, and sounds use Math.random, so drawing and
// sound can never change a play. rndSeed(n) restarts the dice from a known point, so a game can be replayed exactly
// (tests now; online play later). The dice start from a random point, so every game is still different.
let RND_S=Math.random()*4294967296|0;
const rnd=()=>{RND_S=RND_S+0x6D2B79F5|0;let t=Math.imul(RND_S^RND_S>>>15,RND_S|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296},
 rndSeed=n=>{RND_S=n|0},vrnd=Math.random;
const GR=['QB','WR','TE','RB','OL','DL','LB','CB','S','K','P'],ST=['spd','str','awr','skl'];
const SKN={QB:'ACC',WR:'HND',TE:'HND',RB:'HND',OL:'BLK',DL:'RSH',LB:'TKL',CB:'COV',S:'COV',K:'ACC',P:'ACC'};
const WT={QB:[.1,.15,.25,.5],WR:[.3,.1,.2,.4],TE:[.2,.25,.2,.35],RB:[.3,.2,.2,.3],OL:[.1,.35,.15,.4],DL:[.2,.3,.15,.35],LB:[.25,.2,.25,.3],CB:[.35,.05,.2,.4],S:[.25,.15,.3,.3],K:[.05,.4,.1,.45],P:[.05,.45,.1,.4]};
const NEED={QB:1,WR:3,TE:1,RB:1,OL:5,DL:4,LB:3,CB:2,S:2,K:1,P:1},DEPTH={QB:2,WR:5,TE:2,RB:2,OL:7,DL:6,LB:4,CB:4,S:3,K:1,P:1};
const GO=['QB','WR','WR','WR','TE','RB','OL','OL','OL','OL','OL'],GD=['DL','DL','DL','DL','LB','LB','LB','CB','CB','S','S'];
const POSV={QB:1.35,WR:1,TE:.85,RB:.85,OL:.9,DL:1,LB:.85,CB:.95,S:.85,K:.35,P:.3};
const N1='Alex Ben Cal Dre Eli Finn Gus Hal Ian Jax Kai Leo Max Nico Omar Pete Quin Ray Sam Tre Uri Vic Wes Zane Abe Bo Caleb Dante Emil Felix Gabe Hugo Isaac Jalen Kofi Luis Marco Nate Owen Paul Reggie Saul Theo Victor Will Xavier Yusuf Zeke Andre Bryce Cole Darius Evan Grant Hank Jorge Keon Lamar Miles Reed'.split(' ');
const N2='Smith Jones Reyes Park Okafor Miller Cruz Hayes Dunn Ito Vega Brooks Webb Lane Shaw Cole Reid Frost Nash Boyd Diaz Hart Lowe Pike Adams Barnes Carter Dalton Ellis Fischer Garza Hughes Irving Jensen Kim Lopez Moreno Nguyen Owens Perry Quinn Rhodes Santos Tate Underwood Vance Walsh Young Zhang Banks Chen Duarte Eze Foster Grimes Holt Ibarra Kerr Mensah'.split(' ');
const CITIES='Harbor Summit Prairie Delta Cedar Ridge Lake Canyon Bay Pine Stone River Valley Iron Coast Mesa Glacier Timber Copper Falcon Orchard Lantern Meadow Quarry Beacon Bridge Forge Island Plains Crest Haven Port'.split(' ');
const MASC='Kings Wolves Hawks Bears Storm Titans Rams Sharks Comets Pilots Miners Rangers Foxes Giants Bison Knights'.split(' ');
const SK=['gp','pc','pa','py','ptd','pi','ra','ry','rtd','rc','ty','tt','tk','sk','in','fgm','fga'],SI={};SK.forEach((k,i)=>SI[k]=i);
const newSS=()=>SK.map(()=>0);
const DIFFS=[{n:'Rookie',iq:.15,d:'The CPU makes lots of mistakes and is easy to fool in trades.'},{n:'Pro',iq:.45,d:'A fair CPU that reads situations some of the time.'},{n:'All-Pro',iq:.75,d:'The CPU reads your tendencies and manages the clock well.'},{n:'Legend',iq:.95,d:'The CPU almost always makes the smart call, and is a tough trader.'}];
const IQ=()=>DIFFS[R&&R.diff!=null?R.diff:1].iq;
// Does the computer run team t ('U' you, 'C' the other one)? With two players it runs neither, so both teams' other ten
// play the same: use this, not t=='C', wherever the difficulty changes how a team's players react.
const twoP=()=>!!(typeof p2on=='function'&&p2on()),cpuT=t=>t=='C'&&!twoP();
// two players on this one keyboard (online each has their own screen, and picks what follows there)
const couch2=()=>twoP()&&!(typeof gp2Live=='function'&&gp2Live());
// Is p a defender somebody steers? Yours, and online your friend's too (gvMan, online/p2view.js). The game leaves him alone.
const ctlD=p=>!!p&&(G.poss!='U'&&p===cd||typeof gvMan=='function'&&p===gvMan());
// A friend's quarterback (online, Player 2's offense): the reads and the throws are theirs, not the computer's.
const p2QB=()=>!!G&&G.poss=='C'&&typeof gp2Live=='function'&&gp2Live();
// Which way up the offense stands (-1: turned around, online for Player 2's), for a play that goes to one side from the middle.
const offUp=()=>{const O=P&&P.off;return O&&O[6]&&O[10]&&O[10].sy<O[6].sy?-1:1};
const MAXROS=46,MINSAL=.8,ROOKIE=[5,2.2,1.1];

// ---------- save system ----------
// Saves are versioned. Before an update changes the save format, the old save is copied aside, and the last
// couple of saves are kept as rotating backups. A damaged save falls back to the newest working backup; if there is none it
// is mended when possible, and otherwise the player gets a screen to restore, download or start over (saveRescue).
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
// Franchise mode and career mode keep separate saves, so switching modes never overwrites the other one.
const MODE=lsGet('gdmode')=='career'?'career':'franchise',SAVE_KEY=MODE=='career'?'gd3c':'gd3',SAVE_VER=4;
const lsSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
const lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
let R=null,saveWarn='',saveN=0;
// saveRaw: what is really stored, even when a packed save can't be unpacked any more (lsGet gives null for that)
const saveRaw=k=>{const v=lsGet(k);if(v!=null)return v;try{return typeof STORE_RAW!='undefined'&&STORE_RAW?STORE_RAW.get(k):null}catch(e){return null}};
// SAVE_DMG: a copy of the last damaged save (the ending makes the Storage space panel count it as a backup).
// SAVE_HOLD: 1 = nothing is written, because a save has a problem and the player has not chosen what to do yet.
// SAVE_UP: 1 = the menu came up, so this save works. Until then the backups stay as they are.
const SAVE_DMG=SAVE_KEY+'_damaged_b1',SAVE_STG=[null,'draft','resign','fa'];let SAVE_HOLD=0,SAVE_UP=0;
function saveKeep(s){if(!s)return true;lsSet(SAVE_DMG,s);try{storeFlush()}catch(e){}try{return !!saveRaw(SAVE_DMG)}catch(e){return false}}
// Look over a save and mend small damage in place. Returns how many things were mended (0 = a healthy save), or -1 when
// something that can't be made up is gone (the teams, or most of the players).
function saveFix(r){const ob=o=>!!o&&typeof o=='object'&&!Array.isArray(o),nm=v=>typeof v=='number'&&isFinite(v);let n=0;const set=(o,k,v)=>{o[k]=v;n++};
 try{if(!ob(r)||!Array.isArray(r.pl)||!ob(r.lg)||!Array.isArray(r.lg.t)||r.lg.t.length<32||!r.lg.t.every(ob))return -1;
  const old=(r.ver||3)<SAVE_VER,T=r.lg.t;if(!nm(r.season))set(r,'season',1);if(!ob(r.st)&&(!old||r.st))set(r,'st',{oc:0,dc:0,sc:0});
  T.forEach((t,i)=>{if(typeof t.n!='string'||!t.n)set(t,'n',i?CITIES[i-1]+' '+MASC[i*7%16]:'Home Hawks');['w','l','t'].forEach(k=>{if(!nm(t[k]))set(t,k,0)})});
  const all=r.pl.length,ok=r.pl.filter(p=>ob(p)&&GR.includes(p.g)&&(ob(p.sk)||ob(p.mx)));if(!ok.length||ok.length<all*.7)return -1;if(ok.length<all)set(r,'pl',ok);
  let top=0;ok.forEach(p=>{if(nm(p.id)&&p.id>top)top=p.id});if(!nm(r.uid)||r.uid<top)set(r,'uid',Math.max(top,nm(r.uid)?r.uid:0));
  ok.forEach(p=>{if(!nm(p.id))set(p,'id',++r.uid);if(typeof p.n!='string')set(p,'n','Player '+p.id);if(!nm(p.age))set(p,'age',25);
   ['sk','mx'].forEach(a=>{if(!ob(p[a]))set(p,a,{});const b=p[a=='sk'?'mx':'sk'];ST.forEach(k=>{if(!nm(p[a][k]))set(p[a],k,ob(b)&&nm(b[k])?b[k]:60)})});if(old)return;
   if(!nm(p.tid))set(p,'tid',-1);if(!nm(p.exp))set(p,'exp',r.season+1);if(!nm(p.sal))set(p,'sal',MINSAL);if(!Array.isArray(p.ss))set(p,'ss',newSS());['car','mood','aw'].forEach(k=>{if(!Array.isArray(p[k]))set(p,k,[])})});
  if(old)return n;
  if(!nm(r.cap))set(r,'cap',220);if(!SAVE_STG.includes(r.stage==null?null:r.stage))set(r,'stage',null);if(r.lg.po!=null&&!ob(r.lg.po))set(r.lg,'po',null);
  const has=new Set(ok.map(p=>p.tid));for(let i=0;i<32;i++)if(!has.has(i))return -1;
  if(!Array.isArray(r.lg.sched)||!r.lg.sched.length||!r.lg.sched.every(w=>Array.isArray(w)&&w.every(m=>Array.isArray(m)&&T[m[0]]&&T[m[1]])))set(r.lg,'sched',mkSched());
  if(!nm(r.lg.wk)||r.lg.wk<0)set(r.lg,'wk',0);else if(r.lg.wk>r.lg.sched.length)set(r.lg,'wk',r.lg.sched.length-1);
  return n}catch(e){return -1}}
// The main save if it is healthy, else the newest healthy backup, else the first one that can be mended. If there are saves
// but none can be used, nothing is written (SAVE_HOLD) and the player gets the "problem with your save" screen.
function loadSave(){const S=[SAVE_KEY,SAVE_KEY+'_bak1',SAVE_KEY+'_bak2'].map(k=>{const s=saveRaw(k);if(!s)return null;let r=null,f=-1;try{r=JSON.parse(s);f=saveFix(r)}catch(e){}return{k,s,r,f}}).filter(Boolean);
 if(!S.length)return null;const x=S.find(q=>q.f===0)||S.find(q=>q.f>0);if(!x){SAVE_HOLD=1;return null}
 const m=S[0];if(m.k==SAVE_KEY&&m.f!==0&&!saveKeep(m.s))saveWarn='There was no room to keep a copy of your damaged save. ';
 if(x.k!=SAVE_KEY)saveWarn+='Your main save was damaged, so your most recent backup was loaded instead.';else if(x.f)saveWarn+='Part of your save was damaged. It has been repaired, so a player or the schedule may look a little different.';
 const v=x.r.ver||3;if(v<SAVE_VER&&!lsGet(SAVE_KEY+'_v'+v))lsSet(SAVE_KEY+'_v'+v,x.s);return x.r}
// custom plays and defenses: a damaged one is left out (it used to stop the whole game), and the file is kept aside
const savePt=a=>Array.isArray(a)&&a.length>1&&typeof a[0]=='number'&&typeof a[1]=='number',
 playOK=p=>!!p&&Array.isArray(p.p)&&p.p.length==11&&p.p.every(q=>savePt(q)&&Array.isArray(q[2])&&q[2].every(savePt)&&(q[4]==null||Array.isArray(q[4])&&q[4].every(savePt))),
 defOK=p=>!!p&&Array.isArray(p.p)&&p.p.length==11&&p.p.every(q=>savePt(q)&&typeof q[2]=='string');
function loadPlays(k,ok){const s=lsGet(k);if(!s)return{};let o=null,bad=0;try{o=JSON.parse(s)}catch(e){}if(!o||typeof o!='object'||Array.isArray(o)){if(o==null&&s=='null')return{};o={};bad=1}
 for(const n in o){let g=false;try{g=ok(o[n])}catch(e){}if(!g){delete o[n];bad=1}}
 if(bad){lsSet(k+'_damaged_b1',s);saveWarn+=(saveWarn?' ':'')+(k=='gd2p'?'A custom play':'A custom defense')+' was damaged and has been left out.'}return o}
// ---------- the "problem with your save" screen ----------
function saveFile(s,name){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function saveDmgGet(){const s=saveRaw(SAVE_DMG);if(s)saveFile(s,'gridiron-damaged-save.json')}
function saveRescue(err){if(document.getElementById('svr'))return;SAVE_HOLD=1;const e_=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),word=MODE=='career'?'career':'league',main=saveRaw(SAVE_KEY)||saveRaw(SAVE_KEY+'_bak1'),
  L=backups().filter(b=>{try{return saveFix(JSON.parse(lsGet(b.k)))>=0}catch(e){return false}}),d=document.createElement('div');d.id='svr';
 const st=document.createElement('style');st.textContent=`#svr{position:fixed;inset:0;z-index:150;background:#0b1626;color:#e8f0f5;overflow:auto;display:flex;font:16px/1.45 "Trebuchet MS",sans-serif}#svr .b{margin:auto;padding:24px;width:min(620px,94vw)}#svr h1{margin:0 0 8px;font-size:28px;color:#fff}#svr h2{margin:20px 0 6px;font-size:18px;color:#fff}#svr p{margin:6px 0;color:#b9cad6}
#svr button{display:block;width:100%;margin:8px 0;padding:12px 16px;border:0;border-radius:8px;background:#22384a;color:#fff;font:700 16px "Trebuchet MS",sans-serif;text-align:left;cursor:pointer}#svr button.go{background:#2f7d4f}#svr button.bad{background:#6b2a22}#svr button small{display:block;font-weight:400;opacity:.85}#svr code{display:block;padding:8px 10px;border-radius:6px;background:#0006;color:#ffd9a0;font:13px monospace;white-space:pre-wrap;word-break:break-word}#svr #svm{color:#ffb4a8;font-weight:700}`;d.appendChild(st);
 const b=document.createElement('div');b.className='b';b.innerHTML=`<h1>There's a problem with your save</h1><p>${main?`The game couldn't open your ${word}. Nothing has been deleted.`:'The game couldn\'t start.'}</p><p id="svm" role="alert"></p>
 ${L.length?'<h2>Go back to a backup</h2>'+L.map((x,i)=>`<button data-r="${x.k}" class="${i?'':'go'}">${e_(x.n)}<small>Season ${e_(x.season)}${x.when?' · saved '+e_(x.when):''}</small></button>`).join(''):''}
 <h2>${L.length?'Other choices':'What you can do'}</h2>${main?'<button data-a="get">Download the save that won\'t open<small>Keep this file: it may be possible to repair it.</small></button>':''}<button data-a="imp">Open a save file<small>One you exported from Settings before.</small></button><button data-a="again">Try again</button><button data-a="new" class="bad">Start a new ${word}<small>A copy of the save that won't open is kept.</small></button><input type="file" accept=".json,application/json" hidden>${err?`<h2>Details</h2><code>${e_(err)}</code>`:''}`;d.appendChild(b);document.body.appendChild(d);
 const say=t=>{b.querySelector('#svm').textContent=t;d.scrollTop=0},f=b.querySelector('input');
 f.onchange=()=>{if(f.files[0])importSave(f.files[0],ok=>ok?location.reload():say('That file is not a Gridiron Lab save, or it is damaged too.'))};
 b.onclick=e=>{const t=e.target.closest('button');if(!t)return;const a=t.dataset.a;
  if(t.dataset.r){const s=saveRaw(SAVE_KEY);if(!saveKeep(s)&&!confirm('There is no room to keep a copy of the save that won\'t open. Go back to the backup anyway?'))return;if(restoreBackup(t.dataset.r))location.reload();else say('That backup could not be loaded.')}
  else if(a=='get')saveFile(main,'gridiron-damaged-save.json');else if(a=='imp')f.click();else if(a=='again')location.reload();
  else if(a=='new'){if(!confirm(`Start a new ${word}?`))return;const s=main;if(!saveKeep(s)&&!confirm('There is no room to keep a copy of the save that won\'t open. Download it first if you want to keep it. Start over anyway?'))return;
   const g=L.find(x=>/_bak[12]$/.test(x.k));if(g)lsSet(SAVE_KEY+'_prerestore',lsGet(g.k));['','_bak1','_bak2'].forEach(k=>lsDel(SAVE_KEY+k));location.reload()}}}
// a short note at the bottom when a save was mended or a backup was used
function saveNote(t){const d=document.createElement('div');d.id='svn';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:140;width:max-content;max-width:min(620px,92vw);background:#4d3b0e;color:#fff;border:1px solid #9b7a24;border-radius:10px;padding:12px 14px;font:15px/1.4 "Trebuchet MS",sans-serif;display:flex;gap:12px;align-items:center';
 const s=document.createElement('span'),b=document.createElement('button');s.textContent=t;b.textContent='OK';b.onclick=()=>d.remove();d.append(s,b);document.body.appendChild(d)}
// once everything has loaded: did the menu come up? (The online pages have their own start screens and don't use this.)
{let err='';const on=e=>{if(!err)err=e.message||''};addEventListener('error',on);
 addEventListener('load',()=>{removeEventListener('error',on);if(/\/online\/[^/]*$/.test(location.pathname)){SAVE_UP=1;return}
  const m=document.getElementById('modal');if(!m)return;       // the page put up its own message
  if(SAVE_HOLD||m.hidden||!m.firstElementChild)return saveRescue(err);
  SAVE_UP=1;if(saveWarn)saveNote(saveWarn)})}
function save(){if(!R||SAVE_HOLD)return;R.ver=SAVE_VER;R.saved=Date.now();let s;try{s=JSON.stringify(R)}catch(e){return}
 if(!lsSet(SAVE_KEY,s)){lsDel(SAVE_KEY+'_bak2');if(!lsSet(SAVE_KEY,s)){saveWarn='Saving failed: browser storage is full or blocked. Export your save from Settings so you keep your progress.';return}}
 saveN++;if(!SAVE_UP)return;const lb=+lsGet(SAVE_KEY+'_bakt')||0;
 if(Date.now()-lb>180000||saveN%25==0){const b1=lsGet(SAVE_KEY+'_bak1');if(b1&&!lsSet(SAVE_KEY+'_bak2',b1))lsDel(SAVE_KEY+'_bak2');lsSet(SAVE_KEY+'_bak1',s);lsSet(SAVE_KEY+'_bakt',String(Date.now()))}}
function exportSave(){const blob=new Blob([JSON.stringify({app:'gridiron-lab',ver:SAVE_VER,at:new Date().toISOString(),R,plays:lsGet('gd2p'),defs:lsGet('gd2d')})],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`gridiron-save-season${R.season}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function importSave(file,done){const fr=new FileReader();fr.onload=()=>{try{const o=JSON.parse(fr.result),r=o.R||o;if(saveFix(r)<0)throw 0;
  const cur=lsGet(SAVE_KEY);if(cur)lsSet(SAVE_KEY+'_preimport',cur);if(!lsSet(SAVE_KEY,JSON.stringify(r)))throw 0;
  if(o.plays)lsSet('gd2p',o.plays);if(o.defs)lsSet('gd2d',o.defs);done(true)}catch(e){done(false)}};fr.readAsText(file)}
function backups(){return[[SAVE_KEY+'_bak1','Most recent backup'],[SAVE_KEY+'_bak2','Older backup'],[SAVE_KEY+'_v3','Save from before this update'],[SAVE_KEY+'_preimport','Save from before your last import'],[SAVE_KEY+'_prerestore','Save from before your last restore']]
 .map(([k,n])=>{const s=lsGet(k);if(!s)return null;try{const r=JSON.parse(s);return{k,n,season:r.season,when:r.saved?new Date(r.saved).toLocaleString():''}}catch(e){return null}}).filter(Boolean)}
function restoreBackup(k){const s=lsGet(k);if(!s)return false;try{if(saveFix(JSON.parse(s))<0)return false}catch(e){return false}const cur=lsGet(SAVE_KEY);if(cur)lsSet(SAVE_KEY+'_prerestore',cur);return lsSet(SAVE_KEY,s)}

// ---------- players ----------
const ovr=(p,mx)=>Math.round(WT[p.g].reduce((a,w,j)=>a+w*(mx?p.mx:p.sk)[ST[j]],0));
const salOf=o=>Math.min(35,Math.max(MINSAL,Math.round(Math.pow(Math.max(0,o-50),1.7)/20*10)/10));
const salFor=p=>Math.max(MINSAL,Math.round(salOf(.75*ovr(p)+.25*Math.max(ovr(p),ovr(p,1)*(p.age<26?1:.6)))*(p.g=='K'||p.g=='P'?.3:1)*10)/10);
const mkMood=()=>{const t=['W','$','L','F'].filter(()=>rnd()<.4);return t.length?t:[['W','$','L','F'][rnd()*4|0]]};
const MOODN={W:'wants to win',$:'wants money',L:'loyal',F:'wants to start'};
function mkPl(g,age,base,pot,tid){const sk={},mx={};ST.forEach(k=>{const v=clamp(Math.round(base+(rnd()-.5)*14),30,97);sk[k]=v;mx[k]=clamp(v+Math.round(rnd()*pot*(age<25?1:age<29?.5:.15)),v,99)});
 const p={id:++R.uid,n:N1[rnd()*N1.length|0]+' '+N2[rnd()*N2.length|0],g,age,sk,mx,tid:tid==null?0:tid,exp:R.season+(rnd()*4|0),inj:0,ss:newSS(),car:[],mood:mkMood(),yt:0,aw:[]};p.sal=salFor(p);return p}
const teamPl=tid=>R.pl.filter(p=>p.tid===tid);
const FB={QB:['WR','RB'],WR:['TE','RB','CB','S'],TE:['WR','OL','RB'],RB:['WR','TE','LB'],OL:['DL','TE'],DL:['OL','LB'],LB:['S','DL'],CB:['S','WR'],S:['CB','LB'],K:['P'],P:['K']};
// src: that team's players at that position, when the caller has them already. Every rating is worked out once per sort.
function depthOrder(tid,g,src){const pl=src||R.pl.filter(p=>p.tid===tid&&p.g==g);
 let a=pl.map(p=>[ovr(p),p]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);
 if(tid===0&&R.depth&&R.depth[g]&&!(R.dAuto&&R.dAuto[g])){const ix=R.depth[g];a=a.slice().sort((x,y)=>{const i=ix.indexOf(x.id),j=ix.indexOf(y.id);return(i<0?999:i)-(j<0?999:j)||ovr(y)-ovr(x)})}
 a=a.filter(p=>!p.inj).concat(a.filter(p=>p.inj));
 if(tid===0&&R.mode=='career'&&R.me){const i=a.findIndex(p=>p.id===R.me);if(i>0&&!a[i].inj)a.unshift(a.splice(i,1)[0])}
 return a}
function lineup(tid){tid=tid==null?0:tid;const by={},used=new Set(),pl=R.pl.filter(p=>p.tid===tid);GR.forEach(g=>by[g]=depthOrder(tid,g,pl.filter(p=>p.g==g)));
 const pick=g=>{let p=by[g].find(q=>!used.has(q.id)&&!q.inj);
  if(!p)for(const h of FB[g]){p=by[h].find(q=>!used.has(q.id)&&!q.inj);if(p)break}
  if(!p)p=pl.find(q=>!used.has(q.id)&&!q.inj)||by[g][0]||pl[0];if(p)used.add(p.id);return p};
 const O=GO.map(pick),D=GD.map(pick);return{O,D,K:by.K.find(q=>!q.inj)||by.K[0]||by.P[0]||O[0],P:by.P.find(q=>!q.inj)||by.P[0]||by.K[0]||O[0]}}
function teamR(tid){const L=lineup(tid),a=[...L.O,...L.D].filter(Boolean);if(!a.length)return 50;return a.reduce((s,p)=>s+ovr(p)*(p.g=='QB'?3:1),0)/(a.length+2)+(tid===0?(R.st.oc+R.st.dc)*.5:0)}
// In the offseason (draft, re-signing, free agency) the payroll that matters is next season's: expiring deals drop off.
const offS=()=>R.stage=='draft'||R.stage=='resign'||R.stage=='fa';
const deadPay=()=>{const s=R.season+(offS()?1:0);return(R.dead||[]).filter(x=>x.exp>=s).reduce((a,x)=>a+x.amt,0)};
function payroll(tid){tid=tid==null?0:tid;const off=offS();return R.pl.reduce((a,p)=>a+(p.tid===tid&&(!off||p.exp>R.season)?p.sal:0),0)+(tid===0?deadPay():0)}
const userR=()=>teamR(0);
// What a player is worth to a team (trades, drafting, signing). Smarter CPUs weigh age, potential and contract properly;
// dumber ones mostly look at the current overall.
function pval(p,iq){iq=iq==null?1:iq;const o=ovr(p),pt=ovr(p,1),age=p.age;
 let smart=age<=24?o*.55+pt*.45:age<=28?o*.8+pt*.2:o-(age-28)*1.6;smart=Math.max(0,smart-44);smart=smart*smart/9*POSV[p.g];
 const yl=Math.max(1,p.exp-R.season+1);smart-=Math.max(-6,(p.sal-salOf(o))*.9)*Math.min(yl,3);
 let naive=Math.max(0,o-44);naive=naive*naive/9;
 return iq*smart+(1-iq)*naive}
function pickVal(pk,iq){const T=R.lg.t[pk.orig]||{w:8,l:8},wp=(T.w+.5*T.t)/Math.max(1,T.w+T.l+T.t)||.5,base=[34,13,5][pk.rd-1]||3,y=pk.s>R.season?.85:1;return base*(1.35-.7*wp)*y*(iq==null?1:.6+.4*iq)}
// How a player feels about signing with a team (Football GM style mood).
function moodFor(p,tid){const T=R.lg.t[tid]||{w:0,l:0,t:0},g=T.w+T.l+T.t,wp=g?(T.w+.5*T.t)/g:.5,prev=R.prevWP&&R.prevWP[tid]!=null?R.prevWP[tid]:wp,w=g>4?wp:(prev+wp)/2;
 let s=.25,why=[];
 if(p.mood.includes('W')){s+=(w-.5)*1.6;if(w<.4)why.push('wants a winner')}
 if(p.mood.includes('L')&&p.tid===tid){s+=.5;why.push('loyal')}
 if(p.mood.includes('F')){const rank=depthOrder(tid,p.g).filter(q=>q.id!==p.id&&ovr(q)>ovr(p)).length;if(rank>=NEED[p.g]){s-=.5;why.push('wants to start')}else s+=.2}
 if(p.mood.includes('$'))s-=.1;
 if(p.tid===tid&&p.yt>=3)s+=.15;
 return{ok:s>-.15,s,why}}
function askFor(p,tid,yrs){const m=moodFor(p,tid),base=salFor(p)*(p.mood.includes('$')?1.15:1)*(m.s<0?1.15:1)*(p.tid===tid&&p.mood.includes('L')?.92:1);
 const pref=p.age<27?4:p.age<31?3:1,adj=1+.025*Math.abs((yrs||pref)-pref);return Math.max(MINSAL,Math.round(base*adj*10)/10)}

// ---------- league ----------
// weeks of 16 games. Teams i>>2 are a division: you play your 3 division rivals twice (6 games) and everyone else at most once.
function mkSched(n=17){const mix=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
 const D=mix([...Array(8).keys()]).map(d=>mix([0,1,2,3].map(j=>d*4+j)));
 const inDiv=[[0,1,2,3],[0,2,1,3],[0,3,1,2]].map(([a,b,c,d])=>D.flatMap(t=>[[t[a],t[b]],[t[c],t[d]]]));
 // other games: pair off the divisions 7 different ways (a round robin of the 8), and 4 ways to match up the two paired ones
 const out=[];for(let r=0;r<7;r++){const P=[[7,r]];for(let k=1;k<4;k++)P.push([(r+k)%7,(r+7-k)%7]);for(let s=0;s<4;s++)out.push(P.flatMap(([x,y])=>D[x].map((t,i)=>[t,D[y][(i+s)%4]])))}
 const W=inDiv.concat(inDiv,mix(out).slice(0,Math.max(0,n-6)));
 // random week order, but never the same division matchup two weeks running
 for(let k=0;k<200;k++){mix(W);if(!W.some((w,i)=>i&&w===W[i-1]))break}
 return W.slice(0,n).map(w=>mix(w.map(m=>m.slice())))}
function mkLeague(){const t=[];for(let i=0;i<32;i++)t.push({n:i?CITIES[i-1]+' '+MASC[i*7%16]:'Home Hawks',c:i>>4,d:i>>2&3,r:Math.round(56+rnd()*20),w:0,l:0,t:0,k:rnd(),pf:0,pa:0});return{wk:0,t,sched:mkSched(),po:null}}
function genTeam(tid,r){GR.forEach(g=>{for(let i=0;i<DEPTH[g];i++){const st=i<NEED[g],p=mkPl(g,22+(rnd()*11|0),st?r-3+rnd()*7:r-13+rnd()*8,st?12:16,tid);p.exp=R.season+(rnd()*4|0);p.yt=rnd()*4|0;R.pl.push(p)}});
 let pay=payroll(tid);if(pay>R.cap*.95){const f=R.cap*.92/pay;R.pl.forEach(p=>{if(p.tid===tid)p.sal=Math.max(MINSAL,Math.round(p.sal*f*10)/10)})}}
function mkPicks(s){R.picks=R.picks||[];for(let rd=1;rd<=3;rd++)for(let t=0;t<32;t++)if(!R.picks.some(k=>k.s==s&&k.rd==rd&&k.orig==t))R.picks.push({s,rd,orig:t,own:t})}
function newFranchise(){R={ver:SAVE_VER,uid:0,pts:3,st:{oc:0,dc:0,sc:0},season:1,pl:[],cap:220,lg:null,stage:null,diff:1,qlen:2,ql2:1,depth:{},dAuto:{},dead:[],awards:[],picks:[],news:[],prevWP:{}};
 R.lg=mkLeague();GR.forEach(g=>{for(let i=0;i<DEPTH[g];i++)R.pl.push(mkPl(g,22+(rnd()*10|0),i<NEED[g]?66+rnd()*8:54+rnd()*8,i<NEED[g]?14:8,0))});
 R.cap=Math.max(220,Math.ceil(payroll(0)+12));for(let t=1;t<32;t++)genTeam(t,R.lg.t[t].r);
 R.lg.t.forEach((t,i)=>t.r=Math.round(teamR(i)));mkPicks(1);mkPicks(2);save()}
// Bring an older save up to date without losing anything.
function migrate(){const v=R.ver||3;if(v>=SAVE_VER)return;
 if(R.q&&R.q.length){R.q.forEach(p=>{p.yrs=1;R.pl.push(p)})}
 R.pl.forEach(p=>{p.tid=0;p.exp=R.season+Math.max(1,p.yrs||1)-1;delete p.yrs;p.inj=0;p.ss=newSS();p.car=[];p.mood=mkMood();p.yt=1;p.aw=[]});
 R.st=R.st||{oc:0,dc:0};R.st.sc=R.st.sc||0;R.diff=1;R.qlen=2;R.ql2=1;R.depth={};R.dAuto={};R.dead=[];R.awards=[];R.news=[];R.prevWP={};R.picks=[];
 R.lg.t.forEach(t=>{t.pf=t.pf||0;t.pa=t.pa||0});for(let t=1;t<32;t++)genTeam(t,R.lg.t[t].r||66);
 mkPicks(R.season);mkPicks(R.season+1);
 if(R.stage=='resign'||R.stage=='draft'){R.aged=1;R.stage='draft';R.dr=null}else R.stage=null;delete R.q;R.ver=SAVE_VER}
R=loadSave();
if(!R){newFranchise();R.mode=MODE;save()}else{R.mode=R.mode||MODE;migrate();
 ['depth','dAuto'].forEach(k=>R[k]=R[k]||{});R.dead=R.dead||[];R.awards=R.awards||[];R.picks=R.picks||[];R.news=R.news||[];R.prevWP=R.prevWP||{};if(R.diff==null)R.diff=1;if(!R.qlen)R.qlen=2;if(!R.ql2){R.ql2=1;if(R.qlen==4)R.qlen=2}R.st.sc=R.st.sc||0;
 GR.forEach(g=>{while(R.pl.filter(p=>p.tid===0&&p.g==g).length<NEED[g]){const p=mkPl(g,26,60,6,0);p.sal=MINSAL;p.exp=R.season;R.pl.push(p)}});save()}
