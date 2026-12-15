'use strict';
// New player models (Pitch Lab). Players are drawn as real-proportioned figures that turn with the play: you see the
// face and the badge when a player faces the camera, his back with the big number when he faces away, and his profile
// when he runs across the screen. Kits are worn properly (shirt with sleeves and trim, shorts, socks, boots), every club
// has its own home kit pattern and an away kit that never clashes with the home side, keepers wear their own colors and
// gloves, and skin, hair, beards and height vary from player to player. A soft shadow sits under everyone, and the man
// you control stands on a bright ring with a pointer showing which way he faces.
// The pose (how the arms and legs are placed) comes from lkPose(); sc-anim.js adds the full set of animations on top.
// The referee, linesmen, managers and benches are drawn with the same models.
// Switch: "New player models" (Graphics & screen). Off: the old figures. It only changes drawing; the match plays the same.
// This file wraps drawPlayer and drawFig (outermost, so it also does the broadcast camera's per-player scaling itself)
// and leaves the originals alone. Load it after sc-tv.js and sc-feel.js (here: after sc-mcar.js).
{const add=[['Presentation','look4','New player models','Real-proportioned players who turn with the play (face, back with the number, profile), proper kits with home and away versions that never clash, keeper kits and gloves, hair, skin and height variety, shadows, and a clear ring under your player. Off: the old figures.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\blook4\b/.test(c[2]))c[2]='look4 '+c[2]}catch(e){}
const LK=()=>feat('look4');
// ---------- colors ----------
function lkRGB(c){const m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c||'');if(!m)return[120,120,120];let h=m[1];if(h.length==3)h=h.split('').map(x=>x+x).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))}
const lkHex=a=>'#'+a.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
function lkMix(c,t,k){const A=lkRGB(c),B=lkRGB(t);return lkHex(A.map((v,i)=>v+(B[i]-v)*k))}
function lkDist(a,b){const A=lkRGB(a),B=lkRGB(b);return Math.sqrt((A[0]-B[0])**2*.3+(A[1]-B[1])**2*.59+(A[2]-B[2])**2*.11)*1.7}
const lkLum=c=>{const A=lkRGB(c);return(A[0]*.3+A[1]*.59+A[2]*.11)/255};
const lkInk=c=>lkLum(c)>.58?'#0f172a':'#f8fafc';
// ---------- kits ----------
// each club's home kit pattern comes from its name: plain, stripes, hoops, halves, a sash or a chest band
const LK_PAT=['plain','plain','stripes','plain','hoops','halves','sash','band','plain','stripes'];
// (named lkKitHash, not lkHash: s-lock.js has its own lkHash for access codes and loads later, so it used to replace this one)
function lkKitHash(s){let h=0;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),2654435761)>>>0;return h}
function lkHome(T){const[c0,c1]=T.col,pat=LK_PAT[lkKitHash(T.n)%LK_PAT.length],shorts=lkDist(c0,c1)>60?c1:lkLum(c0)>.5?'#111827':'#f8fafc';
 return{shirt:c0,p2:c1,pat,trim:c1,shorts,socks:pat=='hoops'?c1:c0,sockT:c1,num:lkInk(c0)==='#0f172a'&&lkLum(c1)>.58?'#0f172a':lkDist(c0,c1)>90?c1:lkInk(c0)}}
function lkAways(T){const[c0,c1]=T.col;return[
 {shirt:c1,p2:c0,pat:'plain',trim:c0,shorts:c0,socks:c1,sockT:c0,num:lkDist(c1,c0)>90?c0:lkInk(c1)},
 {shirt:'#f1f5f9',p2:c0,pat:'band',trim:c0,shorts:'#f1f5f9',socks:'#f1f5f9',sockT:c0,num:lkLum(c0)<.6?c0:'#0f172a'},
 {shirt:'#111827',p2:c0,pat:'plain',trim:c0,shorts:'#111827',socks:'#111827',sockT:c0,num:lkLum(c0)>.25?c0:'#e2e8f0'},
 {shirt:'#7dd3fc',p2:'#0c4a6e',pat:'plain',trim:'#0c4a6e',shorts:'#0c4a6e',socks:'#7dd3fc',sockT:'#0c4a6e',num:'#0c4a6e'}]}
