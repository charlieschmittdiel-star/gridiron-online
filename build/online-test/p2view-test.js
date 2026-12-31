// Online test for Gridiron Lab (football): Player 2's screen, the parts p2-test.js and m3-test.js don't play through.
// Not part of the game download.
//
//   cd build/online-test && npm install        (once: the PeerJS server)
//   node build/online-test/p2view-test.js [--part a|b] [--shots DIR]     (from the repo root; no --part: both)
//
// Part a, the picture: turning the game around twice (gvFlip) gives the same game back, and so do taking Player 2's
// picture (gvState) and doing nothing as Player 2 (gvAs), checked over and over while plays run; the guest's players and
// ball are where the host's are, turned around; Player 2's lines say "you" and the host's name in the right places; the
// buttons before the snap (formation, tempo, throw type, disguise) change Player 2's side and never the host's.
// Part b, kicks and rules: Player 2's punt and field goal with the kick meter on their own screen (the meter stops where
// they saw it, and the host's taps do nothing); the host's punt, with Player 2's return call and fair catch (F); on a
// penalty by the host's team Player 2 picks accept or decline; the first-time tips; Escape opens the game's own menu, and the
// game waits until it is closed (or the host presses P).
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null),PART=arg('--part',null);
async function start(T){
 const h=await T.open('host',{goName:'Hosty',gdtut:JSON.stringify({pass:1,run:1,hot:1,def:1,carry:1,kick:1,onside:1,fourth:1})}),g=await T.open('guest',{goName:'Guesty'});
 await h.evaluate(()=>playNext());await h.waitForTimeout(800);await T.connect(h,g);
 await g.click('#gp2j');await g.waitForFunction(()=>document.body.classList.contains('golp2'),null,{timeout:5000}).catch(()=>{});
 T.check(await h.evaluate(()=>gp2Live()),'guest is Player 2');
 const until=async(cond,ms,what)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await h.evaluate(cond))return true;
   if(await T.popup(h)){await h.waitForTimeout(150);continue}
   const s=await h.evaluate(()=>({ph:G.phase,poss:G.poss,ch:G.ch&&G.ch.k}));
   if(s.ch=='p2')await g.evaluate(()=>{const b=document.querySelector('#plays [data-a]');if(b)b.click()});
   else if(s.ch)await h.evaluate(()=>{const b=document.querySelector('#plays [data-a]');if(b)b.click()});
   else if(s.ph=='pre')await(s.poss=='U'?h:g).keyboard.press('Enter');
   else if(s.ph=='kick'){await g.keyboard.press(' ');await h.keyboard.press(' ')}
   await h.waitForTimeout(150)}console.log('  ..   gave up waiting for '+what);return false};
 // set up a down on the host (away from the ends, so nothing special happens)
 const down=(poss,los,dn,ytg)=>h.evaluate(([poss,los,dn,ytg])=>{G.ch=null;G.two=0;Object.assign(G,{poss,dir:poss=='U'?1:-1,los,down:dn,ytg,q:2,clk:200,run:false,next:'same',nl:los});P&&(P.kr=0);G.phase='pre';setup();G.phase='pre';ui()},[poss,los,dn,ytg]);
 const shot=async(p,n)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,n+'.png')})}};
 return{h,g,until,down,shot}}
