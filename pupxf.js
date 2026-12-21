'use strict';
// More X-factors to choose from (football career). Every position used to have exactly one X-factor (gm.js XF);
// now each has three: the old one plus two new ones below. You unlock each on the Upgrade your player page (its key
// rating at 80 and some XP) and choose which one is switched on: only one can be on at a time (R.xfOn), as before.
// The new ones go through the same gate as the old ones (xfMe in field2.js), so "X-factor zone" still applies: in a
// game they only work while you're in the zone. When one changes a play you get a burst and its name over your head.
const XFD={
 bazooka:['Bazooka','Deep balls (25+ yards) get there much faster, so defenders have less time to close on them.','str'],
 escape:['Escape artist','The first defender to get to you in the pocket on each play bounces off you.','awr'],
 truck:['Freight train','Tacklers have a much harder time bringing you down while you carry the ball.','str'],
 gear2:['Second gear','Carrying the ball with nobody within 6 yards in front of you: you run 12% faster.','spd'],
 yac:['YAC monster','For 2.5 seconds after a catch you are 15% faster and harder to bring down.','spd'],
 strip:['Strip sack','Your sacks knock the ball loose a quarter of the time.','str'],
 closer:['Closer','Within 5 yards of the ball (the quarterback holding it, or the runner) you are 15% faster.','spd'],
 sure:['Sure tackler','Ball carriers rarely break your tackles, jukes and spins included.','awr'],
 ballhawk:['Ball hawk','While a pass is in the air you break on it 20% faster, and passes thrown near you get picked more.','awr']};
const XF2={QB:['bazooka','escape'],RB:['truck','gear2'],WR:['yac','gear2'],TE:['truck','yac'],DL:['strip','closer'],LB:['closer','sure'],CB:['ballhawk','sure'],S:['ballhawk','sure']};
const PXF_OLD=40,PXF_NEW=60;
// every X-factor your position can choose from: {id,n,d,k (key rating),c (XP),old}
function pxfAll(g){const L=[];if(typeof XF!='undefined'&&XF[g]){const x=XF[g];L.push({id:x[0],n:x[1],d:x[2],k:x[3],c:PXF_OLD,old:1})}
 (XF2[g]||[]).forEach(id=>{const x=XFD[id];if(x)L.push({id,n:x[0],d:x[1],k:x[2],c:PXF_NEW,old:0})});return L}
const pxfHas=id=>(R.xfU||[]).includes(id);
function pxfNow(){const p=meRow();if(!p||!R.xfOn)return null;return pxfAll(p.g).find(x=>x.id===R.xfOn&&pxfHas(x.id))||null}
function pxfUnlock(id){const p=meRow();if(!p)return;const x=pxfAll(p.g).find(o=>o.id===id);if(!x||pxfHas(id))return pupUI();
 if(x.old)return pupXF();
 if((R.xp||0)<x.c||p.sk[x.k]<80){PUP.msg='Not yet: check what it needs below.';PUP.ok=0;return pupUI()}
 R.xp-=x.c;R.xfU=R.xfU||[];R.xfU.push(id);R.xfOn=id;try{if(typeof achGet=='function')achGet('xf')}catch(e){}save();PUP.msg=`${x.n} unlocked and switched on.`;PUP.ok=1;pupUI()}
