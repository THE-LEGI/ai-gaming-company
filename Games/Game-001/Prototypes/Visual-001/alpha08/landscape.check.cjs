// ALPHA 08C: which landscape stands around the works, and what happens when it cannot be used. Real generator, adapter and regional art; no browser.
const assert=require('node:assert/strict'),W='../tools/handover/world/'
const D=require('../tools/handover/mech/design.js').design([2,2,2]),SITE=require(W+'site.js')
globalThis.EFProcGen=require(W+'procgen/procgen.js');globalThis.EFProcGenAdapter=require(W+'procgen/renderer-adapter.js');globalThis.EFRegionalArt=require(W+'regionalart/regionalart.js')
const LS=require(W+'landscape.js'),done=t=>console.log('ok '+t)
const base=()=>SITE.create(D,{biome:'alpine',seed:1000,land:true}),good={schema:1,generator:2,layout:'alpha07/1',biome:'lowland',seed:2}
let calls=0;const gen=Object.assign({},EFProcGen,{tryGenerate:c=>{calls++;return EFProcGen.tryGenerate(c)}}),fresh=o=>{calls=0;return LS.create({base:base(),gen,...o})}

{const L=fresh(),b=L.base,r=L.choose(null,true);assert.equal(r.site,b);assert.equal(r.state.shown,'original');assert.equal(r.state.ok,true);assert.equal(r.state.record,null);assert.equal(calls,0)
 assert.equal(L.choose(undefined).site,b);assert.equal(calls,0);done('no record: the country of Alpha 07 itself, the generator is not asked')}

for(const biome of ['alpine','lowland','arid']){
 const L=fresh(),rec={...good,biome,seed:biome==='alpine'?1000:3},r=L.choose(rec,true)
 assert.equal(r.state.ok,true,JSON.stringify(r.state));assert.equal(r.state.shown,biome);assert.equal(r.state.art,true);assert(r.site.regional,'regional art');assert.notEqual(r.site,L.base)
 assert.equal(r.site.land.plan.seed,rec.seed);assert.deepEqual(r.site.nodes,L.base.nodes);assert.deepEqual(r.site.pads,L.base.pads)
 const plan=JSON.stringify(EFProcGen.tryGenerate(EFProcGen.config({biome,seed:rec.seed})).plan)
 assert.equal(JSON.stringify(r.site.land.plan),plan,'the plan stays as the generator made it')
 // the art off and on again: the same country, not built again
 const off=L.choose(rec,false);assert.equal(off.state.ok,true);assert.equal(off.state.art,false);assert(!off.site.regional);assert.equal(JSON.stringify(off.site.land.plan),plan)
 const on=L.choose(rec,true);assert(on.site.regional);assert.equal(calls,1,'one call of the generator for one configuration, '+calls);assert.notEqual(on.site,r.site,'a site is used once: the view takes its paths out')
 assert.equal(L.choose(null).site,L.base);assert.equal(L.choose(rec,true).state.ok,true)
 done(biome+': generated once, art on and off without building it again, plan unchanged, works unchanged')}

{const L=fresh(),a=L.choose({...good,biome:'alpine',seed:1000}).site,b=L.base;assert.notDeepEqual(a.trees.slice(0,20).map(t=>[t.x,t.y]),b.trees.slice(0,20).map(t=>[t.x,t.y]));done('generated alpine 1000 is another country than the hand-made one')}

const bad=[['seed text',{...good,seed:'2'},'config'],['seed negative',{...good,seed:-1},'config'],['seed too large',{...good,seed:4294967296},'config'],['seed missing',{schema:1,generator:2,layout:'alpha07/1',biome:'arid'},'config'],['biome',{...good,biome:'moon'},'config'],['biome __proto__',{...good,biome:'__proto__'},'config'],
 ['layout',{...good,layout:'alpha09/2'},'layout'],['layout with its own toString',{...good,layout:{toString:1}},'layout'],['layout missing',{schema:1,generator:2,biome:'arid',seed:1},'layout'],['generator version',{...good,generator:1},'version'],['future generator',{...good,generator:3},'version'],['schema',{...good,schema:2},'version'],
 ['not an object','alpine','record'],['list',[1],'record'],['unreadable text',{unreadable:'{"biome":'},'record']]
