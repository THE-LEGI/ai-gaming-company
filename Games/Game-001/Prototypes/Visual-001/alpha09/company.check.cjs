// Company stages, achievements and guidance on the packed page (DOM stand-in, storage stand-in), compared with GameCore.  node company.check.cjs [page]
const assert=require('node:assert/strict'),{open}=require('./standin.cjs'),G=require('../../../Development/web/game-core.js')
const page=process.argv[2]||__dirname+'/EF-Alpha09.html',alpha04=__dirname+'/../alpha04/EF-Alpha04.html',SAVE='ef-alpha-save',T=1.8e12
const NAMES=['Kleinbetrieb','Fabrik','Industrieunternehmen','Industrieimperium'],ACH={F1:'Erstes Geld',F2:'Großverdiener',F3:'Milliardär',P1:'Maschinenpark',P2:'Volle Kraft',P3:'Stahlgigant',R1:'Forschergeist',R2:'Erste Stufe geschafft',R3:'Alles erforscht',K1:'Erster Kunde',K2:'Stammlieferant',K3:'Gefragter Partner'}
const GOAL={F1:['10.000','Insgesamt 10.000 Geld verdienen'],F2:['100 Mio.','Insgesamt 100 Mio. Geld verdienen'],F3:['10 Mrd.','Insgesamt 10 Mrd. Geld verdienen'],P1:['100','Zusammen 100 Maschinen besitzen'],P2:['1.000','1.000 Stahl/s auf Dauer schaffen'],P3:['1 Mrd.','1 Mrd. Stahl herstellen'],R1:['1','Das Forschungslabor erforschen'],R2:['5','5 Forschungen abschließen'],R3:['10','10 Forschungen abschließen'],K1:['1','Einen Auftrag abschließen'],K2:['25','25 Aufträge abschließen'],K3:['5','Auftragsrang 5 erreichen']}
const storage=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){m.set(k,String(v))},removeItem:k=>m.delete(k)}}
const start=(store,time=T,file=page)=>open(file,{time,globals:{localStorage:store}})
const put=s=>{const d=storage();s.lastSeen=T;d.m.set(SAVE,G.serialize(s));return d}
const saved=d=>JSON.parse(d.m.get(SAVE)),later=(p,ms)=>{p.clock(p.now()+ms);p.loop()},press=(p,id)=>{later(p,700);p.click(id)}
const at=(earned,each,level,research)=>{const s=G.newState(T);s.totalEarned=earned;s.research=G.RESEARCH_IDS.slice(0,research);G.MACHINE_IDS.forEach(id=>{s.machines[id].count=each;s.machines[id].level=level});return s}
const READY=[()=>G.newState(T),()=>at(50000,10,4,0),()=>at(150e6,45,11,5),()=>at(15e9,75,14,10)]
const done=s=>{G.updateCompany(s);G.stageSeen(s);return s}
const needs=p=>p.get('needs').children.map(e=>e.nodes.map(n=>n.textContent===''?n.value:n.textContent)),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' '+b)

