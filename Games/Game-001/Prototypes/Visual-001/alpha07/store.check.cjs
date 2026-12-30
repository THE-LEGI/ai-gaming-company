// The Alpha save: 8.1's save and backup rules under Alpha's own names. Storage and database are stand-ins.  node store.check.cjs
const assert=require('node:assert/strict'),test=require('node:test')
const G=require('../../../Development/web/game-core.js'),Saves=require('../../../Development/web/saves.js'),alphaStore=require('./store.js')
const SAVE='ef-alpha-save',ASIDE='ef-alpha-save-unreadable',DB='ef-alpha-backup',PROD='endless-factory-save-5'
function memory(){const m=new Map([[PROD,'production sentinel']]);return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){if(this.full)throw new Error('full');m.set(k,String(v))},removeItem:k=>m.delete(k)}}
function database(){const records=new Map(),names=[];return {records,names,open(name){names.push(name);const req={}
 setImmediate(()=>{const db={close(){},transaction(){const t={},w=[];t.objectStore=()=>({get(k){const q={};setImmediate(()=>{q.onsuccess({target:{result:records.get(k)}});setImmediate(()=>{w.forEach(([k,v])=>records.set(k,v));t.oncomplete({})})});return q},put(v,k){w.push([k,v])}});return t}}
  req.onupgradeneeded&&req.onupgradeneeded({target:{result:{createObjectStore(){}}}});req.onsuccess({target:{result:db}})});return req}}}
const phone=()=>({local:memory(),idb:database(),time:1000000})
const start=(p,hot)=>{const s=alphaStore(G,Saves,{local:()=>p.local,idb:()=>p.idb,now:()=>p.time});return new Promise(done=>s.load(hot||null,r=>done({s,r})))}
const settle=()=>new Promise(r=>setTimeout(r,20))
const played=()=>{const x=G.newState(1000000);x.money=1e7;G.buy(x,'mine');G.buy(x,'mine');G.upgrade(x,'depot');G.buyResearch(x,'R00');G.buyResearch(x,'R01');x.money=4321;x.ore=7;x.steel=3;return x}
const view=x=>[x.money,x.ore,x.steel,x.machines,x.research,x.lastSeen]

test('a new phone: nothing stored until the first write, then only Alpha names', async()=>{
 const p=phone(),{s,r}=await start(p);assert.equal(r.kind,'new');assert.equal(r.state,null);assert.equal(s.persistent(),true)
 assert.equal(s.write(played(),{played:90,qty:10}),'saved');await settle()
 assert.deepEqual([...p.local.m.keys()].sort(),[SAVE,PROD].sort());assert.equal(p.local.m.get(PROD),'production sentinel')
 assert.deepEqual([...new Set(p.idb.names)],[DB]);assert.equal(p.idb.records.size,1)})

test('money, resources, machines, upgrades, research and settings come back', async()=>{
 const p=phone(),x=played(),{s}=await start(p);s.write(x,{played:90,qty:'max'});await settle()
 const {r}=await start(p);assert.equal(r.kind,'loaded');assert.deepEqual(view(r.state),view(x));assert.deepEqual(r.extra,{played:90,qty:'max'})})

test('an interrupted or destroyed save is taken from the backup copy, the text is kept', async()=>{
 for(const harm of [t=>t.slice(0,40),()=>'',()=>null]){
  const p=phone(),x=played(),{s}=await start(p);s.write(x,{played:5,qty:1});await settle()
  const bad=harm(p.local.m.get(SAVE));bad===null?p.local.m.delete(SAVE):p.local.m.set(SAVE,bad)
  const {r}=await start(p);assert.equal(r.kind,'recovered');assert.deepEqual(view(r.state),view(x))
  if(bad)assert.equal(p.local.m.get(ASIDE),bad)}})

