import sys
from pair import prepare
prepare(sys.argv[1])
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os,statistics
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 pages=[]
 for name in ['world','fast']:
  pg=b.new_page(viewport={'width':360,'height':316},device_scale_factor=2)
  pg.add_init_script('let seed=51; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
  html=Path('out/'+name+'.html').read_text().replace('const roadDist = (x, y) => { let d =','const roadDist = (x, y) => { window.rdc++; let d =').replace('function occluders() {','function occluders() {window.oc++;').replace('q.addPath(path,','window.pm++;q.addPath(path,')
  Path('out/'+name+'count.html').write_text(html)
  pg.goto(Path('out/'+name+'count.html').resolve().as_uri()+'#manual=1&clock=11')
  pg.wait_for_function('window.EFWorldPage!==undefined')
  pg.evaluate("""f=>{const E=EFWorldPage;E.setProgress({mine:1,furnace:1,depot:1},true); EF10World.set(f.message.efItems,1);E.R.ui.closed=true;E.S.opt.trucks=E.S.opt.ore=false;E.cam.animateTo(f.camera,0);E.R.setCam(E.cam.get(),null);E.still();E.still();
  window.loop=n=>{let ts=[];const cv=document.querySelector('#cv'),g=cv.getContext('2d');for(let i=0;i<n;i++){let t=performance.now();E.frame(1/60);ts.push(performance.now()-t)}g.getImageData(0,0,1,1);return ts};loop(12)}""",json.load(open('tools/village.json')))
  pages.append(pg)
  print(name,pg.evaluate('()=>{window.rdc=window.oc=window.pm=0; loop(20);return [rdc,oc,pm]}'))
