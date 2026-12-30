// Several sessions of the packed page on one stored browser (DOM stand-in, storage stand-in; no rendering).  node ui.check.cjs [page]
const assert=require('node:assert/strict'),{open}=require('./standin.cjs')
const page=process.argv[2]||__dirname+'/EF-Alpha08.html',SAVE='ef-alpha-save'
const PRODUCTION={'endless-factory-save-5':'production save','endless-factory-reset':'7','endless-factory-settings':'production settings'}
function storage(){const m=new Map(Object.entries(PRODUCTION));return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){m.set(k,String(v))},removeItem:k=>m.delete(k)}}
const start=(store,time)=>open(page,{time,globals:{localStorage:store}})
const num=(p,id)=>Number(p.text(id).replace(/[^\d]/g,''))
const saved=store=>JSON.parse(store.m.get(SAVE))
const wait=(p,sec)=>{for(let i=0;i<sec;i++){p.clock(p.now()+1000);p.loop()}}
const buy=(p,tab,i)=>{p.click(tab);(tab==='research'?p.tech(i):p.card(i)).button.onclick()}
let T=1e12
const disk=storage(),a=start(disk,T)
assert.equal(a.text('cash'),'0 Geld');assert.equal(a.get('dialog').hidden,undefined,'no dialog on a first start');assert.match(a.text('saveStatus'),/nächsten Öffnen/)
wait(a,6);buy(a,'buy',0);assert.equal(saved(disk).machines.mine.count,2,'a purchase is stored at once')
wait(a,400);buy(a,'upgrade',0);assert.equal(saved(disk).machines.mine.level,1)
wait(a,900);buy(a,'research',0);assert.deepEqual(saved(disk).research,['R00'])
wait(a,7);a.autosave();const left=saved(disk),played=left.alpha.played;assert.equal(left.lastSeen,a.now(),'saved state and time belong together')
console.log('PASS 1 — purchase and research stored at once, periodic save, time and state belong together')
// ---- closed for 3 hours 20 minutes: research R00 allows 4 hours, so all of it counts
T=a.now()+12000e3
const b=start(disk,T)
assert.equal(b.text('dlgTitle'),'Willkommen zurück');assert.match(b.text('dlgText'),/Du warst 3 h 20 min weg/);assert.doesNotMatch(b.text('dlgText'),/mehr zählt nicht/)
assert.equal(num(b,'cash'),Math.floor(left.money+4*12000),'offline money');assert.match(b.text('dlgText'),/Geld: \+48\.000/);assert.match(b.text('dlgText'),/Erz: \+/)
assert.equal(JSON.stringify(b.sent().efGrowth.mine),'{"count":2,"level":1}','the grown factory comes back');assert.match(b.text('saveStatus'),/Geprüft/)
b.click('upgrade');assert.equal(b.card(0)['.own'].textContent,'Tempo ×2');b.click('research');assert.equal(b.tech(0).button.textContent,'✓')
assert.equal(Math.floor(saved(disk).alpha.played),Math.floor(played),'time away is not play time')
console.log('PASS 2 — reload restores money, machines, upgrade, research, growth and play time; offline production with summary')
// ---- the same time is never paid twice
const c=start(disk,T);assert.equal(num(c,'cash'),num(b,'cash'),'reload');assert.notEqual(c.text('dlgTitle'),'Willkommen zurück')
for(let i=0;i<5;i++){c.hide(true);c.hide(false);c.hide(false)}c.events.pagehide();assert.equal(num(c,'cash'),num(b,'cash'),'switching back and forth')
c.hide(true);c.autosave();c.events.pagehide();assert.equal(saved(disk).lastSeen,T,'while hidden the time of leaving stays stored')
c.clock(T+100e3);c.hide(false);assert.equal(num(c,'cash'),num(b,'cash')+400);c.hide(true);c.hide(false);assert.equal(num(c,'cash'),num(b,'cash')+400)
const d=start(disk,T+100e3);assert.equal(num(d,'cash'),num(c,'cash'))
// leaving: stored at once with the time of leaving, and nothing later moves that time forward
{const q=storage(),f=start(q,T);wait(f,2);f.clock(T+3500);f.hide(true);assert.equal(saved(q).lastSeen,T+3500,'stored when leaving')
 f.clock(T+90e3);f.events.pagehide();assert.equal(saved(q).lastSeen,T+3500,'time away must not be swallowed');assert.equal(num(start(q,T+90e3),'cash'),180)}
console.log('PASS 3 — no double credit after reload, pagehide or repeated switching')
// ---- the limit of the core: 4 hours with R00
T+=100e3+36000e3;const e=start(disk,T);assert.equal(num(e,'cash'),num(d,'cash')+4*4*3600);assert.match(e.text('dlgText'),/Gewertet: 4 h 0 min \(mehr zählt nicht\)/)
{const fresh=storage(),f=start(fresh,T);wait(f,3);f.autosave();const g2=start(fresh,T+3+36000e3);assert.match(g2.text('dlgText'),/Gewertet: 2 h 0 min/);assert.equal(num(g2,'cash'),6+2*7200)}
console.log('PASS 4 — at most 2 hours without research, 4 with the laboratory')
// ---- an older window does not overwrite a newer game
{const win=storage(),old=start(win,T);old.autosave();const now=start(win,T);wait(now,6);buy(now,'buy',0)
 const kept=win.m.get(SAVE);old.clock(now.now());old.autosave();assert.equal(win.m.get(SAVE),kept);assert.equal(old.sent().efGrowth.mine.count,2);assert.match(old.text('message'),/anderen Fenster/)}
