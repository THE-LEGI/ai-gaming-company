// Contracts on the packed page (DOM stand-in, storage stand-in). Every number is compared with GameCore.  node contracts.check.cjs [page]
const assert=require('node:assert/strict'),{open}=require('./standin.cjs'),G=require('../../../Development/web/game-core.js')
const page=process.argv[2]||__dirname+'/EF-Alpha09.html',alpha03=__dirname+'/../alpha03/EF-Alpha03.html',SAVE='ef-alpha-save',T=1.8e12
const storage=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){m.set(k,String(v))},removeItem:k=>m.delete(k)}}
const start=(store,time=T,file=page)=>open(file,{time,globals:{localStorage:store}})
const factory=o=>{const s=G.newState(T);s.research=['R00'];s.machines.mine.count=2;return Object.assign(s,o)}
const put=(s)=>{const d=storage();d.m.set(SAVE,G.serialize(s));return d}
const saved=d=>JSON.parse(d.m.get(SAVE)),core=d=>G.deserialize(d.m.get(SAVE),T*2)
const de=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2}),digits=t=>Number(t.replace(/[^\d]/g,''))
const later=(p,ms=700)=>p.clock(p.now()+ms),wait=(p,sec)=>{for(let i=0;i<sec;i++){later(p,1000);p.loop()}}
const SIZES=['small','medium','large'],offer=(p,good,size)=>p.get('offers-'+good).children[SIZES.indexOf(size)].nodes
const accept=(p,good,size)=>{later(p);offer(p,good,size)[3].onclick()}
const tap=(p,id)=>{later(p);p.click(id)}
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(b)),(m||'')+' '+a+' '+b)

{ // ---- locked
 const d=storage(),p=start(d);p.click('contracts');assert.equal(p.get('contractView').hidden,false);assert.equal(p.get('panel').hidden,false)
 assert.equal(p.get('cLocked').hidden,false);assert.equal(p.get('cOffers').hidden,true);assert.equal(p.get('cActive').hidden,true)
 for(const good of G.CONTRACT_GOODS)for(const size of SIZES)accept(p,good,size)
 assert.equal(saved(d).contracts.active,null,'no contract before the laboratory')
 p.click('toResearch');assert.equal(p.get('contractView').hidden,true);assert.equal(p.get('researchView').hidden,false);assert.equal(p.get('techs').children.length,10)
 console.log('PASS 1 — locked before the laboratory, with the way to research')}

{ // ---- the six offers, for several factories
 const states=[factory(),factory({machines:{mine:{count:9,level:2},smelter:{count:5,level:1},depot:{count:3,level:1}},research:['R00','R01','R03']})]
 states[1].contracts.points=35
 for(const s of states){const p=start(put(s));p.click('contracts');assert.equal(p.get('cOffers').hidden,false)
  for(const good of G.CONTRACT_GOODS)for(const size of SIZES){const o=G.contractOffer(s,good,size),[title,reward,usual,b]=offer(p,good,size)
   assert.match(title.textContent,new RegExp({small:'Klein',medium:'Mittel',large:'Groß'}[size]));assert.ok(title.textContent.endsWith(de(o.need)+(good==='ore'?' Erz':' Stahl')),title.textContent)
   assert.ok(reward.textContent.includes(de(o.reward)+' Geld')&&reward.textContent.includes(o.points+(o.points===1?'\u00a0Punkt':'\u00a0Punkte')),reward.textContent)
   assert.ok(usual.textContent.includes(de(o.usual)+' Geld'),usual.textContent);assert.equal(b.textContent,'Annehmen')}}
 console.log('PASS 2 — six offers with quantity, reward, normal sale and points as GameCore gives them')}

