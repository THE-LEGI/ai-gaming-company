// Regression (found by review on ALPHA 02): the purchase booked is the one the button showed, never a bigger one.
// Runs the packed page's scripts with a DOM stand-in.  node max.check.cjs [page]
const assert=require('node:assert/strict'),{open}=require('./standin.cjs')
const page=process.argv[2]||__dirname+'/EF-Alpha05.html'
function at26(mode){const p=open(page);if(mode)p.click(mode);p.click('qty');p.click('qty');assert.equal(p.text('qty'),'Menge Max');p.clock(13000);p.loop();assert.equal(p.text('cash'),'26 Geld');return p}
{const p=at26(),offer=p.row(0).nodes[3].textContent
 assert.equal(offer,'+1\n12 Geld');p.clock(13500);p.row(0).nodes[3].onclick()       // income reaches 27 before the next render
 assert.match(p.text('message'),/\+1 Bergwerk/,'booked more than the button showed: '+p.text('message'));assert.equal(p.text('cash'),'15 Geld')}
console.log('PASS Max books the shown offer (1 mine for 12), not the bigger one the newer money would allow')
{const G=require('../../../Development/web/game-core.js'),create=require('./model.js'),x=create(G,0)
 const a=G.upgradeCost(x.s,'mine'),two=(()=>{const c=JSON.parse(JSON.stringify(x.s));c.money=1e12;let t=0;for(let i=0;i<2;i++){t+=G.upgradeCost(c,'mine');G.upgrade(c,'mine')}return t})()
 const p=at26(),t=ms=>{p.clock(ms);p.loop()}
 p.click('upgrade');for(let ms=15000;Number(p.text('cash').replace(/\D/g,''))<two-4;ms+=1000)t(ms)
 const before=Number(p.text('cash').replace(/\D/g,'')),offer=p.row(0).nodes[3].textContent;assert.equal(offer.replace(/\D+/g,' ').trim(),'1 '+a)
 p.clock(p.now()+3000);p.row(0).nodes[3].onclick();assert.match(p.text('message'),/Tempo ×2/);assert(Number(p.text('cash').replace(/\D/g,''))>=before-a)
 // the same rule in the model, for both kinds and fixed quantities
 for(const mode of ['buy','upgrade'])for(const qty of [1,10,'max']){
  const m=create(G,0);m.s.money=1e4;const q=m.quote(mode,'mine',qty),had=m.s.money;m.s.money=1e12
  const got=m.commit(q);assert.equal(got,q.n);assert.equal(1e12-m.s.money,q.cost)
  assert.equal(m.commit(q),0,'a used offer must not book again');assert.equal(had,1e4)
 }
 {const m=create(G,0);m.s.money=1e4;const q=m.quote('buy','mine','max');m.s.money=q.cost-1;const s=JSON.stringify(m.s);assert.equal(m.commit(q),0);assert.equal(JSON.stringify(m.s),s)}
}
console.log('PASS the same for speed upgrades; a used or no longer payable offer books nothing')
