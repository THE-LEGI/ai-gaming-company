// Runs inside the factory picture, before its own scripts. Everything that arrives is checked; only the daylight and the Escape key go out.
(()=>{
 addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('zHome');b.innerHTML='<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true"><path d="M3 20V10L8 13V10L13 13V6L16 4V20ZM19 20V9M3 20H21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'})
 const raf=window.requestAnimationFrame?.bind(window),HOURS={day:11,night:22.2};let paused=false,held=[],look='',bright=-1,game
 // the buildings begin in the look of a new game; until the page around has told the counts of the loaded one, the picture stays dark
 window.EFStartLook={mine:1,furnace:1,depot:1}
 if(parent!==window)addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('cv');c.classList.add('dim');setTimeout(()=>{if(game===undefined)c.classList.remove('dim')},2500)})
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
 // Full screen on or off: the message comes one or more pictures after the new size, and those would show the works in the wrong framing. So the page around is
 // asked itself, already when the size changes and before the picture is laid out anew; where it may not be read (a closed frame), the message decides.
 const around=said=>{try{return parent===window?said:parent.document.body.classList.contains('large')}catch(e){return said}}
 const wide=on=>{if(typeof on!=='boolean'||!window.EFWorldPage)return;document.body.classList.toggle('large',on);window.EFWorldPage.explore(on)}
 addEventListener('resize',()=>wide(around()))
 addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage({efEscape:1},'*')})
 addEventListener('message',e=>{
  const E=window.EFWorldPage,d=e.data;if(e.source!==parent||!E||!d||![0,1,2,3].includes(d.efSpeed))return
  E.S.opt.speed=E.ui.speed=d.efSpeed
  const G=d.efGrowth,int=v=>Number.isInteger(v)&&v>=0&&v<1e9?v:0
  if(G){
   E.R.ui.growth=Object.fromEntries(['mine','smelter','depot'].map(k=>[k,{count:int(G[k]&&G[k].count),level:int(G[k]&&G[k].level)}]))
   // looks of the buildings and the pace of the works; another game (loaded, imported, started anew) stands there at once, without a conversion
   const g=E.R.ui.growth,other=d.efGame!==game||game===undefined;if(game===undefined)document.getElementById('cv').classList.remove('dim');game=d.efGame??null
   E.setProgress({mine:g.mine.count,furnace:g.smelter.count,depot:g.depot.count},other)
  }
  if(['auto','day','night'].includes(d.efTheme))daylight(E,d.efTheme)
  // the framing of the works, and the way into the wide country and back (the camera keeps both states, see tools/handover/world/page.src.html)
  if(['A','B'].includes(d.efFrame))E.setFraming(d.efFrame)
  if(typeof d.efLarge==='boolean')wide(around(d.efLarge))
  if(typeof d.efPause==='boolean'&&d.efPause!==paused){paused=d.efPause;if(!paused){const list=held;held=[];list.forEach(f=>raf(f))}}
  parent.postMessage({efReady:1,efDay:E.env?E.env.daylight:1},'*')
 })
})()
