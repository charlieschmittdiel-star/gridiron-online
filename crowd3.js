'use strict';
// A realistic crowd for Gridiron Lab, drawn with the shared fans in ../fans.js (fans.js) instead of 4-pixel squares:
// fans with real proportions, skin tones and hair, most of them in the home team's jerseys, hoodies and caps, the rest
// in everyday clothes, each row overlapping the one behind it. The stands picture is now drawn at twice the resolution
// so the fans stay sharp on phones and high-DPI screens. When the crowd gets excited (big plays, the wave) the same
// fans stand, jump and throw their arms up instead of squares bouncing. Covers the plain stadium (render.js), every
// stadium style from Stadium upgrades (vis3.js) and the living crowd (vis2.js). Needs fans.js. Load it after vis3.js;
// it replaces buildStands and vCrowd, wraps stadBuild, and leaves everything else alone.
(function(){
if(typeof FANKIT!='object')return;
const HI=2;
// pictures marked __hi are drawn at 1/HI of their pixel size, so callers that place them at their old size still work
{const CP=CanvasRenderingContext2D.prototype,d=CP.drawImage;if(!d.__hiAware){const f=function(img,...a){const k=img&&img.__hi;if(!k)return d.call(this,img,...a);
  if(a.length==2)return d.call(this,img,0,0,img.width,img.height,a[0],a[1],img.width/k,img.height/k);
  if(a.length==8)return d.call(this,img,a[0]*k,a[1]*k,a[2]*k,a[3]*k,a[4],a[5],a[6],a[7]);
  return d.call(this,img,...a)};f.__hiAware=1;CP.drawImage=f}}
const homeIdx=()=>{try{return typeof stadHome=='function'?stadHome():0}catch(e){return 0}};
const colsOf=i=>{try{const c=teamCol(i);return[c[0],c[1]||c[0]]}catch(e){return['#334155','#e2e8f0']}};
const oppIdx=()=>{try{const h=homeIdx();if(G&&typeof G.opp=='number')return G.opp===h?0:G.opp}catch(e){}return null};
const palFor=i=>{const o=oppIdx();return FANKIT.palette(1009+i*37,colsOf(i),o!=null?colsOf(o):null,64,0).home};
// the same fan always looks the same (picked from where he sits)
const pickL=(P,x,row)=>P[Math.abs((x*73856093)^(row*19349663))%P.length];
// fans as one list, back rows first: {x,y,row,L}
function flat(F,P){const a=[];F.g.forEach(grp=>{for(let i=0;i<grp.length;i+=3)a.push({x:grp[i],y:grp[i+1],row:grp[i+2],L:pickL(P,grp[i],grp[i+2])})});a.sort((p,q)=>p.y-q.y||p.x-q.x);return a}
const FH=11;   // a fan's height in the stands picture (rows are 8 to 10 pixels apart, so each row overlaps the one behind)
function paint(g,list){for(const f of list)FANKIT.draw(g,f.x+2,f.y+4.6,FH,f.L,{dim:1-Math.min(.25,f.row*.02)})}
// ---------- the plain stadium (render.js), at twice the resolution, with real fans ----------
if(typeof buildStands=='function'){buildStands=function(){const c=document.createElement('canvas');c.width=1600*HI;c.height=TOP*HI;const g=c.getContext('2d');if(!g||!g.fillRect)return null;g.scale(HI,HI);
  const sky=g.createLinearGradient?g.createLinearGradient(0,0,0,TOP):null;g.fillStyle=sky||'#0d1b2a';if(sky){sky.addColorStop(0,'#0b1626');sky.addColorStop(1,'#1d3348')}g.fillRect(0,0,1600,TOP);
  g.fillStyle='#2a2f3a';g.fillRect(0,22,1600,TOP-22);for(let row=0;row<11;row++){const y=28+row*10;g.fillStyle=row%2?'#3b4252':'#343a48';g.fillRect(0,y+6,1600,3)}
  try{if(typeof fansBuild=='function'&&!FANS)fansBuild();const i=homeIdx(),P=palFor(i);if(FANS){const l=flat(FANS,P);FANS.L=l;paint(g,l)}c.__key=colsOf(i).join()}catch(e){console.error(e)}
  g.fillStyle='#111827';g.fillRect(0,TOP-12,1600,12);g.fillStyle='#fbbf24';for(let x=0;x<1600;x+=160){g.fillRect(x+20,TOP-9,90,6)}
  for(let x=120;x<1600;x+=400){g.fillStyle='#cbd5e1';g.fillRect(x,0,4,24);g.fillStyle='#fff7cc';g.fillRect(x-14,0,32,8)}
  c.__hi=HI;c.__mine=1;return c}}
// a new home team means new shirts in the plain stadium
{const chk=()=>{try{if(typeof STANDS=='undefined')return;
   // pictures built before this file loaded (old fans), or for another home team, are rebuilt
   if(typeof SDEF!='undefined'&&SDEF&&(!SDEF.__mine||SDEF.__key!==colsOf(homeIdx()).join()))SDEF=null;
   if(STANDS&&!STANDS.__hi||STANDS&&STANDS.__mine&&STANDS.__key!==colsOf(homeIdx()).join())STANDS=null}catch(e){}};
 try{if(typeof SCACHE=='object')Object.keys(SCACHE).forEach(k=>{if(!SCACHE[k]||!SCACHE[k].full||!SCACHE[k].full.__hi)delete SCACHE[k]})}catch(e){}
 if(typeof drawField=='function'){const _df=drawField;drawField=function(...a){chk();return _df.apply(this,a)}}
 if(typeof pcField=='function'){const _pf=pcField;pcField=function(...a){chk();return _pf.apply(this,a)}}}
// ---------- the stadium styles (vis3.js): same picture, sharper, with real fans ----------
// (for about half the teams the style pick came out negative, so their stadium was built empty: no stands, no crowd)
if(typeof stadType=='function'&&typeof STY!='undefined'){const _st=stadType;stadType=function(i,...a){const t=_st(i,...a);return STY.includes(t)?t:STY[(hsh(i*13+5)>>>0)%STY.length]}}
function up2(c){const k=document.createElement('canvas');k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0);c.width=c.width*HI;c.height=c.height*HI;const x=c.getContext('2d');x.imageSmoothingEnabled=true;x.drawImage(k,0,0,c.width,c.height);c.__hi=HI;return x}
if(typeof stadBuild=='function'){const _sb=stadBuild;stadBuild=function(type,i,...a){const s=_sb(type,i,...a);if(!s||!s.full||!s.plain||!s.fans)return s;try{
  up2(s.plain);const g=s.full.getContext('2d');s.full.width=s.plain.width;s.full.height=s.plain.height;g.drawImage(s.plain,0,0,s.plain.width,s.plain.height);
  g.save();g.scale(HI,HI);const l=flat(s.fans,palFor(i));s.fans.L=l;paint(g,l);g.restore();s.full.__hi=HI}catch(e){console.error(e)}return s}}
// ---------- the living crowd (vis2.js): the same fans stand, jump and throw their arms up ----------
if(typeof vCrowd=='function'){const _vc=vCrowd;vCrowd=function(now){try{const hm=vHome(),e=Math.min(1,(XV.ex[hm]||0)+.3*(XV.ex[vOth(hm)]||0)),w=XV.wave;if(e<.04&&!w)return;
  if(!FANS)fansBuild();const ox=-((camX*S*.8)%400)-200,wx=w?w.t/w.d*1900-150:-9999,SF=typeof stadFans=='function'?stadFans():null;
  let list=SF&&SF.L;if(SF&&!list){list=SF.L=flat(SF,palFor(homeIdx()))}
  if(!SF){if(!FANS.L||!STANDS||!STANDS.__mine)FANS.L=flat(FANS,palFor(homeIdx()));list=FANS.L;
   X.fillStyle='#2a2f3a';X.fillRect(0,22,W,TOP-34);for(let row=0;row<11;row++){X.fillStyle=row%2?'#3b4252':'#343a48';X.fillRect(0,34+row*10,W,3)}}else SF.bg(ox);
  for(const f of list){const sx=ox+f.x;if(sx<-8||sx>W+8)continue;let o=0,arm=0;
   if(e>.04){o=-Math.abs(Math.sin(now*(7+f.x%5)+f.x*.37+f.row))*3.2*e;arm=e>.45&&(f.x*7+f.row)%3!=0?1:0}
   if(w){const dx=Math.abs(f.x-wx);if(dx<46){const k=1-dx/46;o=Math.min(o,-k*4.5);if(k>.3)arm=1}}
   FANKIT.blit(X,sx+2,f.y+4.6+o,FH,f.L,{up:!!arm})}}catch(err){console.error(err);return _vc(now)}}}
})();
