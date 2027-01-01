import sys
from pair import prepare
prepare(sys.argv.pop(1))
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,statistics,sys
js="""async n=>{
const E=EFWorldPage,cv=document.querySelector('#cv'),g=cv.getContext('2d')
const settle=()=>{ for(let i=0;i<5;i++) E.still() }
const read=async()=>{let data=g.getImageData(0,0,cv.width,cv.height).data;
return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('')}
let frames=[],times=[]
E.setProgress({mine:1,furnace:1,depot:1},true)
for(let z of [E.cam.home,1,2,3]){
 E.cam.place([E.cam.w/2,E.cam.h/2],z); E.R.setCam(E.cam.get(),null)
 settle()
 for(let j=0;j<12;j++)E.frame(1/60)
 settle()
 frames.push([E.S.t,await read()])
 for(let j=0;j<n;j++){
 let t=performance.now();E.frame(1/60);times.push(performance.now()-t)
 }
 settle()
 frames.push([E.S.t,await read()])
}
return {frames,times,size:[cv.width,cv.height]}
}"""
village="""async ([n,f])=>{
const E=EFWorldPage,cv=document.querySelector('#cv'),g=cv.getContext('2d')
const settle=()=>{ for(let i=0;i<5;i++) E.still() }
const read=async()=>{let data=g.getImageData(0,0,cv.width,cv.height).data;
return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).map(v=>v.toString(16).padStart(2,'0')).join('')}
let frames=[],times=[]
E.setProgress({mine:1,furnace:1,depot:1},true)
EF10World.set(f.message.efItems,1);E.R.ui.closed=true;E.S.opt.trucks=E.S.opt.ore=false;
for(let z of [0.85,1.5]){
 E.cam.animateTo(f.camera,0);
 E.cam.place([E.cam.w/2,E.cam.h/2],z); E.R.setCam(E.cam.get(),null)
 settle()
 for(let j=0;j<12;j++)E.frame(1/60)
 settle()
 frames.push([E.S.t,await read()])
 for(let j=0;j<n;j++){
 let t=performance.now();E.frame(1/60);times.push(performance.now()-t)
 }
 settle()
 frames.push([E.S.t,await read()])
}
return {frames,times,size:[cv.width,cv.height]}
}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 for ix,tag in enumerate(sys.argv[1:] or ['clock=11','clock=22','world=lowland:2','world=arid:5','world=alpine:6','start-clock=11','start-clock=22']):
  results=[]
  for file in (['world','fast'] if ix%2==0 else ['fast','world']):
   pg=b.new_page(viewport={'width':360,'height':316},device_scale_factor=2)
   errors=[]
   pg.on('pageerror',lambda e: errors.append(str(e)[:120]))
   pg.add_init_script('let seed=51; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
   pg.goto(Path('out/'+file+'.html').resolve().as_uri()+'#manual=1&'+tag.removeprefix('start-'))
   if errors:print(errors)
   pg.wait_for_function('window.EFWorldPage!==undefined')
   r=pg.evaluate(village,[80,json.load(open('tools/village.json'))]) if tag.startswith('start-') else pg.evaluate(js,30)
   assert not errors,errors
   results.append(r)
   print(tag,file,r['size'],statistics.median(r['times']),flush=True)
   pg.close()
  if ix%2:results.reverse()
  print('frame mismatches', [i for i,(a,c) in enumerate(zip(*[r['frames'] for r in results])) if a!=c],flush=True)
  assert results[0]['frames']==results[1]['frames']
  Path('out/compare-'+tag+'.json').write_text(json.dumps(results))
 b.close()
