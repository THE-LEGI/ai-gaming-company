from playwright.sync_api import sync_playwright
import statistics,os,sys,json
from pair import prepare
from clarity import improve
from pathlib import Path
prepare(sys.argv[1])
bundle=Path('out/index.html').read_text()
m='const bundled='
start=bundle.index(m)+len(m)
_,end=json.JSONDecoder().raw_decode(bundle[start:])
old=bundle[:start]+json.dumps(improve(Path(sys.argv[1]).read_text()),ensure_ascii=False).replace('<',r'\u003c')+bundle[start+end:]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 for name,src in [('old',old),('new',bundle),('new',bundle),('old',old)]:
  pg=b.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2)
  pg.route('**/*',lambda r:r.fulfill(body=src,content_type='text/html') if r.request.url=='https://alpha.endlessfactory.invalid/' else r.abort())
  pg.goto('https://alpha.endlessfactory.invalid/',wait_until='commit')
  pg.frame_locator('#play').locator('[data-v="build:sawmill"]').first.wait_for(timeout=120000)
  pg.wait_for_timeout(3000)
  w=next(f for f in pg.frames if f.evaluate('!!window.EFWorldPage'))
  t=w.evaluate('''()=>new Promise(resolve=>{let ts=[];function tick(now){ts.push(now);if(now-ts[0]<8500)requestAnimationFrame(tick);else resolve(ts)}requestAnimationFrame(tick)})''')
  d=[y-x for x,y in zip(t,t[1:])]
  print(name,len(d)*1000/sum(d), statistics.median(d),statistics.quantiles(d,n=20)[18],max(d),flush=True)
  pg.close()
 b.close()
