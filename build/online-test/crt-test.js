// Online test for the basketball and soccer leagues (online/hoops-league.html, online/soccer-league.html): a host and two
// friends. Runs a local matchmaking server (lib.js), no internet. Not part of the game download.
//   node build/online-test/crt-test.js --game hoops|soccer --part season|deals|match|cup|friendly [--shots DIR]
// season: a whole season and offseason, simmed, with a cup / playoffs / draft; everybody's league is the same after every
//   stage; money, news and box scores are each person's own. deals: training, free agents, a player both want, offers
//   between friends, friends' teams are protected, a dropped connection, closing and opening, a backup with a new host.
// match: a CPU game played by a friend, then a game between two friends in the frame, with a watcher.
// friendly: the lobby on hoops.html / soccer.html, Player 2's substitutions and timeouts.
const fs=require('fs'),path=require('path'),{setup,arg}=require('./lib.js');
const GAME=arg('--game','hoops'),PART=arg('--part','season'),SHOTS=arg('--shots',null),H=GAME=='hoops';
(async()=>{
 const T=await setup(),{check}=T,base=T.PAGE;const page=n=>{T.PAGE=base.replace('football.html',n+'.html')};page(GAME+'-league');console.log(`${GAME}, ${PART}:`);
 const open=async tag=>{const p=await T.open(tag,{goName:tag});p.on('dialog',d=>d.type()=='prompt'?d.accept(d.defaultValue()):d.accept());p.setDefaultTimeout(9000);return p};
 const shot=async(p,n)=>{if(!SHOTS)return;fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,GAME+'-'+n+'.png')})};
 const until=(p,f,a,ms)=>p.waitForFunction(f,a,{timeout:ms||15000}).then(()=>true,()=>false);
 const league=async names=>{const ps=[];for(const n of names)ps.push(await open(n));const h=ps[0];
  await h.waitForSelector('#crn');await shot(h,'start');await h.click('#crov .go:text("New league")');await h.click('#crov .go:text("Next")');await shot(h,'teams');await h.click('.crg button >> nth=2');
  await until(h,()=>CRT.on&&NET.code);const code=await h.evaluate(()=>CRT.code);await shot(h,'open');await h.evaluate(()=>crOv(''));
  for(let i=1;i<ps.length;i++){const p=ps[i];await p.fill('#crc',code);await p.click('#crov .go:text-is("Join")');await p.waitForSelector('.crg button');if(i==1)await shot(p,'pick');await p.click(`.crg button:not([disabled]) >> nth=${H?6*i:9*i+5}`);await until(p,()=>CRT.on&&R&&R.onl)}
  return{ps,h,code}};
 // everybody has the same league (from their own side)
 const same=async(ps,what)=>{const h=ps[0];await h.evaluate(()=>crPush());await h.waitForTimeout(500);const pic=p=>p.evaluate(()=>{const V=crCl(crGlob());if(CRT.me)crSwap(V,CRT.me);if(V.cup)delete V.cup.pend;V.pl.sort((a,b)=>a.id-b.id);const o={};const srt=x=>Array.isArray(x)?x.map(srt):x&&typeof x=='object'?Object.keys(x).sort().reduce((r,k)=>{r[k]=srt(x[k]);return r},{}):x;V.t.forEach(t=>{if(t.bud!=null)t.bud=0});(V.hist||[]).forEach(h=>delete h.div);for(const k in V)o[k]=JSON.stringify(srt(V[k]));return o});
  for(let i=1;i<ps.length;i++){let a,b;   // (the league may be moving on by itself: compare the same step)
   for(let k=0;k<25;k++){[a,b]=await Promise.all([pic(h),pic(ps[i])]);if(JSON.parse(a.onl).n===JSON.parse(b.onl).n)break;await h.waitForTimeout(300)}const d=Object.keys({...a,...b}).filter(k=>a[k]!==b[k]);let w='';if(d.length){const x=a[d[0]]||'',y=b[d[0]]||'';let j=0;while(j<x.length&&x[j]===y[j])j++;w=`${d.join()}: ...${x.slice(Math.max(0,j-60),j+50)} | ${y.slice(Math.max(0,j-10),j+50)}`}check(!d.length,`${what}: ${await ps[i].evaluate(()=>CRT.name)} has the same league as the host`,w)}};

 if(PART=='season'){
  const{ps,h}=await league(['Hosty','Guesty','Third']),g=ps[1],t=ps[2],all=f=>Promise.all(ps.map(p=>p.evaluate(f)));
  await same(ps,'start');const n0=await h.evaluate(()=>R.onl.n),c0=await all(()=>R.cash);
  await h.evaluate(()=>simGameUI());await g.evaluate(()=>simGameUI());await h.waitForTimeout(400);
  check(await h.evaluate(n=>R.onl.n===n&&R.day===0,n0),'the day waits for the third player');await shot(h,'waiting');
  await t.evaluate(()=>simGameUI());await until(g,()=>R.day===1);check((await all(()=>R.day)).join()=='1,1,1','then the next day starts for everybody');await same(ps,'day 1');
  check((await all(()=>R.box.length===1&&(R.box[0].a===0||R.box[0].b===0)&&R.news.some(n=>n.m))).every(Boolean),'everybody has their own box score and news');
  await shot(g,'home');await all(()=>simDaysUI(999));const ok=await until(h,()=>R.po||R.stage,null,60000);check(ok,'the season sims to its end');
  await same(ps,'season over');check((await all(()=>R.box.length>5&&R.box.every(b=>b.a===0||b.b===0))).every(Boolean),'all box scores are the person\'s own games');
  const c1=await all(()=>R.cash);check(c1.every((c,i)=>c!==c0[i]),'everybody earned money of their own',c1.map(x=>x&&x.toFixed(1)).join(', '));
  if(H){await shot(g,'playoffs');await all(()=>{if(!R.stage)poAllUI()});check(await until(h,()=>R.stage=='draft',null,40000),'the playoffs finish');await same(ps,'playoffs over');
   await until(h,()=>R.stage!='draft'||crWait().length>0);const w=await h.evaluate(()=>crWait()[0]);if(w!=null){const p=ps[(await Promise.all(ps.map(p=>p.evaluate(()=>CRT.me)))).indexOf(w)],i=await h.evaluate(()=>R.dr.i);await p.evaluate(()=>draftUI());await p.evaluate(()=>{closeModal();draftUI()});await shot(p,'draft');
     const nm=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent=='Draft'),n=+/draftPick\(0,(\d+)/.exec(b.getAttribute('onclick'))[1];b.click();return n});await until(h,i=>!R.dr||R.dr.i>i,i);check(await p.evaluate(n=>new Promise(r=>setTimeout(()=>r(R.pl.some(p=>p.id===n&&p.tid===0)),500)),nm),'the one on the clock drafts a player',nm)}
   await all(()=>{if(R.stage=='draft'&&!R.onl.ad[CRT.me])autoDraft()});check(await until(h,()=>R.stage=='resign'),'auto-draft finishes the draft')}
  await same(ps,'contracts');const kept=await g.evaluate(()=>{const p=teamPl(0).filter(p=>p.exp<=R.season).sort((a,b)=>ovr(b)-ovr(a))[0];if(!p)return null;p.keep=1;p.exp=R.season+3;hSave();crMine();return p.id});await shot(g,'contracts');
  await all(()=>crS?renewDone():resignDone());await until(h,()=>R.stage=='fa'||R.stage=='window');check(kept==null||await g.evaluate(id=>R.pl.find(p=>p.id===id).tid===0,kept),'a player a friend keeps stays');await same(ps,'market open');
  const fa=await g.evaluate(()=>{const p=R.pl.filter(p=>p.tid===-1).sort((a,b)=>a.sal-b.sal)[0];while(teamPl(0).length>12&&teamPl(0).length>=(crS?26:15)){teamPl(0).sort((a,b)=>ovr(a)-ovr(b))[0].tid=-1}p.tid=0;p.exp=R.season+2;hSave();return p.id});await g.waitForTimeout(700);
  check(await h.evaluate(id=>R.pl.find(p=>p.id===id).tid===crKs()[1],fa),'a friend signs a free agent');
  const roster=await g.evaluate(()=>teamPl(0).map(p=>p.id).sort().join());await all(()=>crS?winFinish():faFinish());check(await until(h,()=>R.season===2&&!R.stage,null,40000),'the new season starts');await same(ps,'season 2');
  const r2=await g.evaluate(()=>teamPl(0).map(p=>p.id)),r1=roster.split(',').map(Number);check(r2.filter(i=>r1.includes(i)).length>=r1.length-4,'the friend\'s squad is still theirs',`${r1.length} players, ${r2.filter(i=>r1.includes(i)).length} still there, ${r2.length} now`);
  check(await h.evaluate(()=>new Set(R.pl.map(p=>p.id)).size===R.pl.length&&R.pl.every(p=>p.tid>=-3&&p.tid<R.t.length)&&R.t.every((_,i)=>teamPl(i).length>=(crS?16:10))),'the league is in order');
  check(await g.evaluate(()=>!('onlh'in R)),'nobody else\'s things are on a friend\'s page');
  const t0=Date.now();await all(()=>simDaysUI(999));await until(h,()=>R.po||R.stage,null,60000);console.log(`        a simmed season with three people: ${((Date.now()-t0)/1000).toFixed(1)} s`);await same(ps,'end of season 2');await g.evaluate(()=>{closeModal();crUI()});await shot(g,'league')}

 if(PART=='deals'){
  let{ps,h,code}=await league(['Hosty','Guesty','Third']);let g=ps[1],t=ps[2];
  const tr=await g.evaluate(()=>{const p=teamPl(0).find(p=>Object.keys(crS?SG:HG).some(k=>hRoom(p,k)>5)),k=Object.keys(crS?SG:HG).find(k=>hRoom(p,k)>5);R.pts=3;const a=JSON.stringify(p.sk);trainUI(p.id,k);closeModal();return{id:p.id,a,b:JSON.stringify(p.sk)}});await g.waitForTimeout(600);
  check(tr.a!==tr.b&&await h.evaluate(x=>JSON.stringify(R.pl.find(p=>p.id===x.id).sk)===x.b,tr),'training a player reaches the league');
  await g.evaluate(()=>{const p=teamPl(0).sort((a,b)=>ovr(a)-ovr(b))[0];p.tid=-1;R[crS?'xi':'rot'][0]=null;hSave()});await t.evaluate(()=>{const p=teamPl(0).sort((a,b)=>ovr(a)-ovr(b))[0];p.tid=-1;R[crS?'xi':'rot'][0]=null;hSave()});await h.waitForTimeout(700);
  // two friends sign the same man at the same time
  const id=await h.evaluate(()=>R.pl.filter(p=>p.tid===-1)[0].id),sg=id=>{const p=R.pl.find(p=>p.id===id);p.tid=0;hSave();crMine()};await Promise.all([g.evaluate(sg,id),t.evaluate(sg,id)]);await h.waitForTimeout(900);
  const own=await Promise.all(ps.map(p=>p.evaluate(id=>R.pl.find(p=>p.id===id).tid===0,id)));check(own.filter(Boolean).length===1,'two friends sign the same player: one gets him',own.join());await same(ps,'after signing');
  // a friend's players can't just be taken
  await t.evaluate(()=>{const p=teamPl(crV(crKs()[1]))[0];p.tid=0;hSave()});await h.waitForTimeout(700);await h.evaluate(()=>{teamPl(crKs()[1])[0].tid=0;hSave()});await h.waitForTimeout(300);await same(ps,'after trying to take a friend\'s player');
  // an offer
  const of=await h.evaluate(()=>{const k=crKs()[1],b=teamPl(k)[1].id,a=teamPl(0)[1].id;if(crS){R.cash=200;crAsk({t:'off',b:k,give:[],get:[b],fee:12})}else{TR={t:k,give:[a],get:[b]};tradeUI();document.querySelector('#mainpg .card:last-child button').click()}return{a,b}});
  await until(g,()=>R.onl.off.length===1);await g.evaluate(()=>homeUI());await shot(g,'offer');const cash=await g.evaluate(()=>R.cash);await g.click('text=Accept');await until(h,()=>!R.onl.off.length);await h.waitForTimeout(300);
  check(await g.evaluate(o=>R.pl.find(p=>p.id===o.b).tid!==0&&(crS||R.pl.find(p=>p.id===o.a).tid===0),of)&&await h.evaluate(o=>R.pl.find(p=>p.id===o.b).tid===0,of),'an accepted offer moves the players');
  if(!H)check(await g.evaluate(c=>Math.abs(R.cash-c-12)<.2,cash)&&await h.evaluate(()=>R.cash===188),'and the money');await same(ps,'after the offer');
  await g.evaluate(()=>crSpeak('hello <b>there</b>'));await until(t,()=>R.onl.chat.some(c=>/hello/.test(c[1])));check(await t.evaluate(()=>{crUI();return!document.querySelector('#crchat p b + b')}),'chat reaches the others, as plain text');await h.evaluate(()=>crUI());await shot(h,'league');
  // a dropped connection
  await g.evaluate(()=>{const c=NET.host;c.close()});await until(g,()=>CRT.lost);check(await until(g,()=>!CRT.lost&&NET.myId,null,30000),'a friend who drops gets back in');await h.waitForTimeout(500);await same(ps,'after coming back');
  // away: the host closes the page and opens the league again
  const back=await h.evaluate(()=>{const o={kind:'court-league',v:1,sport:GOL_SPORT,code:CRT.code,R};return JSON.stringify(o)});await h.evaluate(()=>crSaveNow());await h.reload();check(await until(h,()=>CRT.on&&NET.code,null,20000),'the host reloads and the league is open again');check(await until(g,()=>!CRT.lost&&CRT.on&&NET.myId,null,40000),'the friends come back by themselves');await until(t,()=>!CRT.lost&&CRT.on&&NET.myId,null,40000);await h.waitForTimeout(800);await same(ps,'after the host came back');
  // a backup, opened by a friend, who becomes the host
  const gn=await g.evaluate(()=>[R.t[0].n,R.cash]);await h.evaluate(()=>crClose());await until(g,()=>!CRT.on);await g.waitForSelector('#crf',{state:'attached'});const f='/tmp/crt-'+process.pid+'.json';fs.writeFileSync(f,back);await g.setInputFiles('#crf',f);await g.click('text=Guesty:').catch(async e=>{console.log('        on screen: '+await g.evaluate(()=>$('crov').textContent.slice(0,400)));throw e});fs.unlinkSync(f);
  check(await until(g,()=>CRT.on&&CRT.host&&NET.code,null,20000)&&await g.evaluate(x=>R.t[0].n===x[0]&&Math.abs(R.cash-x[1])<.01,gn),'a friend opens the backup and is the host with their own team');
  await t.waitForSelector('#crc');await t.fill('#crc',code);await t.click('#crov .go:text-is("Join")');check(await until(t,()=>CRT.on&&!CRT.host&&R.onl),'the others join them and have their teams');await same([g,t],'with the new host')}

 if(PART=='match'){
  const{ps,h}=await league(['Hosty','Guesty','Third']);const g=ps[1],t=ps[2];
  // Guesty and Hosty meet on day 1, Third plays the computer
  await h.evaluate(()=>{const k=crKs()[1],q=crKs()[2],S=R.sched[0],o=crS?R.sched2[0]:S;const sw=(a,b)=>[R.sched[0],...(crS?[R.sched2[0]]:[])].forEach(d=>d.forEach(g=>{for(let i=0;i<2;i++)g[i]=g[i]===a?b:g[i]===b?a:g[i]}));const o0=S.find(x=>x.includes(0)),x=o0[0]===0?o0[1]:o0[0];if(x!==k)sw(x,k);crPush()});await h.waitForTimeout(400);await same(ps,'start');
  await t.evaluate(()=>{homeUI();playGame();closeModal();G.paused=false});await until(h,()=>R.onl.seats[crKs()[2]].live);check(await h.evaluate(()=>/playing/.test(crNow(crKs()[2]))),'the others see who is playing');
  await t.evaluate(()=>{simRest()});await until(t,()=>!$('modal').hidden,null,40000);const sc=await t.evaluate(()=>{const r=gameResult();doneGame();return r.res.sc.join('-')});await h.waitForTimeout(500);check(await h.evaluate(()=>crDone(crKs()[2])&&R.day===0),'a friend plays a game against the computer; the day waits',sc);
  await h.evaluate(()=>{homeUI();playGame()});await until(g,()=>document.querySelector('#crtoast')&&/ready to play/.test($('crtoast').textContent));await g.evaluate(()=>homeUI());await shot(g,'versus');await g.evaluate(()=>playGame());
  const fr=async p=>{await p.waitForSelector('#crfr iframe',{timeout:20000});const f=await(await p.$('#crfr iframe')).contentFrame();await until(f,()=>document.readyState=='complete'&&typeof GP2!='undefined');await f.evaluate(()=>setInterval(()=>[...document.body.children].forEach(e=>{if(!['golp','gp2bar'].includes(e.id)&&+getComputedStyle(e).zIndex>=100)e.remove()}),200));return f};const fh=await fr(h),fg=await fr(g);
  check(await until(fh,()=>typeof GP2!='undefined'&&G&&G.live&&GP2.id,null,40000),'both press Play and the game starts');check(await until(fg,()=>typeof GP2!='undefined'&&GOL.role=='guest'&&GOL.got&&GP2.me,null,30000),'the friend is Player 2');
  await until(t,()=>R.onl.lv.some(v=>v.c));await t.evaluate(()=>{homeUI();crLook(R.onl.lv[0].c)});const ft=await fr(t);check(await until(ft,()=>typeof GP2!='undefined'&&GOL.role=='guest'&&GOL.got&&!GP2.me,null,30000),'the third one watches');await h.waitForTimeout(2500);await shot(h,'match-host');await shot(g,'match-guest');
  check(await fg.evaluate(()=>G.ctl&&G.ctl.t===0&&!G.ctl2&&G.tm[0]===0&&getComputedStyle($('gtop')).display!='none'),"the friend has the game's normal screen, their own team as \"you\"");
  const mb=p=>p.evaluate(()=>{gameMenu();const b=[...$('modal').querySelectorAll('button')].map(b=>b.textContent.trim());closeModal();G.paused=false;return b});const bh=await mb(fh),bg=await mb(fg);
  check([bh,bg].every(b=>b.some(t=>/^Substitutions/.test(t))&&!b.some(t=>/^Sim|Exit|Leave/.test(t))),"both have the game's own menu, without simming or leaving",bh.join(' | ')+' // '+bg.join(' | '));await until(fh,()=>!G.paused);
  await fh.evaluate(()=>{const s=new Set();G.auto=1;G.ctl=null;const go=()=>{let n=0;while(G&&G.phase!='over'&&n++<300)hStep(1/30);if(G&&G.phase!='over')setTimeout(go,0)};go()});await until(fh,()=>G&&G.phase=='over'&&!$('modal').hidden,null,60000);
  const r=await fh.evaluate(()=>G.sc.join('-')),ok=await until(h,()=>R.day===1,null,15000);check(ok,'the result counts and the next day starts',r);const b=await h.evaluate(()=>{const b=R.box[R.box.length-1];return b.sc.join('-')+b.played}),b2=await g.evaluate(()=>{const b=R.box[R.box.length-1];return b.sc.join('-')+b.played});check(b===b2&&/true/.test(b),'both have the same box score',b);
  await fh.evaluate(()=>doneGame()).catch(()=>{});check(await until(g,()=>!CRT.fr,null,20000)&&await until(h,()=>!CRT.fr)&&await until(t,()=>!CRT.fr,null,20000),'the frames close');await same(ps,'after the games');check(await t.evaluate(()=>R.onl.log.length===1),'the rivalry is in the head to head')}

 if(PART=='cup'){   // two friends meet in the cup (soccer) or in the playoffs (basketball)
  const{ps,h}=await league(['Hosty','Guesty','Third']),g=ps[1],t=ps[2];
  for(let i=0;i<90&&await h.evaluate(()=>crS?!R.onl.cp:!R.po);i++){const d=await h.evaluate(()=>R.onl.n);await Promise.all(ps.map(p=>p.evaluate(crS_=>crS_?simGameUI():simDaysUI(999),!H)));await until(h,d=>R.onl.n>d,d,12000)}
  await h.evaluate(()=>{const k=crKs()[1],a=crS?R.cup.ties:R.po.ser,V=JSON.parse(JSON.stringify(a));const x=crS?a[0][0]:a[0].a,y0=crS?a[0][1]:a[0].b,sw=(T,p,q)=>T===p?q:T===q?p:T,y=sw(y0,x,0),f=T=>sw(sw(T,x,0),y,k);
   if(crS){a.forEach(t=>{t[0]=f(t[0]);t[1]=f(t[1])});if(R.cup.bye)R.cup.bye=R.cup.bye.map(f);R.cup.pend=a.some(t=>t[0]===0||t[1]===0)}else a.forEach(s=>{s.a=f(s.a);s.b=f(s.b)});R.onl.to={};R.onl.done={};crPush()});await h.waitForTimeout(600);await same(ps,'drawn together');
  check(await g.evaluate(()=>{const g=crGame(0);return crHum(crV(g[0]===0?g[1]:g[0]))}),'two friends meet in the '+(H?'playoffs':'cup'));await g.evaluate(()=>homeUI());await shot(g,'cup');
  const n=await h.evaluate(()=>R.onl.n),go=p=>p.evaluate(()=>crS?cupPlay():playGame());await go(h);await go(g);const w=await h.waitForSelector('#crfr iframe',{timeout:20000}),fh=await w.contentFrame();
  check(await until(fh,()=>typeof GP2!='undefined'&&G&&G.live&&GP2.id,null,30000),'they play it');await t.evaluate(()=>{if(!crDone(CRT.me))crS?simGameUI():poDayUI()});check(await until(t,()=>crDone(CRT.me)),'the third one sims meanwhile');
  await fh.evaluate(()=>{const go=()=>{let n=0;G.auto=1;while(G&&G.phase!='over'&&n++<300)hStep(1/30);if(G&&G.phase!='over')setTimeout(go,0)};if(crS_())G.cupTie;go();function crS_(){return GOL_SPORT=='soccer'}});await until(fh,()=>G&&G.phase=='over',null,40000);
  const ok=await until(h,()=>!CRT.live&&(crS?!R.onl.cp:R.po.ser[0].w[0]+R.po.ser[0].w[1]>0),null,20000);if(!ok)console.log('        waiting for: '+await h.evaluate(()=>JSON.stringify([crWait(),R.onl.done,R.onl.n,R.onl.cp])));
  check(await until(h,()=>crS?!R.onl.cp:R.po.ser[0].w[0]+R.po.ser[0].w[1]===1,null,8000),H?'one win in the series':'the cup round is over',await fh.evaluate(()=>G.sc.join('-')+(G.pens?' pens '+G.pens.join('-'):'')));await until(g,()=>1);await fh.evaluate(()=>doneGame()).catch(()=>{});await h.waitForTimeout(500);await same(ps,'after it')}

 if(PART=='friendly'){
  page(GAME);const h=await open('Hosty'),g=await open('Guesty');await h.evaluate(()=>{if(!R){startUI();newLeagueGo()}homeUI()});const day=await h.evaluate(()=>JSON.stringify([R.day,R.box.length,R.t.map(t=>[t.w,t.l])]));
  await h.click('#golo');check(await h.evaluate(()=>/-league\.html/.test($('glbl').href)),'the online panel links to the Online franchise');await shot(h,'panel');await h.click('#golh');await until(h,()=>NET.code);const code=await h.evaluate(()=>NET.code);await g.click('#golo');await g.fill('#golc',code);await g.click('#golj');await until(g,()=>GOL.role=='guest'&&GOL.idle);
  check(await until(g,()=>{GOL.mini=0;golUI();return $('gp2j')}),'the friend sees "Play as Player 2"',await g.evaluate(()=>$('golp').textContent.slice(0,120)));await g.evaluate(()=>$('gp2j').click());check(await until(g,()=>document.querySelector('#glbtm')),'Player 2 gets the lobby');await g.selectOption('#glbtm','5');await g.waitForTimeout(700);await g.evaluate(()=>$('glbr').click());await h.evaluate(()=>{GOL.mini=0;golUI()});await shot(g,'lobby-guest');
  check(await until(h,()=>glbCan()),'the host sees they are ready');await shot(h,'lobby-host');await h.evaluate(()=>glbStart());check(await until(g,()=>G&&G.live&&GP2.act&&G.tm[0]===0)&&await h.evaluate(()=>G.tm[1]===5)&&await h.evaluate(()=>R.t[5].n)===await g.evaluate(()=>R.t[0].n),'the friendly starts with the picked team (on their own page it is "your" team)');await h.evaluate(()=>{closeModal();G.paused=false;if(G.intro)G.intro=0});await g.waitForTimeout(3000);
  // (the game must be stopped for a basketball substitution: a timeout does that)
  const menu=async re=>{if(await g.evaluate(()=>$('modal').hidden))await g.keyboard.press('Escape');await until(g,()=>!$('modal').hidden);return g.evaluate(re=>{const b=[...$('modal').querySelectorAll('button')].find(b=>new RegExp(re).test(b.textContent));if(b)b.click();return!!b},re)};
  if(H){await h.evaluate(()=>{const e=onT(1)[0];G.phase='live';G.b.st='held';G.b.h=e;G.ft=null;G.dead=null});await g.waitForTimeout(400);const to=await h.evaluate(()=>G.to[1]);await menu('^Timeout');check(await until(h,n=>G.to[1]===n-1,to,5000),'Player 2 calls a timeout');await until(g,()=>/Timeout/.test($('modal').textContent))}
  await g.evaluate(()=>{closeModal();G.paused=false});await until(h,()=>!G.paused);await menu('^Substitutions');await until(g,()=>/Substitutions/.test($('modal').textContent));await shot(g,'bench');
  const w=await g.evaluate(H=>{const e=H?onT(0).slice().sort((a,b)=>a.i-b.i)[4]:onT(0).find(e=>e.pos!='GK'),i=H?subCands(e)[0].id:G.bench[0].find(i=>{const p=R.pl.find(p=>p.id===i);return p&&p.pos!='GK'&&!p.inj});if(H){subPick(e.p.id);subPick(i)}else{SUBP=i;subDo(e.p.id)}return i},H);
  await g.evaluate(()=>{closeModal();if(typeof subClose=='function')subClose();G.paused=false});
  if(H){await h.waitForTimeout(400);await h.evaluate(i=>{if(!onT(1).some(e=>e.p.id===i))deadBall(1.2,()=>giveBall(0,'side',24))},w)}
  check(await until(h,i=>onT(1).some(e=>e.p.id===i),w,8000),'Player 2 makes a substitution');check(await until(g,i=>G.ent.some(e=>e.t===0&&e.p.id===i),w),'and sees him on the field');
  await h.evaluate(()=>{G.sc=[3,1];G.phase='over';G.shown=1;endUI()});check(await h.evaluate(()=>/friendly/i.test($('modal').textContent)),'the end shows the friendly\'s score');await shot(h,'friendly-end');await h.evaluate(()=>glbEnd());check(await h.evaluate(()=>JSON.stringify([R.day,R.box.length,R.t.map(t=>[t.w,t.l])]))===day,'nothing of it counts in the season')}
 await T.done()})().catch(e=>{console.log('  FAIL stopped: '+String(e.stack).split('\n').filter(l=>!/^\s*\S*\s+-|Call log/.test(l)).slice(0,4).join('\n').slice(0,700));process.exit(1)});
