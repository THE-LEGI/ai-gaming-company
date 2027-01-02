# ALPHA 10G: builds the single offline page EF-Alpha10G.html. The world page is the one of tools/handover (unchanged), with the approved modules of
# Alpha 10E.4 (settlements, expandable country) and 10F.2 (early industry, environment) in front of its start script; around it the game of this folder.
#   python3 build.py                 -> EF-Alpha10G.html
#   python3 build.py - <out.html>    -> the same, written elsewhere (to check that the file is up to date)
from pathlib import Path
import hashlib,json,re,subprocess,sys,tempfile
D=Path(__file__).resolve().parent
T=D/'../tools'
if len(sys.argv)>1 and sys.argv[1]!='-':world=Path(sys.argv[1]).read_text()
else:
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['node',str(T/'handover/build.js'),'--world',t+'/world.html'],check=True);world=Path(t+'/world.html').read_text()
def patch(old,new):
    global world
    assert world.count(old)==1,old
    world=world.replace(old,new,1)
def src(f):
    js=(T/f).read_text()
    assert '</script' not in js.lower(),f
    return js
def names(folder,list):return [folder+n+'.js' for n in list.split()]
ECONOMY=names('economy/src/','catalog ledger stores production transport projects distribution world insight economy progression save')
VILLAGE=names('settlements/src/','content parcels land people auto advice settlements text')
assert 'window.EFWorldPage' in world and 'EFGrowth' in world
# ALPHA 06: the small furnaces, bays, crates and lamps of ALPHA 02 are switched off; ui.extensions=true would show them again.
# The name above a building stays only while it tells about a fresh purchase.
patch('for (let i = 0; i < tier(a.count); i++) items.push','if (ui.extensions) for (let i = 0; i < tier(a.count); i++) items.push')
patch('for (let i = 0; i < Math.min(4, a.level); i++) items.push','if (ui.extensions) for (let i = 0; i < Math.min(4, a.level); i++) items.push')
patch('for (const it of items) { const sl','U.drawn = items.length; for (const it of items) { const sl')       # how many were really put into the picture, for the tests
patch('return { place, upTo, labels, state: () => ({ seen,','return { place, upTo, labels, state: () => ({ seen, drawn: Object.keys(UNITS).map(id => UNITS[id].drawn),')
patch("const text = U.name + ' ' + a.count","if (u >= 1 && !ui.extensions) continue; const text = U.name + ' ' + a.count")
# ALPHA 11D: the steelworks that is not open yet stays stopped. The page set `stop` from the weather in every frame and undid the bridge's.
patch('S.opt.stop = !!env.hazard.hold;','S.opt.stop = !!env.hazard.hold || !!R.ui.closed;')
# ALPHA 10G: the country that is drawn is the expanded one with the player's buildings (world10.js); the page keeps the plain country as its own
patch('R = EFWorld.create(cv, { sim: S, site: plan,','R = EFWorld.create(cv, { sim: S, site: window.EF10World ? EF10World.site(plan, record) : plan,')
assert world.count('s => R.setSite(s)')==2
world=world.replace('s => R.setSite(s)','s => R.setSite(window.EF10World ? EF10World.site(s, record) : s)')
# ALPHA 10G camera (10F.1 direction): start at 70 % of the former start framing (85 % on small displays), range 40 to 300 %. All percent and inspection
# thresholds stay relative to the former 100 %. The whole expanded country can be moved across.
patch("px: o.px, region: null,","px: o.px, home: 1, region: null,")
patch("C.reset = () => { C.ret = null; C.focused = null; C.animateTo({ z: C.min, tx: 0, ty: 0 }, 0.35); };",
    "C.atHome = () => ({ z: C.home, tx: C.w * (1 - C.home) / 2, ty: C.h * (1 - C.home) / 2 });\n    C.reset = () => { C.ret = null; C.focused = null; C.animateTo(C.atHome(), 0.35); };")
patch("const r = C.ret || { z: C.min, tx: 0, ty: 0 };","const r = C.ret || C.atHome();")
patch("reduceMotion: ui.reduceMotion, px }); cam.onTap = onTap; cam.onDoubleTap = onDoubleTap; }",
    "reduceMotion: ui.reduceMotion, px, min: 0.4 }); cam.onTap = onTap; cam.onDoubleTap = onDoubleTap; cam.home = innerWidth < 380 ? 0.85 : 0.7; cam.place([cam.w / 2, cam.h / 2], cam.home); }")