for(const [what,rec,reason] of bad){
 const L=fresh(),text=JSON.stringify(rec),r=L.choose(rec,true);assert.equal(r.site,L.base,what);assert.equal(r.state.ok,false);assert.equal(r.state.shown,'original');assert.equal(r.state.reason,reason,what+': '+r.state.reason+' '+r.state.problems)
 assert.equal(JSON.stringify(r.state.record),text,what+': the request is kept as it was');assert.equal(JSON.stringify(rec),text);assert(r.state.problems.length&&r.state.problems.every(p=>typeof p==='string'),what);assert.equal(L.log.length,1);assert.equal(L.log[0].reason,reason);JSON.parse(JSON.stringify(L.log))}
done(bad.length+' unusable requests: country of Alpha 07, request kept, reason and problems named')

{const broken=[['invalid',{tryGenerate:c=>({ok:false,plan:null,fallback:'alpha07',reason:'invalid',problems:['grade'],diagnostics:{seed:2},request:c})},'invalid'],['generator throws',{tryGenerate:()=>{throw new Error('boom')}},'error'],['nothing comes back',{tryGenerate:()=>undefined},'error']]
 for(const [what,g,reason] of broken){const L=fresh({gen:Object.assign({},EFProcGen,g)}),r=L.choose(good,true);assert.equal(r.site,L.base,what);assert.equal(r.state.reason,reason);assert.deepEqual(r.state.record,good)}
 const L=fresh({adapter:{choose:(w,b)=>({site:b,generated:false,reason:'adapter: test'})}}),r=L.choose(good,true);assert.equal(r.site,L.base);assert.equal(r.state.reason,'adapter');assert.match(r.state.problems[0],/adapter: test/)
 const T=fresh({adapter:{choose(){throw new Error('worse')}}});assert.equal(T.choose(good).state.reason,'adapter');assert.equal(T.choose(good).site,T.base)
 const N=LS.create({base:base(),gen:null,adapter:null,art:null});assert.equal(N.choose(good).site,N.base);assert.equal(N.choose(good).state.reason,'missing')
 done('failed generation, failed adapter, missing module: country of Alpha 07')}

// an error can pass (too little memory): asked for again it is tried again. A country that this program cannot build is not tried a second time.
for(const [reason,times] of [['error',2],['invalid',1]]){let n=0;const L=fresh({gen:Object.assign({},EFProcGen,{tryGenerate:c=>n++?EFProcGen.tryGenerate(c):{ok:false,plan:null,reason,problems:['test'],diagnostics:null,request:c}})});assert.equal(L.choose(good,true).state.reason,reason);assert.equal(L.choose(good,true).state.ok,times===2);assert.equal(n,times,reason)}
done('a passing error is not remembered, a country that cannot be built is')

{const L=fresh({art:{enabled:true,site(){throw new Error('no drawing')}}}),r=L.choose(good,true);assert.equal(r.state.ok,true);assert.equal(r.state.shown,'lowland');assert.equal(r.state.art,false);assert.equal(r.state.reason,'art');assert(!r.site.regional);assert.equal(L.log[0].reason,'art')
 // failures that only the renderer notices: first without the regional art, then the country of Alpha 07
 const K=fresh();K.choose(good,true);const one=K.fail('draw',new Error('no picture'));assert.equal(one.state.shown,'lowland');assert.equal(one.state.art,false);assert(!one.site.regional);assert.equal(one.state.reason,'art');assert.deepEqual(one.state.record,good);assert.equal(one.state.wantsArt,true)
 const two=K.fail('draw',new Error('no picture'));assert.equal(two.site,K.base);assert.equal(two.state.ok,false);assert.equal(two.state.reason,'draw');assert.deepEqual(two.state.record,good);assert.equal(K.fail('draw',new Error('x')),null,'the country of Alpha 07 has nothing to fall back to')
 assert.equal(K.log.length,2);assert.equal(K.choose(good,true).state.art,true,'asked for again it is tried again')
 for(let i=0;i<40;i++)K.choose({...good,seed:-1});assert(K.log.length<=20);done('missing regional drawing: same country without it; still failing: country of Alpha 07; short log')}