{ // ---- the section at every stage
 for(let n=0;n<4;n++){const s=done(READY[n]());assert.equal(s.company.stage,n);s.money=5;const p=start(put(s));assert.equal(p.get('notice').hidden,true)
  p.click('company');assert.ok(p.text('companyName').startsWith(NAMES[n]));assert.equal(p.get('companyView').hidden,false);assert.equal(p.get('panel').hidden,false);assert.equal(p.get('contractView').hidden,true)
  assert.equal(p.text('stageStep'),'Stufe '+(n+1)+' von 4')
  const list=p.get('stages').children.map(e=>e.textContent);assert.equal(list.length,4);list.forEach((t,i)=>{assert.ok(t.includes(NAMES[i]));assert.match(t,i<n?/erreicht/:i===n?/jetzt/:/offen/)})
  if(n===3){assert.match(p.text('nextTitle'),/Höchste Stufe/);assert.equal(p.get('needs').children.length,0);assert.notEqual(p.text('nextText'),'');continue}
  assert.ok(p.text('nextTitle').endsWith(NAMES[n+1]));const want=G.stageNeeds(s).flatMap(x=>x.measure==='each'?G.MACHINE_IDS.map(id=>({...x,now:s.machines[id].count,done:s.machines[id].count>=x.goal})):[x]),rows=needs(p)
  assert.equal(rows.length,want.length);assert.ok(p.text('nextText').startsWith(want.filter(w=>w.done).length+' von '+want.length+' Bedingungen erfüllt'),p.text('nextText'));want.forEach((w,i)=>{near(rows[i][2],Math.min(1,w.now/w.goal));assert.equal(/✓/.test(rows[i][1]),w.done)})
  p.click('buy');assert.equal(p.get('companyView').hidden,true);assert.equal(p.get('panel').hidden,true)}
 // the numbers as they are read, literally
 const TEXT=[['0 / 50.000','1 / 10','1 / 10','1 / 10','0,5 / 50'],['0 / 150 Mio.','1 / 45','1 / 45','1 / 45','0,5 / 25.000','0 / 5'],['0 / 15 Mrd.','1 / 75','1 / 75','1 / 75','0,5 / 400.000','0 / 10']]
 TEXT.forEach((t,n)=>{const s=G.newState(T);s.company.stage=s.company.seen=n;const p=start(put(s));p.click('company');assert.deepEqual(needs(p).map(r=>r[1].replace(/\u00a0/g,' ')),t)})
 // one below the goal must not look reached
 {const s=G.newState(T);s.company.stage=s.company.seen=1;s.totalEarned=149999999;const p=start(put(s));p.click('company');assert.equal(needs(p)[0][1].replace(/\u00a0/g,' '),'149,99 Mio. / 150 Mio.')}
 console.log('PASS 1 — all four stages: name, next stage, requirements with GameCore values, reached stages, completed state')}

{ // ---- each single requirement keeps the stage back and is shown as open
 for(const n of [1,2,3])for(const what of Object.keys(G.COMPANY[n].needs)){const s=READY[n]();if(n===1)s.research=['R00','R01'];s.company.stage=s.company.seen=n-1
  if(what==='earned')s.totalEarned=G.COMPANY[n].needs.earned-1e3
  else if(what==='each')s.machines.depot.count=G.COMPANY[n].needs.each-1,s.machines.depot.level+=2
  else if(what==='flow')s.machines.smelter.level=[0,0,5,9][n]
  else s.research=s.research.slice(0,-1)
  const d=put(s),p=start(d);assert.equal(saved(d).company.stage,n-1,n+what);p.click('company');const open=needs(p).filter(r=>!/✓/.test(r[1]));assert.equal(open.length,1,n+' '+what+JSON.stringify(open));assert.ok(open[0][2]<1)
  const word={earned:/Insgesamt.*Geld/,each:/Verkaufslager/,flow:/Stahl/,research:/Forschungen/}[what]
  assert.match(open[0][0],what==='flow'?/Stahl\/s/:word)
  p.click('buy');assert.match(p.text('objective'),new RegExp('Ziel: '+NAMES[n]),'guidance '+n+what);assert.match(p.text('hint'),{earned:/insgesamt/i,each:/Verkaufslager/,flow:/Schmelzofen/,research:/Forschung/}[what]);p.click('goal');assert.equal(p.text('dlgNo'),'Zur Firma');assert.equal(p.get('dlgNo').hidden,false);p.click('dlgYes')
  const total=Object.keys(G.COMPANY[n].needs).length+2;assert.equal(p.text('step'),(total-1)+' / '+total);const bar=p.get('progress').value;assert.ok(bar>=(total-1)/total&&bar<1,'the bar tells the same as the count '+bar)}
 console.log('PASS 2 — every single requirement of every stage holds it back, is shown as open and is what the guidance names')}

