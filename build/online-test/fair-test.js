// Online test: neither player has an advantage. Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/fair-test.js                  (football, from the repo root)
//   node build/online-test/fair-test.js --game hoops     (or soccer)
//   ... --n 300                                          (more plays)   --list  (show the plays that differ)
//
// The idea: the same situation is played twice on the host, with the same players and the same random numbers: once with
// Player 1 on the ball and once with Player 2 (the league swapped, the field turned around). If the game treats both the
// same, both plays come out the same, step by step.
//
// Football: plays (a man on each side who runs, pumps, throws and chases by the same simple rules), kickoffs, punts and
// field goals. A few may differ by rounding (a tie between two directions, or who of two blockers takes which lane). Then, with a real Player 2 connected:
// halftime and the game plan are picked by both, a friendly starts with a coin toss, and no coaches count in it.
// Basketball and soccer: a run at the basket or goal must be step by step the same until the ball first leaves the hands
// or feet (after that, random directions don't turn around with the court). In soccer a few runs differ by some
// centimetres: in a crowd, a man steps around another one to a fixed side of the pitch.
const {setup,arg}=require('./lib.js');
const GAME=arg('--game','football'),N=+arg('--n',GAME=='football'?100:24),LIST=process.argv.includes('--list');

async function football(T,h){const {check}=T;
 await h.evaluate(()=>{
  window.requestAnimationFrame=()=>0;window.SIM=1e6;performance.now=()=>SIM;   // the test drives the game
  playNext();$('modal').hidden=true;
  GOL.role='host';GOL.name='Hosty';window.SENT=[];netSend=m=>SENT.push(m);NET.role='host';GOL.guests.set('bot',{name:'Bot',base:null,cast:1});gp2Set('bot');
  const DT=1/60,ui0=ui;let HS=[0,0,0],lg=null;inp=()=>HS;ui=()=>{};puff=()=>{};sfx=()=>{};xConf=()=>{};   // (no drawing: it uses random numbers too)
  const relabel=()=>{gvSwap();gvFlip();const t=LU;LU=LUc;LUc=t},swap=()=>{if(lg){relabel();gvUndo(lg);lg=null}else{lg=[];gvLeague(lg);relabel()}};
  const own=(s,q)=>s?[120-q.x,53-q.y,-(q.vx||0),-(q.vy||0)]:[q.x,q.y,q.vx||0,q.vy||0];   // as that side sees it
  const start=(seed,play,def)=>{
   if(lg)swap();rndSeed(seed);Object.assign(G,{live:1,phase:'pre',ch:null,two:0,q:2,clk:500,sc:[7,7],poss:'U',dir:1,los:45,nl:45,down:1,ytg:10,run:false,stm:{},mom:0,slow:0,adj:null,adjC:null,hurry:0,wk:null,drv:0,dPoss:null,fake:null,
    otd:null,dtd:null,cdt:null,cot:null,stc:null,wx:'clear',wind:null,clutch:null,hot:null,home:'N',st4:null,stPre:null,form:null,dsg:null,lp:null,ldp:null,tempo:null,koOK:0,stKO:0,k3r:null,kcNow:null});
   delete G.paused;GV.pv=null;GV.g=null;cd=null;R.pl.forEach(p=>{p.inj=0});
   setup();$('modal').hidden=true;if(play){applyPlay(play);gvMsg({t:'play',n:def})}G.phase='pre';G.ch=null;P.rtGo=1;P.ranoff=1;G.run=false;
   P.off.concat(P.def).forEach((p,i)=>{p.y+=(i%2?.0131:-.0173)*(1+i%5)*(play?1:0)});cd=P.def[5];gvPv().cd=P.def[5]};   // (no two men exactly level)
  // both men, for one frame: a runs with the ball (or stands), b chases
  const go=(s,o,d)=>{if(s){GP2.x=o[0];GP2.y=o[1];HS=[-d[0],-d[1],d[0]||d[1]?1:0]}else{HS=[o[0],o[1],o[0]||o[1]?1:0];GP2.x=-d[0];GP2.y=-d[1]}GP2.t=SIM;SIM+=DT*1000;gameTick(DT)};
  const same=(a,b)=>a.length==b.length&&a.every((x,i)=>x.st==b[i].st&&x.m.every((q,j)=>Math.abs(q[0]-b[i].m[j][0])<1e-3&&Math.abs(q[1]-b[i].m[j][1])<1e-3));
  const end=(s,L)=>{const r={L,nl:s?120-G.nl:G.nl,sc:s?[G.sc[1],G.sc[0]]:G.sc.slice(),ball:s?gvSide(G.poss):G.poss,msg:G.msg};G.phase='pre';G.ch=null;return r};
  window.fairPlay=(seed,play,def,m)=>{const run=s=>{
   start(seed,play,def);if(s)swap();rndSeed(seed*7+3);GP2.x=GP2.y=0;GP2.t=SIM;HS=[0,0,0];if(s)gvSnap();else snap();
   const O=P.off.slice(),D=P.def.slice(),L=[];let threw=0,pumped=0;
   for(let f=0;f<840&&(G.phase=='play'||G.phase=='motion');f++){let o=[0,0],d=[0,0];const b=P.b;
    if(G.phase=='play'){
     if(b.st=='carry'&&O.includes(b.c))o=[1,0];
     if(b.st=='qb'&&!P.run){
      if(m.pump&&!pumped&&P.t>1.2){pumped=1;if(s)gvMsg({t:'key',k:'pump'});else pump()}
      if(!threw&&P.t>m.tt){let best=null,bs=-1;O.slice(1,6).forEach(r=>{if(r.gone||r.fall)return;const e=Math.min(...D.map(q=>dist(q,r)));if(e>bs){bs=e;best=r}});
       if(best){threw=1;const c=own(s,best),x=c[0]+c[2]*.8,y=Math.min(52,Math.max(1,c[1]+c[3]*.8));if(s)gvMsg({t:'throw',x,y});else throwAt(x,y)}}}
     if(m.steer){const q=own(s,D[5]),t=own(s,b),l=Math.hypot(t[0]-q[0],t[1]-q[1])||1;d=[(t[0]-q[0])/l,(t[1]-q[1])/l]}}
    go(s,o,d);L.push({st:P.b.st+G.phase,m:O.concat(D).map(q=>own(s,q))})}
   return end(s,L)};
   const a=run(0),b=run(1);if(lg)swap();return{same:same(a.L,b.L)&&Math.abs(a.nl-b.nl)<1e-3,y:[a.nl-45,b.nl-45],msg:[a.msg,b.msg],flag:/FLAG/.test(a.msg+b.msg),keep:a.ball=='U'&&b.ball=='U'}};
  // kicks: k = ko (they return it), punt (they return it), fg. The kick meter stops at the same place for both.
  window.fairKick=(seed,k)=>{const run=s=>{
   start(seed);if(k=='fg')G.los=G.nl=84+seed%8,setup();if(s)swap();rndSeed(seed*7+3);GP2.x=GP2.y=0;GP2.t=SIM;HS=[0,0,0];
   const kr=krSetup;krSetup=(...a)=>{rndSeed(seed*5+1);return kr(...a)};   // (lining up before it takes a different number of random numbers)
   if(k=='ko')startKick('ko',s?'U':'C');   // (the side with the ball in fairPlay returns it here)
   else{const f=()=>k=='fg'?doFG():doPunt();if(s){gvAs(f);gvSnap()}else{f();snap()}const q=P.kk,a=(seed%7-3)*.13;q.pow=.55+seed%9*.05;q.acc=a;q.st='snap';q.t=0;rndSeed(seed*5+1)}
   for(let f=0;f<1500&&(G.phase=='play'||G.phase=='kick');f++){const c=P.b.st=='carry'?P.b.c:null,me=c&&(c.t=='C')==!!s;go(s,me?[1,0]:[0,0],c&&!me?[-1,0]:[0,0])}
   krSetup=kr;
   return end(s,[])};
   const a=run(0),b=run(1);if(lg)swap();return{same:Math.abs(a.nl-b.nl)<1&&''+a.sc==''+b.sc,nl:[a.nl,b.nl],sc:[a.sc,b.sc],msg:[a.msg,b.msg]}};
  window.fairDone=()=>{if(lg)swap();ui=ui0}});
 const plays=await h.evaluate(()=>Object.keys(allP())),defs=await h.evaluate(()=>Object.keys(DALL()));
 let same=0,n=0;const y=[0,0];
 for(let k=0;k<N;k++){const pl=plays[k*7%plays.length],df=defs[k*5%defs.length],r=await h.evaluate(a=>fairPlay(...a),[1000+k,pl,df,{pump:k%4==1,steer:k%3==2,tt:1.6+k%5*.35}]);
  if(r.same)same++;else if(LIST)console.log(`      ${pl} vs ${df}: ${r.y.map(v=>v.toFixed(1))} ${r.msg.join(' | ')}`);if(!r.flag&&r.keep){n++;y[0]+=r.y[0];y[1]+=r.y[1]}}
 const a=y.map(v=>v/n);
 check(same>=N*.85,'the same play comes out the same whoever has the ball',`${same} of ${N}`);
 check(Math.abs(a[0]-a[1])<1,'both gain the same per play',`Player 1 ${a[0].toFixed(2)} yards, Player 2 ${a[1].toFixed(2)}`);
 for(const [k,w] of [['ko','kickoff returns'],['punt','punts and their returns'],['fg','field goals']]){let ok=0;const M=24,z=[0,0];
  for(let i=0;i<M;i++){const r=await h.evaluate(a=>fairKick(...a),[3000+i,k]);z[0]+=r.nl[0]/M;z[1]+=r.nl[1]/M;if(r.same)ok++;else if(LIST)console.log(`      ${k}: ${r.nl.map(v=>v.toFixed(1))} ${r.sc.join(' / ')} ${r.msg.join(' | ')}`)}
  check(ok>=M*.7&&Math.abs(z[0]-z[1])<2,w+' come out the same for both',`${ok} of ${M} within a yard, on average at ${z.map(v=>v.toFixed(1)).join(' and ')}`)}
 await h.evaluate(()=>fairDone())}

