// Online test for Gridiron Lab: the relay fallback and the "direct / relayed" label in the online panel.
// Runs its own relay (a TURN server, node-turn, on this computer) next to the local PeerJS server, so it needs no
// internet either.
//
//   node build/online-test/relay-test.js [--shots DIR]     (from the repo root, after npm install here)
//
// Checks: 1. a normal connection says "direct" on both sides; 2. with ?relay=1 (every connection must use a relay)
// and our relay given on the page address (?turn=...&tu=...&tp=...), host and guest connect through it, both panels
// say "relayed", and the game still reaches the guest; the invite link carries those settings along; 3. a guest whose
// every path is blocked (relay only, and no relay it can use) is told the room was found but the connection didn't go
// through, instead of hanging or "the host left"; no errors on any page. --shots saves both panels while relayed.
const Turn=require('node-turn'),path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js');
const SHOTS=arg('--shots',null);
(async()=>{
 const T=await setup(),{check}=T;
 const port=30000+Math.floor(Math.random()*20000);
 const relay=new Turn({listeningPort:port,listeningIps:['127.0.0.1'],relayIps:['127.0.0.1'],authMech:'long-term',credentials:{olt:'s3cret'},debugLevel:'OFF'});
 relay.start();
 const via=(p,id)=>p.evaluate(id=>{const v=netVia(id);return v?v.kind+'/'+v.proto:null},id);
 const label=p=>p.evaluate(()=>{GOL.mini=0;golUI();const e=document.querySelector('#golp .golvia');return e?e.textContent+' | '+e.title:''});
 const waitVia=async(p,id)=>{for(let i=0;i<30;i++){const v=await via(p,id);if(v)return v;await p.waitForTimeout(250)}return null};

 // 1. direct
 {const h=await T.open('host1',{goName:'Hosty'}),g=await T.open('guest1',{goName:'Guesty'});
  await h.evaluate(()=>playNext());await T.connect(h,g);
  const hv=await waitVia(h,'g1'),gv=await waitVia(g,'h'),gl=await label(g);
  check(/^(lan|direct)\//.test(hv)&&/^(lan|direct)\//.test(gv)&&/^direct/.test(gl),'a normal connection is direct, and the panel says so',`host ${hv}, guest ${gv}, label "${gl.split(' | ')[0]}"`);
  await h.close();await g.close()}

 // 2. through the relay
 {const q=`&relay=1&turn=${encodeURIComponent('turn:127.0.0.1:'+port)}&tu=olt&tp=s3cret`;
  const h=await T.open('host2',{goName:'Hosty'},q),g=await T.open('guest2',{goName:'Guesty'},q);
  await h.evaluate(()=>playNext());await h.waitForTimeout(500);await T.connect(h,g);
  const ok=await g.evaluate(()=>GOL.got&&GOL.cast);
  const hv=await waitVia(h,'g1'),gv=await waitVia(g,'h'),hl=await label(h),gl=await label(g);
  check(ok&&/^relay\//.test(hv)&&/^relay\//.test(gv),'with direct links blocked, host and guest connect through the relay',`host ${hv}, guest ${gv}`);
  if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});for(const [p,n] of [[h,'host'],[g,'guest']])await p.screenshot({path:path.join(SHOTS,'relay-'+n+'.png'),clip:{x:0,y:0,width:760,height:110}})}
  check(/^relayed/.test(hl)&&/^relayed/.test(gl)&&/relay server/.test(gl),'both panels say "relayed" (with a tooltip that explains it)',`host "${hl.split(' | ')[0]}", guest "${gl.split(' | ')[0]}"`);
  // the game flows: the guest follows the host's clock for a few seconds
  await h.waitForTimeout(3000);const fl=await g.evaluate(()=>({q:GOL.q.length,sc:G&&G.sc&&G.sc.join('-'),ph:G&&G.phase}));
  check(fl.ph&&fl.sc,'the game reaches the guest through the relay',JSON.stringify(fl));
  // the invite link keeps the relay settings (a friend needs the same ones)
  const link=await h.evaluate(async()=>{let got='';navigator.clipboard.writeText=async t=>{got=t};GOL.mini=0;golUI();$('golcp').click();await new Promise(r=>setTimeout(r,100));return got});
  const u=new URL(link);
  check(u.searchParams.get('join')&&u.searchParams.get('relay')=='1'&&u.searchParams.get('turn')=='turn:127.0.0.1:'+port&&u.searchParams.get('tu')=='olt'&&u.searchParams.get('broker'),'the invite link carries the relay and broker settings',link.replace(/^http:\/\/[^/]+/,''));
  await h.close();await g.close()}

 // 2b. relay logins from a web address (NET_ICE_URL / ?iceurl=), the way a TURN service hands them out. The address
 // answers with our local relay's logins; nothing else on the page knows about that relay, and only relays may be used.
 {const ICE='https://ice.example.test/creds',q=`&relay=1&iceurl=${encodeURIComponent(ICE)}`;let asked=0;
  const serve=p=>p.route(ICE+'*',r=>{asked++;r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},
   body:JSON.stringify([{urls:'stun:127.0.0.1:'+port},{urls:['turn:127.0.0.1:'+port,'javascript:alert(1)'],username:'olt',credential:'s3cret'},{urls:'http://bad.example'}])})});
  const h=await T.open('host2b',{goName:'Hosty'},q),g=await T.open('guest2b',{goName:'Guesty'},q);await serve(h);await serve(g);
  await h.evaluate(()=>playNext());await h.waitForTimeout(500);await T.connect(h,g);
  const hv=await waitVia(h,'g1'),gv=await waitVia(g,'h'),ok=await g.evaluate(()=>GOL.got&&GOL.cast);
  const kept=await g.evaluate(()=>JSON.stringify(NET.iceX));
  check(ok&&/^relay\//.test(hv)&&/^relay\//.test(gv)&&asked>=2,'relay logins fetched from a web address (iceurl) connect host and guest through that relay',`host ${hv}, guest ${gv}, asked ${asked}x`);
  check(!/javascript|http:/.test(kept)&&/turn:127/.test(kept),'only well-formed relay addresses are kept from that answer',kept);
  await h.close();await g.close()}
 // 2c. the web address doesn't answer: hosting still works (on the built-in relays) after a short wait
 {const h=await T.open('host2c',{goName:'Hosty'},'&iceurl='+encodeURIComponent('https://ice.example.test/down'));
  await h.route('https://ice.example.test/**',r=>r.abort());const t0=Date.now();
  await h.click('#golo');await h.click('#golh');const ok=await h.waitForFunction(()=>NET.code,null,{timeout:15000}).then(()=>1).catch(()=>0);
  check(ok,'a relay address that fails does not stop hosting',`${((Date.now()-t0)/1000).toFixed(1)} s`);await h.close()}

 // 3. no way through: the guest may only use a relay and has none that works (wrong password; the public one is out of reach)
 {const h=await T.open('host3',{goName:'Hosty'}),g=await T.open('guest3',{goName:'Guesty'},`&relay=1&turn=${encodeURIComponent('turn:127.0.0.1:'+port)}&tu=olt&tp=wrong`);
  await h.click('#golo');await h.click('#golh');await h.waitForFunction(()=>NET.code,null,{timeout:15000});const code=await h.evaluate(()=>NET.code);
  await g.click('#golo');await g.fill('#golc',code);await g.click('#golj');const t0=Date.now();
  await g.waitForFunction(()=>GOL.status&&GOL.status[1]=='bad',null,{timeout:30000}).catch(()=>{});
  const st=await g.evaluate(()=>({s:GOL.status&&GOL.status[0],role:NET.role,w:document.body.classList.contains('golw')}));
  check(st.s&&/Found room .* but couldn.t connect/.test(st.s)&&!st.role&&!st.w,'when nothing gets through, the guest is told so (and can try again)',`${Math.round((Date.now()-t0)/1000)} s: "${st.s}"`);
  await h.close();await g.close()}
 relay.stop();
 await T.done()
})().catch(e=>{console.error('TEST CRASHED',e);process.exit(1)});
