"""Supply the previous out/index.html to check an update in the same browser origin."""
import os,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 p=b.new_page(viewport={'width':360,'height':740},is_mobile=True,has_touch=True,device_scale_factor=2)
 p.set_default_timeout(150000)
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 url='https://alpha.endlessfactory.invalid/'
 src=sys.argv[1]
 p.route('**/*',lambda r:r.fulfill(path=src,content_type='text/html') if r.request.url==url else r.abort())
 p.goto(url,wait_until='commit')
 f=p.frame_locator('#play')
 f.locator('[data-v="build:sawmill"]').first.tap()
 f.locator('#village').get_by_text('Baufortschritt',exact=True).wait_for()
 p.wait_for_timeout(1200)
 assert p.evaluate("!!localStorage.getItem('ef-alpha10-save')")
 print('old save created')
 src='out/index.html'
 p.reload(wait_until='commit')
 f.locator('#village').get_by_text('Baufortschritt',exact=True).wait_for()
 fr=f.locator("#world").element_handle().content_frame()
 fr.wait_for_function("!!window.EFWorldPage")
 fr.wait_for_function('EF10World.items().some(i=>i.type==="sawmill")')
 print('upgrade OK')
 def move():
  return fr.evaluate('''()=>{const e=EFWorldPage,c=e.cam,r=e.R;
   const start=c.get();let checks=0;
   for(const z of [1,1.3,1.7,2,2.4,3,2,1.5,1]){
    c.place([c.w*.52,c.h*.51],z);r.setCam(c.get(),null);e.frame(1/60);
    for(const a of [.2,.5,.75]){
     let x=c.w*a,y=c.h*.5;const ref=JSON.stringify(r.pick(x,y,true));
     for(let i=0;i<2;i++){if(JSON.stringify(r.centerHit(x,y))!==ref)throw Error('hit mismatch');checks++}
    }
   } c.animateTo(start,0);e.frame(1/60);return checks}''')
 print('hit checks',move())
 box=fr.locator('#cv').bounding_box()
 x=box['x']+box['width']/2;y=box['y']+box['height']/2
 before=fr.evaluate("EFWorldPage.cam.get()")
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-75,y+30,steps=6);p.mouse.up()
 p.wait_for_timeout(550)
 after=fr.evaluate("EFWorldPage.cam.get()")
 assert before!=after,(before,after)
 print('pan OK',before,after)
 assert not errors,errors
 b.close()
