"""Simulate a clock switch and immediate drag. Check the actual ground layer before detail work catches up."""
import sys,os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 for name in sys.argv[1:] or ['out/fast.html']:
  for lod in (False,True):
   p=b.new_page(viewport={'width':360,'height':316},device_scale_factor=2)
   p.on('pageerror',lambda e: print(str(e)[:160]))
   p.goto(Path(name).resolve().as_uri()+'#manual=1&clock=11')
   p.wait_for_function('!!window.EFWorldPage')
   out=p.evaluate('''lod=>{
    const E=EFWorldPage,R=E.R; if(lod){EFLODAdapter.enabled=true;R.setSite(R.site)}
    const c=new OffscreenCanvas(R.CW,R.CH),g=c.getContext('2d',{willReadFrequently:true});
    const C=E.cam.get(),D={...C,tx:C.tx-R.CW*.81};
    function sample(cam){
     R.setCam(cam,null);g.clearRect(0,0,c.width,c.height);R.blit(g,'ground');
     const d=g.getImageData(0,0,c.width,c.height).data,a=[];
     for(let j=0;j<10;j++){let sum=0,n=0;for(let y=5;y<c.height;y+=4)for(let x=Math.floor(j*c.width/10);x<(j+1)*c.width/10;x+=4){
       let k=4*(y*c.width+x);if(d[k+3]){n++;sum+=d[k+1]}}a.push(Math.round(sum/n))}
     return a
    }
    const a=[];for(const h of [11,22,11]){
      E.env.setClock(h);E.still(); const first=sample(D); R.ensureGround(true);const ready=sample(D);
      a.push([h,first,ready,Math.max(...first.map((v,i)=>Math.abs(v-ready[i])))])
    }return [!!R.land.lod,a]
   }''',lod)
   print(name,out,flush=True)
   if name=='out/fast.html':assert all(v[-1]<25 for v in out[1])
   p.close()
 b.close()
