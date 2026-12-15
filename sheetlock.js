'use strict';
// ================= Access codes checked against your Google Sheet =================
// Used by all three games (football, basketball, soccer). One unlock covers all three on that computer.
//
// OWNER SETTINGS (only you change these):
//   SL_URL   The web address of your Sheet's code checker (Apps Script > Deploy > Web app). It ends in /exec.
//            Leave it empty ('') and the games work like before: the website is free and the downloaded copy
//            uses the old offline device codes.
//   SL_ON    1 = the games ask for a code and check it against your Sheet. 0 = switched off.
//            (This switch lives here instead of on the Game features page, because players could flip it there.)
//   SL_DAYS  How often, when the computer is online, the game quietly re-asks the Sheet, so a code you turn
//            off stops working. Without internet the game keeps playing.
//   SL_PUB   Backup for computers that block Google scripts: the ID of the "Game codes - public check list" Sheet
//            (made by "Set up backup check" in your codes Sheet). It holds only scrambled fingerprints of the codes.
//            Codes checked this way still unlock and can still be turned off, but the device limit can't be counted.
//            Leave it empty ('') to have no backup.
//   SL_FORM  Device counting for those computers: the line shown by "Set up device counting" in your codes Sheet
//            (formID:box1:box2). The game quietly fills in your hidden form, the Sheet counts the computer, and the list
//            answers. Leave it empty ('') and blocked computers unlock without being counted.
const SL_FORM='1FAIpQLSehsw_blOvBuoVp2AMWmDIYstgQ54a3Bn8QWCcEI9fj4rQsNw:906816474:1480785688';
const SL_PUB='1XzI_ygdTkwhZtA9ZhrnI2KPvQXnFqTLSx_UJ_uG3KzI';
const SL_URL='https://script.google.com/macros/s/AKfycbzQ4E_yQI_UtDGZhnknIQFYyJVpbQp8HSe9c7G3wWunUNAgZ3JwPrgPQMLojb92x-8C/exec',SL_ON=1,SL_DAYS=3;
// ===================================================================================

