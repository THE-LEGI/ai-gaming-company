"""Measure the bundled Android game in Chromium and exercise both graphics options."""
import sys,os,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
def compare(b):
 page=b.new_page(viewport={'width':360,'height':740},device_scale_factor=2,is_mobile=True,has_touch=True)
 errors=[]
 page.set_default_timeout(120000)
 page.on('pageerror',lambda e: errors.append(str(e)))
 page.route('**/*',lambda r:r.fulfill(path='out/index.html',content_type='text/html') if r.request.url=='https://alpha.endlessfactory.invalid/' else r.abort())
 page.goto('https://alpha.endlessfactory.invalid/',wait_until='commit')
 f=page.frame_locator('#play')
 f.locator('[data-v="build:sawmill"]').first.wait_for()
 fr=f.locator('#world').element_handle().content_frame()
 fr.wait_for_function('window.EFWorldPage && EF10World.items().length>=5')
 print(fr.evaluate('[EF10World.state().worked,EF10World.state().why]'))
 assert not fr.evaluate('!!window.EFQuickFront')
 def toggle(on):
  page.wait_for_timeout(650)
  f.locator('#settings').tap()
  f.get_by_role('button',name='Leistung',exact=True).tap()
  txt=page.locator('#info').inner_text()
  assert 'Dorf-Turbo' in txt,txt
  print(txt[:120])
  page.get_by_role('button',name='Dorf-Turbo '+('einschalten' if on else 'ausschalten')).tap()
  assert fr.evaluate('!!window.EFQuickFront')==on
  page.wait_for_timeout(600)
  f.locator('#settings').tap()
  page.wait_for_timeout(1200)
 page.wait_for_timeout(1600)
 toggle(True)
 page.reload(wait_until='commit')
 f.locator('[data-v="build:sawmill"]').first.wait_for()
 fr=f.locator('#world').element_handle().content_frame()
 fr.wait_for_function('window.EFWorldPage && EF10World.items().length>=5')
 assert fr.evaluate('!!window.EFQuickFront')
 page.wait_for_timeout(1800)
 toggle(False)
 print('switch, reload and reset OK')
 for on in [False,True,True,False]:
  samples=fr.evaluate('''on=>new Promise(resolve=>{
    window.EFQuickFront=on;let ts=[];const a=performance.now();
    function tick(t){if(t-a>850)ts.push(t);if(ts.length&&t-ts[0]>5200)resolve(ts);else requestAnimationFrame(tick)}
    requestAnimationFrame(tick)})''',on)
  dt=[y-x for x,y in zip(samples,samples[1:])]
  print('turbo',on,'callbacks/s, p95, longest',round(1000*len(dt)/sum(dt),1),round(sorted(dt)[int(.95*len(dt))],1),round(max(dt),1),flush=True)
 assert not errors,errors
 page.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 compare(b)
 b.close()
