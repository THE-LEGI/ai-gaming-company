// Real-browser check (Chromium, touch emulation): several sessions on one stored browser.  node browser.cjs [page] [screenshot folder]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha03.html'),shots=process.argv[3],html=fs.readFileSync(file,'utf8')
const URL_='https://alpha.test/',PRODUCTION={'endless-factory-save-5':'production save','endless-factory-settings':'production settings'}
;(async()=>{const b=await chromium.launch()
 for(const [w,h] of [[320,568],[360,740],[412,915]].filter(v=>!process.env.W||process.env.W==v[0])){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE'}),errs=[],req=[]
  await c.route(URL_+'**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
  const p=await c.newPage()
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(data|about|blob):/.test(r.url())&&!r.url().startsWith(URL_))req.push(r.url())})
  const T0=Date.UTC(2027,0,5,8);await p.clock.install({time:T0});await p.clock.pauseAt(T0+1000)     // time moves only when the test says so
  const loaded=async()=>{await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000})}
  const open=async()=>{await p.goto(URL_);await loaded()}
  const text=id=>p.locator('#'+id).textContent(),row=i=>p.locator('#rows button').nth(i),run=s=>p.clock.runFor(s*1000),dlg=p.locator('#dialog')
  const count=async i=>Number((await p.locator('#rows b').nth(i).textContent()).split('×')[1])
  const money=async()=>Number((await text('cash')).replace(/\D/g,''))
  const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ef-alpha-save')))
  const built=()=>p.evaluate(()=>{const E=document.getElementById('world').contentWindow.EFWorldPage;return {data:E.R.ui.growth,drawn:E.R.growth&&E.R.growth.state().units}})
  const away=async s=>{await p.goto('about:blank');await p.clock.fastForward(s*1000);await open()}
  const hidden=v=>p.evaluate(v=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>v});document.dispatchEvent(new Event('visibilitychange'))},v)
  const fits=async()=>{for(const id of ['dlgYes','dlgNo']){const e=p.locator('#'+id);if(await e.isHidden())continue;const r=await e.boundingBox();assert(r.x>=0&&r.x+r.width<=w&&r.y>=0&&r.y+r.height<=h&&r.height>=48&&r.width>=48,'dialog button on screen '+JSON.stringify(r))}}
  const shot=async(name,all)=>{if(shots&&w===412)await run(3);if(shots&&w===412)await p.screenshot({path:shots+'/'+name+'.png',fullPage:!!all})}
  // --- first start, with a production save lying in the same storage
  await open();await p.evaluate(o=>{for(const k in o)localStorage.setItem(k,o[k])},PRODUCTION)
  assert(await dlg.isHidden());assert.equal(await text('warn'),'');assert.match(await text('saveStatus'),/nächsten Öffnen/)
  // --- the Max offer stands still while the finger is on it, and that offer is what is bought
  await p.locator('#qty').tap();await p.locator('#qty').tap();await run(13)
  const offer=await row(0).textContent(),had=await count(0);assert.equal(offer,'+1\n12 Geld');const cdp=await c.newCDPSession(p)
  await row(0).scrollIntoViewIfNeeded();let r=await row(0).boundingBox();const touch=(type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]})
  await touch('touchStart');await run(3);assert.equal(await row(0).textContent(),offer,'offer moved under the finger');await touch('touchEnd')
  await p.waitForFunction(()=>/Bergwerk/.test(document.getElementById('message').textContent));assert.match(await text('message'),/\+1 Bergwerk/);assert.equal(await count(0),had+1)
  assert.equal((await stored()).machines.mine.count,2,'stored at once')
  await p.locator('#qty').tap();assert.equal(await text('qty'),'Menge ×1')
  // --- reload after purchase
  const wait=async i=>{for(let k=0;k<400&&!(await row(i).getAttribute('class')).includes('can');k++)await run(1);await row(i).tap()}
  await wait(1);await wait(2);await wait(0);await p.locator('#upgrade').tap();await wait(0);await p.locator('#research').tap()
  for(let k=0;k<900&&!(await row(0).getAttribute('class')).includes('can');k++)await run(1)
  await row(0).tap();assert.equal(await row(0).textContent(),'✓');assert(await p.locator('#qty').isDisabled());await run(2)
  const left=await stored(),shown=await money();await open()
  assert(await dlg.isHidden(),'a quick reload needs no dialog');assert.match(await text('saveStatus'),/Geprüft/)
  assert((await money())>=shown-1&&(await money())<=shown+80,'money after reload '+shown+' '+await money())
  assert.equal(await count(0),left.machines.mine.count);assert.equal(await count(1),left.machines.smelter.count);await p.locator('#upgrade').tap();assert.match(await p.locator('#rows .sub').nth(0).textContent(),/Tempo ×2/)
  await p.locator('#research').tap();assert.equal(await row(0).textContent(),'✓');await p.locator('#buy').tap();await run(2)
  {const g=await built();assert.equal(g.data.mine.count,left.machines.mine.count);assert.equal(g.data.mine.level,1);assert.deepEqual(g.drawn.mine,{extensions:[2,5,10,25].filter(t=>left.machines.mine.count>=t).length,beacons:1},'growth restored in the picture')}
  await shot('1-nach-neuladen')
  // --- closed for 3 h 20 min
  const before=(await stored()).money;await away(12000)
  assert(await dlg.isVisible());assert.equal(await text('dlgTitle'),'Willkommen zurück');assert.match(await text('dlgText'),/Du warst 3 h 20 min weg/);assert.match(await text('dlgText'),/Geld: \+[\d.]+\nErz: [+−][\d.]+ · Stahl: [+−][\d.]+/);await fits()
  await shot('2-willkommen-zurueck');if(shots&&w===320)await p.screenshot({path:shots+'/2b-willkommen-320.png'})
  const paid=await money();assert(paid>before+40000,'offline money '+paid);await p.locator('#dlgYes').tap();assert(await dlg.isHidden())
  await open();assert(await dlg.isHidden());assert((await money())-paid<100,'no second credit after reload')
  // --- switching applications
  const m0=await money();await hidden(true);await p.clock.fastForward(120000);await hidden(false);const m1=await money();assert(m1-m0>=900&&m1-m0<=1100,'two minutes '+(m1-m0));assert(await dlg.isVisible());await p.locator('#dlgYes').tap()
  for(let i=0;i<5;i++){await hidden(true);await hidden(false);await hidden(false)}assert((await money())-m1<20,'repeated switching')
  // --- damaged save: the copy in the database carries the game
  await run(6);const good=await stored()
  await p.evaluate(()=>{window.addEventListener('pagehide',()=>localStorage.setItem('ef-alpha-save',localStorage.getItem('ef-alpha-save').slice(0,60)))});await open()
  assert.match(await text('dlgText'),/aus der Sicherungskopie/);await fits();assert.equal(await count(0),good.machines.mine.count);assert((await money())>=Math.floor(good.money))
  assert.equal(await p.evaluate(()=>localStorage.getItem('ef-alpha-save-unreadable').length),60);await p.locator('#dlgYes').tap()
  // --- save code
  await p.locator('#export').tap();const code=await p.locator('#dlgCode').inputValue();assert(code.length>100);await fits();await p.locator('#dlgNo').tap()
  await p.locator('#import').tap();await p.locator('#dlgCode').fill('kaputt');await p.locator('#dlgYes').tap();assert(await dlg.isVisible());assert.match(await text('message'),/nicht gültig/)
  assert(await p.evaluate(()=>{const m=document.getElementById('message').getBoundingClientRect();return getComputedStyle(document.getElementById('message')).zIndex>getComputedStyle(document.getElementById('dialog')).zIndex&&m.height>0}),'message visible over the dialog')
  await p.locator('#dlgNo').tap()
  // --- reset only after confirming
  await p.locator('#reset').tap();await fits();await shot('3-neu-anfangen');await p.locator('#dlgNo').tap();assert.equal(await count(0),good.machines.mine.count)
  await p.locator('#reset').tap();await p.locator('#dlgYes').tap();assert.equal(await count(0),1);assert((await money())<10);await open();assert.equal(await count(0),1);assert((await money())<40)
  {const g=await built();assert(!g.data||g.data.mine.level===0)}
  // --- the code from before brings the game back
  await p.locator('#import').tap();await p.locator('#dlgCode').fill(code);await p.locator('#dlgYes').tap();assert(await dlg.isHidden());assert.equal(await count(0),good.machines.mine.count)
  await shot('4-ganze-seite',true)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scrolling')
  const sizes=await p.$$eval('button',l=>l.filter(e=>e.offsetParent).map(e=>[e.getBoundingClientRect().width,e.getBoundingClientRect().height]));assert(sizes.every(([x,y])=>x>=48&&y>=48),'48 px')
  // --- production keys untouched, only Alpha names used
  const keys=await p.evaluate(async()=>({local:Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)])),db:(await indexedDB.databases()).map(d=>d.name)}))
  for(const k in PRODUCTION)assert.equal(keys.local[k],PRODUCTION[k]);assert.deepEqual(Object.keys(keys.local).filter(k=>!(k in PRODUCTION)&&!k.startsWith('ef-alpha-')),[]);assert.deepEqual(keys.db,['ef-alpha-backup'])
  // --- an unreadable save and no copy
  // damaged from a page without the game: the running game would put a complete save in its place while leaving
  await c.route(URL_+'empty',r=>r.fulfill({body:'<p>',contentType:'text/html'}));await p.goto(URL_+'empty')
  await p.evaluate(()=>new Promise(done=>{localStorage.setItem('ef-alpha-save','{"half');localStorage.removeItem('ef-alpha-reset');const q=indexedDB.open('ef-alpha-backup');q.onsuccess=()=>{const t=q.result.transaction('saves','readwrite');t.objectStore('saves').clear();t.oncomplete=()=>{q.result.close();done()}}}))
  await open();const raw=()=>p.evaluate(()=>localStorage.getItem('ef-alpha-save'))
  assert.equal(await text('dlgTitle'),'Spielstand nicht lesbar');assert.equal(await p.locator('#dlgCode').inputValue(),'{"half');await fits()
  await p.locator('#dlgNo').tap();assert.match(await text('warn'),/angehalten/);await run(12);await hidden(true);await hidden(false);assert.equal(await raw(),'{"half','unreadable save overwritten')
  await open();assert.equal(await raw(),'{"half');await p.locator('#dlgYes').tap();assert.equal((await stored()).machines.mine.count,1);assert.equal(await text('warn'),'')
  assert.deepEqual(errs,[]);assert.deepEqual(req,[])
  await c.close()
  // --- storage refused (a sandboxed frame without an origin of its own): temporary, and said so
  for(const [sandbox,temporary] of [['allow-scripts',true],['allow-scripts allow-same-origin',false]]){
   const c2=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),e2=[]
   await c2.route(URL_+'**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:r.request().url().endsWith('/inner')?html:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe sandbox="'+sandbox+'" src="/inner" style="border:0;width:100%;height:100vh"></iframe>'}))
   const q=await c2.newPage();q.on('pageerror',e=>e2.push(e.message));await q.goto(URL_);const f=q.frameLocator('iframe')
   await f.locator('#saveStatus').filter({hasNotText:'Wird geladen'}).waitFor({timeout:120000})
   if(temporary){assert.match(await f.locator('#warn').textContent(),/nur vorübergehend/);assert.match(await f.locator('#saveStatus').textContent(),/Nicht gespeichert/)
    if(shots&&w===360)await q.waitForTimeout(4000);if(shots&&w===360)await q.screenshot({path:shots+'/5-nicht-speicherbar.png'})}
   else assert.equal(await f.locator('#warn').textContent(),'')
   await q.waitForTimeout(6500);await f.locator('#rows button').nth(0).tap();assert.match(await f.locator('#rows b').nth(0).textContent(),/× 2/,'playable')
   await q.reload();await f.locator('#saveStatus').filter({hasNotText:'Wird geladen'}).waitFor({timeout:120000})
   assert.match(await f.locator('#rows b').nth(0).textContent(),temporary?/× 1/:/× 2/);assert.deepEqual(e2,[]);await c2.close()
  }
  console.log('PASS',w+'x'+h)
 }
 await b.close()})().catch(e=>{console.error(e.stack);process.exit(1)})
