// The ALPHA 02 gameplay check on this page (Chromium, touch emulation).  node gameplay.cjs [page] [screenshot folder]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha05.html'),shots=process.argv[3]
;(async()=>{const b=await chromium.launch()
 for(const [w,h] of [[320,568],[360,740],[412,915]].filter(v=>!process.env.W||process.env.W==v[0])){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true}),p=await c.newPage(),errs=[],req=[]
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(file|data|about|blob):/.test(r.url()))req.push(r.url())})
  const answer=async id=>{await p.clock.runFor(700);await p.locator('#dlg'+id).tap()}       // a dialog takes no answer in its first 0.6 s
  await p.clock.install();await p.goto('file://'+file)
  await p.waitForFunction(()=>document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000})
  const text=id=>p.locator('#'+id).textContent(),row=i=>p.locator('#rows button').nth(i),run=s=>p.clock.runFor(s*1000)
  const picture=fn=>p.evaluate(fn),built=()=>picture(()=>{const E=document.getElementById('world').contentWindow.EFWorldPage;return {data:E.R.ui.growth,drawn:E.R.growth&&E.R.growth.state().units}})
  const count=async i=>Number((await p.locator('#rows b').nth(i).textContent()).split('×')[1])
  const money=async()=>Number((await text('cash')).replace(/\D/g,''))
  const toastBelow=async()=>{const t=await p.locator('#message').boundingBox(),f=await p.locator('#world').boundingBox();assert(!t||t.y>=f.y+f.height,'message covers the picture')}
  const sizes=await p.$$eval('button',l=>l.filter(e=>e.offsetParent).map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height]));assert(sizes.every(([x,y])=>x>=48&&y>=48),'48 px')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scrolling')
  const r0=await row(0).boundingBox();assert(r0.y+r0.height<=h,'first purchase visible')
  await row(0).tap();assert.match(await text('message'),/Es fehlen/)
  await run(7);await row(0).tap();assert.equal(await text('rate'),'+4 Geld/s');assert.equal(await count(0),2);assert.match(await text('message'),/\+1 Bergwerk · 2 → 4 Geld\/s · Neuer Anbau/);await toastBelow()
  await run(1)       // the speed step travels to the picture as a message and its answer shows with the next refresh
  assert.equal(await p.evaluate(()=>document.getElementById('world').contentWindow.EFWorldPage.S.opt.speed),1)
  assert.match(await text('status'),/Laststufe 2/)
  {const b=await built();assert.equal(b.data.mine.count,2);assert.deepEqual(b.drawn.mine,{extensions:1,beacons:0},'first purchase visible in the picture')}
  if(shots&&w===412)await p.screenshot({path:shots+'/1-erster-kauf.png'})
  // zoom buttons and a two-finger pinch on the picture buy nothing
  const cash=await money(),mines=await count(0),f=p.frameLocator('#world')
  await f.locator('#zPlus').tap();const box=await p.locator('#world').boundingBox(),cdp=await c.newCDPSession(p),x=box.x+box.width/2,y=box.y+box.height/2
  const t=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]})
  await t('touchStart',20);for(let d=25;d<=80;d+=5)await t('touchMove',d);await t('touchEnd')
  assert(await money()>=cash,'zoom spent money');assert.equal(await count(0),mines);await run(1);await f.locator('#zHome').tap();await run(1)
  assert.equal(await p.evaluate(()=>document.getElementById('world').contentWindow.EFWorldPage.cam.z),1,'camera home')
  // reference route
  const wait=async(i,want)=>{for(let k=0;k<400&&!(await row(i).getAttribute('class')).includes('can');k++)await run(1);await row(i).tap();if(want)assert.equal(await text('rate'),want)}
  await wait(0);await wait(1);await wait(2);await wait(0)
  assert.match(await text('status'),/Dauerhaft 8 Geld/)
  await p.locator('#research').tap();await row(1).tap();assert.match(await text('message'),/Voraussetzung fehlt/)
  await run(200);await wait(0);assert.equal(await row(0).textContent(),'✓');assert(await row(0).isDisabled());await run(320);await wait(1);assert.equal(await row(1).textContent(),'✓')
  if(shots&&w===412)await p.screenshot({path:shots+'/2-forschung.png',fullPage:true})
  // away for two minutes: credited once
  const before=await money(),vis=hidden=>p.evaluate(v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))},hidden)
  await vis(true);await p.clock.fastForward(120000);await vis(false);const after=await money();assert.equal(await text('dlgTitle'),'Willkommen zurück');await answer('Yes');assert(after-before>=900&&after-before<=1100,'return '+(after-before))
  await vis(false);assert((await money())-after<20)
  await p.locator('#upgrade').tap();await wait(0);await run(1);assert.deepEqual((await built()).drawn.mine.beacons,1,'speed level visible');assert.match(await p.locator('#rows .sub').nth(0).textContent(),/Tempo ×2/)
  // bulk: ×10 is all or nothing, Max spends what it can; both reach the picture
  await p.locator('#buy').tap();await p.locator('#qty').tap();assert.equal(await text('qty'),'Menge ×10');assert.match(await row(2).textContent(),/\+10/)
  let before10=await count(2),had=await money();if(!(await row(2).getAttribute('class')).includes('can')){await row(2).tap();assert.match(await text('message'),/für 10 Stück/);assert.equal(await count(2),before10);assert(await money()>=had)}
  for(let k=0;k<900&&!(await row(2).getAttribute('class')).includes('can');k++)await run(1)
  before10=await count(2);had=await money();const price=Number((await row(2).textContent()).split('\n')[1].replace(/\D/g,''));await row(2).tap()
  assert.equal(await count(2),before10+10);assert(Math.abs(had-price-await money())<=1,'×10 price');assert.match(await text('message'),/\+10 Lager.*Neuer Anbau/);await toastBelow()
  await p.locator('#qty').tap();assert.equal(await text('qty'),'Menge Max');await run(120)
  const offered=Number((await row(1).textContent()).split('\n')[0].replace(/\D/g,'')),before1=await count(1);await row(1).tap();const got=await count(1)-before1;assert.equal(got,offered,'Max buys what it shows')
  await run(1);{const b=await built(),n=await count(1);assert.equal(b.data.smelter.count,n);assert.equal(b.drawn.smelter.extensions,[2,5,10,25].filter(t=>n>=t).length);assert.equal(b.data.depot.count,await count(2))}
  await p.locator('#research').tap();assert(await p.locator('#qty').isDisabled());await p.locator('#buy').tap();await p.locator('#qty').tap();assert.equal(await text('qty'),'Menge ×1')
  if(shots){await p.evaluate(()=>scrollTo(0,0));await run(3);await p.screenshot({path:shots+'/3-anbauten-'+w+'.png'})}
  const world=await p.evaluate(()=>{const E=document.getElementById('world').contentWindow.EFWorldPage;return {t:E.S.t,count:E.W.count,spilled:E.S.spilled}})
  assert.deepEqual(errs,[]);assert.deepEqual(req,[])
  console.log('PASS',w+'x'+h,'world',JSON.stringify(world));await c.close()
 }
 await b.close()})().catch(e=>{console.error(e.message);process.exit(1)})
