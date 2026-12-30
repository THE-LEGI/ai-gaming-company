// Pictures for the owner, taken from the packed game itself: only a small letter in the corner is added.  node pictures.cjs <folder>     PART=1..4 for one part
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),page=require('./page.cjs'),G=require('../../../Development/web/game-core.js')
const out=path.resolve(process.argv[2]||__dirname+'/evidence'),html=fs.readFileSync(__dirname+'/EF-Alpha07.html','utf8'),URL_='https://alpha.test/',T0=Date.UTC(2027,0,5,11)
const game=contract=>{const s=G.newState(T0);s.totalEarned=42000;s.research=G.RESEARCH_IDS.slice(0,2);[9,5,7].forEach((n,i)=>{const m=s.machines[G.MACHINE_IDS[i]];m.count=n;m.level=3});if(contract){s.contracts.points=12;s.contracts.completed=4;s.steel=30;G.acceptContract(s,'steel','large');G.deliver(s);G.setReserve(s,.5)}G.updateCompany(s);G.stageSeen(s);s.money=20123;return s}
// places are world points in design pixels (centre of the works 246 / 740) and a zoom
const LEFT=[-1230,850,1.05],MID=null,RIGHT=[1330,330,1.05]
const parts={
 1:[412,915,2,[['a','A','day'],['b','B','day'],['e','A','day',MID],['h','A','night']]],
 2:[412,915,2,[['d','A','day',LEFT],['f','A','day',RIGHT],['g','A','night',LEFT],['i','A','night',RIGHT]]],
 3:[1600,1045,1,[['c','A','day','whole']]],
 4:[320,568,2,[['a-320x568','A','day'],['b-320x568','B','day'],['e-320x568','A','day',MID],['d-320x568','A','day',LEFT],['f-320x568','A','day',RIGHT],['h-320x568','A','night'],['g-320x568','A','night',LEFT],['i-320x568','A','night',RIGHT]]],
 5:[320,568,2,[['j-320x568','A','day',undefined,true],['k-320x568','A','night',undefined,true]]]}
;(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch()
 for(const [k,[w,h,scale,list]] of Object.entries(parts))if(!process.env.PART||process.env.PART.includes(k)){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:true,isMobile:w<900,locale:'de-DE',timezoneId:'Europe/Berlin'});await c.route(URL_+'**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
  await p.clock.install({time:T0});await p.clock.pauseAt(T0+1000);const {$,tap}=page(p),run=s=>p.clock.runFor(s*1000),world=(fn,...a)=>p.evaluate('(()=>{const F=document.getElementById("world").contentWindow,E=F.EFWorldPage;return ('+fn+')(...'+JSON.stringify(a)+')})()')
  await p.goto(URL_);await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000});await run(1)
  await tap('import');await p.fill('#dlgCode',G.serialize(game(list[0][4])));await run(.7);await $('dlgYes').tap();await run(4)
  for(const [name,frame,light,place] of list){
   await $('factory').tap();await run(.6);await tap('settings');await tap('theme-'+light);await tap('frame-'+frame);await $('factory').tap();await run(2.5)
   if(place!==undefined){await $('large').tap();await run(1.5);if(place==='whole'){assert.equal(await world('()=>E.explore(false)&&E.explore(true,{whole:true})'),true,'overview');await run(6)}else if(place)await world('(x,y,z)=>{const b=E.R.base;E.cam.place([x*b.sc+b.ox,y*b.sc+b.oy],z)}',...place);await run(1)}
   for(let i=0;i<40&&await world('()=>!!(E.R.land.view.gaps||E.R.land.job)');i++)await run(.2)
   const letter=name[0];await p.evaluate(t=>{const d=document.createElement('div');d.id='letter';d.textContent=t;d.style.cssText='position:fixed;left:7px;bottom:4px;z-index:99999;font:600 15px system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none';(document.querySelector('dialog[open]')||document.body).append(d)},letter)
   await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:86});await p.evaluate(()=>document.getElementById('letter').remove());console.log(name)
   if(place!==undefined){await $('large').tap();await run(1.5)}}
  await c.close()}
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
