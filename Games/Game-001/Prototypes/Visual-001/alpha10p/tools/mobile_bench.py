"""Use the same village and fixed simulation time on desktop in each comparison."""
from pathlib import Path
import os,json,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 for name,scale in [(sys.argv[1],1),('out/fast.html',1),('out/fast.html',.68)]:
  p=b.new_page(viewport={'width':360,'height':316},device_scale_factor=3)
  p.goto(Path(name).resolve().as_uri()+'#manual=1&clock=22')
  p.wait_for_function('!!window.EFWorldPage')
  print(name,p.evaluate('''([f,s])=>{
    const E=EFWorldPage,C=E.cam,R=E.R;E.setProgress({mine:1,furnace:1,depot:1},true);
    EF10World.set(f.message.efItems,1);R.ui.closed=true; E.S.opt.trucks=E.S.opt.ore=false;
    if(s<1){R.Q.resScale=s;R.fit();C.resize(R.CW,R.CH,R.CW/360);C.region=R.land.region()}
    C.animateTo(C.atHome(),0);E.still(); const g=document.getElementById('cv').getContext('2d');
    for(let i=0;i<20;i++) E.frame(1/60);
    g.getImageData(0,0,1,1);
    let trials=[];for(let i=0;i<5;i++){let t=performance.now();for(let j=0;j<12;j++)E.frame(1/60);g.getImageData(0,0,1,1);trials.push((performance.now()-t)/12)}
    return [C.z,R.CW,R.CH,trials.sort((a,b)=>a-b),R.land.memory()]
  }''',[json.load(open('tools/village.json')),scale]),flush=True)
  p.close()
 b.close()
