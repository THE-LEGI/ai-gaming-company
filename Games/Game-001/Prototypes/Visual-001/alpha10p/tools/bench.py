import sys
from pair import prepare
prepare(sys.argv.pop(1))
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,statistics
fixed='--fixed' in sys.argv
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 pages=[]
 for name in ['world','fast']:
  pg=b.new_page(viewport={'width':360,'height':316},device_scale_factor=2)
  pg.add_init_script('let seed=51; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
  pg.goto(Path('out/'+name+'.html').resolve().as_uri()+'#manual=1&clock=11')
  pg.wait_for_function('window.EFWorldPage!==undefined')
  pg.evaluate(("""f=>{const E=EFWorldPage;E.setProgress({mine:1,furnace:1,depot:1},true); EF10World.set(f.message.efItems,1);E.R.ui.closed=true;E.S.opt.trucks=E.S.opt.ore=false;E.cam.animateTo(f.camera,0);E.R.setCam(E.cam.get(),null);E.still();E.still();
  window.loop=n=>{let ts=[];const cv=document.querySelector('#cv'),g=cv.getContext('2d');for(let i=0;i<n;i++){let t=performance.now();E.frame(1/60);ts.push(performance.now()-t)}g.getImageData(0,0,1,1);return ts};loop(12)}""").replace("E.frame(1/60)", "E.R.draw(0)" if fixed else "E.frame(1/60)"),json.load(open('tools/village.json')))
  pages.append(pg)
  print(name,'ready')
 times=[[],[]]
 for i in [0,1,1,0]*(4 if fixed else 3):
  t=pages[i].evaluate('loop(18)' if fixed else 'loop(30)')
  print(i,round(statistics.median(t),2))
  times[i]+=t
 for t in times:print('median, p95',statistics.median(t),statistics.quantiles(t,n=20)[18])
 b.close()
