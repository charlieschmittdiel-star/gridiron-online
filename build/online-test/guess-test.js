// Online test for Gridiron Lab (football): guessing the play on defense (dguess.js), for both players. Not part of the
// game download.
//
//   node build/online-test/guess-test.js [--shots DIR]     (from the repo root, after npm install here; about 20 seconds)
//
// Player 2's menu opens with G, their guess reaches the host and their own screen and nothing of it shows on the host's;
// C takes it back; the same the other way round; "up" on Player 2's screen is "down" on the host's; the menu goes away
// at the snap, the one who guessed is told how it went, the other one isn't, and the next down starts without a guess.
const {setup,arg}=require('./lib.js'),path=require('path'),SHOTS=arg('--shots',null);
(async()=>{const T=await setup(),{check}=T,h=await T.open('host',{goName:'Hosty'}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(500);await T.connect(h,g);
 await g.click('#gp2j');await g.waitForFunction(()=>document.body.classList.contains('golp2'),null,{timeout:5000});
 for(let i=0;i<6&&await T.popup(h);i++)await h.waitForTimeout(200);
 const set=async(poss,play)=>{await h.evaluate(([poss,play])=>{const d=poss=='U'?1:-1;$('modal').hidden=true;
   Object.assign(G,{live:1,phase:'pre',ch:null,two:0,q:2,clk:600,poss,dir:d,los:60-d*15,nl:60-d*15,down:1,ytg:10,run:false,fake:null,stPre:null,st4:null});GV.pv=null;GV.g=null;setup();$('modal').hidden=true;
   if(poss=='U')applyPlay(play);else gvMsg({t:'play',n:play});G.pbOpen=false;GV.pv.G.pbOpen=false;ui()},[poss,play]);await g.waitForTimeout(700);await g.evaluate(()=>{$('tip')&&$('tip').style.display=='block'&&tipOK();G.pbOpen=false;ui()})};
 const both=()=>Promise.all([h.evaluate(()=>({g:G.guess||'',p2:gvPv().G.guess||'',on:$('dgm').classList.contains('on'),btn:($('plays').querySelector('[data-dg]')||{}).textContent||'',msg:G.msg})),g.evaluate(()=>({g:G.guess||'',on:$('dgm').classList.contains('on'),btn:($('plays').querySelector('[data-dg]')||{}).textContent||'',msg:G.msg,ph:G.phase}))]);
 const key=async(p,k)=>{await p.keyboard.press(k);await p.waitForTimeout(350)};
 // Player 2 on defense
 await set('U','Inside Zone');await key(g,'g');let[a,b]=await both();
 check(b.on&&!a.on&&!a.btn&&/Guess play/.test(b.btn),"G opens Player 2's menu on their screen only",JSON.stringify([a,b]));
 await key(g,'a');[a,b]=await both();check(b.g=='p'&&b.btn=='Guess: Pass'&&a.p2=='p'&&!a.g&&!a.btn,'their guess counts, and the host sees nothing of it',JSON.stringify([a,b]));
 if(SHOTS){await g.screenshot({path:path.join(SHOTS,'guess-p2.png')});await h.screenshot({path:path.join(SHOTS,'guess-host.png')})}
 await key(g,'c');[a,b]=await both();check(!b.g&&!a.p2&&b.on,'C takes it back');
 await key(h,'g');[a,b]=await both();check(!a.on,'the host, on offense, has no menu');
 for(const[k,w,o]of[['w','u','d'],['s','d','u']]){await key(g,k);const q=await h.evaluate(()=>[gvPv().G.guess,dgCall()]);check(q[0]==w&&q[1]==o,`${k.toUpperCase()}: the other way up on the host's side of the field`,q.join())}
 await key(g,'d');await h.keyboard.press('Enter');await h.waitForTimeout(900);[a,b]=await both();const d=await h.evaluate(()=>P._dg&&[P._dg.g,P._dg.ok,P._dg.T.k]);
 check(d&&d[0]=='m'&&d[1]==1&&!b.on,'snap: the menu is gone and the guess was right',JSON.stringify(d));
 check(/^Called it/.test(b.msg)&&!/Called it/.test(a.msg),'only Player 2 is told',JSON.stringify([a.msg,b.msg]));
 // a run to one side means the same for both
 await set('U','Inside Zone');[a,b]=await both();check(!b.g&&!a.p2&&!b.on,'a new down starts without a guess');
 // Player 1 on defense
 await set('C','Slants');await key(g,'g');await key(h,'g');await key(h,'t');[a,b]=await both();check(a.on&&a.g=='t'&&!b.g&&!b.on&&!b.btn,"Player 1's guess doesn't show on Player 2's screen",JSON.stringify([a,b]));
 await key(h,'Backspace');await key(h,'a');await g.keyboard.press('Enter');await h.waitForTimeout(900);[a,b]=await both();const e=await h.evaluate(()=>P._dg&&[P._dg.g,P._dg.ok,P._dg.T.k]);
 check(e&&e.join()=='p,1,pass'&&!a.on,"Player 2's snap: Player 1's guess was right",JSON.stringify(e));check(/^Called it/.test(a.msg)&&!/Called it/.test(b.msg),'only Player 1 is told',JSON.stringify([a.msg,b.msg]));
 // the same outside run by both offenses, judged from the defense's side
 const L=[];for(const n of['Toss Rt','Toss Lt','Outside Run','Counter Rt'])for(const s of['U','C']){if(!await h.evaluate(n=>!!allP()[n],n))continue;await set(s,n);L.push(n+' '+s+' '+await h.evaluate(()=>{const t=dgTruth();return(t.lane||0)*(G.poss=='C'?-1:1)+'/'+(t.near||0)*(G.poss=='C'?-1:1)}))}
 let ok=L.length>1;for(let i=0;i<L.length;i+=2)ok=ok&&L[i].split(' ').pop()==L[i+1].split(' ').pop();check(ok,'outside runs go the same way for both offenses',L.join(', '));
 await T.done()})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