const SL_A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function slActive(){return !!(SL_ON&&/^https?:\/\/\S+$/.test(SL_URL))}
function slClean(c){return String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function slFmt(c){const k=slClean(c);return k.slice(0,4)+'-'+k.slice(4,8)+'-'+k.slice(8,12)}
// the same device ID the old offline codes use, so nothing changes for anyone who already has one
function slDev(){let d=null;try{d=localStorage.getItem('gddev')}catch(e){}if(!d||slClean(d).length!=8){d='';const a=new Uint32Array(8);try{crypto.getRandomValues(a)}catch(e){for(let i=0;i<8;i++)a[i]=Math.random()*1e9}
 for(let i=0;i<8;i++)d+=SL_A[a[i]%32];d=d.slice(0,4)+'-'+d.slice(4);try{localStorage.setItem('gddev',d)}catch(e){}}return d}
function slGet(){try{const r=JSON.parse(localStorage.getItem('gdsl')||'null');return r&&typeof r=='object'?r:null}catch(e){return null}}
function slSet(r){try{if(r)localStorage.setItem('gdsl',JSON.stringify(r));else localStorage.removeItem('gdsl')}catch(e){}}
function slOK(){const r=slGet();return !!(r&&slClean(r.c).length==12&&slClean(r.d)===slClean(slDev()))}

// ask the Sheet. Resolves {ok:true,name,lim,used} or {ok:false,why:'bad'|'off'|'full'|'net'|'error'}
function slAsk(code,dev){const q=SL_URL+(SL_URL.includes('?')?'&':'?')+'code='+encodeURIComponent(slClean(code))+'&dev='+encodeURIComponent(slClean(dev))+'&v=1&t='+Date.now();
 const tidy=r=>r&&typeof r=='object'&&'ok' in r?r:{ok:false,why:'error'};
 const viaFetch=()=>new Promise((res,rej)=>{let done=0;const ac=typeof AbortController=='function'?new AbortController():null;const to=setTimeout(()=>{if(done)return;done=1;try{ac&&ac.abort()}catch(e){}rej('timeout')},15000);
  fetch(q,{method:'GET',redirect:'follow',cache:'no-store',signal:ac?ac.signal:undefined}).then(x=>x.text()).then(t=>{if(done)return;done=1;clearTimeout(to);res(tidy(JSON.parse(t)))}).catch(e=>{if(done)return;done=1;clearTimeout(to);rej(e)})});
 // backup route for browsers that block the normal request from a downloaded copy
 const viaScript=()=>new Promise((res,rej)=>{const cb='__slcb'+Math.floor(Math.random()*1e9),s=document.createElement('script');let done=0;
  const end=(ok,v)=>{if(done)return;done=1;clearTimeout(to);try{delete window[cb]}catch(e){window[cb]=undefined}s.remove();ok?res(tidy(v)):rej(v)};
  const to=setTimeout(()=>end(0,'timeout'),15000);window[cb]=v=>end(1,v);s.onerror=()=>end(0,'net');s.src=q+'&cb='+cb;document.head.appendChild(s)});
 slWhy='';return viaFetch().catch(()=>viaScript()).catch(()=>slPub(code,dev)).catch(()=>({ok:false,why:'net'}))}

// ---- backup check: read the public fingerprint list straight from Google Sheets ----
function slSha(str){const b=new TextEncoder().encode(str);const hex=a=>Array.from(new Uint8Array(a)).map(x=>x.toString(16).padStart(2,'0')).join('');
 try{if(window.crypto&&crypto.subtle&&crypto.subtle.digest)return crypto.subtle.digest('SHA-256',b).then(hex).catch(()=>slSha2(b))}catch(e){}return Promise.resolve(slSha2(b))}
function slSha2(b){const K=[],H=[];let n=2,c=0;const fr=x=>(x-Math.floor(x))*4294967296|0;
 while(c<64){let p=1;for(let i=2;i*i<=n;i++)if(n%i==0){p=0;break}if(p){if(c<8)H[c]=fr(Math.pow(n,1/2));K[c++]=fr(Math.pow(n,1/3))}n++}
 const l=b.length,m=new Uint8Array(((l+9+63)>>6)<<6);m.set(b);m[l]=0x80;const dv=new DataView(m.buffer);dv.setUint32(m.length-4,l*8);dv.setUint32(m.length-8,Math.floor(l/536870912));
 const w=new Int32Array(64),r=(x,k)=>(x>>>k)|(x<<(32-k));
 for(let o=0;o<m.length;o+=64){for(let i=0;i<16;i++)w[i]=dv.getInt32(o+i*4);
  for(let i=16;i<64;i++){const a=w[i-15],d=w[i-2];w[i]=(w[i-16]+(r(a,7)^r(a,18)^(a>>>3))+w[i-7]+(r(d,17)^r(d,19)^(d>>>10)))|0}
  let[A,B,C,D,E,F,G,Hh]=H;for(let i=0;i<64;i++){const t1=(Hh+(r(E,6)^r(E,11)^r(E,25))+((E&F)^(~E&G))+K[i]+w[i])|0,t2=((r(A,2)^r(A,13)^r(A,22))+((A&B)^(A&C)^(B&C)))|0;Hh=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A;A=(t1+t2)|0}
  H[0]=(H[0]+A)|0;H[1]=(H[1]+B)|0;H[2]=(H[2]+C)|0;H[3]=(H[3]+D)|0;H[4]=(H[4]+E)|0;H[5]=(H[5]+F)|0;H[6]=(H[6]+G)|0;H[7]=(H[7]+Hh)|0}
 return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')}
// fetch the list (as a script, so it works from a downloaded copy too) and look for this code's fingerprint
let slWhy='';
function slPub(code,dev){if(!/^[\w-]{20,}$/.test(SL_PUB)){slWhy='no list';return Promise.reject('nopub')}
 const base='https://docs.google.com/spreadsheets/d/'+encodeURIComponent(SL_PUB)+'/gviz/tq?headers=1&t='+Date.now();
 // way 1: a normal web request (most browsers allow this for Google Sheets)
 const byFetch=()=>new Promise((res,rej)=>{let done=0;const ac=typeof AbortController=='function'?new AbortController():null;const to=setTimeout(()=>{if(done)return;done=1;try{ac&&ac.abort()}catch(e){}rej('timeout')},12000);
  fetch(base+'&tqx=out:json',{cache:'no-store',credentials:'omit',signal:ac?ac.signal:undefined}).then(x=>x.text()).then(t=>{if(done)return;done=1;clearTimeout(to);
   const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw 'not data';res(JSON.parse(t.slice(a,b+1)))}).catch(e=>{if(done)return;done=1;clearTimeout(to);rej(e)})});
 // way 2: load it as a script (for downloaded copies where way 1 is refused)
 const byScript=()=>new Promise((res,rej)=>{const cb='__slpb'+Math.floor(Math.random()*1e9),s=document.createElement('script');let done=0;
  const end=(ok,v)=>{if(done)return;done=1;clearTimeout(to);try{delete window[cb]}catch(e){window[cb]=undefined}s.remove();ok?res(v):rej(v)};
  const to=setTimeout(()=>end(0,'timeout'),12000);window[cb]=v=>end(1,v);s.onerror=()=>end(0,'net');
  s.src=base+'&tqx=out:json;responseHandler:'+cb;document.head.appendChild(s)});
 const getList=()=>byFetch().catch(e1=>{slWhy='list A';return byScript()}).catch(e2=>{slWhy='list A+B';throw e2});
 const cc=slClean(code),dd=slClean(dev||slDev());
 // find this code's row: {st, devs:[...], full, counted} or null
 const look=(d,fp)=>{if(!d||d.status=='error'||!d.table)throw 'bad list';
  for(const row of d.table.rows||[]){const c=row&&row.c||[],f=String(c[0]&&c[0].v||'').trim().toLowerCase();if(f!==fp)continue;
   const st=String(c[1]&&c[1].v||'').trim().toLowerCase(),dv=c[2]&&c[2].v!=null?String(c[2].v):null;
   return {off:!!(st&&st!='active'&&st!='on'),counted:dv!==null&&/^L\b/.test(dv.trim()),devs:dv?dv.replace(/^\s*L\b/,'').trim().toLowerCase().split(/\s+/).filter(Boolean):[],full:String(c[3]&&c[3].v||'').trim().toLowerCase()=='yes'}}
  return null};
 return Promise.all([getList(),slSha('GLAB1:'+cc),slSha('GLAB1:D'+cc+'X'+dd)]).then(([d,fp,dfp])=>{dfp=dfp.slice(0,32);
  const r=look(d,fp);if(!r)return {ok:false,why:'bad'};if(r.off)return {ok:false,why:'off'};
  const fm=slFormCfg();
  // no device counting set up yet (or an old list): unlock without counting, like before
  if(!fm||!r.counted)return {ok:true,name:'',via:'list'};
  if(r.devs.includes(dfp)){slSend(fm,cc,dd);return {ok:true,name:'',via:'list'}}   // already allowed; still log the check
  if(r.full)return {ok:false,why:'full'};
  // new computer: fill in the hidden form, then wait for the Sheet to add it to the list
  slSend(fm,cc,dd);slNote('Registering this computer… this can take up to 30 seconds.');
  const t0=Date.now();
  const poll=()=>new Promise(w=>setTimeout(w,3000)).then(getList).then(d2=>{const r2=look(d2,fp);
    if(!r2)return {ok:false,why:'bad'};if(r2.off)return {ok:false,why:'off'};
    if(r2.devs.includes(dfp))return {ok:true,name:'',via:'form'};
    if(r2.full)return {ok:false,why:'full'};
    if(Date.now()-t0>45000)return {ok:false,why:'slow'};return poll()},()=>Date.now()-t0>45000?{ok:false,why:'slow'}:poll());
  return poll()})}

// the hidden Google Form that lets a blocked computer be counted
function slFormCfg(){const m=String(SL_FORM||'').trim().match(/^([\w-]{20,}):(\d+):(\d+)$/);return m?{id:m[1],a:m[2],b:m[3]}:null}
function slSend(fm,code,dev){const url='https://docs.google.com/forms/d/e/'+fm.id+'/formResponse',body='entry.'+fm.a+'='+encodeURIComponent(code)+'&entry.'+fm.b+'='+encodeURIComponent(dev);
 const beacon=()=>{try{const i=new Image();i.src=url+'?'+body+'&submit=Submit&t='+Date.now()}catch(e){}};
 try{fetch(url,{method:'POST',mode:'no-cors',credentials:'omit',headers:{'Content-Type':'application/x-www-form-urlencoded'},body}).catch(beacon)}catch(e){beacon()}}
function slNote(t){const e=document.getElementById('sle');if(e){e.className='sle wait';e.textContent=t}}

const SL_MSG={bad:'That code doesn\'t work. Check it and try again.',off:'This code has been turned off. Ask the person who gave you the game.',
 full:'This code is already being used on its limit of computers. Ask the person who gave you the game to reset it.',
 slow:'The code checker is slow right now. Wait a minute and press Unlock again.',
 net:'Couldn\'t reach the code checker. Check your internet connection and try again.',error:'The code checker had a problem. Try again in a minute.'};
function slName(){const p=location.pathname;return /\/hoops\//.test(p)?['Hardwood Lab','HL']:/\/soccer\//.test(p)?['Pitch Lab','PL']:['Gridiron Lab','GL']}

function slShow(msg){if(document.getElementById('slg'))return;const[nm,lg]=slName(),d=document.createElement('div');d.id='slg';
 d.innerHTML=`<div class="slb"><div class="sll">${lg}</div><h1>${nm}</h1><p>Enter the access code you were given to play.</p>
 <input id="sli" maxlength="16" placeholder="XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false"><button id="slk">Unlock</button><p id="sle" class="sle"></p>
 <p class="sls">You need internet the first time. After that, the game remembers this computer.</p><p class="sls">Device ID: <b>${slDev()}</b> (only needed if you ask for help)</p></div>`;document.body.appendChild(d);
 const s=document.createElement('style');s.textContent=`#slg{position:fixed;inset:0;z-index:200;background:radial-gradient(circle at 50% 30%,#1f3a2c,#07100b);display:flex;align-items:center;justify-content:center;font-family:"Trebuchet MS",sans-serif;color:#e8f0ea}
 #slg .slb{background:#0b1410ee;border:2px solid #ffd84d;border-radius:16px;padding:28px 30px;width:min(420px,90vw);text-align:center;box-shadow:0 10px 40px #000a}#slg h1{margin:6px 0 4px;color:#fff}#slg p{color:#e8f0ea}
 #slg .sll{width:64px;height:64px;margin:0 auto;border-radius:50%;background:linear-gradient(#2563eb,#1e3a8a);border:3px solid #ffd84d;display:flex;align-items:center;justify-content:center;font:900 22px "Trebuchet MS",sans-serif;color:#fff}
 #sli{width:100%;box-sizing:border-box;font:700 22px monospace;letter-spacing:3px;text-align:center;padding:10px;border-radius:10px;border:2px solid #475569;background:#f8fafc;color:#0b1410;margin:10px 0}
 #slk{width:100%;padding:12px;font:800 17px "Trebuchet MS",sans-serif;border:0;border-radius:10px;background:#d6402f;color:#fff;cursor:pointer}#slk:disabled{opacity:.6;cursor:wait}
 #slg .sle{color:#fca5a5;min-height:20px;font-weight:700}#slg .sle.ok{color:#86efac}#slg .sle.wait{color:#fde68a}#slg .sls{font-size:12px;color:#9fb5a8;margin:6px 0}#slg .sls b{font-family:monospace;letter-spacing:1px;color:#cbd5e1}`;d.appendChild(s);
 const $i=document.getElementById('sli'),$b=document.getElementById('slk'),$e=document.getElementById('sle');if(msg)$e.textContent=msg;
 const go=()=>{const v=slClean($i.value);if(v.length!=12){$e.className='sle';$e.textContent='Codes have 12 letters and numbers, like ABCD-EFGH-JKLM.';return}
  $b.disabled=true;$b.textContent='Checking…';$e.className='sle';$e.textContent='';const dev=slDev();
  slAsk(v,dev).then(r=>{if(r.ok){slSet({c:slFmt(v),d:dev,t:Date.now(),n:String(r.name||'').slice(0,30)});$e.className='sle ok';$e.textContent='Unlocked'+(r.name?'. Enjoy, '+r.name+'!':'. Enjoy!');setTimeout(()=>d.remove(),900)}
   else{$b.disabled=false;$b.textContent='Unlock';$e.textContent=(SL_MSG[r.why]||SL_MSG.bad)+(r.why=='net'&&slWhy?' ('+slWhy+')':'')}})};
 $b.onclick=go;$i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key=='Enter')go()});setTimeout(()=>{try{$i.focus()}catch(e){}},50)}