{ // ---- accepting: exactly the shown terms, one at a time, stored at once
 const s=factory({steel:50,ore:7}),d=put(s),p=start(d);p.click('contracts');const o=G.contractOffer(s,'steel','small')
 accept(p,'steel','small');const a=saved(d).contracts.active;assert.deepEqual(a,{good:'steel',size:'small',need:o.need,reward:o.reward,delivered:0},'stored at once')
 assert.equal(p.get('cOffers').hidden,true);assert.equal(p.get('cActive').hidden,false)
 accept(p,'ore','large');assert.deepEqual(saved(d).contracts.active,a,'a second contract')
 // partial delivery
 tap(p,'deliver');let c=core(d).contracts;assert.ok(c.active.delivered>=49&&c.active.delivered<o.need);assert.match(p.text('message'),/Stahl geliefert/)
 assert.equal(digits(p.text('cDelivered')),Math.floor(c.active.delivered));assert.equal(p.get('collect').hidden,true)
 assert.equal(digits(p.text('cNeed')),o.need);assert.equal(digits(p.text('cDelivered'))+digits(p.text('cLeft')),o.need);assert.match(p.text('cReward'),new RegExp(de(o.reward)+' Geld'));assert.equal(p.text('cPoints'),'1')
 assert.equal(p.get('cBar').value,Math.floor(100*c.active.delivered/o.need));assert.match(p.text('contractsMark'),/\d+ %/,'progress on the tab')
 p.click('collect');assert.equal(saved(d).contracts.completed,0,'nothing to collect yet')
 // terms stay fixed while the factory grows
 {const x=core(d);x.machines.mine.count=x.machines.smelter.count=x.machines.depot.count=50;const q=start(put(x));q.click('contracts');assert.equal(digits(q.text('cNeed')),o.need);assert.ok(q.text('cReward').includes(de(o.reward)))}
 console.log('PASS 3 — shown terms are booked, one contract at a time, partial delivery')}

{ // ---- reservation, and where the goods are
 const s=factory({steel:50});G.acceptContract(s,'steel','small');const d=put(s),p=start(d);p.click('contracts')
 assert.equal(p.get('reserve-0')['aria-pressed'],'true');tap(p,'reserve-100');let c=saved(d).contracts;assert.equal(c.reserve,1);assert.ok(c.held>=49);assert.equal(p.get('reserve-100')['aria-pressed'],'true')
 wait(p,10);p.autosave();let x=core(d);assert.ok(x.contracts.held>s.steel);const had=x.money;wait(p,5);p.autosave();assert.equal(core(d).money,had,'everything new is held back')
 assert.equal(p.text('rate'),'+4 Geld/s','the lasting income stays the main figure');assert.equal(p.text('rateNow'),'jetzt 0 (Auftrag)');assert.match(p.text('cReserveText'),/ Das kostet gerade 4 Geld\/s\.$/);assert.match(p.text('assigned'),/100 % reserviert: kostet gerade 4 Geld\/s$/)
 x=core(d);assert.ok(Math.abs(digits(p.text('cHeld'))-x.contracts.held)<1.001)
 // total = free + reserved + delivered, each counted once
 tap(p,'deliver');wait(p,3);p.autosave();x=core(d);const own=G.owned(x,'steel').total,parts=p.text('assigned').match(/([\d.]+) frei · ([\d.]+) reserviert · ([\d.]+) geliefert/).slice(1).map(digits);
 [x.steel,x.contracts.held,x.contracts.active.delivered].forEach((v,i)=>assert.ok(Math.abs(parts[i]-v)<1.001));assert.equal(digits(p.text('steel')),parts[0]+parts[1]+parts[2]);assert.equal(digits(p.text('steel')),Math.floor(own+1e-6))
 const m50=core(d).money;tap(p,'reserve-50');assert.equal(saved(d).contracts.reserve,0.5);wait(p,10);p.autosave();near(core(d).money-m50,2*10,'half is sold')
 assert.match(p.text('cReserveText'),/ Das kostet gerade 2 Geld\/s\.$/)
 const before=core(d);tap(p,'reserve-0');const after=core(d);assert.equal(after.contracts.held,0);assert.ok(after.steel+0.8>=before.contracts.held-1,'reserved goods come back');assert.doesNotMatch(p.text('assigned'),/kostet|Einkommen/)
 // fractions: a contract that is fully reserved must not look one piece short
 {const y=factory({steel:44.6});G.acceptContract(y,'steel','small');G.deliver(y);G.setReserve(y,1);G.simulate(y,200);const q=start(put(y));q.click('contracts');assert.equal(digits(q.text('cDelivered'))+digits(q.text('cHeld')),y.contracts.active.need);assert.equal(q.text('cLeft'),q.text('cHeld'));assert.equal(q.text('cState'),'Bereit zum Liefern')}
 console.log('PASS 4 — reservation none / 50 % / 100 %, stored at once, totals add up, lower income is explained')}