const LK_GK=['#facc15','#a3e635','#22d3ee','#f97316','#e879f9','#111827','#f43f5e','#14b8a6'];
function lkGkKit(avoid,pref){let best=LK_GK[pref%LK_GK.length],bs=-1;LK_GK.forEach((c,i)=>{const d=Math.min(...avoid.map(a=>lkDist(c,a)))+(i===pref%LK_GK.length?12:0);if(d>bs){bs=d;best=c}});
 return{shirt:best,p2:lkMix(best,'#000',.35),pat:'plain',trim:lkMix(best,'#000',.45),shorts:lkMix(best,'#000',.55),socks:best,sockT:lkMix(best,'#000',.45),num:lkInk(best),gk:1}}
// both teams' kits for a match: home kit for the home side, the first away kit that does not clash for the visitors
function lkKits(){if(!G||!G.tm||!R)return null;const key=G.home+':'+G.tm.join(',')+':'+G.tm.map(t=>R.t[t]&&R.t[t].col.join('')).join('');if(G._kits&&G._kits.key===key)return G._kits;
 const hk=G.tm.indexOf(G.home)<0?0:G.tm.indexOf(G.home),ak=1-hk,TH=R.t[G.tm[hk]],TA=R.t[G.tm[ak]];if(!TH||!TA)return null;const home=lkHome(TH);
 const cands=[lkHome(TA)].concat(lkAways(TA)).map(k=>Object.assign({},k));let away=cands.find((k,i)=>i>0&&lkDist(k.shirt,home.shirt)>140&&lkDist(k.shorts,home.shorts)>40)||cands.find((k,i)=>i>0&&lkDist(k.shirt,home.shirt)>140)||cands[1];
 if(lkDist(cands[0].shirt,home.shirt)>150&&!G.awayAlt)away=cands[0];  // the visitors keep their home colors when there is no clash at all
 const out={key};out[hk]=home;out[ak]=away;out['g'+hk]=lkGkKit([home.shirt,away.shirt],lkKitHash(TH.n)>>3);out['g'+ak]=lkGkKit([home.shirt,away.shirt,out['g'+hk].shirt],lkKitHash(TA.n)>>5);G._kits=out;return out}
function lkKitOf(e){const K=lkKits();if(!K)return lkHome({n:'x',col:['#64748b','#e2e8f0']});return e.pos=='GK'?K['g'+e.t]:K[e.t]}
// hair, skin, boots and beards (the same look as the portraits)
function lkLook(p){if(typeof look=='function')return look(p);const h=p.id*2654435761>>>0;return{hair:h%6,hc:['#1f160f','#3b2314','#6b4423','#c8a165','#111'][(h>>3)%5],boot:'#111827',skin:SKIN[p.id%SKIN.length],beard:(h>>11)%4==0}}
// ---------- poses ----------
// legs [a: thigh angle forward from straight down, k: knee bend], arms [a: forward from straight down, e: elbow bend, ab: out to the side]
function lkStand(){return{lean:.04,bob:0,z:0,roll:0,legs:[[.03,.12],[-.03,.12]],arms:[[.08,.25,.12],[-.04,.25,.12]],spread:0,nod:0,air:0}}
function lkRun(sp,ph,tired){const v=clamp(sp/7.2,0,1.25),A=.12+.62*Math.min(1,v),K=.25+1.25*Math.min(1,v),s1=Math.sin(ph),s2=Math.sin(ph+Math.PI);
 const arm=s=>[-A*1.05*s,.45+.75*Math.min(1,v),.12];
 // the knee bends most just after the foot leaves the ground (the back foot kicks up), and is nearly straight while the foot is down
 const kn=q=>.1+K*Math.max(.08,.25+.75*Math.cos(q+.75));
 return{lean:.05+.2*Math.min(1,v)*(tired?.6:1),bob:0,z:0,roll:0,legs:[[A*s1,kn(ph)],[A*s2,kn(ph+Math.PI)]],arms:[arm(s1),arm(s2)],spread:0,nod:-.05*v,air:0}}
