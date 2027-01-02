// Runs inside the factory picture, before its own scripts. Everything that arrives is checked; only the daylight and the Escape key go out.
(()=>{
 addEventListener('DOMContentLoaded',()=>{const b=document.getElementById('zHome');b.innerHTML='<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true"><path d="M3 20V10L8 13V10L13 13V6L16 4V20ZM19 20V9M3 20H21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'})
 const raf=window.requestAnimationFrame?.bind(window),HOURS={day:11,night:22.2};let paused=false,held=[],look='',bright=-1,game
 // the buildings begin in the look of a new game; until the page around has told the counts of the loaded one, the picture stays dark
 window.EFStartLook={mine:1,furnace:1,depot:1}
 // Android (3.4 on): the page around the game may keep the worked out country on the device (top.EFMap, apart from the save). The key carries the stamp of
 // this page's code, so another build never gets the country of this one. Without that page around, everything is worked out as before.
 window.efLocalCountry=(slot,key,create,valid)=>{let store;try{store=top.EFMap}catch(_){}return store?store.use(slot,window.EF10_LAND+'|'+key,create,valid):create()}
 try{window.EFQuickFront=localStorage.getItem('ef-dorf-fast')!=='0'}catch(_){window.EFQuickFront=true}
 // the landscape of the first picture, put in by the page around (testland.js); null: the country of Alpha 07
 window.EFStartWorld=/*START*/null
 // and whether its tiles are kept by the soft level of detail (taken over once by render.js, soft())
 window.EFStartLod=!!window.EFStartWorld&&window.EFStartWorld.lod===true
 if(parent!==window)addEventListener('DOMContentLoaded',()=>{const c=document.getElementById('cv');c.classList.add('dim');setTimeout(()=>{if(game===undefined)c.classList.remove('dim')},2500)})
 // The pictures of a look may still have to be made ready (the mine). Until then its building would stand there in another look, so the first
 // picture waits for them (also after another game was loaded), and so does the first answer to the page around, which shows its own text meanwhile; at most 2.5 s.
 let gameReady=false;const tell=E=>parent.postMessage({efReady:1,efPresented:gameReady,efShown:E.landscape&&E.landscape.record||null,efDay:E.env?E.env.daylight:1,efLand:E.landscape?{...E.landscape,n:order}:null,efLod:lod()},'*');let waiting=false
 // Another landscape (testland.js): every order is carried out once. The answer goes out when the new country is painted, at most 2.5 s later, so that
 // the page around can take its text away from a finished picture. A picture that rests under another section is painted at once: a new country or quality
 // empties the canvas, and the player would come back to a bare place. Whatever cannot be shown ends in the country of Alpha 07 (tools/handover/world/landscape.js).
 let order=window.EFStartWorld?window.EFStartWorld.n:0
 function land(E,w){
  if(!w||typeof w!=='object'||!Number.isInteger(w.n)||w.n===order||!E.setWorld)return
  order=w.n;E.setWorld(w.record,w.art!==false);if(paused||!raf){E.still();return tell(E)}
  waiting=true;const until=performance.now()+2500,look=()=>raf(performance.now()>until||E.R.land.settled()?()=>{waiting=false;tell(E)}:look);look()
 }
 // "Dynamische Details (Test)" (ALPHA 09A, tools/handover/world/lod): the tiles of the country get another keeper, so the same country is opened anew; place, zoom, machines and goods stay.
 // A generated country is asked for again, because its view takes the paths out of the site it was given; it is not computed a second time. When the new keeper fails, the old one goes on in
 // the same picture (render.js, soft()); the answer says so, and the page around takes its choice back.
 let details=window.EFStartLod
 const lod=()=>{const A=window.EFLODAdapter;return {want:details,on:!!A&&A.enabled,failed:A?A.failed||null:'missing'}}
 function dynamic(E,on){
  const A=window.EFLODAdapter,s=E.landscape;if(typeof on!=='boolean'||on===details)return
  details=on;if(!A||!E.R.land)return;A.failed=null;if(A.enabled===on)return
  A.enabled=on;if(s&&s.shown!=='original')E.setWorld(s.record,s.wantsArt);else{E.R.setSite(E.R.site);E.cam.region=E.R.land.region();E.R.setCam(E.cam.get(),E.cam.target())}
  E.still()
 }
 const made=R=>!R.shell||['mine','furnace','depot'].every(id=>{const L=R.shell.look(id),a=L&&R.shell.of(id);return !a||!a.ready||a.ready(L)})
 function light(E,first){
  const show=()=>{document.getElementById('cv').classList.remove('dim');if(waiting){waiting=false;tell(E)}}
  if(made(E.R))return show()
  document.getElementById('cv').classList.add('dim');waiting=first;const until=performance.now()+2500,look=()=>raf(made(E.R)||performance.now()>until?()=>raf(show):look);look()       // one more picture, so that the finished look is really painted
 }
 // another section covers the picture: its frames wait and go on where they were
 if(raf)window.requestAnimationFrame=f=>paused?(held.push(f),0):raf(f)
 // A new light under another section is painted a little per picture, so that this section answers at once. Who comes back earlier gets the rest
 // in one longer picture. Until then nothing can be seen: the picture is taken away without fading, and under the settings already, because the
 // message that the player is back comes one or two pictures late. `turn`: only the last order goes on, at most 10 s.
 let turn=0,veiled=false,tapped=false
 const veil=on=>{if(on!==veiled){veiled=on;const cv=document.getElementById('cv');cv.style.transition=on?'none':'';cv.classList.toggle('dim',on)}}
 const cover=E=>{const mine=++turn,end=performance.now()+1e4;let n=0;veil(true)
  const go=()=>{
   if(mine!==turn)return
   const ready=++n>2&&(E.R.land.settled()||performance.now()>end)
   if(!paused){if(!ready)E.still();return veil(false)}
   veil(!ready);E.frame(0);if(ready&&n>45)return
   raf(go)}
  raf(go)}
 // ALPHA 11D: `world` is the hour and the date of the sun of the world clock (GD-016: a day is 185 real minutes). Auto follows the hour, and the
 // sky of the picture then runs at that pace; day and night chosen by hand keep their hour. The date of the world holds in all three.
 const PACE=86400/(185*60)
 const sound=w=>!!w&&typeof w==='object'&&w.h>=0&&w.h<24&&!!w.d&&[w.d.y,w.d.m,w.d.d].every(Number.isInteger)
 function daylight(E,want,world){
  const env=E.env,cv=document.getElementById('cv'),clock=sound(world)?world:null,goal=want!=='auto'?HOURS[want]:clock?clock.h:EFEnv.civil(E.S.D.site.tz,Date.now()).h
  env.rate=want==='auto'&&clock?PACE:1
  const d=clock&&clock.d,c=env.localCivilTime,old=!!d&&(c.y!==d.y||c.m!==d.m||c.d!==d.d)
  const clock_=()=>env.setClock(goal,d&&d.y,d&&d.m,d&&d.d),set=()=>{clock_();if(paused&&look&&raf)cover(E);else E.still()},off=Math.abs((c.h-goal+36)%24-12)
  // ALPHA 12 I4: a step of the running world clock only sets the clock. The pictures that follow draw the new light in slices; a picture
  // painted at once stopped the game for 0.2 s and more, every 46 seconds. Where no picture follows (covered, hidden, calm) it is painted as before.
  const step=()=>{if(paused||document.hidden||E.R.ui.reduceMotion)set();else clock_()}
  if(look!==want){
   const first=!look;if(first)set();look=want
   if(first);else if(paused||off<.1||E.R.ui.reduceMotion)set()
   else{cv.classList.add('dim');setTimeout(()=>{set();cv.classList.remove('dim')},360)}
  }else if((off>(paused?1:.1)||old&&!paused)&&!cv.classList.contains('dim'))step()       // under another section the picture is only redrawn for a real change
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
   const g=E.R.ui.growth,other=d.efGame!==game||game===undefined,first=game===undefined;game=d.efGame??null
   // its machines were not bought just now either: the counts before are forgotten, so no "+n" rises
   if(other&&E.R.growth){E.R.ui.growth=null;E.R.growth.place();E.R.ui.growth=g}
   E.setProgress({mine:g.mine.count,furnace:g.smelter.count,depot:g.depot.count},other);if(other)light(E,first)
  }
  // ALPHA 10G: what the player has, where it stands; the old works stands still until it is opened
  if(!tapped){tapped=true;const was=E.cam.onTap;E.cam.onTap=(x,y)=>{const k=EF10World.pick(x,y);if(k)parent.postMessage({efPick:k},'*');else was&&was(x,y)}}
  if(typeof d.efLocked==='boolean'){E.S.opt.stop=d.efLocked;E.S.opt.trucks=E.S.opt.ore=!d.efLocked
   // 10G.1: a steelworks that is not open has dark windows, no work lights and dim lamps at night
   if(!!E.R.ui.closed!==d.efLocked){E.R.ui.closed=d.efLocked;E.R.invalidate();if(paused)E.still()}}
  dynamic(E,d.efLod);land(E,d.efWorld);if(window.EF10Veil&&(d.efKnown!==undefined||d.efVeil!==undefined))EF10Veil.set(d.efKnown,d.efVeil,d.efItems);if(d.efItems)EF10World.set(d.efItems,d.efSpeed===undefined?1:1+d.efSpeed*0.1);if(d.efQuality&&E.setQuality&&E.setQuality(d.efQuality)&&paused)E.still()
  if(['auto','day','night'].includes(d.efTheme))daylight(E,d.efTheme,d.efClock)
  // the framing of the works, and the way into the wide country and back (the camera keeps both states, see tools/handover/world/page.src.html)
  if(['A','B'].includes(d.efFrame))E.setFraming(d.efFrame)
  if(typeof d.efLarge==='boolean')wide(around(d.efLarge))
  E.R.ui.corner=document.body.classList.contains('large')?null:[document.getElementById('zHome').disabled?56:112,56]       // CSS pixels under the full-screen button and, when zoomed in, the way back beside it: no sign there
  if(typeof d.efPause==='boolean'&&d.efPause!==paused){paused=d.efPause;if(!paused){const list=held;held=[];list.forEach(f=>raf(f))}}
  if(d.efPlaying)gameReady=true      // the loading screen of Android waits for the first picture of the running game
  if(!waiting)tell(E)
 })
})()
