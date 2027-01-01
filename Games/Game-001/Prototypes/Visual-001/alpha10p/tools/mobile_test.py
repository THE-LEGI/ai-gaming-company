from pathlib import Path
import os,sys,json
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--disable-gpu','--disable-dev-shm-usage'])
 for width in [360,412]:
  p=b.new_page(viewport={'width':width,'height':390},device_scale_factor=2)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(Path('out/fast.html').resolve().as_uri()+'#clock=11')
  p.wait_for_function('window.EFWorldPage && EFWorldPage.frameT.length>5')
  r=p.evaluate('''()=>{
    const E=EFWorldPage,C=E.cam,R=E.R,M=E.mobile;
    let t=performance.now()+9000;
    const advance=(dt,n)=>{for(let i=0;i<n;i++)M.sample(t+=dt,dt)};
    const at=()=>[C.home,C.z,R.CW,R.CH,R.Q.resScale||1,E.cameraState(false).X];
    const log=[];M.reset();C.animateTo(C.atHome(),0);E.still();log.push(at());
    C.gesture='pan'; advance(60,130);log.push(at());C.gesture=null;
    advance(60,50); E.still();log.push(at());
    advance(60,220);E.still();log.push(at());
    advance(16,1500);E.still();log.push(at());
    M.toggle();advance(80,240);E.still();log.push(at());
    C.zoomBy(9);C.step(1);E.still();log.push(at());
    C.reset();C.step(1);E.still();log.push(at());return log
  }''')
  print(width,r,errors,flush=True)
  assert not errors
  assert [i[4] for i in r]==[1,1,.84,.68,.84,1,1,1]
  assert r[0][0]==(.78 if width==360 else .65) and r[-2][1]==2 and r[-1][1]==r[0][0]
  assert max(abs(i[5]-r[0][5]) for i in r[:6])<2
  p.close()
 b.close()
