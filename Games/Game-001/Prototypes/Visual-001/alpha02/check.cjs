const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const g=require('../../../Development/web/game-core.js'),create=require('./model.js'),m=create(g,0)
assert.equal(g.VERSION,'8.1')
assert.equal(m.steady(),2);assert.equal(m.speed(),0);assert.equal(m.act('buy','mine'),0)
const state=JSON.stringify(m.s)
assert.equal(m.preview('buy','mine'),4);assert.equal(m.preview('research','R01'),null)
assert.equal(JSON.stringify(m.s),state)
m.advance(6);assert.equal(m.s.money,12);assert(m.act('buy','mine'));assert.equal(m.speed(),1)
for(let id of m.ids)assert.equal(m.preview('buy',id),4)
m.advance(54);assert.equal(m.s.money,216)
console.log('PASS 1 — costs, first minute, previews, no free purchase')
for(const [id,n] of [['mine',4],['smelter',4],['depot',6],['mine',8]]){
 assert.equal(m.preview('buy',id),n);assert(m.act('buy',id));assert.equal(m.steady(),n)
}
assert.equal(m.goal()[0],4);assert.equal(m.speed(),2)
console.log('PASS 2 — sustained rates 4, 4, 6, 8 and goal progression')
m.advance(600);assert.equal(m.act('research','R01'),0);assert(m.act('research','R00'));assert.equal(m.goal()[0],5);assert.equal(m.act('research','R00'),0);assert(m.act('research','R01'));assert.equal(m.goal()[0],6)
for(const id of g.RESEARCH_IDS.slice(2)){m.s.money=1e9;const val=m.preview('research',id);assert(m.act('research',id));assert.equal(m.steady(),val)}
for(const id of m.ids){const val=m.preview('upgrade',id);assert(m.act('upgrade',id));assert.equal(m.steady(),val)}
assert.equal(m.speed(),3)
console.log('PASS 3 — ten research entries, requirements, three upgrade types')
const a=create(g,0);assert.equal(g.applyOffline(a.s,120000).earned,240);assert.equal(g.applyOffline(a.s,120000).earned,0)
console.log('PASS 4 — no duplicate credit for a two-minute return')
// ---- bulk purchases: the same money, counts and income as the single purchases of the real core
const clone=x=>JSON.parse(JSON.stringify(x))
function single(state,mode,id,limit,byMoney){       // reference: the core alone, one purchase after the other
 const c=clone(state),price=mode==='buy'?g.buyCost:g.upgradeCost,op=mode==='buy'?g.buy:g.upgrade
 let n=0,paid=0;while(n<limit){const p=price(c,id);if(byMoney&&paid+p>state.money)break;if(!byMoney)c.money=p;if(!op(c,id))break;paid+=p;n++}
 return {n,paid,c}
}
let cases=0
for(const mode of ['buy','upgrade'])for(const id of g.MACHINE_IDS)for(const money of [0,11,12,59.5,314,315.25,1000,5000,123456.78,1e7]){
 const b=create(g,0);b.s.money=money;const before=JSON.stringify(b.s)
 const ten=b.plan(mode,id,10),ref10=single(b.s,mode,id,10,false),max=b.plan(mode,id,'max'),refMax=single(b.s,mode,id,1000,true)
 assert.equal(JSON.stringify(b.s),before,'a preview changed the state')
 assert.equal(ten.cost,ref10.paid);assert.equal(ten.n,10);assert.equal(ten.ok,money>=ref10.paid)
 assert.equal(max.n,refMax.n);if(refMax.n){assert.equal(max.cost,refMax.paid);assert(max.cost<=money)}
 // fixed quantity: all or nothing
 const got=b.act(mode,id,10)
 if(money>=ref10.paid){assert.equal(got,10);assert.equal(b.s.money,money-ref10.paid);assert.deepEqual(b.s.machines,ref10.c.machines);assert.equal(b.steady(),ten.after)}
 else{assert.equal(got,0);assert.equal(JSON.stringify(b.s),before)}
 const d=create(g,0);d.s.money=money;const start=JSON.stringify(d.s),bought=d.act(mode,id,'max')
 assert.equal(bought,refMax.n);assert(d.s.money>=0)
 if(bought){assert.equal(d.s.machines[id][mode==='buy'?'count':'level'],(mode==='buy'?1:0)+bought);assert.equal(d.steady(),max.after);assert(d.s.money<d.cost(mode,id),'max left a purchase affordable')}
 else assert.equal(JSON.stringify(d.s),start)
 cases++
}
{const b=create(g,0);b.s.money=1500;assert.equal(b.plan('research','R00',10).n,1);assert.equal(b.act('research','R00','max'),1);assert.equal(b.s.money,0)}
console.log('PASS 5 — bulk ×10 and Max equal the single core purchases in',cases,'cases; previews change nothing; no partial ×10')
// ---- research step: any of the three technologies completes it, so it names none
for(const id of ['R01','R02','R03']){const b=create(g,0);for(const [k,n] of [['mine',7],['smelter',3],['depot',3]])for(let i=0;i<n;i++){b.s.money=1e9;b.act('buy',k)}
 b.s.money=1500;assert(b.act('research','R00'));assert.equal(b.goal()[0],5);assert.equal(b.goal()[1],'Erforsche deine erste Technologie')
 b.s.money=g.RESEARCH[id].cost;assert(b.act('research',id));assert.equal(b.goal()[0],6)}
