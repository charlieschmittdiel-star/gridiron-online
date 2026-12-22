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
// The packed text is exactly what lz-string 1.5.0 makes (MIT License, Copyright (c) 2013 pieroxy,
// https://github.com/pieroxy/lz-string), so older copies of the games can still read it; this is the same method written
// for speed (packing about 5 times faster, unpacking about twice as fast). Never change what it writes.
// It is also sent to the background packer as text, so it must not use anything from outside itself.
function storeLZMake(){
 // pack: LZW over 16-bit characters, written 15 bits at a time. Phrases live in one flat hash table of numbers
 // (phrase number + next character -> longer phrase number) instead of an object keyed by strings.
 function compressToUTF16(s){if(s==null)return'';const n=s.length;let cap=1<<14,mask=cap-1,hn=new Int32Array(cap),hc=new Uint16Array(cap),hv=new Int32Array(cap),cnt=0;
  const first=new Int32Array(65536),fresh=new Uint8Array(65536);let out=new Uint16Array(4096),on=0,val=0,pos=0;
  const slot=(w,c)=>{let i=(Math.imul(w,0x9E3779B1)^Math.imul(c,0x85EBCA6B));i=(i^i>>>15)&mask;while(hv[i]&&(hn[i]!==w||hc[i]!==c))i=i+1&mask;return i};
  const grow=()=>{const a=hn,b=hc,d=hv,m=cap;cap*=2;mask=cap-1;hn=new Int32Array(cap);hc=new Uint16Array(cap);hv=new Int32Array(cap);for(let i=0;i<m;i++)if(d[i]){const j=slot(a[i],b[i]);hn[j]=a[i];hc[j]=b[i];hv[j]=d[i]}};
  const put=(v,bits)=>{for(let i=0;i<bits;i++){val=val<<1|v&1;v>>>=1;if(pos==14){if(on==out.length){const o=new Uint16Array(on*2);o.set(out);out=o}out[on++]=val+32;val=0;pos=0}else pos++}};
  let w=0,wc=0,left=2,size=3,bits=2; // w: number of the phrase so far (0 = none), wc: its first character (for one that is new)
  const flush=()=>{if(w<0){// a character that has not been written before: its code goes out in full
     if(wc<256){put(0,bits);put(wc,8)}else{put(1,bits);put(wc,16)}if(--left==0){left=1<<bits;bits++}fresh[wc]=0}
    else put(w,bits);if(--left==0){left=1<<bits;bits++}};
  for(let i=0;i<n;i++){const c=s.charCodeAt(i);if(!first[c]){first[c]=size++;fresh[c]=1}
   if(w===0){w=fresh[c]?-first[c]:first[c];wc=c;continue}
   const id=w<0?-w:w,k=slot(id,c);if(hv[k]){w=hv[k];continue}
   flush();hn[k]=id;hc[k]=c;hv[k]=size++;if(++cnt*2>cap)grow();w=fresh[c]?-first[c]:first[c];wc=c}
  if(w!==0)flush();put(2,bits);
  for(;;){val<<=1;if(pos==14){if(on==out.length){const o=new Uint16Array(on+1);o.set(out);out=o}out[on++]=val+32;break}pos++}
  return str(out,on)+' '}
 function str(a,n){let r='';for(let i=0;i<n;i+=8192)r+=String.fromCharCode.apply(null,a.subarray(i,Math.min(n,i+8192)));return r}
 // unpack: every phrase is a piece of text that was already written out, so it is only remembered as (start, length)
 function decompressFromUTF16(z){if(z==null)return'';if(z=='')return null;const zn=z.length;let val=z.charCodeAt(0)-32,mask=16384,ix=1;
  const get=bits=>{let r=0;for(let i=0;i<bits;i++){if(val&mask)r|=1<<i;mask>>=1;if(mask==0){mask=16384;val=ix<zn?z.charCodeAt(ix)-32:0;ix++}}return r};
  let out=new Uint16Array(Math.max(1024,zn*8)),on=0,ps=new Int32Array(8192),pl=new Int32Array(8192),size=3;
  const need=k=>{if(on+k>out.length){const o=new Uint16Array(Math.max(out.length*2,on+k));o.set(out);out=o}},
   add=(s,l)=>{if(size==ps.length){const a=new Int32Array(size*2),b=new Int32Array(size*2);a.set(ps);b.set(pl);ps=a;pl=b}ps[size]=s;pl[size++]=l};
  let c=get(2);if(c==2)return'';if(c>2)return null;need(1);out[on++]=get(c?16:8);add(0,1);let ws=0,wl=1,left=4,bits=3;
  for(;;){if(ix>zn)return'';c=get(bits);let s,l;
   if(c==2)return str(out,on);
   if(c<2){const ch=get(c?16:8);need(1);s=on;l=1;out[on++]=ch;add(s,1);if(--left==0){left=1<<bits;bits++}}
   else if(c<size){s=ps[c];l=pl[c];need(l);const at=on;for(let i=0;i<l;i++)out[on++]=out[s+i];s=at}
   else if(c===size){need(wl+1);s=on;l=wl+1;for(let i=0;i<wl;i++)out[on++]=out[ws+i];out[on++]=out[ws]}
   else return null;
   add(ws,wl+1);ws=s;wl=l;if(--left==0){left=1<<bits;bits++}}}
 return{compressToUTF16,decompressFromUTF16}}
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

