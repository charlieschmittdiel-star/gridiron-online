// Online test: the Online / Offline button in all three games. Not part of the game download.
//   node build/online-test/switch-test.js [--shots DIR]     (from the repo root, see franchise-test.js for the setup)
// Online goes to the online page, Offline comes back; saying no stays; an open league is saved and left properly.
const path=require('path'),fs=require('fs'),{setup,arg}=require('./lib.js'),SHOTS=arg('--shots',null);
const wait=async(p,f,a,ms)=>{const end=Date.now()+(ms||12000);while(Date.now()<end){try{if(await p.evaluate(f,a===undefined?null:a))return true}catch(e){}await new Promise(r=>setTimeout(r,60))}return false};
(async()=>{
 const T=await setup(),{check}=T,base=T.PAGE.split('/online/')[0],q='?'+T.PAGE.split('solo=1&')[1];
 const shot=async(p,n)=>{if(SHOTS){fs.mkdirSync(SHOTS,{recursive:true});await p.screenshot({path:path.join(SHOTS,n+'.png')})}};
 const at=(p,u)=>p.waitForURL(x=>x.pathname.endsWith(u),{timeout:15000}).then(()=>true,()=>false);
 const label=p=>p.$$eval('.onl',b=>b.map(x=>x.tagName+' '+x.textContent.trim()).join('|')).catch(()=>'none');
 // (one at a time: T.open reads T.PAGE)
 let line=Promise.resolve();const first=(name,home)=>line=line.then(()=>{T.PAGE=base+home;return T.open(name,{goName:name})});
 const game=async(name,home,on,league)=>{
  let yes=true;const p=await first(name,home);p.on('dialog',d=>(yes?d.accept():d.dismiss()).catch(()=>{}));p.setDefaultTimeout(15000);
  const paint=()=>p.evaluate(f=>{f?lobby():homeUI()},name=='football');
  if(name!='football'){check(/Online$/.test(await label(p)),name+': the first screen has the button too',await label(p));await shot(p,name+'-first');await p.evaluate(()=>newLeagueGo());await p.waitForTimeout(500)}
  await paint();check(await label(p)=='BUTTON Online',name+': offline, one button that says Online',await label(p));await shot(p,name+'-offline');
  await p.click('.side .onl');check(await at(p,on),name+': it goes to the online page',p.url());await p.waitForTimeout(1200);
  if(on!=league){await paint();check(await label(p)=='BUTTON Offline',name+': online, one button that says Offline',await label(p));await shot(p,name+'-online');
   await p.click('.side .onl')}
  else{await shot(p,name+'-start');await p.click('#onfov button:text-is("Offline")')}
  check(await at(p,home),name+': and back offline');
  // out of an open league
  await p.goto(base+league+q);
  if(name=='football'){await p.click('text=Create a league');await p.locator('.onfg button').nth(3).click();await wait(p,()=>ONF.on&&ONF.code);await p.click('text=Go to my team')}
  else{await p.waitForSelector('#crov button:text-is("Offline")');await shot(p,name+'-start');await p.click('#crov .go:text("New league")');await p.click('#crov .go:text("Next")');await p.locator('.crg button').nth(3).click();await wait(p,()=>CRT.on&&CRT.code);await p.click('text=Go to my team')}
  await p.waitForTimeout(500);check(await label(p)=='BUTTON Offline',name+': in a league it says Offline',await label(p));await shot(p,name+'-league');
  yes=false;await p.click('.side .onl');await p.waitForTimeout(500);check(p.url().includes(league)&&await p.evaluate(f=>!!(f?ONF.on:CRT.on),name=='football'),name+': saying no stays in the league');
  yes=true;await p.click('.side .onl');check(await at(p,home),name+': saying yes goes offline');
  await p.goto(base+league+q);check(await wait(p,f=>document.querySelectorAll(f?'#onfov .onfcode':'.crsv').length==1,name=='football'),name+': the league was saved')};
 await Promise.all([game('football','/index.html','/online/franchise.html','/online/franchise.html'),
  game('hoops','/hoops/index.html','/online/hoops.html','/online/hoops-league.html'),game('soccer','/soccer/index.html','/online/soccer.html','/online/soccer-league.html')]);
 await T.done()})().catch(e=>{console.error(e);process.exit(1)});