patch("home: !exploring && cam.z <= 1.001 && Math.hypot(cam.tx, cam.ty) < 1 }","home: !exploring && Math.abs(cam.z - cam.home) < 0.001 && Math.hypot(cam.tx - cam.atHome().tx, cam.ty - cam.atHome().ty) < 1 }")
patch("if (st.home && !exploring) cam.animateTo({ z: 1, tx: 0, ty: 0 }, 0);","if (st.home && !exploring) cam.animateTo(cam.atHome(), 0);")
patch("if (!exploring && !back && st.z <= 1.001) st.z = 1; ","")
assert world.count('z: 1 }; return true; }')==1 and world.count('relayout({ X: F[0], Y: F[1], z: 1 })')==1
patch('z: 1 }; return true; }','z: cam.home }; return true; }')
patch('relayout({ X: F[0], Y: F[1], z: 1 })','relayout({ X: F[0], Y: F[1], z: cam.home })')
patch("cam.z <= 1.001 && !cam.anim && (!cam.region || Math.hypot(cam.tx, cam.ty) < 0.06 * cam.w)","Math.abs(cam.z - cam.home) < 0.001 && !cam.anim && Math.hypot(cam.tx - cam.atHome().tx, cam.ty - cam.atHome().ty) < 0.06 * cam.w")
patch("$('zMinus').disabled = cam.z <= 1.001;","$('zMinus').disabled = cam.z <= cam.min + 0.001;")
patch("return to(Math.max(R.x0, f[0] - w), Math.max(R.y0, f[1] - h), Math.min(R.x1, f[0] + w), Math.min(R.y1, f[1] + h)); }","return to(R.x0, R.y0, R.x1, R.y1); }")
# ALPHA 10G night (10F.1): a little more and cooler sky light, calmer halos
patch("shadowA: clamp(sunI * 0.5, 0, 0.42) * clamp(s.el / 0.25, 0.25, 1) };\n",
    "shadowA: clamp(sunI * 0.5, 0, 0.42) * clamp(s.el / 0.25, 0.25, 1) };\n      { const n = env.dark, k = lightK; if (n > 0) { k.amb += 0.2 * n; k.ambC = [k.ambC[0] * (1 + 0.04 * n), k.ambC[1] * (1 + 0.2 * n), k.ambC[2] * (1 + 0.3 * n)]; } }\n")
patch("g.globalAlpha = a; gr","g.globalAlpha = a * (1 - 0.28 * env.dark) * (ui.closed ? 0.35 : 1); gr")
# ALPHA 10G doors and ground floors together (WL-002): in houses and cabins the lower 0.8 tile is drawn 1.5 times as high and everything above moves up with it,
# so doors (>= 1.0 tile), wall, window sills, porches and roofs stay connected. Figures, footprints and barns keep their size.
UP="(o.type === 'house' || o.type === 'cabin' ? z => z <= 0 ? z : z <= 0.8 ? z * 1.5 : z + 0.4 : z => z)"
W_OLD="const W = p => X ? [o.x + p[0], o.y + p[1], z0 + (p[2] || 0)] : [o.x + p[1], o.y + p[0], z0 + (p[2] || 0)], "
assert world.count(W_OLD)==2
world=world.replace(W_OLD,"const up = "+UP+", W = p => X ? [o.x + p[0], o.y + p[1], z0 + up(p[2] || 0)] : [o.x + p[1], o.y + p[0], z0 + up(p[2] || 0)], ")
patch("h = d.h || 0.7, z = d.z || 0, f = d.deep","h = Math.max(d.h || 0.7, 0.7), z = d.z || 0, f = d.deep")
patch("p.r.zr + 0.4); },\n    draw(c, o, K) { const p = housePlan(o)","p.r.zr + 0.8); },\n    draw(c, o, K) { const p = housePlan(o)")
assert world.count("p.chim.top + 0.06]")==2
world=world.replace("p.chim.top + 0.06]","p.chim.top + 0.46]")
patch("[p.l + 0.02, w.u, w.z + w.h / 2] : [w.u, p.d + 0.02, w.z + w.h / 2]","[p.l + 0.02, w.u, (w.z + w.h / 2) * 1.5] : [w.u, p.d + 0.02, (w.z + w.h / 2) * 1.5]")
# every new world begins in spring (10E.4: origin.season 'spring'); the picture's calendar starts in April. No seasonal simulation yet.
patch("month: +(hash.month || 6),","month: +(hash.month || 4),")
FP=json.loads((T/'early-industry/footprints.json').read_text())
modules=[*ECONOMY,*VILLAGE,*names('settlement-world/src/','ground route footprints plots place capacity text'),'settlement-world/index.js',
    *names('settlement-world/src/','region resources sites forest'),*names('world-expansion/src/','expand supply'),'world-expansion/index.js',
    *names('early-industry/src/','scale-spec figure spec process kit common forestry sawmill quarry adapter'),'early-industry/environment/assets.js',
    'visual-study/src/vegetation.js','world-logic-audit/rules.js','world-expansion/src/geography.js']
