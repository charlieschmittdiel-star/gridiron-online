// Shared by the online tests: serves the game, runs a PeerJS server, opens a host and a guest browser on
// online/football.html. Everything stays on this computer (no internet needed).
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http');
const {ExpressPeerServer}=require('peer'),express=require('express');
const ROOT=path.resolve(__dirname,'..','..');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const arg=(k,d)=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:d};

async function setup(){
 const web=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
 await new Promise(ok=>web.listen(0,'127.0.0.1',ok));const BASE=`http://127.0.0.1:${web.address().port}`;
 const app=express(),broker=await new Promise(ok=>{const s=app.listen(0,'127.0.0.1',()=>ok(s))});app.use('/',ExpressPeerServer(broker,{path:'/'}));
 const PAGE=`${BASE}/online/football.html?solo=1&broker=127.0.0.1:${broker.address().port}`;
 const b=await chromium.launch(),errs=[];let failed=0;
 const T={errs,PAGE,browser:b,
  check(ok,what,extra){console.log((ok?'  ok   ':'  FAIL ')+what+(extra?'  ('+extra+')':''));if(!ok)failed++},
  // query: more page-address settings (e.g. '&relay=1')
  async open(tag,store,query){const c=await b.newContext({viewport:{width:1100,height:700}});
   await c.route(u=>!u.href.startsWith(BASE)&&!u.href.includes('127.0.0.1'),r=>r.abort());
   const p=await c.newPage();
   p.on('pageerror',e=>errs.push(tag+': '+e.message));p.on('console',m=>{if(m.type()=='error'&&!/ERR_FAILED|ERR_CONNECTION/.test(m.text()))errs.push(tag+': '+m.text().slice(0,1200))});
   await p.addInitScript(store=>{if(sessionStorage.getItem('t'))return;sessionStorage.setItem('t','1');for(const k in store)localStorage.setItem(k,store[k])},{...store,gddev:'TEST-ABCD'});
   const strip=()=>p.evaluate(()=>setInterval(()=>[...document.body.children].forEach(e=>{if(e.id!='golp'&&e.id!='gp2bar'&&+getComputedStyle(e).zIndex>=100)e.remove()}),200));
   await p.goto(T.PAGE+(query||''));await p.waitForTimeout(1500);   // (T.PAGE: a test may switch to another online page)
   // test only: the access-code screens would cover everything (the real page keeps them, above the online panel)
   await strip();p.on('load',()=>strip().catch(()=>{}));   // (again whenever the page loads again)
   return p},
  // host makes a room through the panel, guest joins it through the panel; returns the code
  async connect(h,g){
   await h.click('#golo');await h.click('#golh');await h.waitForFunction(()=>NET.code,null,{timeout:15000});
   const code=await h.evaluate(()=>NET.code);
   await g.click('#golo');await g.fill('#golc',code);await g.click('#golj');
   await g.waitForFunction(()=>GOL.got&&GOL.cast,null,{timeout:15000}).catch(()=>{});return code},
  // a popup on the host (coin toss, halftime...): the coin, else a "go on" button, else the last button
  async popup(h){return h.evaluate(()=>{if($('modal').hidden)return false;const bs=[...document.querySelectorAll('#modal button')],oc=x=>x.getAttribute('onclick')||'';
   const pick=bs.find(x=>/coin\(/.test(oc(x)))||bs.find(x=>/continue|kick ?off|start|let.s play|back to the game|resume|^ok$|close|done|next play|play on/i.test(x.textContent.trim()))||bs[bs.length-1];if(pick)pick.click();return true})},
  career:p=>p.evaluate(()=>{try{return R.pl.length+' players, '+JSON.stringify(R.lg).length+' league, first '+(R.pl[0]&&R.pl[0].n)}catch(e){return'?'}}),
  async done(){T.check(!errs.length,'no errors on either page',errs.slice(0,5).join(' | '));
   await b.close();broker.close();web.close();console.log(failed?`${failed} check(s) FAILED`:'All checks passed.');process.exit(failed?1:0)}};
 return T}
module.exports={setup,arg};
