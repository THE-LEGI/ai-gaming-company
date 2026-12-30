# Builds the single offline page: the delivered world page plus the real game rules of 8.1 (read, never copied into this folder).
from pathlib import Path
import json,sys
D=Path(__file__).resolve().parent
world=Path(sys.argv[1] if len(sys.argv)>1 else D/'../handover/world-preview.html').read_text()
assert 'window.EFWorldPage' in world
world=world.replace('</head>','<style>#hud,#bar,#sheet,#banner,#zoomInfo{display:none!important}#zoom{bottom:8px;gap:3px}</style></head>',1)
t=(D/'screen.html').read_text()
for k,f in [('CORE',D/'../../../Development/web/game-core.js'),('MODEL',D/'model.js'),('UI',D/'ui.js')]:
    js=f.read_text()
    assert '</script' not in js.lower()
    t=t.replace('/*'+k+'*/',js)
t=t.replace('/*WORLD*/',json.dumps(world,ensure_ascii=False).replace('<',r'\u003c'))
Path(sys.argv[2] if len(sys.argv)>2 else D/'EF-Alpha01.html').write_text(t)