own=(D/'wellspot.js').read_text()+'\n'+(D/'shore.js').read_text()+'\n'+(D/'world10.js').read_text()
assert '</script' not in own.lower()
# ALPHA 12 I4: the drawings of the village buildings, in their load order; only the page draws, so the worker does not get them
drawings='\n'.join(src(f) for f in names('village-art/src/','kit village residential food infra'))+'\n'+(D/'village10.js').read_text()
# ALPHA 12 I6: claude3's fog and the host that tells it what is known (veil10.js)
drawings+='\n'+'\n'.join(src(f) for f in names('exploration-art/','mist visibility cells'))+'\n'+(D/'veil10.js').read_text()
assert '</script' not in drawings.lower()
# ALPHA 11D (K-131): the blocks that work out a country are marked, so that a background worker can run exactly the same code (world10.js)
MARK='<script data-ef="country">'
def mark(head):
    global world
    assert world.count('<script>'+head)==1,'country block '+head[:60]
    world=world.replace('<script>'+head,MARK+head,1)
for f in ['mech/design.js','mech/smelter.js','world/land.js']: mark((T/'handover'/f).read_text()[:200])
added=(MARK+'\n'.join(src(f) for f in modules)+'</script>\n'+MARK+'window.EF10_FOOTPRINTS='+json.dumps(FP,ensure_ascii=False).replace('<',r'\u003c')+
    ';window.EF10_CATALOG=window.EFProcGenCatalog</script>\n<script>'+drawings+'</script>\n'+MARK+own+'</script>\n<script>EF10World.start()</script>\n')
# in front of the page's start script
starts=[m for m in re.finditer(r'<script>([\s\S]*?)</script>',world) if "const $ = id => document.getElementById(id), hash = " in m.group(1)]
assert len(starts)==1,'start script of the world page'
world=world[:starts[0].start()]+added+world[starts[0].start():]
# ALPHA 12 I5: one line of claude2's region maker, adapted for the game only (see region.patch.json); the build stops if that line changes
P=json.loads((D/'region.patch.json').read_text())
patch(P['old'],P['new'])
# ALPHA 12 I6: what the renderer needs for the fog (claude3's build.cjs makes the same changes to its demo page; here to the game page only):
# it lends its sorted things to the fog, leaves out what stands in unknown land and lets the fog paint after each picture. Each must match once.
patch('function* standing(c, fc, sn, fs, tint) {', 'root.EFMistScene = { things, site, K, get pen() { return pen; }, within: (v, f) => I.withView(v, f) };\n    function* standing(c, fc, sn, fs, tint) {')
patch('const cc = a.front ? fc : c, seen = onView(a.r);', 'if (a.o && root.EFMistHide && root.EFMistHide(a.o)) continue; const cc = a.front ? fc : c, seen = onView(a.r);')
patch("for (const l of live) { if (l.front !== south || l.o.type === 'birds') continue;", "for (const l of live) { if (l.front !== south || l.o.type === 'birds' || (root.EFMistHide && root.EFMistHide(l.o))) continue;")
patch('for (const e of lamps) { const o = e.o; if (', 'for (const e of lamps) { const o = e.o; if ((root.EFMistHide && root.EFMistHide(o)) || ')
patch('const car = () => { const v = cars[ci++],', 'const car = () => { if (root.EFMistAt && root.EFMistAt(cars[ci].o.x, cars[ci].o.y)) { ci++; return; } const v = cars[ci++],')
patch('for (const r of site.rocks) if (inReach(', 'for (const r of site.rocks) if (!(root.EFMistAt && root.EFMistAt(r.x, r.y)) && inReach(')
patch('for (const s of site.shrubs) if (inReach(', 'for (const s of site.shrubs) if (!(root.EFMistAt && root.EFMistAt(s.x, s.y)) && inReach(')
patch('for (const s of site.shrubs) small(s, s.z, 72 * s.r, 100 * s.r, c => {', 'for (const s of site.shrubs) small(s, s.z, 72 * s.r, 100 * s.r, c => { if (root.EFMistAt && root.EFMistAt(s.x, s.y)) return;')
patch('if (R.seasonalBed && Math.abs(q) > 0.3) continue;', 'if ((R.seasonalBed && Math.abs(q) > 0.3) || (root.EFMistAt && root.EFMistAt(x, y))) continue;')
patch('function lakeLive(g) { if (', 'function lakeLive(g) { if ((root.EFMistAt && root.EFMistAt(-5, 20)) || ')
patch('function draw(dtReal) { try { picture(dtReal); } finally { K.work.end(); } }', 'function draw(dtReal) { try { picture(dtReal); if (root.EF10Veil) root.EF10Veil.paint(g, K, dtReal); } finally { K.work.end(); } }')

