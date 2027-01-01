"""Lossless draw preparation for the pinned Village build. No changes to the game clock."""
import json, hashlib
from pathlib import Path
def optimize(game):
 if hashlib.sha256(game.encode()).hexdigest()!='45d1cdcef6e3e45a3ad0ca7d9d16d55a34c3db48f4f8c5c4557a04a394966334':raise ValueError('Expected Village APK 3 source')
 marker="document.getElementById('world').srcdoc="
 start=game.index(marker)+len(marker)
 w,end=json.JSONDecoder().raw_decode(game[start:])
 def edit(a,b):
    nonlocal w
    assert w.count(a)==1,(a[:48],w.count(a))
    w=w.replace(a,b)
 # Cache only exact height samples for static scenery, bounded per site. No rounding.
 edit('  function kit(c, K, o, axis) { const X =', '''  const terrainSamples = new WeakMap();
  function sampleGround(site,x,y) {
    let m=terrainSamples.get(site);
    if (!m || m.fn!==site.height) {
      m={fn:site.height,x:new Float64Array(4096),y:new Float64Array(4096),z:new Float64Array(4096)};
      m.x.fill(NaN); terrainSamples.set(site,m);
    }
    const i=(Math.imul(x*8191|0,1597334677)^Math.imul(y*8179|0,3812015801))&4095;
    if(Object.is(m.x[i],x)&&Object.is(m.y[i],y))return m.z[i];
    const z=site.height(x,y);m.x[i]=x;m.y[i]=y;m.z[i]=z;return z;
  }
  function kit(c, K, o, axis) { const X =''')
 i=w.index('function kit(c, K, o, axis)'); w=w[:i]+w[i:].replace('K.site.height ? K.site.height(x, y) : z0','K.site.height ? sampleGround(K.site,x,y) : z0',1)
 # Identical occluders for every lamp/worker in one layout pass.
 edit('function slotOf(x, y, h) { const occ = occluders();','function slotOf(x, y, h, occ = occluders()) {')
 a=w.index('      for (const l of lamps) slots[');b=w.index('      // ALPHA 02:',a)
 edit(w[a:b], '      const solids=top?null:occluders(), depthSlot=(x,y,h)=>slotOf(x,y,h,solids);\n'+w[a:b].replace('slotOf(', 'depthSlot('))
 # Camera matrices are always evaluated. Only exact repeats reuse a transformed path.
 edit('    const livePath = path => { if (LV) { const h = home.cam, k = sc / h.sc, q = new Path2D(); q.addPath(path, new DOMMatrix([k, 0, 0, k, ox - h.ox * k, oy - h.oy * k])); return q; }','''    const projectedPaths=new WeakMap();
    const livePath = path => { if (LV) {
      const h=home.cam,k=sc/h.sc,x=ox-h.ox*k,y=oy-h.oy*k,prev=projectedPaths.get(path);
      if(prev&&prev.k===k&&prev.x===x&&prev.y===y)return prev.q;
      const q=new Path2D();q.addPath(path,new DOMMatrix([k,0,0,k,x,y]));
      projectedPaths.set(path,{k,x,y,q});return q;
    }''')
 edit('    function water(dt) {','''    let waveSite, waves=[], reflections=[];
    function water(dt) {''')
 edit('      g.save(); if (!(ui.faults && ui.faults.reflectionUnclipped))','''      if(waveSite!==site){
        waves=[];reflections=[];waveSite=site;
        for(let i=0;i<site.trees.length;i+=2)if(!(bankGap[i]<0||bankGap[i]>2.4))reflections.push(i);
      }
      g.save(); if (!(ui.faults && ui.faults.reflectionUnclipped))''')
 edit('for (let i = 0; i < site.trees.length; i += 2) { const tr = site.trees[i], dd = bankGap[i];','for (const i of reflections) { const tr = site.trees[i], dd = bankGap[i];')
 a=w.index('const q = (hash(i, 31) - 0.5) * 1.8, x0 =');b=w.index('x = bd.x[0] + ((x0',a)
 edit(w[a:b], 'if(!waves[i]){'+w[a:b].rstrip(' ,')+';waves[i]={q,x0,sp,span};} const {q,x0,sp,span}=waves[i], ')
 from smooth import smooth
 return smooth(game[:start]+json.dumps(w,ensure_ascii=False).replace('<',r'\u003c')+game[start+end:])
if __name__=='__main__':
 g=optimize(Path('game.html').read_text())
 Path('new.html').write_text(g)
 Path('fast.html').write_text(json.JSONDecoder().raw_decode(g.split("document.getElementById('world').srcdoc=")[1])[0])
