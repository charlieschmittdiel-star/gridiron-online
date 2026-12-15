'use strict';
// Car mods (Neighborhood, N14). Ace Body Shop now tunes and styles your ride, on top of repairs. Everything is per
// car and stays with it (and is paid from your career money).
//  Upgrades (3 levels each, priced by the car's value):
//   - Engine: higher top speed and quicker acceleration.
//   - Transmission: much quicker acceleration, a little top speed.
//   - Tires: sharper steering and better grip off the road.
//   - Body kit (light, strong panels): a little quicker, and crashes dent it less.
//   - Nitro: hold N for a burst of speed (with a flame out the back). The bottle refills while you drive without it;
//     each level holds more. Works at the speedway too.
//  Design (looks only):
//   - Paint (any of 12 colors), wraps (racing stripes, flames, checkerboard, camo, carbon hood, two-tone, pinstripe),
//     rims (chrome, black, gold, neon), interior (black, tan, red, white) and window tint.
// The upgrades work everywhere you drive, the speedway included. Switch: "Car mods" (Career, needs Cars and driving).
// Wraps hdCarStep, hdCarTop, hdCrash, hdBody, hdKeysTxt. Load it after cars.js, wreck.js, drift.js, race.js and race3.js.
{const add=[['Career','carmods','Car mods','Ace Body Shop tunes your car (engine, transmission, tires, body kit, nitro on N) and styles it (paint, wraps, rims, interior, window tint).']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const CM_UP={eng:['Engine','Top speed and acceleration',[.06,.04]],trans:['Transmission','Acceleration (and a little top speed)',[.015,.07]],tires:['Tires','Steering and grip off the road',[0,0]],
 body:['Body kit','A little quicker; crashes dent it less',[0,.03]],nitro:['Nitro','Hold N for a burst of speed',[0,0]]};
const CM_COST=[.06,.12,.22],CM_BASE=.004;                 // a level costs this share of the car's price (plus a small base)
const CM_PAINT=['#ef4444','#f97316','#facc15','#22c55e','#14b8a6','#3b82f6','#6366f1','#a855f7','#ec4899','#f8fafc','#71717a','#111827'];
const CM_WRAP={none:'None',stripes:'Racing stripes',flames:'Flames',checker:'Checkerboard',camo:'Camo',carbon:'Carbon hood',two:'Two-tone',pin:'Pinstripe'};
const CM_RIMS={std:'Standard',chrome:'Chrome',black:'Black',gold:'Gold',neon:'Neon'};
const CM_INT={black:'Black',tan:'Tan',red:'Red',white:'White'};
const CM_TINT={none:'None',light:'Light',dark:'Dark'};
const CM_DESIGN_COST={paint:.006,wrap:.012,rims:.008,inter:.006,tint:.004};
const cmOn=()=>feat('carmods')&&feat('cars');
function cmAll(){const h=HCAR();if(!h.mods||typeof h.mods!='object')h.mods={};return h.mods}
function cmOf(id){if(!id)return null;const M=cmAll();if(!M[id])M[id]={eng:0,trans:0,tires:0,body:0,nitro:0,paint:null,wrap:'none',rims:'std',inter:'black',tint:'none'};return M[id]}
const cmLvlCost=(id,lv)=>{const K=HD_CAR[id];return Math.round(((K?K.p:.1)*CM_COST[lv]+CM_BASE)*1000)/1000};
// ---------- on the road ----------
const CMN={fuel:1,on:0},CMX={top:1,acc:1};
// top speed and acceleration read through a multiplier (on top of any other one, like the cheat codes' getters)
try{Object.values(HD_CAR).forEach(c=>['top','acc'].forEach(k=>{const d=Object.getOwnPropertyDescriptor(c,k);if(!d)return;const g0=d.get?d.get:(()=>d.value);Object.defineProperty(c,k,{get:()=>g0()*CMX[k],configurable:true,enumerable:true})}))}catch(e){console.error(e)}
{const _st=hdCarStep;hdCarStep=function(dt,...a){const C=HD&&HD.car,K=C&&HD_CAR[C.id],m=C&&cmOn()?cmOf(C.id):null;if(!m||!K)return _st.call(this,dt,...a);
  const keep={grass:K.grass},f=k=>CM_UP[k][2];
  let top=1+m.eng*f('eng')[0]+m.trans*f('trans')[0],acc=1+m.eng*f('eng')[1]+m.trans*f('trans')[1]+m.body*f('body')[1];
  // nitro: hold N while driving forward
  const cap=m.nitro?1+m.nitro:0;CMN.on=0;if(cap&&HD.drive&&!HD.pan&&HDK.n&&HDK.w&&CMN.fuel>0){CMN.on=1;CMN.fuel=Math.max(0,CMN.fuel-dt/cap);top*=1.25;acc*=1.5}else if(cap)CMN.fuel=Math.min(1,CMN.fuel+dt*.08);
  CMX.top=top;CMX.acc=acc;K.grass=Math.min(.95,(keep.grass||.55)+m.tires*.07);
  let r;try{r=_st.call(this,dt,...a)}finally{CMX.top=1;CMX.acc=1;if(keep.grass===undefined)delete K.grass;else K.grass=keep.grass}
  // tires: sharper steering on top of the normal turn
  try{if(m.tires&&HD.drive&&!HD.pan){const st=(HDK.d?1:0)-(HDK.a?1:0);C.a+=st*dt*2.7*clamp(C.v/170,-1,1)*m.tires*.09}}catch(e){}return r}}
// the body kit takes some of the hit
if(typeof hdCrash=='function'){const _cr=hdCrash;hdCrash=function(C,imp,...a){try{const m=C&&cmOn()?cmOf(C.id):null;if(m&&m.body&&imp>100)imp=100+(imp-100)*(1-.15*m.body)}catch(e){}return _cr.call(this,C,imp,...a)}}
// ---------- the looks ----------
function cmMine(a,col){try{const C=HD&&HD.car;return !!(C&&cmOn()&&a===C.a&&HD_CAR[C.id]&&col===HD_CAR[C.id].c)}catch(e){return false}}
const cmDk=(c,f)=>{try{const n=parseInt(c.slice(1),16);let r=n>>16&255,g=n>>8&255,b=n&255;r=Math.round(r*f);g=Math.round(g*f);b=Math.round(b*f);return`rgb(${Math.min(255,r)},${Math.min(255,g)},${Math.min(255,b)})`}catch(e){return c}};
{const _ct=hdCarTop;hdCarTop=function(g,x,y,a,col){if(!cmMine(a,col))return _ct(g,x,y,a,col);const m=cmOf(HD.car.id),paint=m.paint||col;
  _ct(g,x,y,a,paint);try{g.save();g.translate(x,y);g.rotate(a);g.beginPath();hdRR(g,-52,-25,104,50,12);g.clip();
   const w=m.wrap,acc=paint=='#f8fafc'||paint=='#facc15'?'#111827':'#f8fafc';
   if(w=='stripes'){g.fillStyle=acc;g.globalAlpha=.85;g.fillRect(-52,-7,104,5);g.fillRect(-52,2,104,5)}
   else if(w=='pin'){g.strokeStyle=acc;g.globalAlpha=.8;g.lineWidth=1.5;g.beginPath();g.moveTo(-50,-21);g.lineTo(48,-21);g.moveTo(-50,21);g.lineTo(48,21);g.stroke()}
   else if(w=='two'){g.fillStyle=cmDk(paint,.45);g.fillRect(-52,-25,40,50)}
   else if(w=='carbon'){g.fillStyle='#1f2937';g.fillRect(26,-25,26,50);g.strokeStyle='#374151';g.lineWidth=1;for(let i=-25;i<25;i+=4){g.beginPath();g.moveTo(26,i);g.lineTo(52,i+4);g.stroke()}}
   else if(w=='checker'){g.globalAlpha=.75;for(let i=0;i<13;i++)for(let j=0;j<6;j++)if((i+j)%2){g.fillStyle='#111827';g.fillRect(-52+i*8,-25+j*8.4,8,8.4)}else{g.fillStyle='#f8fafc';g.fillRect(-52+i*8,-25+j*8.4,8,8.4)}g.globalAlpha=1;
    g.fillStyle='#1e293bdd';hdRR(g,6,-19,20,38,5);g.fill();hdRR(g,-34,-18,14,36,5);g.fill()}
   else if(w=='flames'){g.globalAlpha=.92;[-1,1].forEach(sd=>{[['#f97316',0],['#facc15',3]].forEach(([c,o])=>{g.fillStyle=c;g.beginPath();g.moveTo(52,sd*(25-o));
     for(let i=0;i<4;i++){const x0=40-i*12;g.lineTo(x0,sd*(16+o*.5+(i%2?3:0)));g.lineTo(x0-6,sd*(22-o*.3))}g.lineTo(4,sd*25);g.closePath();g.fill()})});g.globalAlpha=1;
    g.fillStyle='#1e293bdd';hdRR(g,6,-19,20,38,5);g.fill();hdRR(g,-34,-18,14,36,5);g.fill()}
   else if(w=='camo'){const cs=[cmDk(paint,.6),'#3f6212','#57534e'];let s=7;const rr=()=>(s=(s*16807)%2147483647)/2147483647;g.globalAlpha=.7;for(let i=0;i<16;i++){g.fillStyle=cs[i%3];g.beginPath();g.ellipse(-48+rr()*96,-22+rr()*44,4+rr()*8,3+rr()*6,rr()*3,0,7);g.fill()}g.globalAlpha=1;
    g.fillStyle='#1e293bdd';hdRR(g,6,-19,20,38,5);g.fill();hdRR(g,-34,-18,14,36,5);g.fill()}
   g.globalAlpha=1;
   // interior through the glass, and the tint on top
   const ic={black:'#0f172a',tan:'#c8a26b',red:'#991b1b',white:'#e5e7eb'}[m.inter]||'#0f172a';g.fillStyle=ic;g.globalAlpha=.45;hdRR(g,9,-15,14,30,4);g.fill();hdRR(g,-31,-14,8,28,3);g.fill();
   if(m.tint!='none'){g.fillStyle='#020617';g.globalAlpha=m.tint=='dark'?.55:.3;hdRR(g,6,-19,20,38,5);g.fill();hdRR(g,-34,-18,14,36,5);g.fill()}g.globalAlpha=1;g.restore();
   // rims peeking out at the corners
   if(m.rims!='std'){const rc={chrome:'#e2e8f0',black:'#111827',gold:'#eab308',neon:'#22d3ee'}[m.rims];g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#0b0f19';[[-34,-27],[30,-27],[-34,23],[30,23]].forEach(([px,py])=>{g.fillRect(px,py,14,4)});g.fillStyle=rc;[[-30,-27],[34,-27],[-30,23],[34,23]].forEach(([px,py])=>{g.fillRect(px,py+1,6,2)});
    if(m.rims=='neon'){g.shadowColor='#22d3ee';g.shadowBlur=10;g.fillRect(-30,-26,6,2);g.fillRect(34,24,6,2);g.shadowBlur=0}g.restore()}
   // nitro flame
   if(CMN.on){g.save();g.translate(x,y);g.rotate(a);const t=performance.now()/60,L=18+Math.sin(t)*5;[[-52,-12],[-52,8]].forEach(([px,py])=>{const gr=g.createLinearGradient(px,0,px-L,0);gr.addColorStop(0,'#e0f2fe');gr.addColorStop(.4,'#38bdf8');gr.addColorStop(1,'rgba(56,189,248,0)');g.fillStyle=gr;g.beginPath();g.moveTo(px,py-3);g.lineTo(px-L,py+2);g.lineTo(px,py+7);g.fill()});g.restore()}}catch(e){try{g.restore()}catch(x){}}}}
// ---------- the shop (in Ace Body Shop) ----------
function cmBuyLvl(k){const h=HCAR(),id=h.ride,m=cmOf(id);if(!m||!CM_UP[k])return hdBody();const lv=m[k];if(lv>=3)return hdBody('That one is maxed out.');const c=cmLvlCost(id,lv);if(!hdCan(c))return hdBody('Not enough money yet.');
 hdPay(`${CM_UP[k][0]} level ${lv+1}: ${HD_CAR[id].n}`,-c);m[k]=lv+1;if(k=='nitro')CMN.fuel=1;save();hdKeysTxt&&hdKeysTxt();hdBody(`${CM_UP[k][0]} upgraded to level ${lv+1}.`)}
function cmSet(k,v){const h=HCAR(),id=h.ride,m=cmOf(id);if(!m)return hdBody();if(m[k]===v)return hdBody();const c=CM_DESIGN_COST[k]||0;if(!hdCan(c))return hdBody('Not enough money yet.');
 hdPay(`Car design: ${HD_CAR[id].n}`,-c);m[k]=v;save();hdBody('Looking good.')}
function cmShopHTML(){const h=HCAR(),id=h.ride,K=id&&HD_CAR[id];if(!K)return'';const m=cmOf(id);
 let x=`<h3>Upgrades</h3>`;Object.keys(CM_UP).forEach(k=>{const lv=m[k],U=CM_UP[k];x+=hdRow(`${U[0]} <span class="small">${'●'.repeat(lv)}${'○'.repeat(3-lv)}</span>`,U[1],lv>=3?'Maxed':HM$(cmLvlCost(id,lv)),lv>=3?'':hdBtn(`cmBuyLvl('${k}')`,`Level ${lv+1}`,hdCan(cmLvlCost(id,lv))))});
 const sel=(k,O,price)=>`<div class="hdi"><div class="hdt"><b>${{wrap:'Wrap',rims:'Rims',inter:'Interior',tint:'Window tint'}[k]}</b><span>${HM$(price)} to change</span></div><div class="hdbt" style="flex-wrap:wrap;display:flex;gap:4px">${Object.keys(O).map(v=>(m[k]===v?`<b class="small">${O[v]} ✓</b>`:B(`cmSet('${k}','${v}')`,O[v],'go'))).join('')}</div></div>`;
 x+=`<h3>Design</h3><div class="hdi"><div class="hdt"><b>Paint</b><span>${HM$(CM_DESIGN_COST.paint)} to change</span></div><div class="hdbt" style="display:flex;flex-wrap:wrap;gap:4px">${[null].concat(CM_PAINT).map(c=>`<button title="${c?c:'Factory color'}" onclick="cmSet('paint',${c?`'${c}'`:'null'})" style="width:24px;height:24px;border-radius:50%;border:2px solid ${(m.paint||null)===c?'#facc15':'#334155'};background:${c||K.c};cursor:pointer">${c?'':'F'}</button>`).join('')}</div></div>`;
 x+=sel('wrap',CM_WRAP,CM_DESIGN_COST.wrap)+sel('rims',CM_RIMS,CM_DESIGN_COST.rims)+sel('inter',CM_INT,CM_DESIGN_COST.inter)+sel('tint',CM_TINT,CM_DESIGN_COST.tint);
 return`<div class="cmshop">${x}<p class="small dim">Upgrades and designs stay with this car. ${m.nitro?'Hold N while driving for nitro.':''}</p></div>`}
{const _bd=hdBody;hdBody=function(...a){const r=_bd.apply(this,a);try{if(!cmOn()||HD&&HD.burn)return r;const pb=$('hdpan')&&$('hdpan').querySelector('.hdpb');if(pb)pb.insertAdjacentHTML('beforeend',cmShopHTML())}catch(e){console.error(e)}return r}}
// nitro on the keys line, and a gauge while you drive
if(typeof hdKeysTxt=='function'){const _kt=hdKeysTxt;hdKeysTxt=function(...a){const r=_kt.apply(this,a);try{const el=$('hdkeys'),C=HD&&HD.car,m=C&&cmOn()?cmOf(C.id):null;if(el&&HD.drive&&m&&m.nitro&&!/N nitro/.test(el.textContent))el.textContent+=' · N nitro'}catch(e){}return r}}
if(typeof hdCarUI=='function'){const _cu=hdCarUI;hdCarUI=function(g,...a){const r=_cu.call(this,g,...a);try{const C=HD&&HD.car,m=C&&HD.drive&&cmOn()?cmOf(C.id):null;if(m&&m.nitro&&!HD.pan){const x=C.x-30,y=C.y+40;g.fillStyle='#0f172acc';g.fillRect(x-2,y-2,64,9);g.fillStyle=CMN.on?'#e0f2fe':'#38bdf8';g.fillRect(x,y,60*CMN.fuel,5)}}catch(e){}return r}}
