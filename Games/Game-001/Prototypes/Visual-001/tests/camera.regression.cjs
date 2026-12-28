// Seven regression tests from ChatGPT's review 001a (unchanged apart from the module path).   node tests/camera.regression.cjs [path/to/camera.js]
const assert=require('node:assert/strict'),test=require('node:test'),{create}=require(require('node:path').resolve(process.argv[2]||require('node:path').join(__dirname,'..','tools','handover','world','camera.js')));
const cam=()=>create({w:400,h:800})
for(let mode of ['pinch','pan']){
test(mode+' interrupted by rotation releases click lock after 400ms',()=>{
 let c=cam();c.place([200,400],2);c.down(1,100,300,0);if(mode==='pinch')c.down(2,300,300,10);c.move(1,85,300,20);c.move(1,75,300,25);assert.equal(c.blockUntil,Infinity);c.resize(800,400,1,1000);c.up(1,75,300,1010);c.up(2,300,300,1011);assert.equal(c.blockUntil,1400);assert.equal(c.focal,null);assert.equal(c.fingers(),0);assert.equal(c.gesture,null);assert.ok(c.down(3,20,20,1500))
})}
function pinch(){let c=cam();c.down(1,190,300,0);c.down(2,210,300,10);c.move(1,25,300,20);c.move(2,375,300,20);return c}
test('hard cap during contact',()=>assert.equal(pinch().z,3))
test('no change in focal point after release',()=>{let c=pinch();c.up(1,25,300,50);c.up(2,375,300,50);c.step(1);assert.equal(c.z,3);assert.deepEqual(c.toBase(200,300),[200,300])})
test('reverse immediately after reaching maximum',()=>{let c=pinch();c.move(2,371,300,60);assert.ok(c.z<3)})
test('no double tap across resize',()=>{let c=cam(),n=0;c.onDoubleTap=()=>n++;c.down(1,40,40,10);c.up(1,40,40,20);c.resize(800,400,1,40);c.down(1,40,40,50);c.up(1,40,40,60);assert.equal(n,0)})
test('fade and return unchanged',()=>{let c=cam();for(let [z,v] of [[1.49,0],[1.76,1],[1.72,1],[1.45,0]]){c.place([200,400],z);c.step(.02);assert.equal(c.reveal,v)}})
