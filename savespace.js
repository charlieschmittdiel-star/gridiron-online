'use strict';
// Save space: the "Packed saves" switch, a storage meter on the Game features page, a Storage space panel to free up
// room, and a warning when a save does not fit. Shared by all three games (the packing itself lives in store.js).
// Loaded near the end, after the Game features page files and before the lock file.
(function(){
 if(typeof STORE_RAW=='undefined'||!STORE_RAW)return;
 const F=typeof FEATS!='undefined'?FEATS:typeof HFEATS!='undefined'?HFEATS:null;
 const sw=['Help','bigsave','Packed saves','Big saves (leagues, careers and their backups) are packed to a fraction of their size, so the browser\'s save space lasts much longer. Off: new saves are stored full size and fill up the space about 8 times faster.'];
 if(F&&!F.some(f=>f[1]==sw[1])){let i=-1;F.forEach((f,j)=>{if(f[0]=='Help')i=j});F.splice(i<0?F.length:i+1,0,sw)}

 const MB=n=>(n/1048576).toFixed(n<104858?2:1)+' MB';
 const pct=()=>Math.min(100,Math.round(storeUsed()/STORE_EST*100));
 const OTHER=STORE_BOX?'full':'free';
 // which game a stored key belongs to
 const strip=k=>k.replace(/^[a-z]+:/,'');
 const game=k=>{k=strip(k);return k.startsWith('hoops_')?'Basketball':k.startsWith('soccer_')?'Soccer':k.startsWith('gd')?'Football':'Other'};
 const isBak=k=>/(_bak[12]|_b[12]|_v\d+|_prerestore|_preimport)$/.test(strip(k));
 const isHL=k=>/^(gdhl_|hoops_hl|soccer_hl)/.test(strip(k));
 const size=k=>k.length+(STORE_RAW.get(k)||'').length;
 function groups(){const o={mine:{},bak:0,hl:0,other:0,ok:[],hk:[],xk:[]};
  STORE_RAW.keys().forEach(k=>{const n=size(k);if(STORE_SHARED.has(k))return;
   if(!storeMine(k)){o.other+=n;o.xk.push(k);return}
   if(isBak(k)){o.bak+=n;o.ok.push(k);return}
   if(isHL(k)){o.hl+=n;o.hk.push(k);return}
   const g=game(k);o.mine[g]=(o.mine[g]||0)+n});return o}

 const css=`#ssp{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:99990;display:flex;align-items:center;justify-content:center;font:15px system-ui,sans-serif}
 #ssp .sb{background:#13202b;color:#e8f0f5;border:1px solid #2c4456;border-radius:14px;padding:20px 24px;width:min(560px,92vw);max-height:88vh;overflow:auto;box-shadow:0 10px 40px #000a}
 #ssp h2{margin:0 0 6px;font-size:22px}#ssp p{margin:6px 0;color:#b9cad6;line-height:1.4}
 #ssp .bar{height:16px;border-radius:8px;background:#0a1219;overflow:hidden;margin:10px 0 4px;border:1px solid #2c4456}
 #ssp .bar i{display:block;height:100%;background:linear-gradient(90deg,#2fbf71,#e3c04a 70%,#e0533f)}
 #ssp table{width:100%;border-collapse:collapse;margin:10px 0}#ssp td{padding:7px 4px;border-top:1px solid #22384a;vertical-align:middle}
 #ssp td:nth-child(2){text-align:right;white-space:nowrap;color:#ffd84d;font-weight:700}#ssp td:last-child{text-align:right;width:1%;white-space:nowrap}
 #ssp small{display:block;color:#8fa6b6;font-size:12px}
 #ssp button{font:600 14px system-ui,sans-serif;padding:7px 14px;border-radius:8px;border:1px solid #3d6079;background:#1d3446;color:#e8f0f5;cursor:pointer}
 #ssp button:hover{background:#28475f}#ssp button.go{background:#2f7d4f;border-color:#3f9d65}#ssp button.bad{background:#6b2a22;border-color:#8c3b30}
 #ssp .msg{min-height:20px;color:#7ee0a5;font-weight:600}#ssp .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:10px}
 #sstoast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99989;background:#5a1f18;color:#fff;border:1px solid #a4483a;border-radius:12px;padding:12px 16px;font:15px system-ui,sans-serif;display:flex;gap:12px;align-items:center;box-shadow:0 6px 24px #0009;max-width:92vw}
 #sstoast.warn{background:#4d3b0e;border-color:#9b7a24}#sstoast button{font:600 14px system-ui,sans-serif;padding:6px 12px;border-radius:8px;border:0;cursor:pointer;background:#fff;color:#222}
 #sstoast .x{background:transparent;color:#fff;padding:4px 6px}
 .ssline{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 12px;padding:8px 12px;border-radius:10px;background:rgba(127,127,127,.12);font-size:14px}
 .ssline .bar{flex:1;min-width:120px;height:10px;border-radius:5px;background:rgba(0,0,0,.35);overflow:hidden}.ssline .bar i{display:block;height:100%;background:linear-gradient(90deg,#2fbf71,#e3c04a 70%,#e0533f)}
 .ssline button{font:600 13px system-ui,sans-serif;padding:5px 12px;border-radius:8px;border:1px solid #888;background:rgba(255,255,255,.1);color:inherit;cursor:pointer}`;
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

 // after space was freed: finish any save that is still waiting, and save the current game again
 function resave(){
  try{if(typeof hSave=='function')hSave();else if(typeof save=='function'&&typeof R!='undefined'&&R)save()}catch(e){console.error(e)}
  try{storeFlush()}catch(e){}
  try{if(typeof saveWarn!='undefined'&&/Saving failed/.test(saveWarn)&&!STORE_FULL)saveWarn=''}catch(e){}}
 function drop(keys){keys.forEach(k=>{try{STORE_RAW.del(k)}catch(e){}})}
 let msg='';
 function panel(){const o=groups(),u=storeUsed();
  const rows=Object.keys(o.mine).sort().map(g=>`<tr><td>${g}<small>Your current saves and settings. Keep these.</small></td><td>${MB(o.mine[g])}</td><td></td></tr>`).join('');
  const del=(id,label,txt,n,cls)=>`<tr><td>${label}<small>${txt}</small></td><td>${MB(n)}</td><td>${n>0?`<button class="${cls||''}" data-a="${id}">Delete</button>`:''}</td></tr>`;
  let h=document.getElementById('ssp');if(!h){h=document.createElement('div');h.id='ssp';document.body.appendChild(h);
   h.addEventListener('click',e=>{if(e.target===h)close();const a=e.target.dataset&&e.target.dataset.a;if(a)act(a)})}
  h.innerHTML=`<div class="sb"><h2>Storage space</h2>
   <p>The browser gives these games about 5 MB of save space in total. All three games and both the free and full versions share it.</p>
   <div class="bar"><i style="width:${pct()}%"></i></div><p><b>${MB(u)}</b> used of about 5 MB (${pct()}%).${STORE_WAIT.size?' A save is still being packed.':''}</p>
   <table>${rows}
   ${del('bak','Older backup copies','Extra copies the games keep in case a save gets damaged. Your current saves stay.',o.bak)}
   ${del('hl','Saved highlights','Highlight reels from past games.',o.hl)}
   ${del('other',`The ${OTHER} version's saves`,`Saves made in the ${OTHER} version (or left over from before the two versions got separate saves). Only delete these if you don't play the ${OTHER} version.`,o.other,'bad')}
   </table>
   <div class="msg">${msg}</div>
   <div class="row"><button class="go" data-a="pack">Pack all saves now</button><button data-a="close">Close</button></div></div>`;
  msg=''}
 function act(a){const before=storeUsed(),o=groups();
  if(a=='close')return close();
  if(a=='pack'){storePackAll();resave()}
  if(a=='bak'){if(!confirm('Delete the older backup copies? Your current saves stay.'))return;drop(o.ok);resave()}
  if(a=='hl'){if(!confirm('Delete all saved highlights?'))return;drop(o.hk);resave()}
  if(a=='other'){if(!confirm(`Delete every save from the ${OTHER} version? This cannot be undone.`))return;
   if(!confirm(`Are you sure? Leagues and careers in the ${OTHER} version will be gone for good.`))return;drop(o.xk);resave()}
  const freed=before-storeUsed();msg=STORE_WAIT.size?'Still not enough room. Try deleting something else.':freed>1024?`Freed ${MB(freed)}.`:'Done.';
  STORE_FULL=STORE_WAIT.size?STORE_FULL:0;if(!STORE_WAIT.size)toastOff();panel()}
 function close(){const h=document.getElementById('ssp');if(h)h.remove();try{if(typeof VW!='undefined'&&VW.page=='feat'||typeof PAGE!='undefined'&&PAGE=='feat')featUI()}catch(e){}}
 addEventListener('keydown',e=>{if(e.key=='Escape'&&document.getElementById('ssp')){e.stopImmediatePropagation();close()}},true);
 window.ssOpen=panel;

 // warning at the bottom of the screen
 function toastOff(){const t=document.getElementById('sstoast');if(t)t.remove()}
 function toast(text,warn){toastOff();const t=document.createElement('div');t.id='sstoast';if(warn)t.className='warn';
  t.innerHTML=`<span>${text}</span><button>Free up space</button><button class="x" title="Hide">✕</button>`;
  t.children[1].onclick=()=>{toastOff();panel()};t.children[2].onclick=toastOff;document.body.appendChild(t)}
 let shown=0;
 addEventListener('storefull',()=>{if(Date.now()-shown<20000)return;shown=Date.now();toast('Your game could not be saved: the browser\'s save space is full.')});
 addEventListener('load',()=>setTimeout(()=>{if(pct()>=85&&!document.getElementById('sstoast'))toast(`Save space is ${pct()}% full. Free up some room so your games keep saving.`,1)},6000));

 // meter on the Game features page
 if(typeof featUI=='function'){const _f=featUI;featUI=function(...a){const r=_f.apply(this,a);try{
  const h=[...document.querySelectorAll('h1')].find(x=>x.textContent.trim()=='Game features'&&x.offsetParent!==null);
  if(h&&!document.querySelector('.ssline')){const d=document.createElement('div');d.className='ssline';
   d.innerHTML=`<b>Save space</b><span class="bar"><i style="width:${pct()}%"></i></span><span>${MB(storeUsed())} of about 5 MB</span><button type="button">Storage space</button>`;
   d.querySelector('button').onclick=panel;const n=h.nextElementSibling&&h.nextElementSibling.tagName=='P'?h.nextElementSibling:h;n.after(d)}}catch(e){console.error(e)}return r}}
})();
