'use strict';
// Where the streets of Gridiron City run: just the lists. roads.js turns them into real streets (corners, bends, lights,
// signs), drivers.js drives on them, and city.js lays out the blocks between them. Load this before roads.js.
//  - GC_RD: the streets as straight lines (the blocks are laid out with these), GC_X: where they cross
//  - GC_DEF and GC_XD: the same streets and crossings as roads.js gets them. The corners at the edge of the city are round
//    there, and the country roads bend
// This is Gridiron City. Every other city comes out of cityplan.js (CT.on) and takes its place in the same lists.
const GC_CT=typeof CT!='undefined'&&CT.on?CT:null;   // the city we're in, if it isn't the old one
const GC_AX=GC_CT?GC_CT.X:[700,1180,1655,2130,2605,3078,3551,4025,4500,4975,5450,5925,6450,6975,7500,8030,8640,9250,9860,10470],GC_SY=GC_CT?GC_CT.Y:[4440,4890,5340,5790,6240,6690,7140,7590];
const GC_HW=45,GC_SW=22,GC_IN=67;                    // half a road, a sidewalk, both
const GC_BR=GC_CT?GC_CT.BR:[{x:2605,y0:2705,y1:4365,h:104},{x:4025,y0:2705,y1:4365,h:120,big:1}];      // the bridges
// roads: [x0, y0, x1, y1, name, country road (no sidewalks)]
const GC_RD=GC_CT?GC_CT.RD:(()=>{const L=[],V=(x,y0,y1,n,c)=>L.push([x,y0,x,y1,n,c?1:0]),H=(y,x0,x1,n,c)=>L.push([x0,y,x1,y,n,c?1:0]);
 V(700,4440,7590,'Harbor Road');V(700,7590,10500,'Ring Road West',1);V(1180,4440,7590,'Dock Street');V(1655,4440,7590,'Anchor Avenue');V(2130,4440,7590,'Mason Avenue');
 V(2605,2640,7590,'East Avenue');V(3078,4440,7590,'Union Avenue');V(3551,4440,7590,'1st Avenue');V(4025,2640,7590,'Far East Avenue');V(4500,4440,7590,'Park Avenue');V(4500,7590,10500,'Cedar Road',1);
 V(4975,4440,5340,'Broadway');V(4975,6240,7590,'Broadway');V(5450,4440,7590,'Liberty Avenue');V(5925,4440,7590,'Grand Avenue');V(6450,4440,7590,'Stadium Way');V(6975,4440,5340,'Champions Avenue');V(6975,6240,7590,'Champions Avenue');
 V(7500,4440,7590,'Terminal Avenue');V(7500,7590,8110,'Airport Loop',1);V(8640,7590,8110,'Airport Loop',1);V(8030,4440,7590,'Bayshore Avenue');V(8640,4440,7590,'Maple Avenue');V(8640,900,4440,'Summit Road',1);V(9250,4440,7590,'Birch Avenue');V(9860,4440,7590,'Willow Avenue');
 V(10470,4440,7590,'Heights Avenue');V(10470,900,4440,'Summit Road',1);V(12400,2900,10500,'Ring Road East',1);
 H(4440,700,10470,'Bayfront Drive');H(4890,700,10470,'2nd Street');H(5340,700,10470,'3rd Street');H(5790,700,4500,'Center Street');H(5790,5450,6450,'Center Street');H(5790,7500,10470,'Center Street');H(6240,700,10470,'Main Street');H(6240,10470,14000,'Route 66',1);
 H(6690,700,10470,'6th Street');H(7140,700,10470,'7th Street');H(7590,700,10470,'South Street');H(8110,7500,8640,'Airport Loop',1);H(10500,700,12400,'Ring Road South',1);H(900,8640,10470,'Summit Road',1);H(2900,10470,12400,'Canyon Road',1);return L})();
// where they cross, and which ways out there are
const GC_X=GC_CT?GC_CT.XX:(()=>{const L=[];GC_RD.forEach(v=>{if(v[0]!=v[2])return;GC_RD.forEach(h=>{if(h[1]!=h[3]||h[1]<v[1]||h[1]>v[3]||v[0]<h[0]||v[0]>h[2])return;const x=v[0],y=h[1];let c=L.find(q=>q.x==x&&q.y==y);if(!c)L.push(c={x,y,n:0,s:0,e:0,w:0});if(y>v[1])c.n=1;if(y<v[3])c.s=1;if(x>h[0])c.w=1;if(x<h[2])c.e=1})});
 const h9=L.find(q=>q.x==8030&&q.y==4440);if(h9)h9.n=1;L.forEach((c,i)=>{const arms=c.n+c.s+c.e+c.w,city=c.x<8100&&c.y>4400&&c.y<7600&&c.x>650;c.k=arms<3?'':city&&arms>2||c.y==6240?'light':'stop';c.o=((c.x/475|0)*2.25+(c.y/450|0)*3.1)%18});return L})();
