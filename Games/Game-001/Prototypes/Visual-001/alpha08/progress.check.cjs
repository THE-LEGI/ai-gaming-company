// The rules of the building progression (tools/handover/world/progress.js and the lists of parts in world/shell/*.parts.js).  node progress.check.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),W=path.join(__dirname,'../tools/handover/world')
const P=require(W+'/progress.js');for(const f of fs.readdirSync(W+'/shell').filter(f=>f.endsWith('.parts.js')).sort())require(W+'/shell/'+f)
let n=0;const ok=(name,f)=>{f();n++;console.log('ok',name)}
const IDS=['mine','furnace','depot']
ok('five milestones at 1, 20, 40, 60 and 80 machines',()=>{
 assert.deepEqual(P.MILESTONES,[1,20,40,60,80])
 assert.deepEqual([0,1,19,20,39,40,59,60,79,80,500,1e8].map(P.stage),[0,0,0,1,1,2,2,3,3,4,4,4])
 for(const bad of [undefined,null,NaN,-3,'x'])assert.equal(P.stage(bad),0)})
ok('every building has a name for each stage in both languages',()=>{for(const id of IDS){assert.equal(P.STAGES[id].length,5);for(const s of P.STAGES[id])assert.ok(s.de&&s.en&&s.what.de&&s.what.en,id)}})
ok('a building develops on its own',()=>{const a=P.look({mine:80,furnace:1,depot:41});assert.deepEqual([a.mine.stage,a.furnace.stage,a.depot.stage],[4,0,2])})
ok('the animation factor: 1.08 to 1.24 by stage, never above 1.28, never falling, led by the least developed building',()=>{
 const same=c=>P.pace({mine:c,furnace:c,depot:c})
 assert.deepEqual([1,20,40,60,80].map(c=>+same(c).toFixed(4)),[1.08,1.12,1.16,1.2,1.24])
 assert.deepEqual([89,90,100,110,120,1e7].map(c=>+same(c).toFixed(4)),[1.24,1.25,1.26,1.27,1.28,1.28])
 let last=0;for(let c=1;c<400;c++){const v=same(c);assert.ok(v>=last&&v<=1.28);last=v}
 assert.equal(P.pace({mine:500,furnace:500,depot:3}),1.08);assert.equal(P.pace({mine:500,furnace:45,depot:300}),1.16)
 assert.equal(P.pace({}),1.08)})
ok('the next improvement of a building is named with its count, and there is none after the last',()=>{for(const id of IDS){
 let c=1,seen=0;for(let x;x=P.next(id,c);c=x.count){assert.ok(x.count>c);assert.equal(x.milestone,P.MILESTONES.includes(x.count));assert.ok(x.de&&x.en);seen++}
 assert.ok(c>=80&&seen>=4,id+' '+c)}})
ok('what a purchase changes: the reached stage or the added parts, in one message also over several milestones',()=>{for(const id of IDS){
 assert.equal(P.change(id,3,3),null);const far=P.change(id,1,85);assert.equal(far.from,0);assert.equal(far.to,4);assert.equal(far.de,P.STAGES[id][4].de);assert.equal(P.change(id,20,21),null)
 const one=P.change(id,19,20);assert.deepEqual([one.from,one.to,one.milestone],[0,1,true])}})
// ---- the lists of parts
const all=IDS.flatMap(id=>P.PARTS[id].map(p=>({...p,b:id})))
ok(all.length+' parts: own identifier, name, purpose, range of counts, box',()=>{
 assert.equal(new Set(all.map(p=>p.id)).size,all.length);assert.ok(IDS.every(id=>P.PARTS[id].length>=8),'too few parts')
 for(const p of all){assert.match(p.id,/^[a-z0-9_]+(\.[a-z0-9_]+)+$/);assert.ok(p.id.startsWith(({mine:'mine.',furnace:'furnace.',depot:'depot.'})[p.b]),p.id)
  for(const k of ['de','en'])assert.ok(p[k]&&p.use[k],p.id+' '+k);assert.ok(Number.isInteger(p.from)&&p.from>=1&&(p.until==null||p.until>p.from),p.id)
  assert.ok(p.box&&p.box[0].length===3&&p.box[0].every((v,i)=>Number.isFinite(v)&&v<p.box[1][i]+1e-9),p.id+' box')
  assert.ok(P.LAYERS.includes(p.layer),p.id+' layer '+p.layer)}})
ok('smaller improvements lie between the milestones',()=>{for(const id of IDS){const c=[...new Set(P.PARTS[id].map(p=>p.from))].filter(c=>!P.MILESTONES.includes(c));for(const [a,b] of [[1,20],[20,40],[40,60],[60,80]])assert.ok(c.some(x=>x>a&&x<b),id+' has nothing between '+a+' and '+b)}})
const hit=(a,b,m=0)=>[0,1,2].every(i=>a[0][i]<b[1][i]-m&&b[0][i]<a[1][i]-m),counts=[...new Set([1,5,...all.flatMap(p=>[p.from,p.until]).filter(Boolean),200])].sort((a,b)=>a-b)
ok('standing parts rest on the ground or on something that is there at the same time',()=>{for(const p of all){if(p.box[0][2]<=.06)continue;assert.ok(p.on,p.id+' floats at '+p.box[0][2]);const host=all.find(q=>q.id===p.on);if(!host){assert.ok(P.HOSTS[p.b].includes(p.on),p.id+' stands on the unknown '+p.on);continue}
 for(const c of counts)if(P.has(p,c)){assert.ok(P.has(host,c),p.id+' at '+c+' without '+p.on);assert.ok(hit([p.box[0].map(v=>v-.03),p.box[1].map(v=>v+.03)],host.box),p.id+' does not touch '+p.on)}}})
ok('solid parts of the ground floor do not stand in each other',()=>{const s=all.filter(p=>p.solid);for(const c of counts)s.forEach((a,i)=>s.slice(i+1).forEach(b=>{if(P.has(a,c)&&P.has(b,c)&&a.on!==b.id&&b.on!==a.id)assert.ok(!hit(a.box,b.box,.005),a.id+' / '+b.id+' at '+c)}))})
console.log(n+' checks passed')
