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
console.log('PASS 6 — research step text matches what completes it')
const {open}=require('./standin.cjs'),P=open(process.argv[2]||__dirname+'/EF-Alpha09.html'),get=P.get,scripts=require('./standin.cjs').scripts
const sent={get efSpeed(){return P.sent().efSpeed},get efGrowth(){return P.sent().efGrowth}}
let time=0;const loop=()=>{P.clock(time);P.loop()},evt=h=>{P.clock(time);P.hide(h)}
const nested=get('world').srcdoc
assert(nested.includes('window.EFWorldPage'))
for(const s of scripts(nested))new vm.Script(s)
assert.equal(get('cards').children.length,3);time=6000;loop();P.card(0).button.onclick()
assert.equal(get('cash').textContent,'0 Geld');assert.equal(sent.efSpeed,1);assert.equal(sent.efGrowth.mine.count,2)
evt(true);time+=120000;evt(false);assert.equal(get('cash').textContent,'480 Geld')
get('upgrade').onclick();P.card(0).button.onclick();assert.equal(get('cash').textContent,'180 Geld')
get('buy').onclick();get('qty-10').onclick();assert.equal(get('qty-10')['aria-pressed'],'true');assert.equal(get('qty-1')['aria-pressed'],'false')
P.card(0).button.onclick();assert.equal(get('cash').textContent,'180 Geld');assert.match(get('message').textContent,/für 10 Stück/)
get('qty-max').onclick();P.card(0).button.onclick();assert(sent.efGrowth.mine.count>2);assert.doesNotMatch(get('message').textContent,/Anbau/)
get('research').onclick();assert.equal(get('techs').children.length,10);assert.equal(get('factoryView').inert,true);assert.equal(P.sent().efPause,true)
// the bridge in the picture lets only small whole numbers through and only from the page around it
{const bridge=scripts(nested).find(t=>t.includes('efGrowth'));let hear;const parent={postMessage(){}},cv={classList:{remove(){this.dim=false},add(){this.dim=true}}},E={S:{opt:{}},ui:{},R:{ui:{}},setProgress:(...a)=>told.push(a)},told=[],body={classList:{contains:()=>false}}
 vm.runInNewContext(bridge,{addEventListener:(k,f)=>hear=f,window:{EFWorldPage:E,requestAnimationFrame(){}},document:{getElementById:()=>cv,body},parent,Number,Object})
 hear({source:{},data:{efSpeed:2,efGrowth:{mine:{count:9,level:0}}}});assert.equal(E.R.ui.growth,undefined)
 hear({source:parent,data:{efSpeed:7,efGrowth:{}}});assert.equal(E.R.ui.growth,undefined)
 hear({source:parent,data:{efSpeed:2,efGrowth:{mine:{count:'<b>',level:-1},smelter:{count:3,level:1}}}});assert.deepEqual(JSON.parse(JSON.stringify(E.R.ui.growth)),{mine:{count:0,level:0},smelter:{count:3,level:1},depot:{count:0,level:0}});assert.equal(E.S.opt.speed,2)
 // the looks: the first counts and those of another game stand there at once, a purchase in the same game is a conversion
 for(const [mine,game] of [[3,0],[20,0],[20,1],[41,1]])hear({source:parent,data:{efSpeed:0,efGame:game,efGrowth:{mine:{count:mine,level:0},smelter:{count:2,level:4},depot:{count:1,level:0}}}});assert.equal(cv.classList.dim,false)
 assert.deepEqual(JSON.parse(JSON.stringify(told)),[[{mine:0,furnace:3,depot:0},true],[{mine:3,furnace:2,depot:1},true],[{mine:20,furnace:2,depot:1},false],[{mine:20,furnace:2,depot:1},true],[{mine:41,furnace:2,depot:1},false]])}
// a loaded game: dark and silent until the pictures of its looks are made ready, at most 2.5 s; its machines do not rise as "+n" as if they had just been bought
for(const late of [false,true]){const bridge=scripts(nested).find(t=>t.includes('efGrowth'));let hear,made=false,time=0,frames=[];const posts=[],cleared=[],parent={postMessage:d=>posts.push(d)},cv={dim:true,classList:{remove(){cv.dim=false},add(){cv.dim=true}}},step=ms=>{time+=ms;const l=frames;frames=[];l.forEach(f=>f(time))}
 const E={S:{opt:{}},ui:{},R:{ui:{},shell:{look:id=>({id}),of:id=>id==='mine'?{ready:L=>L.id==='mine'&&made}:null},growth:{place(){cleared.push(E.R.ui.growth)}}},setProgress(){}},send=(n,game)=>hear({source:parent,data:{efSpeed:0,efGame:game,efGrowth:{mine:{count:n,level:0},smelter:{count:n,level:0},depot:{count:n,level:0}}}})
 vm.runInNewContext(bridge,{addEventListener:(k,f)=>hear=f,performance:{now:()=>time},window:{EFWorldPage:E,requestAnimationFrame:f=>{frames.push(f);return 1}},document:{getElementById:()=>cv,body:{classList:{contains:()=>false}}},parent,Number,Object})
 send(85,0);for(let i=0;i<10;i++){step(50);send(85,0)}assert.deepEqual([cv.dim,posts.length],[true,0],'the wrong look would be seen');if(late){for(let i=0;i<50;i++)step(50)}else{made=true;for(let i=0;i<3;i++)step(50)}
 assert.equal(cv.dim,false);assert.equal(posts.length,1);assert.equal(posts[0].efReady,1);assert.deepEqual(cleared,[null]);send(86,0);assert.deepEqual([posts.length,cleared.length],[2,1],'a purchase does rise');assert.equal(cv.dim,false);
 made=false;send(200,1);assert.deepEqual(cleared,[null,null]);assert.equal(E.R.ui.growth.mine.count,200);assert.deepEqual([cv.dim,posts.length],[true,3],'another game: dark until its looks are ready, but answered at once');step(50);assert.equal(cv.dim,true);made=true;for(let i=0;i<3;i++)step(50);assert.deepEqual([cv.dim,posts.length],[false,3])}
console.log('PASS 7 — packed scripts, UI actions with DOM stand-in, quantity buttons, bridge, return. No browser rendering tested.')
