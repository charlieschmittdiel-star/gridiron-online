'use strict';
// Sideline benches (football): the far sideline gets a real team area between the field and the crowd: turf, a padded
// wall, the coaching-box line and a bench for each team. Players sit on the bench or stand along the sideline, the head
// coach paces the box and the TV camera rolls along the edge of the field, instead of everyone standing in the front
// rows of the crowd. The scrolling ribbon board (stadium upgrades) moves onto the new wall, so it no longer runs across
// the stadium video boards. Needs "Living crowd and sidelines" on. Loaded after vis2.js and field2.js; it wraps
// vSideline and vFig, so the original code stays untouched.
{const add=[['Presentation','bench','Sideline benches','A real sideline between the field and the crowd: a padded wall, team benches, players sitting and standing on the sideline and coaches in the box, instead of standing in the stands. Needs Living crowd and sidelines.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)});
 try{const c=typeof FCATS!='undefined'&&FCATS.find(c=>c[0]=='look');if(c&&!c[2].split(' ').includes('bench'))c[2]+=' bench'}catch(e){}}
// screen rows (the field's far sideline is at TOP): the wall runs from BCH.wt to BCH.wb, the sideline turf from there to the field
const BCH={wt:TOP-30,wb:TOP-21,by:-2.75};
function bchOn(){return typeof feat=='function'&&feat('bench')&&feat('crowd2')}
// who stands where: [team, first yard line, last yard line] (the same team areas as before, now on the sideline)
function bchBuild(){const r=vSeed(23),a=[];
 [['U',33,57],['C',63,87]].forEach(([t,x0,x1])=>{
  for(let i=0;i<7;i++)a.push({t,k:'sit',x:x0+1.6+i*(x1-x0-3.2)/6+(r()-.5)*.9,y:-2.42,ph:r()*7,hel:r()<.3,sk:VSKIN[r()*5|0]});
  for(let i=0;i<7;i++)a.push({t,k:'pl',x:x0+r()*(x1-x0),y:-1.35-r()*.75,ph:r()*7,hel:r()<.55,sk:VSKIN[r()*5|0]});
  a.push({t,k:'co',x:(x0+x1)/2,y:-.95,ph:r()*7,bx:(x0+x1)/2,sk:VSKIN[r()*5|0]})});
 a.push({t:'',k:'cam',x:60,y:-.45,ph:0,sk:VSKIN[1]});a.sort((p,q)=>p.y-q.y);a.bch=1;return a}
// the ground: turf, wall (with the ribbon board), coaching-box line, benches
function bchGround(){const wt=BCH.wt,wb=BCH.wb,hm=typeof vHome=='function'?vHome():'U',HT=TEAM[hm]||{j:'#1e3a8a'};
 X.fillStyle='#1b6227';X.fillRect(0,wb,W,TOP-1-wb);
 X.fillStyle='#ffffff10';for(let x=Math.floor(camC()-60);x<camC()+60;x+=10){if(((x/10)|0)%2)continue;const a=P2(x,-3),b=P2(x+5,-3);X.fillRect(a[0],wb,b[0]-a[0],TOP-1-wb)}
 // padded wall in the home team's color
 X.fillStyle='#0f172a';X.fillRect(0,wt,W,wb-wt);X.fillStyle=HT.j;for(let x=Math.floor((camC()-60)/6)*6;x<camC()+60;x+=6){const a=P2(x,-3.2),b=P2(x+4.6,-3.2);X.fillRect(a[0],wt+2,b[0]-a[0],wb-wt-4)}
 if(typeof fLv=='function'&&typeof fRibbon=='function'&&fLv()>=2)fRibbon(wt);
 X.fillStyle='#00000066';X.fillRect(0,wb,W,2);
 // the coaching-box line, 6 feet off the sideline, between the 25s... and a solid one at the team areas
 X.strokeStyle='#ffffffb0';X.lineWidth=1.5;X.setLineDash([5,5]);gline(20,-1.83,100,-1.83);X.setLineDash([]);
 X.strokeStyle='#fde68aa0';X.lineWidth=1;[[33,57],[63,87]].forEach(([a,b])=>{gline(a,-3.1,a,-1.83);gline(b,-3.1,b,-1.83)});
 // benches: a team-colored back, a gray seat, short legs (two sections per team)
 [['U',33,57],['C',63,87]].forEach(([t,x0,x1])=>{const T=TEAM[t]||{j:'#334155'},m=(x0+x1)/2;
  [[x0+1,m-.6],[m+.6,x1-1]].forEach(([a,b])=>{const l=P2(a,BCH.by),r=P2(b,BCH.by),y=l[1],w=r[0]-l[0];if(r[0]<-20||l[0]>W+20)return;
   X.fillStyle='#00000040';X.fillRect(l[0]+2,y-1,w,3);
   X.fillStyle='#374151';X.fillRect(l[0]+2,y-3,2,3);X.fillRect(r[0]-4,y-3,2,3);X.fillRect(l[0]+w/2,y-3,2,3);
   X.fillStyle=T.j;X.fillRect(l[0],y-10,w,4);X.fillStyle='#ffffff30';X.fillRect(l[0],y-10,w,1);
   X.fillStyle='#9ca3af';X.fillRect(l[0],y-5,w,2);X.fillStyle='#6b7280';X.fillRect(l[0],y-3,w,1)})})}
// a player sitting on the bench, facing the field; he stands up and cheers on a big play for his team
function bchSit(o,now,fig){const e=(XV.ex&&XV.ex[o.t])||0,oe=(XV.ex&&XV.ex[o.t=='U'?'C':'U'])||0;
 if(e>.28)return fig(Object.assign({},o,{k:'pl',y:o.y+.05}),now,Math.abs(Math.sin(now*8+o.ph))*5*e,e>.4);
 const sad=feat('side2')&&oe>.4&&e<.2,s=P2(o.x,o.y),u=1.55,x=Math.round(s[0]),y=Math.round(s[1]),T=TEAM[o.t]||{j:'#334155',h:'#111827',pt:'#cbd5e1',num:'#fff'},
  R_=(a,b,w,h,c)=>{X.fillStyle=c;X.fillRect(x+a*u,y+b*u,w*u,h*u)},bo=sad?.9:Math.max(0,Math.sin(now*1.2+o.ph))*.25;
 R_(-1.9,-.7,1.6,.7,'#111');R_(.3,-.7,1.6,.7,'#111');R_(-1.8,-2.9,1.4,2.2,T.pt);R_(.4,-2.9,1.4,2.2,T.pt);R_(-2.1,-3.9,4.2,1.2,T.pt);
 R_(-2,-8.5+bo,4,4.8,T.j);R_(-2.6,-8.5+bo,5.2,1.5,T.j);R_(-.5,-7.1+bo,1,1.6,T.num||'#fff');
 if(sad){R_(-2.9,-11+bo,1,3.4,T.j);R_(1.9,-11+bo,1,3.4,T.j)}else{R_(-2.9,-7.7+bo,1,3.6,T.j);R_(1.9,-7.7+bo,1,3.6,T.j);R_(-2.9,-4.4,1,.8,o.sk);R_(1.9,-4.4,1,.8,o.sk)}
 if(o.hel){R_(-1.4,-11.5+bo*1.4,2.8,3,T.h);R_(-1.2,-9.1+bo*1.4,2.4,.5,'#9ca3af')}else{R_(-1.1,-11.2+bo*1.4,2.2,2.7,o.sk);R_(-1.1,-11.4+bo*1.4,2.2,.8,'#2b1d14');R_(2.2,-1.5,2.2,1.5,T.h)}}
{const _vf=vFig;vFig=function(o,now,lift,arms){if(o&&o.k=='sit')return bchSit(o,now,_vf);return _vf(o,now,lift,arms)}}
{const _vs=vSideline;vSideline=function(now){try{if(bchOn()){if(!XV.sl||!XV.sl.bch)XV.sl=bchBuild();bchGround()}else if(XV.sl&&XV.sl.bch)XV.sl=null}catch(e){console.error(e)}return _vs(now)}}
// the excited crowd (jumping fans, the wave) is redrawn every frame: keep it above the wall, so its bottom rows don't
// spill onto the sideline or the edge of the field
{const _vc=vCrowd;vCrowd=function(...a){X.save();try{X.beginPath();X.rect(0,0,W,bchOn()?BCH.wt:TOP-12);X.clip();return _vc.apply(this,a)}finally{X.restore()}}}
