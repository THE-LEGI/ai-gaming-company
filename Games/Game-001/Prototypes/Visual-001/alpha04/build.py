# Builds the single offline page: the delivered world page plus the real game rules of 8.1 (read, never copied into this folder).
from pathlib import Path
import json,sys
D=Path(__file__).resolve().parent
world=Path(sys.argv[1] if len(sys.argv)>1 else D/'../handover/world-preview.html').read_text()
assert 'window.EFWorldPage' in world and 'EFGrowth' in world
# the picture only takes a speed step from the page around it; a message works where direct access is refused
# (ALPHA 02: it also takes the machine counts and speed levels for the visible extensions; only small whole numbers get through)
BRIDGE=("<script>addEventListener('message',e=>{const E=window.EFWorldPage,d=e.data;if(e.source!==parent||!E||!d||![0,1,2,3].includes(d.efSpeed))return;"
        "E.S.opt.speed=E.ui.speed=d.efSpeed;const G=d.efGrowth,int=v=>Number.isInteger(v)&&v>=0&&v<1e9?v:0;"
        "if(G)E.R.ui.growth=Object.fromEntries(['mine','smelter','depot'].map(k=>[k,{count:int(G[k]&&G[k].count),level:int(G[k]&&G[k].level)}]));"
        "parent.postMessage({efReady:1},'*')})</script>")
world=world.replace('</head>','<style>#hud,#bar,#sheet,#banner,#zoomInfo{display:none!important}#zoom{bottom:8px;gap:3px}</style>'+BRIDGE+'</head>',1)
t=(D/'screen.html').read_text()
for k,f in [('CORE',D/'../../../Development/web/game-core.js'),('SAVES',D/'../../../Development/web/saves.js'),('MODEL',D/'model.js'),('STORE',D/'store.js'),('UI',D/'ui.js')]:
    js=f.read_text()
    assert '</script' not in js.lower()
    t=t.replace('/*'+k+'*/',js)
t=t.replace('/*WORLD*/',json.dumps(world,ensure_ascii=False).replace('<',r'\u003c'))
Path(sys.argv[2] if len(sys.argv)>2 else D/'EF-Alpha04.html').write_text(t)
