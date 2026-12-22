// Online test for Gridiron Lab: Online franchise, the extras (onf-plus.js, onf-deals.js, resuming in match.js).
//   node build/online-test/franchise2-test.js [--shots DIR] [--part tools|deals|resume|fantasy]     (parts can run at the same time)
//   tools    doing it for somebody, time limits, nudges, chat, backup file, handing the league over
//   deals    counteroffers, the trade block, a 3-team trade, rivals and trophies
//   resume   a game between two people stops and picks up again; a third person watches
//   fantasy  a new league with a fantasy draft
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null),PART=arg('--part',null),want=p=>!PART||PART==p;
const wait=async(p,f,a,ms)=>{const end=Date.now()+(ms||12000);while(Date.now()<end){try{if(await p.evaluate(f,a===undefined?null:a))return true}catch(e){}await new Promise(r=>setTimeout(r,60))}return false};
(async()=>{
 const T=await setup(),{check}=T;T.PAGE=T.PAGE.replace('football.html?solo=1&','franchise.html?');
 const shot=async(p,n)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,n+'.png')})}};
 const open=async tag=>{const p=await T.open(tag,{goName:tag});p.on('dialog',d=>d.accept());return p};
 const create=async(h,team,fan)=>{await h.click('text=Create a league');await h.waitForSelector('.onfg');if(fan)await h.selectOption('.onfset select >> nth=3','1');await shot(h,'new');await h.locator('.onfg button').nth(team).click();await wait(h,()=>ONF.on&&ONF.code);await h.click('text=Go to my team');return h.evaluate(()=>ONF.code)};
 const join=async(g,code,team)=>{await g.fill('#onfcd',code);await g.click('.onfcols section:nth-child(2) button');await wait(g,()=>ONF.lob);await g.locator('.onfg button:not([disabled])').nth(team).click();return wait(g,()=>ONF.on&&!ONF.lost)};
 const close=async(...ps)=>{for(const p of ps)await p.context().close()};
 // these two teams play each other this week, the host's plays a computer team
 const pair=(h,i,j)=>h.evaluate(([i,j])=>{const hs=onfHumans(),k=hs[i],q=hs[j],w=R.lg.sched[R.lg.wk],T=[...new Set([...hs])],ms=w.filter(m=>m.some(t=>T.includes(t))),rest=ms.flat().filter(t=>!T.includes(t)),ps=[[k,q]];hs.filter(t=>t!==k&&t!==q).forEach(t=>ps.push([t,rest.shift()]));while(rest.length>1)ps.push([rest.shift(),rest.shift()]);ms.forEach((m,n)=>{const x=ps[n];if(x){m[0]=x[0];m[1]=x[1]}else w.splice(w.indexOf(m),1)});save();onfFlush();lobby()},[i,j]);
 // everybody's own view of the league, in one set of numbers
 const same=async(h,g)=>{const f=()=>{const k=ONF.me,c=onfClone({pl:R.pl,...Object.fromEntries(onfTops().map(x=>[x,x=='lg'?{...R.lg,res:0}:R[x]]))});c.pl.forEach(p=>{ONF_MINE.forEach(x=>delete p[x]);onfSwPl(p,k)});for(const x in c)if(x!='pl')c[x]=onfSwTop(x,c[x],k);c.pl.sort((a,b)=>a.id-b.id);
   const srt=o=>o&&typeof o=='object'&&!Array.isArray(o)?Object.fromEntries(Object.keys(o).sort().map(x=>[x,srt(o[x])])):Array.isArray(o)?o.map(srt):o,o={};for(const x in c)o[x]=JSON.stringify(srt(c[x]));return o};
  await h.evaluate(()=>onfFlush());await g.evaluate(()=>onfFlush());await h.waitForTimeout(500);const a=await h.evaluate(f),b=await g.evaluate(f),bad=[];for(const x of new Set([...Object.keys(a),...Object.keys(b)]))if(a[x]!==b[x]){let i=0;while(a[x]&&b[x]&&a[x][i]===b[x][i])i++;bad.push(x+': '+(a[x]||'-').slice(Math.max(0,i-60),i+60)+' / '+(b[x]||'-').slice(Math.max(0,i-60),i+60))}return bad.join(' | ').slice(0,500)};

 if(want('tools')){
 const h=await open('Hosty'),g=await open('Guesty'),g2=await open('Third'),code=await create(h,0);await join(g,code,4);await join(g2,code,9);
 // chat
 await g.evaluate(()=>onfChatT());await g.fill('#onfci','hello <b>all</b>');await g.press('#onfci','Enter');
 check(await wait(h,()=>(R.ochat||[]).some(x=>x.n=='Guesty'&&/hello/.test(x.t)))&&await wait(g2,()=>(R.ochat||[]).some(x=>x.n=='Guesty')),'chat reaches everybody');
 check(await h.evaluate(()=>!R.ochat.some(x=>/[<>]/.test(x.t))),'... without HTML in it');check(await wait(h,()=>/1/.test($('onfcb').textContent)),'... and shows as new');await h.evaluate(()=>onfChatT());await shot(h,'chat');await h.evaluate(()=>onfChatT());await g.evaluate(()=>onfChatT());
 check(await h.evaluate(()=>R.ochat.some(x=>!x.n&&/joined/.test(x.t))),'the league posts its own headlines');
 // nudge, and doing it for them
 await pair(h,1,2);await h.evaluate(()=>simGame());await h.waitForTimeout(400);const wk=await h.evaluate(()=>R.lg.wk);
 await h.evaluate(()=>onfNudge(onfHumans()[1]));check(await wait(g,()=>/nudges you/.test($('onftoast').textContent)),'a nudge arrives');await h.evaluate(()=>onfUI());await shot(h,'league-page');
 await h.evaluate(()=>{onfForceGo(onfHumans()[1])});check(await wait(h,w=>R.lg.wk==w+1,wk),'the host sims a game two friends leave hanging');
 check(await h.evaluate(()=>Object.keys(R.ohist.h2h).length==1),'it is in their head-to-head record');
 // somebody in the middle of a game against the computer when the host sims it
 if(await g.evaluate(()=>{const m=onfMatch(0);if(onfHum(onfOpp(m,0)))return false;startGame();return!!(G&&G.live)})){await h.waitForTimeout(300);await h.evaluate(()=>{const k=onfHumans()[1];onfForce(k);onfCheck()});check(await wait(g,()=>!(G&&G.live)),'a game that is simmed under somebody closes')}
 // the clock: a very short week
 for(const p of[h,g,g2])await p.evaluate(()=>{const m=onfMatch(0);if(m&&!onfRec(m)&&!onfHum(onfOpp(m,0)))simGame()});await h.waitForTimeout(500);
 const w2=await h.evaluate(()=>{onfTm('wk',10);onfClock();ONF.ck.end=Date.now()+2500;onfClockSay();return R.lg.wk});check(await wait(g,()=>onfLeft()>0),'friends see the clock');check(await wait(h,w=>R.lg.wk>w,w2),'time is up: the week goes on');await h.evaluate(()=>onfTm('wk',0));
 // a backup, opened on another computer
 const[dl]=await Promise.all([h.waitForEvent('download'),h.evaluate(()=>onfBackup())]),file=await dl.path();check(/league.*json/.test(dl.suggestedFilename()),'a backup downloads',dl.suggestedFilename());
 const n=await open('Newpc');await n.setInputFiles('#onffile',file);check(await wait(n,c=>/is ready/.test($('onfov').textContent)&&$('onfov').textContent.includes(c),code),'the file opens on another computer');await close(n);
 // handing the league over
 const was=await Promise.all([h,g,g2].map(p=>p.evaluate(()=>({t:R.lg.t[0].n,res:JSON.stringify((R.lg.res||[]).map(x=>[x.wk,R.lg.t[x.o].n,x.a,x.b])),news:R.news.length,wk:R.lg.wk}))));
 await h.evaluate(()=>onfGive(onfHumans()[1]));check(await wait(g,()=>ONF.on&&ONF.host&&NET.code,undefined,45000),'a friend becomes the host');
 check(await wait(h,()=>ONF.on&&!ONF.host&&!ONF.lost,undefined,45000)&&await wait(g2,()=>ONF.on&&!ONF.lost,undefined,45000)&&await wait(g,()=>onfHumans().every(k=>R.onf.seats[k].on)),'everybody gets back in by themselves');
 const now=await Promise.all([h,g,g2].map(p=>p.evaluate(()=>({t:R.lg.t[0].n,res:JSON.stringify((R.lg.res||[]).map(x=>[x.wk,R.lg.t[x.o].n,x.a,x.b])),news:R.news.length,wk:R.lg.wk}))));
 now.forEach((x,i)=>check(x.t==was[i].t&&x.res==was[i].res&&x.wk==was[i].wk,['the old host','the new host','the other friend'][i]+' has the same team, results and week',x.res==was[i].res?x.t:was[i].res+' / '+x.res));
 let d=await same(g,h);check(!d,'same league (old host)',d);d=await same(g,g2);check(!d,'same league (friend)',d);
 const w3=await g.evaluate(()=>R.lg.wk);for(let i=0;i<4&&await g.evaluate(()=>R.lg.wk)==w3;i++){for(const p of[g,h,g2])await p.evaluate(()=>simGame());await g.waitForTimeout(400)}check(await g.evaluate(()=>R.lg.wk)==w3+1,'the league plays on');
 await close(h,g,g2)}

 if(want('deals')){
 const h=await open('Hosty'),g=await open('Guesty'),g2=await open('Third'),code=await create(h,0);await join(g,code,4);await join(g2,code,9);
 const kick=p=>p.evaluate(()=>teamPl(0).filter(p=>p.g=='K')[0].id),K=await Promise.all([h,g,g2].map(kick)),pun=await Promise.all([h,g].map(p=>p.evaluate(()=>teamPl(0).find(p=>p.g=='P').id)));
 await g.evaluate(([a,b])=>{VW.tr={t:onfSw(0,ONF.me),a:[a],b:[b],pa:[],pb:[]};tradeDo()},[K[1],K[0]]);await wait(h,()=>(R.onf.tr||[]).length==1);await h.evaluate(()=>offersUI());await h.click('.onftr >> text=Counter');await shot(h,'counter');
 check(await h.evaluate(()=>VW.tr.ctr&&/counteroffer/.test($('mainpg').textContent)),'a counteroffer starts from their offer');await h.evaluate(([a,b])=>{VW.tr.a.push(a);VW.tr.b.push(b);tradeDo()},pun);
 check(await wait(g,()=>R.onf.tr.length==1&&R.onf.tr[0].t===0),'it takes the place of the offer');await g.evaluate(()=>onfTrAns(R.onf.tr[0].id,1));check(await wait(h,([k,p])=>[k,p].every(i=>R.pl.find(x=>x.id===i).tid===0),[K[1],pun[1]]),'and goes through when they accept');
 await g2.evaluate(()=>{onfBlockUI();const p=teamPl(0)[0];onfSend({t:'blk',id:p.id,v:1})});check(await wait(h,()=>onfHumans().some(k=>(R.onf.seats[k].blk||[]).length==1)),'a player on the trade block shows for everybody');await h.evaluate(()=>onfBlockUI());await shot(h,'block');
 // three teams, a kicker each: host -> Guesty -> Third -> host
 const k3=await Promise.all([h,g,g2].map(kick));await h.evaluate(k=>{const[,a,b]=onfHumans();onfT3UI();VW.t3.ts=[a,b];const own=i=>R.pl.find(p=>p.id===i).tid;VW.t3.mv={['p:'+k[0]+':0']:[0,a],['p:'+k[1]+':'+a]:[a,b],['p:'+k[2]+':'+b]:[b,0]};onfT3UI()},k3);await shot(h,'three-team');
 await h.click('text=Send it');check(await wait(g,()=>(R.onf.t3||[]).length==1)&&await wait(g2,()=>(R.onf.t3||[]).length==1),'a 3-team trade reaches both');await g.evaluate(()=>offersUI());await shot(g,'three-offer');
 await g.evaluate(()=>onfSend({t:'t3a',id:R.onf.t3[0].id,ok:1}));await h.waitForTimeout(400);check(await h.evaluate(k=>R.pl.find(p=>p.id===k).tid===0,k3[0]),'nothing moves until all say yes');
 await g2.evaluate(()=>onfSend({t:'t3a',id:R.onf.t3[0].id,ok:1}));check(await wait(h,k=>R.pl.find(p=>p.id===k).tid===0,k3[2])&&await wait(g,k=>R.pl.find(p=>p.id===k).tid===0,k3[0])&&await wait(g2,k=>R.pl.find(p=>p.id===k).tid===0,k3[1]),'then all three players move');
 let d=await same(h,g);check(!d,'same league (friend 1)',d);d=await same(h,g2);check(!d,'same league (friend 2)',d);
 const t0=Date.now();while(Date.now()-t0<60000&&!await h.evaluate(()=>!!R.stage)){for(const p of[h,g,g2])await p.evaluate(()=>{const m=onfMatch(0);if(m&&!onfRec(m))onfSend({t:'sim'})});await h.waitForTimeout(80)}
 check(await h.evaluate(()=>R.ohist.se.length==1&&R.ohist.se[0].rows.length==3&&!!R.ohist.se[0].champ),'the season is in the trophy page');await g.waitForTimeout(400);await g.evaluate(()=>onfHistUI());await shot(g,'trophies');check(await g.evaluate(()=>/Trophy case/.test($('modal').textContent)&&/Season 1/.test($('modal').textContent)),'friends can see it');
 await close(h,g,g2)}

 if(want('resume')){
 const h=await open('Hosty'),g=await open('Guesty'),g2=await open('Third'),code=await create(h,0);await join(g,code,4);await join(g2,code,9);await pair(h,0,1);await g.waitForTimeout(400);
 const fr=p=>p.frames().find(f=>/match=1/.test(f.url())),clean=async p=>{const e=Date.now()+8000;while(!fr(p)&&Date.now()<e)await p.waitForTimeout(50);const f=fr(p);await f.waitForLoadState().catch(()=>{});return f.evaluate(()=>setInterval(()=>[...document.body.children].forEach(e=>{if(e.id!='golp'&&e.id!='gp2bar'&&+getComputedStyle(e).zIndex>=100)e.remove()}),200)).catch(()=>{})};
 const start=async()=>{await h.evaluate(()=>startGame());await g.evaluate(()=>startGame());await wait(h,()=>!!(ONF.fr&&ONF.fr.f));await wait(g,()=>!!(ONF.fr&&ONF.fr.f));await clean(h);await clean(g);return await wait(fr(h),()=>GP2.id&&G&&G.live,undefined,30000)&&await wait(fr(g),()=>GP2.me&&GOL.got,undefined,30000)};
 check(await start(),'the game is on');
 check(await wait(g2,()=>!!(R.onf.hh||[]).find(x=>x.code)),'a third person sees it is on');await g2.evaluate(()=>lobby());await shot(g2,'live-card');await g2.evaluate(()=>onfWatch(R.onf.hh.find(x=>x.code).code));await wait(g2,()=>!!ONF.fr.f);await clean(g2);
 check(await wait(fr(g2),()=>GOL.got&&GOL.cast&&!GP2.me,undefined,30000),'... and can watch it');check(await fr(h).evaluate(()=>GOL.guests.get(GP2.id).name=='Guesty'),'Player 2 is still the opponent');
 // move the game along: 3rd quarter, 14-10, 2nd and 6
 await fr(h).evaluate(()=>{$('modal').hidden=true;G.paused=0;G.ch=null;Object.assign(G,{q:3,clk:77,sc:[14,10],poss:'U',dir:1,los:48,nl:48,down:2,ytg:6,next:'same',run:false,to:[2,1]});const q=lineup(0).O[0];G.box[q.id]=newSS();G.box[q.id][SI.py]=123;window.parent._q=q.id;G.phase='pre';P.kr=0;P.kk=0;setup()});
 check(await wait(h,()=>(R.onf.gs||[]).some(x=>x.q==3&&x.sa+x.sb==24)),'the score reaches the league after each play');check(await wait(g2,()=>(R.onf.gs||[]).some(x=>x.q==3)),'... for everybody');await shot(g2,'watching');
 await g.evaluate(()=>onfPlayQuit());check(await wait(h,()=>!ONF.fr),'one leaves: it stops');await h.evaluate(()=>lobby());check(await h.evaluate(()=>/stopped at Q3 1:17/.test($('modal').textContent)),'the home page says where it picks up');await shot(h,'stopped');
 check(await wait(g2,()=>!ONF.fr,undefined,15000),'the watcher is back in the league');
 check(await start(),'both ready again');const r=await fr(h).evaluate(()=>({q:G.q,clk:G.clk|0,sc:G.sc,down:G.down,ytg:G.ytg,los:G.los,poss:G.poss,to:G.to,py:(G.box[window.parent._q]||[])[SI.py],ph:G.phase,mod:$('modal').hidden}));
 check(r.q==3&&r.clk>=70&&r.clk<=77&&r.sc.join()=='14,10'&&r.down==2&&r.ytg==6&&r.los==48&&r.poss=='U'&&r.to.join()=='2,1'&&r.py==123&&r.mod,'the game picks up where it stopped, stats too',JSON.stringify(r));
 await fr(h).evaluate(()=>snap());check(await wait(fr(h),()=>G.phase!='pre'),'and the next play runs');await h.waitForTimeout(1500);await shot(h,'resumed');await shot(g,'resumed-friend');
 await h.evaluate(()=>onfSend({t:'sim'}));await g2.evaluate(()=>{const m=onfMatch(0);if(!onfRec(m))onfSend({t:'sim'})});
 await fr(h).evaluate(()=>{$('modal').hidden=true;G.sc=[21,17];endGame()});check(await wait(g,()=>R.lg.wk==1),'the result ends the week');check(await h.evaluate(()=>!(R.onf.gs||[]).length&&!R.onfh.snap.length),'the stopped game is cleared');
 await close(h,g,g2)}

 if(want('fantasy')){
 const h=await open('Hosty'),g=await open('Guesty'),code=await create(h,0,1);check(await h.evaluate(()=>R.stage=='fan'&&!teamPl(0).length),'a fantasy league starts with empty teams');check(await join(g,code,4),'a friend joins before the draft');
 await shot(h,'fan-wait');await h.evaluate(()=>onfSend({t:'fgo'}));check(await wait(g,()=>R.onf.fan&&R.onf.fan.on&&R.onf.fan.i>0||onfFanWait().length>0),'the host starts it');
 // (count players on the team, not clicks: a second click before the first pick is back does nothing)
 let n=[0,0];for(let i=0;i<150&&Math.min(...n)<3;i++){for(const p of[h,g])await p.evaluate(()=>{if(R.stage!='fan'||!onfFanWait().includes(0))return;const b=[...document.querySelectorAll('#mainpg button')].find(x=>/fpick/.test(x.getAttribute('onclick')||''));if(b)b.click()});await h.waitForTimeout(80);n=await Promise.all([h,g].map(p=>p.evaluate(()=>teamPl(0).length)))}
 check(Math.min(...n)>=3,'both pick by hand, and the picks are on their teams',JSON.stringify(n));await shot(g,'fan-draft');
 for(const p of[h,g])await p.evaluate(()=>onfSend({t:'fauto',v:1}));check(await wait(h,()=>!R.stage,undefined,30000)&&await wait(g,()=>!R.stage,undefined,20000),'auto draft finishes it');
 const r=await h.evaluate(()=>{const o=[];for(let t=0;t<32;t++){const L=lineup(t);o.push([teamPl(t).length,payroll(t)<=R.cap+.5,GR.every(g=>teamPl(t).filter(p=>p.g==g).length>=NEED[g])])}return{min:Math.min(...o.map(x=>x[0])),max:Math.max(...o.map(x=>x[0])),cap:o.every(x=>x[1]),need:o.every(x=>x[2]),r:[...Array(32).keys()].map(t=>Math.round(teamR(t)))}});check(r.min>=30&&r.max<=46&&r.cap&&r.need,'every team is complete and under the cap',JSON.stringify(r));
 const d=await same(h,g);check(!d,'same league',d);await h.evaluate(()=>lobby());await shot(h,'fan-done');for(let i=0;i<3&&await h.evaluate(()=>R.lg.wk)==0;i++){await h.evaluate(()=>simGame());await g.evaluate(()=>simGame());await h.waitForTimeout(500)}check(await h.evaluate(()=>R.lg.wk)==1,'the first week plays');
 await close(h,g)}
 await T.done()})().catch(e=>{console.error(e);process.exit(1)});