assert.deepEqual([1,2,4,5,9,10,24,25,99].map(m.tier),[0,1,1,2,2,3,3,4,4]);assert.equal(m.nextTier(1),2);assert.equal(m.nextTier(5),10);assert.equal(m.nextTier(25),null)
console.log('PASS 6 — research step text matches what completes it; building milestones at 2, 5, 10, 25')
const html=fs.readFileSync(process.argv[2]||__dirname+'/EF-Alpha02.html','utf8')
function scripts(t){return Array.from(t.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi),x=>x[1])}
let time=0,loop,evt
class El{constructor(){this.children=[];this.textContent=''}setAttribute(k,v){this[k]=v}append(el){this.children.push(el)}replaceChildren(){this.children=[]}querySelectorAll(){return this.nodes=Array.from({length:4},()=>new El())}}
const els={},get=k=>els[k]??=new El()
const doc={hidden:false,getElementById:get,createElement:()=>new El(),addEventListener:(k,fn)=>evt=fn}
const page={S:{opt:{}},ui:{}}
let sent
get('world').contentWindow={postMessage:d=>{sent=d}}
const ctx=vm.createContext({document:doc,addEventListener:()=>{},performance:{now:()=>time},Date:{now:()=>time},setInterval:fn=>loop=fn,setTimeout:()=>1,clearTimeout:()=>{}})
ctx.self=ctx
for(const s of scripts(html))vm.runInContext(s,ctx)
const nested=get('world').srcdoc
assert(nested.includes('window.EFWorldPage'))
for(const s of scripts(nested))new vm.Script(s)
assert.equal(get('rows').children.length,3);time=6000;loop();get('rows').children[0].nodes[3].onclick()
assert.equal(get('cash').textContent,'0 Geld');assert.equal(sent.efSpeed,1);assert.equal(sent.efGrowth.mine.count,2)
doc.hidden=true;evt();time+=120000;doc.hidden=false;evt();assert.equal(get('cash').textContent,'480 Geld')
get('upgrade').onclick();get('rows').children[0].nodes[3].onclick();assert.equal(get('cash').textContent,'180 Geld')
get('buy').onclick();get('qty').onclick();assert.equal(get('qty').textContent,'Menge ×10')
get('rows').children[0].nodes[3].onclick();assert.equal(get('cash').textContent,'180 Geld');assert.match(get('message').textContent,/für 10 Stück/)
get('qty').onclick();assert.equal(get('qty').textContent,'Menge Max');get('rows').children[0].nodes[3].onclick();assert(sent.efGrowth.mine.count>2);assert.match(get('message').textContent,/Neuer Anbau/)
get('research').onclick();assert.equal(get('rows').children.length,10);assert.equal(get('qty').disabled,true)
// the bridge in the picture lets only small whole numbers through and only from the page around it
{const bridge=scripts(nested).find(t=>t.includes('efGrowth'));let hear;const parent={postMessage(){}},E={S:{opt:{}},ui:{},R:{ui:{}}}
 vm.runInNewContext(bridge,{addEventListener:(k,f)=>hear=f,window:{EFWorldPage:E},parent,Number,Object})
 hear({source:{},data:{efSpeed:2,efGrowth:{mine:{count:9,level:0}}}});assert.equal(E.R.ui.growth,undefined)
 hear({source:parent,data:{efSpeed:7,efGrowth:{}}});assert.equal(E.R.ui.growth,undefined)
 hear({source:parent,data:{efSpeed:2,efGrowth:{mine:{count:'<b>',level:-1},smelter:{count:3,level:1}}}});assert.deepEqual(JSON.parse(JSON.stringify(E.R.ui.growth)),{mine:{count:0,level:0},smelter:{count:3,level:1},depot:{count:0,level:0}});assert.equal(E.S.opt.speed,2)}
console.log('PASS 7 — packed scripts, UI actions with DOM stand-in, quantity button, bridge, return. No browser rendering tested.')
