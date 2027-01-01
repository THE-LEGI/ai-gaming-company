from pathlib import Path
import json
from clarity import improve
from optimize import optimize
def prepare(source):
 old=improve(Path(source).read_text())
 current=optimize(old)
 packed=json.JSONDecoder().raw_decode(Path('out/index.html').read_text().split('const bundled=',1)[1])[0]
 assert packed==current
 for name,html in [('world',old),('fast',current)]:
  w=json.JSONDecoder().raw_decode(html.split("document.getElementById('world').srcdoc=",1)[1])[0]
  Path('out/'+name+'.html').write_text(w)
