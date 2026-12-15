'use strict';
// Gridiron Lab: trims switches off the Game features page that a player never needs.
// Each one stays ON for good (its default); only the switch goes away. Load right after opts.js.
//  - Old-look / plumbing:  catpage (page categories), menu3 (new menu look), bigsave (packed saves), fastsave (smoother saving)
//  - Save system:          slots, modelock (League or Career is picked per save, never switched)
//  - Duplicate:            kofc (kickoff fair catch, already covered by the Fair catch button)
//  - Needed by other ST:   stplays (special teams plays; the Special tab, coach and designer rely on it)
//  - Camera fixes:         pctrans (smooth player switching), pcstay (player camera stays on), lookease (smoother looking)
//  Round 2, upgrades nobody turns off:
//  - Looks and sound:      sound2 crowd2 field3 ballfx wx2 fieldv stad2 bench dirt model2 faces photos
//  - Animations:           run2 side2 pre2 xfera catchanim tkanim thanim ctanim anim4
//  - Menus and screens:    lobby2 glob2 gstats postgame drivec rpc pcard news2 dnd ed2 pe2 tut2
//  - Smarter players:      cover2 oline2 route2 tackle2 pocket2 look2 blk2 qbeyes catch2 tip2 tipint comeback angles dread bump ds2 cone2
//  - Flow fixes:           audf rtdef fa1 stbook stpre kfly ko2 fcbtn tobtn poheal mvfree
const TRIM=new Set(['catpage','menu3','bigsave','fastsave','slots','modelock','kofc','stplays','pctrans','pcstay','lookease',
 'sound2','crowd2','field3','ballfx','wx2','fieldv','stad2','bench','dirt','model2','faces','photos',
 'run2','side2','pre2','xfera','catchanim','tkanim','thanim','ctanim','anim4',
 'lobby2','glob2','gstats','postgame','drivec','rpc','pcard','news2','dnd','ed2','pe2','tut2',
 'cover2','oline2','route2','tackle2','pocket2','look2','blk2','qbeyes','catch2','tip2','tipint','comeback','angles','dread','bump','ds2','cone2',
 'audf','rtdef','fa1','stbook','stpre','kfly','ko2','fcbtn','tobtn','poheal','mvfree']);
// anything switched off in an older version goes back on
{let ch=0;TRIM.forEach(k=>{if(k in OPT){delete OPT[k];ch=1}});if(ch)optSave()}
{const _fu=featUI;featUI=function(...a){for(let i=FEATS.length-1;i>=0;i--)if(TRIM.has(FEATS[i][1]))FEATS.splice(i,1);return _fu.apply(this,a)}}