// the basic pose for a player right now; sc-anim.js replaces this with the full animation set
function lkPose(e){const sp=Math.hypot(e.vx||0,e.vy||0),ph=e._lp!=null?e._lp:(e.ph||0),k=e.act&&e.act.k,t=e.act?e.act.t:0;let P=sp>.7?lkRun(sp,ph):lkStand();
 if(k=='slide'){P=lkStand();P.roll=1.25;P.legs=[[1.2,.1],[.9,.6]];P.arms=[[-.6,.3,.4],[.3,.3,.5]];P.pivot=.35}
 else if(k=='dive'){P=lkStand();P.roll=1.3;P.z=.35;P.legs=[[.15,.2],[-.15,.3]];P.arms=[[3,.1,.3],[2.9,.1,.3]];P.pivot=.9}
 else if(k=='head'){P=lkStand();P.arms=[[2.6,.3,.3],[2.6,.3,.3]];P.z=.15}
 else if(k=='kick'||k=='shoot'){P=lkStand();P.legs=[[1.1-t*1.2,.2],[-.1,.2]];P.arms=[[-.5,.3,.5],[.6,.3,.5]];P.lean=-.05}
 return P}
// ---------- drawing a figure ----------
// o: {fa, sc (height scale), kit, skin, look, pose, num, ctl, gk, label}
function lkFigure(gx,gy,o){const Hs=S*o.sc,U=S*HZ*o.sc,Dz=o.dz*Hs,fx=Math.cos(o.fa),fy=Math.sin(o.fa),P=o.pose,K=o.kit,L=o.look||{};
 const z=P.z||0;let lift=0;
 const pr=(f,l,u)=>[gx+(f*fx-l*fy)*Hs,gy+(f*fy+l*fx)*Dz-(u+z+lift)*U];
 const hipU=.95+(P.bob||0),hf=0;
 // joints for each side (s = +1, -1)
 const J=[1,-1].map((s,i)=>{const[a,k]=P.legs[i],spr=(P.spread||0)*s+(P.legs[i][2]||0),hip=[hf,s*.1,hipU],kn=[hip[0]+Math.sin(a)*.47,hip[1]+spr*.5,hip[2]-Math.cos(a)*.47],ak=[kn[0]+Math.sin(a-k)*.46,kn[1]+spr*.5,kn[2]-Math.cos(a-k)*.46],
   toe=[ak[0]+.14*Math.cos(Math.max(-.6,Math.min(.9,a-k))*.5),ak[1],ak[2]-.03];return{s,hip,kn,ak,toe}});
 if(!P.air&&!z){const lo=Math.min(J[0].ak[2],J[1].ak[2]);lift=.07-lo}
 const ln=P.lean||0,sh=[hf+Math.sin(ln)*.52,0,hipU+Math.cos(ln)*.52],nk=[sh[0]+Math.sin(ln)*.06,0,sh[2]+Math.cos(ln)*.06],hd=[nk[0]+Math.sin(ln+(P.nod||0))*.16,0,nk[2]+Math.cos(ln+(P.nod||0))*.16];
 const ARM=[1,-1].map((s,i)=>{const[a,el,ab]=P.arms[i],so=[sh[0],s*.2,sh[2]-.03],ca=Math.cos(ab||0),sa=Math.sin(ab||0),
   el2=[so[0]+Math.sin(a)*ca*.29,so[1]+s*sa*.29,so[2]-Math.cos(a)*ca*.29],a2=a+(el||0),hd2=[el2[0]+Math.sin(a2)*ca*.27,el2[1]+s*sa*.27,el2[2]-Math.cos(a2)*ca*.27];return{s,so,el:el2,hd:hd2}});
 const W=m=>Math.max(1.2,m*Hs);
 CX.save();CX.lineCap='round';CX.lineJoin='round';
 // the shadow stays on the grass
 if(o.shadow!==false){const r=.42*Hs*(1-Math.min(.5,z*.35)),air=Math.max(.35,1-z*.6);CX.fillStyle=`rgba(0,0,0,${(.3*air).toFixed(3)})`;CX.beginPath();CX.ellipse(gx+(G&&G.night?0:.12*Hs),gy,r*(P.roll?1.6:1),Math.max(1.5,r*Dz/Hs*1.15),0,0,7);CX.fill()}
 if(o.ring)o.ring(pr,Hs,Dz);
 if(P.roll){const pv=pr(0,0,P.pivot||.5),dir=(fx>=0?1:-1)*(P.rollDir||1);CX.translate(pv[0],pv[1]);CX.rotate(-dir*P.roll);CX.translate(-pv[0],-pv[1])}
 const seg=(a,b,col,w)=>{const p=pr(...a),q=pr(...b);CX.strokeStyle=col;CX.lineWidth=w;CX.beginPath();CX.moveTo(p[0],p[1]);CX.lineTo(q[0],q[1]);CX.stroke()};
 const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
 const skin=o.skin,skinD=lkMix(skin,'#000',.18);
 const leg=(j,far)=>{const dk=c=>far?lkMix(c,'#000',.16):c;const sk=far?skinD:skin;
  seg(j.hip,j.kn,sk,W(.165));seg(j.kn,j.ak,sk,W(.13));CX.lineCap='butt';seg(j.hip,lerp(j.hip,j.kn,.46),dk(K.shorts),W(.2));
  seg(lerp(j.kn,j.ak,.14),j.ak,dk(K.socks),W(.135));if(K.sockT&&K.sockT!==K.socks)seg(lerp(j.kn,j.ak,.2),lerp(j.kn,j.ak,.25),dk(K.sockT),W(.135));CX.lineCap='round';
  seg(j.ak,j.toe,dk(L.boot||'#111827'),W(.11))};
 const arm=(a,far)=>{const dk=c=>far?lkMix(c,'#000',.16):c,sk=far?skinD:skin,longS=K.gk;
  seg(a.so,a.el,longS?dk(K.shirt):sk,W(.1));seg(a.el,a.hd,longS?dk(K.shirt):sk,W(.09));if(!longS){CX.lineCap='butt';seg(a.so,lerp(a.so,a.el,.5),dk(K.shirt),W(.13));CX.lineCap='round';const q=pr(...a.so);CX.fillStyle=dk(K.shirt);CX.beginPath();CX.arc(q[0],q[1],W(.065),0,7);CX.fill()}
  const h=pr(...a.hd);CX.fillStyle=K.gk?(far?'#cbd5e1':'#f8fafc'):sk;CX.beginPath();CX.arc(h[0],h[1],Math.max(1,(K.gk?.06:.045)*Hs),0,7);CX.fill()};
 const order=[0,1].sort((a,b)=>J[a].s*fx-J[b].s*fx);   // the far side first
 // far limbs
 leg(J[order[0]],1);arm(ARM[order[0]],1);
 // shorts and the shirt
 const hw=(a,b)=>(a*Math.abs(fy)+b*Math.abs(fx))*Hs;
 const hc=pr(hf,0,hipU),sc0=pr(...sh),wH=hw(.17,.11),wS=hw(.22,.12),wW=hw(.16,.11);
 const lw=pr(hf+Math.sin(ln)*.17,0,hipU+Math.cos(ln)*.17);
 CX.fillStyle=K.shorts;CX.beginPath();CX.moveTo(hc[0]-wH,hc[1]-.02*U);CX.lineTo(hc[0]+wH,hc[1]-.02*U);CX.lineTo(hc[0]+wH*1.05,hc[1]+.17*U);CX.lineTo(hc[0]-wH*1.05,hc[1]+.17*U);CX.closePath();CX.fill();
 const torso=()=>{CX.beginPath();CX.moveTo(hc[0]-wW,hc[1]+.02*U);CX.lineTo(lw[0]-wW*.96,lw[1]);CX.quadraticCurveTo(sc0[0]-wS*1.02,sc0[1]+.04*U,sc0[0]-wS*.82,sc0[1]-.02*U);CX.lineTo(sc0[0]+wS*.82,sc0[1]-.02*U);CX.quadraticCurveTo(sc0[0]+wS*1.02,sc0[1]+.04*U,lw[0]+wW*.96,lw[1]);CX.lineTo(hc[0]+wW,hc[1]+.02*U);CX.closePath()};
 torso();CX.fillStyle=K.shirt;CX.fill();
 if(K.pat&&K.pat!='plain'&&Hs>9){CX.save();torso();CX.clip();CX.fillStyle=K.p2;const x0=sc0[0]-wS*1.1,x1=sc0[0]+wS*1.1,y0=sc0[1]-.05*U,y1=hc[1]+.05*U,ww=x1-x0,hh=y1-y0;
  if(K.pat=='stripes'){const n=5,bw=ww/(n*2);for(let i=0;i<n;i++)CX.fillRect(x0+bw*(i*2+.5),y0,bw,hh)}
  else if(K.pat=='hoops'){for(let i=0;i<3;i++)CX.fillRect(x0,y0+hh*(.14+i*.3),ww,hh*.13)}
  else if(K.pat=='halves'){CX.fillRect(fx*fy>=0?x0:x0+ww/2,y0,ww/2,hh)}
  else if(K.pat=='sash'){CX.beginPath();CX.moveTo(x0,y0+hh*.05);CX.lineTo(x0+ww*.3,y0);CX.lineTo(x1,y1-hh*.1);CX.lineTo(x1-ww*.3,y1);CX.closePath();CX.fill()}
  else if(K.pat=='band'){CX.fillRect(x0,y0+hh*.3,ww,hh*.16)}CX.restore()}
 torso();CX.strokeStyle='rgba(0,0,0,.28)';CX.lineWidth=Math.max(.6,Hs*.02);CX.stroke();
 // collar and the number (big on the back, small on the front)
 CX.fillStyle=K.trim;CX.fillRect(sc0[0]-wS*.3,sc0[1]-.03*U,wS*.6,Math.max(1,.03*U));
 if(o.num!=null&&Hs>8){if(fy<-.25){CX.font=`800 ${Math.max(7,Math.round(.25*U))}px system-ui,sans-serif`;CX.textAlign='center';CX.textBaseline='middle';CX.fillStyle=K.num;const c=pr(sh[0]*.5,0,(hipU+sh[2])/2+.05);CX.fillText(o.num,c[0],c[1])}
  else if(fy>.3&&Hs>14){CX.font=`800 ${Math.max(6,Math.round(.11*U))}px system-ui,sans-serif`;CX.textAlign='center';CX.textBaseline='middle';CX.fillStyle=K.num;const c=pr(.12,-.09,sh[2]-.16);CX.fillText(o.num,c[0],c[1]);CX.fillStyle=K.trim;const b=pr(.12,.09,sh[2]-.15);CX.beginPath();CX.arc(b[0],b[1],Math.max(.8,.035*Hs),0,7);CX.fill()}}
 // neck and head
 seg(sh,nk,skin,W(.09));const H=pr(...hd),r=.115*Hs;
 const hairC=L.hc||'#1f160f',st=L.hair||0,back=fy<-.3,bx=-fx*r*.28;
 if(st==2){CX.fillStyle=hairC;CX.beginPath();CX.arc(H[0]+bx*.5,H[1]-r*.25,r*1.22,0,7);CX.fill()}
 if(st==3&&!back){CX.fillStyle=hairC;CX.fillRect(H[0]-r*1.02,H[1]-r*.2,r*2.04,r*1.25)}
 CX.fillStyle=skin;CX.beginPath();CX.arc(H[0],H[1],r,0,7);CX.fill();
 // the face, or the back of the head
 if(!back&&r>2.2){const eye=(l)=>{const q=pr(hd[0]+.1,l,hd[2]+.015);return q};CX.fillStyle='#1f160f';const er=Math.max(.7,r*.13);
  if(Math.abs(fy)>.35){[eye(-.045),eye(.045)].forEach(q=>{CX.beginPath();CX.arc(q[0],q[1],er,0,7);CX.fill()})}else{const q=eye(0);CX.beginPath();CX.arc(q[0]+fx*r*.15,q[1],er,0,7);CX.fill();CX.fillStyle=skinD;CX.beginPath();CX.arc(H[0]+fx*r*.98,H[1]+r*.15,r*.18,0,7);CX.fill()}
  if(L.beard){CX.fillStyle=hairC;CX.globalAlpha=.75;CX.beginPath();CX.arc(H[0]+fx*r*.2,H[1]+r*.2,r*.78,.15*Math.PI,.85*Math.PI);CX.fill();CX.globalAlpha=1}}
 CX.fillStyle=hairC;CX.beginPath();
 if(back){if(st===0){CX.globalAlpha=.45}CX.arc(H[0],H[1],r*1.01,0,7);CX.fill();CX.globalAlpha=1;if(st==5){CX.beginPath();CX.arc(H[0],H[1]+r*.2,r*.32,0,7);CX.fill()}}
 else if(st===0){CX.globalAlpha=.4;CX.arc(H[0]+bx,H[1]-r*.12,r*1.01,Math.PI*1.02,-.02);CX.fill();CX.globalAlpha=1}
 else if(st==4){CX.rect(H[0]-r*.22+bx,H[1]-r*1.45,r*.44,r*1.1);CX.fill()}
 else{CX.arc(H[0]+bx,H[1]-r*.1,r*1.03,Math.PI*1.04,-.04);CX.fill();if(Math.abs(fy)<.4){CX.beginPath();CX.arc(H[0]-fx*r*.55,H[1]+r*.05,r*.55,0,7);CX.fill()}if(st==5){CX.beginPath();CX.arc(H[0]-fx*r*1.05,H[1]-r*.1,r*.32,0,7);CX.fill()}}
 // near limbs
 leg(J[order[1]],0);arm(ARM[order[1]],0);
 CX.restore();return{top:pr(hd[0],0,hd[2]+.14)}}