console.log('PASS 5 — a window that is behind takes over the newer game')
// ---- reset only after confirming
const before=disk.m.get(SAVE);e.click('reset');assert.match(e.text('dlgTitle'),/neu anfangen/);e.click('dlgNo');assert.equal(e.get('dialog').hidden,true);assert.equal(disk.m.get(SAVE),before)
e.click('reset');e.click('dlgYes');assert.equal(e.text('cash'),'0 Geld');assert.equal(saved(disk).machines.mine.count,1);assert.deepEqual(saved(disk).research,[])
assert.equal(start(disk,T).text('cash'),'0 Geld')
console.log('PASS 6 — reset needs the confirmation and survives a reload')
// ---- code: keep the game as text and give it back
e.click('export');assert.equal(e.text('dlgTitle'),'Spielstand als Code');const fromReset=e.get('dlgCode').value
e.click('dlgNo');e.click('import');e.get('dlgCode').value='kaputt';e.click('dlgYes');assert.equal(e.get('dialog').hidden,false);assert.match(e.text('message'),/nicht gültig/)
e.get('dlgCode').value=before;e.click('dlgYes');assert.equal(e.get('dialog').hidden,true);assert.equal(saved(disk).machines.mine.count,2);assert.equal(num(e,'cash'),Math.floor(JSON.parse(before).money),'a code pays no offline time')
assert.equal(start(disk,T).text('cash'),e.text('cash'));assert.equal(JSON.parse(fromReset).machines.mine.count,1)
console.log('PASS 7 — save code export and import; a wrong code changes nothing')
// ---- unreadable save and storage that does not work
{const bad=storage();bad.m.set(SAVE,'{"half');const f=start(bad,T);assert.equal(f.text('dlgTitle'),'Spielstand nicht lesbar');assert.equal(f.get('dlgCode').value,'{"half')
 wait(f,30);f.autosave();f.hide(true);f.events.pagehide();assert.equal(bad.m.get(SAVE),'{"half','not overwritten');assert.match(f.text('warn'),/angehalten/)
 f.hide(false);f.click('dlgYes');assert.equal(saved(bad).machines.mine.count,1);assert.equal(bad.m.get('ef-alpha-save-unreadable'),'{"half');assert.equal(f.text('warn'),'')}
{const none={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')},removeItem(){}},f=start(none,T)
 assert.match(f.text('warn'),/nur vorübergehend/);assert.match(f.text('saveStatus'),/Nicht gespeichert/);wait(f,6);buy(f,'buy',0);assert.equal(f.sent().efGrowth.mine.count,2,'still playable')}
console.log('PASS 8 — an unreadable save is not overwritten; without storage the game says it is temporary and runs')
for(const [k,v] of Object.entries(PRODUCTION))assert.equal(disk.m.get(k),v)
assert.deepEqual([...disk.m.keys()].filter(k=>!(k in PRODUCTION)&&!k.startsWith('ef-alpha-')),[])
console.log('PASS 9 — production keys untouched, only ef-alpha- names used')
// ---- the back gesture of the phone (CloseWatcher) while exploring: does once what Escape does, a question first, and no watcher is left over
{const live=new Set();let made=0,stopped=0;class Watcher{constructor(){made++;live.add(this)}destroy(){live.delete(this)}}
 const at=(C,inner=C)=>{const f=open(page,{time:T,globals:{localStorage:storage(),...(C?{CloseWatcher:C}:{})}});if(inner)f.get('world').contentWindow.CloseWatcher=inner;return f},f=at(Watcher),large=()=>f.sent().efLarge
 const back=i=>{const w=[...live][i];live.delete(w);w.onclose()},key=g=>g.events.keydown({key:'Escape',preventDefault(){stopped++}}),later=()=>f.clock(f.now()+700)
 assert.equal(made,0,'nothing while playing');for(let i=0;i<20;i++){f.click('large');assert.equal(large(),true);assert.equal(live.size,2,'one for the page, one for the picture');if(i%3===2)f.click('large');else if(i%3)back(i%2);else key(f);assert.equal(large(),false,'left');assert.equal(live.size,0,'left over')}
 assert.equal(stopped,7,'the browser must not count the key as well')
 f.click('large');f.click('income');back(1);assert.equal(f.get('dialog').hidden,false,'answered unread');assert.equal(large(),true);later();back(1);assert.equal(f.get('dialog').hidden,true);assert.equal(large(),true,'the question first');assert.equal(live.size,2)
 f.click('income');later();key(f);assert.equal(f.get('dialog').hidden,true);assert.equal(large(),true);assert.equal(live.size,2);back(0);assert.equal(large(),false);assert.equal(live.size,0)
 for(const g of [at(),at(class{constructor(){throw new Error('no')}})]){g.click('large');assert.equal(g.sent().efLarge,true);key(g);assert.equal(g.sent().efLarge,false,'without a watcher as before');g.click('large');g.click('company');assert.equal(g.sent().efLarge,false)}}
console.log('PASS 10 — the back gesture leaves the full screen once, answers a question first, leaves no watcher; without CloseWatcher as before')
