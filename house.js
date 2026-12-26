'use strict';
// Your house (Neighborhood): go in the door of "Your place" and you're inside, walking around your own rooms.
// Design it (B, or the Design button): pick furniture and click where it goes, R turns it, click a piece to pick it up
// and move it, put it in storage or sell it for half. Paint each room's walls and lay new floors (free).
// Furniture you own stays yours: storage is shared by every house you have. Things in the house work, too: sit down,
// lie down, switch lamps, the TV and the music on and off, and the wardrobe is where your clothes, gear and cars are.
// While you're inside, the town outside waits. Nothing here changes ratings or games.
// Your save: R.hood.hs = {d:{house:{w:{room:color}, f:{room:floor}, it:[[item, x, y, turn, on]]}}, inv:{item:how many}}.
// The houses are in HSE (more can be added there; property.js does). Wraps hdEnter, hdStep, hdDraw, hdKeyHook
// and hdKeysTxt. Load it after brains.js, so it goes first.
{const add=[['Career','hoodHouse','Walk-in house','Go inside your place in the Neighborhood, walk around and design it: furniture, paint and floors. Off: the door opens the old wardrobe and garage page.']];
 if(typeof FEATS!='undefined')add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
const hsOn=()=>typeof feat!='function'||feat('hoodHouse');
const HC=44;                                          // one square of the floor plan, in map units
// ---------- floor plans ----------
// # wall, a capital letter = that room's floor, a small letter = a doorway in that room's floor, = the front door.
// rooms: names. it: the furniture a new house comes with. w / f: its paint and floors.
const HSE={starter:{n:'Your place',plan:[
 '################',
 '#BBBBB#KKKKKKKK#',
 '#BBBBB#KKKKKKKK#',
 '#BBBBB#KKKKKKKK#',
 '#BBBBB####kk####',
 '#BBBBBlLLLLLLLL#',
 '##tt###LLLLLLLL#',
 '#TTTTT#LLLLLLLL#',
 '#TTTTT#LLLLLLLL#',
 '#TTTTT#LLLLLLLL#',
 '##########==####'],rooms:{B:'Bedroom',K:'Kitchen',T:'Bathroom',L:'Living room'},
 w:{B:'#7f9bb5',K:'#e8dcc0',T:'#a8cfcf',L:'#d9c7a6'},f:{B:'carpetb',K:'tile',T:'tile',L:'oak'},
 it:[['bed',1,1,0],['night',2,1,0],['ward',4,1,0],['win',3,0,0],['fridge',7,1,0],['stove',8,1,0],['sink',9,1,0],['count',10,1,0],['chair',12,3,0],['table',13,2,0],['toilet',1,7,0],['bsink',5,7,0],['tub',1,9,0],
  ['sofa',7,8,2],['rug',7,6,0],['tv',8,5,0],['lamp',14,5,0],['plant',14,9,0],['poster',12,4,0]]}};
// ---------- paint and floors (free) ----------
const HS_PAINT=['#f3efe6','#e8dcc0','#d9c7a6','#d6a77a','#c96f5a','#9b3b3b','#e7b7c3','#8d6aa8','#7f9bb5','#2f4f7a','#a8cfcf','#4f8f8a','#9dbf8a','#4a6b45','#8a8f98','#33373f'];
const HS_FLOOR={oak:['Oak','#b98a56'],walnut:['Walnut','#6f4a2f'],pine:['Pale pine','#dcbf8f'],tile:['White tile','#e6e8ea'],check:['Checkerboard','#3a3d44'],slate:['Slate','#6c7680'],marble:['Marble','#eceae6'],
 carpet:['Beige carpet','#cbbfa6'],carpetb:['Blue carpet','#5f7fa3'],carpetr:['Red carpet','#9a4646'],turf:['Turf','#3f9a45'],court:['Hardwood court','#d2934f']};
// ---------- furniture ----------
const hsR=(g,c,x,y,w,h,r)=>{g.fillStyle=c;if(r){hdRR(g,x,y,w,h,Math.min(r,w/2,h/2));g.fill()}else g.fillRect(x,y,w,h)};
const hsO=(g,c,x,y,r,r2)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,r2||r,0,0,7);g.fill()};
const hsSeat=(g,w,h,c,c2)=>{const x=-w/2+2,y=-h/2+3,W_=w-4,H_=h-6,n=Math.max(1,Math.round(w/HC));hsR(g,c2,x,y,W_,H_,8);hsR(g,c,x+7,y+11,W_-14,H_-13,5);
 g.fillStyle='#00000022';for(let i=1;i<n;i++)g.fillRect(x+7+(W_-14)*i/n-1,y+12,2,H_-15);hsR(g,'#ffffff22',x+4,y+2,W_-8,4,2)};
const hsBed=(g,w,h,c)=>{hsR(g,'#5b3a1e',-w/2+2,-h/2+1,w-4,h-3,5);hsR(g,'#f8fafc',-w/2+5,-h/2+7,w-10,h-12,5);const n=w>HC*1.5?2:1,pw=(w-16)/n;for(let i=0;i<n;i++)hsR(g,'#dfe6ee',-w/2+8+i*pw+1,-h/2+10,pw-4,16,6);
 hsR(g,c,-w/2+5,-h/2+32,w-10,h-37,5);hsR(g,'#ffffff30',-w/2+5,-h/2+32,w-10,7,3)};
