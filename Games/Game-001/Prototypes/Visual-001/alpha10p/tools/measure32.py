"""Run from the APK source directory. Pass build 3.1 out/index.html to compare."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,sys
def run(browser,src,worker):
 p=browser.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2)
 p.set_default_timeout(160000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route('**/*',lambda r:r.fulfill(path=src,content_type='text/html') if r.request.url=='https://alpha.endlessfactory.invalid/' else r.abort())
 p.add_init_script('''window.long=[];new PerformanceObserver(l=>long.push(...l.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask',buffered:true})'''+('' if worker else ';window.Worker=undefined'))
 p.goto('https://alpha.endlessfactory.invalid/',wait_until='commit')
 village=p.frame_locator('#play')
 village.locator('[data-v="build:sawmill"]').first.wait_for()
 fr=next(f for f in p.frames if f.evaluate('!!window.EFWorldPage'))
 fr.wait_for_function('EF10World.items().length>=5')
 state=fr.evaluate('''()=>[EF10World.state(),EF10World.items().map(i=>[i.key,i.at]),EFWorldPage.S.opt.stop,EFWorldPage.R.ui.closed]''')
 print(src,worker,state[0].get('worked'),state[0].get('why'),state[2:],p.evaluate('[performance.now(),Math.max(0,...long),long.length]'),state[1],errors,flush=True)
 assert not errors
 if src=='out/index.html':
  assert state[0]['worked']==('worker' if worker else 'page')
  assert state[3] is True
 if worker:
  p.wait_for_timeout(2250)
  t=fr.evaluate('''()=>new Promise(resolve=>{let ts=[];function f(now){ts.push(now);if(now-ts[0]<6500)requestAnimationFrame(f);else resolve(ts)}requestAnimationFrame(f)})''')
  d=[y-x for x,y in zip(t,t[1:])]
  print('callbacks/s, p95 ms, max ms',round(1000*len(d)/sum(d),2),sorted(d)[int(.95*len(d))],max(d),flush=True)
 p.close()
 return state[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 baseline=run(b,'out/index.html',True)
 for src in sys.argv[1:]:assert run(b,src,True)==baseline
 assert run(b,'out/index.html',False)==baseline
 b.close()