// what is asked between plays, with a real Player 2
async function between(T){const {check}=T;
 const h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(600);await T.connect(h,g);
 await g.click('#gp2j');await g.waitForFunction(()=>document.body.classList.contains('golp2'),null,{timeout:5000}).catch(()=>{});
 for(let i=0;i<8&&await h.evaluate(()=>!$('modal').hidden);i++){await T.popup(h);await h.waitForTimeout(200)}
 // halftime: both pick, and the game waits for both
 const half=async()=>{await h.evaluate(()=>{G.ch=null;G.penQ=null;G.q=2;G.clk=0;G.phase='post';G.adj=G.adjC=null;quarterOver()});
  await g.waitForFunction(()=>!$('modal').hidden&&$('modal').querySelector('[data-gvh]'),null,{timeout:4000}).catch(()=>{})};
 await half();
 const up=await Promise.all([h,g].map(p=>p.evaluate(()=>$('modal').hidden?0:$('modal').querySelectorAll('button.big').length)));
 check(up[0]==3&&up[1]==3,'at halftime both pick an adjustment, each on their own screen',up.join(' and ')+' choices');
 await h.evaluate(()=>$('modal').querySelector('button.big').click());await h.waitForTimeout(400);
 const wait=await h.evaluate(async()=>{const c=G.clk,t=P.t;await new Promise(r=>setTimeout(r,300));return{half:!!GV.half,still:G.clk===c&&P.t===t,adj:G.adj,adjC:G.adjC}});
 check(wait.half&&wait.still&&wait.adj&&!wait.adjC,'the game waits until Player 2 has picked too',JSON.stringify(wait));
 await g.evaluate(()=>$('modal').querySelectorAll('button.big')[2].click());await h.waitForFunction(()=>!GV.half,null,{timeout:3000}).catch(()=>{});
 const got=await h.evaluate(()=>({k:G.adjC,want:Object.keys(ADJ)[2]}));check(got.k==got.want&&await g.evaluate(()=>$('modal').hidden),"Player 2's own pick counts",got.k);
 const aud=await h.evaluate(()=>[G.aud,gvPv().G.aud]);check(aud[0]===aud[1],'both have the same number of audibles',aud.join(' and '));
 // a friendly: a coin toss, no coaches
 const f=await h.evaluate(()=>{const c={U:0,C:0},st=R.st.oc,cs=R.cst;R.st.oc=0;let o0=null,o1=null;
  for(let i=0;i<40;i++){G.live=0;glbStart(1);c[G.recv]++}
  const o=()=>{G.ch=null;G.phase='pre';G.poss='U';G.dir=1;setup();return P.off.map(p=>p.o).join()};o0=o();R.st.oc=5;o1=o();R.st.oc=st;R.cst=cs;G.live=0;G.olf=0;G.phase='over';return{c,same:o0==o1}});
 check(f.c.U>5&&f.c.C>5,'a coin toss decides who gets the ball first in a friendly',`Player 1 ${f.c.U}, Player 2 ${f.c.C} of 40`);
 check(f.same,"the host's own coaches don't count in a friendly")}