// every so often (when online), make sure the code is still turned on in the Sheet
function slRecheck(force){const r=slGet();if(!r||!slActive())return Promise.resolve();if(!force&&Date.now()-(+r.t||0)<SL_DAYS*864e5)return Promise.resolve();if(typeof navigator!='undefined'&&navigator.onLine===false)return Promise.resolve();
 return slAsk(r.c,r.d).then(x=>{if(x.ok){r.t=Date.now();if(x.name)r.n=String(x.name).slice(0,30);slSet(r)}else if(x.why=='bad'||x.why=='off'||x.why=='full'){slSet(null);slShow(SL_MSG[x.why])}})}

function slGate(){if(!slActive())return;
 // a downloaded copy keeps separate storage per folder in some browsers, so the unlock is handed over in the link
 try{const q=new URLSearchParams(location.search),h=q.get('sl');if(h){if(!slOK()){const r=JSON.parse(decodeURIComponent(escape(atob(h))));if(r&&slClean(r.c).length==12&&slClean(r.d).length==8){try{localStorage.setItem('gddev',r.d)}catch(e){}slSet(r)}}
  q.delete('sl');const rest=q.toString();history.replaceState(null,'',location.pathname+(rest?'?'+rest:'')+location.hash)}}catch(e){}
 if(slOK()){setTimeout(()=>slRecheck(false),2500);return}slShow('')}

// while the code screen is up, the game ignores the keyboard
addEventListener('keydown',e=>{if(document.getElementById('slg')&&e.target&&e.target.id!='sli'){e.stopImmediatePropagation();e.preventDefault()}},true);
// links between the three games carry the unlock along in the downloaded copy
addEventListener('click',e=>{try{if(location.protocol!=='file:'||!slActive()||!slOK())return;const a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;
 const h=a.getAttribute('href')||'';if(!/(^|\/)(hoops\/|soccer\/)?index\.html(\?|$)/.test(h))return;if(/[?&]sl=/.test(h))return;
 const t=btoa(unescape(encodeURIComponent(JSON.stringify(slGet()))));a.setAttribute('href',h+(h.includes('?')?'&':'?')+'sl='+encodeURIComponent(t))}catch(err){}});
slGate();
