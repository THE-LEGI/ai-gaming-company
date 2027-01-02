from pathlib import Path
import sys,os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':360,'height':780},device_scale_factor=2,is_mobile=True,has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(120000)
 root='https://alpha.endlessfactory.invalid/'
 p.route('**/*',lambda r:r.fulfill(path='out/index.html',content_type='text/html') if r.request.url==root else r.abort())
 generated='--alpine' in sys.argv
 if generated:p.add_init_script("if(location.origin==='https://alpha.endlessfactory.invalid'&&window===top&&!localStorage.getItem('ef-alpha10-landscape'))localStorage.setItem('ef-alpha10-landscape',JSON.stringify({record:{schema:1,generator:2,layout:'alpha07/1',biome:'alpine',seed:6},art:true}))")
 for n in range(2 if generated else 4):
  if n==2:p.evaluate("""()=>new Promise(done=>{let r=indexedDB.open('ef-dorf-land');r.onsuccess=()=>{let t=r.result.transaction('maps','readwrite');t.objectStore('maps').put({slot:'rim',text:'garbage',key:'bad'});t.oncomplete=()=>{r.result.close();done()}}})""")
  if n==3:p.add_init_script("""const real=indexedDB.open.bind(indexedDB);indexedDB.open=(n,...a)=>{if(n==='ef-dorf-land')throw Error('cache disabled');return real(n,...a)}""")
  p.goto(root,wait_until='commit')
  p.wait_for_function('window.EFMap!==undefined')
  print(n,'start',p.evaluate("!document.getElementById('splash').hidden"),flush=True)
  p.wait_for_function("document.getElementById('splash').hidden",timeout=90000)
  d=p.evaluate("""()=>{let a=frames[0],w=a.document.getElementById('world').contentWindow;return [Math.round(performance.now()),EFMap.stats,a.efPresented,w.EF10World.items().map(i=>[i.key,i.at]),w.EFWorldPage.R.site.trees.length,!!localStorage.getItem('ef-alpha10-save')]}""")
  print(n,d,errors,flush=True)
  assert d[2] and d[3] and not errors
  if n==0:
   base=d[3:5]
   p.wait_for_function('EFMap.stats.written>=2')
  else:
   assert d[3:5]==base
   if n==1:assert 'rim' in d[1]['hit'] and 'green1' in d[1]['hit']
   if n==1 and generated:assert 'plan' in d[1]['hit']
   if n==2:assert 'rim' in d[1]['miss']
   if n==3:assert d[1]['failed']
  p.wait_for_timeout(600)
 b.close()
