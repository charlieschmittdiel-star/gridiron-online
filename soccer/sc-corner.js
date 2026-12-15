'use strict';
// Corner plays (Pitch Lab, manager mode). Call a routine for your corners, the way a coach would:
//  1 Standard     - the usual set-up: big men spread across the six-yard box, ball to the best header.
//  2 Near post    - runners load the near post, ball whipped in to the near post for a flick-on or a glance.
//  3 Far post     - your best header waits at the back post, ball floated over everyone to him.
//  4 Short        - a teammate comes short, it's played to his feet and he works a better angle.
//  5 Edge of box  - a shooter waits on the edge of the area, ball pulled back along the grass for a first-time hit.
//  6 Penalty spot - runners attack the penalty spot from deep, ball dropped onto the spot.
//  7 Crowd keeper - bodies around the keeper, ball driven into the six-yard box.
// Pick your default on the Tactics screen (Set pieces), "Mix it up" to vary it, or call a play for this corner in the
// match: when your team lines up a corner, press 1-7 (or tap a button). The players move to the new spots and the
// taker waits for them. If you take your own corners, the target starts on the play's spot. The other team defends
// as usual (markers follow your runners). Switch: "Corner plays" (Set pieces). In a player career the manager calls
// them. Wraps spPlan, spAimInit, spCPUTake, ccHTML, hKey and drawHUD. Load it after sc-coach.js and sc-set3.js.
{const add=[['Set pieces','cplay','Corner plays','Call a routine for your corners (near post, far post, short, edge of the box, penalty spot, crowd the keeper): a default on the Tactics screen, or press 1-7 when your team lines up a corner.']];
 add.forEach(a=>{if(!HFEATS.some(f=>f[1]==a[1]))HFEATS.push(a)})}
try{const c=FCATS.find(x=>x[0]=='set');if(c&&!c[2].split(' ').includes('cplay'))c[2]+=' cplay'}catch(e){}
const CPLAYS=[['std','Standard','The usual: ball to the best header'],['near','Near post','Whipped to the near post for a flick'],['far','Far post','Floated to the back post'],
 ['short','Short','Played short, then a better angle'],['edge','Edge of box','Pulled back for a first-time shot'],['spot','Penalty spot','Runners attack the spot from deep'],['keeper','Crowd keeper','Driven into a crowded six-yard box']];
const cpOn=()=>feat('cplay')&&typeof ccOK=='function'&&ccOK();
const cpMine=sp=>!!(sp&&sp.kind=='corner'&&sp.k===0&&cpOn()&&G&&!G.drill&&!G.tut);
function cpDefault(){try{const v=CC().sp.cplay||'std';return v=='mix'?CPLAYS[1+Math.floor(rnd()*(CPLAYS.length-1))][0]:CPLAYS.some(c=>c[0]==v)?v:'std'}catch(e){return'std'}}
const cpName=id=>(CPLAYS.find(c=>c[0]==id)||CPLAYS[0])[1];
// spots for the box men: [metres out from the goal line, metres across from the middle (+ = near-post side)]
const CP_SPOTS={near:[[5.2,3.3],[6.4,1.3],[7.6,4.2],[10,.4],[12,-2.2]],far:[[6.6,-4.3],[5.7,-2.2],[8.6,-1],[11,1.6],[12.6,-5.2]],
 spot:[[15.5,0],[16.5,3],[16.5,-3],[6,1.2],[14,-5.5]],keeper:[[1.4,.9],[2.1,-1.6],[3.1,2.6],[4.2,-.2],[11,-2]]};
