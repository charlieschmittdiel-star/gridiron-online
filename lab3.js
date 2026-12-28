'use strict';
// New menu look for Hardwood Lab and Pitch Lab, the same look as the football game: broadcast-style headings, a team
// banner at the top of each page, cleaner cards and tables, on/off switches and sharper buttons, in your team colors.
// The styles are in lab3.css (all scoped to body.ui3). This file turns them on and off with the "New menu look" switch,
// loads the two typefaces (Barlow Condensed and Barlow; without internet the menus fall back to system fonts), and
// passes your team colors to the styles. Shared by hoops/ and soccer/. Load it after the category file (h-cats.js or
// sc-cats.js). It wraps shell() and leaves the original alone.
const L3_GAME=/\/soccer[\/.-]/.test(location.pathname)?'soccer':'hoops';
{const add=[['Presentation','menu3','New menu look','Restyled menus like the football game: broadcast-style headings, a team banner, cleaner cards and tables, on/off switches and sharper buttons. Off: the old look.']];
 add.forEach(a=>{if(HFEATS.some(f=>f[1]==a[1]))return;let i=-1;HFEATS.forEach((f,j)=>{if(f[0]==a[0])i=j});HFEATS.splice(i<0?HFEATS.length:i+1,0,a)})}
try{const c=FCATS.find(x=>x[0]=='look');if(c&&!/\bmenu3\b/.test(c[2]))c[2]+=' menu3'}catch(e){}
(()=>{try{if(document.getElementById('ui3f'))return;const l=document.createElement('link');l.id='ui3f';l.rel='stylesheet';
 l.href='https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;0,800;1,700;1,800&family=Barlow:wght@400;500;600&display=swap';document.head.appendChild(l)}catch(e){}})();
// colors: "#abc" or "#aabbcc" to [r,g,b]; anything else gives null and the defaults stay
function l3rgb(c){const m=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c||'').trim());if(!m)return null;let h=m[1];if(h.length==3)h=h.split('').map(x=>x+x).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))}
const l3hex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
function l3Colors(){const b=document.body;if(!b)return;let c0=null,c1=null;try{const me=R&&R.t&&R.t[0];if(me&&me.col){c0=l3rgb(me.col[0]);c1=l3rgb(me.col[1])}}catch(e){}
 const st=b.style;if(!c0){['--t1','--t2','--t3','--t1b','--t2a'].forEach(k=>st.removeProperty(k));return}
 const lum=a=>(a[0]*.299+a[1]*.587+a[2]*.114);
 // a team color too dark to show on navy is lifted a little; the second color is the trim (gold if it is too dark too)
 let t1=c0;if(lum(t1)<55)t1=t1.map(v=>v+70);
 const t2=t1.map(v=>v*.55),t3=c1&&lum(c1)>90?c1:[255,209,74];
 st.setProperty('--t1',l3hex(t1));st.setProperty('--t2',l3hex(t2));st.setProperty('--t3',l3hex(t3));
 st.setProperty('--t1b',l3hex(t1)+'22');st.setProperty('--t2a',l3hex(t2)+'55')}
function ui3Apply(){const b=document.body;if(!b||!b.classList)return;const on=feat('menu3');b.classList.toggle('ui3',on);b.classList.toggle('g-'+L3_GAME,true);if(on)l3Colors()}
{const _sh=shell;shell=function(...a){try{ui3Apply()}catch(e){}return _sh.apply(this,a)}}
// flipping the switch on the Game features page (or All on / All off) changes the look right away
document.addEventListener('change',()=>{try{ui3Apply()}catch(e){}});
{const _fa=featAll;featAll=function(...a){const r=_fa.apply(this,a);try{ui3Apply()}catch(e){}return r}}
ui3Apply();
