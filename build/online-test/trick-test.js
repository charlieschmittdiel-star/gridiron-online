// Online test: a trick play works once. After a side's first one of the game the defense is ready for all of them.
// Not part of the game download.
//
//   node build/online-test/trick-test.js               (from the repo root, after npm install in build/online-test; about half a minute)
//   ... --list (every play of Player 1)
//   ... --n 120 (more plays)   --src (the .js files instead of the built bundle)
//
// Player 1 and Player 2 run every trick play by the same simple rules, as the first one of the game and as the third.
// (A flag before the snap is no play, so it does not count as a trick play either.)
const {setup,arg}=require('./lib.js'),fs=require('fs'),path=require('path');
const N=+arg('--n',50),ROOT=path.resolve(__dirname,'..','..'),SRC=process.argv.includes('--src');
(async()=>{const T=await setup(),{check}=T,c0=await T.open('sim',{goName:'Hosty'}),br=c0.context().browser();await c0.context().close();
 const js=SRC&&"'use strict';\n"+[...fs.readFileSync(path.join(ROOT,'index.src.html'),'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(ROOT,m[1]),'utf8').trimEnd()+'\n;').join('\n');
 const page=async()=>{const h=await(await br.newContext({serviceWorkers:'block'})).newPage();h.on('pageerror',e=>T.errs.push(e.message));h.on('console',m=>{if(m.type()=='error'&&!/ERR_|Failed to load/.test(m.text()))T.errs.push(m.text().slice(0,300))});
  await h.route(u=>!u.hostname.startsWith('127.'),r=>r.abort());if(SRC)await h.route(u=>u.pathname=='/index.bundle.js',r=>r.fulfill({contentType:'text/javascript',body:js}));
  await h.addInitScript(()=>{localStorage.setItem('goName','Hosty');let S=77;Math.random=()=>{S=(S+0x6D2B79F5)|0;let t=Math.imul(S^S>>>15,1|S);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
  await h.goto(T.PAGE);await h.waitForTimeout(1500);
  await h.evaluate(()=>{
   window.requestAnimationFrame=()=>0;window.SIM=1e6;performance.now=()=>SIM;playNext();$('modal').hidden=true;
   GOL.role='host';GOL.name='Hosty';netSend=()=>{};NET.role='host';GOL.guests.set('bot',{name:'Bot',base:null,cast:1});gp2Set('bot');
   // the same men on both teams, so that only the side is different
   {const o=G.opp.i,by=t=>{const m={};R.pl.filter(p=>p.tid===t).forEach(p=>(m[p.pos]=m[p.pos]||[]).push(p));return m},a=by(0),b=by(o);for(const k in b)b[k].forEach((p,i)=>{const q=a[k]&&a[k][Math.min(i,a[k].length-1)];if(q)for(const f in q)if(!['id','n','ln','fn','tid','num','no'].includes(f))p[f]=JSON.parse(JSON.stringify(q[f]))})}
   const DT=1/60;let HS=[0,0,0];inp=()=>HS;ui=()=>{};puff=()=>{};sfx=()=>{};xConf=()=>{};
   // one play: s 0 is Player 1's offense, 1 Player 2's; n is how many trick plays that side has run
   window.tp=(seed,s,play,def,n)=>{rndSeed(seed);const los=s?75:45,d=s?-1:1;
    Object.assign(G,{live:1,phase:'pre',ch:null,two:0,q:2,clk:500,sc:[7,7],poss:s?'C':'U',dir:d,los,nl:los,down:1,ytg:10,run:false,stm:{},mom:0,slow:0,adj:null,adjC:null,hurry:0,wk:null,drv:0,dPoss:null,fake:null,otd:null,dtd:null,cdt:null,cot:null,stc:null,wx:'clear',wind:null,clutch:null,hot:null,home:'N',st4:null,stPre:null,form:null,dsg:null,lp:null,ldp:null,tempo:null,trkN:s?[0,n]:[n,0]});
    delete G.paused;GV.pv=null;GV.g=null;cd=null;R.pl.forEach(p=>{p.inj=0});setup();$('modal').hidden=true;
    if(s){gvMsg({t:'play',n:play});applyDef(def)}else{applyPlay(play);gvMsg({t:'play',n:def})}
    G.phase='pre';G.ch=null;P.rtGo=1;P.ranoff=1;G.run=false;GP2.x=GP2.y=0;HS=[0,0,0];rndSeed(seed*7+3);if(s)gvSnap();else snap();
    const O=P.off.slice(),D=P.def.slice(),poss=G.poss;let threw=0,ready=0,loose=0;const tt=1.6+seed%5*.25,f0=P.pf||{};
    for(let f=0;f<900&&(G.phase=='play'||G.phase=='motion')&&!P.over;f++){SIM+=DT*1000;GP2.t=SIM;HS=[0,0,0];GP2.x=GP2.y=0;const b=P.b;
     if(G.phase=='play'){if(b.st=='loose')loose=1;
      if(b.st=='carry'&&O.includes(b.c)){const r=b.c,near=D.filter(p=>!p.fall&&(p.x-r.x)*d>-1).sort((a,c)=>dist(a,r)-dist(c,r))[0],y=near&&dist(near,r)<7?Math.sign(r.y-near.y)*(s?-1:1)*.8:0;if(s){GP2.x=1;GP2.y=y}else HS=[1,y,1]}   // (up the field, away from the nearest man)
      const trick=!(f0.flea||f0.hbp||f0.wrp)||P.fleaDone||P.hbDone||P.wrpDone;
      if(b.st=='qb'&&!P.run&&trick){ready+=DT;if(!threw&&P.t>tt&&ready>.35){threw=1;
       // (a hook and lateral goes to the hook man, the others to whoever is most open down the field)
       const op=r=>Math.min(9,...D.map(p=>dist(p,r)))+(f0.hkl?0:Math.min(20,Math.max(0,(r.x-P.L)*d))*.15),r=f0.hkl?O[f0.hkl[0]]:O.slice(1,6).filter(r=>r!==P.off[0]&&!r.fall).sort((a,c)=>op(c)-op(a))[0],x=r.x+r.vx*.9,y=r.y+r.vy*.9;
       if(s)gvMsg({t:'throw',x:Math.max(1,Math.min(119,120-x)),y:Math.max(1,Math.min(52,53-y))});else throwAt(x,Math.max(1,Math.min(52,y)))}}}
     gameTick(DT)}
    const lost=/INTERCEPT|FUMBLE|DOWNS|recover/i.test(G.msg)&&G.next=='flip'||G.poss!=poss;
    return{loose,ran:P.t>0,y:lost?0:Math.max(-15,Math.min(65,(G.nl-los)*d)),lost,td:/TOUCHDOWN/.test(G.msg),n:G.trkN&&G.trkN[s],info:[play,def,n,Math.round((G.nl-los)*d),'fired',+!!(P.fleaDone||P.hbDone||P.hklDone||P.wrpDone||P.revDone),'loose',loose,G.msg,'t',P.t.toFixed(1)].join(' ')}}});return h};
 const TR=['Flea Flicker','HB Pass','Reverse','Double Pass','Hook and Lateral'],DF=['Cover 2 Zone','Cover 3','Cover 4','Man Free','Cover 1'],BASE=['Curls','Slants','Inside Zone','Outside Run'];
 const res=(await Promise.all([...TR,'normal plays'].map(async t=>{const h=await page();return h.evaluate(([t,N,DF,BASE])=>{const o={t};
  for(const n of t=='normal plays'?[0]:[0,2])for(const s of[0,1]){let y=0,l=0,big=0,cnt=1,lo=0;for(let i=0;i<N;i++){const r=tp(4000+i,s,t=='normal plays'?BASE[i%4]:t,DF[i%5],n);y+=r.y;if(r.lost)l++;lo+=r.loose;if(r.y>=20||r.td)big++;if(r.n!==n+1&&r.ran)cnt=0;if(!s)(o.log=o.log||[]).push(r.info)}o[n+'_'+s]={y:y/N,l:l/N*100,big:big/N*100,lo:lo/N*100,cnt}}return o},[t,N,DF,BASE])})));
 const f=q=>q?`${q.y.toFixed(1).padStart(5)} yds ${q.big.toFixed(0).padStart(3)}% big ${q.lo.toFixed(0).padStart(3)}% fumbled`:'';console.log('  '+''.padEnd(18)+['first, Player 1','first, Player 2','third, Player 1','third, Player 2'].map(x=>x.padEnd(33)).join(''));
 for(const o of res)console.log('  '+o.t.padEnd(18)+['0_0','0_1','2_0','2_1'].map(k=>f(o[k]).padEnd(33)).join(''));
 if(process.argv.includes('--list'))res.forEach(o=>o.log.forEach(l=>console.log('#',l)));
 const tr=res.filter(o=>o['2_0']),av=(k,v)=>tr.reduce((a,o)=>a+o[k][v],0)/tr.length;
 for(const s of[0,1]){const a=av('0_'+s,'y'),b=av('2_'+s,'y'),la=av('0_'+s,'lo'),lb=av('2_'+s,'lo');
  check(b<a*.4&&b<2.5,`Player ${s+1}: after the first one, trick plays gain far less`,`${a.toFixed(1)} yards, then ${b.toFixed(1)}`);
  check(lb>la*2,`Player ${s+1}: and the exchange is fumbled more often`,`${la.toFixed(0)}%, then ${lb.toFixed(0)}%`);
  check(tr.every(o=>o['0_'+s].cnt&&o['2_'+s].cnt),`Player ${s+1}: every trick play counts, for their own side`)}
 check(Math.abs(av('2_0','y')-av('2_1','y'))<2,'it is the same for both players');
 await T.done()})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