// ---------- backups and highlight reels (kept small) ----------
// The backup copy of a basketball or soccer save (key_b1), refreshed at most every 3 minutes. It used to be written on
// every save together with a second copy (key_b2), so each league took up three times its size.
const STORE_BT={};
function storeBackup(k,s){const now=Date.now();if(now-(STORE_BT[k]||0)<180000)return;
 try{localStorage.setItem(k+'_b1',s);localStorage.removeItem(k+'_b2');STORE_BT[k]=now}catch(e){}}
// A highlight reel is a list of frames with the same layout (positions of every player). reelPack keeps the first frame
// and, for every value in it, only how it changes from frame to frame: 3 to 4 times smaller once packed. It returns
// null when the frames would not come back exactly the same, and then the frames are stored as they are.
function reelLeaves(o,a){if(Array.isArray(o)){let s='[';for(const v of o)s+=reelLeaves(v,a);return s+']'}
 if(o&&typeof o=='object'){let s='{';for(const k in o)s+=k+':'+reelLeaves(o[k],a);return s+'}'}a.push(o);return'.'}
function reelPack(fr){try{const src=JSON.stringify(fr),F=JSON.parse(src),out=[];let i=0;const L=F.map(f=>{const a=[];return{s:reelLeaves(f,a),a}});
  while(i<F.length){let j=i+1;while(j<F.length&&L[j].s===L[i].s)j++;const g=L.slice(i,j).map(x=>x.a),num=v=>typeof v=='number',m=g.every(a=>a.every(v=>!num(v)||Number.isInteger(v)))?1:10;
   out.push([j-i,F[i],g[0].map((v0,c)=>{const col=g.map(a=>a[c]);if(col.every(v=>v===v0))return 0;
    if(col.every(v=>num(v)&&Math.round(v*m)/m===v)){let p=Math.round(v0*m);return col.slice(1).map(v=>{const q=Math.round(v*m),d=q-p;p=q;return d})}return[col]}),m]);i=j}
  return JSON.stringify(reelOpen(out))===src?out:null}catch(e){return null}}
function reelOpen(z){const fr=[];for(const [n,f0,cols,m] of z){const cur=cols.map(()=>0);let started=0;
  for(let k=0;k<n;k++){let c=0;const walk=o=>{if(Array.isArray(o))return o.map(walk);if(o&&typeof o=='object'){const r={};for(const q in o)r[q]=walk(o[q]);return r}
     const d=cols[c],i=c++;if(!d)return o;if(Array.isArray(d[0]))return d[0][k];cur[i]=started?cur[i]+d[k-1]:Math.round(o*m);return cur[i]/m};fr.push(walk(f0));started=1}}return fr}
// the saved reels of basketball and soccer: a list of {t: title, z: packed frames, ...}, newest first. Reels saved by an
// older version (key itself, with plain frames) are still shown, and are packed the next time the list is saved.
const reelKey=k=>k+'_2',reelFrames=h=>h.fr||(h.z?reelOpen(h.z):[]);
function reelList(k){const get=q=>{try{const a=JSON.parse(localStorage.getItem(q));return Array.isArray(a)?a:[]}catch(e){return[]}};return get(k).concat(get(reelKey(k)))}
function reelSave(k,L){try{localStorage.setItem(reelKey(k),JSON.stringify(L.map(h=>{if(!h.fr)return h;const z=reelPack(h.fr);if(!z)return h;const r={...h,z};delete r.fr;return r})));localStorage.removeItem(k);return true}catch(e){return false}}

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