async function court(T,h){const {check}=T,hoops=GAME=='hoops';
 await h.evaluate(([hoops])=>{
  window.requestAnimationFrame=()=>0;window.SIM=1e6;performance.now=()=>SIM;if(!R){startUI();newLeagueGo()}
  if(!hoops)OPT.kopass=0;   // (no waiting at the kick-off here)
  GOL.role='host';GOL.name='Hosty';netSend=()=>{};NET.role='host';GOL.guests.set('bot',{name:'Bot',base:null,cast:1});gp2Set('bot');
  const B=3,W=CVG.W,H=CVG.H;let S=1,sw=0,down;const seed=n=>{S=n>>>0};
  window.RND=()=>{S=(S+0x6D2B79F5)|0;let t=Math.imul(S^S>>>15,1|S);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const f=t=>t===0?B:t===B?0:t,ex=a=>{if(a){const x=a[0];a[0]=a[B];a[B]=x}},swap=()=>{R.pl.forEach(p=>{p.tid=f(p.tid)});ex(R.t);ex(R.rot);ex(R.lu);sw^=1};
  const key=(s,c,d)=>{if(!!down[s][c]===!!d)return;down[s][c]=d;if(s)cvHostMsg({t:'k',c,d});else{KEYS[c]=d;hKey(c,!!d)}};
  const stick=(s,x,y)=>{const l=Math.hypot(x,y)||1,q=v=>v/l>.38?1:v/l<-.38?-1:0;x=q(x);y=q(y);if(s){GP2.x=x;GP2.y=hoops?-y:y;GP2.t=SIM}else{key(0,'KeyD',x>0?1:0);key(0,'KeyA',x<0?1:0);key(0,'KeyS',y>0?1:0);key(0,'KeyW',y<0?1:0)}};
  // soccer: turned around. Basketball: a mirror (the plays' spots are the same side of the court for both teams)
  const own=(s,e)=>s?[W-e.x,hoops?e.y:H-e.y]:[e.x,e.y];
  const run=(n,s,F)=>{if(sw!=s)swap();if(R.staff)for(const k of['off','def'])if(R.staff[k])R.staff[k].r=95;   // (a great staff for the host: must not count)
   for(const c in KEYS)KEYS[c]=0;down=[{},{}];GP2.x=GP2.y=0;SIM=1e6;GP2.t=SIM;seed(n);newGame(s?B:0,s?0:B,{qlen:4});G.diff=R.diff;$('gamewrap').hidden=false;$('ui').hidden=true;closeModal();G.live=1;G.intro=0;G.paused=false;
   const X=G.ent.filter(e=>e.t===s),Y=G.ent.filter(e=>e.t!==s);G.ent=X.concat(Y);seed(n*31+7);gameTick();
   if(hoops){G.dead=null;G.ent.forEach((e,i)=>{const t=i<5?0:1,j=i%5,x=t?55+j*3:41-j*2.7;e.x=s?W-x:x;e.y=6+j*9.3+(t?1.1:0);e.vx=e.vy=0;e.fa=e.t?Math.PI:0});G.b.x=s?W-41:41;giveBall(s,'top')}
   else{if(s)G.ent.forEach(e=>{e.hy=1-e.hy});G.b.own=null;kickoff(s);for(let i=0;i<200&&G.phase!='live';i++){SIM+=1000/60;gameTick();hStep(1/60)}
    // open play: a striker with the ball in midfield, everyone else in a grid
    const c=X.filter(e=>e.pos!='GK').pop();[X,Y].forEach((T,t)=>T.forEach((e,j)=>{const gk=e.pos=='GK',x=e===c?44:t?gk?W-3:54+j*3.1:gk?3:22+j*2.3,y=e===c||gk?H/2:5+j*5.7+(t?1.3:0);e.x=s?W-x:x;e.y=s?H-y:y;e.vx=e.vy=0;e.fa=e.t?Math.PI:0;for(const k in e.cd)e.cd[k]=0}));
    G.b.vx=G.b.vy=G.b.vz=0;G.b.kind=G.b.to=G.b.from=null;G.b.own=c;G.b.x=c.x;G.b.y=c.y;cvIn(s,()=>{G.ctl=c});cvIn(1-s,()=>{G.ctl=null;autoSwitch(9)})}
   seed(n*77+3);window.MIR=s&&hoops?-.9:.9;const all=G.ent.slice().sort((a,b)=>a.p.id-b.p.id),L=[],C=[],M=[];let who=null,t=0;
   for(let i=0;i<F;i++){SIM+=1000/60;t+=1/60;G.rp=null;gameTick();const b=G.b,o=hoops?b.st=='held'&&b.h:b.own;
    // the ball carrier heads for the goal, the other man for the ball
    [s,1-s].forEach(k=>{const c=k?G.ctl2:G.ctl;if(!c||G.phase!='live')return stick(k,0,0);const[cx,cy]=own(k,c),d=(k?-1:1)*G.dir[k];if(o===c)return stick(k,(hoops?hoopX(d):d>0?W:0)-cx,H/2-cy);const[x,y]=own(k,b);Math.hypot(x-cx,y-cy)>2.5?stick(k,x-cx,y-cy):stick(k,0,0)});
    hStep(1/60);meterStep(1/60);if(G.ev)G.ev.length=0;
    if(who==null&&G.phase=='live')who=all.indexOf(s?G.ctl:G.ctl2);   // the first defender the other person gets
    const st=G.b.st||G.b.kind||'own';if(G.paused||(!hoops&&G.phase!='live')||G.phase=='live'&&(hoops?['shot','loose','inb','pass'].includes(st):!G.b.own))break;   // from here on random directions
    if(o){const q=own(s,o),g=(s?-1:1)*G.dir[s]>0?hoops?hoopX(1):W:hoops?hoopX(-1):0;if(Math.hypot(q[0]-g,q[1]-H/2)<5)break}   // (he is there: nowhere to run to)
    L.push(all.map(e=>own(s,e)));C.push(own(s,o||b));M.push(G.phase+' '+st+' '+(G.msg||''))}
   return{L,C,M,who,iq:[IQ(0),IQ(1)]}};
  window.fair=(n,F)=>{const a=run(n,0,F),b=run(n,1,F);if(sw)swap();const m=Math.min(a.L.length,b.L.length);let d=0,at=null;for(let i=0;i<m;i++)a.L[i].forEach((q,j)=>{d=Math.max(d,Math.abs(q[0]-b.L[i][j][0]),Math.abs(q[1]-b.L[i][j][1]));if(d>1e-3&&!at)at=[i,j,q.map(v=>+v.toFixed(3)),b.L[i][j].map(v=>+v.toFixed(3)),a.C[i].map(v=>+v.toFixed(2)),a.M[i],b.M[i]]});
   return{at,ok:a.L.length==b.L.length&&d<1e-3,n:[a.L.length,b.L.length],d,who:a.who===b.who,iq:a.iq}}},[hoops]);
 let ok=0,who=0,len=0,iq;for(let k=0;k<N;k++){const r=await h.evaluate(k=>fair(1000+k,900),k);if(r.ok)ok++;else if(LIST)console.log('      '+JSON.stringify(r));if(r.who)who++;len+=r.n[0]/60;iq=r.iq}
 check(ok>=N*(hoops?.9:.7),'the same start plays out the same whoever has the ball',`${ok} of ${N}, ${(len/N).toFixed(1)} s of play each`);
 check(who==N,'both start on defense with the same man',`${who} of ${N}`);
 check(iq[0]===iq[1],"both teams' computer players are equally smart",iq.join(' and '))}

(async()=>{const T=await setup();console.log(GAME+':');
 if(GAME=='football'){const c=await T.open('sim',{goName:'Hosty'});await Promise.all([football(T,c),between(T)])}
 else{T.PAGE=T.PAGE.replace('football.html',GAME+'.html');
  // (these games keep Math.random when they load: the test puts its own numbers in first)
  // and a right-handed dribbler is a left-handed one in a mirror: the hand goes with it (MIR)
  const c0=await T.open('sim',{goName:'Hosty'}),c=await(await c0.context().browser().newContext({serviceWorkers:'block'})).newPage();await c0.context().close();
  c.on('pageerror',e=>T.errs.push(e.message));await c.route(u=>!u.hostname.startsWith('127.'),r=>r.abort());
  await c.addInitScript(()=>{localStorage.setItem('goName','Hosty');const o=Math.random;Math.random=()=>window.RND?RND():o()});
  await c.route(u=>u.pathname.endsWith('/hoops/index.bundle.js'),async r=>{const q=await r.fetch(),t=await q.text(),n=t.replace(/fa\+\.9\)/g,'fa+(window.MIR||.9))');if(n===t)console.log('  (the dribbling hand was not found)');r.fulfill({response:q,body:n})});
  await c.goto(T.PAGE);await c.waitForTimeout(1500);await court(T,c)}
 await T.done()})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