async function a(T){
 const{check}=T,{h,g,until,down,shot}=await start(T);
 // turned around twice, and with Player 2's picture taken: the same game (angles may differ by a full turn)
 await h.evaluate(()=>{window.BAD={};window.CNT=0;
  const all=()=>{const s=golState(),o={};s.m.forEach((v,k)=>o[k]=v[0]);s.pos.forEach((v,i)=>{const pl=P.off.length+P.def.length,a=i<pl*3&&i%3==2;o['pos'+i]=a?Math.round(((v%(2*Math.PI))+2*Math.PI)%(2*Math.PI)*20)%126:v});return o};
  const cmp=(a,b,w)=>{for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(a[k]!==b[k]&&!(/^pos/.test(k)&&Math.abs(a[k]-b[k])<1.01)&&!/\.(ha|eyA|dvsv|wbsv)$/.test(k)&&(a[k]||'null')!==(b[k]||'null'))BAD[w+' '+k]=[String(a[k]).slice(0,90),String(b[k]).slice(0,90)]};
  window.TURN=setInterval(()=>{if(!G||!P||!P.off||!GP2.id||G.rp)return;CNT++;const a=all();gvFlip();gvFlip();const b=all();cmp(a,b,'twice');gvState();const c=all();cmp(b,c,'picture');gvAs(()=>{});cmp(c,all(),'as')},90)});
 await g.evaluate(()=>{window.LINES=new Set();setInterval(()=>{if(G&&G.msg&&gvMine())LINES.add(G.msg)},60)});
 const t0=Date.now();let same=0,off=[];
 // (on a busy computer the plays take longer: up to 60 s for enough different lines)
 while(Date.now()-t0<28000||Date.now()-t0<60000&&await g.evaluate(()=>LINES.size<4)){
  await until(()=>G.phase=='play'&&P.t>.5&&!P.over,9000,'a play');
  const s=await h.evaluate(()=>GP2.id&&G.phase=='pre');if(s)continue;await h.waitForTimeout(400)}
 const tw=await h.evaluate(()=>{clearInterval(TURN);return{n:CNT,bad:BAD}});
 check(tw.n>80&&!Object.keys(tw.bad).length,'turning the game around and back changes nothing',tw.n+' times '+JSON.stringify(tw.bad).slice(0,600));
 const ln=await g.evaluate(()=>[...LINES]),odd=ln.filter(l=>/Guesty|\bCPU\b/.test(l));
 check(ln.length>3&&!odd.length&&ln.some(l=>/^\D*\d & \d+\. Defense shows|Hosty has the ball/.test(l)),"Player 2's screen calls them \"you\", and each down has their own line",odd.join(' | ')||ln.length+' different lines');
 // the same places, turned around (before a snap, when everyone stands still)
 await until(()=>G.phase=='pre'&&!G.ch&&$('modal').hidden,20000,'a quiet moment');await down('C',70,1,10);await g.waitForTimeout(900);
 const hp=await h.evaluate(()=>[...P.off,...P.def].map(p=>[120-p.x,53-p.y,p.t])),gp=await g.evaluate(()=>[...P.off,...P.def].map(p=>[p.x,p.y,p.t]));
 off=hp.map((p,i)=>Math.hypot(p[0]-gp[i][0],p[1]-gp[i][1]));same=hp.every((p,i)=>p[2]!=gp[i][2]);
 check(hp.length==gp.length&&same&&Math.max(...off)<.6,"the guest's players are the host's, turned around",`farthest off ${Math.max(...off).toFixed(2)} yards`);
 // lines, from the other side
 const tr=await h.evaluate(()=>['CPU called a timeout. The clock is stopped.','You called a timeout. The clock is stopped.','Timeout! The clock is stopped and you get a fresh play clock.','They take over deep in your end at the 6.','You take over at the 20.','FUMBLE RECOVERY! Run it back!','Flag: Holding on your offense.','CPU punter pinned them at the 3.','Gain of 7. 2nd & 3.','RPO: pull back on the field'].map(s=>gvTr(s)));
 const want=['You called a timeout. The clock is stopped.','Hosty called a timeout. The clock is stopped.','Hosty called a timeout. The clock is stopped.','You take over deep in their end at the 6.','They take over at the 20.','They recovered the fumble - chase him down!',"Flag: Holding on Hosty's offense.",'You punter','Gain of 7. 2nd & 3.',null];
 const badL=tr.map((t,i)=>i==7?null:t===want[i]?null:`${t} (not ${want[i]})`).filter(Boolean);
 check(!badL.length&&!/CPU/.test(tr[7]),"lines read right from Player 2's side",badL.join(' | ')||tr[7]);
 // buttons before the snap: Player 2's own, and only theirs
 const priv=()=>h.evaluate(()=>JSON.stringify([G.form||'Default',G.tt||'n',G.tempo||'n',G.hurry||0,G.dsg||'None',G.called,G.aud,G.lp,G.ldp]));
 const h0=await priv(),gs=()=>g.evaluate(()=>({form:G.form||'Default',tt:G.tt||'n',tempo:G.tempo||'n',dsg:G.dsg||'None'}));
 await g.evaluate(()=>{G.pbOpen=false;ui()});const g0=await gs();
 for(const k of['form','tt'])await g.click(`#plays [data-a="${k}"]`);await g.click('#plays [data-tm="nh"]');await g.waitForTimeout(500);
 const g1=await gs(),h1=await priv();
 check(g1.form!=g0.form&&g1.tt!=g0.tt&&g1.tempo=='nh'&&h1==h0,"formation, throw type and tempo change on Player 2's side only",JSON.stringify({g0,g1,h0,h1}));
 await shot(g,'p2v-pre');
 await g.keyboard.press('3');await g.waitForTimeout(500);
 const k=await g.evaluate(()=>({name:P.name,called:G.called}));check(k.called&&await h.evaluate(n=>P.name==n,k.name)&&await priv()==h0,'number keys pick from the playbook',JSON.stringify(k));
 const au0=await g.evaluate(()=>G.aud),ha0=await h.evaluate(()=>G.aud);
 await g.evaluate(()=>{const n=pbOrder(true).find(n=>n[0]!='§'&&n!=P.name);pickPlay(n,true)});await g.waitForTimeout(500);
 const au=await g.evaluate(()=>G.aud),ha=await h.evaluate(()=>G.aud);check(au==au0-1&&ha==ha0,"changing the play uses one of Player 2's audibles, not the host's",`Player 2: ${au0} to ${au}, the host: ${ha0} to ${ha}`);
 await down('U',50,1,10);await g.waitForTimeout(700);const h2=await priv();
 await g.evaluate(()=>{G.pbOpen=false;ui()});await g.click('#plays [data-a="dsg"]');await g.waitForTimeout(500);
 const ds=await gs();check(ds.dsg!='None'&&await priv()==h2,"Player 2's disguise is theirs",ds.dsg)}
