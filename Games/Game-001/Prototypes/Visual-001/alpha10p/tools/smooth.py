from pathlib import Path
import json,re
def smooth(game):
 marker="document.getElementById('world').srcdoc="
 start=game.index(marker)+len(marker)
 w,end=json.JSONDecoder().raw_decode(game[start:])
 def edit(a,b):
    nonlocal w
    assert w.count(a)==1,(a[:48],w.count(a))
    w=w.replace(a,b)
 # Use the same country scripts as 11D, inside this exact 10G world.
 blocks=re.findall(r'<script>(.*?)</script>',w,re.S)
 for i in [1,2,6,13,14,15]:
    a='<script>'+blocks[i][:140]
    edit(a,'<script data-ef="country">'+blocks[i][:140])
 edit('EF10World.start()</script>', '</script><script>EF10World.start()</script>')
 edit('  function start(o) {\n    onPick',Path(__file__).with_name('background.js').read_text()+'  function start(o) {\n    onPick')
 edit('site, regionOf, spot, pick, screenOf','site, regionOf, spot, regionOfLater, spotLater, pick, screenOf')
 edit('o.type), shape, builds })','o.type), shape, builds, worked, why })')
 # Reuse the ordered list, never the tile contents. Retain two windows for a fixed viewport.
 edit('    function cells(set, view, more) { const k = set.sc / view.sc,', '''    const recentCells=[null,null];
    function cells(set, view, more) {
      const index=more===0?0:1, prev=recentCells[index];
      if(prev&&prev.scale===set.sc&&prev.sc===view.sc&&prev.x===view.ox&&prev.y===view.oy&&prev.width===K.CW&&prev.height===K.CH&&prev.more===more)return prev.list;
      const list=orderedCells(set,view,more);
      recentCells[index]={scale:set.sc,sc:view.sc,x:view.ox,y:view.oy,width:K.CW,height:K.CH,more,list};return list;
    }
    function orderedCells(set, view, more) { const k = set.sc / view.sc,''')
 # Exclude an invisible river using bounds of the actual clip in four directions.
 edit('const rp = new Path2D(); strip(', 'const rp = new Path2D(), limits=[-Infinity,-Infinity,-Infinity,-Infinity,-Infinity,-Infinity,-Infinity,-Infinity]; strip(')
 edit('const q = P(p); i ? rp.lineTo', '''const q = P(p),x=q[0],y=q[1];[x,-x,y,-y,x+2*y,-x-2*y,x-2*y,2*y-x].forEach((v,i)=>limits[i]=Math.max(v,limits[i])); i ? rp.lineTo''')
 edit('building.river = rp;', 'building.river = rp; riverLimits.set(rp,limits);')
 edit('    const projectedPaths=new WeakMap();','''    const riverLimits=new WeakMap(), projectedPaths=new WeakMap();
    function noRiver(){
      if(!LV||!home||!riverPath||ui.faults&&ui.faults.reflectionUnclipped)return false;
      const b=riverLimits.get(riverPath);if(!b)return false;
      const h=home.cam,k=sc/h.sc,x=ox-h.ox*k,y=oy-h.oy*k;
      return b[0]*k+x < -4||b[1]*k-x < -CW-4||b[2]*k+y < -4||b[3]*k-y < -CH-4||
        b[4]*k+x+2*y < -12||b[5]*k-x-2*y < -CW-2*CH-12||
        b[6]*k+x-2*y < -2*CH-12||b[7]*k-x+2*y < -CW-12;
    }''')
 edit('    function water(dt) {','''    function water(dt) {
      if(noRiver()){if(!(ui.faults&&ui.faults.riverOverTrees))LV.blit(g,'near');return;}''')
 # Reuse only the passive centre hit test. A tap or pinch always queries live geometry.
 edit("return { draw, rest, ground, pieces, probe, lamps, stats, cacheInfo, man, ready };","""function hitShape(){
      const q=looking()?house(K.shell.look('mine').stage):{prep};
      return q.prep.hulls || (q!==shown && shown && shown.prep.hulls);
    }
    return { draw, rest, ground, pieces, probe, lamps, stats, cacheInfo, man, ready, hitShape };""")
 edit("    Object.assign(K, { pick, pieces, focusOf,", """    let previousHit;
    function centerHit(x,y){
      const o=P([0,0,0]),m=mine3(),shape=m&&m.hitShape(),p=previousHit;
      if(p&&p.design===K.D&&p.m===m&&p.shape===shape&&p.x===x&&p.y===y&&p.s===K.sc&&p.ox===o[0]&&p.oy===o[1])return p.result;
      const result=pick(x,y,true);
      previousHit={design:K.D,m,shape,x,y,s:K.sc,ox:o[0],oy:o[1],result};return result;
    }
    Object.assign(K, { pick, centerHit, pieces, focusOf,""")
 edit('const q = R.pick(w / 2, h / 2, true);','const q = R.centerHit(w / 2, h / 2);')
 for el,key in [('zoomInfo','textContent'),('zHome','disabled'),('zMinus','disabled'),('zPlus','disabled')]:
    a="$('"+el+"')."+key
    i=w.index(a+' = ');j=w.index(';',i)
    edit(w[i:j],"{ const value="+w[i+len(a)+3:j]+"; if("+a+"!==value)"+a+"=value; }")
 from boost import boost
 from localmap import patch
 w=patch(boost(w))
 game=game[:start]+json.dumps(w,ensure_ascii=False).replace('<',r'\u003c')+game[start+end:]
 def outer(a,b):
    nonlocal game
    assert game.count(a)==1,(a[:55],game.count(a))
    game=game.replace(a,b)
 outer('setTimeout(()=>{\n   const {kind,record,then}=waiting10','setTimeout(async()=>{\n   const request=waiting10,{kind,record,then}=request')
 outer("const region=world10().regionOf(record?record.biome:'original')","const region=await world10().regionOfLater(record?record.biome:'original');if(request!==waiting10){starting=false;tryStart();return}")
 outer('    waiting10=null;loaded=true;lastTick=', '''    // Resolve the first unplaced parcel in order. Never start the clock or save a partial village.
    const empty=new Map(),pending={}
    for(let i=0;i<80;i++){
      let ask=null
      try{one.items((type,list,about)=>{
        const args=[type,list,about||{reserve:one.reserves()}],id=JSON.stringify(args)
        if(empty.has(id))return empty.get(id)
        ask={args,id};throw pending
      });break}catch(e){if(e!==pending)throw e}
      const q=await world10().spotLater(...ask.args)
      if(request!==waiting10){starting=false;tryStart();return}
      empty.set(ask.id,q)
    }
    waiting10=null;loaded=true;lastTick=''')
 outer('  function build(type) {\n    const where = WORKS.includes(type) ? null : o.spot(type)', '''  let finding=false
  async function build(type) {
    if(finding)return
    const original=game.eco
    let where=null
    if(!WORKS.includes(type)){
      finding=true
      try{where=await o.spot(type)}catch(e){return say('Bauplatz konnte nicht geprüft werden.')}finally{finding=false}
      if(original!==game.eco)return
    }''')
 outer('spot:type=>spot(type,one.items(spot))','spot:type=>world10().spotLater(type,one.items(spot),{reserve:one.reserves()})')
 outer("...land.message(),efSpeed:","...land.message(),efPlaying:loaded&&!waiting10,efSpeed:")
 outer("if(!d.efReady)return","if(!d.efReady)return; if(d.efPresented&&loaded)window.efPresented=true")
 outer("function dialog(title,text,o){","function dialog(title,text,o){window.efDialog=true;")
 outer("catch(e){waiting10=null;set(","catch(e){window.efLoadError=true;waiting10=null;set(")
 outer("  $('world').contentWindow?.postMessage({...land.message(),efPlaying:", """  if(loaded&&!waiting10&&!pictured&&items.length)window.efStartup={record:land.record(),items,light,locked:!open}
  $('world').contentWindow?.postMessage({...land.message(),efPlaying:""")
 return game
