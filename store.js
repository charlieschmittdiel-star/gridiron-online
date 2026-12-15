'use strict';
// Separate save boxes for the free and full versions.
// Both websites live at the same address (charlieschmittdiel-star.github.io), so a browser gave them ONE shared
// save box: playing one version overwrote the other version's leagues, careers and settings.
// The full version keeps the original box. The free version gets its own box, and the first time it opens it
// copies whatever was in the shared box, so nobody loses progress. After that the two never touch each other.
// The device ID and access-code keys stay shared (they belong to the computer, not to a save).
// Load this file FIRST, before any other game file. Used by all three games.
const STORE_BOX=''; // 'free' = free version, '' = full version. This line is the only difference between the two repos' copies.

const STORE_SHARED=new Set(['gddev','gdlic','gdsl']);
let STORE_IDB=Promise.resolve();

// ---------- packed saves (the "Packed saves" switch on the Game features page) ----------
// A browser gives each website only about 5 MB of save space, shared by all three games and both versions.
// Big saves (leagues, careers and their backups) are packed down to a fraction of their size before they are
// stored, and unpacked again when the game reads them, so the games never notice. Small settings stay as they are.
// Old unpacked saves still load fine; they get packed the next time they are saved (or right after the game opens).
// lz-string 1.5.0 (MIT License, Copyright (c) 2013 pieroxy, https://github.com/pieroxy/lz-string)
function storeLZMake(){var LZString=function(){var r=String.fromCharCode,o="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",n="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$",e={};function t(r,o){if(!e[r]){e[r]={};for(var n=0;n<r.length;n++)e[r][r.charAt(n)]=n}return e[r][o]}var i={compressToBase64:function(r){if(null==r)return"";var n=i._compress(r,6,function(r){return o.charAt(r)});switch(n.length%4){default:case 0:return n;case 1:return n+"===";case 2:return n+"==";case 3:return n+"="}},decompressFromBase64:function(r){return null==r?"":""==r?null:i._decompress(r.length,32,function(n){return t(o,r.charAt(n))})},compressToUTF16:function(o){return null==o?"":i._compress(o,15,function(o){return r(o+32)})+" "},decompressFromUTF16:function(r){return null==r?"":""==r?null:i._decompress(r.length,16384,function(o){return r.charCodeAt(o)-32})},compressToUint8Array:function(r){for(var o=i.compress(r),n=new Uint8Array(2*o.length),e=0,t=o.length;e<t;e++){var s=o.charCodeAt(e);n[2*e]=s>>>8,n[2*e+1]=s%256}return n},decompressFromUint8Array:function(o){if(null==o)return i.decompress(o);for(var n=new Array(o.length/2),e=0,t=n.length;e<t;e++)n[e]=256*o[2*e]+o[2*e+1];var s=[];return n.forEach(function(o){s.push(r(o))}),i.decompress(s.join(""))},compressToEncodedURIComponent:function(r){return null==r?"":i._compress(r,6,function(r){return n.charAt(r)})},decompressFromEncodedURIComponent:function(r){return null==r?"":""==r?null:(r=r.replace(/ /g,"+"),i._decompress(r.length,32,function(o){return t(n,r.charAt(o))}))},compress:function(o){return i._compress(o,16,function(o){return r(o)})},_compress:function(r,o,n){if(null==r)return"";var e,t,i,s={},u={},a="",p="",c="",l=2,f=3,h=2,d=[],m=0,v=0;for(i=0;i<r.length;i+=1)if(a=r.charAt(i),Object.prototype.hasOwnProperty.call(s,a)||(s[a]=f++,u[a]=!0),p=c+a,Object.prototype.hasOwnProperty.call(s,p))c=p;else{if(Object.prototype.hasOwnProperty.call(u,c)){if(c.charCodeAt(0)<256){for(e=0;e<h;e++)m<<=1,v==o-1?(v=0,d.push(n(m)),m=0):v++;for(t=c.charCodeAt(0),e=0;e<8;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}else{for(t=1,e=0;e<h;e++)m=m<<1|t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t=0;for(t=c.charCodeAt(0),e=0;e<16;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}0==--l&&(l=Math.pow(2,h),h++),delete u[c]}else for(t=s[c],e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;0==--l&&(l=Math.pow(2,h),h++),s[p]=f++,c=String(a)}if(""!==c){if(Object.prototype.hasOwnProperty.call(u,c)){if(c.charCodeAt(0)<256){for(e=0;e<h;e++)m<<=1,v==o-1?(v=0,d.push(n(m)),m=0):v++;for(t=c.charCodeAt(0),e=0;e<8;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}else{for(t=1,e=0;e<h;e++)m=m<<1|t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t=0;for(t=c.charCodeAt(0),e=0;e<16;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}0==--l&&(l=Math.pow(2,h),h++),delete u[c]}else for(t=s[c],e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;0==--l&&(l=Math.pow(2,h),h++)}for(t=2,e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;for(;;){if(m<<=1,v==o-1){d.push(n(m));break}v++}return d.join("")},decompress:function(r){return null==r?"":""==r?null:i._decompress(r.length,32768,function(o){return r.charCodeAt(o)})},_decompress:function(o,n,e){var t,i,s,u,a,p,c,l=[],f=4,h=4,d=3,m="",v=[],g={val:e(0),position:n,index:1};for(t=0;t<3;t+=1)l[t]=t;for(s=0,a=Math.pow(2,2),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;switch(s){case 0:for(s=0,a=Math.pow(2,8),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;c=r(s);break;case 1:for(s=0,a=Math.pow(2,16),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;c=r(s);break;case 2:return""}for(l[3]=c,i=c,v.push(c);;){if(g.index>o)return"";for(s=0,a=Math.pow(2,d),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;switch(c=s){case 0:for(s=0,a=Math.pow(2,8),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;l[h++]=r(s),c=h-1,f--;break;case 1:for(s=0,a=Math.pow(2,16),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;l[h++]=r(s),c=h-1,f--;break;case 2:return v.join("")}if(0==f&&(f=Math.pow(2,d),d++),l[c])m=l[c];else{if(c!==h)return null;m=i+i.charAt(0)}v.push(m),l[h++]=i+m.charAt(0),i=m,0==--f&&(f=Math.pow(2,d),d++)}}};return i}();return LZString}
const STORE_LZ=storeLZMake();
const STORE_TAG='LZ1',STORE_MIN=2048,STORE_BIG=65536,STORE_EST=5242880;
// STORE_TAG: packed saves start with it. STORE_MIN: smaller values stay unpacked. STORE_BIG: values this big are packed
// in the background so a game never stutters. STORE_EST: about how many characters fit (5 MB).
let STORE_FULL=0,STORE_RAW=null,STORE_W=null,STORE_N=0;
const STORE_MEMO=[]; // the last few [plain, packed] pairs, so one save is not packed twice (main save + backup)
const STORE_WAIT=new Map(); // big saves being packed in the background: stored key -> {v: plain text, n: job number}
function storeOn(){try{return typeof feat!='function'||!!feat('bigsave')}catch(e){return true}}
function storeMemo(a,z){STORE_MEMO.unshift([a,z]);if(STORE_MEMO.length>6)STORE_MEMO.length=6}
function storeCheck(v,z){return z.length<v.length&&STORE_LZ.decompressFromUTF16(z.slice(STORE_TAG.length))===v}
function storePack(v){if(v.length<STORE_MIN||v.startsWith(STORE_TAG))return v;
 for(const m of STORE_MEMO)if(m[0]===v)return m[1];
 let z=null;try{z=STORE_TAG+STORE_LZ.compressToUTF16(v)}catch(e){return v}
 // safety check: only keep the packed copy if it unpacks to exactly the same save
 if(!storeCheck(v,z))return v;
 storeMemo(v,z);return z}
function storeUnpack(z){if(typeof z!='string'||!z.startsWith(STORE_TAG))return z;
 for(const m of STORE_MEMO)if(m[1]===z)return m[0];
 let v=null;try{v=STORE_LZ.decompressFromUTF16(z.slice(STORE_TAG.length))}catch(e){}
 if(typeof v!='string'){console.error('A packed save could not be unpacked');return null}
 storeMemo(v,z);return v}
// keys that belong to the version that is running (the free version's keys start with "free:")
function storeMine(k){return !STORE_SHARED.has(k)&&(STORE_BOX?k.startsWith(STORE_BOX+':'):!/^[a-z]+:/.test(k))}
// write one value straight into storage. If it does not fit: pack everything else, try again, and if it still does not
// fit, tell the game ("storefull" event) so it can offer to free up space.
function storeRawPut(key,z,plain){try{STORE_RAW.set(key,z);return true}catch(e){}
 storePackAll();if(z===plain&&plain.length>=STORE_MIN)z=storePack(plain);
 try{STORE_RAW.set(key,z);return true}catch(e){}
 STORE_FULL=Date.now();try{dispatchEvent(new CustomEvent('storefull',{detail:{key,size:z.length}}))}catch(e){}
 return false}
// pack every big unpacked save of this version. Returns how many were packed.
function storePackAll(){if(!STORE_RAW)return 0;let n=0;
 STORE_RAW.keys().forEach(k=>{if(!storeMine(k))return;const v=STORE_RAW.get(k);if(!v||v.length<STORE_MIN||v.startsWith(STORE_TAG))return;
  const z=storePack(v);if(z!==v)try{STORE_RAW.set(k,z);n++}catch(e){}});return n}
// finish every background save right now (when the page closes or reloads, or when space was freed up)
function storeFlush(){if(!STORE_RAW)return;[...STORE_WAIT].forEach(([key,w])=>{if(storeRawPut(key,storePack(w.v),w.v))STORE_WAIT.delete(key)})}
// the background packer: a small helper that runs beside the game. If the browser does not allow one, packing
// simply happens right away instead.
let STORE_BUSY=null; // the save the background packer is working on right now: {key, n, v}
function storeWorker(){if(STORE_W!==null)return STORE_W;STORE_W=false;
 try{const code='const LZ=('+storeLZMake+')(),T='+JSON.stringify(STORE_TAG)+';onmessage=e=>{const n=e.data[0],v=e.data[1];let z=null;'+
   'try{z=T+LZ.compressToUTF16(v);if(!(z.length<v.length&&LZ.decompressFromUTF16(z.slice(T.length))===v))z=null}catch(x){z=null}postMessage([n,z])}';
  const w=new Worker(URL.createObjectURL(new Blob([code],{type:'text/javascript'})));
  w.onmessage=e=>{const b=STORE_BUSY,z=e.data[1];STORE_BUSY=null;
   if(b){if(z)storeMemo(b.v,z);const j=STORE_WAIT.get(b.key);
    if(j&&j.n===b.n){if(storeRawPut(b.key,z||b.v,b.v))STORE_WAIT.delete(b.key)}
    // a newer save of the same thing is already waiting: store this one meanwhile (it is still newer than what is stored)
    else if(j&&z)try{STORE_RAW.set(b.key,z)}catch(x){}}
   storeKick()};
  w.onerror=()=>{STORE_W=false;STORE_BUSY=null;storeFlush()};STORE_W=w}catch(e){STORE_W=false}
 return STORE_W}
// send the next waiting save to the background packer. Only the newest copy of each save is ever packed, so a burst of
// saves (like simming many days) never piles up.
function storeKick(){if(STORE_BUSY||!STORE_W)return;
 for(const [key,j] of STORE_WAIT){if(j.sent)continue;
  const m=STORE_MEMO.find(x=>x[0]===j.v); // already packed, like the backup copy of the save that was just packed
  if(m){if(storeRawPut(key,m[1],j.v))STORE_WAIT.delete(key);else j.sent=1;continue}
  j.sent=1;STORE_BUSY={key,n:j.n,v:j.v};STORE_W.postMessage([j.n,j.v]);return}}
// roughly how much of the browser's save space is used, in characters (about 1 character = 1 byte of the 5 MB)
function storeUsed(){if(!STORE_RAW)return 0;let t=0;STORE_RAW.keys().forEach(k=>{t+=k.length+(STORE_RAW.get(k)||'').length});return t}

(function(){
 let ls=null;try{ls=window.localStorage}catch(e){}
 const P=STORE_BOX?STORE_BOX+':':'',S=typeof Storage!='undefined'&&Storage.prototype;
 if(ls&&S){const g=S.getItem,s=S.setItem,r=S.removeItem,map=(st,k)=>P&&st===ls&&!STORE_SHARED.has(String(k))?P+k:k;
  STORE_RAW={get:k=>g.call(ls,k),set:(k,v)=>s.call(ls,k,v),del:k=>{STORE_WAIT.delete(k);r.call(ls,k)},
   keys:()=>{const a=[];for(let i=0;i<ls.length;i++){const k=ls.key(i);if(k!=null)a.push(k)}return a}};
  // one-time copy of the shared box into the free version's own box
  if(P)try{if(g.call(ls,P+'__copied')==null){let full=0;const keys=[];for(let i=0;i<ls.length;i++){const k=ls.key(i);if(k!=null&&!k.startsWith(P)&&!STORE_SHARED.has(k))keys.push(k)}
   keys.forEach(k=>{try{if(g.call(ls,P+k)==null)s.call(ls,P+k,g.call(ls,k))}catch(e){full=1}});
   s.call(ls,P+'__copied',String(Date.now()));
   if(full)setTimeout(()=>alert('Some of your saves could not be copied into the free version because browser storage is full. They are still safe in the full version.'),1500)}}catch(e){console.error(e)}
  S.getItem=function(k){if(this!==ls)return g.call(this,k);const key=map(this,k),w=STORE_WAIT.get(key);return w?w.v:storeUnpack(g.call(this,key))};
  S.setItem=function(k,v){if(this!==ls)return s.call(this,k,v);k=String(k);v=String(v);const key=map(this,k),pk=!STORE_SHARED.has(k)&&storeOn();
   STORE_WAIT.delete(key);
   // big save: hand it to the background packer, the game carries on right away
   if(pk&&v.length>=STORE_BIG&&!v.startsWith(STORE_TAG)){const m=STORE_MEMO.find(x=>x[0]===v);
    if(!m&&storeWorker()){STORE_WAIT.set(key,{v,n:++STORE_N});storeKick();return}}
   const z=pk?storePack(v):v;
   try{return s.call(this,key,z)}catch(e){
    // out of room: pack every save of this version (and this one, even with the switch off), then try once more
    if(!STORE_SHARED.has(k)&&storeRawPut(key,z,v))return;
    throw e}};
  S.removeItem=function(k){if(this===ls)STORE_WAIT.delete(map(this,k));return r.call(this,map(this,k))};
  // never lose a save that is still being packed when the page closes or reloads
  addEventListener('pagehide',storeFlush);addEventListener('beforeunload',storeFlush);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden')storeFlush()});
  // after the game has started, quietly pack any old unpacked saves (one at a time, so nothing stutters)
  addEventListener('load',()=>setTimeout(()=>{if(!storeOn())return;const ks=STORE_RAW.keys().filter(k=>{if(!storeMine(k))return false;const v=g.call(ls,k);return v&&v.length>=STORE_MIN&&!v.startsWith(STORE_TAG)});
   const step=()=>{const k=ks.shift();if(k==null)return;const v=g.call(ls,k);if(v&&!v.startsWith(STORE_TAG)&&!STORE_WAIT.has(k)){const z=storePack(v);if(z!==v)try{s.call(ls,k,z)}catch(e){}}setTimeout(step,100)};step()},2000));
  // ask the browser to keep saves even when the computer runs low on disk space
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>{if(!p)navigator.storage.persist()}).catch(()=>{})}catch(e){}}
 if(!P)return;
 // IndexedDB (football save slots): this version opens its own database, copied once from the shared one
 const idb=typeof indexedDB!='undefined'&&indexedDB;if(!idb)return;
 const op=idb.open.bind(idb),nm=n=>n+'~'+STORE_BOX;
 idb.open=function(n,...a){return op(nm(n),...a)};
 const req=(q)=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
 const openDB=(n)=>new Promise((ok,no)=>{const q=op(n,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('slots'))q.result.createObjectStore('slots')};q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
 let done=null;try{done=localStorage.getItem('__idbcopied')}catch(e){}
 if(done==null)STORE_IDB=(async()=>{try{
  const a=await openDB('gridiron-slots'),st=a.transaction('slots','readonly').objectStore('slots');
  const [ks,vs]=await Promise.all([req(st.getAllKeys()),req(st.getAll())]);a.close();
  const b=await openDB(nm('gridiron-slots'));
  if(ks.length)await new Promise((ok,no)=>{const tx=b.transaction('slots','readwrite'),o=tx.objectStore('slots');ks.forEach((k,i)=>o.put(vs[i],k));tx.oncomplete=ok;tx.onerror=()=>no(tx.error)});
  b.close();try{localStorage.setItem('__idbcopied',String(Date.now()))}catch(e){}
 }catch(e){console.error('Copying save slots failed',e)}})();
 // make sure the copy is finished before the game reads its save slots
 addEventListener('DOMContentLoaded',()=>{if(typeof slotDB=='function'){const _d=slotDB;slotDB=async function(...x){await STORE_IDB;return _d.apply(this,x)}}});
})();
