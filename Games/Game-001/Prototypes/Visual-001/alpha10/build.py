# ALPHA 10G: builds the single offline page EF-Alpha10G.html. The world page is the one of tools/handover (unchanged), with the approved modules of
# Alpha 10E.4 (settlements, expandable country) and 10F.2 (early industry, environment) in front of its start script; around it the game of this folder.
#   python3 build.py                 -> EF-Alpha10G.html
#   python3 build.py - <out.html>    -> the same, written elsewhere (to check that the file is up to date)
from pathlib import Path
import json,re,subprocess,sys,tempfile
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
# ALPHA 10G: the country that is drawn is the expanded one with the player's buildings (world10.js); the page keeps the plain country as its own
patch('R = EFWorld.create(cv, { sim: S, site: plan,','R = EFWorld.create(cv, { sim: S, site: window.EF10World ? EF10World.site(plan, record) : plan,')
assert world.count('s => R.setSite(s)')==2
world=world.replace('s => R.setSite(s)','s => R.setSite(window.EF10World ? EF10World.site(s, record) : s)')
FP=json.loads((T/'early-industry/footprints.json').read_text())
modules=[*ECONOMY,*VILLAGE,*names('settlement-world/src/','ground route footprints plots place capacity text'),'settlement-world/index.js',
    *names('settlement-world/src/','region resources sites forest'),*names('world-expansion/src/','expand supply'),'world-expansion/index.js',
    *names('early-industry/src/','scale-spec figure spec process kit common forestry sawmill quarry adapter'),'early-industry/environment/assets.js']
own=(D/'world10.js').read_text()
assert '</script' not in own.lower()
added=('<script>'+'\n'.join(src(f) for f in modules)+'</script>\n<script>window.EF10_FOOTPRINTS='+json.dumps(FP,ensure_ascii=False).replace('<',r'\u003c')+
    ';window.EF10_CATALOG=window.EFProcGenCatalog</script>\n<script>'+own+'\nEF10World.start()</script>\n')
# in front of the page's start script
starts=[m for m in re.finditer(r'<script>([\s\S]*?)</script>',world) if "const $ = id => document.getElementById(id), hash = " in m.group(1)]
assert len(starts)==1,'start script of the world page'
world=world[:starts[0].start()]+added+world[starts[0].start():]
# the picture takes only a few checked values from the page around it: speed step, machine counts, day or night, pause, large view, and what stands where
world=world.replace('</head>','<style>'+(D/'world.css').read_text()+'</style><script>'+(D/'bridge.js').read_text()+'</script></head>',1)
t=(D/'screen.html').read_text()
css=(D/'style.css').read_text()
assert '</style' not in css.lower()
t=t.replace('/*CSS*/',css)
# ALPHA 08A: names of the stages and lists of parts (data only, no pictures) also for the page around the picture: icons, cards and messages read the same lists
W=T/'handover/world'
rules='\n'.join(f.read_text() for f in [W/'progress.js',*sorted((W/'shell').glob('*.parts.js'))])
assert rules.count('P.define(')==3 and 'getContext' not in rules and '</script' not in rules.lower()
t=t.replace('/*PROGRESS*/',rules)
economy='\n'.join(src(f) for f in [*ECONOMY,'economy/src/core-adapter.js',*VILLAGE,'trade/src/trade.js','trade/index.js'])
def own_js(f):
    js=f.read_text()
    assert '</script' not in js.lower(),f
    return js
for k,f in [('CORE',D/'../../../Development/web/game-core.js'),('SAVES',D/'../../../Development/web/saves.js'),('MODEL',D/'model.js'),('STORE',D/'store.js'),('ICONS',D/'icons.js'),('TESTLAND',D/'testland.js'),('GAME',D/'game.js'),('VILLAGE',D/'village.js'),('UI',D/'ui.js')]:
    assert '/*'+k+'*/' in t,k
    t=t.replace('/*'+k+'*/',own_js(f))
assert '/*ECONOMY*/' in t
t=t.replace('/*ECONOMY*/',economy)
t=t.replace('/*WORLD*/',json.dumps(world,ensure_ascii=False).replace('<',r'\u003c'))
Path(sys.argv[2] if len(sys.argv)>2 else D/'EF-Alpha10G.html').write_text(t)
