# Builds the single offline page: the world page plus the real game rules of 8.1 (read, never copied into this folder).
# ALPHA 08A: the world page is built here from tools/handover (with the wide country); handover/world-preview.html, which Alpha 06 is built from, stays as it is.
from pathlib import Path
import json,subprocess,sys,tempfile
D=Path(__file__).resolve().parent
if len(sys.argv)>1 and sys.argv[1]!='-':world=Path(sys.argv[1]).read_text()
else:
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(['node',str(D/'../tools/handover/build.js'),'--world',t+'/world.html'],check=True);world=Path(t+'/world.html').read_text()
def patch(old,new):
    global world
    assert world.count(old)==1,old
    world=world.replace(old,new,1)
assert 'window.EFWorldPage' in world and 'EFGrowth' in world
# ALPHA 06: the small furnaces, bays, crates and lamps of ALPHA 02 are switched off; ui.extensions=true would show them again.
# The name above a building stays only while it tells about a fresh purchase.
patch('for (let i = 0; i < tier(a.count); i++) items.push','if (ui.extensions) for (let i = 0; i < tier(a.count); i++) items.push')
patch('for (let i = 0; i < Math.min(4, a.level); i++) items.push','if (ui.extensions) for (let i = 0; i < Math.min(4, a.level); i++) items.push')
patch('for (const it of items) { const sl','U.drawn = items.length; for (const it of items) { const sl')       # how many were really put into the picture, for the tests
patch('return { place, upTo, labels, state: () => ({ seen,','return { place, upTo, labels, state: () => ({ seen, drawn: Object.keys(UNITS).map(id => UNITS[id].drawn),')
patch("const text = U.name + ' ' + a.count","if (u >= 1 && !ui.extensions) continue; const text = U.name + ' ' + a.count")
# the picture takes only a few checked values from the page around it: speed step, machine counts, day or night, pause, large view
world=world.replace('</head>','<style>'+(D/'world.css').read_text()+'</style><script>'+(D/'bridge.js').read_text()+'</script></head>',1)
t=(D/'screen.html').read_text()
css=(D/'style.css').read_text()
assert '</style' not in css.lower()
t=t.replace('/*CSS*/',css)
# ALPHA 08A: names of the stages and lists of parts (data only, no pictures) also for the page around the picture: icons, cards and messages read the same lists
W=D/'../tools/handover/world'
rules='\n'.join(f.read_text() for f in [W/'progress.js',*sorted((W/'shell').glob('*.parts.js'))])
assert rules.count('P.define(')==3 and 'getContext' not in rules and '</script' not in rules.lower()
t=t.replace('/*PROGRESS*/',rules)
for k,f in [('CORE',D/'../../../Development/web/game-core.js'),('SAVES',D/'../../../Development/web/saves.js'),('MODEL',D/'model.js'),('STORE',D/'store.js'),('ICONS',D/'icons.js'),('TESTLAND',D/'testland.js'),('UI',D/'ui.js')]:
    js=f.read_text()
    assert '</script' not in js.lower()
    t=t.replace('/*'+k+'*/',js)
t=t.replace('/*WORLD*/',json.dumps(world,ensure_ascii=False).replace('<',r'\u003c'))
Path(sys.argv[2] if len(sys.argv)>2 else D/'EF-Alpha09.html').write_text(t)
