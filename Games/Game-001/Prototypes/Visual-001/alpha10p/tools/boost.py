"""Dorf 3.3. Guarded ports of the compatible 10G.4 geometry changes; leave 10G.1 shore rules and search caps in place."""
from pathlib import Path
import json
def boost(w):
 def edit(a,b):
    nonlocal w
    if w.count(a)!=1:raise ValueError((a[:80],w.count(a)))
    w=w.replace(a,b)
 for a,b in json.loads(Path(__file__).with_name('terrain.json').read_text()):edit(a,b)
 edit("const roadDist = (x, y) => { let d = 1e9; for (const r of roads) d = Math.min(d, distLine(x, y, r.pts) - r.w / 2); return d; };", """const roadDist = (x,y) => {
      let d=1e9;
      for(const r of roads){
        const half=r.w/2,pts=r.pts;
        for(let i=1;i<pts.length;i++){
          const a=pts[i-1],b=pts[i],m=d+half+1e-6;
          if(m<0||(x-a[0]>m&&x-b[0]>m)||(a[0]-x>m&&b[0]-x>m)||(y-a[1]>m&&y-b[1]>m)||(a[1]-y>m&&b[1]-y>m))continue;
          d=Math.min(d,distSeg(x,y,a,b)-half);
        }
      }
      return d;
    };""")
 edit("    function over_(g, b, keep, draw) {",Path(__file__).with_name('front.js').read_text()+"    function over_(g, b, keep, draw) {")
 edit('g.clip(); for (const a of f[1]) a.draw(g, bare); g.restore();', '''g.clip(); frontLayer(g,f,x0,y0); g.restore();''')
 edit('function dispose() { const all = pool.splice(0);','function dispose() { releaseFront(); const all = pool.splice(0);')
 edit("const raf=window.requestAnimationFrame?.bind(window)", """try{window.EFQuickFront=localStorage.getItem('ef-dorf-fast')==='1'}catch(_){window.EFQuickFront=false}
 const raf=window.requestAnimationFrame?.bind(window)""")
 edit("const inFront = (b, pad, more) =>","const inFront = (b, pad, more, checkView=false) =>")
 edit("inFront(b, keep.pad, keep.more)","inFront(b, keep.pad, keep.more,true)")
 edit("l.keep = { pad: l.o.type", "l.keep = { staticView:true, pad: l.o.type")
 edit("g.clip(); frontLayer(g,f,x0,y0);","g.clip(); f.staticView=keep.staticView;frontLayer(g,f,x0,y0);")
 edit("} for (const a of things) if (meets(a.r, r) && behind(b, a.b) === 1)", "} if(checkView&&!onView(r))return [r,null]; for (const a of things) if (meets(a.r, r) && behind(b, a.b) === 1)")
 edit("if (!onView(r)) return false; draw(); if (!f[1].length)", "if(!f[1]){keep.f=null;return false}if (!onView(r)) return false; draw(); if (!f[1].length)")
 pos=w.index("function invalidate() { stop(); for (const t of tiles.values())",w.index("function orderedCells("));w=w[:pos]+w[pos:].replace("function invalidate() { stop();","function invalidate() { releaseFront();stop();",1)
 # Only reuse an identical clump outline; colour is calculated with live light every frame.
 a=w.index('  function leaves(c, K, p, r, sd, css, n = 8)')
 b=w.index('\n',a)
 old=w[a:b]
 assert old.endswith('c.fillStyle = css; c.fill(); }')
 new=old.replace('c.beginPath();',"""const slot=(Math.imul(sd|0,41)^((q[0]*73)|0)^((q[1]*107)|0))&255,prev=leafPaths[slot];
    if(prev&&prev.x===q[0]&&prev.y===q[1]&&prev.r===R&&prev.n===n&&prev.sd===sd){c.fillStyle=css;c.fill(prev.path);return}
    const path=new Path2D();""").replace('c.moveTo','path.moveTo').replace('c.arc(','path.arc(').replace('c.ellipse(','path.ellipse(').replace('c.fillStyle = css; c.fill(); }','leafPaths[slot]={x:q[0],y:q[1],r:R,n,sd,path};c.fillStyle=css;c.fill(path); }')
 edit(old,'  const leafPaths=new Array(256);\n'+new)
 # Avoid all repeated road and noise calculations for identical samples on a fixed site.
 edit('const floor = (x, y) => y > 15.5 || y < -7 || x > 31 ? Math.max(0, site.height(x, y)) : 0;',"""const sx=new Float64Array(2048).fill(NaN),sy=new Float64Array(2048),sz=new Float64Array(2048);
    const floor=(x,y)=>{
      if(!(y>15.5||y< -7||x>31))return 0;
      const i=(Math.imul(x*1999|0,7919)^Math.imul(y*2003|0,3413))&2047;
      if(sx[i]===x&&sy[i]===y)return sz[i];
      const v=Math.max(0,site.height(x,y));sx[i]=x;sy[i]=y;sz[i]=v;return v;
    };""")
 # On an abrupt light jump the old overview and previous zoom tiles cannot
 # stand in for the new light, even when moving before the border is ready.
 for args in ('1e9','1e9, true'):
    edit('if (!over) { stop(); job = beginOver(key); run('+args+'); }',
         """const jump=lastDark!==null&&Math.abs(lastDark-env.dark)>.42;
      lastDark=env.dark;
      if(jump)invalidate();
      if(!over||jump){stop();job=beginOver(key);run("""+args+""");}""")
 tag='    function beginOver(key) { const w = Math.ceil((R.x1 - R.x0) * OVERVIEW)'
 assert w.count(tag)==2
 w=w.replace(tag,'    let lastDark=null;\n'+tag)
 edit("px, min: 0.4 }); cam.onTap", "px, min: 0.4, max: 2 }); cam.onTap")
 edit("cam.home = innerWidth < 380 ? 0.85 : 0.7;", "cam.home = innerWidth < 380 ? 0.78 : 0.65;")
 edit("cam.z >= 2.999","cam.z >= cam.max - 0.001")
 edit("Math.min(3, Math.max(1, c.z * Math.exp", "Math.min(cam.max, Math.max(cam.min, c.z * Math.exp")
 edit("cam.focus(p.id, f.b, f.z)", "cam.focus(p.id, f.b, Math.min(cam.max,f.z))")
 edit("  function setQuality(q) {",Path(__file__).with_name("mobile.js").read_text()+"  function setQuality(q) {")
 edit("R.Q.level = q; refit(); frameT.length", "R.Q.level = q; R.Q.resScale=1; mobile.reset(); refit(); frameT.length")
 edit("window.EFWorldPage = { S, W,", "window.EFWorldPage = { mobile, S, W,")
 edit("if (hash.manual) return; const dt = lastT", "if (hash.manual) return; mobile.sample(now,now-lastT); const dt = lastT")
 # Keep height, trunk, colour and silhouette. Merge small inner branch layers.
 edit("const tiers = t.kind === 'spruce' ? 6 : 4, w0", "const tiers = h*sc*60<17?3:h*sc*60<28?4:t.kind === 'spruce' ? 6 : 4, w0")
 return w