{ // ---- a reservation does not lower company progress
 const s=at(1000,8,3,1);G.updateCompany(s);const a=start(put(s));a.click('company');const before=needs(a).map(r=>[r[0],r[1]])
 G.acceptContract(s,'ore','large');G.setReserve(s,1);const b=start(put(s));assert.equal(b.text('rateNow'),'jetzt 0 (Auftrag)');b.click('company');assert.deepEqual(needs(b).map(r=>[r[0],r[1]]),before);b.click('company');later(b,1000);assert.deepEqual(needs(b).map(r=>r[1]).slice(1),before.map(r=>r[1]).slice(1))
 // money that was spent still counts
 const t=at(40000,3,0,0);t.money=0;const c=start(put(t));c.click('company');assert.match(needs(c)[0][1],/40\.000 \/ 50\.000/)
 console.log('PASS 3 — reservations and spent money do not lower the progress')}

{ // ---- the twelve achievements
 const low={earned:(s,v)=>{s.totalEarned=v},steelMade:(s,v)=>{s.company.steelMade=v},research:(s,v)=>{s.research=G.RESEARCH_IDS.slice(0,v)},contracts:(s,v)=>{s.contracts.completed=v},machines:(s,v)=>{s.machines.mine.count=v-2},rank:(s,v)=>{s.contracts.points=5*v*(v+1)},flow:(s,v)=>{s.machines.mine.count=2*v;s.machines.smelter.count=s.machines.depot.count=v}}
 const row=(p,a)=>{const list=G.ACHIEVEMENTS.filter(x=>x.group===a.group);return p.get('ach-'+a.group).children[list.indexOf(a)].nodes}
 for(const a of G.ACHIEVEMENTS){let s=G.newState(T);low[a.measure](s,a.goal-1);let d=put(s),p=start(d);p.click('company');let r=row(p,a)
  assert.ok(r[0].textContent.includes(ACH[a.id]));assert.match(r[1].textContent,/offen/i);assert.ok(r[2].value<1&&r[2].value>=0);assert.ok(r[1].textContent.replace(/\u00a0/g,' ').endsWith(' / '+GOAL[a.id][0]),r[1].textContent);assert.equal(r[3].textContent.replace(/\u00a0/g,' '),GOAL[a.id][1]);assert.ok(!saved(d).company.achievements.includes(a.id))
  low[a.measure](s,a.goal);d=put(s);p=start(d);p.click('company');r=row(p,a);assert.match(r[1].textContent,/erreicht/);assert.equal(r[2].value,1);const list=saved(d).company.achievements;assert.ok(list.includes(a.id))
  assert.equal(p.text('achCount'),'Erfolge: '+list.length+' von 12');const mine=G.ACHIEVEMENTS.filter(x=>x.group===a.group);assert.ok(p.text('sum-'+a.group).includes(mine.filter(x=>list.includes(x.id)).length+' von '+mine.length))}
 // kept although the present value no longer proves it
 const s=G.newState(T);s.company.achievements=['P1','K3'];const d=put(s),p=start(d);p.click('company');assert.deepEqual(saved(d).company.achievements,['P1','K3']);assert.match(row(p,G.ACHIEVEMENTS.find(a=>a.id==='K3'))[1].textContent,/erreicht/);assert.equal(p.text('award'),'')
 console.log('PASS 4 — twelve achievements: open, reached, counted per group, kept for good')}

