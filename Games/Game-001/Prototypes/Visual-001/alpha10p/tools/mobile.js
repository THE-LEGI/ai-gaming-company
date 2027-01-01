  // Only game canvas pixels change. The DOM and game clock stay independent.
  const mobile = (() => {
    let auto=true, step=0, start=0, frames=0, slow=0, fast=0, until=0;
    try{auto=localStorage.getItem('ef-mobile-auto')!=='0'}catch(_){}
    function clear(){start=frames=slow=fast=0}
    function apply(n,now){
      const frac=[1,.84,.68][n],prev=R.Q.resScale||1;
      step=n;clear();until=now+6500;
      R.Q.resScale=frac;
      if(prev!==frac){refit();frameT.length=0}
    }
    function sample(now,dt){
      if(!auto||!lastT||dt<=0||dt>500||document.hidden||ui.q==='LOW'){
        clear();return
      }
      if(now<until)return;
      if(!start){start=now;return}
      frames++;
      if(now-start<2500)return;
      const rate=frames*1000/(now-start);
      start=now;frames=0;
      slow=rate<27?slow+1:0; fast=rate>46?fast+1:0;
      if(cam.gesture||cam.glide||cam.anim)return;
      if(slow>=2&&step<2)apply(step+1,now);
      else if(fast>=6&&step>0)apply(step-1,now)
    }
    return {sample,reset(){apply(0,performance.now())},get auto(){return auto},
      toggle(){auto=!auto;try{localStorage.setItem('ef-mobile-auto',auto?'1':'0')}catch(_){}
        this.reset();if(!auto)window.EFWorldPage.still()}
    }
  })();