// where the delivery goes, as one of those spots (the first box man's), or null for a pass to feet
const CP_AIM={near:[5.2,3.3,'loft'],far:[6.6,-4.3,'loft'],spot:[11,0,'loft'],keeper:[4.2,0,'driven']};
// move the box men (and the men marking them) to the play's spots
function cpApply(sp,play){if(!sp||sp.kind!='corner')return;sp.cplay=play;const s=G.dir[sp.k],gx=goalX(s),side=sp.y<34?-1:1,iy=-side,pos=sp.pos,role=sp.role;
 const put=(e,p,r,m)=>{if(!e||!p)return;pos.set(e,[clamp(p[0],.6,PL-.6),clamp(p[1],.6,PW-.6)]);if(r)role.set(e,{r,m:m||null})},pt=(d,yy)=>[gx-s*d,34+side*yy];
 // put everyone back where the normal set-up had them first, so calling plays one after another doesn't drift
 if(sp.cpBase)sp.cpBase.forEach((p,e)=>pos.set(e,p.slice()));else{sp.cpBase=new Map();pos.forEach((p,e)=>sp.cpBase.set(e,p.slice()))}
 const S=CP_SPOTS[play];if(S){sp.box.slice().sort((a,c)=>spAer(c)-spAer(a)).forEach((e,i)=>{const z=S[i%S.length];put(e,pt(z[0]+(i>=S.length?1.5:0),z[1]),'box')})}
 if(play=='short'&&sp.short)put(sp.short,[gx-s*3.6,sp.y+iy*3.4],'short');
 if(play=='edge'){if(!sp.edge){const pool=onT(sp.k).filter(e=>!e.off&&e!==sp.e&&e.pos!='GK'&&!sp.box.includes(e)&&e!==sp.short);if(pool.length){sp.edge=pool.sort((a,c)=>(c.p.sk.lng||50)-(a.p.sk.lng||50))[0]}}
  if(sp.edge)put(sp.edge,pt(18.2,1.2),'edge')}
 // the markers stay goal-side of their men
 role.forEach((r,d)=>{if(r.r!='mark'||!r.m||d.t===sp.k)return;const p=pos.get(r.m);if(!p)return;
  if(r.m===sp.short){const ux=p[0]-sp.x,uy=p[1]-sp.y,l=Math.hypot(ux,uy)||1;put(d,[sp.x+ux/l*Math.max(9.8,l+1.2),sp.y+uy/l*Math.max(9.8,l+1.2)]);return}
  const ux=gx-p[0],uy=34-p[1],l=Math.hypot(ux,uy)||1;put(d,[p[0]+ux/l*.9,p[1]+uy/l*.9])});
 // the user's aim (if you take it yourself) starts on the play's target
 if(sp.user)try{spAimInit(sp)}catch(e){}}
{const _pl=spPlan;spPlan=function(sp){_pl(sp);try{sp.cpBase=null;if(cpMine(sp))cpApply(sp,sp.cplayCall||cpDefault())}catch(err){console.error(err)}}}
{const _ai=spAimInit;spAimInit=function(sp){_ai(sp);try{if(!cpMine(sp)||!sp.cplay)return;const s=G.dir[sp.k],gx=goalX(s),side=sp.y<34?-1:1,A=CP_AIM[sp.cplay];
  if(A){sp.aim={x:gx-s*(A[0]-.4),y:34+side*A[1]}}else if(sp.cplay=='short'&&sp.short){const p=sp.pos.get(sp.short);if(p)sp.aim={x:p[0],y:p[1]}}else if(sp.cplay=='edge'&&sp.edge){const p=sp.pos.get(sp.edge);if(p)sp.aim={x:p[0],y:p[1]}}
  spClamp(sp);sp.mate=spMate(sp)}catch(err){console.error(err)}}}
// the computer taking your corner follows the play
{const _ct=spCPUTake;spCPUTake=function(sp){try{if(cpMine(sp)&&sp.cplay&&sp.cplay!='std'&&sp.e&&!(sp.call&&spMe())){const s=G.dir[sp.k],gx=goalX(s),side=sp.y<34?-1:1,play=sp.cplay;
   if(play=='short'&&sp.short&&!sp.short.off)return spDo(sp,{t:'feet',r:sp.short});
   if(play=='edge'&&sp.edge&&!sp.edge.off)return spDo(sp,{t:'feet',r:sp.edge});
   const A=CP_AIM[play];if(A){const x=gx-s*(A[0]-.4),y=34+side*A[1]+(rnd()-.5)*1.2,r=sp.box.slice().sort((a,c)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(c.x-x,c.y-y))[0]||null;return spDo(sp,{t:A[2],x,y,r})}}}catch(err){console.error(err)}
  return _ct(sp)}}
