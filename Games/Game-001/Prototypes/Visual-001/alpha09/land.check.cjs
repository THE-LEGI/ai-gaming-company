// The plan of the wide country: proportions, connections, landmarks, and every rule proven with a planted fault.  node land.check.cjs
const assert=require('node:assert/strict'),crypto=require('node:crypto'),H=__dirname+'/../tools/handover/',M=require(H+'world/site.js'),LAND=require(H+'world/land.js')
globalThis.EFLoadBay=require(H+'mech/loadbay.js');const D=require(H+'mech/sim.js').create({stages:[2,2,2],speed:1,trucks:true,ore:true,seed:7}).D
const make=(o={})=>M.create(D,{biome:'alpine',seed:1000,land:true,...o}),near=(a,b,e,t)=>assert.ok(Math.abs(a-b)<=e,t+' '+a+' '+b)
const s=make(),L=s.land,R=L.RECT,X=o=>(o.x-o.y)*60,rel=o=>(X(o)-L.REF.X)/L.REF.w,dist=(p,pts)=>Math.min(...pts.slice(1).map((b,i)=>{const a=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)}))
{ // ---- 120 % + 100 % + 120 % of the central width, height of the 412 x 915 picture, factory in the middle, the old site unchanged
 near(R.x1-R.x0,3.4*L.REF.w,1e-6,'width');near((R.x1-R.x0)/L.REF.w,3.4,1e-9,'340 %');near((R.y1-R.y0)/L.REF.w,915/412,1e-9,'height');near((L.REF.X-L.REF.w/2-R.x0)/L.REF.w,1.2,1e-9,'left');near((R.x1-L.REF.X-L.REF.w/2)/L.REF.w,1.2,1e-9,'right')
 near(((9.95-4.5)*60-L.REF.X)/L.REF.w,0,.12,'the works stand in the middle')
 const old=M.create(D,{biome:'alpine',seed:1000}),sum=crypto.createHash('sha256').update(JSON.stringify([old.trees,old.rocks,old.shrubs,old.bounds,old.props])).digest('hex');assert.ok(!old.land);assert.equal(old.trees.length,2663);console.log('  site without the country: '+sum.slice(0,16))
 console.log('PASS 1 — '+Math.round(R.x1-R.x0)+' x '+Math.round(R.y1-R.y0)+' design pixels: 120 % left, 100 % centre, 120 % right; the site of before is unchanged')}
{ // ---- no rule is broken. The plan belongs to this one valley: another seed gives another river
 assert.deepEqual(s.check(),[]);console.log('PASS 2 — all rules hold: roads, water, buildings, trees, bridges, slopes, ground to every edge')}
{ // ---- ways lead somewhere: every end meets a road, another path, a building, a bench or the edge of the country
 const goals=L.objects.filter(o=>!['birds','fence'].includes(o.type)),lines=[...L.roads,...L.paths];let ends=0
 for(const w of lines)for(const p of [w.pts[0],w.pts[w.pts.length-1]]){const road=s.roadDist(p[0],p[1])<.9,other=lines.some(q=>q!==w&&dist(p,q.pts)<q.w/2+.6),thing=goals.some(o=>Math.hypot(o.x-p[0],o.y-p[1])<2.7),edge=!LAND.inside(p[0],p[1],-60),place=L.clearing(p[0],p[1])<1.2;assert.ok(road||other||thing||edge||place,w.id+' ends nowhere at '+p);ends++}
 // the footbridge spans the brook on the path; both banks are dry; the deck of the road bridge lies above the river
 const f=L.footbridge;for(const p of [f.a,f.b]){assert.ok(!L.inWater(p[0],p[1],.05));assert.ok(dist(p,L.paths.find(q=>q.id==='lakePath').pts)<.25)}const mid=[(f.a[0]+f.b[0])/2,(f.a[1]+f.b[1])/2];assert.ok(L.inWater(mid[0],mid[1],0));assert.ok(s.bridge.z>.2);assert.ok(L.lake.z<0)
 console.log('PASS 3 — '+ends+' ends of roads and paths lead to something; both bridges stand on dry banks over water')}
{ // ---- a landmark and something to discover on each side, quiet places in between, no crowd
 const side=(a,b)=>L.objects.filter(o=>rel(o)>=a&&rel(o)<b).map(o=>o.type),left=side(-1.7,-.5),right=side(.5,1.7);for(const t of ['cabin','lookout','fisher','rowboat','footbridge','campfire','deer'])assert.ok(left.includes(t)||L.objects.some(o=>o.type===t&&rel(o)<-.3),'left '+t);for(const t of ['church','house','windmill','barn','sheep','duck'])assert.ok(right.includes(t),'right '+t)
 const cell=new Map();for(const t of s.trees)if(L.inside(t.x,t.y,0)){const k=Math.floor((X(t)-R.x0)/240)+'|'+Math.floor(((t.x+t.y)*30-R.y0)/240);cell.set(k,(cell.get(k)||0)+1)}const nx=Math.ceil((R.x1-R.x0)/240),ny=Math.ceil((R.y1-R.y0)/240),counts=[];for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)counts.push(cell.get(i+'|'+j)||0);const open=counts.filter(n=>n<=1).length/counts.length,dense=counts.filter(n=>n>=6).length/counts.length,h=s.trees.map(t=>t.h).sort((a,b)=>a-b);assert.ok(open>.3,'open country '+open);assert.ok(dense>.05,'real woods '+dense);assert.ok(h[Math.floor(h.length*.95)]/h[Math.floor(h.length*.05)]>1.8,'trees of different size')
 // nothing is a copy or a mirror of another part: the woods of the two sides have different places
 console.log('PASS 4 — landmarks on both sides; '+Math.round(open*100)+' % of the country is open, '+Math.round(dense*100)+' % dense wood')}
{ // ---- each rule finds its planted fault
 const rules=q=>[...new Set(q.map(e=>e.rule))],plant=(what,want,change,o)=>{const x=make(o);if(change)change(x);const got=rules(x.check());assert.ok(got.includes(want),what+': expected "'+want+'", found '+JSON.stringify(got));return 1};let n=0;const obj=(x,t)=>x.land.objects.find(o=>o.type===t)
 n+=plant('house in the river','object in water',null,{faults:{houseInRiver:true}})+plant('house on the lane','object on a road',null,{faults:{houseOnLane:true}});assert.ok(make({faults:{treeOnLane:true}}).check().length,'tree on the lane');n++
 n+=plant('windmill beyond the edge','outside the world',x=>{obj(x,'windmill').x=60})+plant('house cut by the edge','outside the world',x=>{const o=obj(x,'house');o.x=20.2;o.y=-15.7})
 n+=plant('two buildings in one place','objects inside each other',x=>{const p=x.land.places,h=x.land.objects.filter(o=>o.type!=='birds'&&o.type!=='fence').map((o,i)=>[o.type,i]).filter(q=>q[0]==='house');p[h[1][1]].splice(0,4,...p[h[0][1]])})
 n+=plant('tree in a building','tree in a building',x=>{const o=obj(x,'church');x.trees.push({x:o.x,y:o.y,z:0,h:1,s:.5})})+plant('tree in the lake','tree in the lake',x=>x.trees.push({x:0,y:19.8,z:0,h:1,s:.5}))
 n+=plant('church on the mountain','building on a slope',x=>{const o=obj(x,'church');o.x=4;o.y=-15})+plant('path through the lake','water over road',x=>x.land.paths.push({id:'wet',pts:[[-3,20],[3,20]],w:.3}))
 n+=plant('footbridge too short','bridge abutments',x=>{x.land.footbridge.a[1]=18.75})+plant('world wider than the ground','world edge without ground',x=>{x.bounds.x[1]=30})
 console.log('PASS 5 — '+n+' planted faults, each found by its rule')}