const hsBox=(g,w,h,c,p)=>{p=p||2;hsR(g,'#0000002e',-w/2+p+2,-h/2+p+3,w-p*2,h-p*2,4);hsR(g,c,-w/2+p,-h/2+p,w-p*2,h-p*2,4);hsR(g,'#ffffff1c',-w/2+p+3,-h/2+p+3,w-p*2-6,4,2)};
const hsTeam=i=>{try{return teamCol(0)[i||0]||'#1d4ed8'}catch(e){return'#1d4ed8'}};
// item: [name, group, squares wide, squares deep, price, kind, picture, what E does]
// kinds: f = solid, n = you can walk past it, r = rug (goes under things), w = hangs on a wall
// pictures are drawn from above, facing down, around the middle: (context, width, depth, on, time)
const HS_IT={
 sofa:['Sofa','Living',3,1,.004,'f',(g,w,h)=>hsSeat(g,w,h,'#4f7ba6','#3b5f83'),'sit'],
 love:['Loveseat','Living',2,1,.003,'f',(g,w,h)=>hsSeat(g,w,h,'#b46a55','#8d4d3b'),'sit'],
 leather:['Leather sofa','Living',3,1,.018,'f',(g,w,h)=>hsSeat(g,w,h,'#5a3825','#3d2517'),'sit'],
 arm:['Armchair','Living',1,1,.002,'f',(g,w,h)=>hsSeat(g,w,h,'#6f8f5f','#526d45'),'sit'],
 coffee:['Coffee table','Living',2,1,.002,'f',(g,w,h)=>{hsBox(g,w,h,'#8b5a2b',6);hsR(g,'#f8fafc',-14,-6,15,11,1);hsO(g,'#dc2626',14,1,4)}],
 tv:['TV and stand','Living',2,1,.006,'f',(g,w,h,on,t)=>{hsBox(g,w,h,'#4a3524',4);hsR(g,'#0b0f17',-w/2+10,-h/2+6,w-20,20,2);hsR(g,on?`hsl(${(t*60)%360},70%,55%)`:'#1f2937',-w/2+13,-h/2+9,w-26,14);if(on)hsR(g,'#ffffff55',-w/2+13+((t*30)%(w-40)),-h/2+12,12,6)},'on'],
 shelf:['Bookshelf','Living',2,1,.003,'f',(g,w,h)=>{hsBox(g,w,h,'#6b4423',3);['#dc2626','#2563eb','#16a34a','#f59e0b','#7c3aed','#0f766e','#e5e7eb','#be185d','#334155'].forEach((c,i)=>hsR(g,c,-w/2+8+i*8,-h/2+9+(i%3),6,22-(i%3)*2))},'Your playbook is in here somewhere. So is a cookbook you have never opened.'],
 fire:['Fireplace','Living',2,1,.022,'f',(g,w,h,on,t)=>{hsBox(g,w,h,'#7a7f87',2);hsR(g,'#16181d',-w/2+16,-h/2+8,w-32,h-16,4);if(on)for(let i=0;i<5;i++){const s=8+3*Math.sin(t*9+i*2);hsO(g,i%2?'#f97316':'#facc15',-w/2+26+i*9,2,5,s*.8)}else hsR(g,'#5b3a1e',-16,2,32,6,3)},'on'],
 bed:['Single bed','Bedroom',1,2,.002,'f',(g,w,h)=>hsBed(g,w,h,'#4f7ba6'),'lie'],
 dbed:['Double bed','Bedroom',2,2,.006,'f',(g,w,h)=>hsBed(g,w,h,'#8d6aa8'),'lie'],
 kbed:['King bed','Bedroom',3,3,.03,'f',(g,w,h)=>{hsBed(g,w,h,'#7f1d1d');hsR(g,'#facc15',-w/2+5,-h/2+39,w-10,3)},'lie'],
 night:['Nightstand','Bedroom',1,1,.001,'f',(g,w,h,on)=>{hsBox(g,w,h,'#7a5230',7);if(on)hsO(g,'#fde68a55',0,0,30);hsO(g,on?'#fef3c7':'#d6c9a3',0,0,8)},'on'],
 ward:['Wardrobe','Bedroom',2,1,.003,'f',(g,w,h)=>{hsBox(g,w,h,'#8a5a34',2);g.fillStyle='#00000044';g.fillRect(-1,-h/2+4,2,h-8);hsO(g,'#facc15',-6,8,2.4);hsO(g,'#facc15',6,8,2.4)},'closet'],
 dress:['Dresser','Bedroom',2,1,.002,'f',(g,w,h)=>{hsBox(g,w,h,'#a47148',3);g.fillStyle='#00000030';g.fillRect(-w/2+6,-2,w-12,2);g.fillRect(-1,-h/2+6,2,h-12);hsO(g,'#e0f2fe',0,-10,11,5)},'closet'],
 desk:['Desk and computer','Bedroom',2,1,.006,'f',(g,w,h,on,t)=>{hsBox(g,w,h,'#9a6b3f',3);hsR(g,'#111827',-20,-h/2+6,34,12,2);hsR(g,on?`hsl(${200+30*Math.sin(t*2)},80%,60%)`:'#334155',-18,-h/2+8,30,8);hsR(g,'#e5e7eb',-16,6,26,8,2);hsO(g,'#e5e7eb',20,10,4,5)},'on'],
 fridge:['Fridge','Kitchen',1,1,.003,'f',(g,w,h)=>{hsBox(g,w,h,'#dfe4ea',2);g.fillStyle='#94a3b8';g.fillRect(-w/2+4,2,w-8,2);g.fillRect(8,-10,3,9);g.fillRect(8,7,3,8)},'You grab a snack. Somebody ate the good yogurt. It was you.'],
 stove:['Stove','Kitchen',1,1,.002,'f',(g,w,h,on)=>{hsBox(g,w,h,'#c7ccd3',2);[[-9,-9],[9,-9],[-9,7],[9,7]].forEach(([x,y],i)=>{hsO(g,'#1f2937',x,y,6.5);if(on&&i<2)hsO(g,'#f97316',x,y,4)})},'on'],
 sink:['Kitchen sink','Kitchen',1,1,.002,'f',(g,w,h)=>{hsBox(g,w,h,'#e2ddd0',1);hsR(g,'#94a3b8',-14,-10,28,24,5);hsR(g,'#64748b',-11,-7,22,18,4);hsR(g,'#e5e7eb',-2,-16,4,12,2)},'You wash your hands. Champions have clean hands.'],
 count:['Counter','Kitchen',1,1,.001,'f',(g,w,h)=>{hsBox(g,w,h,'#e2ddd0',1);hsR(g,'#c9a36b',-12,-8,22,16,3)}],
 isle:['Kitchen island','Kitchen',3,1,.012,'f',(g,w,h)=>{hsBox(g,w,h,'#eceae6',1);hsO(g,'#8b5a2b',0,0,14,9);hsO(g,'#dc2626',-4,-1,4);hsO(g,'#facc15',5,1,4);hsO(g,'#16a34a',0,3,4)},'Fresh fruit. You take the banana.'],
 table:['Dining table','Kitchen',2,2,.003,'f',(g,w,h)=>{hsBox(g,w,h,'#9a6b3f',5);[[-18,-18],[18,-18],[-18,18],[18,18]].forEach(([x,y])=>{hsO(g,'#f8fafc',x,y,9);hsO(g,'#e2e8f0',x,y,5)});hsO(g,'#16a34a',0,0,7)}],
 chair:['Chair','Kitchen',1,1,.001,'f',(g,w,h)=>{hsR(g,'#7a5230',-12,-14,24,6,3);hsR(g,'#a47148',-11,-9,22,21,4)},'sit'],
 toilet:['Toilet','Bathroom',1,1,.001,'f',(g,w,h)=>{hsR(g,'#e5e7eb',-13,-19,26,10,3);hsO(g,'#f8fafc',0,4,11,14);hsO(g,'#bae6fd',0,5,7,9)},'Flush.'],
 bsink:['Bathroom sink','Bathroom',1,1,.001,'f',(g,w,h)=>{hsBox(g,w,h,'#f1f5f9',5);hsO(g,'#bae6fd',0,3,11,9);hsR(g,'#94a3b8',-2,-14,4,10,2)},'You check your teeth. Looking good.'],
 tub:['Bathtub','Bathroom',2,1,.003,'f',(g,w,h)=>{hsR(g,'#f8fafc',-w/2+3,-h/2+3,w-6,h-6,14);hsR(g,'#7dd3fc',-w/2+9,-h/2+9,w-18,h-18,10);hsO(g,'#ffffffaa',-10,0,6,4);hsO(g,'#ffffffaa',4,5,5,3);hsR(g,'#94a3b8',w/2-10,-4,8,8,2)},'lie'],
 shower:['Glass shower','Bathroom',1,1,.004,'f',(g,w,h,on,t)=>{hsR(g,'#cbd5e1',-w/2+2,-h/2+2,w-4,h-4,4);hsR(g,'#e0f2fe99',-w/2+5,-h/2+5,w-10,h-10,3);hsO(g,'#64748b',0,-10,6);if(on){g.fillStyle='#38bdf8';for(let i=0;i<8;i++)g.fillRect(-13+i*3.6,-6+((t*60+i*13)%22),1.6,6)}},'on'],
 hottub:['Hot tub','Bathroom',2,2,.045,'f',(g,w,h,on,t)=>{hsR(g,'#6b4423',-w/2+2,-h/2+2,w-4,h-4,14);hsR(g,'#22a6d8',-w/2+9,-h/2+9,w-18,h-18,12);for(let i=0;i<9;i++)hsO(g,'#ffffff88',Math.sin(i*2.3+t)*24,Math.cos(i*3.1+t*1.3)*24,2+i%3)},'lie'],
 arcade:['Arcade cabinet','Fun',1,1,.012,'f',(g,w,h,on,t)=>{hsBox(g,w,h,'#4c1d95',4);hsR(g,on?`hsl(${(t*140)%360},80%,60%)`:'#22d3ee',-12,-12,24,15,2);hsR(g,'#111827',-12,6,24,9,2);hsO(g,'#dc2626',-5,10,2.6);hsO(g,'#facc15',4,10,2.6)},'on'],
 pool:['Pool table','Fun',3,2,.02,'f',(g,w,h)=>{hsBox(g,w,h,'#5b3a1e',3);hsR(g,'#15803d',-w/2+11,-h/2+11,w-22,h-22,2);[[-1,-1],[0,-1],[1,-1],[-1,1],[0,1],[1,1]].forEach(([a,b])=>hsO(g,'#0b0f17',a*(w/2-11),b*(h/2-11),5));hsO(g,'#f8fafc',-28,0,3.4);['#facc15','#dc2626','#2563eb','#7c3aed','#f97316','#111827'].forEach((c,i)=>hsO(g,c,20+(i>0?6:0)+(i>2?6:0),[0,-4,4,-8,0,8][i],3.4))},'You sink the 8-ball. Nobody saw it, but it counts.'],
 tread:['Treadmill','Fun',1,2,.008,'f',(g,w,h,on,t)=>{hsBox(g,w,h,'#374151',5);hsR(g,'#111827',-12,-20,24,54,2);g.fillStyle='#4b5563';for(let i=0;i<5;i++)g.fillRect(-12,-20+((on?t*70:0)+i*11)%52,24,2);hsR(g,on?'#22c55e':'#64748b',-14,-h/2+7,28,8,2)},'on'],
 bench:['Weight bench','Fun',1,2,.006,'f',(g,w,h)=>{hsR(g,'#1f2937',-9,-24,18,58,5);hsR(g,'#9ca3af',-21,-22,42,4,2);hsR(g,'#dc2626',-21,-30,6,20,2);hsR(g,'#dc2626',15,-30,6,20,2)},'Ten reps. Fine, eight.'],
 piano:['Grand piano','Fun',2,2,.06,'f',(g,w,h)=>{g.fillStyle='#0b0f17';g.beginPath();g.moveTo(-38,36);g.lineTo(38,36);g.lineTo(38,8);g.bezierCurveTo(38,-20,8,-12,2,-36);g.bezierCurveTo(-8,-44,-38,-40,-38,-24);g.fill();hsR(g,'#f8fafc',-34,26,68,8);g.fillStyle='#0b0f17';for(let i=0;i<13;i++)g.fillRect(-32+i*5.2,26,2.4,5)},'You play the one song you know. It is still that one.'],
 stereo:['Stereo','Fun',1,1,.004,'f',(g,w,h,on,t)=>{hsBox(g,w,h,'#1f2937',4);const k=on?1+.12*Math.sin(t*14):1;hsO(g,'#64748b',-8,2,7*k);hsO(g,'#64748b',8,2,7*k);hsO(g,'#111827',-8,2,3);hsO(g,'#111827',8,2,3);hsR(g,on?'#22d3ee':'#475569',-10,-14,20,5,1);if(on){g.fillStyle='#fde047';g.font='14px sans-serif';g.textAlign='center';g.fillText('♪',10*Math.sin(t*3),-20-((t*14)%14))}},'on'],
 fish:['Aquarium','Fun',2,1,.014,'f',(g,w,h,on,t)=>{hsBox(g,w,h,'#0f172a',3);hsR(g,'#0ea5e9',-w/2+7,-h/2+7,w-14,h-14,3);['#f97316','#facc15','#f472b6'].forEach((c,i)=>{const x=Math.sin(t*(.5+i*.2)+i*2)*28,y=-7+i*7;hsO(g,c,x,y,5,3)});hsR(g,'#16a34a',-26,2,3,11,1);hsR(g,'#16a34a',22,-2,3,14,1)},'The orange one is named after your quarterback.'],
 troph:['Trophy case','Fun',2,1,.01,'f',(g,w,h)=>{hsBox(g,w,h,'#5b3a1e',2);hsR(g,'#bfdbfe66',-w/2+6,-h/2+6,w-12,h-12,2);[-24,-8,8,24].forEach((x,i)=>{hsO(g,i%2?'#e5e7eb':'#facc15',x,-3,5);hsR(g,i%2?'#cbd5e1':'#ca8a04',x-3,2,6,8,1)})},'Room for a few more. That is the plan.'],
 lamp:['Floor lamp','Decor',1,1,.001,'n',(g,w,h,on)=>{if(on){hsO(g,'#fde68a30',0,0,62);hsO(g,'#fde68a40',0,0,36)}hsO(g,'#374151',0,0,6);hsO(g,on?'#fef3c7':'#cbbf9f',0,0,12);hsO(g,'#ffffff66',-3,-3,4)},'on'],
 plant:['Potted plant','Decor',1,1,.001,'f',(g,w,h)=>{hsO(g,'#9a3412',0,3,11);for(let i=0;i<7;i++){const a=i*.9;hsO(g,i%2?'#2f8f3a':'#3fae4c',Math.cos(a)*9,Math.sin(a)*9,7)}hsO(g,'#56c264',0,0,5)},'You water it. It is plastic. You will never tell anyone.'],
 palm:['Indoor palm','Decor',1,1,.003,'f',(g,w,h)=>{hsO(g,'#e5e7eb',0,0,10);g.strokeStyle='#2f8f3a';g.lineWidth=6;g.lineCap='round';for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(Math.cos(a)*14,Math.sin(a)*14-5,Math.cos(a)*22,Math.sin(a)*22);g.stroke()}g.lineCap='butt'}],
 statue:['Statue of you','Decor',1,1,.05,'f',(g,w,h)=>{hsR(g,'#9ca3af',-15,-15,30,30,3);hsR(g,'#cbd5e1',-12,-12,24,24,3);g.save();g.rotate(Math.PI/2);g.scale(.8,.8);hdPerson(g,0,0,0,0,{shirt:'#ca8a04',skin:'#eab308',hair:'#a16207',pants:'#a16207'});g.restore()},'Tasteful.'],
 rug:['Area rug','Rugs',4,3,.002,'r',(g,w,h)=>{hsR(g,'#9a4646',-w/2+4,-h/2+4,w-8,h-8,4);g.strokeStyle='#f1e5bd';g.lineWidth=3;g.strokeRect(-w/2+12,-h/2+12,w-24,h-24);hsO(g,'#f1e5bd55',0,0,w*.22,h*.2)}],
 rugs:['Small rug','Rugs',2,2,.001,'r',(g,w,h)=>{hsR(g,'#4f8f8a',-w/2+4,-h/2+4,w-8,h-8,4);g.fillStyle='#ffffff30';for(let i=0;i<4;i++)g.fillRect(-w/2+4,-h/2+12+i*18,w-8,6)}],
 rugo:['Round rug','Rugs',3,3,.002,'r',(g,w,h)=>{['#e8dcc0','#c96f5a','#e8dcc0','#2f4f7a'].forEach((c,i)=>hsO(g,c,0,0,w/2-5-i*14))}],
 rugt:['Team rug','Rugs',3,2,.005,'r',(g,w,h)=>{hsR(g,hsTeam(0),-w/2+3,-h/2+3,w-6,h-6,6);g.strokeStyle=hsTeam(1);g.lineWidth=5;g.strokeRect(-w/2+10,-h/2+10,w-20,h-20);hsO(g,'#f8fafc',0,0,17);hsO(g,hsTeam(0),0,0,12)}],
 win:['Window','Walls',2,1,.001,'w',(g,w,h)=>{hsR(g,'#f8fafc',-w/2+8,-14,w-16,32,2);hsR(g,'#7dd3fc',-w/2+11,-11,w-22,26);hsR(g,'#ffffff88',-w/2+14,-9,10,20);hsR(g,'#f8fafc',-1.5,-12,3,28);hsR(g,'#e2e8f0',-w/2+5,16,w-10,4,1)}],
 poster:['Poster','Walls',1,1,.001,'w',(g,w,h)=>{hsR(g,'#111827',-13,-13,26,30,1);hsR(g,hsTeam(0),-11,-11,22,26);hsO(g,'#f8fafc',0,-2,5);hsR(g,'#f8fafc',-8,7,16,3)}],
 paint:['Painting','Walls',2,1,.006,'w',(g,w,h)=>{hsR(g,'#ca8a04',-34,-14,68,32,1);hsR(g,'#7dd3fc',-30,-10,60,24);hsR(g,'#4ea544',-30,5,60,9);hsO(g,'#facc15',16,-4,5);g.fillStyle='#64748b';g.beginPath();g.moveTo(-24,6);g.lineTo(-8,-8);g.lineTo(6,6);g.fill()}],
 mirror:['Mirror','Walls',1,1,.001,'w',(g,w,h)=>{hsO(g,'#ca8a04',0,2,12,16);hsO(g,'#dbeafe',0,2,9.5,13);hsR(g,'#ffffffaa',-5,-5,3,10)}],
 clock:['Clock','Walls',1,1,.001,'w',(g,w,h)=>{const d=new Date(),m=d.getMinutes()/60*Math.PI*2,k=(d.getHours()%12+d.getMinutes()/60)/12*Math.PI*2;hsO(g,'#111827',0,2,13);hsO(g,'#f8fafc',0,2,11);g.strokeStyle='#111827';g.lineWidth=2;g.beginPath();g.moveTo(Math.sin(k)*5,2-Math.cos(k)*5);g.lineTo(0,2);g.lineTo(Math.sin(m)*8,2-Math.cos(m)*8);g.stroke()}],
 flag:['Team flag','Walls',2,1,.002,'w',(g,w,h)=>{hsR(g,hsTeam(0),-32,-13,64,30);hsR(g,hsTeam(1),-32,-1,64,7);hsO(g,'#f8fafc',0,2,8)}],
 neon:['Neon sign','Walls',2,1,.008,'w',(g,w,h,on,t)=>{hsR(g,'#1f2937',-34,-12,68,28,5);g.font='bold 17px "Trebuchet MS",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=Math.sin(t*7)>-.97?'#f472b6':'#7c3a5a';g.fillText('GAME ON',0,2)}],
 wtv:['Big wall TV','Walls',3,1,.025,'w',(g,w,h,on,t)=>{hsR(g,'#0b0f17',-w/2+8,-16,w-16,36,2);hsR(g,'#2f8f3a',-w/2+11,-13,w-22,30);g.fillStyle='#ffffff77';for(let i=0;i<7;i++)g.fillRect(-w/2+18+i*15,-13,1.5,30);hsO(g,'#dc2626',-w/2+20+((t*22)%(w-40)),-3,3);hsO(g,'#f8fafc',-w/2+14+((t*20)%(w-40)),6,3)}]};
const HS_CAT=['Living','Bedroom','Kitchen','Bathroom','Fun','Decor','Rugs','Walls'];
// ---------- save data ----------
function hsS(){const h=HDS();if(!h.hs||typeof h.hs!='object')h.hs={};const s=h.hs;if(!s.d||typeof s.d!='object')s.d={};if(!s.inv||typeof s.inv!='object')s.inv={};return s}
function hsData(id){const s=hsS(),T=HSE[id];let d=s.d[id];if(!d||typeof d!='object')d=s.d[id]={w:{...T.w},f:{...T.f},it:T.it.map(i=>i.slice())};
 if(!d.w)d.w={};if(!d.f)d.f={};d.it=(Array.isArray(d.it)?d.it:[]).filter(i=>Array.isArray(i)&&HS_IT[i[0]]);return d}
// ---------- the plan: what is at each square ----------
const hsAt=(id,x,y)=>{const r=HSE[id].plan[y];return r&&r[x]||'#'};
const hsFloor=c=>c!='#'&&c!='=';
const hsDoorway=c=>c>='a'&&c<='z';
const hsRoom=(id,x,y)=>{let c=hsAt(id,x,y);if(c=='#')c=hsAt(id,x,y+1);return hsFloor(c)?c.toUpperCase():null};      // a wall belongs to the room in front of it
const hsFace=(id,x,y)=>hsAt(id,x,y)=='#'&&hsFloor(hsAt(id,x,y+1));                                                    // a wall you can see the front of
const hsClear=(id,x,y)=>[[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>{const c=hsAt(id,x+a,y+b);return hsDoorway(c)||c=='='});   // doorways stay free
const hsSize=i=>{const K=HS_IT[i[0]];return i[3]%2?[K[3],K[2]]:[K[2],K[3]]};
const hsHits=(a,b)=>{const p=hsSize(a),q=hsSize(b);return a[1]<b[1]+q[0]&&b[1]<a[1]+p[0]&&a[2]<b[2]+q[1]&&b[2]<a[2]+p[1]};
const hsLay=k=>{const t=HS_IT[k][5];return t=='r'||t=='w'?t:'f'};
// can this piece go here? '' = yes, or why not
function hsFits(id,it,list){const [w,h]=hsSize(it),L=hsLay(it[0]);for(let x=it[1];x<it[1]+w;x++)for(let y=it[2];y<it[2]+h;y++){
  if(L=='w'){if(!hsFace(id,x,y))return'That hangs on a wall. Try the wall at the top of a room.';continue}
  const c=hsAt(id,x,y);if(!hsFloor(c))return'It doesn\'t fit there.';if(L=='f'&&hsClear(id,x,y))return'Keep the doorways clear.'}
 return list.some(o=>o!==it&&hsLay(o[0])==L&&hsHits(o,it))?'Something is already there.':''}
// ---------- going in and out ----------
function hsGo(id){if(!HD||!HSE[id])return;const T=HSE[id],y=T.plan.findIndex(r=>r.includes('=')),x=T.plan[y].indexOf('='),n=T.plan[y].lastIndexOf('=')-x+1;hdPanClose();for(const k in HDK)HDK[k]=0;hsData(id);
 HD.in={id,door:[(x+n/2)*HC,y*HC],me:{x:(x+n/2)*HC,y:(y-.45)*HC,a:-Math.PI/2,ph:0},near:null,sit:null,ed:null,t:0,bake:null,cam:[0,0],Z:1};HD.near=null;
 if(!HD.cv._hs){HD.cv._hs=1;HD.cv.addEventListener('pointermove',hsMove);HD.cv.addEventListener('pointerdown',hsDown);HD.cv.addEventListener('pointerup',hsUp)}
 let b=$('hsbar');if(!b){b=document.createElement('div');b.id='hsbar';HD.cv.parentElement.appendChild(b)}hsBar();hdKeysTxt();hdToast(hsS().seen?`${T.n}: welcome home.`:'Welcome home! Walk around, or press B to design the place.');hsS().seen=1}
function hsOut(){if(!HD||!HD.in)return;if(HD.in.ed)hsEdit(0);HD.in=null;['hsbar','hsds'].forEach(i=>{const e=$(i);if(e)e.remove()});for(const k in HDK)HDK[k]=0;hdKeysTxt();save()}
function hsBar(){const b=$('hsbar');if(b&&HD&&HD.in)b.innerHTML=HD.in.ed?B('hsEdit(0)','Done designing (B)','go'):B('hsEdit(1)','Design (B)','go')+B('hsCloset()','Closet and garage (C)')+B('hsOut()','Go outside (Esc)')}
function hsCloset(){if(HD&&HD.in&&!HD.in.ed)hdHome()}
{const _he=hdEnter;hdEnter=function(k,note,...a){if(k=='home'&&HD&&!note&&hsOn())return hsGo('starter');return _he.call(this,k,note,...a)}}
{const _kt=hdKeysTxt;hdKeysTxt=function(...a){const r=_kt.apply(this,a);try{const el=$('hdkeys');if(el&&HD&&HD.in)el.textContent=HD.in.ed?'Click to pick up or place · R turn · X put in storage · right-click or Esc cancel · B done':'WASD walk · Shift run · E use · B design · C closet and garage · H wallet · Esc go outside'}catch(e){}return r}}
// ---------- walking around inside ----------
function hsSolid(x,y,r){const I=HD.in,d=hsData(I.id);for(const [a,b] of[[-r,-r],[r,-r],[-r,r],[r,r]])if(!hsFloor(hsAt(I.id,Math.floor((x+a)/HC),Math.floor((y+b)/HC))))return true;
 return d.it.some(i=>{if(HS_IT[i[0]][5]!='f')return false;const [w,h]=hsSize(i);return x>i[1]*HC-r+5&&x<(i[1]+w)*HC+r-5&&y>i[2]*HC-r+5&&y<(i[2]+h)*HC+r-5})}
// standing in something (you put it there, or got up from it): the closest free spot
function hsFree(){const I=HD.in,me=I.me;if(!hsSolid(me.x,me.y,10))return;for(let d=8;d<900;d+=8)for(let a=0;a<6.28;a+=.4){const x=me.x+Math.cos(a)*d,y=me.y+Math.sin(a)*d;if(!hsSolid(x,y,10)){me.x=x;me.y=y;return}}me.x=I.door[0];me.y=I.door[1]-.45*HC}
function hsStep(dt){const I=HD.in,me=I.me;I.t+=dt;HD.t+=dt;if(HD.msgT>0&&(HD.msgT-=dt)<=0){const m=$('hdmsg');if(m)m.classList.remove('on')}
 let dx=0,dy=0;if(!HD.pan&&!I.ed){dx=(HDK.d||HDK.arrowright?1:0)-(HDK.a||HDK.arrowleft?1:0);dy=(HDK.s||HDK.arrowdown?1:0)-(HDK.w||HDK.arrowup?1:0);if(typeof h3Dir=='function')[dx,dy]=h3Dir(dx,dy)}const l=Math.hypot(dx,dy);
 if(l&&I.sit){me.x=I.sit.x0;me.y=I.sit.y0;I.sit=null;hsFree()}
 if(l){const sp=HDK.shift?230:140,nx=me.x+dx/l*sp*dt,ny=me.y+dy/l*sp*dt;if(!hsSolid(nx,me.y,10))me.x=nx;if(!hsSolid(me.x,ny,10))me.y=ny;me.ph+=dt*(HDK.shift?17:12);let df=Math.atan2(dy,dx)-me.a;df=Math.atan2(Math.sin(df),Math.cos(df));me.a+=df*Math.min(1,dt*14)}else me.ph*=.8;
 // the closest thing that does something
 I.near=null;if(!I.ed&&!I.sit&&!HD.pan){let bd=34;hsData(I.id).it.forEach(i=>{if(!HS_IT[i[0]][7])return;const [w,h]=hsSize(i),x=clamp(me.x,i[1]*HC,(i[1]+w)*HC),y=clamp(me.y,i[2]*HC,(i[2]+h)*HC),d=Math.hypot(me.x-x,me.y-y)+.1*Math.hypot(me.x-(i[1]+w/2)*HC,me.y-(i[2]+h/2)*HC);if(d<bd){bd=d;I.near=i}});
  if(Math.hypot(me.x-I.door[0],me.y-I.door[1])<HC*.85)I.near='door'}
 hsCam();if((HD.hudT+=dt)>.5)hdHud()}
function hsCam(){const I=HD.in,T=HSE[I.id],W_=T.plan[0].length*HC,H_=T.plan.length*HC,p=I.ed?hsPanelSize():[0,0],aw=innerWidth-p[0],ah=innerHeight-p[1],fit=Math.min(aw/(W_+40),(ah-70)/(H_+40));
 const Z=I.Z=I.ed?fit:clamp(fit,1.05,1.9),vw=aw/Z,vh=ah/Z,me=I.me;I.cam=[W_+40<vw?(W_-vw)/2:clamp(me.x-vw/2,-20,W_+20-vw),H_+40<vh?(H_-vh)/2:clamp(me.y-vh/2,-30,H_+30-vh)]}
const hsUseTxt=i=>{const K=HS_IT[i[0]],u=K[7];return`E  ${u=='sit'?'Sit down':u=='lie'?'Lie down':u=='on'?(i[4]?'Switch off':'Switch on'):u=='closet'?'Closet and garage':K[0]}`};
function hsUse(){const I=HD.in,i=I.near;if(I.sit){I.me.x=I.sit.x0;I.me.y=I.sit.y0;I.sit=null;hsFree();return}if(!i)return;if(i=='door')return hsOut();const K=HS_IT[i[0]],u=K[7];
 if(u=='closet')return hsCloset();if(u=='on'){i[4]=i[4]?0:1;save();return}
 if(u=='sit'||u=='lie'){const [w,h]=hsSize(i),me=I.me,f=(i[3]+1)*Math.PI/2,al=i[3]%2?'y':'x',n=al=='x'?w:h;I.sit={x0:me.x,y0:me.y};me.x=(i[1]+w/2)*HC;me.y=(i[2]+h/2)*HC;
  if(u=='sit'&&n>1){const o=al=='x'?'x':'y',base=(o=='x'?i[1]:i[2]);me[o]=(clamp(Math.floor(I.sit[o+'0']/HC),base,base+n-1)+.5)*HC}me.a=u=='lie'?f+Math.PI:f;me.ph=0;if(u=='lie')hdToast(/^(tub|hottub|swim)$/.test(i[0])?'Ahh. Good for sore legs.':'Five more minutes...');return}
 hdToast(u)}
// ---------- drawing ----------
// walls and floors are painted once, and again after a change
const hsBake=()=>HD.in.bake||(HD.in.bake=hsPlan(HD.in.id,hsData(HD.in.id),2));
// one house's floors and walls, k pixels per map unit (property.js uses it for the floor plans in the listings)
function hsPlan(id,d,k){const T=HSE[id],c=document.createElement('canvas');c.width=T.plan[0].length*HC*k;c.height=T.plan.length*HC*k;const g=c.getContext('2d');if(!g||!g.fillRect)return c;g.scale(k,k);
 T.plan.forEach((row,y)=>[...row].forEach((ch,x)=>{const X0=x*HC,Y0=y*HC;
  if(ch=='='){hsR(g,'#8b5a2b',X0,Y0,HC,HC);hsR(g,'#6b4423',X0,Y0+HC-8,HC,8);hsR(g,'#4b5563',X0+3,Y0+6,HC-6,22,2);return}
  if(ch!='#'){hsFloorDraw(g,d.f[ch.toUpperCase()]||T.f[ch.toUpperCase()]||'oak',X0,Y0,x,y);
   if(hsAt(id,x,y-1)=='#'){const q=g.createLinearGradient(0,Y0,0,Y0+12);q.addColorStop(0,'#00000040');q.addColorStop(1,'#00000000');g.fillStyle=q;g.fillRect(X0,Y0,HC,12)}return}
  hsR(g,'#2b2f36',X0,Y0,HC,HC);if(hsFace(id,x,y)){const rm=hsRoom(id,x,y);hsR(g,d.w[rm]||T.w[rm]||'#d9c7a6',X0,Y0+9,HC,HC-9);hsR(g,'#ffffff1f',X0,Y0+9,HC,3);hsR(g,'#f8fafc',X0,Y0+HC-6,HC,6);hsR(g,'#00000030',X0,Y0+HC-6,HC,1)}}));return c}
function hsFloorDraw(g,f,X0,Y0,x,y){const c=(HS_FLOOR[f]||HS_FLOOR.oak)[1];hsR(g,c,X0,Y0,HC,HC);
 if(f=='tile'||f=='slate'||f=='marble'){g.fillStyle='#00000018';g.fillRect(X0,Y0,HC,1);g.fillRect(X0,Y0,1,HC);g.fillRect(X0+HC/2,Y0,1,HC);g.fillRect(X0,Y0+HC/2,HC,1);if(f=='marble'){g.strokeStyle='#9ca3af55';g.lineWidth=1;g.beginPath();g.moveTo(X0,Y0+(x*17%40));g.lineTo(X0+HC,Y0+((x*17+y*11)%44));g.stroke()}}
 else if(f=='check'){for(let i=0;i<4;i++)if((i%2)^(i>>1))hsR(g,'#e6e8ea',X0+(i%2)*HC/2,Y0+(i>>1)*HC/2,HC/2,HC/2)}
 else if(f.startsWith('carpet')||f=='turf'){g.fillStyle='#ffffff14';for(let i=0;i<14;i++)g.fillRect(X0+(i*13+x*7)%HC,Y0+(i*29+y*5)%HC,2,2);g.fillStyle='#00000012';for(let i=0;i<14;i++)g.fillRect(X0+(i*17+y*3)%HC,Y0+(i*11+x*9)%HC,2,2)}
 else{for(let i=0;i<4;i++){g.fillStyle='#00000020';g.fillRect(X0,Y0+i*11,HC,1);g.fillRect(X0+((x*19+i*23+y*7)%HC),Y0+i*11,1,11);if((x+i*3+y)%4==0){g.fillStyle='#ffffff12';g.fillRect(X0,Y0+i*11,HC,11)}}}}
function hsPiece(g,i,t,al){const K=HS_IT[i[0]],[w,h]=hsSize(i);g.save();g.globalAlpha=al==null?1:al;g.translate((i[1]+w/2)*HC,(i[2]+h/2)*HC);g.rotate((i[3]||0)*Math.PI/2);K[6](g,K[2]*HC,K[3]*HC,!!i[4],t);g.restore()}
function hsDraw(){const c=HD.cv,g=c.getContext('2d'),I=HD.in;if(!g||!g.drawImage)return;const Z=I.Z*HD.dpr,[cx,cy]=I.cam,d=hsData(I.id),T=HSE[I.id],W_=T.plan[0].length*HC,H_=T.plan.length*HC,me=I.me,E=I.ed;
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#14181d';g.fillRect(0,0,c.width,c.height);g.setTransform(Z,0,0,Z,-cx*Z,-cy*Z);hsR(g,'#00000066',6,10,W_,H_);g.drawImage(hsBake(),0,0,W_,H_);
 d.it.filter(i=>hsLay(i[0])=='r').forEach(i=>hsPiece(g,i,I.t));d.it.filter(i=>hsLay(i[0])=='w').forEach(i=>hsPiece(g,i,I.t));
 const all=d.it.filter(i=>hsLay(i[0])=='f').map(i=>[(i[2]+hsSize(i)[1])*HC-10,()=>hsPiece(g,i,I.t)]);all.push([I.sit?1e6:me.y+6,()=>hdPerson(g,me.x,me.y,me.a,me.ph,HD.look)]);all.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 if(E)return hsEdDraw(g,d);
 if(I.near&&!HD.pan){if(I.near!='door'){const i=I.near,[w,h]=hsSize(i);g.strokeStyle=`rgba(255,216,77,${.55+.35*Math.sin(I.t*5)})`;g.lineWidth=2.5;hdRR(g,i[1]*HC+1,i[2]*HC+1,w*HC-2,h*HC-2,7);g.stroke()}hdBubble(g,me.x,me.y-28,I.near=='door'?'E  Go outside':hsUseTxt(I.near),1)}
 else if(I.sit&&!HD.pan)hdBubble(g,me.x,me.y-28,'E  Get up',1)}
// inside, the town outside waits
{const _st=hdStep;hdStep=function(dt,...a){if(HD&&HD.in)return hsStep(dt);return _st.call(this,dt,...a)}}
{const _dr=hdDraw;hdDraw=function(...a){if(HD&&HD.in)return hsDraw();return _dr.apply(this,a)}}
// ---------- keys inside ----------
{const _kh=hdKeyHook;hdKeyHook=function(k,e,...a){if(!HD||!HD.in)return _kh.call(this,k,e,...a);if(HD.pan)return false;if(e.repeat)return true;const E=HD.in.ed;
  if(E){if(k=='escape'){if(E.hold||E.paint)hsDrop();else hsEdit(0)}else if(k=='b')hsEdit(0);else if(k=='r')hsTurn();else if(k=='x'||k=='delete'||k=='backspace'){if(E.hold)hsStore()}else if(k=='enter')e.preventDefault();return true}
  if(k=='escape')hsOut();else if(k=='e'||k=='enter'){e.preventDefault();hsUse()}else if(k=='b')hsEdit(1);else if(k=='c')hsCloset();else if(k=='h')hdWallet();return true}}
// ---------- design mode ----------
// ed.hold = the piece in your hand: {it, from}. from: 'new' (you pay when you put it down), 'inv' (storage), or the
// spot it was picked up from, so Esc puts it back.
function hsEdit(on){const I=HD&&HD.in;if(!I)return;if(on){if(I.sit){I.me.x=I.sit.x0;I.me.y=I.sit.y0;I.sit=null}I.ed={tab:'buy',cat:'Living',hold:null,paint:null,m:null};for(const k in HDK)HDK[k]=0;
  const p=document.createElement('div');p.id='hsds';HD.cv.parentElement.appendChild(p)}
 else{if(!I.ed)return;hsDrop(1);I.ed=null;const p=$('hsds');if(p)p.remove();hsFree();save()}hsBar();hsPanel();hdKeysTxt()}
const hsPanelSize=()=>innerWidth<700?[0,Math.round(innerHeight*.42)]:[320,0];
function hsTab(t,c){const E=HD&&HD.in&&HD.in.ed;if(!E)return;hsDrop(1);E.tab=t;if(c)E.cat=c;hsPanel()}
const hsPics={};
function hsPic(k){if(hsPics[k])return hsPics[k];const K=HS_IT[k],c=document.createElement('canvas'),s=Math.min(1.25,60/(Math.max(K[2],K[3])*HC));c.width=c.height=68;const g=c.getContext('2d');if(!g||!g.fillRect)return'';g.translate(34,34);g.scale(s,s);K[6](g,K[2]*HC,K[3]*HC,true,1);const u=c.toDataURL();if(k!='rugt'&&k!='flag'&&k!='poster')hsPics[k]=u;return u}
const hsSellV=k=>hdC(Math.floor(HS_IT[k][4]*500+1e-6)/1000);
function hsPanel(note){const p=$('hsds'),E=HD&&HD.in&&HD.in.ed;if(!p||!E)return;const s=hsS(),T=HSE[HD.in.id],d=hsData(HD.in.id),old=p.querySelector('.hsl'),top=old&&p._tab==E.tab+E.cat?old.scrollTop:0,H=E.hold,n=Object.values(s.inv).reduce((a,b)=>a+b,0);
 let b='';if(H){const K=HS_IT[H.it[0]],mine=Array.isArray(H.from)||H.from=='inv';b=`<div class="hsh"><img src="${hsPic(H.it[0])}" alt=""><div><b>${K[0]}</b><span>${H.from=='new'?`${HM$(K[4])} when you put it down`:'Yours'}. Click a spot.</span></div></div><div class="btns">${K[5]=='w'?'':B('hsTurn()','Turn (R)')}${Array.isArray(H.from)?B('hsStore()','Put in storage (X)'):''}${mine&&hsSellV(H.it[0])>0?B('hsSellIt()',`Sell for ${HM$(hsSellV(H.it[0]))}`):''}${B('hsDrop()',Array.isArray(H.from)?'Put it back (Esc)':'Never mind (Esc)')}</div>`}
 else if(E.tab=='paint')b=`<p class="small">${E.paint?'Now click a room. Click more rooms to use it again.':'Pick a color or a floor, then click a room. It\'s free.'}</p><h3>Walls</h3><div class="hssw">${HS_PAINT.map(c=>`<button class="${E.paint&&E.paint.v==c?'on':''}" style="background:${c}!important" title="${c}" aria-label="Paint ${c}" onclick="hsPaint('w','${c}')"></button>`).join('')}</div><h3>Floors</h3><div class="hsg">${Object.keys(HS_FLOOR).map(k=>`<button class="hsi ${E.paint&&E.paint.v==k?'on':''}" onclick="hsPaint('f','${k}')"><i style="background:${HS_FLOOR[k][1]}"></i><b>${HS_FLOOR[k][0]}</b></button>`).join('')}</div>`;
 else if(E.tab=='inv'){const L=Object.keys(s.inv).filter(k=>s.inv[k]>0&&HS_IT[k]);b=L.length?`<div class="hsg">${L.map(k=>`<button class="hsi" onclick="hsTake('${k}','inv')"><img src="${hsPic(k)}" alt=""><b>${HS_IT[k][0]}</b><span>${s.inv[k]} in storage</span></button>`).join('')}</div>`:'<p class="small">Nothing in storage. Pick up a piece in the room and press X to put it away.</p>'}
 else b=`<div class="hsc">${HS_CAT.map(c=>`<button class="${E.cat==c?'on':''}" onclick="hsTab('buy','${c}')">${c}</button>`).join('')}</div><div class="hsg">${Object.keys(HS_IT).filter(k=>HS_IT[k][1]==E.cat).map(k=>{const K=HS_IT[k];return`<button class="hsi ${hdCan(K[4])?'':'dim'}" onclick="hsTake('${k}','new')"><img src="${hsPic(k)}" alt=""><b>${K[0]}</b><span>${HM$(K[4])} · ${K[2]}×${K[3]}</span></button>`}).join('')}</div>`;
 p.innerHTML=`<div class="hst"><b>Design: ${esc(T.n)}</b><span class="hdbal">${HM$(R.money||0)}</span></div><div class="hsc top">${[['buy','Furniture'],['paint','Paint and floors'],['inv',`Storage${n?` (${n})`:''}`]].map(([k,t])=>`<button class="${E.tab==k?'on':''}" onclick="hsTab('${k}')">${t}</button>`).join('')}</div>${note?`<p class="hdnote">${esc(note)}</p>`:''}<div class="hsl">${b}</div>`;
 p._tab=E.tab+E.cat;const l=p.querySelector('.hsl');if(l)l.scrollTop=top;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}
function hsTake(k,from){const E=HD&&HD.in&&HD.in.ed,K=HS_IT[k];if(!E||!K)return;if(from=='new'&&!hdCan(K[4]))return hsPanel('Not enough money yet.');if(from=='inv'&&!(hsS().inv[k]>0))return hsPanel();E.paint=null;E.hold={it:[k,-99,-99,0],from};hsPanel()}
function hsPaint(t,v){const E=HD&&HD.in&&HD.in.ed;if(!E)return;E.paint=E.paint&&E.paint.v==v?null:{t,v};hsPanel()}
function hsTurn(){const E=HD&&HD.in&&HD.in.ed;if(!E||!E.hold||HS_IT[E.hold.it[0]][5]=='w')return;E.hold.it[3]=((E.hold.it[3]||0)+1)%4;hsAim()}
// let go of what's in your hand: a piece from the room goes back to where it was
function hsDrop(quiet){const E=HD&&HD.in&&HD.in.ed;if(!E)return;if(E.hold&&Array.isArray(E.hold.from))hsData(HD.in.id).it.push(E.hold.from);E.hold=null;E.paint=null;E.drag=0;if(!quiet)hsPanel()}
function hsStore(){const E=HD&&HD.in&&HD.in.ed,H=E&&E.hold;if(!H)return;if(Array.isArray(H.from)){const v=hsS().inv;v[H.it[0]]=(v[H.it[0]]||0)+1}E.hold=null;save();hsPanel()}
function hsSellIt(){const E=HD&&HD.in&&HD.in.ed,H=E&&E.hold;if(!H||H.from=='new')return;const k=H.it[0],v=hsSellV(k);if(!(v>0))return;if(H.from=='inv'){const q=hsS().inv;if(!(q[k]>0))return;if(--q[k]<=0)delete q[k]}hdPay(`Sold: ${HS_IT[k][0]}`,v);E.hold=null;save();hsPanel(`Sold the ${HS_IT[k][0].toLowerCase()} for ${HM$(v)}.`)}
function hsPt(e){const I=HD.in,r=HD.cv.getBoundingClientRect();return[(e.clientX-r.left)/I.Z+I.cam[0],(e.clientY-r.top)/I.Z+I.cam[1]]}
function hsAim(){const E=HD.in.ed;if(!E||!E.hold||!E.m)return;const [w,h]=hsSize(E.hold.it);E.hold.it[1]=Math.round(E.m[0]/HC-w/2);E.hold.it[2]=Math.round(E.m[1]/HC-h/2)}
const hsOver=(d,m)=>{const x=m[0]/HC,y=m[1]/HC,on=i=>{const [w,h]=hsSize(i);return x>=i[1]&&x<i[1]+w&&y>=i[2]&&y<i[2]+h};return[...d.it].reverse().find(i=>hsLay(i[0])!='r'&&on(i))||[...d.it].reverse().find(on)||null};
function hsMove(e){if(!HD||!HD.in||!HD.in.ed)return;HD.in.ed.m=hsPt(e);hsAim()}
function hsDown(e){const I=HD&&HD.in,E=I&&I.ed;if(!E||HD.pan)return;e.preventDefault();E.m=hsPt(e);if(e.button==2){hsDrop();return}hsAim();const d=hsData(I.id);
 if(E.paint){const rm=hsRoom(I.id,Math.floor(E.m[0]/HC),Math.floor(E.m[1]/HC));if(rm){d[E.paint.t][rm]=E.paint.v;I.bake=null;save()}return}
 if(E.hold)return hsPut();
 const i=hsOver(d,E.m);if(!i)return;d.it.splice(d.it.indexOf(i),1);E.hold={it:i.slice(),from:i};E.drag=[i[1],i[2]];hsAim();E.drag=[E.hold.it[1],E.hold.it[2]];hsPanel()}
// dragging works too: let go somewhere else and it goes down there
function hsUp(e){const E=HD&&HD.in&&HD.in.ed;if(!E||!E.drag)return;const D=E.drag;E.drag=0;if(!E.hold)return;E.m=hsPt(e);hsAim();if(E.hold.it[1]!=D[0]||E.hold.it[2]!=D[1])hsPut()}
function hsPut(){const I=HD.in,E=I.ed,H=E.hold,d=hsData(I.id),k=H.it[0],K=HS_IT[k],why=hsFits(I.id,H.it,d.it);if(why)return hdToast(why);
 if(H.from=='new'){if(!hdCan(K[4])){E.hold=null;return hsPanel('Not enough money yet.')}hdPay(`Bought: ${K[0]}`,-K[4])}else if(H.from=='inv'){const v=hsS().inv;if(!(v[k]>0)){E.hold=null;return hsPanel()}if(--v[k]<=0)delete v[k]}
 d.it.push(H.it.slice());E.hold=null;save();hsPanel();hdHud()}
function hsEdDraw(g,d){const I=HD.in,E=I.ed,T=HSE[I.id];g.strokeStyle='#ffffff1c';g.lineWidth=1;T.plan.forEach((row,y)=>[...row].forEach((c,x)=>{if(hsFloor(c))g.strokeRect(x*HC+.5,y*HC+.5,HC-1,HC-1)}));
 if(E.hold&&E.m){const it=E.hold.it,[w,h]=hsSize(it),ok=!hsFits(I.id,it,d.it);hsPiece(g,it,I.t,.8);g.fillStyle=ok?'#22c55e33':'#ef444455';g.fillRect(it[1]*HC,it[2]*HC,w*HC,h*HC);g.strokeStyle=ok?'#4ade80':'#f87171';g.lineWidth=2.5;g.strokeRect(it[1]*HC,it[2]*HC,w*HC,h*HC)}
 else if(E.paint&&E.m){const rm=hsRoom(I.id,Math.floor(E.m[0]/HC),Math.floor(E.m[1]/HC));if(rm){g.fillStyle='#ffffff26';T.plan.forEach((row,y)=>[...row].forEach((c,x)=>{if(hsRoom(I.id,x,y)==rm&&(E.paint.t=='w'?c=='#':c!='#'))g.fillRect(x*HC,y*HC,HC,HC)}))}}
 else if(E.m){const i=hsOver(d,E.m);if(i){const [w,h]=hsSize(i);g.strokeStyle='#ffd84d';g.lineWidth=2.5;g.strokeRect(i[1]*HC,i[2]*HC,w*HC,h*HC)}}}
addEventListener('contextmenu',e=>{if(HD&&HD.in&&HD.in.ed&&e.target===HD.cv)e.preventDefault()});
{const s=document.createElement('style');s.textContent=`#hood:has(#hsds) #hdhud{display:none}#hood:has(#hsbar) #hdhud .hdbox>div>:nth-child(n+3){display:none}#hsbar{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);display:flex;gap:8px;z-index:2;flex-wrap:wrap;justify-content:center}
#hsds{position:absolute;right:0;top:0;bottom:0;width:320px;background:#14241bf5;border-left:1px solid #ffffff22;display:flex;flex-direction:column;z-index:3;box-sizing:border-box}
html body.ui3 #hsds{background:var(--n2)}#hsds .hst{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 14px 6px;font-size:17px}#hsds .hsl{overflow:auto;padding:4px 14px 16px;flex:1}
#hsds .hsc{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}#hsds .hsc.top{padding:0 14px;margin:4px 0}#hood #hsds .hsc button{padding:5px 9px;font-size:13px}#hood #hsds .hsc button.on{background:#ffd84d;color:#14221b}
#hsds .hsg{display:grid;grid-template-columns:1fr 1fr;gap:7px}#hood #hsds .hsi{display:flex;flex-direction:column;align-items:center;gap:2px;background:#ffffff10;color:#fff;padding:7px 4px;border-radius:8px;border:1px solid #ffffff18;font-size:13px}
#hood #hsds .hsi:hover,#hood #hsds .hsi.on{border-color:#ffd84d;background:#ffd84d22}#hsds .hsi img,#hsds .hsh img{width:56px;height:56px}#hsds .hsi i{width:56px;height:26px;border-radius:5px;border:1px solid #0005}#hsds .hsi span{font-size:12px;opacity:.8}
#hsds .hssw{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}#hood #hsds .hssw button{height:30px;padding:0;border:2px solid #ffffff33;border-radius:6px}#hood #hsds .hssw button.on{border-color:#ffd84d;outline:2px solid #ffd84d}
#hsds h3{margin:12px 0 6px;font-size:14px}#hsds .hsh{display:flex;gap:10px;align-items:center;background:#ffffff10;border-radius:8px;padding:8px}#hsds .hsh div{display:flex;flex-direction:column}#hsds .hsh span{font-size:13px;opacity:.85}
@media(max-width:699px){#hood:has(#hsds) #hdkeys{display:none}#hsds{width:auto;left:0;top:auto;height:42vh;border-left:0;border-top:1px solid #ffffff22}#hsds .hsg{grid-template-columns:repeat(3,1fr)}#hsbar{bottom:10px}#hsds~#hsbar,#hood:has(#hsds) #hsbar{bottom:calc(42vh + 6px)}}
@media(min-width:700px){#hood:has(#hsds) #hsbar{left:calc(50% - 160px)}}`;document.head.appendChild(s)}
