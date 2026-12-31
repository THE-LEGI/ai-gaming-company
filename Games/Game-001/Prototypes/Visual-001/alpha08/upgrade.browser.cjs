// ALPHA 08C: the owner's preview is exchanged. The real page of Alpha 07 is played with a finger, then the page of 08C stands at the same address, and later the old one again.
//   node upgrade.browser.cjs [page]      W=320x568|360x640|360x740|412x915 one size (default 412x915)
// The game goes on where it was, the original world is shown, every landscape leaves it alone, nothing is earned twice, it starts without a network, and Alpha 07 can still read the save.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),page=require('./page.cjs'),G=require('../../../Development/web/game-core.js')
const file=path.resolve(process.argv[2]||__dirname+'/EF-Alpha08.html'),old=fs.readFileSync(__dirname+'/../alpha07/EF-Alpha07.html'),now=fs.readFileSync(file),[w,h]=(process.env.W||'412x915').split('x').map(Number),SAVE='ef-alpha-save',KEY='ef-alpha-landscape'
;(async()=>{const b=await chromium.launch(),errs=[],c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});let body=old
 await c.route('https://alpha.test/**',r=>r.fulfill({body:r.request().url().endsWith('/none')?'<!doctype html><title>nothing</title>':body,contentType:'text/html; charset=utf-8'}))
 const s=G.newState(Date.now());[['mine',44,3],['smelter',26,3],['depot',24,3]].forEach(([k,n,l])=>{s.machines[k].count=n;s.machines[k].level=l});s.money=5e7;s.research=['R00','R01'];s.lastSeen=Date.now()
 await c.addInitScript(([k,t])=>{if(self!==top||!/^(https|file):/.test(location.href))return;if(!localStorage.getItem(k))localStorage.setItem(k,t)},[SAVE,G.serialize(s)])
 const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});p.on('request',r=>{if(!/^(data|about|blob):|^https:\/\/alpha\.test\//.test(r.url())&&r.url()!=='file://'+file)errs.push('asked the network: '+r.url())})
 const L=page(p),{$,tap}=L,inner=()=>p.frames().find(x=>x!==p.mainFrame()),raw=()=>p.evaluate(k=>localStorage.getItem(k),SAVE)
 const ready=async()=>{await p.waitForFunction(()=>{const l=document.getElementById('loading'),f=document.getElementById('world');return (!l||l.hidden)&&f&&f.contentWindow.EFWorldPage&&f.contentWindow.EFWorldPage.cam},null,{timeout:60000});await p.waitForTimeout(700);if(await $('dialog').isVisible())await tap('dlgNo')}
 // leaving the page saves the game; what the save then says is compared
 const open=async page=>{body=page;await p.goto('about:blank');await p.goto('https://alpha.test/');await ready()},saved=async()=>{await p.goto('about:blank');const q=await c.newPage();await q.goto('https://alpha.test/none');const t=await q.evaluate(k=>localStorage.getItem(k),SAVE);await q.close();return JSON.parse(t)}
 const firm=t=>({machines:t.machines,research:t.research,contracts:{active:t.contracts.active&&{good:t.contracts.active.good,size:t.contracts.active.size,need:t.contracts.active.need,reward:t.contracts.active.reward},reserve:t.contracts.reserve,points:t.contracts.points,completed:t.contracts.completed},stage:t.company.stage,version:t.version})
 // what the rules of the game give for the time between two saves; the page may not have earned more, and at most a little less
 const fair=(a,z,what)=>{const t=(z.lastSeen-a.lastSeen)/1000,x=G.deserialize(JSON.stringify(a),a.lastSeen);G.simulate(x,t);const want=x.totalEarned-a.totalEarned,got=z.totalEarned-a.totalEarned;console.log(what+': '+t.toFixed(1)+' s, earned '+got.toFixed(0)+', by the rules '+want.toFixed(0));assert(got<=want*1.03+1&&got>=want*.85,what+' earned '+got+' instead of '+want)}
 try{
  await p.goto('https://alpha.test/');await ready();assert.equal(await p.evaluate(()=>typeof alphaLand),'undefined','this is not the page of Alpha 07')
  await L.row(0).tap();await p.waitForTimeout(700);await tap('contracts');await p.waitForTimeout(700);await p.locator('#offers-steel button').first().tap();await p.waitForTimeout(700);await tap('reserve-50');await tap('settings');await $('theme-night').tap();await tap('factory')
  const all=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),before=await all(),a=await saved();assert.equal(a.machines.mine.count,45);assert(a.contracts.active);assert.equal(a.contracts.reserve,.5)
  // the same address, the new page
  await open(now);assert.equal(await p.evaluate(()=>typeof alphaLand),'object');const l=await inner().evaluate(()=>({shown:EFWorldPage.landscape.shown,ok:EFWorldPage.landscape.ok,growth:EFWorldPage.R.ui.growth}));assert.equal(l.shown,'original');assert.equal(l.ok,true);assert.equal(l.growth.mine.count,45);assert.equal(l.growth.smelter.count,26)
  assert.match(await L.own(0).textContent(),/^45 /);await p.waitForFunction(()=>frames[0].EFWorldPage.env.dark>.5);const kept=await all();for(const k of Object.keys(before))if(k!==SAVE)assert.equal(kept[k],before[k],'setting '+k);assert.equal(await p.evaluate(k=>localStorage.getItem(k),KEY),null,'a landscape was stored without a choice')
  const z=await saved();assert.deepEqual(firm(z),firm(a));fair(a,z,'from Alpha 07 to 08C')
  // all landscapes, one after the other
  await open(now);for(const k of ['alpine','lowland','arid','original']){await p.waitForTimeout(450);await tap('settings');await $('land-'+k).tap();await p.evaluate(()=>{document.getElementById('message').textContent=''});await $('landApply').tap();await p.waitForFunction(k=>document.getElementById('loading').hidden&&frames[0].EFWorldPage.landscape.shown===k,k,{timeout:30000});await tap('factory');assert.match(await L.own(0).textContent(),/^45 /)}
  await p.waitForTimeout(450);await tap('settings');await $('land-lowland').tap();await $('landApply').tap();await p.waitForFunction(()=>document.getElementById('loading').hidden&&frames[0].EFWorldPage.landscape.shown==='lowland',null,{timeout:30000})
  const y=await saved();assert.deepEqual(firm(y),firm(z));fair(z,y,'five changes of the landscape')
  // and back: Alpha 07 reads the save of 08C
  await open(old);assert.equal(await p.evaluate(()=>typeof alphaLand),'undefined');assert.match(await L.own(0).textContent(),/^45 /);const o=await saved();assert.deepEqual(firm(o),firm(y));fair(y,o,'back in Alpha 07')
  // without a network, from the file
  await c.setOffline(true);await p.goto('file://'+file);await ready();assert.equal(await inner().evaluate(()=>EFWorldPage.landscape.shown),'original');assert.match(await L.own(0).textContent(),/^44 /)
  assert.deepEqual(errs,[]);console.log('PASS upgrade '+w+'x'+h+' — a game of Alpha 07 goes on in 08C, in every landscape and again in Alpha 07; nothing earned twice; starts without a network')
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