{ // ---- stage message: name, dismissal, seen for good; way to the section
 const s=READY[1]();s.machines.mine.count=9;s.machines.mine.level=5;s.money=1e6;const d=put(s),p=start(d);assert.equal(p.get('notice').hidden,true);p.card(0).button.onclick()
 // the tenth machine brings a new part as well: the notice waits until its message has gone, it would lie over the building. The stage is stored at once.
 assert.match(p.text('message'),/\nNeu am Bergwerk: /);assert.equal(saved(d).company.stage,1);assert.equal(p.get('notice').hidden,true,'over the building that is being improved');later(p,4600);assert.equal(p.get('notice').hidden,false);assert.match(p.text('noticeTitle'),/Fabrik/);p.press('noticeOk');assert.equal(saved(d).company.seen,0,'closed by a double tap')
 let q=start(d,p.now());assert.equal(q.get('notice').hidden,false,'not lost by a reload');press(q,'noticeOk');assert.equal(q.get('notice').hidden,true);assert.equal(saved(d).company.seen,1,'stored at once')
 q=start(d,q.now());assert.equal(q.get('notice').hidden,true);later(q,1000);assert.equal(q.get('notice').hidden,true,'not repeated')
 const e=put(READY[3]()),r=start(e);assert.match(r.text('noticeTitle'),/Industrieimperium/);press(r,'noticeGo');assert.equal(r.get('companyView').hidden,false);assert.equal(saved(e).company.seen,3);assert.equal(r.get('notice').hidden,true)
 // reached by normal production: stored at once, not only by the next periodic save
 {const v=at(49990,10,4,0);G.updateCompany(v);const y=put(v),z=start(y);assert.equal(saved(y).company.stage,0);later(z,2000);assert.equal(saved(y).company.stage,1);assert.equal(z.get('notice').hidden,false)}
 // never together with a dialog
 const f=READY[1]();f.totalEarned=49000;const h=put(f),k=start(h,T+3600e3);assert.equal(saved(h).company.stage,1,'also while away');assert.equal(k.text('dlgTitle'),'Willkommen zurück');assert.equal(k.get('notice').hidden,true);k.click('dlgYes');later(k,300);assert.equal(k.get('notice').hidden,false)
 press(k,'reset');later(k,300);assert.equal(k.get('notice').hidden,true);k.click('dlgNo');later(k,300);assert.equal(k.get('notice').hidden,false)
 // the goal explains itself and offers the way to the section; Escape only closes it
 {const g=start(put(done(READY[2]())));later(g,1000);g.click('goal');assert.equal(g.text('dlgNo'),'Zur Firma');later(g,700);g.events.keydown({key:'Escape',preventDefault(){}});assert.equal(g.get('dialog').hidden,true);assert.notEqual(g.get('companyView').hidden,false,'Escape must not go anywhere');g.click('goal');g.click('dlgNo');assert.equal(g.get('companyView').hidden,false)}
 console.log('PASS 5 — stage message once, stored as seen, never over a dialog; Escape only closes the goal')}

{ // ---- achievement message: once, grouped, not after reload or import
 const s=at(1e8-100,40,0,0);s.machines.mine.count=19;G.updateCompany(s);s.company.seen=s.company.stage;s.money=1e9;const d=put(s),p=start(d);assert.equal(p.text('award'),'');p.card(0).button.onclick()
 later(p,3000);const list=saved(d).company.achievements;p.autosave();const now=saved(d).company.achievements;assert.ok(now.includes('F2')&&now.includes('P1'),now.join());later(p,2000) /* ALPHA 08A: the 20th mine is a conversion, its message stands alone for 4.5 s; the achievement follows */;assert.match(p.text('award'),/Maschinenpark/);assert.match(p.text('award'),/Großverdiener/);assert.match(p.text('award'),/^2 Erfolge/)
 const again=start(d,p.now());later(again,1000);assert.equal(again.text('award'),'','repeated after a reload')
 // one purchase that brings two
 const u=at(0,1,0,0);u.machines.mine.count=2000;u.machines.smelter.count=999;u.machines.depot.count=1000;u.company.achievements=['P1'];u.money=1e300;const t=start(put(u));later(t,250);t.card(1).button.onclick();assert.match(t.text('award'),/Volle Kraft/)
 // import of an advanced game
 const rich=done(READY[3]());rich.contracts.completed=30;G.updateCompany(rich);const o=storage(),w=start(o);w.click('import');w.get('dlgCode').value=G.serialize(rich);w.click('dlgYes');later(w,1000);assert.equal(w.text('award'),'','import');assert.equal(w.get('notice').hidden,true);assert.deepEqual(saved(o).company,{...rich.company,steelMade:saved(o).company.steelMade})
 // reset
 press(w,'reset');w.click('dlgYes');assert.deepEqual(saved(o).company,G.newState(0).company);w.click('company');assert.ok(w.text('companyName').startsWith('Kleinbetrieb'));later(w,6000);assert.equal(w.text('award'),'')
 // while away: named in the summary, not again afterwards
 const x=at(9000,4,0,0);G.updateCompany(x);const y=put(x),z=start(y,T+3600e3);assert.match(z.text('dlgText'),/Neuer Erfolg: Erstes Geld/);z.hide(true);z.clock(z.now()+120e3);z.hide(false);assert.match(z.text('dlgText'),/Neuer Erfolg: Erstes Geld/,'lost with a second absence');z.click('dlgYes');later(z,500);assert.equal(z.text('award'),'');z.hide(true);z.clock(z.now()+120e3);z.hide(false);assert.doesNotMatch(z.text('dlgText'),/Erfolg/)
 console.log('PASS 6 — achievements are announced once and grouped; silent after reload, import and reset')}

