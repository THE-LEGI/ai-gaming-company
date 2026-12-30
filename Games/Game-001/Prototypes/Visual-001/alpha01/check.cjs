const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const g=require('../../../Development/web/game-core.js'),create=require('./model.js'),m=create(g,0)
assert.equal(g.VERSION,'8.1')
assert.equal(m.steady(),2);assert.equal(m.speed(),0);assert.equal(m.act('buy','mine'),false)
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
m.advance(600);assert(!m.act('research','R01'));assert(m.act('research','R00'));assert.equal(m.goal()[0],5);assert(!m.act('research','R00'));assert(m.act('research','R01'));assert.equal(m.goal()[0],6)
for(const id of g.RESEARCH_IDS.slice(2)){m.s.money=1e9;const val=m.preview('research',id);assert(m.act('research',id));assert.equal(m.steady(),val)}
for(const id of m.ids){const val=m.preview('upgrade',id);assert(m.act('upgrade',id));assert.equal(m.steady(),val)}
assert.equal(m.speed(),3)
console.log('PASS 3 — ten research entries, requirements, three upgrade types')
const a=create(g,0);assert.equal(g.applyOffline(a.s,120000).earned,240);assert.equal(g.applyOffline(a.s,120000).earned,0)
console.log('PASS 4 — no duplicate credit for a two-minute return')
const html=fs.readFileSync(process.argv[2]||__dirname+'/EF-Alpha01.html','utf8')
function scripts(t){return Array.from(t.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi),x=>x[1])}
let time=0,loop,evt
class El{constructor(){this.children=[];this.textContent=''}setAttribute(k,v){this[k]=v}append(el){this.children.push(el)}replaceChildren(){this.children=[]}querySelectorAll(){return this.nodes=Array.from({length:4},()=>new El())}}
const els={},get=k=>els[k]??=new El()
const doc={hidden:false,getElementById:get,createElement:()=>new El(),addEventListener:(k,fn)=>evt=fn}
const page={S:{opt:{}},ui:{}}
get('world').contentWindow={postMessage:d=>{page.S.opt.speed=page.ui.speed=d.efSpeed}}
const ctx=vm.createContext({document:doc,addEventListener:()=>{},performance:{now:()=>time},Date:{now:()=>time},setInterval:fn=>loop=fn,setTimeout:()=>1,clearTimeout:()=>{}})
ctx.self=ctx
for(const s of scripts(html))vm.runInContext(s,ctx)
const nested=get('world').srcdoc
assert(nested.includes('window.EFWorldPage'))
for(const s of scripts(nested))new vm.Script(s)
assert.equal(get('rows').children.length,3);time=6000;loop();get('rows').children[0].nodes[3].onclick()
assert.equal(get('cash').textContent,'0 Geld');assert.equal(page.S.opt.speed,1)
doc.hidden=true;evt();time+=120000;doc.hidden=false;evt();assert.equal(get('cash').textContent,'480 Geld')
get('upgrade').onclick();get('rows').children[0].nodes[3].onclick();assert.equal(get('cash').textContent,'180 Geld')
get('research').onclick();assert.equal(get('rows').children.length,10)
console.log('PASS 5 — packed scripts, UI actions with DOM stand-in, return, nested script syntax. No browser rendering tested.')