{ // ---- cancelling gives everything back, after a question
 for(const good of G.CONTRACT_GOODS){const s=factory({[good]:90.5});G.acceptContract(s,good,'large');G.setReserve(s,1);G.deliver(s);s[good]+=5;const d=put(s),p=start(d);p.click('contracts')
  tap(p,'cancel');assert.match(p.text('dlgTitle'),/abbrechen/);p.click('dlgNo');assert.ok(saved(d).contracts.active)
  p.clock(T);tap(p,'cancel');const plain=G.deserialize(G.serialize(s),T);G.simulate(plain,0.7);const total=G.owned(plain,good).total
  p.click('dlgYes');const x=saved(d);assert.deepEqual(x.contracts,{active:null,reserve:0,held:0,points:0,completed:0});near(x[good],total,good);assert.equal(p.get('cOffers').hidden,false)}
 // a double tap neither answers the question unread nor presses what is behind a dialog
 {const s=factory({steel:40});G.acceptContract(s,'steel','large');const d=put(s),p=start(d);p.click('contracts');tap(p,'cancel');p.press('dlgYes');assert.ok(saved(d).contracts.active,'cancelled unread');p.click('dlgNo')
  later(p);p.click('reset');p.press('dlgYes');assert.deepEqual(saved(d).research,['R00'],'reset unread');p.click('dlgNo')}
 for(const ready of [true,false]){const s=factory();if(ready){s.steel=200;G.acceptContract(s,'steel','small');G.deliver(s)}const d=put(s),p=start(d);tap(p,'contracts');later(p);p.hide(true);later(p,600e3);p.hide(false)
  assert.equal(p.text('dlgTitle'),'Willkommen zurück');p.click('dlgYes');p.press('collect');offer(p,'steel','small')[3].onclick();const c=saved(d).contracts;assert.equal(c.completed,0,'collected behind the dialog');assert.equal(!!c.active,ready,'accepted behind the dialog')}
 console.log('PASS 5 — cancelling asks first and returns delivered and reserved goods exactly')}

{ // ---- completion: paid once, also on a double tap; the reward is never collected by itself
 const s=factory({steel:500});G.acceptContract(s,'steel','small');s.contracts.points=9;const reward=s.contracts.active.reward,d=put(s),p=start(d);p.click('contracts')
 later(p);p.click('deliver');let x=saved(d);assert.equal(x.contracts.active.delivered,x.contracts.active.need);assert.equal(p.get('collect').hidden,false);assert.equal(p.get('deliver').hidden,true);assert.equal(p.get('cancel').hidden,true)
 p.click('collect');assert.equal(saved(d).contracts.completed,0,'the second tap of a double tap on delivering must not collect')
 later(p,30000);p.loop();p.autosave();assert.equal(saved(d).contracts.completed,0,'no automatic reward')
 later(p,0);p.loop();p.autosave();const m=saved(d).money;p.click('collect');x=saved(d);near(x.money,m+reward);assert.deepEqual([x.contracts.completed,x.contracts.points,x.contracts.active],[1,10,null])
 assert.match(p.text('message'),/Rang 1/);assert.ok(p.text('message').includes(de(reward)))
 p.click('collect');p.click('collect');for(const g of G.CONTRACT_GOODS)for(const z of SIZES)offer(p,g,z)[3].onclick()
 x=saved(d);near(x.money,m+reward,'paid twice');assert.equal(x.contracts.completed,1);assert.equal(x.contracts.active,null,'a double tap must not accept the next contract')
 const again=start(d,p.now());again.click('contracts');later(again);again.click('collect');near(saved(d).money,m+reward,'after a reload')
 // rank: shown as the core counts it
 for(const points of [0,9,10,35,550,5000]){const r0=factory();r0.contracts.points=points;r0.contracts.completed=7;const r=G.contractRank(r0),q=start(put(r0));q.click('contracts')
  assert.equal(q.text('rankTitle'),'Auftragsrang '+r.rank);assert.equal(q.text('rankStep'),r.points+' / '+r.next+' Punkte');near(q.get('rankBar').value,r.points/r.next);assert.match(q.text('rankHint'),new RegExp('\\+'+Math.round(r.bonus*100)+' %.*10 %'));assert.match(q.text('rankHint'),/7 abgeschlossen/)}
 console.log('PASS 6 — paid exactly once, no payment or acceptance by a double tap, rank and bonus as in GameCore')}