{ // ---- guidance: introduction first, then stable, then the end
 const p=start(storage());assert.equal(p.text('step'),'1 / 5');p.click('goal');assert.equal(p.get('dlgNo').hidden,true)
 const s=at(3000,4,0,2);G.updateCompany(s);const q=start(put(s)),seen=new Set();assert.match(q.text('hint'),/Am wenigsten hast du: Bergwerk \(4 von 10\)/);assert.match(q.text('objective'),/Ziel: Fabrik/);for(let i=0;i<400;i++){later(q,250);seen.add(q.text('objective')+'|'+q.text('hint'))}assert.equal(seen.size,1,[...seen].join('\n'));q.click('goal');q.click('dlgNo');assert.equal(q.get('companyView').hidden,false)
 const e=done(READY[3]());const r=start(put(e));assert.match(r.text('objective'),/Industrieimperium/);const left=G.ACHIEVEMENTS.find(a=>!e.company.achievements.includes(a.id));assert.ok(r.text('hint').includes(ACH[left.id]),r.text('hint'))
 e.company.achievements=G.ACHIEVEMENTS.map(a=>a.id);const f=start(put(e));assert.match(f.text('hint'),/Aufträge/)
 console.log('PASS 7 — introduction, then one steady open requirement, then achievements and contracts')}

{ // ---- an Alpha 04 game goes on; contracts, purchases and offline as before
 const s=at(30000,9,3,2);s.steel=40;s.money=900;s.contracts.points=12;s.contracts.completed=5;G.acceptContract(s,'steel','large');G.deliver(s);G.setReserve(s,.5);const d=put(s),old=start(d,T,alpha04);later(old,1000);old.autosave();const left=saved(d)
 const p=start(d,old.now());for(const k of Object.keys(left))if(k!=='revision')assert.deepEqual(saved(d)[k],left[k],k);assert.equal(p.text('award'),'')
 const want=G.deserialize(d.m.get(SAVE),p.now());G.applyOffline(want,p.now()+7200e3);const q=start(d,p.now()+7200e3),x=saved(d);assert.deepEqual(x.contracts,want.contracts);assert.deepEqual(x.company,want.company);assert.ok(Math.abs(x.totalEarned-want.totalEarned)<1e-3)
 q.click('dlgYes');q.click('export');const code=JSON.parse(q.get('dlgCode').value);assert.deepEqual(code.company,want.company)
 // completing a contract grants its achievement
 const c=G.newState(T);c.research=['R00'];c.machines.mine.count=2;c.steel=500;G.updateCompany(c);G.acceptContract(c,'steel','small');G.deliver(c);const e=put(c),r=start(e);r.click('contracts');press(r,'collect');assert.ok(saved(e).company.achievements.includes('K1'));assert.match(r.text('award'),/Erster Kunde/);assert.match(r.text('message'),/Auftrag abgeschlossen/)
 // research
 const u=G.newState(T);u.money=2000;const h=put(u),v=start(h);v.click('research');v.tech(0).button.onclick();assert.ok(saved(h).company.achievements.includes('R1'));assert.match(v.text('award'),/Forschergeist/)
 console.log('PASS 8 — Alpha 04 save unchanged; progress by production, purchase, research, contract and absence')}