# what is hidden is part of what the kept ground pictures show: a change is painted the way a new light is, piece by piece behind the old picture
patch('function contentKey() { const s = env.sun, k = ui.faults && ui.faults.coarseLight ? 1 : 2; return [structKey(), ', 'function contentKey() { const s = env.sun, k = ui.faults && ui.faults.coarseLight ? 1 : 2; return [window.EF10_VEIL || 0, structKey(), ')

# the picture takes only a few checked values from the page around it: speed step, machine counts, day or night, pause, large view, and what stands where
# ALPHA 12 I4: what the Android builds 3.1 to 3.6 changed in the world page, kept here so that a new build does not lose it (alpha10p patched a finished page).
# Wider start view and at most 200 % (3.x); 'Bildautomatik'; the saved country on the device (bridge.js efLocalCountry) and the village in the very first picture.
patch('cam.home = innerWidth < 380 ? 0.85 : 0.7;',
      'cam.home = innerWidth < 380 ? 0.78 : 0.65;')
patch('px, min: 0.4 }); cam.onTap',
      'px, min: 0.4, max: 2 }); cam.onTap')
patch('cam.z >= 2.999',
      'cam.z >= cam.max - 0.001')
patch('Math.min(3, Math.max(1, c.z * Math.exp',
      'Math.min(cam.max, Math.max(cam.min, c.z * Math.exp')
patch('cam.focus(p.id, f.b, f.z)',
      'cam.focus(p.id, f.b, Math.min(cam.max,f.z))')
# fewer layers on small firs (3.x): a little less detail, so in the game page only; the older pages and their comparisons keep all layers
patch("const tiers = t.kind === 'spruce' ? 6 : 4, w0",
      "const tiers = h*sc*60<17?3:h*sc*60<28?4:t.kind === 'spruce' ? 6 : 4, w0")
# The wider start view takes no detail away: fine detail begins above a scale of 0.3, which the start view of 0.7 reached on a wide phone
# and the one of 0.65 misses (0.275 = 0.3 * 0.65 / 0.7, and just under 0.3 * 0.78 / 0.85 for a narrow one). Game page only.
world,limits=re.subn(r'(K\.sc [<>] )0\.3(?![0-9])',r'\g<1>0.275',world)
assert limits==20,limits
patch('  function setQuality(q) {',(D/'mobile10.js').read_text()+'  function setQuality(q) {')
patch('R.Q.level = q; refit(); frameT.length',
      'R.Q.level = q; R.Q.resScale=1; mobile.reset(); refit(); frameT.length')
patch('window.EFWorldPage = { S, W,',
      'window.EFWorldPage = { mobile, S, W,')
patch('if (hash.manual) return; const dt = lastT',
      'if (hash.manual) return; mobile.sample(now,now-lastT); const dt = lastT')
patch('const start = () => { setup(); if (ui.obs)',
      "const start = () => {\n    let v;try{v=parent!==window&&parent.efStartup}catch(_){}\n    if(v&&window.EF10World&&JSON.stringify(v.record||null)===JSON.stringify(record||null)){\n      EF10World.set(v.items,1);\n      window.EF10Veil&&EF10Veil.set(v.known,v.veil,v.items);\n      if(v.light==='night'||v.light==='day')ui.clock=v.light==='night'?22.2:11;\n    }\n    setup(); if (ui.obs)")
