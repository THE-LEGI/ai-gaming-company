// Runs inside the factory picture, before its own scripts. Everything that arrives is checked; only the daylight and the Escape key go out.
(()=>{
 const raf=window.requestAnimationFrame?.bind(window),HOURS={day:11,night:22.2};let paused=false,held=[],look='',bright=-1
 // another section covers the picture: its frames wait and go on where they were
 if(raf)window.requestAnimationFrame=f=>paused?(held.push(f),0):raf(f)
 function daylight(E,want){
  const env=E.env,cv=document.getElementById('cv'),goal=want==='auto'?EFEnv.civil(E.S.D.site.tz,Date.now()).h:HOURS[want]
  const set=()=>{env.setClock(goal);E.still()},off=Math.abs((env.localCivilTime.h-goal+36)%24-12)
  if(look!==want){
   const first=!look;look=want
   if(first||paused||off<.1||E.R.ui.reduceMotion)set()
   else{cv.classList.add('dim');setTimeout(()=>{set();cv.classList.remove('dim')},360)}
  }else if(off>.1&&!cv.classList.contains('dim'))set()
  // a cosy night: the lamps stay warm and the plant stays readable
  const b=Math.round(env.dark*20)/20
  if(b!==bright){bright=b;cv.style.filter=b?'contrast('+(1-.05*b)+') brightness('+(1+.5*b)+') sepia('+.28*b+') saturate('+(1+.15*b)+')':'';document.body.classList.toggle('night',b>.5)}
 }
 addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage({efEscape:1},'*')})
 addEventListener('message',e=>{
  const E=window.EFWorldPage,d=e.data;if(e.source!==parent||!E||!d||![0,1,2,3].includes(d.efSpeed))return
  E.S.opt.speed=E.ui.speed=d.efSpeed
  const G=d.efGrowth,int=v=>Number.isInteger(v)&&v>=0&&v<1e9?v:0
  if(G)E.R.ui.growth=Object.fromEntries(['mine','smelter','depot'].map(k=>[k,{count:int(G[k]&&G[k].count),level:int(G[k]&&G[k].level)}]))
  if(['auto','day','night'].includes(d.efTheme))daylight(E,d.efTheme)
  if(typeof d.efLarge==='boolean')document.body.classList.toggle('large',d.efLarge)
  if(typeof d.efPause==='boolean'&&d.efPause!==paused){paused=d.efPause;if(!paused){const list=held;held=[];list.forEach(f=>raf(f))}}
  parent.postMessage({efReady:1,efDay:E.env?E.env.daylight:1},'*')
 })
})()