// ---------- the player ----------
function lkHt(p){return clamp(((p&&p.ht)||183)/183,.92,1.08)}
function lkDz(e){const a=P(e.x,e.y,0),b=P(e.x,e.y+1,0);return(b[1]-a[1])/Math.max(.001,S)}
function lkRing(e,col,fill){return(pr,Hs,Dz)=>{const c=pr(0,0,-.0),rx=.78*Hs,ry=Math.max(2,.78*Dz);CX.fillStyle=fill;CX.beginPath();CX.ellipse(c[0],c[1],rx,ry,0,0,7);CX.fill();CX.strokeStyle=col;CX.lineWidth=Math.max(2,Hs*.07);CX.beginPath();CX.ellipse(c[0],c[1],rx,ry,0,0,7);CX.stroke();
 // a pointer on the ring shows which way he faces (drawn with the figure turned flat, so it follows his facing)
 const t=pr(1.08,0,0),a=pr(.76,-.2,0),b=pr(.76,.2,0);CX.fillStyle=col;CX.beginPath();CX.moveTo(t[0],t[1]);CX.lineTo(a[0],a[1]);CX.lineTo(b[0],b[1]);CX.closePath();CX.fill()}}
function lkPlayer(e){const p=e.p,[gx,gy]=P(e.x,e.y,0);
 // phase of the run cycle: advances with distance covered (longer strides when faster), so feet do not skate
 const now=performance.now(),dtr=Math.min(.1,Math.max(0,(now-(e._lt||now))/1000));e._lt=now;const sp=Math.hypot(e.vx||0,e.vy||0);
 if(!G.rp&&!G.viewer){const tired=feat('tired')&&G.st&&(G.st[p.id]!=null)&&G.st[p.id]<30,stride=1.25+sp*.3;e._lp=((e._lp||0)+(G.paused?0:dtr*sp*2*Math.PI/stride*(tired?.88:1)))%(Math.PI*200)}
 const pose=lkPose(e),kit=lkKitOf(e),L=lkLook(p),ctl=e===G.ctl&&!G.auto&&!G.rp;
 const ring=ctl?lkRing(e,'#facc15','rgba(250,204,21,.18)'):e===G.ctl2&&!G.rp?lkRing(e,'#38bdf8','rgba(56,189,248,.16)'):null;
 let fa=e.fa||0;if(pose.fc){let d=Math.PI/2-fa;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;fa+=d*clamp(pose.fc,0,1)}
 const o={fa,sc:lkHt(p),dz:lkDz(e),kit,skin:L.skin||SKIN[p.id%SKIN.length],look:L,pose,num:p.num,ring};
 const out=lkFigure(gx,gy,o),top=out.top;
 if(ctl){const y=top[1]-S*.55,w=S*.32;CX.fillStyle='#facc15';CX.strokeStyle='rgba(15,23,42,.8)';CX.lineWidth=1.5;CX.beginPath();CX.moveTo(gx,y+w*.9);CX.lineTo(gx-w,y-w*.2);CX.lineTo(gx+w,y-w*.2);CX.closePath();CX.stroke();CX.fill()}
 if(feat('labels')&&(e.t===0||ctl)&&!G.auto&&!G.rp){CX.font=`700 ${Math.max(9,Math.round(S*.42))}px system-ui`;CX.textAlign='center';CX.textBaseline='middle';CX.fillStyle=ctl?'#fde047':'rgba(255,255,255,.85)';CX.fillText(p.ln,gx,top[1]-S*(ctl?1.25:.55))}
 lkExtras(e,gx,gy,top,ctl)}