patch('text = JSON.stringify(generate(config));',
      "text = JSON.stringify(typeof window!=='undefined'&&window.efLocalCountry?window.efLocalCountry('plan',S.key,()=>generate(config),p=>p.validation.ok&&p.metadata&&p.terrain&&p.water&&Array.isArray(p.roads)):generate(config));")
patch('if (whole) return whole; const add = {}; for (const n of LISTS)',
      'if (whole) return whole;\n      const generateOuter=()=>{const add = {}; for (const n of LISTS)')
patch('add[n].push(t); }\n      const inside',
      "add[n].push(t); } return add};\n      const add=typeof window!=='undefined'&&window.efLocalCountry?\n        window.efLocalCountry('rim',JSON.stringify([world,SCHEMA,factor,site.seed,site.biome.name,!!site.regional,core]),generateOuter,a=>LISTS.every(n=>Array.isArray(a[n]))):generateOuter();\n      const inside")
land=hashlib.sha256(world.encode()).hexdigest()[:12]      # the stamp of this code, for the country kept on the device
world=world.replace('</head>','<style>'+(D/'world.css').read_text()+'</style><script>window.EF10_LAND="'+land+'";'+(D/'bridge.js').read_text()+'</script></head>',1)
t=(D/'screen.html').read_text()
css=(D/'style.css').read_text()
assert '</style' not in css.lower()
t=t.replace('/*CSS*/',css)
# ALPHA 08A: names of the stages and lists of parts (data only, no pictures) also for the page around the picture: icons, cards and messages read the same lists
W=T/'handover/world'
rules='\n'.join(f.read_text() for f in [W/'progress.js',*sorted((W/'shell').glob('*.parts.js'))])
assert rules.count('P.define(')==3 and 'getContext' not in rules and '</script' not in rules.lower()
t=t.replace('/*PROGRESS*/',rules)
# ALPHA 11D: the residents (tools/identity, 11A.2, as it is) and the world clock beside the economy
economy='\n'.join(src(f) for f in [*ECONOMY,'economy/src/core-adapter.js',*VILLAGE,'trade/src/trade.js','trade/index.js',*names('identity/src/','rng calendar names person registry'),
    *names('exploration/src/','exploration supplies')])
assert '</script' not in (D/'clock.js').read_text().lower()
economy+='\n'+(D/'clock.js').read_text()
# the generator's limits for ground water, taken from its source (the module itself needs the whole ground generator)
_res=src('settlement-world/src/resources.js')
# the size of an area of the expedition map, taken from its source (the module needs the ground, which only the picture has)
economy+='\nconst EF10_AREA='+re.search(r'const SIZE = (\d+)',src('world-expansion/src/geography.js')).group(1)+';'
economy+='\nconst EF10_WATER={'+','.join(k+':'+re.search(r'const %s = (\{.*?\});'%k,_res).group(1) for k in ('DEPTH','WELL'))+'};'
def own_js(f):
    js=f.read_text()
    assert '</script' not in js.lower(),f
    return js
# ALPHA 12 I5: the expeditions go in with the game (host) and with the village screen
EXTRA={'GAME':D/'expeditions.js','VILLAGE':D/'expeditionview.js'}
for k,f in [('CORE',D/'../../../Development/web/game-core.js'),('SAVES',D/'../../../Development/web/saves.js'),('MODEL',D/'model.js'),('STORE',D/'store.js'),('ICONS',D/'icons.js'),('TESTLAND',D/'testland.js'),('GAME',D/'game.js'),('VILLAGE',D/'village.js'),('UI',D/'ui.js')]:
    assert '/*'+k+'*/' in t,k
    t=t.replace('/*'+k+'*/',(own_js(EXTRA[k])+'\n' if k in EXTRA else '')+own_js(f))
assert '/*ECONOMY*/' in t
t=t.replace('/*ECONOMY*/',economy)
t=t.replace('/*WORLD*/',json.dumps(world,ensure_ascii=False).replace('<',r'\u003c'))
Path(sys.argv[2] if len(sys.argv)>2 else D/'EF-Alpha10G.html').write_text(t)
