'use strict';
// Defensive assignments, everywhere: the "Show defensive assignments" overlay (tw.js) now
//  draws in the first-person and third-person cameras too (they paint the field with pcField, not drawField).
// Everything is drawn in field yards and projected per point, so it lines up in every camera.
// Shown before the snap only: it goes away when the ball is snapped.

daOn=function(){if(!feat('dshow')||!G||!P||!P.dp||G.poss=='U'||P.kr||P.kk)return false;
 if(!(G.phase=='pre'||G.phase=='motion'))return false;
 if(CAR()&&!(typeof myUnitOn=='function'&&myUnitOn()))return false;return true};

// one field point to the screen; null when it is behind the first-person camera
function ds2Pt(x,y){if(typeof PC!='undefined'&&PC.on&&PC.c){const v=pcCS(x,y,0);if(v[2]<PCN+.15)return null;return pcSP(v)}return P2(x,y)}
// a line through field points, broken where it goes behind the camera
function ds2Path(pts,close){let on=false,first=null,all=true;X.beginPath();pts.forEach(q=>{const s=ds2Pt(q[0],q[1]);if(!s){on=false;all=false;return}if(!first)first=s;on?X.lineTo(s[0],s[1]):X.moveTo(s[0],s[1]);on=true});if(close&&all&&first)X.closePath();return all}
function ds2Seg(a,b,n){const o=[];for(let i=0;i<=n;i++){const f=i/n;o.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}return o}

// each defender's job: from the play call before the snap, from his live state during the play
function ds2Job(p,i){const e=P.dp.p[i],O=P.off,d=G.dir,L=P.L;
 if(G.phase=='play'){if(p.spy)return{k:'s',z:p.zone,zr:p.zr||6};if(p.rush)return{k:'r',st:e&&e[3]=='st'};if(p.cover)return{k:'m',t:p.cover,n:O.indexOf(p.cover)};if(p.zone)return{k:'z',z:p.zone,zr:p.zr||6.5,deep:Math.abs(p.zone[0]-L)>=12};return null}
 if(!e)return null;if(e[2]=='z'&&e[3])return{k:'z',z:[L+d*e[3][0],e[3][1]],zr:e[4]||(Math.abs(e[3][0])>=12?10:6.5),deep:Math.abs(e[3][0])>=12};
 if(e[2]=='m'&&O[e[3]])return{k:'m',t:O[e[3]],n:e[3]};if(e[2]=='s')return{k:'s',z:[L+d*5,O[0].y],zr:6};if(e[2]=='r')return{k:'r',st:e[3]=='st'};return null}

daDraw=function(){const D=P.def,O=P.off,d=G.dir,mine=daMine(),only=OPT.dassign=='mine',t=performance.now()/1000,live=G.phase=='play',q=O[0];
 // during the play everything is a bit lighter so the players stay easy to see
 const fade=live?Math.max(.35,1-Math.max(0,P.t-2.5)*.25):1;
 X.save();X.lineCap='round';X.lineJoin='round';
 D.forEach((p,i)=>{if(only&&p!==mine)return;const j=ds2Job(p,i);if(!j)return;const me=p===mine;X.globalAlpha=(me?1:.6)*fade;
  if(j.k=='z'||j.k=='s'){const ring=[];for(let k=0;k<=28;k++){const a=k/28*Math.PI*2;ring.push([j.z[0]+Math.cos(a)*j.zr,j.z[1]+Math.sin(a)*j.zr])}
   const spy=j.k=='s';X.fillStyle=spy?'rgba(192,132,252,.14)':j.deep?'rgba(96,165,250,.16)':'rgba(250,204,21,.14)';X.strokeStyle=spy?'#c084fc':j.deep?'#93c5fd':'#fde047';X.lineWidth=me?2.4:1.4;X.setLineDash(me?[]:[6,5]);
   if(ds2Path(ring,true))X.fill();X.stroke();X.setLineDash([]);ds2Path(ds2Seg([p.x,p.y],j.z,10));X.stroke()}
  else if(j.k=='m'){const r=j.t;X.strokeStyle='#facc15';X.lineWidth=me?2.6:1.6;X.setLineDash([3,5]);X.lineDashOffset=-t*20;ds2Path(ds2Seg([p.x,p.y],[r.x,r.y],12));X.stroke();X.setLineDash([]);
   const ring=[];for(let k=0;k<=20;k++){const a=k/20*Math.PI*2;ring.push([r.x+Math.cos(a)*1.3,r.y+Math.sin(a)*1.3])}ds2Path(ring,true);X.stroke()}
  else if(j.k=='r'){// curved arrow toward the quarterback, stopping short of him; stunts loop to the inside first
   const tx=q.x,ty=q.y,mx=j.st&&!live?[p.x-d*1.2,p.y+(p.y<26.5?2.5:-2.5)]:[(p.x+tx)/2,(p.y+ty)/2],pts=[];
   for(let k=0;k<=14;k++){const f=k/14*.7,a=(1-f)*(1-f),b=2*(1-f)*f,c=f*f;pts.push([a*p.x+b*mx[0]+c*tx,a*p.y+b*mx[1]+c*ty])}
   X.strokeStyle='#f87171';X.fillStyle='#f87171';X.lineWidth=me?3:1.8;ds2Path(pts);X.stroke();
   const e=pts[pts.length-1],e0=pts[pts.length-2],an=Math.atan2(e[1]-e0[1],e[0]-e0[0]),h=1.1,w1=[e[0]-Math.cos(an-.5)*h,e[1]-Math.sin(an-.5)*h],w2=[e[0]-Math.cos(an+.5)*h,e[1]-Math.sin(an+.5)*h];
   const s0=ds2Pt(e[0],e[1]),s1=ds2Pt(w1[0],w1[1]),s2=ds2Pt(w2[0],w2[1]);if(s0&&s1&&s2){X.beginPath();X.moveTo(s0[0],s0[1]);X.lineTo(s1[0],s1[1]);X.lineTo(s2[0],s2[1]);X.closePath();X.fill()}}});
 // your player's job: under him on the field, or pinned at the top of the screen when the camera is his eyes
 if(mine){const j=ds2Job(mine,D.indexOf(mine));if(j){const job=j.k=='z'?(j.deep?'Deep zone':'Zone'):j.k=='m'?`Man on ${j.n!=null&&typeof PO!='undefined'?PO[j.n]+' '+j.n:'his receiver'}`:j.k=='s'?'QB spy':j.st?'Rush (stunt)':'Rush the QB';
  const firstP=typeof PC!='undefined'&&PC.on&&typeof pcView=='function'&&pcView()=='1',s=firstP?null:ds2Pt(mine.x,mine.y);
  X.globalAlpha=fade;X.font='bold 11px sans-serif';X.textAlign='center';const w=X.measureText(job).width+12,cx=s?s[0]:W/2,cy=s?s[1]+10:TOP+44;
  X.fillStyle='#0b1410dd';X.fillRect(cx-w/2,cy,w,16);X.fillStyle='#ffd84d';X.fillText(job,cx,cy+12)}}
 X.restore()};

// the first- and third-person cameras paint the field with pcField: draw the assignments there too
// the settings text mentions it works in every camera
{const f=FEATS.find(f=>f[1]=='dshow');if(f)f[3]='Each defender\'s job is drawn on the field before the snap: zones, man coverage lines, rush and spy arrows. Works in every camera. Choose all defenders or only yours.'}
if(typeof pcField=='function'){const _pf=pcField;pcField=function(...a){const r=_pf.apply(this,a);try{if(daOn())daDraw()}catch(e){}return r}}