// the little extras other switches draw over a player (they are drawn here when the new models are on)
function lkExtras(e,gx,gy,top,ctl){try{
 if(feat('hot')&&G.hot&&(G.hot[e.p.id]||0)>=2){CX.font=`${Math.round(S*.7)}px system-ui`;CX.textAlign='center';CX.fillText('🔥',gx+S*.6,top[1]+S*.2)}
 if(feat('tired')&&G.st&&!G.rp){const st=G.st[e.p.id];if(st!=null&&st<30){const y=top[1]+S*.3-((performance.now()/6+e.p.id*40)%300)/300*S*.6;CX.fillStyle='#7dd3fc';CX.beginPath();CX.arc(gx+S*.4,y,S*.09,0,7);CX.fill()}}
 if(typeof fcUser=='function'&&feat('fchud')&&!G.auto&&!G.rp){const w=S*.6;
  if(ctl){const st=(G.st[e.p.id]==null?100:G.st[e.p.id])/100,bw=Math.max(26,w*2.6),bh=Math.max(3,w*.16),y0=top[1]-S*1.0;CX.fillStyle='rgba(0,0,0,.55)';CX.fillRect(gx-bw/2-1,y0-1,bw+2,bh+2);CX.fillStyle=st>.6?'#4ade80':st>.35?'#facc15':'#f87171';CX.fillRect(gx-bw/2,y0,bw*st,bh);
   if(G.pm&&G.pm.e===e){const k=Math.min(1,G.pm.t/(typeof PMT!='undefined'?PMT:.9)),W2=Math.max(44,w*4),H2=7,y1=gy+w*.8;CX.fillStyle='rgba(0,0,0,.6)';CX.fillRect(gx-W2/2-2,y1-2,W2+4,H2+4);CX.fillStyle=G.pm.k=='through'?'#60a5fa':'#facc15';CX.fillRect(gx-W2/2,y1,W2*k,H2);CX.fillStyle='rgba(255,255,255,.5)';[.33,.66].forEach(f=>CX.fillRect(gx-W2/2+W2*f,y1,1,H2))}}
  else if(e.t===0&&!(G.b.own&&G.b.own.t===0)&&e.pos!='GK'){const b=G.b,T=onT(0).filter(x=>x.pos!='GK'&&!x.off).sort((a,c)=>dist(a,b)-dist(c,b)),nx=T[0]===G.ctl?T[1]:T[0];
   if(nx===e){const dz=lkDz(e);CX.strokeStyle='rgba(250,204,21,.75)';CX.lineWidth=1.5;CX.beginPath();CX.ellipse(gx,gy,S*.62,Math.max(2,S*.62*dz/1.0*.9),0,0,7);CX.stroke()}}}
 if(!G.auto&&!G.rp&&(e.callRun>0||e.give2>0)&&e.t===0){const s=G.dir[0],y=top[1]-S*.5,t=performance.now()/1000;CX.save();CX.translate(gx,y);CX.fillStyle=e.give2>0?'#a78bfa':'#38bdf8';CX.globalAlpha=.75+.25*Math.sin(t*8);const L2=S*.9;CX.beginPath();CX.moveTo(s*L2,0);CX.lineTo(-s*L2*.2,-L2*.45);CX.lineTo(-s*L2*.2,L2*.45);CX.closePath();CX.fill();CX.restore()}}catch(err){}}
{const _dp=drawPlayer;drawPlayer=function(e){if(!LK()||!G||!e||!e.p)return _dp(e);try{if(typeof tvProj!='undefined'&&PROJ===tvProj)return tvLocal(e.x,e.y,tvF(e.y),()=>lkPlayer(e));return lkPlayer(e)}catch(err){console.error(err);return _dp(e)}}}
// ---------- the referee, linesmen, benches and managers ----------
const LK_OFF={ref:{shirt:'#111827',p2:'#111827',pat:'plain',trim:'#facc15',shorts:'#111827',socks:'#111827',sockT:'#facc15',num:'#facc15'}};
function lkFig(x,y,shirt,shorts,opt){opt=opt||{};const[gx,gy]=P(x,y,0),t=performance.now()/1000,b=G&&G.b;
 const fa=opt.sit?Math.PI/2:b?Math.atan2(b.y-y,b.x-x):Math.PI/2,kit={shirt,p2:shirt,pat:'plain',trim:shirt=='#111827'?'#facc15':lkMix(shirt,'#fff',.4),shorts,socks:shorts=='#111827'?'#111827':shirt,sockT:shorts,num:'#fff'};
 let pose=lkStand();if(opt.run){const sp=b&&b.own?5:3;pose=lkRun(sp,t*6+x)}
 if(opt.sit){pose.legs=[[1.5,1.55],[1.45,1.5]];pose.arms=[[.4,.9,.1],[.35,.9,.1]];pose.lean=-.05;pose.air=1;pose.z=-.42}
 if(opt.flag)pose.arms[0]=opt.up?[2.9,.05,.15]:[.25,.1,.15];
 if(opt.arms){pose.arms=[[2.4+Math.sin(t*5)*.3,.4,.4],[1.3,.6,.4]]}
 const o={fa:opt.sit?Math.PI/2:fa,sc:opt.sit?.97:1,dz:lkDz({x,y}),kit,skin:opt.skin||'#e0ac69',look:{hair:(Math.round(x*7)%5)+1,hc:'#1f160f',boot:'#111827'},pose,num:null};
 const out=lkFigure(gx,gy,o);
 if(opt.flag){const h=pose.arms[0],up=opt.up;const q=out.top,fx=gx+S*.35,fy=up?q[1]-S*.4:gy-S*.9;CX.strokeStyle='#e2e8f0';CX.lineWidth=1.5;CX.beginPath();CX.moveTo(fx,fy);CX.lineTo(fx,fy-S*.6);CX.stroke();CX.fillStyle=up?'#facc15':'#ef4444';CX.fillRect(fx,fy-S*.6,S*.35,S*.25)}}
