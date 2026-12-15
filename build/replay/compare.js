// Compares two replay files from replay.js.
//   node build/replay/compare.js A.json B.json              same game? if not, the first frame that differs
//   node build/replay/compare.js --why A_state.json B_state.json   which values differ in two --dumpFile states
const fs=require('fs'),read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
if(process.argv[2]=='--why'){
 const a=read(process.argv[3]),b=read(process.argv[4]),out=[];
 const d=(x,y,p)=>{if(out.length>200)return;
  if(typeof x!=typeof y||Array.isArray(x)!=Array.isArray(y)||(x===null)!=(y===null)){out.push([p,x,y]);return}
  if(x&&typeof x=='object'){
   if(Array.isArray(x)){if(x.length!=y.length)out.push([p+'.length',x.length,y.length]);for(let i=0;i<Math.min(x.length,y.length);i++)d(x[i],y[i],p+'['+i+']');return}
   for(const k of new Set([...Object.keys(x),...Object.keys(y)])){if(!(k in x)||!(k in y))out.push([p+'.'+k,k in x?x[k]:'(absent)',k in y?y[k]:'(absent)']);else d(x[k],y[k],p+'.'+k)}return}
  if(x!==y)out.push([p,x,y])};
 d(a,b,'');const g={};for(const[p,x,y]of out){const k=p.replace(/\[\d+\]/g,'[]');(g[k]=g[k]||[]).push([x,y])}
 for(const k in g){const[x,y]=g[k][0],s=v=>String(typeof v=='object'?JSON.stringify(v):v).slice(0,60);console.log(`${k.padEnd(30)} ${String(g[k].length).padStart(3)}x  e.g. ${s(x)} | ${s(y)}`)}
 console.log(out.length?`${out.length} differences`:'no differences');process.exit(0)}
const a=read(process.argv[2]),b=read(process.argv[3]),n=Math.min(a.hashes.length,b.hashes.length);let d=-1;
for(let i=0;i<n;i++)if(a.hashes[i]!==b.hashes[i]){d=i;break}
if(d<0&&a.hashes.length==b.hashes.length)console.log(`SAME GAME: all ${n} frames match (${a.plays} plays, ${a.throws} throws)`);
else if(d<0)console.log(`match for ${n} frames, but one run is longer (${a.hashes.length} vs ${b.hashes.length})`);
else{console.log(`DIFFERENT from frame ${d} of ${n} (about ${(d/60).toFixed(1)} s in).`);
 console.log(`  To see why: run both again with --dumpAt ${d} --dumpFile X.json, then compare.js --why A.json B.json`);process.exitCode=1}
