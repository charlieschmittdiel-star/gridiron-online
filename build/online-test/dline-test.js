// Online test: steering a defensive lineman is worth it, but not a sack every time. Not part of the game download.
//
//   cd build/online-test && npm install     (once)
//   node build/online-test/dline-test.js               (from the repo root, about half a minute)
//   ... --n 150  (more plays per row)   --only mash,edge  (some of the rows)   --src  (the .js files instead of the bundle: no build needed)
//
// Player 1 is on defense against a real Player 2 seat, on the host, with the game's clock driven by the test. Every row is one way
// to play a lineman; the first one (ai) steers nobody. "holds" is a quarterback who never throws: how long until he is
// reached. "throws" is one who gets rid of it after 2.2 to 3.2 seconds, or sooner when a free rusher is close.
const {setup,arg}=require('./lib.js'),fs=require('fs'),path=require('path');
const N=+arg('--n',60),ROOT=path.resolve(__dirname,'..','..'),SRC=process.argv.includes('--src');
const ROWS={ai:'nobody steered',straight:'end, stick at the QB',mash:'end, a move each time it is ready',edge:'end, around the edge',dt:'tackle, a move each time it is ready',hop:'switches to the freest lineman, with moves'};
(async()=>{const T=await setup(),{check}=T,only=arg('--only','');
 const names=Object.keys(ROWS).filter(k=>!only||only.split(',').includes(k));
 // every row gets the same league (and no service worker: it would hand out the built game with --src)
 const c0=await T.open('sim',{goName:'Hosty'}),br=c0.context().browser();await c0.context().close();
 const js=SRC&&"'use strict';\n"+[...fs.readFileSync(path.join(ROOT,'index.src.html'),'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>fs.readFileSync(path.join(ROOT,m[1]),'utf8').trimEnd()+'\n;').join('\n');
 const row=async st=>{const h=await(await br.newContext({serviceWorkers:'block'})).newPage();h.on('pageerror',e=>T.errs.push(st+': '+e.message));
  await h.route(u=>!u.hostname.startsWith('127.'),r=>r.abort());if(SRC)await h.route(u=>u.pathname=='/index.bundle.js',r=>r.fulfill({contentType:'text/javascript',body:js}));
  await h.addInitScript(()=>{localStorage.setItem('goName','Hosty');let S=77;Math.random=()=>{S=(S+0x6D2B79F5)|0;let t=Math.imul(S^S>>>15,1|S);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}});
  await h.goto(T.PAGE);await h.waitForTimeout(1500);
  await h.evaluate(()=>{
   window.requestAnimationFrame=()=>0;window.SIM=1e6;performance.now=()=>SIM;playNext();$('modal').hidden=true;
   GOL.role='host';GOL.name='Hosty';netSend=()=>{};NET.role='host';GOL.guests.set('bot',{name:'Bot',base:null,cast:1});gp2Set('bot');
   const DT=1/60;let HS=[0,0,0];inp=()=>HS;ui=()=>{};puff=()=>{};sfx=()=>{};xConf=()=>{};
   window.dl=(seed,play,def,st,hold)=>{rndSeed(seed);
    Object.assign(G,{live:1,phase:'pre',ch:null,two:0,q:2,clk:500,sc:[7,7],poss:'C',dir:-1,los:75,nl:75,down:1,ytg:10,run:false,stm:{},mom:0,slow:0,adj:null,adjC:null,hurry:0,wk:null,drv:0,dPoss:null,fake:null,otd:null,dtd:null,cdt:null,cot:null,stc:null,wx:'clear',wind:null,clutch:null,hot:null,home:'N',st4:null,stPre:null,form:null,dsg:null,lp:null,ldp:null,tempo:null,trkN:null,dlB:null});
    delete G.paused;GV.pv=null;GV.g=null;cd=null;R.pl.forEach(p=>{p.inj=0});setup();$('modal').hidden=true;gvMsg({t:'play',n:play});applyDef(def);G.phase='pre';G.ch=null;P.rtGo=1;P.ranoff=1;G.run=false;
    const D=P.def,O=P.off,L=P.L,d=G.dir,rs=D.slice(0,4);let me=st=='ai'?D[5]:st=='dt'?D[1+seed%2]:D[seed%2?0:3];cd=me;GP2.x=GP2.y=0;HS=[0,0,0];rndSeed(seed*7+3);gvSnap();
    let threw=0,t1=null,press=null,mine=0,mv0=0;const q=()=>P.off[0],tt=2.2+(seed*.37%1),side=Math.sign(me.y-26.5)||1;
    for(let f=0;f<480&&(G.phase=='play'||G.phase=='motion')&&!P.over;f++){SIM+=DT*1000;GP2.t=SIM;HS=[0,0,0];GP2.x=GP2.y=0;
     if(G.phase=='play'){const b=P.b,to=b.st=='carry'?b.c:q();
      if(st=='hop'&&f%20==0&&b.st=='qb'){const fr=D.slice(0,4).filter(p=>!p.fall&&!p.eng).sort((a,c)=>dist(a,to)-dist(c,to))[0];if(fr&&dist(fr,to)<dist(cd,to))cd=me=fr}
      if(st!='ai'){let x=to.x-me.x,y=to.y-me.y;
       // around the edge: wide of the tackle first, then in
       if(st=='edge'&&b.st=='qb'&&!me.eng&&(me.x-(L-d*2.5))*d>0){x=L-d*3-me.x;y=26.5+side*9.5-me.y}
       const l=Math.hypot(x,y)||1;HS=[x/l,y/l,1];
       if(st!='straight'&&me.eng&&!(me.rm>0)&&P.t>.25&&(mv0-=DT)<=0){mv0=.12+rnd()*.15;rushMove(['bull','swim','rip','spin'][rnd()*4|0])}}
      if(b.st=='carry'&&b.c.t=='C'){GP2.x=1;GP2.y=0}   // (their runner goes straight up the field, as they see it)
      if(b.st=='qb'&&!P.run){const near=Math.min(99,...D.filter(p=>!p.eng&&!p.fall).map(p=>dist(p,q())));if(press==null&&near<2.5)press=P.t;
       if(!hold&&!threw&&P.t>1&&(P.t>tt||near<3.2&&P.t>1.5)){threw=1;const r=O.slice(1,6).sort((a,c)=>Math.min(...D.map(p=>dist(p,c)))-Math.min(...D.map(p=>dist(p,a))))[0];gvMsg({t:'throw',x:120-r.x-r.vx*.8,y:Math.min(52,Math.max(1,53-r.y-r.vy*.8))})}}}
     gameTick(DT);if(P.over&&t1==null)t1=P.t}
    const sack=/SACK/.test(G.msg);return{sack,mine:sack&&(P.tkl===cd||P.tkl===me),t:sack?P.t:null,press,who:sack&&P.tkl?P.tkl.i:null,run:!!P.run,y:(G.nl-75)*d,msg:G.msg}}});
  const A=['Cover 2 Zone','Cover 3','Cover 4','Man Free','Cover 1'],PA=['Slants','Verticals','Curls','Flood','Mesh','Smash'],RU=['HB Dive','Inside Zone','Outside Run','HB Power'];
  return h.evaluate(([st,N,A])=>{const all=allP(),ok=k=>{const v=all[k];return!(v.flea||v.hbp||v.wrp||v.hkl||v.rev||v.opt||v.rpo||v.pa||v.boot||v.scr||v.qsn)},ps=Object.keys(all).filter(k=>ok(k)&&!all[k].run&&!/Screen|Boot|Waggle|PA/.test(k)),rs=Object.keys(all).filter(k=>ok(k)&&all[k].run&&!/Sneak|Kneel/.test(k));
   const H=[],Q=[],U=[];for(let i=0;i<N;i++){H.push(dl(2000+i,ps[i%ps.length],A[i%A.length],st,1));Q.push(dl(5000+i,ps[i%ps.length],A[i%A.length],st,0));U.push(dl(8000+i,rs[i%rs.length],A[i%A.length],st,0))}
   const pc=(a,f)=>Math.round(a.filter(f).length/a.length*100),T=H.filter(r=>r.sack).map(r=>r.t).sort((a,b)=>a-b);
   const who={};H.concat(Q).forEach(r=>{if(r.who!=null)who[r.who]=(who[r.who]||0)+1});return{st,who,lg:R.pl.slice(0,40).map(p=>p.n).join(),med:T.length?T[T.length>>1]:9,s25:pc(H,r=>r.sack&&r.t<=2.5),s35:pc(H,r=>r.sack&&r.t<=3.5),press:pc(H,r=>r.press!=null&&r.press<=2.5),sack:pc(Q,r=>r.sack),mine:pc(Q,r=>r.mine),run:U.reduce((a,r)=>a+r.y,0)/U.length}},[st,N,A])};
 const res=await Promise.all(names.map(row)),by={};console.log('  same league in every row: '+res.every(r=>r.lg===res[0].lg));console.log('  '+'row'.padEnd(10)+'holds: pressure<2.5s  sack<2.5s  <3.5s  median | throws: sacks (his own) | their runs');
 for(const r of res){by[r.st]=r;console.log('  '+r.st.padEnd(10)+`       ${(r.press+'%').padStart(6)}        ${(r.s25+'%').padStart(5)}   ${(r.s35+'%').padStart(5)}   ${r.med.toFixed(2)}s |        ${(r.sack+'%').padStart(4)}  (${r.mine}%)     | ${r.run.toFixed(1)} yds   ${ROWS[r.st]}`);if(process.argv.includes('--list'))console.log('      sacks by man: '+JSON.stringify(r.who))}
 if(by.ai)for(const r of res)if(r.st!='ai'){
  check(r.sack<=Math.max(by.ai.sack+12,18),`${r.st}: not a sack every time`,`${r.sack}% of passes, ${by.ai.sack}% with nobody steered`);}
 await T.done()})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