async function b(T){
 const{check}=T,{h,g,until,down,shot}=await start(T);
 await until(()=>G.phase=='pre'&&!G.ch&&$('modal').hidden&&!P.kr,40000,'the first down');
 // Player 2 taps the kick meter when their screen shows a value over v (power) or near 0 (accuracy)
 const tap=(ph,lo,hi)=>g.evaluate(([ph,lo,hi])=>new Promise(ok=>{const t0=performance.now(),f=()=>{const kk=P&&P.kk,m=kk&&kk.m2,p=m?(m.done?'':m.ph):kk&&kk.st,v=kk&&(ph=='pow'?kk.pow:kk.acc);
   if(p==ph&&v>=lo&&v<=hi&&performance.now()-t0>120){kickTap();return ok({v,after:Math.round(performance.now()-t0)})}if(performance.now()-t0>7000)return ok(null);requestAnimationFrame(f)};f()}),[ph,lo,hi]);
 // a field goal by Player 2
 await down('C',32,4,8);await g.waitForFunction(()=>G.poss=='U'&&G.down==4,null,{timeout:4000}).catch(()=>{});
 await g.waitForTimeout(400);await shot(g,'p2v-4th');await g.click('#plays [data-a="fg"],#pb [data-a="fg"]');await g.waitForTimeout(500);await g.keyboard.press('Enter');
 await h.waitForFunction(()=>G.phase=='kick',null,{timeout:5000}).catch(()=>{});
 await h.keyboard.press(' ');await h.waitForTimeout(150);
 const p0=await h.evaluate(()=>({st:P.kk&&P.kk.st,u:P.kk&&P.kk.u,ph:P.kk&&P.kk.m2&&P.kk.m2.ph}));
 check(p0.u&&(p0.ph=='pow'||p0.st=='pow'),"the host's tap doesn't stop Player 2's kick meter",JSON.stringify(p0));
 const v1=await tap('pow',.8,1);await g.waitForTimeout(60);await shot(g,'p2v-kick');
 const hp=await h.waitForFunction(()=>P.kk&&(P.kk.m2?P.kk.m2.ph!='pow':P.kk.st!='pow')&&{pow:P.kk.m2&&P.kk.m2.pow!=null?P.kk.m2.pow:P.kk.pow},null,{timeout:4000}).then(x=>x.jsonValue()).catch(()=>null);
 const v2=await tap('acc',-.35,.35);await h.waitForTimeout(400);
 const fk=await h.evaluate(()=>({st:P.kk&&P.kk.st,acc:P.kk&&P.kk.acc,pow:P.kk&&P.kk.pow,ph:G.phase}));
 check(v1&&hp&&Math.abs(v1.v-fk.pow)<.03,'the power stops where Player 2 saw it',JSON.stringify({v1,hp,fk}));
 check(v2&&(fk.ph!='kick'||Math.abs(v2.v+fk.acc)<.05),'and the aim, the other way round for the host',JSON.stringify({v2,fk}));
 const s0=await h.evaluate(()=>G.sc.join());await h.waitForFunction(()=>G.phase!='kick',null,{timeout:12000}).catch(()=>{});
 const res=await h.evaluate(()=>({sc:G.sc.join(),msg:G.msg}));await g.waitForTimeout(400);
 const gr=await g.evaluate(()=>({sc:G.sc.join(),msg:G.msg}));check(/GOOD|no good|wide|short|block/i.test(res.msg+gr.msg)&&gr.sc==res.sc.split(',').reverse().join(),'the field goal counts on both screens',JSON.stringify({s0,res,gr}));
 // a punt by Player 2
 await until(()=>G.phase=='pre'&&!G.ch&&$('modal').hidden&&!P.kr,40000,'a down');await down('C',85,4,9);await g.waitForFunction(()=>G.poss=='U'&&G.down==4,null,{timeout:4000}).catch(()=>{});await g.waitForTimeout(300);
 await g.click('#plays [data-a="punt"],#pb [data-a="punt"]');await g.waitForTimeout(400);await g.keyboard.press('Enter');
 await h.waitForFunction(()=>G.phase=='kick'&&P.kk.kind=='punt',null,{timeout:5000}).catch(()=>{});
 const u1=await tap('pow',.75,1),u2=await tap('acc',-.5,.5);await h.waitForTimeout(500);
 const pu=await h.evaluate(()=>({pow:P.kk&&P.kk.pow,acc:P.kk&&P.kk.acc,st:P.kk&&P.kk.st,ph:G.phase}));
 check(u1&&u2&&(pu.ph!='kick'||Math.abs(u1.v-pu.pow)<.03&&!['pow','acc'].includes(pu.st)),'Player 2 punts with the meter',JSON.stringify({u1,u2,pu}));
 // the host punts: Player 2's return call and fair catch
 await until(()=>G.phase=='pre'&&!G.ch&&$('modal').hidden&&!P.kr,40000,'a down');await down('U',40,4,9);await g.waitForFunction(()=>G.poss=='C'&&G.down==4&&!!document.querySelector('#pb [data-d="Punt Return Left"]'),null,{timeout:4000}).catch(()=>{});await g.waitForTimeout(300);
 await h.evaluate(()=>doPunt());await g.waitForTimeout(500);
 const see=await g.evaluate(()=>({st4:G.st4&&G.st4.k,msg:G.msg}));check(see.st4=='punt'&&/Hosty is sending out the punt team/.test(see.msg),"Player 2 sees the host's punt team come out",JSON.stringify(see));
 await g.click('#pb [data-d="Punt Return Left"]');await g.waitForTimeout(500);
 const hc=await h.evaluate(()=>({mine:!!(G.stPre&&G.stPre.k=='punt'),stc:G.stc||null,pv:GV.pv.G.stcN}));check(hc.mine&&!hc.stc&&hc.pv=='Punt Return Left',"Player 2's return call is set, and the host's punt stays lined up",JSON.stringify(hc));
 await h.evaluate(()=>snap());await h.waitForFunction(()=>G.phase=='kick',null,{timeout:5000}).catch(()=>{});
 await h.evaluate(()=>{const kk=P.kk;kickTap()});await h.waitForTimeout(400);await h.evaluate(()=>kickTap());
 await g.waitForFunction(()=>G.phase=='kick'&&P.kk&&P.kk.st=='fly',null,{timeout:4000}).catch(()=>{});await shot(g,'p2v-punt');
 const rc=await h.evaluate(()=>({stc:P.kk&&P.kk.stc,prc:P.prc}));await g.keyboard.press('f');await h.waitForTimeout(300);
 const fc=await h.evaluate(()=>({c:P.kk&&P.kk.fcCall,ph:G.phase}));check(rc.stc=='pr'&&rc.prc==1&&(fc.c||fc.ph!='kick'),'the return team is out there, and F calls a fair catch',JSON.stringify({rc,fc}));
 // a penalty on the host's team: Player 2 decides
 await until(()=>G.phase=='pre'&&!G.ch&&$('modal').hidden&&!P.kr,40000,'a down');await down('U',50,2,8);
 await h.evaluate(()=>{G.phase='play';P.b.st='carry';P.b.c=P.off[5];penAsk({n:'Holding',y:10,s:'O'},'tackle',56)});
 await g.waitForFunction(()=>!!document.querySelector('#plays [data-a="penacc"]'),null,{timeout:4000}).catch(()=>{});
 const pn=await h.evaluate(()=>({t:$('plays').textContent,ph:G.phase,b:!!document.querySelector('#plays [data-a="penacc"]')})),pg=await g.evaluate(()=>({b:!!document.querySelector('#plays [data-a="penacc"]'),vis:$('plays').getBoundingClientRect().height>0,msg:G.msg}));
 check(pn.ph=='pen'&&!pn.b&&/Waiting for Guesty/.test(pn.t)&&pg.b&&pg.vis&&/FLAG: Holding/.test(pg.msg),"a flag on the host's team: Player 2 gets the choice, the host waits",JSON.stringify({pn,pg}));await shot(g,'p2v-pen');
 await g.click('#plays [data-a="penacc"]');await h.waitForTimeout(600);
 const pa=await h.evaluate(()=>({ph:G.phase,msg:G.msg,q:!!G.penQ}));check(pa.ph!='pen'&&!pa.q&&/Holding/.test(pa.msg),'and their answer counts',JSON.stringify(pa));
 // the first-time tips, and the menu: the game's own, and the game waits for it as it does offline
 const m2=()=>h.evaluate(()=>[P.pcl,G.clk]);const ready=async()=>{await until(()=>G.phase=='pre'&&!G.ch&&$('modal').hidden&&!P.kr,30000,'a down');await down('U',50,2,8);await h.evaluate(()=>{G.run=true});await h.waitForTimeout(500)};
 await ready();await g.evaluate(()=>{$('tip').style.display='none';TUT={};tipSig=''});
 check(await g.waitForFunction(()=>$('tip').style.display=='block'&&/On defense/.test($('tip').textContent),null,{timeout:4000}).then(()=>true,()=>false),'Player 2 gets the first-time tips');
 await g.keyboard.press('Escape');check(await g.evaluate(()=>$('tip').style.display=='none'&&$('modal').hidden&&/"def":1/.test(localStorage.getItem('gdtut'))),'... and Esc puts one away for good');
 await g.keyboard.press('Escape');await h.waitForTimeout(500);
 const mn=await g.evaluate(()=>({open:!$('modal').hidden,vis:$('modal').getBoundingClientRect().height>0,t:$('modal').textContent.replace(/\s+/g,' '),b:[...$('modal').querySelectorAll('.gmenu button,.gbig')].map(b=>b.firstChild.nextSibling?b.childNodes[b.querySelector('em')?1:0].textContent.trim():b.textContent)})),hm=await h.evaluate(()=>({m:$('modal').hidden,o:$('golov').textContent}));
 await shot(g,'p2v-menu');check(mn.open&&mn.vis&&/Back to the game/.test(mn.t)&&/Team stats/.test(mn.t)&&/Controls/.test(mn.t)&&/Leave the room/.test(mn.t)&&hm.m,"Escape opens the game's own menu, on Player 2's side only",mn.b.join(' | '));
 check(!/Sim |Depth chart|Coaching staff|Training points|Game features/.test(mn.t),"without what belongs to the host's league");check(/Guesty is in the menu/.test(hm.o),'the host sees why the game waits',hm.o);
 const c0=await m2();await h.waitForTimeout(900);const c1=await m2();await h.keyboard.press('Enter');await h.waitForTimeout(150);check(c0[0]===c1[0]&&c0[1]===c1[1]&&await h.evaluate(()=>G.phase=='pre'),'both clocks stand still, and nobody can snap it',JSON.stringify([c0,c1]));
 await g.keyboard.press('Escape');await h.waitForTimeout(700);const c2=await m2();check(await g.evaluate(()=>$('modal').hidden)&&c2[1]<c1[1]&&await h.evaluate(()=>!$('golov').textContent),'closing it goes on',JSON.stringify(c2));
 await ready();await g.keyboard.press('Escape');await h.waitForTimeout(400);const c3=await m2();await h.keyboard.press('p');await h.waitForTimeout(700);const c4=await m2();check(c4[1]<c3[1]&&await h.evaluate(()=>!G.rp),'the host can play on with P',JSON.stringify([c3,c4]));await g.keyboard.press('Escape');}
(async()=>{const T=await setup();if(PART!='b')await a(T);if(PART!='a')await b(T);await T.done()})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
