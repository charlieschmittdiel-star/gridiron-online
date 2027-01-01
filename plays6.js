'use strict';
// Gridiron Lab (football): the big playbook, offense. More than a hundred extra plays in new formations. Every pass has a
// read order (who the quarterback looks at 1st, 2nd, 3rd...) and every play says in a line what it is for.
//
// A play is one line in P6OFF:  name: [formation, routes, reads, tags, what it is for, flags, the back's spot, motion]
//  formation  a key of P6F (or of P3F in plays3.js). 'wing~' is the same formation the other way around
//  routes     five words, for WR1 WR2 WR3 TE RB (players 1-5). '-' stays in to block. 'dig:9' is a dig at 9 yards.
//             They turn inside or outside by themselves, by the side of the field he lines up on (see P6R).
//  reads      the players in the order he looks at them: '3124' (see reads.js). Runs have none.
//  tags       letters, see P6T (the coach, the playbook's filters and the CPU go by these)
//  flags      run:1, pa, boot, rpo, opt, rev... as in plays3.js and plays5.js, or qbk (the quarterback runs it)
//  motion     {player: [[downfield, across], ...]} (he has time for about 10 yards before the snap)
// The CPU picks its plays from the book it always had, and then often swaps the pick for one of these of the same kind
// (p6Kind), so a bigger book doesn't change how often it runs, throws deep or tries a trick.
// Names matter to other files: 'Screen' (screens.js), Toss/Sweep/Pitch/Outside/Stretch and Lt/Rt (dguess.js, plays5.js).
// Load it after plays5.js, pe2.js, screens.js and dguess.js. Wraps cpuPlay, coachSit and coachSug0.
{const add=[['Playbook','plays6','Big playbook','More than 100 extra offensive plays (quick game, deep shots, screens, play action, RPOs, runs, tricks) and about 60 extra defenses. The CPU uses them too.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{pclCat('book','plays6')}catch(e){}

// ---------- formations: [yards behind the line, spot across the field] for whoever moves ----------
const P6F={
 gunl:{3:[-1,15],4:[-1,19.5],5:[-5,23.5]},
 spread:{1:[-.5,6],3:[-1,14],4:[-1,39],2:[-.5,47]},
 tripsl:{1:[-.5,7],3:[-1,12],4:[-1,17],2:[-.5,45]},
 bunchl:{1:[-.5,13],3:[-1.6,14.5],4:[-1.6,11.5]},
 stack:{1:[-.5,9],3:[-2,10],2:[-.5,44],4:[-2,43]},
 emptyl:{1:[-.5,6],3:[-1,11.5],5:[-1,17],4:[-1,38],2:[-.5,46]},
 quads:{1:[-.5,8],2:[-.5,47],3:[-1,42],4:[-1,37.5],5:[-1,33]},
 ace:{0:[-3,26.5],3:[-1,19.5],5:[-6.5,26.5]},
 wing:{0:[-3,26.5],3:[-2,36],5:[-6.5,26.5]},
 nasty:{0:[-3,26.5],1:[-.5,17],2:[-.5,38.5],3:[-1.6,36],5:[-6.5,26.5]},
 fb:{0:[-1.9,26.5],3:[-4.3,26.5],5:[-7,26.5]},
 offi:{0:[-1.9,26.5],3:[-4.3,29],5:[-7,26.5]},
 split:{0:[-3,26.5],3:[-5.2,22.5],5:[-5.2,30.5]},
 diamond:{0:[-4,26.5],3:[-4.6,22.3],4:[-4.6,30.7],5:[-7,26.5]},
 bootfb:{0:[-3,26.5],3:[-5,24.5],5:[-7,29]},
 jumbo:{0:[-1.9,26.5],1:[-1,19.6],2:[-1,35],3:[-4,26.5],5:[-6.8,26.5]}};
const P6FN={gun:'Shotgun',gunl:'Shotgun left',spread:'Spread',trips:'Trips right',tripsl:'Trips left',bunch:'Bunch right',bunchl:'Bunch left',stack:'Stacks',empty:'Empty',emptyl:'Empty',quads:'Four right',
 single:'Singleback',ace:'Two tight ends',wing:'Wing',nasty:'Tight splits',iform:'Deep back',pistol:'Pistol',twins:'Twins',fb:'I-form',bootfb:'I-form',offi:'Offset I',split:'Split backs',diamond:'Diamond',heavy:'Goal line',jumbo:'Goal line'};

// ---------- routes: n is the depth in the play ('dig:9'), i is the way inside (+1 or -1), and the spots are [downfield, across] ----------
const P6R={
 hitch:['Hitch',(n,i)=>[[n||7,0],[(n||7)-1.2,0]]],stop:['Curl',(n,i)=>[[n||11,0],[(n||11)-2,i]]],sit:['Sit',(n,i)=>[[n||5,i],[n||5,i*2]]],stick:['Stick',(n,i)=>[[n||6,0],[n||6,-i*1.6]]],
 slant:['Slant',(n,i)=>[[n||3,0],[(n||3)+5.5,i*6]]],glance:['Skinny post',(n,i)=>[[n||7,0],[(n||7)+11,i*5]]],snag:['Snag',(n,i)=>[[2,i],[n||6,i*4],[n||6,i*3]]],
 out:['Out',(n,i)=>[[n||5,0],[n||5,-i*6]]],deepout:['Deep out',(n,i)=>[[n||12,0],[(n||12)-.5,-i*7]]],flat:['Flat',(n,i)=>[[1,-i*2.5],[n||2.5,-i*8]]],arrow:['Arrow',(n,i)=>[[n||4,-i*7]]],
 in:['In',(n,i)=>[[n||5,0],[n||5,i*8]]],dig:['Dig',(n,i)=>[[n||12,0],[n||12,i*13]]],drag:['Drag',(n,i)=>[[1.5,i],[n||4,i*20]]],cross:['Cross',(n,i)=>[[5,i*3],[n||14,i*25]]],over:['Deep over',(n,i)=>[[8,0],[n||17,i*25]]],
 whip:['Whip',(n,i)=>[[n||4.5,i*3],[(n||4.5)+.2,-i*5]]],seam:['Seam',(n,i)=>[[n||22,0]]],go:['Go',(n,i)=>[[n||30,0]]],fade:['Fade',(n,i)=>[[3,-i],[n||26,-i*2.5]]],bender:['Bender',(n,i)=>[[n||10,0],[(n||10)+14,i*5]]],
 post:['Post',(n,i)=>[[n||12,0],[(n||12)+15,i*8]]],corner:['Corner',(n,i)=>[[n||10,0],[(n||10)+9,-i*8]]],shortc:['Corner',(n,i)=>[[n||5,0],[(n||5)+6,-i*6]]],comeback:['Comeback',(n,i)=>[[n||15,0],[(n||15)-3,-i*2.5]]],
 pcorner:['Post corner',(n,i)=>[[n||9,0],[(n||9)+4,i*2.5],[(n||9)+14,-i*7]]],cpost:['Corner post',(n,i)=>[[n||9,0],[(n||9)+4,-i*2.5],[(n||9)+17,i*6]]],sluggo:['Slant and go',(n,i)=>[[3.5,0],[6,i*3],[n||27,i*3]]],
 hitchgo:['Hitch and go',(n,i)=>[[6,0],[5,0],[n||27,-i]]],outgo:['Out and up',(n,i)=>[[6,0],[6,-i*3],[n||26,-i*4]]],chair:['Chair',(n,i)=>[[4,0],[4.5,-i*4],[n||24,-i*5]]],sticknod:['Stick nod',(n,i)=>[[6,0],[6.5,-i*1.6],[n||23,i]]],
 swout:['Go',(n,i)=>[[5,-i*5],[n||28,-i*6]]],swin:['Seam',(n,i)=>[[5,i*5],[n||26,i*6]]],delay:['Delay',(n,i)=>[[-.4,0],[1,0],[n||6,i*9]]],leak:['Leak',(n,i)=>[[1,i*8],[6,i*19],[n||22,i*24]]],
 bubble:['Bubble',(n,i)=>[[-1.2,-i*3],[-1.3,-i*6]]],tunnel:['Tunnel',(n,i)=>[[.5,0],[-1.8,i*5]]],now:['Now',(n,i)=>[[-1.4,i*.8]]],
 // the back and the fullback: r and l say which way
 fr:['Flat',()=>[[3,5],[6,11]]],fl:['Flat',()=>[[3,-5],[6,-11]]],cr:['Check down',()=>[[5,4],[8.5,5]]],cl:['Check down',()=>[[5,-4],[8.5,-5]]],swr:['Swing',()=>[[1.5,7],[6,14]]],swl:['Swing',()=>[[1.5,-7],[6,-14]]],
 whr:['Wheel',n=>[[4,9],[9,14],[n||28,15]]],whl:['Wheel',n=>[[4,-9],[9,-14],[n||28,-15]]],ar:['Angle',()=>[[6,5],[13,-4]]],al:['Angle',()=>[[6,-5],[13,4]]],opt:['Option',n=>[[n||10.5,0],[n||10.5,3]]],
 sr:['Screen',()=>[[2.5,5],[3,9]]],sl:['Screen',()=>[[2.5,-5],[3,-9]]],mid:['Middle',n=>[[n||10,0]]]};
const P6BACK=/^(fr|fl|cr|cl|swr|swl|whr|whl|ar|al|opt|sr|sl|mid)(:|$)/;
const P6T={B:'Base',S:'Short yardage',L:'3rd and long',R:'Red zone',G:'Goal line',2:'2-minute',D:'Deep shot',b:'Beats blitz',m:'Beats man',z:'Beats zone',U:'Backed up',T:'Trick',O:'Bootleg',X:'Misdirection',P:'Play action',Q:'Quick game',C:'Screen',H:'Hail Mary'};
['Play action','Quick game','Screen'].forEach(t=>{if(typeof OTAGS!='undefined'&&!OTAGS.includes(t))OTAGS.push(t);if(typeof TAGS!='undefined'&&!TAGS.includes(t))TAGS.push(t)});

// ---------- the plays ----------
const P6OFF={
 // --- quick game: the ball is out fast ---
 'Double Slants':['spread','slant slant slant slant swr','31425','Qbm','Four slants. Throw the one with a clean window inside.'],
 'Slant Flat':['spread','slant slant flat flat -','1324','QBz','One defender, two men: he takes the flat, you throw the slant behind him.'],
 'All Hitches':['spread','hitch hitch stop:9 stop:9 cr','31425','QzB','Everybody stops and turns around. Find the soft cushion.'],
 'Hitch Seams':['spread','hitch hitch seam seam cr','34125','QzD','The seams hold the safeties, the hitches are there when the corners bail.'],
 'Fade Stick':['gun','fade fade arrow stick cl','43215','QBm','The tight end sits at 6 and turns away from his man.'],
 'Stick Lt':['gunl','fade slant arrow stick cr','43215','QB','The Stick, to the left.'],
 'Stick Nod':['gun','hitch fade arrow sticknod cl','43125','DL','He shows them the Stick, then goes up the seam.'],
 'Spot':['trips','slant snag corner:8 flat -','2341','QRm','Triangle on the right: snag, corner, flat. Someone is always wrong.'],
 'Spot Lt':['tripsl','snag slant corner:8 flat -','1342','QRm','The same triangle on the left.'],
 'Tare':['trips','slant go arrow stick cl','43125','QSm','Outside man clears, two quick throws under him.'],
 'Slot Fade':['spread','hitch hitch fade fade cr','34125','QRm','Both slots fade away from a smaller man.'],
 'Ohio':['spread','go go out out cl','34125','Qm2','Outside men run off the corners, the outs are underneath.'],
 'Hank':['gun','stop stop flat sit fl','42135','Bz','Curls outside, a man sitting over the ball, both flats full.'],
 'Curl Flat':['gun','stop stop seam flat fl','24153','Bz','Watch the flat defender: he widens, throw the curl.'],
 'Double Whip':['spread','go go whip whip ar','34512','mRS','They break in, then whip back out. Man coverage falls over.'],
 'Pivot Cross':['trips','dig:8 go whip drag -','3412','mS','A whip and a drag run off each other.'],
 'Lookie':['gun','glance slant arrow in cl','14235','QbB','Quick post on the left, slant and arrow on the right.'],
 'Quick Cross':['stack','drag drag sit:7 sit:8 cr','13245','mQb','Stacked men can\'t be jammed. Two drags with sits over the top.'],
 'Stack Slants':['stack','slant slant arrow arrow swr','13245','QmR','The front man slants, the back man shoots out from behind him.'],
 'Empty Stick':['empty','slant fade arrow stick slant','43512','Qb2','Five out, nobody home to block for long. Ball out now.'],
 'Empty Spacing':['emptyl','slant hitch sit:6 sit:5 drag','51342','QzS','Five men spread across at 5 yards. Somebody is uncovered.'],
 'Quads Hitch':['quads','slant seam hitch sit:5 flat','43512','Qz2','Four to one side, and your best man alone on the other.'],
 // --- medium: crossers, digs, floods ---
 'Dagger':['spread','dig:15 stop seam drag cr','13425','zL','The slot clears out the middle, the dig comes in behind him.'],
 'Dagger Rt':['trips','drag dig:15 seam sit:6 cl','24135','zL','The Dagger from trips.'],
 'Shallow':['spread','go stop drag dig:11 cr','34215','mB','Drag underneath, dig behind it: throw where the linebacker isn\'t.'],
 'Shallow Lt':['gunl','stop go drag dig:11 cr','34125','mB','The same picture from the left.'],
 'Mesh Sit':['spread','sit:9 post drag drag whr','43152','mLB','Two drags rub in the middle, a sit over the top, the back up the sideline.'],
 'Mesh Wheel':['bunch','dig:10 corner drag drag whr','43512','mR','Two drags and a wheel. Somebody loses his man in the traffic.'],
 'Sail':['tripsl','go dig:12 deepout flat -','3412','zB','Three levels on the left: go, deep out, flat.'],
 'Sail Rt':['trips','dig:12 go deepout flat -','3421','zB','Three levels on the right sideline.'],
 'Curl Dig':['spread','stop dig:12 seam sit:6 cl','42135','zB','Read the middle linebacker from the sit to the dig.'],
 'Double Digs':['spread','dig:14 dig:10 seam flat cl','21435','zL','Two digs at two depths. One of them is behind the linebackers.'],
 'Texas':['gun','go go out seam ar','53412','mBL','Everybody clears out and the back angles into the space.'],
 'Texas Lt':['gunl','go go out seam al','53412','mBL','The back angles in from the left.'],
 'HB Option':['gun','go stop seam out opt','54321','mS','The back against a linebacker in space. He turns away from him.'],
 'HB Choice Empty':['empty','hitch fade drag seam opt:9','53142','mb','Your back alone on a linebacker out wide.'],
 'Scissors':['spread','post stop corner flat cr','31425','zDR','A post and a corner cross on the left. Safeties have to choose.'],
 'Double Smash':['spread','hitch hitch corner corner cr','34125','zR','Corners over hitches on both sides. Read the cornerback: high or low.'],
 'Smash Divide':['trips','post hitch corner seam cl','34215','zRD','Smash on the right, the seam splits the safeties.'],
 'Bench':['spread','deepout deepout seam seam cl','21345','m2L','Deep outs to the sideline. Good when the clock matters.'],
 'Comebacks':['gun','comeback comeback seam sit:7 cl','12435','mL2','They fear the go, so he stops and comes back to the sideline.'],
 'Deep Comeback':['ace','comeback comeback dig:10 drag -','2134','mL','Two tight ends help hold the pocket while it opens up.'],
 'Cross Country':['spread','cross post in flat cr','13254','mB','He runs all the way across the field. Nobody wants to follow.'],
 'Twin Crossers':['twins','cross cross in flat -','1234','mL','Two men cross at two depths and drag the coverage with them.'],
 'Bunch Spacing':['bunch','stop hitch:5 arrow sit:6 cl','42315','zSQ','A tight bunch that opens like a fan at 5 yards.'],
 'Bunch Sail':['bunch','dig:12 corner flat deepout cl','43215','zmR','Three levels out of a bunch they can\'t press.'],
 'Bunch Snag Lt':['bunchl','snag go corner:8 flat cr','31425','RmS','The Snag, to the left.'],
 'Trips Option':['trips','slant go sit:6 in:9 swl','34152','mb','The inside men find the hole, the back swings away from it.'],
 'Trips Shallow':['trips','go post drag dig:12 cl','34251','mLz','Three layers in the middle of the field.'],
 'Pin':['spread','post stop dig:12 drag cr','31425','DzL','The dig pulls the safety up, the post goes over his head.'],
 'TE Cross':['ace','go stop in cross -','4231','mB','Your tight end runs away from a linebacker.'],
 'Split Angle':['split','stop go fl out ar','54312','mz','Both backs out: one in the flat, one angling inside.'],
 // --- deep shots ---
 'Four Verts':['spread','go go bender seam cr','34215','DzL','Four men deep against three. One slot bends into the middle.'],
 'Switch Verts':['spread','swin swin swout swout cr','31425','DzmL','Inside and outside men trade places, then go.'],
 'Verts Trips':['trips','go go seam bender cl','43215','DzL','Three verticals on one side, one bends across.'],
 'Post Wheel':['gun','dig:12 post whip seam whr','25413','Dm','The post takes the corner with him and the back wheels behind it.'],
 'Wheel Lt':['gunl','post dig:12 whip seam whl','15423','Dm','The same shot down the left sideline.'],
 'Double Post':['spread','post post:9 drag flat cr','12354','Dz','Two posts on one safety.'],
 'Dig Post':['gun','post dig:13 seam flat cl','12435','DzL','He bites on the dig? Post.'],
 'Hitch and Go':['gun','hitchgo hitchgo in:7 stop cl','12435','Dm','They have been jumping the hitch. Make them pay.'],
 'Corner Strike':['nasty','corner corner drag seam -','2143','DR','Tight splits leave a whole sideline to run into.'],
 'Post Corner Shot':['single','pcorner pcorner seam flat -','1234','DR','He looks inside, then breaks for the pylon.'],
 'Corner Post':['gun','cpost stop seam flat cl','12435','Dm','He looks outside, then splits the safeties.'],
 'Deep Scissors':['trips','dig:14 post:10 corner:12 seam cl','32415','Dz','Post and corner cross at 12 yards.'],
 'Empty Verts':['emptyl','go go seam bender seam','34512','D2','Five men running. Somebody is one on one.'],
 'Yankee':['ace','post over - drag -','2143','DP','Two men, two deep routes, everybody else blocks.',{pa:1}],
 'Max Protect Go':['fb','go go - - -','12','Db','Eight men block. Two men go get it.'],
 'Chair Seam':['trips','stop chair seam sit:6 cl','24315','Dm','He breaks out short, then turns it up.'],
 // --- red zone and goal line ---
 'Goal Fade':['gun','fade:14 fade:14 in flat -','2134','GRm','Throw it up high to the corner of the end zone.'],
 'Goal Slants':['spread','slant slant arrow arrow -','2143','GRQ','Quick slants with rubs under them.'],
 'Rub Flat':['stack','in:4 in:4 flat flat -','4321','GRm','The front man gets in the way, the back man is free in the flat.'],
 'Goal Corner':['nasty','shortc shortc flat sit:5 -','2341','GRz','Corner and flat against one defender.'],
 'TE Pop':['jumbo','- shortc flat mid:8 -','423','GSP','Everybody crashes down. He pops out behind them.',{pa:1}],
 'PA Goal Flat':['jumbo','drag:5 flat fr - -','2314','GSP','They sell out for the run. Flip it to the flat.',{pa:1}],
 'TE Delay':['single','fade fade in delay -','4321','RGS','He blocks, counts to one, and slips out.'],
 'Back Corner':['twins','corner:7 fade:16 shortc drag cr','31425','Rm','Two corners at two depths.'],
 // --- screens ---
 'Bubble Screen':['gun','go hitch:3 bubble - -','3','CbB','Out to the slot man, with a blocker in front of him.'],
 'Bubble Screen Lt':['tripsl','hitch:3 go bubble - -','3','CbB','The same thing to the left.'],
 'Tunnel Screen':['trips','go tunnel - - -','2','CbL','He comes back inside behind his linemen.'],
 'Jailbreak Screen':['trips','go tunnel go - -','2','CbL','The line lets them through, and everybody runs out in front.'],
 'Slip Screen Rt':['gun','go go - - sr','5','CbL','Let the rush come, flip it over their heads to the back.',0,[-4.8,29.5]],
 'Slip Screen Lt':['gunl','go go - - sl','5','CbL','The same to the left.',0,[-4.8,23.5]],
 'TE Screen':['single','go go - tunnel -','4','CbX','Everybody watches the receivers. The big man has it behind the line.'],
 'Bunch Screen':['bunch','go - hitch now -','4','CbQ','Out to the back man of the bunch, with two in front of him.'],
 'Swing Screen':['gunl','- go - - swl','5','CbX','The back swings out wide with two blockers out there already.'],
 // --- play action ---
 'PA Post Wheel':['offi','go post whr seam -','2341','PDm','Fake it, and the fullback wheels out of the backfield.',{pa:1}],
 'PA Flood':['single','post comeback deepout flat -','3421','PBz','Fake the run, then three levels on the right.',{pa:1}],
 'PA Leak':['single','over go drag leak -','4132','PXD','He blocks, drifts across, and nobody goes with him.',{pa:1}],
 'PA Dagger':['ace','dig:15 stop seam flat -','1324','PzL','The linebackers step up and the dig is right behind them.',{pa:1}],
 'PA Seams':['ace','hitch hitch seam seam -','3412','PzD','Two tight ends up the seams behind biting linebackers.',{pa:1}],
 'PA Deep Cross':['iform','over post in flat -','1234','PBD','The cross runs behind everyone who came up for the run.',{pa:1}],
 'PA Comeback':['wing','comeback comeback flat seam -','2143','PBm','Fake, drop, and hit him on the sideline.',{pa:1}],
 'PA Corner':['offi','go corner fr out -','2431','PRz','Corner over an out over the flat.',{pa:1}],
 'PA Glance':['pistol','glance stop flat sit:7 -','1423','PQb','A quick fake and a quick post.',{pa:1}],
 'PA Power Shot':['fb','go post:14 fr drag -','2143','PDS','It looks just like Power. It isn\'t.',{pa:1}],
 'PA TE Corner':['ace','post drag flat corner -','4132','PR','The tight end blocks for a beat and breaks to the corner.',{pa:1}],
 'PA Split Flat':['split','stop go fl drag -','3142','PSB','Fake to one back, throw to the other.',{pa:1}],
 // --- bootlegs: fake one way, roll the other ---
 'Naked Rt':['ace','over stop drag flat -','4312','OPBm','Nobody blocks the end. Get outside him and look for the flat.',{pa:1,boot:1},[-6.5,23]],
 'Naked Lt':['ace','stop over flat drag -','3421','OPBm','The same to the left.',{pa:1,boot:-1},[-6.5,30]],
 'Boot Flood Rt':['wing','cross comeback flat deepout -','3421','OPRz','Three levels in front of a quarterback on the move.',{pa:1,boot:1},[-6.5,23]],
 'Boot Slide Lt':['bootfb','comeback cross fl drag -','3421','OPSG','The fullback slides out the other way and turns around.',{pa:1,boot:-1}],
 // --- RPOs: a run, until the read defender says otherwise ---
 'RPO Stick':['gun','hitch fade flat stick -','43','Bbz','Run it, or throw the stick if he comes down.',{run:1,rpo:1}],
 'RPO Glance':['gunl','seam glance:5 - - -','2','BbD','Run it, or throw the quick post behind the linebacker.',{run:1,rpo:1}],
 'RPO Pop':['single','go go hitch sit:5 -','43','Bb','The tight end pops up right where the linebacker left.',{run:1,rpo:1}],
 'RPO Slant Flat':['spread','slant hitch flat hitch -','31','Bb','Two quick throws on the left if they load up for the run.',{run:1,rpo:1}],
 'RPO Bubble Lt':['tripsl','hitch:8 go bubble hitch:7 -','3','Bb','Run right, or throw the bubble on the left.',{run:1,rpo:1}],
 // --- inside runs ---
 'Duo':['ace','go go - - -','','BS','Double teams up front. The back picks the hole.',{run:1}],
 'Iso':['fb','go go - - -','','SG','The fullback leads him right up the middle.',{run:1}],
 'Trap':['single','seam seam - - -','','bBX','Let one come through and hit the hole he left.',{run:1},[-6,25]],
 'Split Zone':['wing','go go - - -','','BX','Zone one way, the wing comes back across to block.',{run:1},0,{3:[[0,-5]]}],
 'FB Dive':['fb','go go - - -','','SGU','The fullback takes it before anybody is ready.',{run:1,ho:3}],
 'FB Trap':['offi','go go - - -','','SbX','Everyone keys the deep back. The fullback has it.',{run:1,ho:3}],
 'Gun Draw':['spread','seam seam seam seam -','','Lb','Show pass, let them rush upfield, and go.',{run:1}],
 'Trips Draw':['tripsl','go seam seam seam -','','Lb','The Draw with three men pulling defenders out.',{run:1}],
 'Pistol Dive':['pistol','go go - - -','','BSU','Downhill from the pistol.',{run:1}],
 'Diamond Dive':['diamond','go go - - -','','SG','Two lead blockers and a full head of steam.',{run:1}],
 'Split Dive Rt':['split','go go - - -','','SB','Straight ahead behind the right side.',{run:1}],
 'Split Dive Lt':['split','go go - - -','','SB','The other back, behind the left side.',{run:1,ho:3}],
 'Bunch Zone':['bunch','go - - - -','','BR','Three blockers on the edge of the line.',{run:1}],
 'Goal Line Iso':['jumbo','- - - - -','','GS','Everybody is big. Go get a yard.',{run:1}],
 'Goal Line Power Rt':['jumbo','- - - - -','','GS','Behind the strong side.',{run:1},[-6.8,29.3]],
 'Goal Line Power Lt':['jumbo~','- - - - -','','GS','Behind the left side.',{run:1},[-6.8,23.7]],
 // --- outside runs ---
 'Crack Toss Rt':['nasty','go - - - -','','Bbz','The receivers crack down inside and he runs around them.',{run:1},[-5.5,33.5]],
 'Crack Toss Lt':['nasty~','- go - - -','','Bbz','The same to the left.',{run:1},[-5.5,19.5]],
 'Pitch Rt':['offi','go - - - -','','BR','The fullback leads him to the corner.',{run:1},[-6.5,31.4]],
 'Pitch Lt':['offi~','- go - - -','','BR','To the left, with the fullback in front.',{run:1},[-6.5,22]],
 'Stretch Rt':['single','go go - - -','','Bm','Stretch them sideways, then cut up when it opens.',{run:1},[-6.2,31]],
 'Stretch Lt':['single~','go go - - -','','Bm','The same to the left.',{run:1},[-6.2,22]],
 'Buck Sweep Rt':['wing','go - - - -','','BSm','Blockers out in front around the right end.',{run:1},[-5.5,32.5]],
 'Buck Sweep Lt':['wing~','- go - - -','','BSm','Around the left end.',{run:1},[-5.5,20.5]],
 'Pistol Stretch Rt':['pistol','go go - - -','','Bm','From the pistol he can go either way until the last second.',{run:1},[-6.2,31]],
 'Pistol Stretch Lt':['pistol~','go go - - -','','Bm','The same to the left.',{run:1},[-6.2,22]],
 'Goal Line Toss Rt':['jumbo','- - - - -','','GR','They pinch the middle, so go around.',{run:1},[-5,33]],
 'Goal Line Toss Lt':['jumbo~','- - - - -','','GR','Around the left side.',{run:1},[-5,20]],
 'Jet Sweep Rt':['twins','go go - - -','','BbX','Full speed across the formation and around the right end.',{run:1,ho:3},0,{3:[[-.5,10],[-1,18]]}],
 'Empty Jet Sweep':['empty','go go seam - -','','bX','Empty says pass. The jet says no.',{run:1,ho:5},0,{5:[[-.5,10],[-1,18]]}],
 // --- counters, options and quarterback runs ---
 'Gun Counter Rt':['gun','go go - - -','','BX','Steps left, goes right.',{run:1,ctr:1},[-5,23.5]],
 'Gun Counter Lt':['gunl','go go - - -','','BX','Steps right, goes left.',{run:1,ctr:-1},[-5,29.5]],
 'Wing Counter':['wing','go go - - -','','SXB','He starts away from the wing, then comes back behind him.',{run:1,ctr:1},[-6.5,23]],
 'Gun Read':['spread','go go hitch hitch -','','BbX','Read the end: he crashes, keep it. He stays, hand it off.',{run:1,opt:1}],
 'Trips Read':['trips','go - - - -','','BzX','Three blockers out there if the quarterback keeps it.',{run:1,opt:1},[-5,23.5]],
 'Diamond Read':['diamond','go go - - -','','SXG','Two lead blockers and a choice.',{run:1,opt:1}],
 'QB Counter Rt':['gun','go go - - -','','SX','The back goes left, the quarterback goes right.',{run:1,qbk:1,path:[[-.5,-2.5],[2,4],[12,6]]},[-5,29.5]],
 'QB Sweep Rt':['trips','go - - - -','','SRm','Everybody blocks to the right and he follows them.',{run:1,qbk:1,path:[[-2,7],[2,13],[12,15]]},[-5,30]],
 'QB Sweep Lt':['tripsl','- go - - -','','SRm','Everybody blocks to the left.',{run:1,qbk:1,path:[[-2,-7],[2,-13],[12,-15]]},[-5,23]],
 'Empty QB Draw':['empty','go go seam seam seam','','Lbm','Nobody in the box. Take the free yards.',{run:1,qbk:1,path:[[5,0],[12,0]]}],
 'Goal Line Keeper':['jumbo','- - - - -','','GSX','Fake the dive, and he goes around the end.',{run:1,qbk:1,path:[[-1.5,6],[3,11]]}],
 // --- motion ---
 'Motion Slants':['gun','slant slant slant flat cr','31245','QmB','He goes in motion. If a man follows him, it is man coverage.',0,0,{3:[[0,-5],[0,-10]]}],
 'Motion Flood':['gun','dig:12 go drag deepout fr','4531','zB','The back jogs out to the right late and makes it one too many over there.',0,[-5,23.5],{5:[[1,5],[2,10]]}],
 'Motion Cross':['spread','dig:12 go drag sit:7 cr','34125','mL','He gets a running start on his drag.',0,0,{3:[[0,-3],[0,-6]]}],
 'Motion Wheel':['gun','post dig:10 seam flat whr','51234','Dm','The tight end shifts in, the back wheels out behind him.',0,0,{4:[[0,-3]]}],
 'Motion Bunch':['gun','go corner drag flat cl','23415','mR','He motions in tight and a bunch appears out of nowhere.',0,0,{2:[[0,-4],[0,-6.5]]}],
 // --- tricks ---
 'Reverse Rt':['gunl','go - go - -','','T','The back goes left, the receiver comes back right.',{run:1,rev:2}],
 'Flea Flicker Post':['ace','post:16 go - over -','142','TD','Hand it off, get it back, throw it over everybody.',{run:1,flea:1}],
 'HB Pass Lt':['offi','go go - corner -','142','TD','He runs with it, then pulls up and throws.',{run:1,hbp:1},[-7,24]],
 'WR Pass Lt':['tripsl','- go - seam swr','245','TR','Out to the receiver behind the line. He can throw.',{wrp:3}],
 'Fake Jet Shot':['single','post go - seam cr','2415','TDXP','The sweep is a decoy and they all go with it.',{pa:1,fj:-1,ho:3},0,{3:[[0,-8],[0,-16]]}],
 'Hook Lateral Deep':['spread','stop:12 go whip seam -','132','T2L','He catches it, draws a crowd, and pitches it to the man behind him.',{hkl:[1,3]}],
 'Hail Mary Rt':['quads','go:40 go:42 go:40 go:38 go:38','32451','H','Everybody to the right corner. Good luck.']};
const P6NAMES=Object.keys(P6OFF);

// ---------- from a line to a play ----------
function p6Mk(s){const[form0,rt,rd,tags,,fl,rb,mo]=s,form=form0.replace('~',''),f=Object.assign({},P3F[form],P6F[form]);
 if(form!=form0){const at=i=>f[i]||[FOX[i],FOY[i]],q={1:at(2),2:at(1),3:at(3),4:at(4)};for(const i in q)f[i]=[q[i][0],53-q[i][1]]}if(rb)f[5]=rb;const rn=[],words=rt.split(' ');
 const p=FOX.map((x,i)=>{const[sx,sy]=f[i]||[x,FOY[i]],m=mo&&mo[i]||null,y0=sy+(m?m[m.length-1][1]:0);if(!(i>0&&i<6))return[sx,sy,[],-1,m];
  const[w,n]=words[i-1].split(':'),R_=P6R[w];if(!R_){rn[i]='';return[sx,sy,[],-1,m]}rn[i]=R_[0];
  // (a route can't leave the field: 2.5 yards from the sideline is as far as it goes)
  return[sx,sy,R_[1](+n||0,y0<26.5?1:-1).map(([a,b])=>[a,clamp(y0+b,2.5,50.5)-y0]),-1,m]});
 const o=Object.assign({p,run:0,ho:5},fl||{});if(o.path){p[0][2]=o.path;p[0][5]=1;delete o.path}
 o.form=P6FN[form];o.rn=rn;if(rd)o.rd=[...rd].map(Number);return o}
const p6Tags=s=>[...s].map(c=>P6T[c]).filter(Boolean);
function p6Load(){const on=feat('plays6');for(const n of P6NAMES){if(on)PRE[n]=p6Mk(P6OFF[n]);else delete PRE[n]}}
for(const n of P6NAMES)P3TAGS[n]=p6Tags(P6OFF[n][3]);
p6Load();{const _ot=optT;optT=function(k){_ot(k);if(k=='plays6')p6Load()}}

// a quarterback run's arrow follows the quarterback, not the back beside him
{const _pa=p5Arrows;p5Arrows=function(pl,nm,live){const q=pl&&pl.run&&pl.qbk&&pl.p&&pl.p[0];if(!q||!q[2].length)return _pa.call(this,pl,nm,live);const x=q[0],y=live&&live.qb?live.qb[1]:q[1];
 return[{k:'run',who:'QB',pts:[[x,y],...q[2].map(([a,b])=>[x+a,p5Cl(y+b)])],col:'#4ade80'}]}}

// ---------- what kind of play is it? (the playbook's groups, and the CPU's swaps) ----------
const P6K={quick:'Quick passes',mid:'Medium passes',deep:'Deep shots',screen:'Screens',pa:'Play action',boot:'Bootlegs',rpo:'RPOs',inside:'Inside runs',outside:'Outside runs',ctr:'Counters',opt:'Read options',qb:'Quarterback runs',trick:'Trick plays'};
function p6Kind(pl,n){if(!pl)return'mid';const t=offTags(n);
 if(pl.flea||pl.hbp||pl.rev||pl.wrp||pl.hkl||t.includes('Trick')&&!pl.boot)return'trick';
 if(pl.boot)return'boot';if(pl.rpo)return'rpo';if(pl.opt)return'opt';
 if(pl.run){if(pl.qbk)return'qb';if(pl.ctr)return'ctr';const h=pl.p[pl.ho||5];return/Toss|Sweep|Pitch|Outside|Stretch/.test(n)||(h&&(h[4]&&h[4].length||Math.abs(h[1]-26.5)>=4.4))?'outside':'inside'}
 if(pl.pa)return'pa';if(/screen/i.test(n))return'screen';if(t.includes('Quick game'))return'quick';if(t.includes('Deep shot')||t.includes('Hail Mary'))return'deep';
 const d=pl.p.slice(1,6).map(e=>e[2].length?e[2][e[2].length-1][0]:null).filter(x=>x!=null).sort((a,b)=>a-b),m=d[d.length>>1]||0;return m<=7?'quick':m>=17?'deep':'mid'}

// ---------- the CPU ----------
// Its own picking (which rolls among whatever is in the book) sees only the plays it knew before; then it may swap.
const P6SWAP=.62;let P6HIDE=0;
function p6Hidden(book,names,fn){if(P6HIDE||!names.some(n=>book[n]))return fn();const sv=names.filter(n=>book[n]).map(n=>[n,book[n]]);P6HIDE++;sv.forEach(([n])=>delete book[n]);
 try{return fn()}finally{sv.forEach(([n,v])=>{book[n]=v});P6HIDE--}}
// plays of the same kind, the ones that fit the same situations first
function p6Cousin(n){const pl=PRE[n];if(!pl)return n;const k=p6Kind(pl,n),t=offTags(n),goal=t.includes('Goal line'),hm=t.includes('Hail Mary'),near=((G.dir>0?110:10)-P.L)*G.dir<=6||G.ytg<=1;
 const c=P6NAMES.filter(x=>PRE[x]&&!CP[x]&&p6Kind(PRE[x],x)==k).map(x=>{const u=offTags(x);if((u.includes('Hail Mary'))!=hm||(u[0]=='Goal line'&&!goal&&!near))return null;return[x,1+u.filter(z=>t.includes(z)).length*1.5]}).filter(Boolean);
 if(!c.length)return n;let r=rnd()*c.reduce((s,x)=>s+x[1],0);for(const[x,w]of c)if((r-=w)<=0)return x;return n}
{const _cp=cpuPlay;cpuPlay=function(...a){if(!feat('plays6')||!G||!P)return _cp.apply(this,a);let n=p6Hidden(PRE,P6NAMES,()=>_cp.apply(this,a));
 try{if(!P.kr&&PRE[n]&&!PRE[n].qsn&&rnd()<P6SWAP)n=p6Cousin(n)}catch(e){console.error(e)}return n}}

// ---------- the coach ----------
// Goal line plays are for the goal line, and his other suggestions to you are different kinds of plays, not three sweeps.
{const _cs=coachSit;coachSit=function(off,side,...a){const s=_cs.call(this,off,side,...a);try{if(s&&feat('plays6')){const add=(t,v,y)=>{s.w[t]=(s.w[t]||0)+v;if(y)s.why[t]=y};
  if(s.dg>10&&G.ytg>2)add('Goal line',-1.5);if(!off)add('Red zone',s.dg<=15?2.5:-4,s.dg<=15?'they are in the red zone':'')}}catch(e){console.error(e)}return s}}
{const _c0=coachSug0;coachSug0=function(off,side,...a){const r=_c0.call(this,off,side,...a);try{if(side!='U'||!feat('plays6'))return r;const all=off?allP():DALL(),kd=s=>off?p6Kind(all[s.n],s.n):d6Kind(all[s.n],s.n),out=[],rest=[],seen=new Set();
  r.forEach(s=>{const k=kd(s);if(seen.has(k))rest.push(s);else{seen.add(k);out.push(s)}});return out.concat(rest)}catch(e){console.error(e)}return r}}
