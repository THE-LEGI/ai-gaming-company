// The extensions stand on free ground: not in buildings, lanes, the crane zone or walking routes, and not in one another.  node world.check.cjs
const assert=require('node:assert/strict'),path=require('node:path')
const W=path.join(__dirname,'..','tools','handover'),Design=require(W+'/mech/design.js'),Site=require(W+'/world/site.js'),Growth=require(W+'/world/growth.js')
const TIERS=require('./model.js').TIERS
assert.deepEqual(Growth.TIERS,TIERS,'model.js and growth.js name different milestones')
const list=Growth.footprints()
let n=0
for(const biome of Object.keys(Site.BIOME)){
 const D=Design.design(2,2,2),S=Site.create(D,{biome,seed:1000}),problems=[]
 const hit=(a,b)=>a[1]<b[3]&&a[3]>b[1]&&a[2]<b[4]&&a[4]>b[2]
 for(const u of list){
  const [name,x0,y0,x1,y1]=u,pts=[];for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)pts.push([x0+(x1-x0)*i/8,y0+(y1-y0)*j/8])
  for(const q of S.solids())if(hit(u,q))problems.push(name+' in '+q[0])
  if(!pts.every(p=>Site.inPoly(S.yard,p[0],p[1])))problems.push(name+' outside the yard')
  if(pts.some(p=>S.roadDist(p[0],p[1])<0.03))problems.push(name+' on a road')
  if(pts.some(p=>S.inTruckSweep(p[0],p[1],0.05)||S.inCraneZone(p[0],p[1])))problems.push(name+' in a vehicle or crane zone')
  for(const [a,b] of S.edges){const A=S.nodes[a],B=S.nodes[b];for(let i=0;i<=200;i++){const x=A[0]+(B[0]-A[0])*i/200,y=A[1]+(B[1]-A[1])*i/200
    if(x>x0-0.1&&x<x1+0.1&&y>y0-0.1&&y<y1+0.1){problems.push(name+' in the walking route '+a+'-'+b);i=201}}}
  for(const q of S.posts())if(q[1]>x0-0.03&&q[1]<x1+0.03&&q[2]>y0-0.03&&q[2]<y1+0.03)problems.push(name+' around '+q[0])
 }
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)if(hit(list[i],list[j]))problems.push(list[i][0]+' overlaps '+list[j][0])
 assert.deepEqual(problems,[],biome);n++
}
console.log('PASS',list.length,'footprints free in',n,'biomes')
