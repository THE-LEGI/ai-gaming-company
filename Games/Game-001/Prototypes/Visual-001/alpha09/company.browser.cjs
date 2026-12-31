// Company, achievements, guidance and messages in a real browser (Chromium, touch): an Alpha 05 game goes on in Alpha 08.  node company.browser.cjs [page] [screenshot folder]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),page=require('./page.cjs'),G=require('../../../Development/web/game-core.js')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha09.html'),shots=process.argv[3],now=fs.readFileSync(file,'utf8'),before=fs.readFileSync(__dirname+'/../alpha05/EF-Alpha05.html','utf8')
const URL_='https://alpha.test/',T0=Date.UTC(2027,0,5,8)
const game=(earned,each,level,research)=>{const s=G.newState(T0);s.totalEarned=earned;s.research=G.RESEARCH_IDS.slice(0,research);G.MACHINE_IDS.forEach(id=>{s.machines[id].count=each;s.machines[id].level=level});return s}
;(async()=>{const b=await chromium.launch()
 for(const [w,h] of [[320,568],[360,640],[360,740],[412,915]].filter(v=>!process.env.W||process.env.W==v.join('x'))){
  let html=before
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',reducedMotion:h===740?'reduce':'no-preference'}),errs=[],req=[]
  await c.route(URL_+'**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
  const p=await c.newPage()
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(data|about|blob):/.test(r.url())&&!r.url().startsWith(URL_))req.push(r.url())})
  await p.clock.install({time:T0});await p.clock.pauseAt(T0+1000);await page.slow(c)
  const open=async()=>{await p.goto(URL_);await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000})}
  const $=id=>p.locator('#'+id),text=id=>$(id).textContent(),run=s=>p.clock.runFor(s*1000),stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('ef-alpha-save')))
  const {tap:press,row,layout}=page(p),tap=async id=>{await run(.7);if(html===now)await press(id);else await $(id).tap()}
  const shot=async(name,all)=>{if(shots&&w!==360)await p.screenshot({path:shots+'/'+name+'-'+w+'.png',fullPage:!!all})},top=()=>p.locator('#panel').evaluate(e=>{e.scrollTop=0})
  const load=async s=>{await tap('import');await p.fill('#dlgCode',G.serialize(s));await tap('dlgYes');await run(.3)}
  // --- a game of Alpha 05 with an open contract, introduction finished
  const s0=game(42000,9,3,2);s0.money=20000;s0.contracts.points=12;s0.contracts.completed=4;s0.steel=30;G.acceptContract(s0,'steel','medium');G.deliver(s0);G.setReserve(s0,.5);G.updateCompany(s0)
  await open();await load(s0);const old=await stored();html=now;await open()
  {const s=await stored();for(const k of ['machines','research'])assert.deepEqual(s[k],old[k],k);assert.deepEqual(s.contracts.active,old.contracts.active);assert.deepEqual(s.company.achievements,old.company.achievements);assert(await $('award').isHidden());assert(await $('notice').isHidden())}
  assert.equal(await text('objective'),'Ziel: Fabrik');assert.match(await text('hint'),/Am wenigsten hast du: Bergwerk \(9 von 10\)/);await run(3);await layout('factory');await shot('1-fabrik')
  await tap('goal');await tap('dlgNo');assert((await $('companyView').boundingBox()).y<h*.5,'the section is in view');await layout('company');await run(3);await top();await shot('2-unternehmen',true)
  for(const g of ['finance','production','research','contracts'])await $('sum-'+g).tap()
  await layout('achievements');assert(await $('ach-contracts').isVisible());await $('achCount').scrollIntoViewIfNeeded();await $('achCount').evaluate(e=>{const p=document.getElementById('panel');p.scrollTop+=e.getBoundingClientRect().top-p.getBoundingClientRect().top-20});await shot('3-erfolge')
  // --- the stage is reached by a purchase; a double tap does not close the message unread
  const s1=game(60000,10,3,2);s1.machines.mine.count=9;s1.money=1e5;G.updateCompany(s1);await load(s1);assert(await $('notice').isHidden())
  await top();await tap('buy');await row(0).tap();assert(await $('notice').isHidden(),'over the building that is being improved');await run(4.8);assert(await $('notice').isVisible());assert.equal(await text('noticeTitle'),'Neue Firmenstufe: Fabrik')
  await $('noticeOk').tap();assert(await $('notice').isVisible(),'closed by a double tap');await layout('notice');await run(1);await shot('4-neue-stufe')
  await open();if(await $('dialog').isVisible())await tap('dlgYes');assert(await $('notice').isVisible(),'still there after a reload');await tap('noticeOk');assert(await $('notice').isHidden());assert.equal((await stored()).company.seen,1)
  await open();await run(1);assert(await $('notice').isHidden());assert(await $('award').isHidden())
  // --- grouped, not in the way of a tap
  const s2=game(60000,33,0,2);s2.company={...s1.company,stage:1,seen:1,achievements:['F1','R1']};s2.machines.mine.count=33;s2.money=1e6;s2.machines.mine.level=4;s2.machines.smelter.level=s2.machines.depot.level=4
  await load(s2);await tap('buy');await row(0).tap();assert.match(await text('award'),/Erfolg.*Maschinenpark/);assert.equal(await $('toasts').evaluate(e=>getComputedStyle(e).pointerEvents),'none');await shot('5-neuer-erfolg');await run(6);assert(await $('award').isHidden())
  // --- a double tap on "Schließen" does not press the button that lies under the message
  {const s=game(60000,10,3,2);s.money=1e6;s.company={stage:1,seen:0,steelMade:0,achievements:['F1','R1','P1']};await load(s);await tap('buy');await run(1)
   const at=await $('noticeOk').boundingBox(),x=at.x+at.width/2,y=at.y+at.height/2,pressed=()=>$('large').getAttribute('aria-pressed')
   await $('large').evaluate((e,[x,y])=>{e.style.cssText='position:fixed;z-index:4;right:auto;bottom:auto;left:'+(x-24)+'px;top:'+(y-24)+'px'},[x,y]);assert.equal(await pressed(),'false')
   await p.touchscreen.tap(x,y);await p.touchscreen.tap(x,y);assert(await $('notice').isHidden());assert.equal(await pressed(),'false','the button under the message was pressed')
   await run(.7);await p.touchscreen.tap(x,y);assert.equal(await pressed(),'true','the test must hit that button');await run(.7);await $('large').evaluate(e=>{e.click();e.style.cssText=''});assert.equal(await pressed(),'false')}
  // --- advanced: third stage, then the last one
  const s3=game(3.4e9,58,12,7);s3.money=5e6;s3.contracts.completed=26;s3.contracts.points=160;s3.company.steelMade=4e8;G.updateCompany(s3);G.stageSeen(s3);await load(s3);await tap('company');await layout('C03');await run(3);await top();await shot('6-fortgeschritten',true)
  const s4=game(15e9,75,14,10);G.updateCompany(s4);await load(s4);assert.match(await text('noticeTitle'),/Industrieimperium/);await layout('C04 message');await tap('noticeGo');assert.match(await text('nextTitle'),/Höchste Stufe/);await layout('C04');await run(3);await top();await shot('7-hoechste-stufe',true)
  await tap('buy');assert.match(await text('hint'),/Offene Erfolge: .*Gefragter Partner/);await layout('end')
  assert.deepEqual(errs,[]);assert.deepEqual(req,[]);console.log('PASS',w+'x'+h);await c.close()
 }
 await b.close()})().catch(e=>{console.error(e.stack);process.exit(1)})