// ---------- the same streets the way roads.js wants them ----------
// a road through corners: W = [[x, y, radius of the bend there], ...]. B = for every leg the places it swings to one side:
// [how far along the leg, how far to the right (negative = left)]. Two equal ones in a row make a straight stretch
function gcWay(W,B){const P=[],n=W.length;for(let i=1;i<n;i++){const a=W[i-1],b=W[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],t0=i>1?a[2]||0:0,t1=l-(i<n-1?b[2]||0:0),at=(t,o)=>[a[0]+u[0]*t-u[1]*(o||0),a[1]+u[1]*t+u[0]*(o||0)],q=B&&B[i-1];
  if(q&&q.length){const f=rdMono([[t0,0],...q,[t1,0]]);for(let t=t0;t<t1-6;t+=14)P.push(at(t,f(t)))}else P.push(at(t0));P.push(at(t1));
  if(i<n-1&&b[2]){const c=W[i+1],m=Math.hypot(c[0]-b[0],c[1]-b[1]),v=[(c[0]-b[0])/m,(c[1]-b[1])/m],r=b[2],o=[b[0]-u[0]*r+v[0]*r,b[1]-u[1]*r+v[1]*r],k=Math.max(8,Math.round(r/9));for(let j=1;j<k;j++){const z=j/k*Math.PI/2;P.push([o[0]+u[0]*r*Math.sin(z)-v[0]*r*Math.cos(z),o[1]+u[1]*r*Math.sin(z)-v[1]*r*Math.cos(z)])}}}return P}
// ct: a street of the city · c: a country road (no sidewalk, a dirt shoulder) · nm: its name where it has more than one
const GC_DEF=GC_CT?GC_CT.DEF.map(d=>({k:d.k,n:d.n,hw:GC_HW,mph:d.mph,q:()=>gcWay(d.W,d.B),ct:1,c:d.c?1:0,nm:d.nm})):(()=>{const L=[],ab=n=>n.replace('Avenue','Ave').replace('Street','St').replace('Road','Rd').replace('Drive','Dr'),add=(k,n,mph,W,o,B)=>L.push(Object.assign({k,n,hw:GC_HW,mph,q:()=>gcWay(W,B),ct:1},o||{}));
 // round the edge of the city: the corners are one long bend instead of two streets that stop
 add('bay','Bayfront Dr',45,[[700,7590],[700,4440,72],[10470,4440]],{nm:(x,y)=>x<760&&y>4500?'Harbor Rd':'Bayfront Dr'});
 add('sth','South St',45,[[700,7590],[10470,7590,72],[10470,4440]],{nm:(x,y)=>x>10400&&y<7530?'Heights Ave':'South St'});
 add('ring','Ring Rd',55,[[700,7590],[700,10500,170],[12400,10500,170],[12400,2900,170],[10470,2900]],{c:1,nm:(x,y)=>y<3000?'Canyon Rd':'Ring Rd'},[
  [[190,0],[760,95],[1400,-100],[2050,80],[2600,0]],
  [[330,0],[900,-90],[1750,100],[2700,-70],[3560,0],[4060,0],[5000,110],[6100,-95],[7300,105],[8500,-80],[9700,90],[10700,-40],[11300,0]],
  [[330,0],[760,25],[1380,92],[2000,25],[3000,-100],[3850,0],[4640,0],[5400,105],[6200,-105],[6950,55],[7300,0]],
  [[250,0],[560,80],[1150,-95],[1720,0]]]);
 add('summit','Summit Rd',55,[[8640,4440],[8640,900,160],[10470,900,160],[10470,4440]],{c:1},[[[210,0],[800,100],[1500,-110],[2200,120],[2900,-60],[3300,0]],[[250,0],[620,60],[1100,110],[1580,0]],[[250,0],[620,-85],[1200,60],[1720,0],[2220,0],[2830,-90],[3330,0]]]);
 add('cedar','Cedar Rd',55,[[4500,7590],[4500,10500]],{c:1},[[[220,0],[900,110],[1700,-110],[2330,50],[2710,0]]]);
 add('loop','Airport Loop',35,[[7500,7590],[7500,8110,100],[8640,8110,100],[8640,7590]],{c:1});
 add('r66','Route 66',55,[[10470,6240],[14090,6240]],{c:1});
 add('coast','Coast Hwy 9',45,[[8030,4200],[8030,4440]],{c:1});             // from the end of the highway to the crossing
 // the streets in between are straight
 GC_RD.forEach(([x0,y0,x1,y1,n,c])=>{if(c||x0==x1&&(x0==700||x0==2605||x0==4025||x0==10470)||y0==y1&&(y0==4440||y0==7590))return;add('g'+(x0==x1?'x'+x0:'y'+y0)+(x0==x1?y0:x0),ab(n),n=='Main Street'?45:35,[[x0,y0],[x1,y1]])});return L})();
// the crossings: lights downtown, stop signs in the suburbs. th: the road that has the right of way, the others stop
const GC_XD=GC_X.filter(c=>c.k).map(c=>{const o={x:c.x,y:c.y,o:c.o,ct:1,k:c.k=='light'?'light':'all'},{x,y}=c;
 if(GC_CT)return c.k=='stop'&&c.th?Object.assign(o,{k:'side',th:c.th}):o;
 if(x==700&&y<7500&&y!=6240&&y!=5340)Object.assign(o,{k:'side',th:'bay'});
 if(c.k=='stop'){if(y==4440&&x>8700&&x<10400)Object.assign(o,{k:'side',th:'bay'});else if((y==7590&&x>8700)||(x==10470&&y>4500))Object.assign(o,{k:'side',th:'sth'});else if(y==10500)Object.assign(o,{k:'side',th:'ring'});else if(y==2900)Object.assign(o,{k:'side',th:'summit'})}return o});
