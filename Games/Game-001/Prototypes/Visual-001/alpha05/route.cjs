const g=require('../../../Development/web/game-core.js'),m=require('./model.js')(g,0),assert=require('node:assert/strict')
let t=0
for(const id of ['mine','mine','smelter','depot','mine','R00','R01']){
 const mode=id.startsWith('R')?'research':'buy'
 while(m.s.money < m.cost(mode,id)&&t<1000){m.advance(.25);t+=.25}
 assert(m.act(mode,id));console.log(t,id,m.steady(),m.s.money)
}
assert.equal(t,542)
