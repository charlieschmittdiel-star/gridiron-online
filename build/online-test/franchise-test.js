// Online test for Gridiron Lab: Online franchise (online/franchise.html). Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/franchise-test.js [--shots DIR] [--part league|season|match|extra]     (from the repo root)
//
// Four parts, which can run at the same time (each has its own server and browser):
//   league  a league is made and gives a code; two friends join and pick teams; everybody has the same league; the week
//           waits for everybody; trades are the receiver's choice; a made-up change is refused; leaving hands the team to
//           the computer and coming back returns it; the host closes, opens the save again, and friends get their teams;
//           the offline save is never touched
//   season  a whole season with one friend, simmed: playoffs, the draft, re-signing, free agency, the next season
//   match   two people play each other: nothing starts until both are in; the result counts for both; leaving it stops it
//   extra   a friend's everyday moves (trade with a computer team, cut, sign, hire, depth chart, team name) reach everybody;
//           two friends play each other without the host; a connection that drops in that game comes back; joining in
//           the offseason; the computer takes over a friend whose connection stays away
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null),PART=arg('--part',null),want=p=>!PART||PART==p;
// wait until f is true (an error while the page is still loading counts as "not yet")
const wait=async(p,f,a,ms)=>{const end=Date.now()+(ms||12000);while(Date.now()<end){try{if(await p.evaluate(f,a===undefined?null:a))return true}catch(e){}await new Promise(r=>setTimeout(r,60))}return false};
(async()=>{
 const T=await setup(),{check}=T;T.PAGE=T.PAGE.replace('football.html?solo=1&','franchise.html?');
 const shot=async(p,n)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,n+'.png')})}};
 const open=async(tag,store,q)=>{const p=await T.open(tag,{goName:tag,...store},q);p.on('dialog',d=>d.accept());return p};
 // the same league on both? (a friend's copy, turned back into league numbers)
 const same=async(h,g)=>{const f=()=>{const k=ONF.me,c=onfClone({pl:R.pl,...Object.fromEntries(onfTops().map(x=>[x,x=='lg'?{...R.lg,res:0}:R[x]]))});
   c.pl.forEach(p=>{ONF_MINE.forEach(x=>delete p[x]);onfSwPl(p,k)});for(const x in c)if(x!='pl')c[x]=onfSwTop(x,c[x],k);c.pl.sort((a,b)=>a.id-b.id);
   const srt=o=>o&&typeof o=='object'&&!Array.isArray(o)?Object.fromEntries(Object.keys(o).sort().map(x=>[x,srt(o[x])])):Array.isArray(o)?o.map(srt):o;const o={};for(const x in c)o[x]=JSON.stringify(srt(c[x]));return o};
  await h.evaluate(()=>onfFlush());await g.evaluate(()=>onfFlush());await h.waitForTimeout(500);const a=await h.evaluate(f),b=await g.evaluate(f),bad=[];
  for(const x of new Set([...Object.keys(a),...Object.keys(b)]))if(a[x]!==b[x]){let i=0;while(a[x]&&b[x]&&a[x][i]===b[x][i])i++;bad.push(x+': '+(a[x]||'-').slice(Math.max(0,i-60),i+60)+' / '+(b[x]||'-').slice(Math.max(0,i-60),i+60))}return bad};
 const create=async(h,team)=>{await h.click('text=Create a league');await h.waitForSelector('.onfg');await shot(h,'new-league');await h.locator('.onfg button').nth(team).click();await wait(h,()=>ONF.on&&ONF.code);return h.evaluate(()=>ONF.code)};
 const join=async(g,code,team)=>{await g.fill('#onfcd',code);await g.click('.onfcols section:nth-child(2) button');await wait(g,()=>ONF.lob);await shot(g,'pick-team');await g.locator('.onfg button:not([disabled])').nth(team).click();return wait(g,()=>ONF.on&&!ONF.lost)};
 const simAll=async ps=>{for(const p of ps)await p.evaluate(()=>{const m=onfMatch(0);if(m&&!onfRec(m)&&!(onfHum(onfOpp(m,0))&&(R.onf.hh||[]).some(h=>h.i[0])))simGame()})};

 if(want('league')){
 const OFF=JSON.stringify({marker:'my offline league'});
 const h=await open('Hosty',{}),g=await open('Guesty',{}),g2=await open('Third',{});
 await h.evaluate(o=>localStorage.setItem('gdtest',o),OFF);
 const raw=()=>{const f=document.createElement('iframe');document.body.appendChild(f);const s=f.contentWindow.localStorage,o={};for(let i=0;i<s.length;i++){const k=s.key(i);o[k]=s.getItem(k)}f.remove();return Object.keys(o).filter(k=>/^gd3|^gdhl_gd3|^gdslot_|^gdmode$/.test(k))};
 await shot(h,'start');const code=await create(h,3);
 check(/^[A-Z0-9]{4}$/.test(code)&&await h.evaluate(()=>/join code|this code/i.test($('onfov').textContent)&&$('onfov').textContent.includes(ONF.code)),'making a league pops up a join code',code);await shot(h,'code');
 await h.click('text=Go to my team');check(await join(g,code,5),'a friend joins with the code and picks a team');check(await join(g2,code,9),'a second friend joins too');
 await h.waitForTimeout(500);let d=await same(h,g);check(!d.length,'friend 1 has the same league as the host',d.join(' | ').slice(0,500));d=await same(h,g2);check(!d.length,'friend 2 too',d.join(' | ').slice(0,500));
 check(await g.evaluate(()=>R.lg.t[0].n)!==await h.evaluate(()=>R.lg.t[0].n),"each has their own team in the 'you' place",await g.evaluate(()=>R.lg.t[0].n));
 await shot(h,'host-home');await shot(g,'friend-home');
 // the week waits. (make sure this week's three games are against computer teams: move on past any that are not)
 const hh=()=>h.evaluate(()=>onfHumans().some(k=>{const m=onfMatch(k);return m&&m.every(onfHum)}));
 for(let i=0;i<4&&await hh();i++){const w=await h.evaluate(()=>R.lg.wk);for(let j=0;j<4&&await h.evaluate(()=>R.lg.wk)==w;j++){await simAll([h,g,g2]);await h.waitForTimeout(400)}}
 const wk=await h.evaluate(()=>R.lg.wk);
 await h.evaluate(()=>simGame());await g.evaluate(()=>simGame());await h.waitForTimeout(700);
 check(await h.evaluate(()=>R.lg.wk)==wk&&await g.evaluate(()=>R.lg.wk)==wk,'the week does not end while somebody still has to play');
 check(/Waiting for Third/.test(await h.evaluate(()=>onfWait())),'... and it says who',await h.evaluate(()=>onfWait()));await shot(h,'waiting');
 await h.evaluate(()=>{simGame();startGame()});check(await h.evaluate(w=>R.lg.wk==w&&!(G&&G.live),wk),'nobody can play or sim ahead');
 await g2.evaluate(()=>simGame());check(await wait(h,w=>R.lg.wk==w+1,wk)&&await wait(g,w=>R.lg.wk==w+1,wk),'everybody has played: the next week starts for all');
 for(const[n,p]of[['host',h],['friend 1',g],['friend 2',g2]]){const r=await p.evaluate(()=>{const t=R.lg.t[0];return{g:t.w+t.l+t.t,res:(R.lg.res||[]).length,wk:R.lg.wk,news:R.news.length}});check(r.g==r.wk&&r.res>=1,n+' has the result in their record',JSON.stringify(r))}
 d=await same(h,g);check(!d.length,'still the same league',d.join(' | ').slice(0,500));
 // a friend plays a real game to the end against the computer
 await g.evaluate(()=>{const m=onfMatch(0);if(!onfHum(onfOpp(m,0)))startGame()});if(await g.evaluate(()=>!!(G&&G.live))){
  check(await wait(h,()=>onfHumans().some(k=>R.onf.seats[k].pl)),'the host sees that a friend is playing');
  await g.evaluate(()=>{$('modal').hidden=true;G.sc=[24,17];endGame()});await h.waitForTimeout(600);
  const r=await h.evaluate(()=>{const g=(R.onf.gm||[]).find(x=>x.a&&x.sa==24&&x.sb==17);return g&&g.w==g.a});check(!!r,'a game a friend played counts as they played it');
  await g.evaluate(()=>lobby())}
 // trades: the receiver decides
 const T1=async()=>g.evaluate(()=>{const o=onfSw(0,ONF.me),mine=teamPl(0).filter(p=>p.g=='K')[0]||teamPl(0)[0],his=teamPl(o).filter(p=>p.g=='K')[0]||teamPl(o)[0];VW.tr={t:o,a:[mine.id],b:[his.id],pa:[],pb:[]};const e=tradeEval(VW.tr);tradeDo();return{mine:mine.id,his:his.id,e}});
 let t=await T1();check(t.e.ok,'a trade to a friend can be sent',t.e.msg);
 check(await wait(h,()=>(R.onf.tr||[]).length==1),'the offer reaches the host');
 check(await h.evaluate(t=>R.pl.find(p=>p.id==t.his).tid===0,t),'nothing moves before they answer');await h.evaluate(()=>offersUI());await shot(h,'offer');
 await h.click('text=Decline');await g.waitForTimeout(500);check(await g.evaluate(t=>!(R.onf.tr||[]).length&&R.pl.find(p=>p.id==t.his).tid!==0,t),'declined: nobody moved');
 t=await T1();await wait(h,()=>(R.onf.tr||[]).length==1);await h.evaluate(()=>offersUI());await h.click('.onftr >> text=Accept');
 check(await wait(g,t=>R.pl.find(p=>p.id==t.his).tid===0&&R.pl.find(p=>p.id==t.mine).tid!==0,t),'accepted: the players change teams for everybody');
 // host -> friend, answered by the friend
 await h.evaluate(()=>{const k=onfHumans()[2],a=teamPl(0).find(p=>p.g=='P')||teamPl(0)[1],b=teamPl(k).find(p=>p.g=='P')||teamPl(k)[1];window._t=[a.id,b.id,k];VW.tr={t:k,a:[a.id],b:[b.id],pa:[],pb:[]};tradeDo()});
 const who=await h.evaluate(()=>onfNm(window._t[2])),rcv=who=='Guesty'?g:g2;check(await wait(rcv,()=>(R.onf.tr||[]).some(x=>x.t===0)),'an offer from the host reaches the friend');
 await rcv.evaluate(()=>onfTrAns(R.onf.tr.find(x=>x.t===0).id,1));check(await wait(h,()=>R.pl.find(p=>p.id==window._t[1]).tid===0),'... who accepts it');
 // two people sign the same free agent
 const fa=await h.evaluate(()=>{let p=R.pl.filter(p=>p.tid==-1).sort((a,b)=>a.sal-b.sal)[0];if(!p){p=teamPl(onfHumans().length?31:31)[0];p.tid=-1;save();onfFlush()}return p.id});await g.waitForTimeout(400);
 const sign=id=>{const p=R.pl.find(q=>q.id==id);p.tid=0;save();onfFlush()};await Promise.all([g.evaluate(sign,fa),g2.evaluate(sign,fa)]);await h.waitForTimeout(900);
 const own=await Promise.all([g,g2].map(p=>p.evaluate(id=>R.pl.find(q=>q.id==id).tid===0,fa)));check(own.filter(Boolean).length==1,'two friends sign the same player at once: only one gets him',own.join());
 // a made-up change: taking the host's player
 const st=await h.evaluate(()=>teamPl(0)[0].id);await g.evaluate(sign,st);await h.waitForTimeout(700);
 check(await h.evaluate(id=>R.pl.find(q=>q.id==id).tid===0,st)&&await g.evaluate(id=>R.pl.find(q=>q.id==id).tid!==0,st),"a friend can't take a player off somebody else's team");
 d=await same(h,g);check(!d.length,'friend 1 still has the same league',d.join(' | ').slice(0,500));d=await same(h,g2);check(!d.length,'friend 2 too',d.join(' | ').slice(0,500));
 // a page that is refreshed gets its team back
 const team2=await g2.evaluate(()=>R.lg.t[0].n);await g2.reload();check(await wait(g2,()=>ONF.on)&&await g2.evaluate(()=>R.lg.t[0].n)==team2,'refreshing the page: straight back into the same team');
 // leaving: the computer takes over, and they can come back
 const team1=await g.evaluate(()=>R.lg.t[0].n);await g.evaluate(()=>onfLeave());
 check(await wait(h,n=>!onfHumans().some(k=>R.lg.t[k].n==n),team1),'a friend leaves: the computer runs their team');
 await wait(g,()=>$('onfcd')&&!ONF.on);await g.fill('#onfcd',code);await g.click('.onfcols section:nth-child(2) button');check(await wait(g,()=>ONF.on)&&await g.evaluate(()=>R.lg.t[0].n)==team1,'they come back with the code: their team again');
 // the host closes the league and opens it again
 const before=await h.evaluate(()=>({wk:R.lg.wk,t:R.lg.t[0].n,s:R.season}));await h.evaluate(()=>onfLeave());
 check(await wait(g,()=>!ONF.on&&/closed the league/.test($('onfov').textContent)),'the host leaves: friends are told the league is saved');await shot(g,'closed');
 await wait(h,()=>!ONF.on&&$('onfov').textContent.includes('Your leagues')&&!!document.querySelector('#onfov table'));
 check(await h.evaluate(c=>$('onfov').textContent.includes(c),code),'the host has it in their online saves');await shot(h,'saves');
 await h.click('#onfov table >> text=Open');check(await wait(h,()=>ONF.on&&NET.code,undefined,40000),'the save opens with the same code');
 const after=await h.evaluate(()=>({wk:R.lg.wk,t:R.lg.t[0].n,s:R.season}));check(JSON.stringify(before)==JSON.stringify(after)&&await h.evaluate(()=>NET.code)==code,'... where it was',JSON.stringify(after));
 await g.fill('#onfcd',code);await g.click('.onfcols section:nth-child(2) button');check(await wait(g,()=>ONF.on)&&await g.evaluate(()=>R.lg.t[0].n)==team1,'a friend is back in their team');
 await h.reload();check(await wait(h,()=>ONF.on&&NET.code,undefined,40000),'the host refreshes: the league opens again by itself');check(await wait(g,()=>ONF.on&&!ONF.lost,undefined,40000),'... and friends get back in by themselves');
 check(!(await h.evaluate(raw)).length&&!(await g.evaluate(raw)).length,'nothing of the league is in the offline save',JSON.stringify(await h.evaluate(raw)));
 // the offline game's list of saves
 const o=await h.context().newPage();await o.goto(T.PAGE.replace(/online\/franchise.*/,'index.html'));await o.waitForTimeout(1500);await o.evaluate(()=>{R.tmPick&&tmPick(0);settingsUI()});await o.waitForTimeout(800);
 check(await o.evaluate(c=>{const b=$('slotbox');return!!b&&/Online franchise/.test(b.textContent)&&b.textContent.includes(c)},code),'the offline game lists it under Online franchise');
 if(SHOTS){await o.evaluate(()=>{[...document.body.children].forEach(e=>{if(+getComputedStyle(e).zIndex>=100)e.remove()});$('slotbox').scrollIntoView()});await shot(o,'offline-saves')}
 await o.close();await h.context().close();await g.context().close();await g2.context().close()}

 if(want('season')){
 const h=await open('Hosty',{}),g=await open('Guesty',{});const code=await create(h,0);await h.click('text=Go to my team');check(await join(g,code,20),'season: a friend joins');
 const t0=Date.now();let po=0;while(Date.now()-t0<90000&&!await h.evaluate(()=>!!R.stage)){await simAll([h,g]);await h.waitForTimeout(120);po=Math.max(po,await h.evaluate(()=>R.lg.po?R.lg.po.rd+1:0))}
 check(await h.evaluate(()=>R.stage=='draft')&&await wait(g,()=>R.stage=='draft'),'the season and the playoffs are played out, and the draft starts',`${((Date.now()-t0)/1000)|0} s`);
 for(const[n,p]of[['host',h],['friend',g]]){const r=await p.evaluate(()=>{const x=(R.hist||[]).slice(-1)[0],t=R.lg.t[0];return{x,rec:rec3(t),s:R.season,bal:R.fin&&R.fin.bal!=null}});check(r.x&&r.x.s==r.s,n+"'s own season history is written",JSON.stringify(r))}
 let d=await same(h,g);check(!d.length,'same league after the season',d.join(' | ').slice(0,500));
 check(await wait(g,()=>/Season \d+ is over/.test($('modal').textContent)),'the friend sees the season summary');await shot(g,'season-over');await shot(h,'season-over-host');
 // the draft: by hand, both
 let picks={h:0,g:0};for(let i=0;i<60&&await h.evaluate(()=>R.stage=='draft');i++){for(const[k,p]of[['h',h],['g',g]])if(await p.evaluate(()=>{const d=R.dr;if(!d||R.stage!='draft'||!d.order[d.cur]||d.order[d.cur].own!==0)return false;if(d.order[d.cur].rd>3){onfSend({t:'auto',v:1});return true}const q=R.pl.filter(p=>p.tid==-2)[0];makePick(q);return true}))picks[k]++;if(i==1){await g.evaluate(()=>draftUI());await shot(g,'draft')}await h.waitForTimeout(150)}
 check(await h.evaluate(()=>R.stage=='resign')&&picks.h>1&&picks.g>1,'both draft, then re-signing starts',JSON.stringify(picks));await wait(g,()=>R.stage=='resign');await shot(g,'resign');
 await g.evaluate(()=>resignDone());await h.waitForTimeout(400);check(await h.evaluate(()=>R.stage=='resign'),'free agency waits for everybody to finish re-signing');
 await h.evaluate(()=>resignDone());check(await wait(g,()=>R.stage=='fa'),'then it opens for all');
 await g.evaluate(()=>faDay(7));await h.waitForTimeout(400);check(await h.evaluate(()=>R.fa.day)<7,'days wait for everybody');await h.evaluate(()=>faDay(1));await h.waitForTimeout(500);check(await g.evaluate(()=>R.fa.day)==await h.evaluate(()=>R.fa.day),'... and go to the day everybody asked for','day '+await g.evaluate(()=>R.fa.day));
 await g.evaluate(()=>faUI());await shot(g,'fa');const s=await h.evaluate(()=>R.season);await h.evaluate(()=>faEnd());await g.evaluate(()=>faEnd());
 check(await wait(h,s=>R.season==s+1&&!R.stage,s)&&await wait(g,s=>R.season==s+1&&!R.stage,s),'the next season starts for both');
 d=await same(h,g);check(!d.length,'same league in the new season',d.join(' | ').slice(0,500));
 for(const[n,p]of[['host',h],['friend',g]]){const r=await p.evaluate(()=>({n:teamPl(0).length,res:(R.lg.res||[]).length,msg:lastMsg.slice(0,60)}));check(r.n>=22&&!r.res,n+' is ready for it',JSON.stringify(r))}
 await simAll([h,g]);await h.waitForTimeout(400);if(await h.evaluate(()=>R.lg.wk)==0){await simAll([h,g]);await h.waitForTimeout(400)}check(await h.evaluate(()=>R.lg.wk)==1,'and its first week plays');await h.context().close();await g.context().close()}

 if(want('match')){
 const h=await open('Hosty',{}),g=await open('Guesty',{});const code=await create(h,0);await h.click('text=Go to my team');await join(g,code,2);
 // put the two teams against each other this week
 await h.evaluate(()=>{const k=onfHumans()[1],w=R.lg.sched[R.lg.wk],a=w.find(m=>m.includes(0)),b=w.find(m=>m.includes(k));if(a!==b){const o=onfOpp(a,0),q=onfOpp(b,k);w[w.indexOf(a)]=[0,k];w[w.indexOf(b)]=[o,q]}save();onfFlush();lobby()});await g.waitForTimeout(500);
 await h.evaluate(()=>startGame());await h.waitForTimeout(700);
 check(await h.evaluate(()=>!ONF.fr&&!(G&&G.live)&&/locker room/.test($('modal').textContent)),'one is ready: the game does not start');await shot(h,'locker-room');await shot(g,'opponent-waiting');
 check(await g.evaluate(()=>/waiting for you/.test($('modal').textContent)),'the other one is told');
 await g.evaluate(()=>startGame());check(await wait(h,()=>!!(ONF.fr&&ONF.fr.f))&&await wait(g,()=>!!(ONF.fr&&ONF.fr.f)),'both ready: the game opens for both');
 const fr=p=>p.frames().find(f=>/match=1/.test(f.url())),clean=f=>f.evaluate(()=>setInterval(()=>[...document.body.children].forEach(e=>{if(e.id!='golp'&&e.id!='gp2bar'&&+getComputedStyle(e).zIndex>=100)e.remove()}),200)).catch(()=>{});
 await clean(fr(h));await clean(fr(g));
 check(await wait(fr(h),()=>GP2.id&&G&&G.live,undefined,30000)&&await wait(fr(g),()=>GOL.got&&GOL.cast&&GP2.me,undefined,30000),'the friend is Player 2 and the game is on');
 check(await fr(h).evaluate(()=>R.lg.t[G.opp.i].n)==await g.evaluate(()=>R.lg.t[0].n),"the host plays the friend's team");
 await fr(h).evaluate(()=>{const b=[...document.querySelectorAll('#modal button')].find(x=>/coin\(/.test(x.getAttribute('onclick')||''));if(b)b.click()});await h.waitForTimeout(2500);await shot(h,'game-host');await shot(g,'game-friend');
 // leaving stops it
 await g.evaluate(()=>onfPlayQuit());check(await wait(h,()=>!ONF.fr)&&await h.evaluate(()=>onfPending(0)),'one leaves the game: it ends for both and still has to be played');
 await h.evaluate(()=>startGame());await g.evaluate(()=>startGame());await wait(h,()=>!!(ONF.fr&&ONF.fr.f));await wait(g,()=>!!(ONF.fr&&ONF.fr.f));await clean(fr(h));await clean(fr(g));
 check(await wait(fr(h),()=>GP2.id&&G&&G.live,undefined,30000),'they play again');const wk=await h.evaluate(()=>R.lg.wk);
 await fr(h).evaluate(()=>{$('modal').hidden=true;const q=teamPl(0).find(p=>p.g=='QB');G.box=G.box||{};G.box[q.id]=G.box[q.id]||newSS();G.box[q.id][SI.py]=321;window.parent._q=q.id;G.sc=[21,28];endGame()});
 check(await wait(h,w=>R.lg.wk==w+1,wk)&&await wait(g,w=>R.lg.wk==w+1,wk),'the result ends the week');
 const a=await h.evaluate(()=>({t:R.lg.t[0],r:R.lg.res.slice(-1)[0],b:(R.box||[]).slice(-1)[0],py:R.pl.find(p=>p.id==window._q).ss[SI.py]})),b=await g.evaluate(()=>({t:R.lg.t[0],r:R.lg.res.slice(-1)[0],b:(R.box||[]).slice(-1)[0]}));
 check(a.t.l==1&&b.t.w==1&&a.r.a==21&&b.r.a==28,'a loss for one, a win for the other',JSON.stringify([a.r,b.r]));check(a.py==321,'the stats of the game count',''+a.py);
 check(a.b&&b.b&&a.b.a==21&&b.b.a==28,'both have the box score');await shot(g,'after-friend');
 check(await g.evaluate(()=>!ONF.fr&&/Final/.test($('modal').textContent)),'the friend sees the final score');
 await fr(h).evaluate(()=>lobby()).catch(()=>{});check(await wait(h,()=>!ONF.fr),'the host goes back to the league');
 const d=await same(h,g);check(!d.length,'same league after the game',d.join(' | ').slice(0,500))}
 if(want('extra')){
 const h=await open('Hosty',{}),g=await open('Guesty',{}),g2=await open('Third',{});const code=await create(h,0);await h.click('text=Go to my team');await join(g,code,2);await join(g2,code,4);
 const m=await g.evaluate(()=>{const out={},cpu=[...Array(32).keys()].find(t=>t&&!onfHum(t));const a=teamPl(0).slice().sort((x,y)=>ovr(y)-ovr(x)).find(p=>p.sal<8&&!p.neg),b=teamPl(cpu).slice().sort((x,y)=>ovr(x)-ovr(y)).find(p=>p.sal<=a.sal);const pk=R.picks.find(k=>k.own===0);
   VW.tr={t:cpu,a:[a.id],b:[b.id],pa:[pkKey(pk)],pb:[]};const e=tradeEval(VW.tr);tradeDo();out.trade=e.ok&&b.tid===0&&a.tid===cpu&&pk.own===cpu;out.msg=e.msg;out.b=b.id;
   const cut=teamPl(0).filter(p=>p!==b).sort((x,y)=>x.sal-y.sal)[0];rel(cut.id);out.cut=cut.id;out.cutT=cut.tid;
   R.pts=20;hire('oc');out.oc=R.st.oc;const q=teamPl(0).filter(p=>p.g=='WR').map(p=>p.id).reverse();R.dAuto.WR=0;R.depth.WR=q;out.wr=q[0];R.lg.t[0].n='Testers <b>';save();onfFlush();return out});
 await h.waitForTimeout(600);const r=await h.evaluate(m=>{const k=onfHumans()[1],P=id=>R.pl.find(p=>p.id===id);return{b:P(m.b).tid===k,cut:P(m.cut)?P(m.cut).tid:-1,oc:R.cst[k].oc,priv:R.onfh.priv[k].st.oc,wr:depthOrder(k,'WR')[0].id===m.wr,n:R.lg.t[k].n}},m);
 check(m.trade&&r.b,'a friend trades with a computer team, a pick too',m.msg);check(m.cutT!==0&&r.cut!==0,'a player they cut is gone for everybody');check(r.oc===m.oc&&r.priv===m.oc,'a coach they hire counts in the league',JSON.stringify([m.oc,r]));
 check(r.wr,'their depth chart is used in everybody\'s games');check(/^Testers /.test(r.n)&&!/[<>]/.test(r.n),'their team name shows for all, without HTML in it',r.n);
 let d=await same(h,g);check(!d.length,'same league (friend 1)',d.join(' | ').slice(0,500));d=await same(h,g2);check(!d.length,'same league (friend 2)',d.join(' | ').slice(0,500));
 // two friends against each other, the host not involved
 await h.evaluate(()=>{const[,k,q]=onfHumans(),w=R.lg.sched[R.lg.wk],T=[0,k,q],ms=w.filter(m=>m.some(t=>T.includes(t))),rest=ms.flat().filter(t=>!T.includes(t));const ps=[[k,q],[0,rest.shift()]];while(rest.length>1)ps.push([rest.shift(),rest.shift()]);ms.forEach((m,i)=>{const x=ps[i];if(x){m[0]=x[0];m[1]=x[1]}else w.splice(w.indexOf(m),1)});save();onfFlush();simGame()});await h.waitForTimeout(500);
 await g.evaluate(()=>startGame());await g2.evaluate(()=>startGame());
 const fr=p=>p.frames().find(f=>/match=1/.test(f.url())),has=p=>wait(p,()=>!!(ONF.fr&&ONF.fr.f));check(await has(g)&&await has(g2)&&!await h.evaluate(()=>!!ONF.fr),'two friends play each other; the host is not in it');
 check(await wait(fr(g),()=>GP2.id&&G&&G.live,undefined,30000)&&await wait(fr(g2),()=>GP2.me&&GOL.got,undefined,30000),'... and both are in');
 // the game's own connection drops: back in by itself
 await fr(g2).evaluate(()=>{const c=NET.host;if(c&&c.peerConnection)c.peerConnection.close()});check(await wait(fr(g),()=>!!GP2.hold||!GP2.id,undefined,12000),'the connection drops: the game waits');await shot(g,'game-waits');
 await new Promise(r=>setTimeout(r,1500));const back=async()=>{const e=Date.now()+25000;while(Date.now()<e){const f=fr(g2);if(f&&await f.evaluate(()=>typeof GP2!='undefined'&&GP2.me&&GOL.got).catch(()=>0)&&await fr(g).evaluate(()=>GP2.id&&!GP2.hold&&G.live).catch(()=>0))return true;await new Promise(r=>setTimeout(r,200))}return false};
 check(await back(),'they get back in and are Player 2 again');
 await fr(g).evaluate(()=>{$('modal').hidden=true;G.sc=[10,3];endGame()});check(await wait(h,()=>R.lg.wk==1)&&await wait(g2,()=>R.lg.wk==1),'the result reaches the host and ends the week');
 const w=await Promise.all([g,g2].map(p=>p.evaluate(()=>[R.lg.t[0].w,R.lg.t[0].l].join('-'))));check(w.join()=='1-0,0-1','a win and a loss',w.join());d=await same(h,g2);check(!d.length,'same league after it',d.join(' | ').slice(0,500));
 // a friend whose connection stays away
 await h.evaluate(()=>{ONF.hold.clear()});await g2.context().close();check(await wait(h,()=>ONF.hold.size>0||onfHumans().length<3,undefined,15000),'a friend disappears: their team waits');await h.evaluate(()=>{ONF.hold.forEach((t,k)=>ONF.hold.set(k,0))});
 check(await wait(h,()=>onfHumans().length==2),'... then the computer takes it');
 // joining in the offseason
 const t0=Date.now();while(Date.now()-t0<60000&&!await h.evaluate(()=>!!R.stage)){await simAll([h,g]);await h.waitForTimeout(80)}
 const n=await open('Newby',{});check(await join(n,code,7)&&await wait(n,()=>R.stage=='draft'),'somebody new joins during the draft');
 for(const p of[h,g,n])await p.evaluate(()=>onfSend({t:'auto',v:1}));check(await wait(n,()=>R.stage=='resign'),'auto draft works for everybody');
 const s=await n.evaluate(()=>{const p=teamPl(0).filter(p=>p.exp<=R.season)[0];return{left:teamPl(0).filter(p=>p.exp<=R.season).length,id:p&&p.id}});
 for(const p of[h,g,n])await p.evaluate(()=>resignDone());check(await wait(n,()=>R.stage=='fa')&&await h.evaluate(id=>!id||R.pl.find(p=>p.id==id).tid==-1,s.id),'players nobody re-signed become free agents',JSON.stringify(s));
 const sg=await n.evaluate(()=>{const p=R.pl.filter(p=>p.tid==-1).sort((a,b)=>a.sal-b.sal)[0];p.tid=0;p.exp=R.season+1;save();onfFlush();return p.id});await h.waitForTimeout(500);check(await h.evaluate(id=>onfHum(R.pl.find(p=>p.id==id).tid),sg),'and can be signed');
 for(const p of[h,g,n])await p.evaluate(()=>faEnd());check(await wait(n,()=>!R.stage&&R.season==2,undefined,20000),'the next season starts');d=await same(h,n);check(!d.length,'same league',d.join(' | ').slice(0,500));
 await h.context().close();await g.context().close();await n.context().close()}
 await T.done()})().catch(e=>{console.error(e);process.exit(1)});