test('unreadable and no copy: nothing is overwritten until the player decides', async()=>{
 for(const bad of ['{"half',JSON.stringify({version:99,machines:{}})]){
  const p=phone();p.local.m.set(SAVE,bad)
  const {s,r}=await start(p);assert.equal(r.kind,'blocked');assert.equal(r.raw,bad)
  assert.equal(s.write(G.newState(p.time),{}),'off');await settle();assert.equal(p.local.m.get(SAVE),bad);assert.equal(p.idb.records.size,0)
  s.startNew();assert.equal(s.write(G.newState(p.time),{}),'saved');assert.equal(p.local.m.get(ASIDE),bad)}})

test('a save with a broken value is repaired, the original is kept', async()=>{
 const p=phone(),raw=JSON.parse(G.serialize(played()));raw.money=-5;const bad=JSON.stringify(raw);p.local.m.set(SAVE,bad)
 const {r}=await start(p);assert.equal(r.kind,'repaired');assert.equal(r.state.money,0);assert.equal(r.state.machines.mine.count,3);assert.equal(p.local.m.get(ASIDE),bad)})

test('reset: nothing from before comes back, not from the copy either', async()=>{
 const p=phone(),{s}=await start(p);s.write(played(),{});await settle();const old=p.idb.records.get('game')
 p.time+=1000;s.reset(G.newState(p.time),{played:0,qty:1});await settle()
 let {r}=await start(p);assert.equal(r.state.money,0);assert.deepEqual(r.state.research,[])
 p.idb.records.set('game',old);p.local.m.delete(SAVE);({r}=await start(p));assert.equal(r.kind,'new')})

test('two open windows: the one that is behind does not overwrite', async()=>{
 const p=phone(),a=await start(p);a.s.write(G.newState(p.time),{});await settle()
 const b=await start(p);const x=played();assert.equal(a.s.write(x,{}),'saved')
 const before=p.local.m.get(SAVE);assert.equal(b.s.write(b.r.state,{}),'stale');assert.equal(p.local.m.get(SAVE),before)
 const got=b.s.adopt();assert.deepEqual(view(got.state),view(x));assert.equal(b.s.write(got.state,got.extra),'saved')})

test('no storage at all: the game is told and nothing throws', async()=>{
 const s=alphaStore(G,Saves,{local:()=>{throw new Error('blocked')},idb:()=>undefined,now:()=>1})
 const r=await new Promise(done=>s.load(null,done));assert.equal(r.kind,'new');assert.equal(s.persistent(),false);assert.equal(s.write(G.newState(1),{}),'failed')
 assert.equal(await new Promise(done=>{s.onCopy=done;s.write(G.newState(1),{})}),'failed')})

test('storage full: the copy still carries the game', async()=>{
 const p=phone(),{s}=await start(p);p.local.full=true;assert.equal(s.write(played(),{}),'failed');await settle()
 const {r}=await start(p);assert.equal(r.kind,'recovered');assert.equal(r.state.money,4321)})

test('save code: complete codes are read, anything else is refused', async()=>{
 const p=phone(),{s}=await start(p),x=played(),code=s.code(x,{played:3,qty:10})
 assert.deepEqual(view(s.read('  '+code+'\n').state),view(x));assert.equal(s.read(code.slice(0,-3)),null);assert.equal(s.read(''),null);assert.equal(s.read('hallo'),null)
 assert.equal(s.read(code.replace('"money":4321','"money":-1')),null)})

test('a page reload with a handover: the later of the two saves wins, without a recovery note', async()=>{
 const p=phone(),{s}=await start(p);s.write(played(),{});const x=played(),handed=s.code(x,{});x.money=5000;s.write(x,{});await settle()
 const {r}=await start(p,handed);assert.equal(r.kind,'loaded');assert.equal(r.state.money,5000)
 const late=phone(),a=await start(late);a.s.write(played(),{});a.s.write(played(),{});const y=played();y.money=6000;const newer=a.s.code(y,{});await settle();const {r:q}=await start(late,newer);assert.equal(q.kind,'loaded');assert.equal(q.state.money,6000)})
