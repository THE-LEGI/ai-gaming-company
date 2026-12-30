// The new interface in a real browser (Chromium, touch): layout, day and night, full screen, light by the clock.  node design.browser.cjs [page] [screenshot folder]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),page=require('./page.cjs'),G=require('../../../Development/web/game-core.js')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha08.html'),shots=process.argv[3],html=fs.readFileSync(file,'utf8'),URL_='https://alpha.test/',T0=Date.UTC(2027,0,5,11)       // noon at the factory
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
  // every watcher for the back gesture is counted, in the page and in the picture
  await c.addInitScript(()=>{const C=window.CloseWatcher,all=window.watchers=[];if(C)window.CloseWatcher=class extends C{constructor(){super();all.push(this);this.live=true;this.addEventListener('close',()=>{this.live=false})}destroy(){this.live=false;super.destroy()}}})
  const {$,tap,layout,rest}=page(p),run=s=>p.clock.runFor(s*1000),text=id=>$(id).textContent(),world=fn=>p.evaluate('(()=>{const F=document.getElementById("world").contentWindow,E=F.EFWorldPage,D=F.document;return ('+fn+')()})()')
  const open=async()=>{await p.goto(URL_);assert(await $('loading').isVisible(),'covered until the light is right');await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000});await run(1)}
  const load=async s=>{await tap('import');await p.fill('#dlgCode',G.serialize(s));await run(.7);await $('dlgYes').tap();await run(.7);assert(await $('dialog').isHidden());await $('factory').tap();await run(4.5)}
  const theme=()=>p.evaluate(()=>document.documentElement.dataset.theme),light=async t=>{await tap('settings');await tap('theme-'+t);await $('factory').tap();await run(2)}
  // screenshots are taken with colour transitions at their end and one more frame of the picture after them
  const shot=async(name,frozen)=>{if(!shots)return;await p.waitForTimeout(950);if(!frozen)await run(.3);await p.waitForTimeout(120);await p.screenshot({path:shots+'/'+name+'-'+w+'x'+h+'.jpg',type:'jpeg',quality:84})}
  const frame=()=>rest().then(()=>p.evaluate(()=>[...document.querySelectorAll('#top,#settings,#stage,#goal,#choose,.unit,.unit button,.unit .machine,.unit .flow,.unit .gain,nav button')].map(e=>{const r=e.getBoundingClientRect();return [e.id||e.tagName,r.top,r.height].concat(e.matches('.flow,.gain')?[]:[r.left,r.width])})))
  const head=()=>p.evaluate(()=>['cash','rate'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.top,r.height]}))
  // --- light by the clock of the player: noon is day, 23:00 is night, without any choice
  await open();assert.equal(await theme(),'day');assert(await world('()=>E.env.daylight')>.9);const clock0=await world('()=>E.env.localCivilTime.h');assert(Math.abs(clock0-12)<.1,'the picture shows the hour of the factory '+clock0)
  const bright=()=>world('()=>{const s=D.getElementById("cv"),c=D.createElement("canvas");c.width=c.height=16;const x=c.getContext("2d");x.drawImage(s,0,0,16,16);return x.getImageData(0,0,16,16).data.reduce((a,v,i)=>i%4<3?a+v:a,0)/768}')
  await run(1);const noon=await bright()
  if(h===915){await p.clock.fastForward(11*3600e3);await run(3);assert.equal(await theme(),'night','23 o\'clock');assert(await world('()=>E.env.daylight')<.1);if(await $('dialog').isVisible()){await $('dlgYes').tap();await run(.7)}
   await p.goto('about:blank');await p.clock.fastForward(13*3600e3);await open();assert.equal(await theme(),'day','noon again');if(await $('dialog').isVisible()){await shot('6-rueckkehr-tag');await $('dlgYes').tap();await run(.7)}}
  // --- every kind of game: layout holds, and nothing moves when values change
  await load(GAMES.start());const still=await frame(),line=await head();let extra=0
  for(const [name,make] of Object.entries(GAMES)){await load(make())
   for(const mode of ['buy','upgrade'])for(const q of ['1','10','max']){await tap(mode);await tap('qty-'+q);await run(.3);await layout(name+' '+mode+' '+q);assert.deepEqual(await head(),line,name+': the top line hops');if(await text('rateNow'))extra++
    if(!await $('assigned').isVisible())assert.deepEqual(await frame(),still,name+' '+mode+' '+q+': something moved')}
   for(const k of ['research','contracts','company','settings']){await tap(k);await run(.4);await layout(name+' '+k)}
   await tap('company');for(const g of ['finance','production','research','contracts'])if(!await p.$eval('#sum-'+g,e=>e.parentNode.open))await $('sum-'+g).tap();await layout(name+' achievements')}
  assert(extra>5,'games with a second line '+extra)
  // every text a goal can have fits beside its count
  for(const [e,k,l,r] of [[0,[2,1,1],0,0],[0,[2,2,1],0,0],[0,[3,2,2],0,0],[0,[4,4,4],0,0],[0,[7,3,3],0,1],[2e6,[20,20,20],5,3],[2e8,[50,50,50],11,6]]){await load(quiet(game(e,k,l,r)));await layout('goal '+await text('objective'))}
  // --- both themes: same places, other colours, darker picture; pictures for the review
  await load(GAMES.contract());await tap('buy');await tap('qty-1');const day=await frame(),paint=()=>p.evaluate(()=>{const s=e=>getComputedStyle(document.querySelector(e));return [s('body').backgroundColor,s('.unit').backgroundColor,s('.unit button').backgroundImage,s('#cash').color]}),colours=await paint()
  for(const t of ['day','night']){const de=t==='day'?'tag':'nacht';await light(t);await p.waitForTimeout(950);assert.equal(await theme(),t);await load(GAMES.contract());await tap('buy');await tap('qty-1')
   // the income looks like something to tap; the longest amounts of all kinds fit into the top line and the line of the contract (the clock stands still: nothing writes over them)
   assert.deepEqual(await p.$eval('#rate',e=>{const c=getComputedStyle(e);return [c.textDecorationLine,c.textDecorationStyle,c.textDecorationColor===c.color]}),['underline','dotted',true])
   for(const [cash,rate,now,part] of [['999.999 Geld','+999.999,99 Geld/s','jetzt 999.999,99 (Auftrag)','999 Tsd.'],['999,99 Mio.','+999,99 Mio. Geld/s','jetzt 999,99 Mio. (Auftrag)','999 Mio.'],['999,99 Bio.','+999,99 Bio. Geld/s','jetzt 999,99 Bio. (Vorrat)','99.999']]){
    await p.evaluate(([cash,rate,now,part])=>{const put=(id,v)=>{document.getElementById(id).textContent=v},n=part.replace(' ','\u00a0');put('cash',cash);put('rate',rate);put('rateNow',now);put('ore',n);put('steel',n);put('assigned','Stahl: '+n+' frei · '+n+' reserviert · '+n+' geliefert\n100 % reserviert: kostet gerade 999.999,99 Geld/s')},[cash,rate,now,part])
    await layout('longest '+now);const s=await $('settings').boundingBox();assert(s.x+s.width<=w,'settings over the edge '+(s.x+s.width));assert.deepEqual(await head(),line)}
   await shot('1c-laengste-'+de,true);await run(.5)
   if(t==='night'){assert.deepEqual(await frame(),day,'night keeps every place');(await paint()).forEach((v,i)=>assert.notEqual(v,colours[i]));await run(1);const dark=await bright();assert(dark<noon*.6,'night picture '+dark+' '+noon)}
   await shot('1-fabrik-auftrag-'+de);for(const [k,n] of [['research','2-forschung'],['contracts','3-auftraege'],['company','4-firma'],['settings','5-einstellungen']]){await tap(k);await run(.4);await layout(t+' '+k);await shot(n+'-'+de)}
   await tap('company');await $('achCount').evaluate(e=>{const p=document.getElementById('panel');p.scrollTop+=e.getBoundingClientRect().top-p.getBoundingClientRect().top-20});if(!await p.$eval('#sum-finance',e=>e.parentNode.open))await $('sum-finance').tap();await shot('4b-erfolge-'+de)
   await tap('contracts');await run(.7);await tap('cancel');await run(.7);await shot('7-rueckfrage-'+de);const box=await $('dlgYes').boundingBox();assert(box.y+box.height<=h&&box.height>=48);await tap('dlgYes');await run(3);await shot('3b-angebote-'+de)
   await load(GAMES.example());await tap('buy');await tap('qty-1');await run(4);await shot('1-fabrik-'+de)
   // a purchase: message in the line of the goal, name and ring in the picture, nothing else added there
   await $('cards').locator('button:not(.look)').first().tap();await run(.6);assert.match(await text('message'),/^\+1 Bergwerk/);const m=await $('message').boundingBox(),k=await $('choose').boundingBox();assert(m.y+m.height<=k.y,'message over the choice');assert.deepEqual(await world('()=>E.R.growth.state().drawn'),[0,0,0]);await shot('1b-kauf-'+de)
   // a new stage
   {const s=game(60000,[9,10,10],3,2);G.updateCompany(s);s.money=1e5;await load(s);await tap('buy');await $('cards').locator('button:not(.look)').first().tap();await run(5);assert(await $('notice').isVisible());await layout('notice');await shot('8-neue-stufe-'+de);await $('noticeOk').tap();await run(4)}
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
  // --- the arrow keys move the picture at once, a question takes the keys over and gives them back; Escape and the back gesture do one step at a time
  await load(GAMES.example());{const X=async()=>(await world('()=>E.cameraState()')).X,key=async k=>{await p.keyboard.press(k);await run(.7)},big=()=>p.evaluate(()=>document.body.classList.contains('large')),ask=async()=>{await p.evaluate(()=>document.getElementById('income').onclick());await run(.7);assert(await $('dialog').isVisible())}
   const live=()=>p.evaluate(()=>[window,document.getElementById('world').contentWindow].map(F=>F.watchers.filter(x=>x.live).length)),back=i=>p.evaluate(i=>[window,document.getElementById('world').contentWindow][i].watchers.at(-1).requestClose(),i).then(()=>run(.7))
   await $('large').focus();await key('Enter');assert(await big());assert.deepEqual(await live(),[1,1]);let x=await X();await key('ArrowRight');await key('ArrowRight');assert(await X()>x+100,'arrow keys after entering')
   await ask();x=await X();await key('ArrowRight');assert.equal(await X(),x,'the picture moves behind the question');await key('Enter');assert(await $('dialog').isHidden(),'Enter answers');assert(await big());await key('ArrowLeft');assert(await X()<x-20,'the keys go back to the picture')
   await ask();await key('Escape');assert(await $('dialog').isHidden());assert(await big(),'one press, one step');assert.deepEqual(await live(),[1,1]);await key('Escape');assert(!await big());assert.deepEqual(await live(),[0,0]);assert.equal(await p.evaluate(()=>document.activeElement.id),'large')
   for(const i of [0,1]){await key('Enter');assert(await big());await ask();await back(i);assert(await $('dialog').isHidden());assert(await big(),'back answers the question first');await back(i);assert(!await big(),'back leaves the full screen');assert.deepEqual(await live(),[0,0])}
   for(let i=0;i<6;i++){await key('Enter');assert.deepEqual(await live(),[1,1]);if(i%2)await key('Escape');else await tap('large');await run(.7);assert(!await big());assert.deepEqual(await live(),[0,0],'left over')}
   // browsers without it, or where it fails: as before
   for(const kind of ['none','throws']){await p.evaluate(k=>{for(const F of [window,document.getElementById('world').contentWindow])F.CloseWatcher=k==='none'?undefined:class{constructor(){throw new Error('no')}}},kind);await tap('large');await run(1);assert(await big());await key('Escape');assert(!await big(),kind)}}
  // --- upright and sideways: the way back to the factory is whole in the normal picture; in full screen messages stand beside the buttons on the right
  for(const [a,z] of [[w,h],[h,w]]){await p.setViewportSize({width:a,height:z});await run(1.5);await world('()=>{E.cam.zoomBy(1.5);E.cam.zoomBy(1.5)}');await run(1)
   {const r=await world('()=>{const e=D.getElementById("zHome"),b=e.getBoundingClientRect();let n=0;for(let y=b.top+.5;y<b.bottom;y++)if(e.contains(D.elementFromPoint(b.left+24,y)))n++;return [n,b.right]}'),s=await $('world').boundingBox(),l=await $('large').boundingBox();assert.equal(r[0],48,'way back cut off '+a+'x'+z);assert(s.x+r[1]<=l.x,'over the full-screen button')}
   await p.evaluate(()=>document.getElementById('large').click());await run(1);await world('()=>E.cam.zoomBy(1.5)');await run(1)
   const over=await p.evaluate(()=>{const $=id=>document.getElementById(id),W=$('world').contentWindow,box=e=>e.getBoundingClientRect(),keys=[...W.document.querySelectorAll('#zoom button')].filter(e=>W.getComputedStyle(e).visibility==='visible').concat($('large'))
    $('award').textContent='4 Erfolge: Erster Kunde, Großverdiener, Maschinenpark und 1 weitere';$('message').textContent='Es fehlen über 1.000\u00a0Bio. Geld für 10 Stufen.';$('noticeTitle').textContent='Neue Firmenstufe: Industrieunternehmen';$('notice').hidden=false
    const out=keys.length===4?[]:['buttons '+keys.length];for(const id of ['award','message','notice']){const m=box($(id));if(m.left<0||m.top<0||m.right>innerWidth||m.bottom>innerHeight)out.push(id+' outside');for(const k of keys){const r=box(k);if(m.left<r.right&&r.left<m.right&&m.top<r.bottom&&r.top<m.bottom)out.push(id+' over '+k.id)}}
    if(box($('notice')).bottom>box($('award')).top)out.push('notice over award');return out});assert.deepEqual(over,[],a+'x'+z);await shot('9b-meldungen-'+(a>z?'quer':'hoch'),true)
   await p.evaluate(()=>{document.getElementById('message').textContent=''});await run(.7);await p.evaluate(()=>document.getElementById('large').click());await run(1);await world('()=>E.toFactory()');await run(1)}
  await p.setViewportSize({width:w,height:h});await run(1.5)
  // --- low windows and a phone held sideways: the page scrolls and every price can be pressed
  if(h===640)for(const [a,z] of [[360,560],[360,510],[640,360],[740,360]]){await p.setViewportSize({width:a,height:z});await p.waitForTimeout(150);for(const g of ['example','contract']){await load(GAMES[g]());await p.evaluate(()=>scrollTo(0,1e4));await run(.3)
   assert.deepEqual(await p.$$eval('.unit button:not(.look)',l=>l.map(e=>{const r=e.getBoundingClientRect();let n=0;for(let y=r.top+1;y<r.bottom;y++)if(e.contains(document.elementFromPoint(r.left+r.width/2,y)))n++;return n>=47})),[true,true,true],a+'x'+z+' '+g)
   await $('cards').locator('button:not(.look)').first().tap();await run(.3);const m=await $('message').boundingBox(),k=await $('cards').boundingBox();assert(m.y+m.height<=k.y+2,'message over the machines '+a+'x'+z)
   if(g==='contract'&&a===740)await shot('10-quer');await p.evaluate(()=>scrollTo(0,0))}}
  // --- calm motion: nothing slides or fades
  if(h===740)assert.deepEqual(await p.evaluate(()=>['html','.unit button'].map(q=>getComputedStyle(document.querySelector(q)).transitionProperty)),['none','none'])
  assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).filter(k=>!k.startsWith('ef-alpha-'))),[])
  assert.deepEqual(errs,[]);assert.deepEqual(req,[]);console.log('PASS',w+'x'+h);await c.close()
 }
 await b.close()})().catch(e=>{console.error(e.stack);process.exit(1)})
