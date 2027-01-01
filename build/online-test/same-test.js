// Online test for Gridiron Lab (football): what happens in a play is the same for Player 1 and Player 2. Not part of
// the game download.
//
//   node build/online-test/same-test.js     (from the repo root; about a minute)
//
// Each situation is set up twice, once for the host and once for the guest (a friend as Player 2), and measured:
// - after an interception or a fumble (the two teams trade places in the lists) nobody jumps on Player 2's screen;
// - the defender a play "reads" moves the same whoever has him (Player 2's once stood still for a second);
// - blockers downfield leave the defender somebody steers alone, and he isn't sent after the QB, for both;
// - with 60 ms each way, Player 2's own player gets going and stops without a hop, close to where the host has him.
const {setup}=require('./lib.js');
(async()=>{
 const T=await setup(),{check}=T,tut=JSON.stringify({pass:1,run:1,hot:1,def:1,carry:1,kick:1,onside:1,fourth:1});
 const [h,g]=await Promise.all([T.open('host',{goName:'Hosty',gdtut:tut}),T.open('guest',{goName:'Guesty',gdtut:tut})]);
 await h.evaluate(()=>{R.qlen=4;playNext()});await h.waitForTimeout(400);await T.connect(h,g);
 await g.evaluate(()=>{GOL.mini=0;golUI();$('gp2j').click()});await g.waitForFunction(()=>document.body.classList.contains('golp2'));await h.waitForTimeout(300);
 // through the coin toss
 for(let i=0;i<12;i++){if(await h.evaluate(()=>{if($('modal').hidden)return 1;const l=[...document.querySelectorAll('#modal button')];(l.find(x=>/coin\(|kick/i.test(x.outerHTML))||l[l.length-1]).click();return 0})&&i>2)break;await h.waitForTimeout(200)}
 const key=(p,k,t)=>p.evaluate(([k,t])=>document.body.dispatchEvent(new KeyboardEvent(t,{code:'Key'+k.toUpperCase(),key:k,bubbles:true})),[k,t]);
 // first and ten at midfield; side: the offense, 'U' the host's team, 'C' Player 2's
 const setUp=(side,play)=>h.evaluate(async([side,play])=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<30&&(!G.live||G.phase!='pre'||G.ch);i++)await w(100);
  G.phase='pre';G.ch=null;G.two=0;G.poss=side;G.dir=side=='U'?1:-1;G.los=G.nl=60;G.down=1;G.ytg=10;setup();await w(300);applyPlay(allP()[play]?play:'Slants');await w(150)},[side,play]);
 const over=()=>h.evaluate(()=>{if(G.phase=='play')endPlay('tackle',P.b.x)}).then(()=>h.waitForTimeout(200));

 // ---------- a turnover ----------
 for(const p of[h,g])await p.evaluate(()=>{window.J=[];let pp=null,pr=null,l=0;const f=t=>{const d=t-l;l=t;
  if(G&&P&&P.off&&G.phase=='play'&&!P.over){const a=new Map([...P.off,...P.def].map(p=>[p.pid,[p.x,p.y]]));
   if(pp&&pr===P&&d<500)a.forEach((q,id)=>{const o=pp.get(id);if(o&&Math.hypot(q[0]-o[0],q[1]-o[1])>1+d*.014)J.push(id)});pp=a;pr=P}else pp=null;requestAnimationFrame(f)};requestAnimationFrame(f)});
 for(const[side,how]of[['U','int'],['C','int'],['U','fum'],['C','fum']]){
  await setUp(side,'Slants');await h.evaluate(side=>{if(side=='U')snap();else gvSnap()},side);await h.waitForFunction(()=>P.t>.9||G.phase!='play',null,{timeout:4000}).catch(()=>{});
  for(const p of[h,g])await p.evaluate(()=>{J.length=0});
  const ok=await h.evaluate(how=>{const d=P.def[7];if(G.phase!='play'||P.over)return 0;if(how=='int'){P.b.tgt=P.off[2];P.b.st='air';intReturn({x:d.x,y:d.y},d)}else{fumbleReturn(d);P.b={st:'carry',c:d,x:d.x,y:d.y}}return 1},how);
  await h.waitForTimeout(700);const n=await Promise.all([h,g].map(p=>p.evaluate(()=>J.length)));
  check(!ok||n[1]<=n[0]+4,`${how=='int'?'an interception':'a fumble'} by ${side=='U'?"Player 2's":"the host's"} team: nobody jumps on Player 2's screen`,ok?`host ${n[0]}, guest ${n[1]}`:'(the play was over; skipped)');await over()}

 // ---------- the defender a play reads ----------
 // (he comes in or sits back by chance: here he always comes in. The play runs to the other side of the field for Player 2's
 // team, so the key that takes him toward it is the other one)
 for(const[play,...ks]of[['RPO Slant','s','w'],['RPO Bubble','w','s']]){const far=[];
  for(const side of['C','U']){const who=side=='C'?h:g,k=ks[side=='C'?0:1];await setUp(side,play);await key(who,k,'keydown');await h.waitForTimeout(150);
   far.push(await h.evaluate(async side=>{if(side=='U')snap();else gvSnap();const m=P.rpoR&&P.rpoR.d||P.roDE;if(!m)return null;if(P.rpoR)P.rpoR.crash=true;else P.roCrash=true;if(side=='C')cd=m;else gvPv().cd=m;
    const x=m.x,y=m.y;while(P.t<.9&&!P.over&&!m.eng&&G.phase=='play')await new Promise(r=>setTimeout(r,20));return m.eng||P.over?null:+Math.hypot(m.x-x,m.y-y).toFixed(1)},side));
   await key(who,k,'keyup');await over()}
  check(far.some(v=>v==null)||far[1]>far[0]*.6&&far[0]>far[1]*.6,`${play}: the defender it reads moves the same for both`,far.map(v=>v==null?'blocked':v).join(' and ')+' yards')}

 // ---------- the defender somebody steers is left alone ----------
 // (after a catch: a teammate of the man with the ball looks for somebody to block, and he is the nearest)
 const alone=[];for(const side of['C','U']){await setUp(side,'Slants');
  alone.push(await h.evaluate(async side=>{if(side=='U')snap();else gvSnap();const w=()=>new Promise(r=>setTimeout(r,15)),me=()=>side=='C'?cd:gvPv().cd;let n=0,k=0;
   while(P.t<.7&&G.phase=='play')await w();const q=P.def[9],c=P.off[1],o=P.off[2];if(G.phase!='play'||P.over)return[0,0];if(side=='C')cd=q;else gvPv().cd=q;
   c.eng=null;P.b={st:'carry',c,x:c.x,y:c.y};P.def.forEach(p=>{if(p!==q&&dist(p,c)<9){p.x-=G.dir*18;p.eng=null}});
   for(const t=P.t;P.t<t+1&&G.phase=='play'&&!P.over;){if(!q.eng&&me()===q){q.x=c.x+G.dir*7;q.y=c.y+4;o.eng=null;o.x=q.x-G.dir*3;o.y=q.y+1;if(P.off.some(r=>r.wbt===q))n++;k++}else if(q.eng&&q.eng.wb){n++;break}await w()}
   return[n,k]},side));await over()}
 check(!alone[0][0]&&!alone[1][0],'after a catch, blockers leave the defender somebody steers alone, for both',`picked out ${alone.map(a=>a.join(' of ')).join(' and ')} times`);
 const hunt=await h.evaluate(async()=>{const o=[];for(const side of['C','U']){const w=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<30&&G.phase!='pre';i++)await w(100);
   G.phase='pre';G.ch=null;G.poss=side;G.dir=side=='U'?1:-1;G.los=G.nl=60;setup();await w(250);applyPlay('Slants');await w(100);if(side=='U')snap();else gvSnap();while(P.t<1.55&&G.phase=='play'&&!P.over)await w(15);
   if(G.phase!='play'||P.over||P.b.st!='qb'){o.push(null);continue}
   // everybody covered, and he has an empty zone
   const L=P.L,c=P.def[4],el=P.off.filter((r,i)=>i>0&&i<6&&r.route&&r.route.length),D=P.def.filter(p=>p!==c);el.forEach((r,i)=>{D[i].rush=false;D[i].eng=null;D[i].cover=r});c.eng=null;c.fall=null;c.rush=false;c.hunt=0;c.sw=c.cover=null;c.bite=0;c.stun=0;c.smart=0;c.zm=null;c.zr=.1;c.zone=[L+G.dir*5,3];c.x=P.off[0].x+G.dir*9;c.y=P.off[0].y+6;
   if(side=='C')cd=c;else gvPv().cd=c;step(.016);o.push(c.hunt?1:0);if(G.phase=='play')endPlay('tackle',P.b.x);await w(200)}return o});
 check(!hunt[0]&&!hunt[1],"a zone defender somebody steers isn't sent after the QB, for both",hunt.map(v=>v==null?'(play over)':v).join(' and '));

 // ---------- getting going and stopping, with 60 ms each way ----------
 for(const p of[h,g])await p.evaluate(()=>{NET.lag=60});await h.waitForTimeout(500);const hop=[],off=[];
 for(let n=0;n<4;n++){await setUp('U','Slants');await h.evaluate(()=>snap());await h.waitForFunction(()=>P.t>.4||G.phase!='play',null,{timeout:3000}).catch(()=>{});
  await h.evaluate(()=>{const c=GV.pv.cd,t0=Date.now();window.HP=[];const f=()=>{HP.push([Date.now(),120-c.x]);if(Date.now()-t0<1400)requestAnimationFrame(f)};f()});
  await key(g,'d','keydown');const r=await g.evaluate(async()=>{const e=gp2Who(),up=()=>document.body.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD',key:'d',bubbles:true}));if(!e){up();return null}   // (a flag before the snap: no play)
  
   const L=[],t0=performance.now();let x=e.x,t=t0,big=0,u=0;while(performance.now()-t0<1000){await new Promise(r=>requestAnimationFrame(r));if(G.phase!='play'||P.over||e.eng||e.fall||gp2Who()!==e){up();return L.length>20?{L,big}:null}
    const n=performance.now();big=Math.max(big,Math.abs(e.x-x)-e.spd*1.3*(n-t)/1000);x=e.x;t=n;L.push([Date.now(),x]);if(!u&&n-t0>500){u=1;up()}}return{L,big}});
  await h.waitForTimeout(300);const H=await h.evaluate(()=>HP);if(r){hop.push(r.big);off.push(Math.max(...r.L.map(([t,x])=>Math.abs(x-H.reduce((a,b)=>Math.abs(b[0]-t-75)<Math.abs(a[0]-t-75)?b:a)[1]))))}await over()}
 const mid=l=>l.sort((a,b)=>a-b)[l.length>>1];
 check(!hop.length||mid(hop)<.7&&mid(off)<3.6,'with lag, Player 2\'s own player starts and stops without a hop, close to where the host has him',hop.length?`biggest step ${mid(hop).toFixed(2)} yards too far, at most ${mid(off).toFixed(1)} yards from the host's`:'(blocked every time; skipped)');
 await T.done()})().catch(e=>{console.error('CRASHED',e);process.exit(1)});
