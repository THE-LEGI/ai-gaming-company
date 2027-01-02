def patch(w):
 def edit(a,b):
  nonlocal w
  assert w.count(a)==1,(a[:48],w.count(a))
  w=w.replace(a,b)
 edit("window.EFStartLook={","""window.efLocalCountry=(slot,key,create,valid)=>{
    let store;try{store=top.EFMap}catch(_){}
    return store?store.use(slot,key,create,valid):create()
  };
  window.EFStartLook={""")
 edit("text = JSON.stringify(generate(config));","text = JSON.stringify(typeof window!=='undefined'&&window.efLocalCountry?window.efLocalCountry('plan',S.key,()=>generate(config),p=>p.validation.ok&&p.metadata&&p.terrain&&p.water&&Array.isArray(p.roads)):generate(config));")
 edit("if (whole) return whole; const add = {}; for (const n of LISTS)", """if (whole) return whole;
      const generateOuter=()=>{const add = {}; for (const n of LISTS)""")
 edit("add[n].push(t); }\n      const inside", """add[n].push(t); } return add};
      const add=typeof window!=='undefined'&&window.efLocalCountry?
        window.efLocalCountry('rim',JSON.stringify([world,SCHEMA,factor,site.seed,site.biome.name,!!site.regional,core]),generateOuter,a=>LISTS.every(n=>Array.isArray(a[n]))):generateOuter();
      const inside""")
 edit("const green = grown(base, boxes),", """const green = W.efLocalCountry('green'+(items.length?1:0),JSON.stringify([identity(record),record,plan.seed,plan.biome.name,!!plan.regional,items.map((i,n)=>JSON.stringify([boxes[n],i.type,i.view,i.variant,i.levelled,i.at])).sort()]),()=>grown(base,boxes),v=>Array.isArray(v.trees)&&Array.isArray(v.shrubs)),""")
 edit('const tell=E=>parent.postMessage({efReady:1,','let gameReady=false;const tell=E=>parent.postMessage({efReady:1,efPresented:gameReady,')
 edit('if(!waiting)tell(E)','if(d.efPlaying)gameReady=true;if(!waiting)tell(E)')
 # A restored village can supply its actual footprint before the very first paint.
 # Never derive stock, money, or placement from the terrain cache.
 edit("const start = () => { setup(); if (ui.obs)", """const start = () => {
    let v;try{v=parent!==window&&parent.efStartup}catch(_){}
    if(v&&window.EF10World&&JSON.stringify(v.record||null)===JSON.stringify(record||null)){
      EF10World.set(v.items,1);
      if(v.light==='night'||v.light==='day')ui.clock=v.light==='night'?22.2:11;
    }
    setup(); if (ui.obs)""")
 return w