// the edge man hits a pull-back first time when the computer has him (you shoot yourself when he's your man); after
// a short corner the man on the ball plays on as normal (usually a cross from the better angle)
{const _st=hStep;hStep=function(dt){const r=_st(dt);try{const C=G&&G.cpAfter;if(C){C.t-=dt;const b=G.b;if(C.t<=0||G.phase!='live')G.cpAfter=null;
   else if(b.own===C.e&&!(C.e===G.ctl&&!G.auto)){G.cpAfter=null;C.e.cd.dec=0;shoot(C.e,.85,null)}}}catch(err){console.error(err);if(G)G.cpAfter=null}return r}}
{const _do=spDo;spDo=function(sp,a){const play=sp&&cpMine(sp)?sp.cplay:null;_do(sp,a);try{if(play=='edge'&&a&&a.t=='feet'&&a.r)G.cpAfter={e:a.r,t:3}}catch(err){}}}
// calling a play in the match
function cpCall(id){const sp=G&&G.sp;if(!cpMine(sp)||!sp.placed||!CPLAYS.some(c=>c[0]==id))return;sp.cplayCall=id;cpApply(sp,id);
 sp.cpu=Math.max(sp.cpu||0,sp.t+1.2);sp.sw0=sp.cpu;sp.swW=0;say(`Corner: ${cpName(id)}`,1.2);cpButtons()}
{const _hk=hKey;hKey=function(code,down){try{const sp=G&&G.sp;if(down&&/^Digit[1-7]$/.test(code)&&cpMine(sp)&&sp.placed&&G.phase=='dead'&&!G.paused&&!G.rp&&!G.auto){cpCall(CPLAYS[+code.slice(5)-1][0]);return}}catch(err){console.error(err)}return _hk(code,down)}}
// tap buttons (phones and mouse), shown while your corner is being set up
function cpButtons(){const show=(()=>{try{const sp=G&&G.sp;return !!(cpMine(sp)&&sp.placed&&G.phase=='dead'&&!G.paused&&!G.rp&&!G.auto&&!$('gamewrap').hidden)}catch(e){return false}})();
 let box=$('cpbox');if(!show){if(box)box.remove();return}
 const cur=G.sp.cplay||'std';const html=CPLAYS.map((c,i)=>`<button data-cp="${c[0]}" title="${esc(c[2])}" style="font:700 12px system-ui;padding:5px 8px;margin:2px;border-radius:7px;border:1px solid ${cur==c[0]?'#facc15':'#475569'};background:${cur==c[0]?'#facc15':'rgba(15,23,42,.85)'};color:${cur==c[0]?'#111':'#e2e8f0'};cursor:pointer">${i+1} ${esc(c[1])}</button>`).join('');
 if(!box){box=document.createElement('div');box.id='cpbox';box.style.cssText='position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:6;text-align:center;max-width:96vw;pointer-events:auto';
  box.addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-cp]');if(!b)return;e.preventDefault();e.stopPropagation();cpCall(b.dataset.cp)});$('gamewrap').appendChild(box)}
 if(box.dataset.cur!==cur){box.dataset.cur=cur;box.innerHTML=`<div style="font:700 12px system-ui;color:#fde68a;text-shadow:0 1px 2px #000;margin-bottom:2px">Call the corner (1-7)</div>${html}`}}
{const _dh=drawHUD;drawHUD=function(){_dh();try{cpButtons()}catch(err){}}}
// the Tactics screen: default corner play
{const _ch=ccHTML;ccHTML=function(){const h=_ch();try{if(!h||!feat('cplay'))return h;const v=CC().sp.cplay||'std';
  return h+`<div class="row"><label>Corner play <select onchange="CC().sp.cplay=this.value;hSave()">${CPLAYS.map(c=>`<option value="${c[0]}" ${v==c[0]?'selected':''}>${esc(c[1])}</option>`).join('')}<option value="mix" ${v=='mix'?'selected':''}>Mix it up</option></select></label></div><p class="small">In a match, press 1-7 when your team lines up a corner to call a different play.</p>`}catch(err){return h}}}
// the controls page
{const _kh=keysHTML;keysHTML=function(){const h=_kh();if(!feat('cplay'))return h;return h+`<table class="t"><tr><th colspan="2">Corner plays (manager)</th></tr>${CPLAYS.map((c,i)=>`<tr><td>${esc(c[1])}: ${esc(c[2])}</td><td><kbd>${i+1}</kbd></td></tr>`).join('')}</table>`}}
