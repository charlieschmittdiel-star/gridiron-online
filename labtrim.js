'use strict';
// Fewer switches on the Game features page (Hardwood Lab and Pitch Lab), like the football game: upgrades nobody turns
// off are taken off the page and stay on. Anything switched off in an older version goes back on.
// Shared by hoops/ and soccer/. Load it after lab3.js. It wraps featUI and leaves the original alone.
//  Basketball:
//  - Menus and saves:   catpage menu3 slots modelock navg autobk bigsave tut2 lobby2 postgame adv dnd
//  - Looks and sound:   model2 faces dunk2 side2 stad2 ballfx tired logos gfx3 sound2
//  - Smarter players:   smooth def2 off3
//  Soccer:
//  - Menus and saves:   catpage menu3 slots modelock navg autobk bigsave exitbtn tut2 lobby2 postgame adv phone hud3
//  - Looks and sound:   model2 faces side2 stad2 ballfx tired logos sound2 fchud
//  - Smarter players:   ai2 flow2 recv2 drib2 def3 fin2
const LTRIM=new Set((/\/soccer\//.test(location.pathname)?
 'catpage menu3 slots modelock navg autobk bigsave exitbtn tut2 lobby2 postgame adv phone hud3 model2 faces side2 stad2 ballfx tired logos sound2 fchud ai2 flow2 recv2 drib2 def3 fin2':
 'catpage menu3 slots modelock navg autobk bigsave tut2 lobby2 postgame adv dnd model2 faces dunk2 side2 stad2 ballfx tired logos gfx3 sound2 smooth def2 off3').split(' '));
{let ch=0;LTRIM.forEach(k=>{if(k in OPT){delete OPT[k];ch=1}});if(ch)optSave()}
{const _fu=featUI;featUI=function(...a){for(let i=HFEATS.length-1;i>=0;i--)if(LTRIM.has(HFEATS[i][1]))HFEATS.splice(i,1);return _fu.apply(this,a)}}
// "All off" leaves these on
{const _fa=featAll;featAll=function(...a){const r=_fa.apply(this,a);let ch=0;LTRIM.forEach(k=>{if(k in OPT){delete OPT[k];ch=1}});if(ch){optSave();try{ui3Apply()}catch(e){}featUI()}return r}}
