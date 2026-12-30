// The new interface in a real browser (Chromium, touch): layout, day and night, full screen, light by the clock.  node design.browser.cjs [page] [screenshot folder]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),page=require('./page.cjs'),G=require('../../../Development/web/game-core.js')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha06.html'),shots=process.argv[3],html=fs.readFileSync(file,'utf8'),URL_='https://alpha.test/',T0=Date.UTC(2027,0,5,11)       // noon at the factory
const game=(earned,counts,level,research)=>{const s=G.newState(T0);s.totalEarned=earned;s.research=G.RESEARCH_IDS.slice(0,research);G.MACHINE_IDS.forEach((id,i)=>{s.machines[id].count=counts[i];s.machines[id].level=level});return s}
const quiet=s=>{G.updateCompany(s);G.stageSeen(s);return s}
const GAMES={
 start:()=>game(0,[1,1,1],0,0),
 example:()=>{const s=quiet(game(42000,[9,20,20],3,2));s.money=5212;s.ore=1240;s.steel=310;return s},
 contract:()=>{const s=game(42000,[9,5,7],3,2);s.contracts.points=12;s.contracts.completed=4;s.steel=30;G.acceptContract(s,'steel','medium');G.deliver(s);G.setReserve(s,.5);quiet(s);s.money=20123;return s},
 stage3:()=>{const s=quiet(game(6e7,[33,40,31],8,5));s.money=987654;s.ore=99999;s.steel=99999;G.acceptContract(s,'ore','large');G.setReserve(s,1);return s},
 long:()=>{const s=quiet(game(2e6,[21,20,19],5,4));s.money=999999;s.ore=999999;s.steel=999999;return s},
 huge:()=>{const s=quiet(game(9.99e14,[388,377,366],33,10));s.money=9.8765e14;s.ore=9.87e14;s.steel=9.87e14;G.acceptContract(s,'steel','large');G.setReserve(s,.5);return s}
}
const only=process.env.W&&process.env.W.split('x').map(Number)
;(async()=>{const b=await chromium.launch()
 for(const [w,h] of [[320,568],[360,640],[360,740],[412,915]].filter(v=>!only||only[0]===v[0]&&only[1]===v[1])){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Europe/Berlin',reducedMotion:h===740?'reduce':'no-preference'}),errs=[],req=[]
  await c.route(URL_+'**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));const p=await c.newPage()
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(data|about|blob):/.test(r.url())&&!r.url().startsWith(URL_))req.push(r.url())})
  await p.clock.install({time:T0});await p.clock.pauseAt(T0+1000);await page.slow(c)
  const {$,tap,layout,rest}=page(p),run=s=>p.clock.runFor(s*1000),text=id=>$(id).textContent(),world=fn=>p.evaluate('(()=>{const F=document.getElementById("world").contentWindow,E=F.EFWorldPage,D=F.document;return ('+fn+')()})()')
  const open=async()=>{await p.goto(URL_);assert(await $('loading').isVisible(),'covered until the light is right');await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000});await run(1)}
  const load=async s=>{await tap('import');await p.fill('#dlgCode',G.serialize(s));await run(.7);await $('dlgYes').tap();await run(.7);assert(await $('dialog').isHidden());await $('factory').tap();await run(4.5)}
  const theme=()=>p.evaluate(()=>document.documentElement.dataset.theme),light=async t=>{await tap('settings');await tap('theme-'+t);await $('factory').tap();await run(2)}
  // screenshots are taken with colour transitions at their end and one more frame of the picture after them
  const shot=async name=>{if(!shots)return;await p.waitForTimeout(950);await run(.3);await p.waitForTimeout(120);await p.screenshot({path:shots+'/'+name+'-'+w+'x'+h+'.jpg',type:'jpeg',quality:84})}
  const frame=()=>rest().then(()=>p.evaluate(()=>[...document.querySelectorAll('#top,#settings,#stage,#goal,#choose,.unit,.unit button,.unit .machine,.unit .flow,.unit .gain,nav button')].map(e=>{const r=e.getBoundingClientRect();return [e.id||e.tagName,r.top,r.height].concat(e.matches('.flow,.gain')?[]:[r.left,r.width])})))
  // --- light by the clock of the player: noon is day, 23:00 is night, without any choice
  await open();assert.equal(await theme(),'day');assert(await world('()=>E.env.daylight')>.9);const clock0=await world('()=>E.env.localCivilTime.h');assert(Math.abs(clock0-12)<.1,'the picture shows the hour of the factory '+clock0)
  const bright=()=>world('()=>{const s=D.getElementById("cv"),c=D.createElement("canvas");c.width=c.height=16;const x=c.getContext("2d");x.drawImage(s,0,0,16,16);return x.getImageData(0,0,16,16).data.reduce((a,v,i)=>i%4<3?a+v:a,0)/768}')
  await run(1);const noon=await bright()
  if(h===915){await p.clock.fastForward(11*3600e3);await run(3);assert.equal(await theme(),'night','23 o\'clock');assert(await world('()=>E.env.daylight')<.1);if(await $('dialog').isVisible()){await $('dlgYes').tap();await run(.7)}
   await p.goto('about:blank');await p.clock.fastForward(13*3600e3);await open();assert.equal(await theme(),'day','noon again');if(await $('dialog').isVisible()){await shot('6-rueckkehr-tag');await $('dlgYes').tap();await run(.7)}}
  // --- every kind of game: layout holds, and nothing moves when values change
  await load(GAMES.start());const still=await frame()
  for(const [name,make] of Object.entries(GAMES)){await load(make())
   for(const mode of ['buy','upgrade'])for(const q of ['1','10','max']){await tap(mode);await tap('qty-'+q);await run(.3);await layout(name+' '+mode+' '+q)
    if(!await $('assigned').isVisible())assert.deepEqual(await frame(),still,name+' '+mode+' '+q+': something moved')}
   for(const k of ['research','contracts','company','settings']){await tap(k);await run(.4);await layout(name+' '+k)}
   await tap('company');for(const g of ['finance','production','research','contracts'])if(!await p.$eval('#sum-'+g,e=>e.parentNode.open))await $('sum-'+g).tap();await layout(name+' achievements')}
  // every text a goal can have fits beside its count
  for(const [e,k,l,r] of [[0,[2,1,1],0,0],[0,[2,2,1],0,0],[0,[3,2,2],0,0],[0,[4,4,4],0,0],[0,[7,3,3],0,1],[2e6,[20,20,20],5,3],[2e8,[50,50,50],11,6]]){await load(quiet(game(e,k,l,r)));await layout('goal '+await text('objective'))}
  // --- both themes: same places, other colours, darker picture; pictures for the review
  await load(GAMES.contract());await tap('buy');await tap('qty-1');const day=await frame(),paint=()=>p.evaluate(()=>{const s=e=>getComputedStyle(document.querySelector(e));return [s('body').backgroundColor,s('.unit').backgroundColor,s('.unit button').backgroundImage,s('#cash').color]}),colours=await paint()
  for(const t of ['day','night']){const de=t==='day'?'tag':'nacht';await light(t);await p.waitForTimeout(950);assert.equal(await theme(),t);await load(GAMES.contract());await tap('buy');await tap('qty-1')
   if(t==='night'){assert.deepEqual(await frame(),day,'night keeps every place');(await paint()).forEach((v,i)=>assert.notEqual(v,colours[i]));await run(1);const dark=await bright();assert(dark<noon*.6,'night picture '+dark+' '+noon)}
   await shot('1-fabrik-auftrag-'+de);for(const [k,n] of [['research','2-forschung'],['contracts','3-auftraege'],['company','4-firma'],['settings','5-einstellungen']]){await tap(k);await run(.4);await layout(t+' '+k);await shot(n+'-'+de)}
   await tap('company');await $('achCount').evaluate(e=>{const p=document.getElementById('panel');p.scrollTop+=e.getBoundingClientRect().top-p.getBoundingClientRect().top-20});if(!await p.$eval('#sum-finance',e=>e.parentNode.open))await $('sum-finance').tap();await shot('4b-erfolge-'+de)
   await tap('contracts');await run(.7);await tap('cancel');await run(.7);await shot('7-rueckfrage-'+de);const box=await $('dlgYes').boundingBox();assert(box.y+box.height<=h&&box.height>=48);await tap('dlgYes');await run(3);await shot('3b-angebote-'+de)
   await load(GAMES.example());await tap('buy');await tap('qty-1');await run(4);await shot('1-fabrik-'+de)
   // a purchase: message in the line of the goal, name and ring in the picture, nothing else added there
   await $('cards').locator('button').first().tap();await run(.6);assert.match(await text('message'),/^\+1 Bergwerk/);const m=await $('message').boundingBox(),k=await $('choose').boundingBox();assert(m.y+m.height<=k.y,'message over the choice');assert.deepEqual(await world('()=>E.R.growth.state().drawn'),[0,0,0]);await shot('1b-kauf-'+de)
   // a new stage
   {const s=game(60000,[9,10,10],3,2);G.updateCompany(s);s.money=1e5;await load(s);await tap('buy');await $('cards').locator('button').first().tap();await run(1);assert(await $('notice').isVisible());await layout('notice');await shot('8-neue-stufe-'+de);await $('noticeOk').tap();await run(4)}
   // full screen: the picture takes the whole window, the camera and its keys work, everything comes back
   await tap('large');await run(1.5);{const r=await $('world').boundingBox();assert.deepEqual([r.x,r.y,r.width,r.height],[0,0,w,h]);assert.deepEqual(await world('()=>[...D.querySelectorAll("#zoom button")].filter(e=>e.offsetParent).map(e=>[e.offsetWidth,e.offsetHeight,e.id]).slice(0,1)'),[[48,48,'zPlus']]);const x=await $('large').boundingBox();assert(x.y<80&&x.width>=48,'close button on top')}
   await shot('9-vollbild-'+de);const z=()=>world('()=>E.cam.z');await p.frameLocator('#world').locator('#zPlus').tap();await run(1);assert(await z()>1);await p.frameLocator('#world').locator('#zHome').tap();await run(1);assert.equal(await z(),1);await tap('large');await run(1);assert.deepEqual(await frame(),still,'back in place')
  }
  // --- a double tap presses only what was seen; Escape leaves the full screen, also after touching the picture, and answers a question first
  {const twice=async e=>{const r=await e.boundingBox(),x=r.x+r.width*.8,y=r.y+r.height/2;for(let i=0;i<2;i++){await p.touchscreen.tap(x,y);await run(.12)}await run(.7)},state=()=>p.evaluate(()=>[...document.querySelectorAll('[aria-pressed=true]')].map(e=>e.id).join())
   const was=await state();await tap('goal');await run(.7);assert(await p.$eval('#app',e=>e.inert));await twice($('dlgYes'));assert(await $('dialog').isHidden());assert.equal(await state(),was)
   await tap('large');await run(1);assert(await p.$eval('#cards',e=>e.inert));await twice($('large'));assert.equal(await state(),was,'full screen closed, nothing else opened')
   await tap('large');await run(1);await p.touchscreen.tap(w/2,h/2);await run(.7);await world('()=>F.focus()');await p.keyboard.press('Escape');await run(.7);assert.equal(await state(),was,'Escape');assert(!await p.$eval('#cards',e=>e.inert))
   await tap('goal');await run(.7);await p.keyboard.press('Escape');assert(await $('dialog').isHidden());await run(.7)}
  // --- low windows and a phone held sideways: the page scrolls and every price can be pressed
  if(h===640)for(const [a,z] of [[360,560],[360,510],[640,360],[740,360]]){await p.setViewportSize({width:a,height:z});await p.waitForTimeout(150);for(const g of ['example','contract']){await load(GAMES[g]());await p.evaluate(()=>scrollTo(0,1e4));await run(.3)
   assert.deepEqual(await p.$$eval('.unit button',l=>l.map(e=>{const r=e.getBoundingClientRect();let n=0;for(let y=r.top+1;y<r.bottom;y++)if(e.contains(document.elementFromPoint(r.left+r.width/2,y)))n++;return n>=47})),[true,true,true],a+'x'+z+' '+g)
   await $('cards').locator('button').first().tap();await run(.3);const m=await $('message').boundingBox(),k=await $('cards').boundingBox();assert(m.y+m.height<=k.y+2,'message over the machines '+a+'x'+z)
   if(g==='contract'&&a===740)await shot('10-quer');await p.evaluate(()=>scrollTo(0,0))}}
  // --- calm motion: nothing slides or fades
  if(h===740)assert.deepEqual(await p.evaluate(()=>['html','.unit button'].map(q=>getComputedStyle(document.querySelector(q)).transitionProperty)),['none','none'])
  assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).filter(k=>!k.startsWith('ef-alpha-'))),[])
  assert.deepEqual(errs,[]);assert.deepEqual(req,[]);console.log('PASS',w+'x'+h);await c.close()
 }
 await b.close()})().catch(e=>{console.error(e.stack);process.exit(1)})
