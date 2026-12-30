// Pictures for the owner, taken from the packed game itself: only a small letter in the corner is added.  node pictures.cjs <folder>     PART=1..4 for some parts
// a..e the five looks of all three buildings, f..g by night, h a purchase over a milestone while the building is converted, i the buildings at different stages, j framing A, k full screen
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),page=require('./page.cjs'),G=require('../../../Development/web/game-core.js')
const out=path.resolve(process.argv[2]||__dirname+'/evidence'),html=fs.readFileSync(__dirname+'/EF-Alpha08.html','utf8'),URL_='https://alpha.test/',T0=Date.UTC(2027,0,5,11)
const game=(counts,money=20123)=>{const s=G.newState(T0);s.totalEarned=6e4 /* past the 50.000 of the stage "Fabrik": reached while waiting, its message would stand over the buildings */;s.research=G.RESEARCH_IDS.slice(0,3);counts.forEach((n,i)=>{const m=s.machines[G.MACHINE_IDS[i]];m.count=n;m.level=3});G.updateCompany(s);G.stageSeen(s);s.money=money;return s}
const all=n=>[n,n,n],small=k=>[320,568,2,k]
const parts={
 1:[412,915,2,[['a',all(1)],['b',all(20)],['c',all(40)],['d',all(60)],['e',all(80)]]],
 2:[412,915,2,[['f',all(1),{light:'night'}],['g',all(80),{light:'night'}],['h',[19,19,19],{buy:1,wait:1.3}],['i',[62,21,45]],['j',all(40),{frame:'A'}],['k',all(80),{large:true}]]],
 3:small([['a-320x568',all(1)],['b-320x568',all(20)],['c-320x568',all(40)],['d-320x568',all(60)],['e-320x568',all(80)]]),
 4:small([['g-320x568',all(80),{light:'night'}],['h-320x568',[19,19,19],{buy:1,wait:1.3}],['i-320x568',[62,21,45]]])}
;(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch()
 for(const [k,[w,h,scale,list]] of Object.entries(parts))if(!process.env.PART||process.env.PART.includes(k)){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Europe/Berlin'});await c.route(URL_+'**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
  await p.clock.install({time:T0});await p.clock.pauseAt(T0+1000);const {$,tap,row}=page(p),run=s=>p.clock.runFor(s*1000),world=fn=>p.evaluate('(()=>{const F=document.getElementById("world").contentWindow,E=F.EFWorldPage;return ('+fn+')()})()')
  await p.goto(URL_);await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000});await run(1)
  for(const [name,counts,o={}] of list){
   await tap('settings');await tap('theme-'+(o.light||'day'));await tap('frame-'+(o.frame||'B'));await tap('import');await p.fill('#dlgCode',G.serialize(game(counts)));await run(.7);await $('dlgYes').tap();await run(.7);await tap('buy');await run(4)
   if(o.large){await $('large').tap();await run(3)}if(o.buy!==undefined){await row(o.buy).tap();await run(o.wait)}
   for(let i=0;i<40&&await world('()=>!!(E.R.land.view.gaps||E.R.land.job)');i++)await run(.2)
   await p.evaluate(t=>{const d=document.createElement('div');d.id='letter';d.textContent=t;d.style.cssText='position:fixed;left:7px;bottom:4px;z-index:99999;font:600 15px system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none';document.body.append(d)},name[0]);await p.waitForTimeout(900)
   await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:86});await p.evaluate(()=>document.getElementById('letter').remove());console.log(name);await run(5);if(o.large){await $('large').tap();await run(1)}}
  await c.close()}
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
