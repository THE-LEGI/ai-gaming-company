// Contracts in a real browser (Chromium, touch): an Alpha 03 game goes on in Alpha 08.  node contracts.browser.cjs [page] [screenshot folder]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),page=require('./page.cjs')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha08.html'),shots=process.argv[3],now=fs.readFileSync(file,'utf8'),before=fs.readFileSync(__dirname+'/../alpha03/EF-Alpha03.html','utf8')
const URL_='https://alpha.test/'
;(async()=>{const b=await chromium.launch()
 for(const [w,h] of [[320,568],[360,640],[360,740],[412,915]].filter(v=>!process.env.W||process.env.W==v.join('x'))){
  let html=before
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE'}),errs=[],req=[]
  await c.route(URL_+'**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
  const p=await c.newPage()
  const answer=async id=>{await p.clock.runFor(700);await p.locator('#dlg'+id).tap();await p.clock.runFor(700)}       // a dialog takes no answer in its first 0.6 s, the page no tap in the 0.6 s after it
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(data|about|blob):/.test(r.url())&&!r.url().startsWith(URL_))req.push(r.url())})
  const T0=Date.UTC(2027,0,5,8);await p.clock.install({time:T0});await p.clock.pauseAt(T0+1000);await page.slow(c)
  const open=async()=>{await p.goto(URL_);await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000})}
  const text=id=>p.locator('#'+id).textContent(),run=s=>p.clock.runFor(s*1000),stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ef-alpha-save')))
  const {tap:press,row,layout}=page(p),tap=async id=>{await run(.7);await press(id)}
  const n=t=>Number(t.replace(/[^\d]/g,'')),shot=async(name,all)=>{if(shots&&(w===412||name.endsWith(w))){await run(3);await p.screenshot({path:shots+'/'+name+'.png',fullPage:!!all})}}
  // --- a game of Alpha 03 up to the laboratory
  await open();let rowOf=i=>p.locator('#rows button').nth(i);const wait=async i=>{for(let k=0;k<900&&!(await rowOf(i).getAttribute('class')).includes('can');k++)await run(1);await rowOf(i).tap()}
  await wait(0);await wait(0);await wait(1);await wait(2);await wait(0);await run(250);const old=await stored()
  html=now;rowOf=row;await open();{const s=await stored();assert.deepEqual([s.machines,s.research],[old.machines,old.research]);assert(s.money>=old.money);assert.match(await text('saveStatus'),/Geprüft/)}
  // --- locked
  await layout('buy');await tap('contracts');assert(await p.locator('#cLocked').isVisible());await layout('locked');await shot('1-gesperrt-'+w)
  await p.locator('#toResearch').tap();await wait(0);assert.match(await text('message'),/Aufträge geöffnet/)
  // --- offers
  await tap('contracts');assert.equal(await p.locator('#cOffers .row').count(),6);await layout('offers')
  const core=await p.evaluate(()=>{const s=GameCore.deserialize(localStorage.getItem('ef-alpha-save'),Date.now());return ['steel','ore'].flatMap(g=>GameCore.CONTRACT_SIZES.map(z=>GameCore.contractOffer(s,g,z)))})
  const shown=await p.$$eval('#cOffers .row',l=>l.map(e=>[e.querySelector('b').textContent,e.querySelector('.note').textContent,e.querySelector('.sub').textContent]))
  core.forEach((o,i)=>{assert.equal(n(shown[i][0]),o.need);assert.ok(shown[i][1].startsWith('Belohnung '+o.reward.toLocaleString('de-DE')+' Geld'));assert.equal(n(shown[i][2]),o.usual)})
  await run(4);await shot('2-angebote-'+w,true)
  // --- accept with a double tap: one contract, nothing else pressed
  const first=p.locator('#offers-steel button').first();await first.scrollIntoViewIfNeeded();const at=await first.boundingBox();await p.touchscreen.tap(at.x+at.width/2,at.y+at.height/2);await p.touchscreen.tap(at.x+at.width/2,at.y+at.height/2)
  let s=await stored();assert.deepEqual(s.contracts.active,{good:'steel',size:'small',need:core[0].need,reward:core[0].reward,delivered:0});assert.equal(s.contracts.reserve,0);assert(await p.locator('#dialog').isHidden());await layout('active')
  // --- reservation, deliveries, breakdown
  await tap('reserve-100');await run(15);assert.match(await text('assigned'),/reserviert.*\n100 % reserviert: kostet gerade [\d.]+ Geld\/s$/s);assert.equal(await p.locator('#reserve-100').getAttribute('aria-pressed'),'true')
  await tap('deliver');s=await stored();assert(s.contracts.active.delivered>0&&s.contracts.active.delivered<core[0].need);await run(6)
  {const part=(await text('assigned')).split('\n')[0].match(/[\d.]+/g).map(n);assert.equal(n(await text('steel')),part[0]+part[1]+part[2])}
  await layout('reserved');assert.equal(await p.locator('#deliver').evaluate(e=>getComputedStyle(e).visibility),'visible');await shot('3-aktiv-'+w,true)
  // --- reload keeps it; an hour away follows the reservation
  await tap('reserve-50');const kept=(await stored()).contracts;await open();assert.deepEqual((await stored()).contracts,kept)
  await p.goto('about:blank');await p.clock.fastForward(3600e3);await open();assert.match(await text('dlgText'),/Für den Auftrag reserviert: \+[\d.]+ Stahl\nDein Auftrag kann jetzt geliefert werden/);s=await stored();assert.equal(s.contracts.active.delivered,kept.active.delivered);assert.equal(s.contracts.completed,0);assert(Math.abs(s.contracts.held+kept.active.delivered-core[0].need)<1e-6)
  await shot('4-zurueck-'+w);await answer('Yes')
  // --- cancel asks; then deliver and collect, each with a double tap
  await tap('contracts');await tap('cancel');const yes=await p.locator('#dlgYes').boundingBox();await tap('dlgNo');await run(.7)
  await p.evaluate(y=>{const c=document.getElementById('cancel');c.style.cssText='position:fixed;z-index:3;left:0;top:'+y+'px'},yes.y);await p.touchscreen.tap(yes.x+yes.width/2,yes.y+yes.height/2);await p.touchscreen.tap(yes.x+yes.width/2,yes.y+yes.height/2)
  await p.evaluate(()=>{document.getElementById('cancel').style.cssText=''});if(await p.locator('#dialog').isVisible())await tap('dlgNo');assert((await stored()).contracts.active,'cancelled by a double tap')
  const twice=async id=>{await run(.7);const e=p.locator('#'+id);await e.scrollIntoViewIfNeeded();const r=await e.boundingBox();for(let i=0;i<2;i++)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)}
  await twice('deliver');s=await stored();assert.equal(s.contracts.active.delivered,core[0].need);assert.equal(s.contracts.completed,0);await shot('5-fertig-'+w);await run(.7);await p.locator('#panel').evaluate(e=>{e.scrollTop=0})
  const m0=(await stored()).money,t0=await p.evaluate(()=>Date.now());await twice('collect');s=await stored();assert.deepEqual([s.contracts.completed,s.contracts.points,s.contracts.active],[1,1,null]);const extra=s.money-m0-core[0].reward;assert(extra>=0&&extra<100,'paid once '+extra)
  assert.match(await text('message'),/Auftrag abgeschlossen: \+/);assert.equal(await text('rankStep'),'1 / 10 Punkte');await shot('6-abgeschlossen-'+w)
  await open();assert.equal((await stored()).contracts.completed,1)
  // --- cancel for real
  await tap('contracts');await run(.7);await p.locator('#offers-ore button').first().tap();await tap('deliver');await tap('cancel');await answer('Yes');assert.equal((await stored()).contracts.active,null)
  await tap('buy');assert(await row(0).isVisible());assert(await p.locator('#contractView').isHidden())
  // --- five- and six-digit amounts of a large contract stay on the screen
  {const code=await p.evaluate(()=>{const g=GameCore,s=g.newState(Date.now());s.totalEarned=2e6;s.research=['R00'];for(const id of g.MACHINE_IDS)s.machines[id]={count:40,level:7};g.acceptContract(s,'steel','large');s.contracts.active.delivered=168000;g.setReserve(s,.5);s.steel=98765;s.contracts.held=145659;g.updateCompany(s);g.stageSeen(s);return g.serialize(s)})
   await tap('import');await p.fill('#dlgCode',code);await answer('Yes');await tap('buy');await run(1);assert.match(await text('assigned'),/^Stahl: [\d.]{5,6} frei · 1\d\d\u00a0Tsd\. reserviert · 168\u00a0Tsd\. geliefert\n/);await layout('large contract');await shot('7-gross-'+w);await tap('contracts');await layout('large contract in full')}
  assert.deepEqual(errs,[]);assert.deepEqual(req,[]);console.log('PASS',w+'x'+h);await c.close()
 }
 await b.close()})().catch(e=>{console.error(e.stack);process.exit(1)})