function pxfSet(id){const p=meRow();if(!p)return;if(id&&!pxfHas(id))return;const x=id&&pxfAll(p.g).find(o=>o.id===id);R.xfOn=id||null;save();PUP.msg=x?`${x.n} is now your X-factor.`:'X-factor switched off.';PUP.ok=1;pupUI()}
// the card on the Upgrade your player page (pup.js calls it)
function pxfCard(p,xp,nm){if(!feat('xf'))return'';const L=pxfAll(p.g);if(!L.length)return'';const kn=k=>k=='skl'?nm.skl.toLowerCase():{spd:'speed',str:'strength',awr:'awareness'}[k]||k;
 const rows=L.map(x=>{const has=pxfHas(x.id),on=has&&R.xfOn===x.id,can=p.sk[x.k]>=80&&xp>=x.c;
  const act=on?B(`pxfSet(null)`,'Turn off'):has?B(`pxfSet('${x.id}')`,'Switch to this','go'):B(`pxfUnlock('${x.id}')`,`Unlock · ${x.c} XP`,can?'go':'dim');
  const st=on?'<span class="pxtag on">ON</span>':has?'<span class="pxtag">Unlocked</span>':`<span class="small dim">Needs ${kn(x.k)} 80 (you have ${p.sk[x.k]}) and ${x.c} XP</span>`;
  return`<div class="pxrow ${on?'on':''}"><div class="pxt"><span class="pxh"><b>${x.n}</b> ${st}</span><span class="small">${x.d}</span></div><div class="pxb">${act}</div></div>`}).join('');
 const n=L.filter(x=>pxfHas(x.id)).length;
 return card(`X-factors · ${n} of ${L.length} unlocked`,`<div class="pxrows">${rows}</div><p class="small dim">Only one can be on at a time: switch whenever you like between games.${feat('xfzone')?' In games it works once you get hot (the X-factor zone).':''}</p>`)}
// the X-factor card on the career home page: which one is on, and a link to choose
{const _ch=careerHub;careerHub=function(...a){const r=_ch.apply(this,a);try{if(!CAR()||!R.me||(G&&G.live)||!feat('xf'))return r;const p=meRow(),m=$('modal');if(!p||!m)return r;
  const sec=[...m.querySelectorAll('.dash section.cardx')].find(s=>{const h=s.querySelector('h4');return h&&h.textContent.trim()=='X-factor'});if(!sec)return r;
  const L=pxfAll(p.g),n=L.filter(x=>pxfHas(x.id)).length,on=pxfNow();
  sec.innerHTML=`<h4>X-factor</h4>${on?`<div class="big">${on.n}</div><p>${on.d}</p><p class="good">Active</p>`:`<p>${n?'None switched on.':'None unlocked yet.'}</p>`}
   <p class="small dim">${n} of ${L.length} unlocked: ${L.map(x=>x.n).join(', ')}.</p>${typeof pupUI=='function'&&pupOn()?B('pupUI()',n?'Choose your X-factor':'See your X-factors','go'):''}`}catch(e){console.error(e)}return r}}
// the in-game X-factor zone line and messages know the new ones too
{const _xm=xzMine;xzMine=function(){const r=_xm();if(r)return r;try{const x=feat('xf')?pxfNow():null;if(x&&!x.old)return[x.id,x.n,x.d,x.k]}catch(e){}return null}}
// ---------- in the game ----------
const PXS={cd:{}};
function pxfFx(id){try{const now=performance.now()/1000;if(now-(PXS.cd[id]||-99)<3)return;PXS.cd[id]=now;const x=XFD[id];if(x&&typeof ssxBurst=='function')ssxBurst('spark','#facc15',x[0],'✖')}catch(e){}}
// speed: Second gear, YAC monster, Closer, Ball hawk; and Escape artist
{const _st=step;step=function(dt,...a){let me=null,s0=0,m=1;
 try{if(G&&G.live&&P&&G.phase=='play'&&!P.over&&CAR()){const b=P.b,d=G.dir;
  let x;
  if((x=xfMe('gear2'))&&G.poss=='U'&&b.st=='carry'&&b.c===x&&!P.def.some(p=>!p.gone&&!p.fall&&dist(p,x)<6&&(p.x-x.x)*d>-1)){me=x;m*=1.12;if(!P.pxG){P.pxG=1;pxfFx('gear2')}}
  if((x=xfMe('yac'))&&G.poss=='U'&&b.st=='carry'&&b.c===x&&P.rec===x){if(P.pxY==null){P.pxY=P.t;pxfFx('yac')}if(P.t-P.pxY<2.5){me=x;m*=1.15}}
  if((x=xfMe('closer'))&&G.poss=='C'){const t=b.st=='carry'?b.c:b.st=='qb'?P.off[0]:null;if(t&&P.off.includes(t)&&dist(x,t)<5){me=x;m*=1.15;if(!P.pxC){P.pxC=1;pxfFx('closer')}}}
  if((x=xfMe('ballhawk'))&&G.poss=='C'&&b.st=='air'&&P.def.includes(x)){me=x;m*=1.2}
  if((x=xfMe('escape'))&&G.poss=='U'&&b.st=='qb'&&x===P.off[0]&&!P.pxE){const dd=P.def.find(p=>!p.gone&&!p.fall&&!(p.stun>0)&&dist(p,x)<1.6);if(dd){P.pxE=1;dd.stun=1;dd.cool=1.1;dd.bite=.6;dd.eng=null;pxfFx('escape')}}
  if(me&&m!==1){s0=me.spd;me.spd=s0*m}else me=null}}catch(e){me=null}
 try{return _st.call(this,dt,...a)}finally{if(me&&me.spd)me.spd=s0+(me.spd-s0*m)}}}
