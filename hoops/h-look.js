'use strict';
// B3 + B4: players with real joints and animations, and better looking.
// A new figure with shoulders, elbows, hips and knees (two-bone IK), so poses come from where the hands and feet
// should be instead of fixed stick angles. It replaces the "Detailed players" figure while "Players 2.0" is on.
// Animations: run vs jog (stride and arm swing grow with speed, body lean), dribbling (the hand meets the ball),
// crossover / behind the back (the ball switches hands), spin (the body turns), hesitation, shot (dip, set point,
// release, follow-through with a wrist flick, fadeaway lean, one-hand floater), layups (knee drive, finger roll,
// reverse, Euro step lean), dunks (one or two hands, hanging on the rim), passes (arms push out), steal lunge,
// defensive stance with a slide, a hand up on the shooter, jumping to contest, pump fake, hands on knees when
// tired, and four celebrations (flex, point up, "too small", airplane).
// Looks: real proportions (shoulders and limbs from height and weight), tank tops with side panels and outlined
// numbers, long shorts with a stripe, socks, sneakers in different colorways, more hair styles (crop, high top,
// waves, afro, twists, bald, bun), beards, headbands, sleeves, wristbands, and shading on skin and jersey.
// Your player: a pulsing ring at his feet and a bouncing arrow over his head.
// Also replaces the stick-figure benches, coaches and referees (drawFig) with the same figure: players in warmup
// shirts sitting on a bench (they stand and wave on a run), coaches in suits, referees in stripes.
{const add=[['Presentation','model3','Players 2.0','Players with real joints and smoother animations: dribbles, moves, shots, layups, dunks, passes, defense and celebrations, plus more hair, shoes and gear. Benches, coaches and refs get the same look. Off: the older figures.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
const m3On=()=>feat('model3');
const SHOES=[['#f8fafc','#e2e8f0'],['#111827','#f8fafc'],['#dc2626','#f8fafc'],['#f8fafc','#111827'],['#22c55e','#f8fafc'],['#f97316','#111827'],['#1d4ed8','#f8fafc'],['#facc15','#111827']];
const lk3=p=>{const L=look(p),hv=hsh(p.id*29),sub=Math.floor(hsh(p.id*31)*3);
 return Object.assign({},L,{style:L.hair==1?'afro':L.hair==2?'twist':L.hair==3?'bald':['crop','high','waves'][sub],bun:hv<.06&&L.hair!=3,
  shoe:hv<.35?null:SHOES[Math.floor(hsh(p.id*37)*SHOES.length)],sock:hsh(p.id*41)<.3?'#111827':'#f8fafc',wrist:hsh(p.id*43)<.3,knee:hsh(p.id*47)<.12,
  cel:Math.floor(hsh(p.id*53)*4),wf:clamp(.88+(p.wt-200)/420,.8,1.25)})};
// ---------- geometry ----------
// two-bone IK: from joint (ax,ay) toward target (tx,ty); returns [elbowX,elbowY,endX,endY]. sg picks the bend side
function ik(ax,ay,tx,ty,l1,l2,sg){let dx=tx-ax,dy=ty-ay,d=Math.hypot(dx,dy)||.001;const dd=clamp(d,Math.abs(l1-l2)+.01,l1+l2-.01),ux=dx/d,uy=dy/d;
 const a=Math.acos(clamp((l1*l1+dd*dd-l2*l2)/(2*l1*dd),-1,1)),b=Math.atan2(uy,ux)+sg*a;return[ax+Math.cos(b)*l1,ay+Math.sin(b)*l1,ax+ux*dd,ay+uy*dd]}
function seg(pts,col,lw){CX.strokeStyle=col;CX.lineWidth=lw;CX.beginPath();CX.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)CX.lineTo(pts[i],pts[i+1]);CX.stroke()}
// ---------- the pose: where the hips, shoulders, hands and feet go ----------
// returns {c: crouch px, lean px, sx: horizontal scale (spins), hand:{L,R}, foot:{L,R}, eb:{L,R} elbow bend, kb knee bend,
// flick: side with a wrist flick, seated}
function poseOf(e,o){const H=o.H,face=o.face,gx=o.gx,y0=o.y0,p=e.p,LD=face>0?'R':'L',OF=face>0?'L':'R',sd=k=>k=='R'?1:-1;
 const k=e.act&&e.act.k,at=e.act?e.act.t:0,air=(e.z||0)>.3,sp=Math.hypot(e.vx||0,e.vy||0),b=G&&G.b;
 const held=b&&((b.st=='held'&&b.h===e)||(b.st=='inb'&&b.e===e)),def=G&&G.poss!==e.t&&G.phase=='live';const myShot=b&&b.sh===e&&b.st=='shot';const kind=myShot?b.kind:null;
 const P0={c:0,lean:0,sx:1,hand:{},foot:{},eb:{L:face,R:face},kb:-face,flick:null,dy:0};
 const hw=.07*H*o.wf,sw=.1*H*o.wf,shY=()=>y0-.8*H+P0.c,hipY=()=>y0-.5*H+P0.c,shX=s=>gx+sd(s)*sw+P0.lean;
 const amp=air?0:clamp(sp/17,0,1.1),ph=e.ph||0;
 // feet: standing, or the running cycle
 ['L','R'].forEach(s=>{const q=ph+(s===LD?0:Math.PI);P0.foot[s]=[gx+sd(s)*hw*1.15+face*Math.sin(q)*amp*.21*H,y0-Math.max(0,Math.cos(q))*amp*.085*H]});
 if(amp>.05){P0.lean=face*amp*.045*H;P0.dy=-Math.abs(Math.sin(ph))*amp*.018*H}
 // arms: hang, or swing against the legs
 ['L','R'].forEach(s=>{const q=ph+(s===LD?Math.PI:0);P0.hand[s]=amp>.05?[shX(s)+sd(s)*.01*H+face*Math.sin(q)*amp*.13*H,shY()+(.3-amp*.06)*H]:[shX(s)+sd(s)*.035*H,shY()+.32*H]});
 const up=(s,dx,dy)=>{P0.hand[s]=[shX(s)+dx*H,shY()+dy*H]};
 const ball=()=>[gx+face*.7*S+m3BallDX(e)*S,y0-m3BallZ(e)*S*HZ];
 // ---- with the ball ----
 if(held&&!['shot','lay','dunk','gather','pass','fake'].includes(k)&&!(b.st=='inb')){P0.c=.035*H;
  const bp=ball();P0.hand[LD]=[bp[0],bp[1]-.05*H];P0.hand[OF]=[shX(OF)+face*.07*H,shY()+.17*H];P0.eb[OF]=face;
  if(k=='cross'&&at<.45){P0.c=.07*H;const kk=at/.42;P0.hand[OF]=[bp[0],bp[1]-.05*H];if(kk<.5)P0.hand[LD]=[bp[0],bp[1]-.05*H];else P0.hand[LD]=[shX(LD)+face*.05*H,shY()+.25*H]}
  if(k=='spin'&&at<.5){P0.sx=Math.cos(at/.5*Math.PI*2);if(Math.abs(P0.sx)<.22)P0.sx=.22*Math.sign(P0.sx||1);P0.c=.05*H}
  if(k=='hesi'&&at<.55){if(at<.3){P0.c=0;P0.lean=-face*.02*H}else{P0.c=.06*H;P0.lean=face*.06*H}}
  if(e.dash&&e.dash.t>0){P0.lean=face*.07*H;P0.c=.05*H}}
 if(b&&b.st=='inb'&&b.e===e){const bp=ball();up(LD,0,0);P0.hand.L=[bp[0]-.03*H,bp[1]];P0.hand.R=[bp[0]+.03*H,bp[1]];P0.eb.L=-1;P0.eb.R=1}
 // ---- shooting ----
 if(k=='gather'||(k=='fake'&&at<.45)){const bp=ball(),dip=k=='fake'?.05:.08*Math.min(1,at/.2);P0.c=dip*H;P0.hand.L=[bp[0]-.035*H,bp[1]+.01*H];P0.hand.R=[bp[0]+.035*H,bp[1]+.01*H];P0.eb.L=-1;P0.eb.R=1}
 if(k=='shot'){const fol=at<.65;if(kind=='float'){up(LD,face*.17,-.27);up(OF,-face*.03,.05)}
  else{up(LD,face*.06,-.33);if(at<.2)up(OF,-face*.06,-.24);else up(OF,-face*.02,.06);if(fol)P0.flick=LD}
  if(kind=='fade'){P0.lean=-face*.075*H;['L','R'].forEach(s=>{P0.foot[s][0]+=face*.07*H})}
  if(air){['L','R'].forEach(s=>{P0.foot[s]=[gx+sd(s)*hw*.9+(kind=='fade'?face*.07*H:0),y0+.01*H]})}}
 if(k=='lay'||(myShot&&b.typ=='rim'&&at<.9)){const rev=kind=='reverse',fr=kind=='finger',eu=kind=='euro';const A=rev?OF:LD,B=rev?LD:OF;
  up(A,face*(fr?.16:rev?-.02:.07),fr?-.24:-.33);up(B,-face*.05,.08);if(eu)P0.lean=face*.05*H;
  P0.foot[LD]=[gx+face*.1*H,y0-.2*H];P0.foot[OF]=[gx-face*.03*H,y0+.01*H];P0.kb=-face}
 const dk=k=='dunk'||(e.dk&&(e.z||0)>.5);
 if(dk){const two=p.sk.str>=68||p.pos=='C'||p.pos=='PF',hang=e.dk&&e.dk.hang>0;
  if(hang){up('L',-.02,-.36);up('R',.02,-.36);const sw2=Math.sin(performance.now()/90)*.04*H;P0.foot.L=[gx-hw+face*.05*H+sw2,y0+.02*H];P0.foot.R=[gx+hw+face*.05*H+sw2,y0+.02*H]}
  else{up(LD,face*.1,-.34);if(two)up(OF,face*.07,-.33);else up(OF,-face*.08,.02);P0.foot[LD]=[gx+face*.05*H,y0-.12*H];P0.foot[OF]=[gx-face*.05*H,y0+.01*H]}}
 // ---- passing ----
 if(k=='pass'&&at<.4){const kk=Math.sin(Math.min(1,at/.35)*Math.PI);P0.hand.L=[gx+face*(.12+.13*kk)*H-.03*H,shY()+.12*H];P0.hand.R=[gx+face*(.12+.13*kk)*H+.03*H,shY()+.12*H];P0.lean=face*.03*kk*H;
  P0.foot[LD][0]+=face*.06*kk*H}
 // ---- defense ----
 if(!held&&def&&!air&&!dk&&k!='reach'&&k!='jump'){const h=b&&b.st=='held'?b.h:null,near=h&&dist(e,h)<7,on=e.man&&h===e.man;
  if(near||e.hu>0){P0.c=(on?.09:.06)*H;const wd=.17*H+Math.sin(ph*1.6)*.035*H*amp;P0.foot.L=[gx-wd,y0];P0.foot.R=[gx+wd,y0];P0.lean=0;P0.dy=0;
   if(e.hu>0){up(LD,face*.04,-.31);up(OF,-face*.22,.1)}else{up('L',-.24,.07);up('R',.24,.07)}P0.eb.L=1;P0.eb.R=-1}}
 if(k=='reach'&&at<.5){P0.c=.08*H;P0.lean=face*.06*H;up(LD,face*.3,.2);up(OF,-face*.12,.2);P0.foot[LD]=[gx+face*.16*H,y0];P0.foot[OF]=[gx-face*.08*H,y0]}
 if(k=='jump'||(air&&!held&&!dk&&!myShot&&def)){up('L',-.03,-.34);up('R',.03,-.34);P0.foot.L=[gx-hw*.8,y0];P0.foot.R=[gx+hw*.8,y0]}
 // ---- after the whistle ----
 const tired=feat('tired')&&G&&(G.st[p.id]||100)<35&&G.phase!='live';
 if(tired&&!air){P0.c=.13*H;P0.lean=face*.07*H;['L','R'].forEach(s=>{P0.hand[s]=[gx+sd(s)*hw*1.3+face*.07*H,y0-.3*H]});P0.eb.L=P0.eb.R=face}
 if(feat('celeb')&&e.cel>0){const t=performance.now()/1000,c=o.cel;
  if(c==0){up('L',-.2,-.13);up('R',.2,-.13);P0.eb.L=-1;P0.eb.R=1}
  else if(c==1){up(LD,face*.03,-.34+Math.abs(Math.sin(t*9))*.05);up(OF,-face*.08,.18)}
  else if(c==2){const bb=Math.abs(Math.sin(t*10))*.05;up('L',-.2,.22+bb);up('R',.2,.22+bb)}
  else{up('L',-.34,-.02);up('R',.34,-.02);P0.lean=Math.sin(t*4)*.03*H}}
 return P0}
// how far the ball is from the usual dribble spot (feet), so a crossover switches hands and a spin swings it around
function m3BallDX(e){const k=e.act&&e.act.k,at=e.act?e.act.t:0,face=Math.cos(e.fa||0)>=0?1:-1;
 if(k=='cross'){if(at<.42)return face*.7*(Math.cos(at/.42*Math.PI)-1);if(at<.62)return-face*1.4;if(at<.8)return-face*1.4*(1-(at-.62)/.18);return 0}
 if(k=='spin'&&at<.5)return face*.7*(Math.cos(at/.5*Math.PI*2)-1);return 0}
function m3BallZ(e){const k=e.act&&e.act.k;if(k=='shot'||k=='gather'||k=='lay'||k=='dunk'||(k=='fake'&&e.act.t<.45)||(G.b&&G.b.st=='inb'))return ftOf(e.p)+1.1+(e.z||0)*0;
 const t=performance.now();return GFX()?Math.abs(Math.sin(t/150))*2.6+.3:Math.abs(Math.sin(t/120))*2.7+.3}
// ---------- drawing a figure ----------
// o: gx, y0, H, face, wf, skin, hc, style, beard, band, sleeve, wrist, knee, bun, jer, trim, shorts, sock, shoe,
// num, kit ('tank' | 'warm' | 'suit' | 'ref'), cel; pose from poseOf (or a bench pose)
function fig3(o,P0){const A0=CX.globalAlpha,H=o.H,face=o.face,wf=o.wf,gx=o.gx,y0=o.y0+P0.dy,LD=face>0?'R':'L',OF=face>0?'L':'R',sd=s=>s=='R'?1:-1;
 const skin=o.skin,skD=shade(skin,.8),skL=shade(skin,1.12);CX.lineCap='round';CX.lineJoin='round';
 CX.save();if(P0.sx!==1){CX.translate(gx,0);CX.scale(P0.sx,1);CX.translate(-gx,0)}
 const hw=.07*H*wf,sw=.1*H*wf,hipY=y0-.5*H+P0.c,shY=y0-.8*H+P0.c,lean=P0.lean;
 const LT=.255*H,LS=.245*H,LU=.17*H,LF=.165*H,tTh=.085*H*wf,tSh=.062*H*wf,tUA=.055*H*wf,tFA=.046*H*wf;
 const pants=o.kit=='suit'||o.kit=='ref'||o.kit=='warm',pantC=o.kit=='suit'?'#111827':o.kit=='ref'?'#0b0b0b':o.kit=='warm'?shade(o.jer,.55):o.shorts;
 // a leg
 const leg=(s,front)=>{const hx=gx+sd(s)*hw+lean*.3,f=P0.foot[s];let kx,ky,fx,fy;
  if(P0.seated){kx=hx+sd(s)*hw*.3;ky=y0-.26*H;fx=kx;fy=y0}else{[kx,ky,fx,fy]=ik(hx,hipY,f[0],f[1]-.035*H,LT,LS,P0.kb)}
  const sk=front?skin:skD;
  if(pants){seg([hx,hipY,kx,ky,fx,fy-.02*H],front?pantC:shade(pantC,.85),tTh*1.05)}
  else{seg([kx,ky,fx,fy],sk,tSh);seg([hx,hipY,kx,ky],sk,tTh);
   if(o.knee&&s===LD)seg([kx+(hx-kx)*.15,ky+(hipY-ky)*.15,kx+(fx-kx)*.25,ky+(fy-ky)*.25],'#111827',tSh*1.15);
   // sock
   seg([fx+(kx-fx)*.32,fy-.02*H+(ky-fy)*.32,fx,fy-.02*H],front?o.sock:shade(o.sock,.85),tSh*1.02);
   // shorts leg: down to just above the knee
   seg([hx,hipY-.03*H,hx+(kx-hx)*.82,hipY+(ky-hipY)*.82],front?o.shorts:shade(o.shorts,.88),tTh*1.45);
   CX.globalAlpha=A0*.9;seg([hx+(kx-hx)*.55+sd(s)*tTh*.62,hipY+(ky-hipY)*.55,hx+(kx-hx)*.8+sd(s)*tTh*.62,hipY+(ky-hipY)*.8],o.trim,Math.max(1,tTh*.18));CX.globalAlpha=A0}
  // sneaker
  const sh=o.shoe||[o.trim,'#f8fafc'],sl=.075*H*(P0.seated?.9:1),sh2=.034*H;CX.fillStyle=o.kit=='suit'||o.kit=='ref'?'#0b0b0b':sh[0];CX.beginPath();CX.ellipse(fx+face*sl*.35,fy-sh2*.55,sl*.62,sh2*.75,0,0,7);CX.fill();
  if(!(o.kit=='suit'||o.kit=='ref')){CX.fillStyle=sh[1];CX.fillRect(fx+face*sl*.35-sl*.6,fy-sh2*.2,sl*1.2,sh2*.32)}};
 // an arm
 const arm=(s,front)=>{const sx=gx+sd(s)*sw+lean,sy=shY+.02*H,hd=P0.hand[s]||[sx,sy+.32*H];const [ex,ey,hx,hy]=ik(sx,sy,hd[0],hd[1],LU,LF,P0.eb[s]);
  const sk=front?skin:skD;
  if(o.kit=='suit'||o.kit=='ref'||o.kit=='warm'){const sc=o.kit=='suit'?'#1f2937':o.kit=='ref'?'#f8fafc':o.jer;seg([sx,sy,ex,ey],sc,tUA*1.25);if(o.kit=='suit')seg([ex,ey,hx,hy],sc,tFA*1.2);else seg([ex,ey,hx,hy],sk,tFA)}
  else{seg([sx,sy,ex,ey,hx,hy],sk,tUA);seg([ex,ey,hx,hy],sk,tFA);CX.globalAlpha=A0*.25;seg([sx,sy,ex,ey],skL,tUA*.35);CX.globalAlpha=A0;
   if(o.sleeve&&s===OF){seg([sx+(ex-sx)*.3,sy+(ey-sy)*.3,ex,ey,ex+(hx-ex)*.85,ey+(hy-ey)*.85],'#111827',tUA*1.05)}
   if(o.wrist&&s===LD)seg([ex+(hx-ex)*.78,ey+(hy-ey)*.78,ex+(hx-ex)*.92,ey+(hy-ey)*.92],o.trim,tFA*1.35)}
  CX.fillStyle=sk;CX.beginPath();CX.arc(hx,hy,.026*H*wf,0,7);CX.fill();
  if(P0.flick===s){CX.strokeStyle=sk;CX.lineWidth=tFA*.7;CX.beginPath();CX.moveTo(hx,hy);CX.lineTo(hx+face*.03*H,hy+.03*H);CX.stroke()}
  return[hx,hy]};
 // back to front: the far arm, the legs, the body, the head, the near arm
 arm(OF,false);leg(OF,false);leg(LD,true);
 // torso
 const nkY=shY-.02*H,wY=hipY-.03*H,tsw=sw*1.08,wsw=hw*1.55;
 CX.fillStyle=o.kit=='suit'?'#1f2937':o.kit=='ref'?'#f8fafc':o.jer;CX.beginPath();CX.moveTo(gx-tsw+lean,shY);CX.quadraticCurveTo(gx+lean,shY-.025*H,gx+tsw+lean,shY);CX.lineTo(gx+wsw+lean*.3,wY+.04*H);CX.lineTo(gx-wsw+lean*.3,wY+.04*H);CX.closePath();CX.fill();
 if(o.kit=='ref'){CX.save();CX.clip();CX.fillStyle='#111';for(let i=-4;i<=4;i++)CX.fillRect(gx+lean+i*H*.03-H*.007,shY-.05*H,H*.014,.4*H);CX.restore()}
 if(o.kit=='tank'){// arm holes show the shoulders, side panels in the trim color, scoop neck
  CX.fillStyle=skin;[-1,1].forEach(s=>{CX.beginPath();CX.ellipse(gx+s*tsw*.92+lean,shY+.045*H,tsw*.24,.06*H,0,0,7);CX.fill()});
  CX.fillStyle=o.trim;[-1,1].forEach(s=>{CX.beginPath();CX.moveTo(gx+s*tsw*.82+lean,shY+.1*H);CX.lineTo(gx+s*wsw*1.02+lean*.3,wY+.04*H);CX.lineTo(gx+s*wsw*.8+lean*.3,wY+.04*H);CX.lineTo(gx+s*tsw*.7+lean,shY+.11*H);CX.closePath();CX.fill()});
  CX.fillStyle=skin;CX.beginPath();CX.moveTo(gx-.045*H+lean,shY-.012*H);CX.quadraticCurveTo(gx+lean,shY+.06*H,gx+.045*H+lean,shY-.012*H);CX.fill();CX.strokeStyle=o.trim;CX.lineWidth=Math.max(1,.012*H);CX.stroke()}
 if(o.kit=='suit'){CX.fillStyle='#f8fafc';CX.beginPath();CX.moveTo(gx-.035*H+lean,shY);CX.lineTo(gx+lean,shY+.12*H);CX.lineTo(gx+.035*H+lean,shY);CX.fill();CX.strokeStyle=o.trim;CX.lineWidth=.02*H;CX.beginPath();CX.moveTo(gx+lean,shY+.01*H);CX.lineTo(gx+lean,shY+.13*H);CX.stroke()}
 // a little shade on the side away from the light
 CX.globalAlpha=A0*.16;CX.fillStyle='#000';CX.beginPath();CX.moveTo(gx-face*tsw+lean,shY);CX.lineTo(gx-face*tsw*.45+lean,shY);CX.lineTo(gx-face*wsw*.4+lean*.3,wY+.04*H);CX.lineTo(gx-face*wsw+lean*.3,wY+.04*H);CX.closePath();CX.fill();CX.globalAlpha=A0;
 // waistband
 if(o.kit=='tank'){CX.fillStyle=o.shorts;CX.fillRect(gx-wsw*1.05+lean*.3,wY+.02*H,wsw*2.1,.05*H);CX.fillStyle=o.trim;CX.fillRect(gx-wsw*1.05+lean*.3,wY+.02*H,wsw*2.1,.012*H)}
 // number with an outline
 if(o.num!=null&&o.kit!='suit'&&o.kit!='ref'&&Math.abs(P0.sx)>.5){const fs=Math.max(7,Math.round(.12*H));CX.font=`900 ${fs}px system-ui,sans-serif`;CX.textAlign='center';CX.textBaseline='middle';const ny=shY+.13*H;
  CX.lineWidth=Math.max(1.5,fs*.16);CX.strokeStyle=shade(o.jer,.55);CX.strokeText(o.num,gx+lean*.8,ny);CX.fillStyle=o.trim;CX.fillText(o.num,gx+lean*.8,ny)}
 // neck and head
 seg([gx+lean,shY,gx+lean*1.05,nkY-.02*H],skin,.05*H*wf);
 const hr=.064*H,hx=gx+lean*1.1,hy=y0-.905*H+P0.c*1.05-(P0.flick?.005*H:0);head3(o,hx,hy,hr,face);
 const lh=arm(LD,true);CX.restore();return lh}
function head3(o,hx,hy,hr,face){const A0=CX.globalAlpha,skin=o.skin;
 // ear, then the head, then the face
 CX.fillStyle=shade(skin,.88);CX.beginPath();CX.ellipse(hx-face*hr*.78,hy+hr*.05,hr*.2,hr*.28,0,0,7);CX.fill();
 CX.fillStyle=skin;CX.beginPath();CX.ellipse(hx,hy,hr*.9,hr,0,0,7);CX.fill();CX.fillStyle=shade(skin,.86);CX.beginPath();CX.ellipse(hx-face*hr*.35,hy+hr*.15,hr*.45,hr*.75,0,0,7);CX.globalAlpha=A0*.35;CX.fill();CX.globalAlpha=A0;
 const hc=o.hc;CX.fillStyle=hc;
 switch(o.style){
  case'afro':CX.beginPath();CX.arc(hx,hy-hr*.25,hr*1.28,Math.PI*.92,Math.PI*2.08);CX.fill();break;
  case'twist':CX.beginPath();CX.arc(hx,hy-hr*.12,hr*1.02,Math.PI,0);CX.fill();for(let i=-3;i<=3;i++){CX.fillRect(hx+i*hr*.3-hr*.07,hy-hr*.25,hr*.14,hr*(.75+Math.abs(i)*.12))}break;
  case'high':CX.beginPath();CX.arc(hx,hy-hr*.15,hr*.96,Math.PI*1.02,Math.PI*1.98);CX.fill();CX.beginPath();CX.ellipse(hx,hy-hr*.88,hr*.72,hr*.34,0,Math.PI,0);CX.fill();CX.globalAlpha=A0*.45;CX.fillRect(hx-hr*.93,hy-hr*.55,hr*1.86,hr*.4);CX.globalAlpha=A0;break;
  case'waves':CX.beginPath();CX.arc(hx,hy-hr*.1,hr*.96,Math.PI*1.02,Math.PI*1.98);CX.fill();CX.strokeStyle=shade(hc,1.4);CX.lineWidth=Math.max(.6,hr*.07);for(let i=0;i<3;i++){CX.beginPath();CX.arc(hx,hy-hr*.1,hr*(.45+i*.17),Math.PI*1.2,Math.PI*1.8);CX.stroke()}break;
  case'bald':CX.fillStyle='rgba(255,255,255,.25)';CX.beginPath();CX.ellipse(hx+face*hr*.2,hy-hr*.6,hr*.3,hr*.15,0,0,7);CX.fill();break;
  default:CX.beginPath();CX.arc(hx,hy-hr*.12,hr*.98,Math.PI*1.02,Math.PI*1.98);CX.fill();CX.fillRect(hx-face*hr*.95,hy-hr*.4,hr*.35,hr*.55)}
 if(o.bun){CX.fillStyle=hc;CX.beginPath();CX.arc(hx-face*hr*.2,hy-hr*1.15,hr*.35,0,7);CX.fill()}
 if(o.band){CX.fillStyle=o.trim;CX.fillRect(hx-hr*.92,hy-hr*.5,hr*1.84,hr*.26)}
 if(o.beard){CX.fillStyle=hc;CX.beginPath();CX.arc(hx+face*hr*.1,hy+hr*.25,hr*.72,.05*Math.PI,.95*Math.PI);CX.fill()}
 // eye, brow, nose
 CX.fillStyle='#111';CX.beginPath();CX.arc(hx+face*hr*.42,hy-hr*.08,Math.max(.8,hr*.11),0,7);CX.fill();
 CX.strokeStyle=o.style=='bald'?shade(skin,.6):o.hc;CX.lineWidth=Math.max(.7,hr*.1);CX.beginPath();CX.moveTo(hx+face*hr*.25,hy-hr*.3);CX.lineTo(hx+face*hr*.62,hy-hr*.33);CX.stroke();
 CX.strokeStyle=shade(skin,.7);CX.lineWidth=Math.max(.6,hr*.08);CX.beginPath();CX.moveTo(hx+face*hr*.82,hy-hr*.02);CX.lineTo(hx+face*hr*.98,hy+hr*.22);CX.lineTo(hx+face*hr*.8,hy+hr*.26);CX.stroke()}
// ---------- the player ----------
// (the faint floor reflection uses the simpler figure: you can't tell at 12% and it halves the drawing)
{const _db=drawBody;drawBody=function(e,gx,gy,y0,h,w,sp,swing,face,jer,trim){if(!m3On()||!e||!e.p||!G||G.refl)return _db(e,gx,gy,y0,h,w,sp,swing,face,jer,trim);
  try{const p=e.p,L=lk3(p),home=G.tm&&G.tm[e.t]===G.home,col=R.t[G.tm[e.t]].col;
   const o={gx,y0,H:h,face,wf:L.wf,skin:L.skin,hc:L.hc,style:L.style,bun:L.bun,beard:L.beard,band:L.band,sleeve:L.sleeve,wrist:L.wrist,knee:L.knee,
    jer,trim,shorts:jer,sock:L.sock,shoe:L.shoe,num:p.num,kit:'tank',cel:L.cel};
   const P0=poseOf(e,o);fig3(o,P0);
   if(e.hurt){CX.fillStyle='#f87171';CX.font=`800 ${Math.round(h*.16)}px system-ui`;CX.textAlign='center';CX.fillText('+',gx-h*.14,y0-h*.95)}
   if(feat('tired')&&(G.st[p.id]||100)<40&&Math.sin(performance.now()/300+p.id)>.6){CX.fillStyle='#bae6fd';CX.beginPath();CX.arc(gx+h*.09,y0-h*.9+(performance.now()/40%10),Math.max(1.5,h*.012),0,7);CX.fill()}
  }catch(err){if(!G.m3Err){G.m3Err=1;console.warn('players 2.0',err)}return _db(e,gx,gy,y0,h,w,sp,swing,face,jer,trim)}}}
// the ball follows the hands on crossovers and spins, and goes up to the forehead on a pump fake and an inbound
{const _bl=drawBall;drawBall=function(){const b=G&&G.b;if(!m3On()||!b)return _bl();
  if(b.st=='inb'&&b.e){const e=b.e,a=e.act;e.act={k:'gather',t:0};try{return _bl()}finally{e.act=a}}
  if(b.st!='held'||!b.h)return _bl();const e=b.h,dx=m3BallDX(e),fk=e.act&&e.act.k=='fake'&&e.act.t<.45;if(!dx&&!fk)return _bl();
  const x0=e.x,a=e.act;e.x+=dx;if(fk)e.act={k:'gather',t:a.t};try{return _bl()}finally{e.x=x0;e.act=a}}}
// ---------- your player: a pulsing ring and an arrow ----------
{const _dp=drawPlayer;drawPlayer=function(e){if(!m3On()||!G||G.refl||!e||!e.p||G.auto||!(e===G.ctl||(G.ctl2&&e===G.ctl2)))return _dp(e);
  const two=G.ctl2&&e===G.ctl2,col=two?'#38bdf8':'#facc15',t=performance.now()/1000;let gx,gy;try{[gx,gy]=P(e.x,e.y,0)}catch(x){return _dp(e)}
  const pv=typeof pvF=='function'&&PROJ===pvProj,k=pv?pvF(e.y)*HV.BIG:1,r=S*k*(1.55+Math.sin(t*5)*.12);
  if(isFinite(gx)){CX.strokeStyle=col;CX.globalAlpha=.55+Math.sin(t*5)*.25;CX.lineWidth=3;CX.beginPath();CX.ellipse(gx,gy,r,r*.38,0,0,7);CX.stroke();CX.globalAlpha=1}
  const r2=_dp(e);
  if(isFinite(gx)){const top=gy-ftOf(e.p)*S*HZ*k-(e.z||0)*S*HZ*k*(pv?HV.JZ/HV.BIG:1)-S*k*(feat('labels')?1.7:.7)+Math.sin(t*6)*S*.2,a=S*k*.45;
   CX.fillStyle=col;CX.strokeStyle='#0f172a';CX.lineWidth=2;CX.beginPath();CX.moveTo(gx-a,top-a);CX.lineTo(gx+a,top-a);CX.lineTo(gx,top+a*.4);CX.closePath();CX.fill();CX.stroke()}
  return r2}}
// ---------- benches, coaches and referees ----------
let BENCHL=null;
function benchLook(seed,t){const n=Math.floor(hsh(seed)*1e6);return{skin:SKIN[n%SKIN.length],hc:HAIR[Math.floor(hsh(seed*3)*HAIR.length)],style:['crop','high','waves','afro','twist','bald'][Math.floor(hsh(seed*5)*6)],beard:hsh(seed*7)<.3,band:false,sleeve:false,wrist:false,knee:false,bun:false,wf:.95+hsh(seed*11)*.2,towel:hsh(seed*13)<.35}}
if(typeof drawFig=='function'){const _df=drawFig;const own=(x,y,col,trim,seated,arms,ref)=>{const [gx,gy]=P(x,y,0),H=(ref?6.1:seated?6.4:6.2)*S*HZ;
  const L=benchLook(Math.round(x*7)+(ref?500:0)+Math.round(y),0),face=x<47?1:-1,coach=!seated&&!ref;
  const o=Object.assign({},L,{gx,y0:gy,H,face,jer:col,trim:trim||'#f8fafc',shorts:col,sock:'#f8fafc',shoe:coach?null:SHOES[1],num:null,kit:ref?'ref':coach?'suit':'warm',cel:0});
  if(coach)o.trim=trim||'#ef4444';
  const hw=.07*H,sw=.1*H,shY=gy-.8*H,P0={c:0,lean:0,sx:1,hand:{},foot:{L:[gx-hw*1.2,gy],R:[gx+hw*1.2,gy]},eb:{L:1,R:-1},kb:-face,flick:null,dy:0};
  const t=performance.now()/1000;
  if(seated&&!arms){P0.seated=1;P0.c=.22*H;P0.hand.L=[gx-hw*1.4,gy-.27*H];P0.hand.R=[gx+hw*1.4,gy-.27*H];
   // the bench under him
   const s0=P(x-1.2,y-.4,1.7),s1=P(x+1.2,y-.4,1.7),s2=P(x+1.2,y+.4,1.7),s3=P(x-1.2,y+.4,1.7);CX.fillStyle='#1e293b';CX.beginPath();[s0,s1,s2,s3].forEach((q,i)=>i?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1]));CX.fill();
   const bk=[P(x-1.2,y-.45,1.7),P(x+1.2,y-.45,1.7),P(x+1.2,y-.45,3.9),P(x-1.2,y-.45,3.9)];CX.fillStyle=shade(trim&&trim[0]=='#'&&trim.length==7?trim:'#334155',.45);CX.beginPath();bk.forEach((q,i)=>i?CX.lineTo(q[0],q[1]):CX.moveTo(q[0],q[1]));CX.fill();
   CX.fillStyle='#334155';const l0=P(x-1.1,y+.4,1.7),l1=P(x-1.1,y+.4,0),l2=P(x+1.1,y+.4,0);CX.fillRect(l0[0],l0[1],Math.max(1,S*.15),l1[1]-l0[1]);CX.fillRect(l2[0]-Math.max(1,S*.15),l0[1],Math.max(1,S*.15),l1[1]-l0[1])}
  else if(arms){const w=Math.sin(t*8+x)*.05;P0.hand.L=[gx-sw-.08*H,shY-.28*H+w*H];P0.hand.R=[gx+sw+.08*H,shY-.28*H-w*H];P0.eb.L=-1;P0.eb.R=1}
  else if(coach){// arms crossed, or pointing at the floor now and then
   if(Math.sin(t*.7+x)>.6){P0.hand[face>0?'R':'L']=[gx+face*.36*H,shY+.06*H];P0.hand[face>0?'L':'R']=[gx-face*.02*H,shY+.15*H]}else{P0.hand.L=[gx+.05*H,shY+.15*H];P0.hand.R=[gx-.05*H,shY+.13*H];P0.eb.L=-1;P0.eb.R=1}}
  else if(ref){P0.hand.L=[gx-sw-.02*H,shY+.3*H];P0.hand.R=[gx+sw+.02*H,shY+.3*H]}
  CX.fillStyle='rgba(0,0,0,.25)';CX.beginPath();CX.ellipse(gx,gy,.13*H,.045*H,0,0,7);CX.fill();
  fig3(o,P0);if(seated&&L.towel&&!arms){CX.fillStyle='#f8fafc';CX.fillRect(gx-sw*.9,shY-.01*H+P0.c,sw*.55,.12*H)}};
 drawFig=function(x,y,col,trim,seated,arms,ref){if(!m3On())return _df(x,y,col,trim,seated,arms,ref);try{
   if(typeof pvProj=='function'&&PROJ===pvProj&&typeof pvLocal=='function')return pvLocal(x,y,pvF(y)*HV.BIG,()=>own(x,y,col,trim,seated,arms,ref));return own(x,y,col,trim,seated,arms,ref)}catch(err){return _df(x,y,col,trim,seated,arms,ref)}}}
