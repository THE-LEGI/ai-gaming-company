// Real-browser check (Chromium, touch emulation). node browser.cjs [page] [screenshot folder]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha01.html'),shots=process.argv[3]
;(async()=>{const b=await chromium.launch()
 for(const [w,h] of [[320,568],[360,740],[412,915]].filter(v=>!process.env.W||process.env.W==v[0])){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true}),p=await c.newPage(),errs=[],req=[]
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(file|data|about|blob):/.test(r.url()))req.push(r.url())})
  await p.clock.install();await p.goto('file://'+file)
  await p.waitForFunction(()=>document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000})
  const text=id=>p.locator('#'+id).textContent(),row=i=>p.locator('#rows button').nth(i),run=s=>p.clock.runFor(s*1000)
  const sizes=await p.$$eval('button',l=>l.map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height]));assert(sizes.every(([x,y])=>x>=48&&y>=48),'48 px')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scrolling')
  const r0=await row(0).boundingBox();assert(r0.y+r0.height<=h,'first purchase visible')
  await row(0).tap();assert.match(await text('message'),/Es fehlen/)
  await run(7);await row(0).tap();assert.equal(await text('rate'),'+4 Geld/s');assert.match(await text('chips'),/Bergwerk 2/)
  await run(1)       // the speed step travels to the picture as a message and its answer shows with the next refresh
  assert.equal(await p.evaluate(()=>document.getElementById('world').contentWindow.EFWorldPage.S.opt.speed),1)
  assert.match(await text('status'),/Laststufe 2/)
  if(shots&&w===412)await p.screenshot({path:shots+'/1-erster-kauf.png'})
  // zoom buttons and a two-finger pinch on the picture buy nothing
  const money=async()=>Number((await text('cash')).replace(/\D/g,'')),cash=await money(),chips=await text('chips'),f=p.frameLocator('#world')
  await f.locator('#zPlus').tap();const box=await p.locator('#world').boundingBox(),cdp=await c.newCDPSession(p),x=box.x+box.width/2,y=box.y+box.height/2
  const t=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+d,y,id:2}]:[]})
  await t('touchStart',20);for(let d=25;d<=80;d+=5)await t('touchMove',d);await t('touchEnd')
  assert(await money()>=cash,'zoom spent money');assert.equal(await text('chips'),chips);await run(1);await f.locator('#zHome').tap();await run(1)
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
  await vis(true);await p.clock.fastForward(120000);await vis(false);const after=await money();assert(after-before>=900&&after-before<=1100,'return '+(after-before))
  await vis(false);assert((await money())-after<20)
  await p.locator('#upgrade').tap();await wait(0);assert.match(await text('chips'),/\(×2\)/)
  await p.locator('#buy').tap();if(shots&&w===320){await p.evaluate(()=>scrollTo(0,0));await run(4)};if(shots&&w===320)await p.screenshot({path:shots+'/3-kleines-handy.png'})
  const world=await p.evaluate(()=>{const E=document.getElementById('world').contentWindow.EFWorldPage;return {t:E.S.t,count:E.W.count,spilled:E.S.spilled}})
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0)
  assert.deepEqual(errs,[]);assert.deepEqual(req,[])
  console.log('PASS',w+'x'+h,'world',JSON.stringify(world));await c.close()
 }
 await b.close()})().catch(e=>{console.error(e.message);process.exit(1)})
