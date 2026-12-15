'use strict';
// Player customizer: change how any player looks, his build, his name and number, and his style.
// Open a player's page and press Customize (or Look in the League editor). A live preview shows him standing,
// shooting, dunking or celebrating as you change things. Everything saves right away with the league.
//  Name and number: first and last name, jersey number (no two on a team can share one).
//  Build: height and weight (these change how he plays, like in the League editor: height helps rebounds, blocks
//   and shooting over defenders, weight fills out his frame), and wingspan (longer arms on the court, and a long
//   wingspan makes his contests a little tougher to shoot over).
//  Looks: skin tone, hair style and color, beard, headband, arm sleeve, wristband, knee sleeve, shoes and socks.
//  Style: jump shot form (classic, high release, quick release, low push shot), dunk style (one hand, two hands,
//   tomahawk, windmill, or picked by his strength), celebration. Style is only how it looks; it doesn't change makes.
// Players without changes look exactly as before. Saved on each player as p.cus.
// Wraps poseOf, fig3, ik, makeProb, faceSVG, playerUI and editUI.
{const add=[['Franchise','custom','Player customizer','A Customize button on every player page: name, number, height, weight, wingspan, skin, hair, beard, gear, shoes, jump shot form, dunk style and celebration.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(c=>c[0]=='league');if(c)c[2]+=' custom'}catch(e){}
const CUS={
 hair:[['crop','Short crop'],['high','High top'],['waves','Waves'],['afro','Afro'],['twist','Twists'],['bald','Bald'],['bun','Bun']],
 shoe:['White','Black and white','Red','White and black','Green','Orange','Royal blue','Yellow'],
 shot:[['classic','Classic'],['high','High release'],['quick','Quick release'],['push','Low push shot']],
 dunk:[['auto','Picked by his strength'],['one','One hand'],['two','Two hands'],['tomahawk','Tomahawk'],['windmill','Windmill']],
 cel:[[-1,'His own'],[0,'Flex'],[1,'Point to the sky'],[2,'Too small'],[3,'Airplane']],
 gear:[['beard','Beard'],['band','Headband'],['sleeve','Arm sleeve'],['wrist','Wristband'],['knee','Knee sleeve']],
 wsMin:-4,wsMax:10,armK:.016,contestK:.0015};
const cusOn=()=>feat('custom');
// ---------- applying a player's choices to the figure ----------
function cusApply(p,o){const c=p&&p.cus;if(!c||!cusOn())return o;
 if(c.skin)o.skin=c.skin;if(c.hc)o.hc=c.hc;if(c.hair){o.style=c.hair=='bun'?'crop':c.hair;o.bun=c.hair=='bun'}
 CUS.gear.forEach(([k])=>{if(c[k]!=null)o[k]=!!c[k]});if(c.shoe!=null)o.shoe=c.shoe<0?null:SHOES[c.shoe];if(c.sock)o.sock=c.sock;
 if(c.cel!=null&&c.cel>=0)o.cel=c.cel;o.ws=c.ws||0;return o}
// jump shot forms and dunk styles (hand spots are [forward, up(-) or down(+) from the shoulder] in heights)
{const _po=poseOf;poseOf=function(e,o){const p=e&&e.p;if(p&&p.cus)cusApply(p,o);const P0=_po(e,o);const c=p&&p.cus;if(!c||!cusOn())return P0;
  try{const H=o.H,face=o.face,LD=face>0?'R':'L',OF=face>0?'L':'R',sd=s=>s=='R'?1:-1,sw=.1*H*o.wf,b=typeof G!='undefined'&&G?G.b:null;
   const k=e.act&&e.act.k,at=e.act?e.act.t:0,kind=b&&b.sh===e&&b.st=='shot'?b.kind:null;
   const up=(s,dx,dy)=>{P0.hand[s]=[o.gx+sd(s)*sw+P0.lean+dx*face*H,o.y0-.8*H+P0.c+dy*H]};
   if(k=='shot'&&!['fade','float'].includes(kind)&&c.shot&&c.shot!='classic'){
    if(c.shot=='high'){up(LD,.02,-.42);up(OF,-.03,at<.2?-.32:.06);P0.flick=at<.65?LD:null}
    else if(c.shot=='quick'){if(at<.12){up(LD,.1,-.18);up(OF,.04,-.16)}else{up(LD,.08,-.3);up(OF,-.02,.06)}P0.flick=at<.5?LD:null}
    else if(c.shot=='push'){if(at<.25){up(LD,.13,-.2);up(OF,.1,-.19)}else{up(LD,.2,-.2);up(OF,.17,-.18)}P0.flick=null}}
   const dk=k=='dunk'||(e.dk&&(e.z||0)>.5),hang=e.dk&&e.dk.hang>0;
   if(dk&&!hang&&c.dunk&&c.dunk!='auto'){
    if(c.dunk=='one'){up(LD,.1,-.34);up(OF,-.08,.02)}
    else if(c.dunk=='two'){up(LD,.1,-.34);up(OF,.08,-.33)}
    else if(c.dunk=='tomahawk'){if(at<.2){up(LD,-.07,-.36);up(OF,.05,.04)}else{up(LD,.15,-.3);up(OF,-.06,.05)}}
    else if(c.dunk=='windmill'){const a=-1.25*Math.PI*clamp(at/.35,0,1),r=.32;P0.hand[LD]=[o.gx+sd(LD)*sw+P0.lean+Math.sin(a)*r*face*H,o.y0-.8*H+P0.c+Math.cos(a)*r*H];up(OF,-.06,.06)}}
  }catch(err){}return P0}}
// wingspan: longer or shorter arms
let CUSARM=1,CUSH=0;
{const _f=fig3;fig3=function(o,P0){const a0=CUSARM,h0=CUSH;CUSARM=cusOn()?1+clamp(o.ws||0,CUS.wsMin,CUS.wsMax)*CUS.armK:1;CUSH=o.H;try{return _f(o,P0)}finally{CUSARM=a0;CUSH=h0}}}
{const _ik=ik;ik=function(ax,ay,tx,ty,l1,l2,sg){if(CUSARM!==1&&CUSH&&l1<.2*CUSH){l1*=CUSARM;l2*=CUSARM}return _ik(ax,ay,tx,ty,l1,l2,sg)}}
// a long wingspan makes a contest a little tougher to shoot over (a short one a little easier)
{const _mp=makeProb;makeProb=function(e,info,q){const r=_mp(e,info,q);const d=r.cdE;if(cusOn()&&d&&d.p&&d.p.cus&&d.p.cus.ws&&r.cd<5)r.p=clamp(r.p-d.p.cus.ws*CUS.contestK,.02,.97);return r}}
// the portrait on the player page
{const _fs=faceSVG;faceSVG=function(p,sz){if(!p||!p.cus||!cusOn())return _fs(p,sz);const c=p.cus,L0=look(p);
  const L={hair:c.hair?({afro:1,twist:2,bald:3}[c.hair]||0):L0.hair,hc:c.hc||L0.hc,beard:c.beard!=null?!!c.beard:L0.beard,band:c.band!=null?!!c.band:L0.band,skin:c.skin||L0.skin};
  const t=p.tid>=0&&R.t[p.tid]?R.t[p.tid].col:['#475569','#e2e8f0'];sz=sz||64;
  const hair=L.hair==1?`<ellipse cx="32" cy="22" rx="21" ry="17" fill="${L.hc}"/>`:L.hair==3?'':L.hair==2?`<path d="M14 26 Q32 4 50 26 L50 34 L46 30 L42 36 L38 30 L34 36 L30 30 L26 36 L22 30 L18 36 L14 32Z" fill="${L.hc}"/>`:`<path d="M15 27 Q32 6 49 27 Q44 18 32 17 Q20 18 15 27Z" fill="${L.hc}"/>`;
  return`<svg class="face" width="${sz}" height="${sz}" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${t[0]}"/><path d="M10 64 Q12 46 32 46 Q52 46 54 64Z" fill="${t[1]}"/><rect x="27" y="38" width="10" height="10" fill="${L.skin}"/>
 <ellipse cx="32" cy="30" rx="15" ry="17" fill="${L.skin}"/>${hair}${c.hair=='bun'?`<circle cx="32" cy="9" r="5" fill="${L.hc}"/>`:''}${L.band?`<rect x="16" y="20" width="32" height="5" fill="${t[1]}"/>`:''}${L.beard?`<path d="M19 33 Q32 54 45 33 Q40 42 32 42 Q24 42 19 33Z" fill="${L.hc}"/>`:''}
 <circle cx="26" cy="30" r="1.8" fill="#111"/><circle cx="38" cy="30" r="1.8" fill="#111"/><path d="M27 38 Q32 41 37 38" stroke="#5a2d1a" stroke-width="1.6" fill="none"/><path d="M31 31 L30 35 L33 35" stroke="#00000044" fill="none"/></svg>`}}
// ---------- the customizer ----------
const CUSV={id:null,mode:'stand',t0:0,raf:0};
function cusP(){return R&&R.pl.find(q=>q.id===CUSV.id)}
// what he looks like now (his own look, with any changes on top)
function cusCur(p){const L=lk3(p),c=p.cus||{};return{skin:c.skin||L.skin,hc:c.hc||L.hc,hair:c.hair||(L.bun?'bun':L.style),beard:c.beard!=null?!!c.beard:!!L.beard,band:c.band!=null?!!c.band:!!L.band,
 sleeve:c.sleeve!=null?!!c.sleeve:!!L.sleeve,wrist:c.wrist!=null?!!c.wrist:!!L.wrist,knee:c.knee!=null?!!c.knee:!!L.knee,shoe:c.shoe!=null?c.shoe:(L.shoe?SHOES.indexOf(L.shoe):-1),sock:c.sock||L.sock,
 ws:c.ws||0,shot:c.shot||'classic',dunk:c.dunk||'auto',cel:c.cel!=null?c.cel:-1}}
const htTxt2=h=>`${Math.floor(h/12)}'${h%12}"`;
function cusUI(id){const p=R.pl.find(q=>q.id===id);if(!p)return;CUSV.id=id;CUSV.mode=CUSV.mode||'stand';const c=cusCur(p);
 const sel=(k,opts,v)=>`<select onchange="cusSet('${k}',this.value)">${opts.map(([val,n])=>`<option value="${val}" ${String(val)===String(v)?'selected':''}>${n}</option>`).join('')}</select>`;
 const sw=(k,cols,v)=>cols.map(col=>`<button class="cus-sw${col===v?' on':''}" style="background:${col}" title="${col}" onclick="cusSet('${k}','${col}')"></button>`).join('');
 modal(`<h2>Customize ${esc(p.n)}</h2><p class="small">Changes save right away. Height and weight change how he plays; looks and style don't.</p>
 <div class="cusw"><div class="cusl"><canvas id="cusCv" width="200" height="320"></canvas><div class="row cusm">${[['stand','Stand'],['shot','Shoot'],['dunk','Dunk'],['cel','Celebrate']].map(([m,n])=>`<button class="xs${CUSV.mode==m?' on':''}" onclick="cusMode('${m}')">${n}</button>`).join('')}</div></div>
 <div class="cusf">
  <h3>Name and number</h3><div class="row"><label>First <input value="${esc(p.fn)}" maxlength="14" size="9" onchange="cusSet('fn',this.value)"></label><label>Last <input value="${esc(p.ln)}" maxlength="16" size="10" onchange="cusSet('ln',this.value)"></label><label>No. <input type="number" min="0" max="99" value="${p.num}" style="width:56px" onchange="cusSet('num',this.value)"></label></div>
  <h3>Build</h3>
  <label class="cusr">Height <input type="range" min="66" max="92" value="${p.ht}" oninput="cusSet('ht',this.value,1)"> <b id="cus_ht">${htTxt2(p.ht)}</b></label>
  <label class="cusr">Weight <input type="range" min="150" max="320" step="5" value="${p.wt}" oninput="cusSet('wt',this.value,1)"> <b id="cus_wt">${p.wt} lb</b></label>
  <label class="cusr">Wingspan <input type="range" min="${CUS.wsMin}" max="${CUS.wsMax}" value="${c.ws}" oninput="cusSet('ws',this.value,1)"> <b id="cus_ws">${c.ws>=0?'+':''}${c.ws} in</b></label>
  <h3>Looks</h3>
  <div class="cusrow"><span>Skin</span>${sw('skin',SKIN,c.skin)}</div>
  <div class="cusrow"><span>Hair</span>${sel('hair',CUS.hair,c.hair)}</div>
  <div class="cusrow"><span>Hair color</span>${sw('hc',HAIR.concat(['#d4d4d8','#b91c1c','#2563eb']),c.hc)}</div>
  <div class="cusrow">${CUS.gear.map(([k,n])=>`<label class="cusck"><input type="checkbox" ${c[k]?'checked':''} onchange="cusSet('${k}',this.checked?1:0)"> ${n}</label>`).join('')}</div>
  <div class="cusrow"><span>Shoes</span>${sel('shoe',[[-1,'Team colors']].concat(CUS.shoe.map((n,i)=>[i,n])),c.shoe)}<span>Socks</span>${sel('sock',[['#f8fafc','White'],['#111827','Black']],c.sock)}</div>
  <h3>Style</h3>
  <div class="cusrow"><span>Jump shot</span>${sel('shot',CUS.shot,c.shot)}</div>
  <div class="cusrow"><span>Dunk</span>${sel('dunk',CUS.dunk,c.dunk)}</div>
  <div class="cusrow"><span>Celebration</span>${sel('cel',CUS.cel,c.cel)}</div>
  <div class="row">${B(`cusReset()`,'Undo all looks and style','xs')}${B(`cusDone()`,'Done','big')}</div>
 </div></div>`);cusLoop()}
function cusSet(k,v,live){const p=cusP();if(!p)return;p.cus=p.cus||{};const c=p.cus;
 if(k=='fn'||k=='ln'){p[k]=String(v).trim()||p[k];p.n=p.fn+' '+p.ln}
 else if(k=='num'){const n=clamp(v|0,0,99);if(p.tid>=0&&R.pl.some(q=>q!==p&&q.tid===p.tid&&q.num===n)){toast(`Someone on his team already wears ${n}.`);return cusUI(p.id)}p.num=n}
 else if(k=='ht'){p.ht=clamp(v|0,66,92);const el=$('cus_ht');if(el)el.textContent=htTxt2(p.ht)}
 else if(k=='wt'){p.wt=clamp(v|0,150,320);const el=$('cus_wt');if(el)el.textContent=p.wt+' lb'}
 else if(k=='ws'){c.ws=clamp(v|0,CUS.wsMin,CUS.wsMax);const el=$('cus_ws');if(el)el.textContent=(c.ws>=0?'+':'')+c.ws+' in'}
 else if(k=='shoe'||k=='cel')c[k]=+v;
 else if(CUS.gear.some(g=>g[0]==k))c[k]=+v;
 else c[k]=v;
 // sliders save a moment after you stop dragging (saving the whole league on every step would stutter)
 clearTimeout(CUSV.sv);if(live)CUSV.sv=setTimeout(hSave,400);else hSave();if(!live&&['skin','hc','fn','ln','num'].includes(k))return cusUI(p.id)}
function cusMode(m){CUSV.mode=m;CUSV.t0=performance.now();document.querySelectorAll('.cusm button').forEach(b=>b.classList.toggle('on',b.getAttribute('onclick').includes(`'${m}'`)))}
function cusReset(){const p=cusP();if(!p)return;delete p.cus;hSave();cusUI(p.id)}
function cusDone(){const p=cusP();cancelAnimationFrame(CUSV.raf);clearTimeout(CUSV.sv);hSave();if(p)playerUI(p.id);else closeModal()}
// the live preview: the same figure as on the court, drawn on its own little canvas
function cusDraw(){const cv=$('cusCv'),p=cusP();if(!cv||!p)return false;const x=cv.getContext('2d'),oldCX=CX,oldG=G;
 const t=(performance.now()-(CUSV.t0||0))/1000,m=CUSV.mode;
 try{G=null;CX=x;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);const g=x.createLinearGradient(0,0,0,cv.height);g.addColorStop(0,'#0f172a');g.addColorStop(1,'#1e293b');x.fillStyle=g;x.fillRect(0,0,cv.width,cv.height);
  x.fillStyle='#c99a5b';x.fillRect(0,cv.height-40,cv.width,40);
  const L=lk3(p),col=p.tid>=0&&R.t[p.tid]?R.t[p.tid].col:['#475569','#e2e8f0'],H=Math.round(230*p.ht/86),gx=100,y0=cv.height-24;
  const e={p,act:null,z:0,vx:0,vy:0,ph:0,fa:0,cd:{},t:0},cyc=m=='shot'?1.6:m=='dunk'?1.4:1;const u=t%cyc;let lift=0;
  if(m=='shot'){if(u<.35)e.act={k:'gather',t:u};else{e.act={k:'shot',t:u-.35};e.z=Math.max(0,Math.sin(Math.min(1,(u-.35)/.7)*Math.PI))*.8;lift=e.z}}
  if(m=='dunk'){e.act={k:'dunk',t:u};e.z=Math.max(.6,Math.sin(Math.min(1,u/1)*Math.PI)*2.5);lift=e.z}
  if(m=='cel')e.cel=1;
  const o={gx,y0:y0-lift*H*.12,H,face:1,wf:L.wf,skin:L.skin,hc:L.hc,style:L.style,bun:L.bun,beard:L.beard,band:L.band,sleeve:L.sleeve,wrist:L.wrist,knee:L.knee,jer:col[0],trim:col[1],shorts:col[0],sock:L.sock,shoe:L.shoe,num:p.num,kit:'tank',cel:L.cel};
  x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(gx,y0,H*.16,H*.04,0,0,7);x.fill();
  const P0=poseOf(e,o),lh=fig3(o,P0);
  if((m=='shot'||m=='dunk')&&lh){x.fillStyle='#ea580c';x.beginPath();x.arc(lh[0]+4,lh[1]-H*.03,H*.045,0,7);x.fill();x.strokeStyle='#431407';x.lineWidth=1;x.stroke()}
 }catch(err){console.warn('customizer',err)}finally{CX=oldCX;G=oldG}return true}
function cusLoop(){cancelAnimationFrame(CUSV.raf);const f=()=>{if(!cusDraw())return;CUSV.raf=requestAnimationFrame(f)};f()}
// ---------- the buttons that open it ----------
{const _pu=playerUI;playerUI=function(id){_pu(id);try{if(!cusOn())return;const p=R.pl.find(q=>q.id===id),mb=$('modal').querySelector('.mbox'),cl=mb&&mb.querySelector('.mclose');
  if(p&&mb&&!mb.querySelector('.cusbtn'))(cl||mb).insertAdjacentHTML('beforebegin',`<div class="row cusbtn">${B(`cusUI(${id})`,'Customize')}</div>`)}catch(e){}}}
if(typeof editUI=='function'){const _eu=editUI;editUI=function(t){const r=_eu(t);try{if(cusOn())document.querySelectorAll('button[onclick^="edRatings("]').forEach(b=>{const id=+/\d+/.exec(b.getAttribute('onclick'))[0];b.insertAdjacentHTML('afterend',' '+B(`cusUI(${id})`,'Look','xs'))})}catch(e){}return r}}
{const css=document.createElement('style');css.textContent=`.cusw{display:flex;gap:18px;flex-wrap:wrap}.cusl{flex:0 0 200px}.cusl canvas{border-radius:10px;display:block}.cusm{margin-top:6px;gap:4px}.cusm button.on{background:#f97316;color:#0b1020}
.cusf{flex:1 1 300px;min-width:260px}.cusf h3{margin:12px 0 6px}.cusrow{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}.cusrow>span{min-width:76px;opacity:.8}
.cus-sw{width:24px;height:24px;min-width:0;padding:0;border-radius:50%;border:2px solid #334155}.cus-sw.on{border-color:#facc15;box-shadow:0 0 0 2px #facc15}.cusr{display:flex;align-items:center;gap:8px;margin:4px 0}.cusr input{flex:1}.cusck{display:inline-flex;gap:4px;align-items:center;margin-right:8px}`;document.head.appendChild(css)}
