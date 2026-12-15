'use strict';
// New menu look: switches the restyle in ui3.css on and off, and loads its two typefaces (Barlow Condensed for headings,
// numbers and buttons; Barlow for reading text). Without internet the menus fall back to system fonts and still work.
// Switch: "New menu look" on the Game features page. Off: the old menus, unchanged.
{const add=[['Presentation','menu3','New menu look','Restyled menus: broadcast-style headings, cleaner cards and tables, on/off switches and sharper in-game buttons. Off: the old look.']];
 add.forEach(a=>{if(FEATS.some(f=>f[1]==a[1]))return;let i=-1;FEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});FEATS.splice(i<0?FEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\bmenu3\b/.test(c[2]))c[2]+=' menu3'}catch(e){}
function ui3Apply(){const b=document.body;if(!b||!b.classList)return;b.classList.toggle('ui3',feat('menu3'))}
(()=>{try{if(document.getElementById('ui3f'))return;const l=document.createElement('link');l.id='ui3f';l.rel='stylesheet';
 l.href='https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=Barlow:wght@400;500;600&display=swap';document.head.appendChild(l)}catch(e){}})();
// ctlApply runs whenever a switch is flipped, so the look follows the switch right away
{const _ca=ctlApply;ctlApply=function(...a){const r=_ca.apply(this,a);try{ui3Apply()}catch(e){}return r}}
ui3Apply();
