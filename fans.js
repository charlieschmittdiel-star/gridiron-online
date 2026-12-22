'use strict';
// Realistic fans for the stands of all three games (Gridiron Lab, Hardwood Lab, Pitch Lab). One shared drawer, so a
// crowd looks the same kind of real everywhere:
//  - real proportions for a seated fan: shoulders, a torso with light from above (lighter left, shadowed right), a
//    neck and a head, with real skin tones (weighted, not random rainbow colors)
//  - what people actually wear to a game: most fans in the home team's jersey or a hoodie in its colors, a few away
//    shirts, the rest in everyday dark jackets, white and grey tees; collars, trim, zips, hoods and numbers on the back
//  - hair (short, long, curly, buns, bald), baseball caps and beanies in team colors, beards and glasses up close,
//    kids sitting between grown-ups, the odd phone held up, scarves (held up over the head when the crowd gets loud)
//  - arms that go up, and a whole fan that stands and jumps, when something big happens
// FANKIT.look(r,home,away,awaySide) picks a fan's look; FANKIT.draw(g,x,y,h,look,opts) draws him straight onto a
// canvas (for crowd pictures built once); FANKIT.blit(g,x,y,h,look,opts) draws him from a cached picture (fast enough
// for thousands of fans every frame). x is the middle of the fan, y the bottom of his torso (the seat), h his height
// in pixels from the seat to the top of his head. opts: up (arms up), back (seen from behind), dim (0-1, how lit).
// FANKIT.section draws a whole stretch of a calm row at once.
// Each game's own file (crowd3.js, hoops/h-crowd3.js, soccer/sc-crowd3.js) puts these fans into its stands.
const FANKIT=(function(){
 const SKIN=['#f6d8c6','#eec3a6','#e2ae8d','#cf9470','#b47852','#94603e','#744629','#4e2e1b'],SKW=[.13,.16,.16,.14,.13,.11,.1,.07];
 const HAIR=['#15100c','#251a12','#3a281b','#553a25','#76532f','#a07a4a','#c9a46a','#9c9893','#d9d5cf','#7b3218'],HW=[.22,.2,.16,.12,.09,.06,.05,.05,.03,.02];
 const CASUAL=['#14161b','#1f232c','#2d3240','#3f4655','#555c66','#e9e9e7','#f4f4f2','#c9ccd1','#6b1f1f','#1e3a6e','#22432c','#5b4636','#8a8f98','#0f2545'];
 const wpick=(r,a,w)=>{let t=r()*w.reduce((x,y)=>x+y,0);for(let i=0;i<a.length;i++){t-=w[i];if(t<=0)return a[i]}return a[a.length-1]};
 const hex=c=>{const m=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c||'').trim());if(!m)return[110,116,128];let s=m[1];if(s.length==3)s=s.split('').map(x=>x+x).join('');return[0,2,4].map(i=>parseInt(s.slice(i,i+2),16))};
 const rgb=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
 const shade=(c,k)=>rgb(hex(c).map(v=>k<1?v*k:v+(255-v)*(k-1)));
 const mix=(c,d,t)=>{const a=hex(c),b=hex(d);return rgb(a.map((v,i)=>v+(b[i]-v)*t))};
 const lum=c=>{const a=hex(c);return(a[0]*.3+a[1]*.59+a[2]*.11)/255};
 const rng=seed=>{let s=(Math.abs(Math.floor(seed))%2147483646)+1;return()=>(s=s*16807%2147483647)/2147483647};
 const col2=t=>Array.isArray(t)&&t.length?[t[0],t[1]||shade(t[0],.6)]:['#334155','#e2e8f0'];
 function look(r,home,away,awaySide){home=col2(home);away=away?col2(away):null;const team=awaySide&&away?away:home,other=awaySide?home:away;
  const q=r();let kind,top,trim;
  if(q<.46){kind='jersey';const alt=r()<.22;top=alt?team[1]:team[0];trim=alt?team[0]:team[1]}
  else if(q<.58){kind='hood';top=r()<.55?team[0]:shade(team[0],.55);trim=team[1]}
  else if(q<.63&&other){kind='jersey';top=other[0];trim=other[1]}
  else{kind=r()<.55?'jacket':'tee';top=CASUAL[r()*CASUAL.length|0];trim=r()<.3?team[0]:shade(top,lum(top)>.5?.8:1.35)}
  const hs=r(),style=hs<.09?'bald':hs<.4?'short':hs<.56?'long':hs<.66?'curly':hs<.84?'cap':hs<.92?'beanie':'bun';
  return{kind,top,trim,sk:wpick(r,SKIN,SKW),hair:wpick(r,HAIR,HW),style,hat:r()<.72?team[0]:CASUAL[r()*5|0],hat2:team[1],
   sz:.9+r()*.2,kid:r()<.07,w:.92+r()*.16,lean:(r()-.5)*.07,phone:r()<.035,scarf:r()<.09,glasses:r()<.12,beard:r()<.16,num:(r()*98|0)+1,id:(r()*1e9)|0}}
 // ---------- one fan ----------
 function draw(g,cx,by,h,L,o){o=o||{};h*=L.sz*(L.kid?.74:1);if(!(h>1.2))return;const up=!!o.up,back=!!o.back,small=h<9;
  const dim=o.dim==null?1:o.dim,th=h*.54,sw=h*.29*L.w,ww=sw*.84,sy=by-th,ny=sy-h*.015,hr=h*.132,hv=h*.158,hcy=ny-hv*.88,lx=cx+L.lean*h;
  g.save();if(dim<1)g.globalAlpha=Math.max(.15,dim);
  const top=L.top,dk=shade(top,.66),lt=shade(top,1.18),skd=shade(L.sk,.8);
  // arms raised (drawn first so the body overlaps the shoulders)
  if(up){g.strokeStyle=shade(top,.85);g.lineCap='round';g.lineWidth=Math.max(1,h*.085);
   const hy2=hcy-hv*1.9,hx=sw*1.05;g.beginPath();g.moveTo(cx-sw*.8,sy+th*.08);g.lineTo(lx-hx,hy2+h*.06);g.moveTo(cx+sw*.8,sy+th*.08);g.lineTo(lx+hx,hy2+h*.06);g.stroke();
   g.fillStyle=L.sk;g.beginPath();g.arc(lx-hx,hy2,h*.055,0,7);g.arc(lx+hx,hy2,h*.055,0,7);g.fill();
   if(L.scarf&&!small){g.fillStyle=L.trim;g.fillRect(lx-hx,hy2-h*.05,hx*2,h*.1);g.fillStyle=top;for(let i=0;i<4;i++)g.fillRect(lx-hx+(i*2+.5)*hx/4,hy2-h*.05,hx/4,h*.1)}}
  // the torso, lit from above and the left
  g.beginPath();g.moveTo(cx-ww,by);g.quadraticCurveTo(cx-sw*1.02,sy+th*.55,cx-sw,sy+th*.3);g.quadraticCurveTo(cx-sw,sy+th*.02,cx-sw*.5,sy);g.lineTo(cx+sw*.5,sy);g.quadraticCurveTo(cx+sw,sy+th*.02,cx+sw,sy+th*.3);g.quadraticCurveTo(cx+sw*1.02,sy+th*.55,cx+ww,by);g.closePath();
  if(small)g.fillStyle=top;else{const gr=g.createLinearGradient(cx-sw,0,cx+sw,0);gr.addColorStop(0,lt);gr.addColorStop(.45,top);gr.addColorStop(1,dk);g.fillStyle=gr}g.fill();
  if(!small){// arms at the sides: a darker seam where each sleeve meets the body
   g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=Math.max(.6,h*.025);g.beginPath();g.moveTo(cx-sw*.62,sy+th*.2);g.lineTo(cx-ww*.7,by);g.moveTo(cx+sw*.62,sy+th*.2);g.lineTo(cx+ww*.7,by);g.stroke();
   if(back){if(L.kind=='jersey'&&h>=13){g.fillStyle=L.trim;g.font=`800 ${Math.round(th*.42)}px system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(String(L.num),cx,sy+th*.48)}
    if(L.kind=='hood'){g.fillStyle=shade(top,.8);g.beginPath();g.ellipse(cx,sy+th*.12,sw*.5,th*.17,0,0,7);g.fill()}}
   else if(L.kind=='jersey'){g.fillStyle=L.trim;g.beginPath();g.moveTo(cx-sw*.32,sy);g.lineTo(cx,sy+th*.2);g.lineTo(cx+sw*.32,sy);g.lineTo(cx+sw*.2,sy);g.lineTo(cx,sy+th*.12);g.lineTo(cx-sw*.2,sy);g.fill();
    g.fillRect(cx-sw*.97,sy+th*.16,sw*.2,th*.07);g.fillRect(cx+sw*.77,sy+th*.16,sw*.2,th*.07)}
   else if(L.kind=='hood'){g.fillStyle=shade(top,.78);g.beginPath();g.ellipse(cx,sy+th*.04,sw*.55,th*.11,0,0,7);g.fill();g.strokeStyle=L.trim;g.lineWidth=Math.max(.6,h*.018);g.beginPath();g.moveTo(cx-sw*.12,sy+th*.08);g.lineTo(cx-sw*.12,sy+th*.32);g.moveTo(cx+sw*.12,sy+th*.08);g.lineTo(cx+sw*.12,sy+th*.32);g.stroke()}
   else if(L.kind=='jacket'){g.fillStyle=L.trim;g.beginPath();g.moveTo(cx-sw*.25,sy);g.lineTo(cx,sy+th*.25);g.lineTo(cx+sw*.25,sy);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=Math.max(.6,h*.015);g.beginPath();g.moveTo(cx,sy+th*.25);g.lineTo(cx,by);g.stroke()}
   else{g.fillStyle=shade(top,lum(top)>.5?.82:1.25);g.beginPath();g.ellipse(cx,sy+h*.005,sw*.3,th*.06,0,0,Math.PI);g.fill()}
   if(L.scarf&&!up){g.fillStyle=L.trim;g.fillRect(cx-sw*.5,sy-h*.01,sw,th*.1);g.fillRect(cx+sw*.15,sy,sw*.22,th*.45)}}
  // neck and head
  g.fillStyle=skd;g.fillRect(lx-hr*.42,ny-hv*.3,hr*.84,(sy-ny)+hv*.35);
  const hairTop=L.style!='bald'&&L.style!='cap'&&L.style!='beanie';
  if(back){g.fillStyle=L.style=='bald'?shade(L.sk,.92):L.style=='cap'||L.style=='beanie'?L.sk:L.hair;g.beginPath();g.ellipse(lx,hcy,hr,hv,0,0,7);g.fill();
   if(L.style=='cap'||L.style=='beanie'){g.fillStyle=L.hair;g.beginPath();g.ellipse(lx,hcy+hv*.35,hr*.95,hv*.55,0,0,Math.PI);g.fill()}}
  else{g.fillStyle=L.sk;g.beginPath();g.ellipse(lx,hcy,hr,hv,0,0,7);g.fill();
   if(!small){g.fillStyle='rgba(0,0,0,.13)';g.beginPath();g.ellipse(lx+hr*.45,hcy+hv*.1,hr*.55,hv*.85,0,0,7);g.fill();
    if(h>=18){g.fillStyle='#1b130e';g.fillRect(lx-hr*.45,hcy-hv*.05,Math.max(1,hr*.18),Math.max(1,hv*.12));g.fillRect(lx+hr*.25,hcy-hv*.05,Math.max(1,hr*.18),Math.max(1,hv*.12));
     if(L.glasses){g.strokeStyle='#111';g.lineWidth=Math.max(.6,h*.012);g.strokeRect(lx-hr*.62,hcy-hv*.2,hr*.55,hv*.32);g.strokeRect(lx+hr*.08,hcy-hv*.2,hr*.55,hv*.32)}}
    if(L.beard){g.fillStyle=L.hair;g.globalAlpha*=.85;g.beginPath();g.ellipse(lx,hcy+hv*.55,hr*.78,hv*.45,0,0,Math.PI);g.fill();g.globalAlpha=dim<1?Math.max(.15,dim):1}}
   if(L.style=='long'){g.fillStyle=L.hair;g.fillRect(lx-hr*1.08,hcy-hv*.3,hr*.36,hv*1.75);g.fillRect(lx+hr*.72,hcy-hv*.3,hr*.36,hv*1.75)}}
  // hair and hats on top
  if(hairTop&&!back){g.fillStyle=L.hair;g.beginPath();g.ellipse(lx,hcy-hv*.28,hr*1.04,hv*.78,0,Math.PI,0);g.fill();
   if(L.style=='curly'&&!small){for(let i=-2;i<=2;i++){g.beginPath();g.arc(lx+i*hr*.42,hcy-hv*.82,hr*.32,0,7);g.fill()}}
   if(L.style=='bun'){g.beginPath();g.arc(lx,hcy-hv*1.12,hr*.38,0,7);g.fill()}}
  if(L.style=='cap'){g.fillStyle=L.hat;g.beginPath();g.ellipse(lx,hcy-hv*.3,hr*1.06,hv*.8,0,Math.PI,0);g.fill();if(!back){g.fillStyle=shade(L.hat,.7);g.beginPath();g.ellipse(lx-hr*.15,hcy-hv*.3,hr*1.25,hv*.2,0,0,7);g.fill()}
   if(!small){g.fillStyle=L.hat2;g.beginPath();g.arc(lx,hcy-hv*1.05,Math.max(.5,hr*.13),0,7);g.fill()}}
  if(L.style=='beanie'){g.fillStyle=L.hat;g.beginPath();g.ellipse(lx,hcy-hv*.18,hr*1.08,hv*.95,0,Math.PI,0);g.fill();g.fillStyle=L.hat2;g.fillRect(lx-hr*1.08,hcy-hv*.32,hr*2.16,hv*.22);g.beginPath();g.arc(lx,hcy-hv*1.15,hr*.3,0,7);g.fill()}
  // a phone held up
  if(L.phone&&!small&&!up){g.fillStyle='#0b0f17';g.fillRect(lx+hr*1.1,hcy-hv*.9,hr*.65,hv*1.1);if(!back){g.fillStyle='rgba(170,210,255,.95)';g.fillRect(lx+hr*1.17,hcy-hv*.82,hr*.5,hv*.92)}}
  // light from the roof on the shoulders
  if(!small){g.fillStyle='rgba(255,255,255,.08)';g.fillRect(cx-sw*.8,sy,sw*1.2,th*.08)}
  g.restore()}
 // ---------- cached pictures, for crowds drawn every frame ----------
 // Each look keeps its own pictures (by size step and pose), so they go away with the look when the teams change.
 let ccount=0,gen=0,lastDpr=0,lh=-1,lstep=0,lhq=0;
 function sprite(L,h,o){const dpr=Math.min(2,(typeof window!='undefined'&&window.devicePixelRatio)||1);if(dpr!==lastDpr){lastDpr=dpr;gen++;ccount=0}
  if(h!==lh){lh=h;lstep=Math.round(Math.log(h)/.06);lhq=+Math.exp(lstep*.06).toFixed(2)}
  if(ccount>9000){gen++;ccount=0}
  if(L.gen!==gen||!L.pics){L.pics=new Map();L.gen=gen}
  const hq=lhq,k=lstep*4+(o.up?2:0)+(o.back?1:0);let c=L.pics.get(k);if(c)return c;
  // room above the head only when the arms are up
  const W=Math.ceil(hq*1.15+4),H=Math.ceil(hq*(o.up?1.75:1.2)+4);c=document.createElement('canvas');c.width=Math.ceil(W*dpr);c.height=Math.ceil(H*dpr);const g=c.getContext('2d');
  if(g){g.scale(dpr,dpr);draw(g,W/2,H-2,hq,L,{up:o.up,back:o.back})}c.W=W;c.H=H;L.pics.set(k,c);ccount++;return c}
 function blit(g,x,y,h,L,o){o=o||{};if(!(h>.8))return;if(h<2.2){// too far away for any detail: a body and a head
   const k=L.sz;g.globalAlpha=o.dim==null?1:Math.max(.15,o.dim);g.fillStyle=L.top;g.fillRect(x-h*.28,y-h*.6*k,h*.56,h*.6*k);g.fillStyle=L.style=='cap'||L.style=='beanie'?L.hat:o.back?L.hair:L.sk;g.fillRect(x-h*.12,y-h*.95*k,h*.24,h*.3*k);g.globalAlpha=1;return}
  const c=sprite(L,h,o);const a=o.dim==null?1:Math.max(.15,o.dim);if(a<1)g.globalAlpha=a;g.drawImage(c,x-c.W/2,y-c.H+2,c.W,c.H);if(a<1)g.globalAlpha=1}
 // ---------- calm rows, drawn as whole sections ----------
 // While the crowd sits, a row does not change from frame to frame, so about 16 neighbors are drawn into one picture
 // and only that is put on the screen (one picture instead of 16, thousands of times per frame in a full arena).
 // rows(list,width,same) splits fans that are sorted by row into sections: same(a,b) says if two fans share a row.
 function rows(list,width,same){const out=[];let s=null;for(const f of list){if(!s||!same(s.f[0],f)||f.x-s.x0>width||f.x<s.x0){s={f:[],x0:f.x,x1:f.x,y:f.y,ph:f.ph,p:[]};out.push(s)}s.f.push(f);if(f.x>s.x1)s.x1=f.x}return out}
 // section(g,s,x,y,k,h,paint): x,y = where the section's first fan (s.x0) sits on the screen, k = pixels per unit of x,
 // h = the tallest a fan (or a sign) gets above his seat, in pixels. paint(ctx,fan,x,y,z) draws one fan z times as big
 // as on the screen. The last two sizes are kept (the camera has a normal and a close view).
 function section(g,s,x,y,k,h,paint,only){const dpr=Math.min(2,(typeof window!='undefined'&&window.devicePixelRatio)||1),st=Math.round(Math.log(k)/.06);
  let c=s.p.find(q=>q.st===st&&q.dpr===dpr);
  if(!c){const kq=Math.exp(st*.06),z=kq/k,pad=Math.ceil(h*z*.7)+3,W=Math.ceil((s.x1-s.x0)*kq)+pad*2,H=Math.ceil(h*z)+6,cv=document.createElement('canvas');cv.width=Math.ceil(W*dpr);cv.height=Math.ceil(H*dpr);
   const q=cv.getContext('2d');if(!q)return;q.scale(dpr,dpr);for(const f of s.f)paint(q,f,pad+(f.x-s.x0)*kq,H-3,z);c={st,dpr,cv,kq,pad,W,H};s.p.unshift(c);if(s.p.length>2)s.p.length=2}
  if(only)return;const z=k/c.kq;g.drawImage(c.cv,x-c.pad*z,y-(c.H-3)*z,c.W*z,c.H*z)}
 // a set of looks for one crowd (fans share them, so the cached pictures stay few): n home fans, na away fans
 function palette(seed,home,away,n,na){const r=rng(seed),P={home:[],away:[]};for(let i=0;i<(n||72);i++)P.home.push(look(r,home,away,false));for(let i=0;i<(na||24);i++)P.away.push(look(r,home,away,true));return P}
 return{look,draw,blit,rows,section,palette,rng,shade,mix,SKIN,HAIR}})();