{ // ---- reload and offline
 const s=factory({steel:20});G.acceptContract(s,'steel','large');G.deliver(s);G.setReserve(s,0.5);s.contracts.points=12;s.contracts.completed=5;G.simulate(s,20);s.lastSeen=T
 const d=put(s);let p=start(d);assert.deepEqual(saved(d).contracts,s.contracts,'reload changes nothing')
 const want=G.deserialize(G.serialize(s),T);G.applyOffline(want,T+3600e3);p=start(d,T+3600e3);const x=saved(d);assert.deepEqual(x.contracts,want.contracts);near(x.money,want.money);assert.equal(x.contracts.active.delivered,20,'nothing is delivered by itself')
 const more=[G.owned(want,'steel').total-G.owned(s,'steel').total,want.contracts.held-s.contracts.held].map(Math.floor);assert.match(p.text('dlgText'),new RegExp('Stahl: \\+'+de(more[0])+'\\n'));assert.match(p.text('dlgText'),new RegExp('Für den Auftrag reserviert: \\+'+de(more[1])+' Stahl'))
 p=start(d,T+3600e3);assert.deepEqual(saved(d).contracts,want.contracts,'no second credit')
 console.log('PASS 7 — an open contract survives reload; offline production follows the reservation, nothing is delivered or paid')}

{ // ---- a save of Alpha 03 goes on, code and reset
 const d=storage(),old=start(d,T,alpha03);for(let i=0;i<6;i++){later(old,1000);old.loop()}old.row(0).nodes[3].onclick();for(let i=0;i<500;i++){later(old,1000);old.loop()}old.click('research');old.row(0).nodes[3].onclick();old.autosave();const left=saved(d)
 assert.deepEqual(left.research,['R00']);const p=start(d,old.now());const x=saved(d);for(const k of ['money','ore','steel','totalEarned','machines','research','contracts','company','alpha'])assert.deepEqual(x[k],left[k],k)
 assert.match(p.text('saveStatus'),/Geprüft/);p.click('contracts');accept(p,'ore','medium');tap(p,'deliver');tap(p,'reserve-50');wait(p,5);p.autosave();const mine=saved(d)
 p.click('export');const code=p.get('dlgCode').value;p.click('dlgNo');assert.deepEqual(JSON.parse(code).contracts,mine.contracts)
 p.click('reset');p.click('dlgYes');assert.deepEqual(saved(d).contracts,G.newState(0).contracts,'reset clears contracts');assert.equal(saved(d).research.length,0)
 p.click('import');p.get('dlgCode').value=code;p.click('dlgYes');assert.deepEqual(saved(d).contracts,mine.contracts,'the code brings the contract back');p.click('contracts');assert.equal(p.get('cActive').hidden,false)
 const back=start(d,p.now(),alpha03);assert.deepEqual(saved(d).contracts,mine.contracts,'Alpha 03 keeps the contract too')
 console.log('PASS 8 — Alpha 03 save goes on unchanged; save code carries the contract; reset clears it')}

