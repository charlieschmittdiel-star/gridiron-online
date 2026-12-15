'use strict';
// Passing numbers follow the position a player is playing (Hardwood Lab, B17). The number over each teammate (and the
// 1-5 keys that pass to him) went by his listed position, so a forward subbed in at point guard still showed 3, two
// men could both be 3, and nobody was 1. Now each of the five spots on the court has a position: at tip-off the
// starters keep their own positions (when two starters share one, the spare one takes the open position nearest to
// his), and a player who comes in takes the position of the man he replaced. The number over him and the key that
// passes to him change to that position. Works with every way of subbing (the lineup screen, the old table, the
// coach's automatic changes). Always on (a fix). Wraps newGame, passPos and drawPlayer. Load it after h-subs.js.
// where (team, spot) plays: G.spPos[k][i]
function spAssign(k){const E=G.ent.filter(e=>e.t===k).sort((a,c)=>a.i-c.i),left=POS.slice(),out={};
 E.forEach(e=>{const j=left.indexOf(e.p.pos);if(j>=0){out[e.i]=e.p.pos;left.splice(j,1)}});
 E.forEach(e=>{if(out[e.i])return;const me=POS.indexOf(e.p.pos);left.sort((a,c)=>Math.abs(POS.indexOf(a)-me)-Math.abs(POS.indexOf(c)-me));out[e.i]=left.shift()||e.p.pos});return out}
function ppOf(e){try{if(!e||!G)return e&&e.p?e.p.pos:null;if(!G.spPos)G.spPos=[];if(!G.spPos[e.t])G.spPos[e.t]=spAssign(e.t);return G.spPos[e.t][e.i]||e.p.pos}catch(err){return e&&e.p?e.p.pos:null}}
{const _ng=newGame;newGame=function(...a){const g=_ng.apply(this,a);try{if(g){g.spPos=[];[0,1].forEach(k=>{const save=G;G=g;try{g.spPos[k]=spAssign(k)}finally{G=save}})}}catch(err){console.error(err)}return g}}
// 1-5 passes to the man playing that position
{const _pp=passPos;passPos=function(n){try{const e=G.ctl,b=G.b;if(!e||b.st!='held'||b.h!==e)return _pp(n);const pos=POS[n-1],r=onT(0).find(x=>x!==e&&ppOf(x)==pos);if(r)return passTo(e,r)}catch(err){console.error(err)}return _pp(n)}}
// the number over his head (and any position label drawn with him) shows the position he's playing
{const _dp=drawPlayer;drawPlayer=function(e,...a){const p=e&&e.p;if(!p||!G||!G.ent||!G.ent.includes(e))return _dp(e,...a);const pp=ppOf(e);if(!pp||pp===p.pos)return _dp(e,...a);
  const keep=p.pos;p.pos=pp;try{return _dp(e,...a)}finally{p.pos=keep}}}
