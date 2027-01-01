'use strict';
// Gridiron Lab (football): the quarterback's reads. Every pass play has an order: who he looks at 1st, 2nd, 3rd...
//  1) The order of a play is its own 'rd' list (plays6.js, and plays you order yourself in the designer), else QR_STOCK below,
//     else it is worked out from the routes (qrAuto: screens first, then short and quick before long, the back last).
//  2) Playbook cards show the numbers at the end of the routes, with the first read's route in green.
//  3) On the field each receiver has his number over his head. After the snap the one to look at now is lit up, moving on
//     to the next every QR_BEAT seconds.
//  4) The CPU quarterback goes through his receivers in this order (ai.js asks qrPos).
//  5) The play designer has a 'Quarterback reads' card.
// The numbers are only drawn for the offense that is yours (G.poss 'U': online that is each player's own side), never for the
// defense. Drawing never rolls the game's dice. Load it after plays5.js, pe2.js and plays6.js. Wraps offSVG, defSVG, draw,
// peLoad, peUI and pedraw.
{const add=[['Playbook','reads','Quarterback reads','Every pass play shows who to look at 1st, 2nd and 3rd, in the playbook and on the field. CPU quarterbacks go through their receivers in that order too.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{pclCat('book','reads')}catch(e){}

// the plays that were here before plays6.js: [read order, what it is for]
const QR_STOCK={
 Slants:['1342','Three steps and throw. Take the slant with a clear window.'],Go:['1234','Two men straight up the sidelines, one over the middle.'],Mesh:['12435','Two drags rub off each other in the middle.'],
 Run:['','Straight ahead. Follow your blocks.'],Verts:['3412','Four men deep. The inside ones split the safeties.'],Curls:['12345','Everybody turns around. Find the one with room.'],
 'Post Corner':['2134','One to the middle, one to the sideline, both deep.'],Draw:['','Looks like a pass, until it isn\'t.'],'Motion Mesh':['12435','The Mesh, with a man in motion to show you the coverage.'],'Jet Sweep':['','A man in motion takes it at full speed.'],
 'PA Boot':['2413','Fake the run, then the dig and the drag.'],'PA Deep':['1234','Fake the run and throw it over the top.'],'Read Option':['','Read the end: keep it if he crashes, hand it off if he stays.'],'RPO Slant':['1','A run, or the slant if the linebacker comes up.'],
 'Flea Flicker':['1234','Hand it off, get it back, throw it deep.'],'HB Pass':['1234','The back pulls up and throws.'],Reverse:['','It goes one way, then the other.'],'Double Pass':['1245','The receiver gets it behind the line and throws.'],'Hook and Lateral':['1234','Catch it, draw them in, pitch it.'],
 Stick:['3421','The stick and the flat against one linebacker.'],Smash:['32145','Corner over the hitch. Read the cornerback: high or low.'],Levels:['32451','Two in-routes at two depths.'],'Y-Cross':['43125','The tight end runs across behind the linebackers.'],Spacing:['32415','Five men spread out at 5 yards.'],
 Drive:['31452','A drag underneath a dig.'],Flood:['3421','Three levels on the right side.'],Mills:['23415','The dig pulls the safety up, the post goes over him.'],'Quick Outs':['32145','Quick, to the sideline.'],Sluggo:['1243','They jump the slant? He keeps going.'],
 'Out and Up':['12435','They jump the out? He turns it up.'],'Bunch Snag':['42315','Corner, snag and flat from a tight bunch.'],'Bunch Cross':['32145','Crossers out of a bunch.'],'Empty Quick':['12345','Five out. Get rid of it.'],'Empty Deep':['35142','Five men going long.'],
 'TE Seam':['41235','The tight end up the seam.'],'WR Screen':['31','Quick, out to the slot man.'],'RB Screen':['543','Let the rush come, then dump it over them.'],'Hail Mary':['31245','Throw it up and pray.'],
 'PA Crossers':['1243','Fake the run, two men cross behind the linebackers.'],'PA Shot':['2134','Fake the run and take the top off.'],'Trick Pass':['1245','A receiver throws it.'],'Flea Flicker Deep':['1234','The flicker, all the way.'],'Hook and Lateral Lt':['1234','Catch it, draw them in, pitch it.'],'HB Option Pass':['1234','The back can run it or throw it.'],
 'Bootleg Rt':['4312','Roll right. Flat, drag, then the man coming across.'],'Bootleg Lt':['3421','Roll left and find the man running with you.'],'Waggle Rt':['43521','Roll right with three levels in front of you.'],'Waggle Lt':['15342','Roll left with three levels in front of you.'],
 'Boot Throwback Rt':['54132','Roll right, then throw it all the way back.'],'Boot Throwback Lt':['53241','Roll left, then throw it all the way back.'],'Fake Jet Pass':['14253','The sweep is a fake. Look behind the linebackers.'],
 'Inside Zone':['','Double teams up front, the back picks the hole.'],'Outside Zone Rt':['','Stretch it right and cut up.'],'Outside Zone Lt':['','Stretch it left and cut up.'],'Power Rt':['','Downhill behind the right side.'],'Power Lt':['','Downhill behind the left side.'],
 'Toss Rt':['','Get him to the right corner.'],'Toss Lt':['','Get him to the left corner.'],Dive:['','Quick, and up the middle.'],'Goal Line Dive':['','Everybody in tight. Get a yard.'],'Goal Line Lead':['','A lead blocker into the hole.'],'Pistol Run':['','Downhill out of the pistol.'],'Trips Run':['','Three men out wide, a light box inside.'],
 'RPO Bubble':['3','A run, or the bubble if they load up.'],'Zone Read':['','Read the end: keep it or give it.'],'Reverse Lt':['','It goes right, then comes back left.'],'Counter Rt':['','Starts left, goes right.'],'Counter Lt':['','Starts right, goes left.'],'Counter Trey Rt':['','Starts left, then right behind the big men.'],'Counter Trey Lt':['','Starts right, then left behind the big men.'],
 'QB Sneak':['','Get a yard. Just a yard.'],'Tush Push':['','Two men shove him over the line.'],'QB Draw':['','Drop back, then go.'],'QB Power':['','The quarterback behind the right side.'],'QB Keeper':['','He fakes it and goes around the end.']};
const QR_DEF={'Cover 2 Zone':'Two deep, five under. Soft in the middle.','Man Free':'Man to man with one safety deep.',Blitz:'Six come. Hit him before he finds somebody.','Cover 3':'Three deep, four under. Solid against the run.','All Out':'Seven come and nobody is deep.','Cover 1':'Man to man, one deep, one in the hole.','Cover 4':'Four deep. Nothing over the top.',
 'Tampa 2':'Cover 2 with a linebacker dropping down the middle.','Fire Zone':'Five come and an end drops out. Three deep.','Corner Blitz':'The left corner comes off the edge.','Goal Line D':'Everybody up front.',Prevent:'Keep everything in front of you.','Spy Man':'Man to man with one man on the quarterback.','Nickel Blitz':'Linebackers and a safety come after him.','Cover 2 Man':'Man under, two deep.','Run Blitz':'Everyone shoots a gap. Kills the run.'};
const QR_N=['1st','2nd','3rd','4th','5th'],QR_C=['#4ade80','#fde047','#fb923c','#cbd5e1','#94a3b8'];
const QR_BEAT=.65,QR_T0=1.1;   // how long the 1st read stays lit after the snap, and then each one after him

// ---------- the order ----------
const qrPlay=n=>CP[n]||PRE[n],qrPass=pl=>!!(pl&&(!pl.run||pl.flea||pl.hbp));
const qrLen=(r,s)=>{let x=s[0],y=s[1],l=0;r.forEach(([a,b])=>{l+=Math.hypot(a-x,b-y);x=a;y=b});return l};
function qrAuto(pl){return[1,2,3,4,5].filter(i=>pl.p[i]&&pl.p[i][2].length).map(i=>{const r=pl.p[i][2],e=r[r.length-1];
  return[i,e[0]<=-1?-20:qrLen(r,[0,0])*.6+Math.max(0,e[0])*.4+(i==5?9:0)+(e[0]>=26?-7:0)]}).sort((a,b)=>a[1]-b[1]).map(x=>x[0])}
const QR_MEM=new WeakMap();
// the receivers in the order they are read, first to last. Everybody with a route is in it exactly once.
function qrOrder(pl,n,live){if(!pl||!pl.p)return[];if(!live&&QR_MEM.has(pl))return QR_MEM.get(pl);
 // an RPO has just the throw he may pull it for
 const has=i=>pl.p[i]&&i>0&&i<6&&pl.p[i][2].length>0&&!(pl.wrp==i),st=QR_STOCK[n],own=Array.isArray(pl.rd)?pl.rd.map(Number):st&&st[0]?[...st[0]].map(Number):null;
 const o=!qrPass(pl)?(pl.rpo&&own?own.filter(has):[]):[...new Set((own||[]).filter(has).concat(qrAuto(pl).filter(has)))];
 if(!live)QR_MEM.set(pl,o);return o}
// where a receiver is in the order of the play being run (ai.js): the others come after, as they line up
function qrPos(r){const i=P.off.indexOf(r);try{if(!feat('reads'))return i;const k=qrOrder(qrPlay(P.name),P.name).indexOf(i);return k<0?10+i:k}catch(e){return i}}
function qrInfo(n,u){if(!u)return(typeof D6DEF!='undefined'&&D6DEF[n]&&!DCP[n]?D6DEF[n][2]:QR_DEF[n])||'';const c=CP[n];return(typeof P6OFF!='undefined'&&P6OFF[n]&&!c?P6OFF[n][4]:!c&&QR_STOCK[n]&&QR_STOCK[n][1])||''}

// ---------- what a route is called ----------
function qrRoute(pl,i){if(pl.rn&&pl.rn[i])return pl.rn[i];const e=pl.p[i],r=e&&e[2];if(!r||!r.length)return'';const y0=e[1]+(e[4]&&e[4].length?e[4][e[4].length-1][1]:0),s=y0<26.5?1:-1;
 const P_=[[0,0]].concat(r.map(([a,b])=>[a,b*s])),n=P_.length,Z=P_[n-1],Y=P_[n-2],dx=Z[0]-Y[0],dy=Z[1]-Y[1],stem=Y[0],ay=Math.abs(dy);
 if(Z[0]<=-1)return'Screen';if(i==5&&Z[0]<=5&&Math.abs(Z[1])>=4)return Math.abs(Z[1])>=9?'Swing':'Flat';
 if(n>3&&dx>ay*3&&Z[0]>=15){const k=P_[n-2][1];return k>1.5?'Slant and go':k<-1.5?(stem<=5?'Wheel':'Out and up'):'Go'}
 if(ay<=dx*.25&&dx>0)return Z[0]>=26?'Go':Z[0]>=9?'Seam':'Hitch';
 if(dx<=-.8)return dy<-1?'Comeback':stem>=8?'Curl':'Hitch';
 if(ay>1.8*Math.abs(dx))return ay<3?'Sit':dy>0?(stem<=3.5?'Drag':stem<=8?'In':'Dig'):stem<=3.2?'Flat':stem<=8?'Out':'Deep out';
 if(dy>0)return Z[0]<=12&&stem<=6?'Slant':ay>dx*1.1?'Cross':'Post';return Z[0]<=6?'Flat':'Corner'}
const qrWho=i=>i==4?'TE':i==5?'RB':'WR'+i;
// [[receiver, '1st', who, route, color], ...]
const qrList=(n,u)=>{const pl=u===0?null:qrPlay(n);return pl?qrOrder(pl,n).map((i,k)=>[i,QR_N[k],qrWho(i),qrRoute(pl,i),QR_C[k]]):[]};

// ---------- playbook cards ----------
// Drawings are kept: a book this size is drawn again on every change. (Yours can change in the designer, which saves a new copy.)
let QR_SVG=new WeakMap();
{const _ot=optT;optT=function(...a){const r=_ot.apply(this,a);QR_SVG=new WeakMap();return r}}
// The card: like hud.js and plays5.js draw it, but short plays are stretched so that you can see what goes where, with the
// numbers at the ends of the routes (nudged apart where two end together).
function qrCard(pl,n){const o=qrOrder(pl,n),pass=qrPass(pl),far=Math.max(0,...pl.p.slice(0,6).flatMap(e=>e[2].map(q=>q[0]))),
  ky=clamp(44/Math.max(1,pass?far:12),1.45,3.1),kb=Math.min(ky,2.1),X0=y=>6+clamp(y,0,53)*1.9,Y0=dx=>clamp(dx>0?59-dx*ky:59-dx*kb,4,77),F=v=>v.toFixed(1),L=(pts,c,w,x)=>`<polyline points="${pts.map(q=>F(q[0])+','+F(q[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${x||''}/>`;
 let g=`<line x1="2" y1="59" x2="110" y2="59" stroke="#7cc4ff" stroke-width="1.5"/>`,dots='';const ends={};
 const run=pl.run||pl.boot||pl.fj?feat('runarrows')?p5Arrows(pl,n):[]:[],path=pl.qbk&&pl.p[0][2].length;
 pl.p.forEach((e,i)=>{const d0=Math.min(e[0],-.5),x=X0(e[1]),y=Y0(d0),m=e[4]&&e[4].length?e[4]:null,lm=m?m[m.length-1]:[0,0],sd=Math.min(d0+lm[0],-.5),sy=e[1]+lm[1];
  if(m)g+=L([[x,y],...m.map(([a,b])=>[X0(e[1]+b),Y0(Math.min(d0+a,-.5))])],'#ff9f43',1.6,'stroke-dasharray="2 2"');
  if(e[2].length){const pts=[[X0(sy),Y0(sd)],...e[2].map(([a,b])=>[X0(sy+b),Y0(sd+a)])],k=o.indexOf(i);
   if(i==0&&path)g+=L(pts,'#4ade80',2.4)+qrTip(pts,'#4ade80');else g+=L(pts,k==0?QR_C[0]:pass||k>0?'#ffe27a':'#ffffff80',k==0?2.4:1.6);if(k>=0)ends[i]=pts[pts.length-1]}
  if(pl.run&&!path&&!run.length&&i==(pl.ho||5))g+=L([[X0(sy),Y0(sd)],[X0(sy),Y0(8)]],'#ff5a4d',2.2);
  dots+=`<circle cx="${F(x)}" cy="${F(y)}" r="2.6" fill="${i==0?'#fff':i>5?'#93c5fd':'#3b82f6'}"/>`});
 if(!path)run.forEach(a=>{const pts=a.pts.map(([dx,y])=>[X0(y),Y0(dx)]);if(pts.length<2)return;g+=L(pts,a.col,2.2,a.dash||a.k=='fake'?'stroke-dasharray="3 2"':'');if(a.k!='fake')g+=qrTip(pts,a.col)});
 const e=o.map(i=>[clamp(ends[i][0],5,107),clamp(ends[i][1],5,75)]);
 for(let k=0;k<14;k++)for(let a=0;a<e.length;a++)for(let b=a+1;b<e.length;b++){let dx=e[b][0]-e[a][0],dy=e[b][1]-e[a][1],m=Math.hypot(dx,dy);if(m>=10)continue;if(m<.1){dx=1;dy=0;m=1}const q=(10-m)/2;e[a]=[clamp(e[a][0]-dx/m*q,5,107),clamp(e[a][1]-dy/m*q,5,75)];e[b]=[clamp(e[b][0]+dx/m*q,5,107),clamp(e[b][1]+dy/m*q,5,75)]}
 let t='';for(let k=o.length-1;k>=0;k--){const[x,y]=e[k];t+=`<circle cx="${F(x)}" cy="${F(y)}" r="4.8" fill="${QR_C[k]}" stroke="#0b1410" stroke-width="1"/><text x="${F(x)}" y="${F(y+2.7)}" font-size="7.8" font-weight="800" font-family="sans-serif" text-anchor="middle" fill="#0b1410">${k+1}</text>`}
 return`<svg viewBox="0 0 112 80">${g}${dots}${t}</svg>`}
function qrTip(pts,c){const n=pts.length,A=pts[n-2],B=pts[n-1],ux=B[0]-A[0],uy=B[1]-A[1],m=Math.hypot(ux,uy)||1,x=ux/m,y=uy/m;
 return`<polygon points="${[[B[0]+x*5,B[1]+y*5],[B[0]-y*3.2-x,B[1]+x*3.2-y],[B[0]+y*3.2-x,B[1]-x*3.2-y]].map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${c}"/>`}
{const _os=offSVG;offSVG=function(pl,...a){if(!pl||!pl.p)return _os.call(this,pl,...a);let s=QR_SVG.get(pl);if(s)return s;
  try{if(feat('reads'))s=qrCard(pl,Object.keys(CP).find(k=>CP[k]===pl)||Object.keys(PRE).find(k=>PRE[k]===pl)||'')}catch(e){console.error(e)}
  if(!s)s=_os.call(this,pl,...a);QR_SVG.set(pl,s);return s}}
{const _ds=defSVG;defSVG=function(pl,...a){let s=pl&&QR_SVG.get(pl);if(s)return s;s=_ds.call(this,pl,...a);if(pl)QR_SVG.set(pl,s);return s}}

// ---------- on the field ----------
// which read to look at now (-1: too late for that, throw it or run)
const qrNow=t=>t<QR_T0?0:1+Math.floor((t-QR_T0)/QR_BEAT);
function qrDraw(){if(!feat('reads')||!G||!P||!P.off||G.poss!='U'||P.kr||P.kk||G.drill||G.rp||G.stPre)return;
 const pre=G.phase=='pre'||G.phase=='motion',live=G.phase=='play'&&P.b&&P.b.st=='qb'&&!P.over&&!P.run;if(!pre&&!live)return;
 const pl=qrPlay(P.name);if(!pl)return;const o=qrOrder(pl,P.name);if(!o.length||live&&!pl4Me())return;
 const now=live?Math.min(qrNow(P.t),o.length-1):-1,fp=typeof PC!='undefined'&&PC.on&&PC.c;
 // the first read's route, in green
 if(pre){const r=P.off[o[0]];if(r.route.length){const s0=r.mo&&r.mo.length?r.mo[r.mo.length-1]:[r.sx,r.sy],pts=[s0,...r.route].map(q=>p5Pt(q[0],q[1]));
   if(pts.every(q=>q)){X.save();X.strokeStyle=QR_C[0];X.lineWidth=3.5;X.lineCap=X.lineJoin='round';X.globalAlpha=.9;X.beginPath();pts.forEach((q,i)=>i?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]));X.stroke();X.restore()}}}
 X.save();X.textAlign='center';X.textBaseline='middle';
 for(let k=o.length-1;k>=0;k--){const r=P.off[o[k]];if(!r||r.gone||r.fall)continue;let s,h;
  if(fp){const v=pcCS(r.x,r.y,0);if(v[2]<.8)continue;s=pcSP(v);h=Math.max(22,36*pcK(v[2]))+(typeof pcView=='function'&&pcView()=='1'?34:16)}// before the snap the number stands behind him, out of the way of his name and the man next to him; then over his head
  else{s=P2(r.x,r.y);const b=P2(r.x-G.dir*1,r.y),sd=Math.sign(b[0]-s[0])||-1,k=scY(r.y);if(pre)s=[s[0]+sd*(16+14*k),s[1]];h=pre?17*k:62*k}
  const hot=k===now,x=s[0],y=s[1]-h,w=hot?40:30,hh=hot?20:15;if(!isFinite(x)||x<-40||x>W+40)continue;X.globalAlpha=pre||hot?1:k<now?.35:.75;
  X.fillStyle=hot?'#fff':QR_C[Math.min(k,4)];X.strokeStyle=hot?QR_C[Math.min(k,4)]:'#0b1410';X.lineWidth=hot?3:1.5;X.beginPath();if(X.roundRect)X.roundRect(x-w/2,y-hh/2,w,hh,hh/2);else X.rect(x-w/2,y-hh/2,w,hh);X.fill();X.stroke();
  X.fillStyle='#0b1410';X.font=`800 ${hot?14:11}px "Barlow",sans-serif`;X.fillText(QR_N[k],x,y+.5)}
 X.restore();X.textAlign='left';X.textBaseline='alphabetic'}
{const _dr=draw;draw=function(...a){const r=_dr.apply(this,a);try{if(G&&P&&G.phase!='replay'&&G.phase!='over'){const ks=typeof KS=='number'?KS:1;X.save();X.setTransform(ks,0,0,ks,0,0);qrDraw();X.restore()}}catch(e){}return r}}

// ---------- the play designer ----------
// (a copy you change gets its route names and formation from what you draw, not from the play it started as)
{const _pl=peLoad;peLoad=function(...a){const r=_pl.apply(this,a);if(PE&&PE.pl){delete PE.pl.rn;delete PE.pl.form}return r}}
function qrUp(i){const pl=PE.pl,o=qrOrder(pl,PE.n,1),k=o.indexOf(i);if(k<1)return;pePush();[o[k-1],o[k]]=[o[k],o[k-1]];pl.rd=o;peUI()}
function qrReset(){if(!PE.pl.rd)return;pePush();delete PE.pl.rd;peUI()}
{const _pu=peUI;peUI=function(...a){const r=_pu.apply(this,a);try{const sd=$('pe-side'),pl=PE.pl;if(!sd||!feat('reads')||!pl||!qrPass(pl))return r;const o=qrOrder(pl,PE.n,1);
  const h=`<div class="pe-card qrc"><div class="pe-ct">Quarterback reads</div>${o.length?o.map((i,k)=>`<div class="qrr"><i style="background:${QR_C[k]}">${QR_N[k]}</i><button class="${PE.sel==i?'on':''}" onclick="PE.sel=${i};peUI()">${qrWho(i)} <small>${qrRoute({p:pl.p},i)}</small></button>${k?`<button class="qru" title="Look at him earlier" aria-label="Move ${qrWho(i)} up" onclick="qrUp(${i})">&#9650;</button>`:''}</div>`).join('')+(Array.isArray(pl.rd)?'<button onclick="qrReset()">Order them for me</button>':''):'<p class="small dim">Give somebody a route first.</p>'}</div>`;
  const c=sd.querySelectorAll('.pe-card');if(c[1])c[1].insertAdjacentHTML('afterend',h);else sd.insertAdjacentHTML('beforeend',h)}catch(e){console.error(e)}return r}}
{const _pd=pedraw;pedraw=function(...a){const r=_pd.apply(this,a);try{const pl=PE.pl;if(feat('reads')&&peCv&&pl&&!PE.prev&&qrPass(pl)){const g=peCv.getContext('2d');g.save();g.setTransform(2,0,0,2,0,0);g.textAlign='center';
   qrOrder(pl,PE.n,1).forEach((i,k)=>{const q=pl.p[i],x=peSx(q[1])+15,y=peSy(q[0])-13;g.fillStyle=QR_C[k];g.strokeStyle='#0b1410';g.lineWidth=1.5;g.beginPath();g.roundRect?g.roundRect(x-13,y-8,26,15,7):g.rect(x-13,y-8,26,15);g.fill();g.stroke();g.fillStyle='#0b1410';g.font='800 10px sans-serif';g.fillText(QR_N[k],x,y+3)});g.restore()}}catch(e){console.error(e)}return r}}
{const s=document.createElement('style');s.textContent=`.qrr{display:flex;gap:6px;align-items:center;margin:4px 0}.qrr i{font:800 11px/18px sans-serif;color:#0b1410;border-radius:9px;min-width:32px;text-align:center}.qrr button{text-align:left;flex:1}.qrr .qru{flex:0 0 auto;min-width:32px;text-align:center}.qrr small{opacity:.7}`;document.head.appendChild(s)}