{ // ---- every offer books its own terms, also after the factory has grown on the same page
 for(const good of G.CONTRACT_GOODS)for(const size of SIZES){const s=factory({money:1e6}),d=put(s),p=start(d);p.click('contracts');p.click('buy');for(let i=0;i<3;i++)for(let k=0;k<4;k++)p.card(i).button.onclick()
  p.click('contracts');const o=G.contractOffer(core(d),good,size);assert.ok(o.need>G.contractOffer(s,good,size).need);accept(p,good,size);assert.deepEqual(saved(d).contracts.active,{good,size,need:o.need,reward:o.reward,delivered:0});assert.match(p.text('message'),/angenommen/)
  // the second tap of the double tap presses nothing that has appeared
  for(const id of ['reserve-100','deliver','cancel','collect'])p.press(id);const c=saved(d).contracts;assert.equal(c.reserve,0);assert.equal(c.active.delivered,0);assert.equal(p.text('dlgTitle'),'')}
 console.log('PASS 9 — all six offers book their own current terms; a double tap presses nothing else')}

{ // ---- ore: same accounting as steel
 const s=factory({ore:50.4});G.acceptContract(s,'ore','large');G.deliver(s);const d=put(s),p=start(d);p.click('contracts');tap(p,'reserve-50');assert.equal(saved(d).contracts.reserve,.5);wait(p,10);p.autosave()
 const x=core(d),own=G.owned(x,'ore').total,parts=p.text('assigned').match(/Erz: ([\d.]+) frei · ([\d.]+) reserviert · ([\d.]+) geliefert/).slice(1).map(digits);assert.ok(x.contracts.held>=9)
 assert.equal(digits(p.text('ore')),Math.floor(own+1e-6));assert.equal(parts[0]+parts[1]+parts[2],digits(p.text('ore')));[x.ore,x.contracts.held,x.contracts.active.delivered].forEach((v,i)=>assert.ok(Math.abs(v-parts[i])<1.001))
 assert.match(p.text('assigned'),/50 % reserviert: kostet gerade 2 Geld\/s$/);assert.match(p.text('cReserveText'),/alles neue Erz|Hälfte vom neuen Erz/)
 console.log('PASS 10 — ore contracts are counted and explained like steel')}

{ // ---- reset with rank and points; partial delivery tapped twice; dialogs that are open while away
 const s=factory({steel:50});s.contracts.points=12;s.contracts.completed=5;G.acceptContract(s,'steel','small');const d=put(s),p=start(d);p.click('contracts');later(p);p.click('deliver');p.press('deliver');assert.match(p.text('message'),/50 Stahl geliefert/)
 tap(p,'import');p.get('dlgCode').value='abc';p.hide(true);later(p,120e3);p.hide(false);assert.equal(p.text('dlgTitle'),'Code laden','an open dialog stays');assert.equal(p.get('dlgCode').value,'abc');p.click('dlgNo');assert.equal(p.text('dlgTitle'),'Willkommen zurück');assert.equal(p.get('dialog').hidden,false);p.click('dlgYes');assert.equal(p.get('dialog').hidden,true)
 tap(p,'reset');p.click('dlgYes');assert.deepEqual(saved(d).contracts,G.newState(0).contracts);assert.equal(p.get('dialog').hidden,true)
 console.log('PASS 11 — reset clears rank and points; an open dialog is not replaced by the welcome-back summary')}

{ // ---- large amounts: short above the picture, never more than there is; in full in the contract itself
 const s=factory({steel:98765,machines:{mine:{count:40,level:7},smelter:{count:40,level:6},depot:{count:40,level:6}}});G.acceptContract(s,'steel','large');assert.ok(s.contracts.active.need>4e5);s.contracts.active.delivered=168000;G.setReserve(s,.5);s.steel=98765;s.contracts.held=145659
 const p=start(put(s));assert.equal(p.text('assigned').split('\n')[0],'Stahl: 98.765 frei · 145\u00a0Tsd. reserviert · 168\u00a0Tsd. geliefert');p.click('contracts');assert.deepEqual(['cFree','cHeld','cDelivered'].map(k=>p.text(k)),['98.765','145.659','168.000'])
 console.log('PASS 12 — five- and six-digit amounts are short above the picture and complete in the contract')}
