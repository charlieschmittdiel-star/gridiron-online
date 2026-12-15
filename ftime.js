'use strict';
// Timing sliders for Gridiron Lab (Settings page, "Timing"):
//  Kick meter speed: the power meter and accuracy needle on field goals, extra points and punts.
//  Defense timing windows: how long Intercept (E), Swat (R) and the Hit stick (F) stay active after you press them.
//  Catch timing window: the PERFECT / GOOD windows of the timed catch in career mode.
//  Street ball shot meter speed: the shot meter in Neighborhood street basketball.
// Lower speed = slower and easier; a bigger window = easier. Saved in this browser for every save.
// Wraps kickTick, hit, bkStep and settingsUI, and the CTM catch windows.
const ftK=(k,d)=>clamp(ltNum(k,d==null?1:d),.4,2.5);
{const _kt=kickTick;kickTick=function(dt,...a){const kk=P&&P.kk,m=kk&&kk.m2;const on=kk&&kk.u&&G.phase=='kick'&&((m&&!m.done)||(!m&&(kk.st=='pow'||kk.st=='acc')));return _kt(on?dt*ftK('fKick'):dt,...a)}}
{const _h=hit;hit=function(k){const c=typeof cd!='undefined'?cd:null,b=c?[c.hawk,c.swat,c.hs]:null;const r=_h(k);
  try{if(c&&c===cd){const w=ftK('fDefW');if(w!==1){if(c.hawk>0&&c.hawk!==b[0])c.hawk*=w;if(c.swat>0&&c.swat!==b[1])c.swat*=w;if(c.hs>0&&c.hs!==b[2])c.hs*=w}}}catch(e){}return r}}
if(typeof CTM!='undefined'){const p0=CTM.perfect,g0=CTM.good;Object.defineProperty(CTM,'perfect',{get:()=>p0*ftK('fCatchW'),configurable:true});Object.defineProperty(CTM,'good',{get:()=>g0*ftK('fCatchW'),configurable:true})}
if(typeof bkStep=='function'){const _bk=bkStep;bkStep=function(dt){const r=_bk(dt);try{const S=SM;if(S&&S.held&&typeof HDK!='undefined'&&HDK[' '])S.meter=Math.min(1.6,Math.max(0,S.meter+dt/.8*(ftK('fStreet')-1)))}catch(e){}return r}}
{const _st=settingsUI;settingsUI=function(...a){const r=_st.apply(this,a);try{const h=[...$('modal').querySelectorAll('h3')].find(x=>x.textContent=='Cheats');
  const html=`<h3>Timing</h3>${ltSlider('fKick','Kick meter speed',.5,2,.05,1,'Power meter and accuracy needle on field goals, extra points and punts. Lower is slower and easier.',['Slower','Faster'])}
  ${ltSlider('fDefW','Defense timing windows',.5,2,.05,1,'How long Intercept, Swat and the Hit stick stay active after you press them. Higher is easier.',['Shorter','Longer'])}
  ${ltSlider('fCatchW','Catch timing window',.5,2,.05,1,'Career receivers: the PERFECT and GOOD windows for a timed catch. Higher is easier.',['Shorter','Longer'])}
  ${ltSlider('fStreet','Street ball shot meter speed',.5,2,.05,1,'The shot meter in Neighborhood street basketball. Lower is slower and easier.',['Slower','Faster'])}`;
  if(h)h.insertAdjacentHTML('beforebegin',html)}catch(e){}return r}}