if(typeof drawFig=='function'){const _df=drawFig;drawFig=function(x,y,...a){if(!LK()||!G)return _df(x,y,...a);try{if(typeof tvProj!='undefined'&&PROJ===tvProj)return tvLocal(x,y,tvF(y),()=>lkFig(x,y,...a));return lkFig(x,y,...a)}catch(err){console.error(err);return _df(x,y,...a)}}}
// a new match gets its kits worked out again
{const _ng=newGame;newGame=function(...a){const g=_ng.apply(this,a);try{g._kits=null}catch(e){}return g}}
// the radar uses the kit colors too, so you can tell the teams apart at a glance
{const _dr=drawRadar;drawRadar=function(){if(!LK()||!G||G.viewer)return _dr();const K=lkKits();if(!K)return _dr();const ent=G.ent,sv=ent.map(e=>e.t);let i=0;
  // draw as usual, then dot the kit colors over each player
  _dr();try{if(!feat('radar'))return;const hud=feat('hud3'),w=hud?Math.min(170,VW*.17):Math.min(220,VW*.22),h=w*PW/PL,x0=VW/2-w/2,y0=VH-h-(hud?10:12);
   ent.forEach(e=>{if(e.off)return;const k=e.pos=='GK'?K['g'+e.t]:K[e.t];CX.fillStyle=e===G.ctl?'#fde047':k.shirt;CX.strokeStyle=e.t===0?'#38bdf8':'#f87171';CX.lineWidth=1;CX.beginPath();CX.arc(x0+e.x/PL*w,y0+e.y/PW*h,e===G.ctl?3.2:2.4,0,7);CX.fill();CX.stroke()})}catch(err){}}}