// Freight train, YAC monster (harder to bring down) and Sure tackler
{const _tm=tackleMod;tackleMod=function(p,h,...a){let m=_tm.call(this,p,h,...a);try{if(G&&G.live&&P&&CAR()&&h){
  if(h===xfMe('truck')&&P.b.st=='carry'&&P.b.c===h)m*=.6;
  if(h===xfMe('yac')&&P.rec===h&&P.pxY!=null&&P.t-P.pxY<2.5)m*=.75;
  const s=xfMe('sure');if(s&&p===s){m*=1.3;if(h.jk>0||h.spin>0||h.hrd>0)m*=2}}}catch(e){}return m}}
{const _bt=brokeTackle;brokeTackle=function(p,h,...a){const r=_bt.call(this,p,h,...a);try{if(G&&G.live&&P&&CAR()&&h&&h===xfMe('truck'))pxfFx('truck')}catch(e){}return r}}
// Bazooka: deep balls fly faster
{const _ta=throwAt;throwAt=function(tx,ty,...a){const was=P&&P.b&&P.b.st;const r=_ta.call(this,tx,ty,...a);try{const b=P.b,q=P.off[0],me=xfMe('bazooka');
  if(was=='qb'&&b.st=='air'&&me&&me===q&&b.T&&Math.hypot(b.tx-b.sx,b.ty-b.sy)>=25){b.T*=.78;pxfFx('bazooka')}}catch(e){}return r}}
// Strip sack
{const _xf=xFumRoll;xFumRoll=function(k,...a){if(_xf.call(this,k,...a))return true;try{const me=xfMe('strip');if(me&&k=='sack'&&P.tkl===me&&rnd()<.25){pxfFx('strip');return true}}catch(e){}return false}}
// Ball hawk: passes landing near you get pulled to you, like Lockdown but from a bit farther away
{const _rs=resolve;resolve=function(...a){let sv=null;try{const b=P.b,me=xfMe('ballhawk');if(me&&P.def.includes(me)&&b.tgt){const l={x:b.tx,y:b.ty},d0=dist(me,l);if(d0<4.5&&d0>.5){sv=[me,me.x,me.y];me.x+=(l.x-me.x)*.45;me.y+=(l.y-me.y)*.45}}}catch(e){}
 const r=_rs.apply(this,a);try{if(sv){const b=P.b;if(b.st=='carry'&&b.c===sv[0])pxfFx('ballhawk');else if(!(b.st=='carry'&&b.c===sv[0])){sv[0].x=sv[1];sv[0].y=sv[2]}}}catch(e){}return r}}
// ---------- looks ----------
(()=>{const s=document.createElement('style');s.textContent=`
.pxrows{display:grid;gap:8px;margin-bottom:6px}
.pxrow{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:#ffffff08;border:1px solid #ffffff12}
.pxrow.on{border-color:#facc15aa;background:#facc1514;box-shadow:0 0 0 1px #facc1533}
.pxt{flex:1;display:flex;flex-direction:column;gap:2px}.pxh b{font-size:15px}
.pxtag{display:inline-block;font-size:11px;font-weight:800;padding:1px 7px;border-radius:9px;background:#ffffff1c;margin-left:4px;vertical-align:1px}
.pxtag.on{background:#facc15;color:#14211a}
.pxb button{white-space:nowrap}`;document.head.appendChild(s)})();
