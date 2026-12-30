(()=>{
 const $=id=>document.getElementById(id),g=GameCore,m=firstShift(g,Date.now()),s=m.s
 const fmt=n=>n>=1e12?n.toExponential(2):n.toLocaleString('de-DE',{maximumFractionDigits:2})
 const set=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 let ready=false,loaded=false,played=0,lastTick=Date.now(),mode='buy',qty=1,rows=[],timer,away=null
 let verified=false,blocked=false,savedAt=null,saved='',copied=''
 const store=alphaStore(g,Saves,{local:()=>window.localStorage,idb:()=>window.indexedDB,now:()=>Date.now()}),extra=()=>({played:Math.round(played),qty})
 const short=['Bergwerk','Ofen','Lager'],qtyText=()=>qty==='max'?'Max':'×'+qty
 // s.lastSeen is always the moment up to which the factory has been counted: that pair is what gets stored
 function tick(){
  if(!loaded||away!==null)return
  const now=Date.now(),dt=(now-lastTick)/1000;lastTick=now
  if(dt>5)offline();else if(dt>0){m.advance(dt);played+=dt}
  s.lastSeen=now
 }
 const span=sec=>{const h=Math.floor(sec/3600),min=Math.floor(sec%3600/60);return h?h+' h '+min+' min':min?min+' min '+Math.floor(sec%60)+' s':Math.floor(sec)+' s'}
 const signed=n=>(n<0?'−':'+')+fmt(Math.abs(Math.floor(n)))
 // the time away, counted by the rules of 8.1 (with their limit of 2 to 8 hours), without any machine frames
 function offline(note){
  const before={ore:s.ore,steel:s.steel},r=g.applyOffline(s,Date.now());lastTick=Date.now()
  if(r.awaySeconds<60&&!note){if(r.earned>=1)say('Zurück · +'+fmt(Math.floor(r.earned))+' Geld');return}
  const away=r.awaySeconds<60?'':'Du warst '+span(r.awaySeconds)+' weg.\n'+(r.capped?'Gewertet: '+span(r.countedSeconds)+' (mehr zählt nicht).\n':'')+
   'Geld: '+signed(r.earned)+'\nErz: '+signed(s.ore-before.ore)+' · Stahl: '+signed(s.steel-before.steel)
  dialog('Willkommen zurück',[note,away].filter(Boolean).join('\n'),{yes:['Weiter']})
 }
 // ---- the dialog (a page in a preview has no confirm() of its own)
 function close(){$('dialog').hidden=true}
 function dialog(title,text,o){
  set($('dlgTitle'),title);set($('dlgText'),text)
  const code=$('dlgCode');code.hidden=o.code===undefined;code.value=o.code||'';code.readOnly=!!o.readOnly
  for(const [id,b] of [['dlgYes',o.yes],['dlgNo',o.no]]){$(id).hidden=!b;if(b){set($(id),b[0]);$(id).onclick=()=>{if(!b[1]||b[1]()!==false)close()}}}
  $('dialog').hidden=false
 }
 // ---- saving
 function status(){
  const stored=saved==='saved'||copied==='written'||copied==='kept'
  set($('warn'),!loaded?'':blocked?'Speichern ist angehalten: Der alte Spielstand ist nicht lesbar und bleibt unverändert.':
   saved&&!stored&&(copied==='failed'||store.persistent())?'Speichern geht hier nicht. Dein Fortschritt ist nur vorübergehend. Sichere ihn als Code.':'')
  const at=savedAt?'Gespeichert um '+savedAt.toLocaleTimeString('de-DE')+'.':'Noch nicht gespeichert.'
  set($('saveStatus'),!loaded?'Wird geladen …':blocked?'Nicht gespeichert.':!stored?'Nicht gespeichert: nur vorübergehend.':
   verified?at+' Geprüft: Dein letzter Stand wurde wieder geladen.':at+' Ob er das Schließen übersteht, siehst du beim nächsten Öffnen.')
 }
 store.onCopy=how=>{copied=how;if(how==='written')savedAt=new Date();status()}
 function save(){
  if(!loaded||blocked)return
  tick()
  const how=store.write(s,extra())
  if(how==='stale')return adopt()
  saved=how;if(how==='saved')savedAt=new Date();status()
 }
 function take(state,e){m.replace(state);played=e.played;qty=e.qty;lastTick=Date.now();if(rows.length)make(mode)}
 // a second window of the page is further: go on with its game instead of overwriting it
 function adopt(){
  const got=store.adopt();if(!got)return
  take(got.state,got.extra);offline();s.lastSeen=Date.now();say('Der Stand aus dem anderen Fenster wurde übernommen.');render()
 }
 function fresh(state,e){take(state,e);s.lastSeen=Date.now();blocked=false;verified=false;saved=store.reset(s,extra());if(saved==='saved')savedAt=new Date();status();render()}
 function start(r){
  if(r.state)take(r.state,r.extra)
  loaded=true;lastTick=Date.now();verified=!!r.fromStorage;blocked=r.kind==='blocked'
  if(r.state){
   offline(r.kind==='recovered'?'Dein Spielstand wurde aus der Sicherungskopie geladen.':r.kind==='repaired'?'Ein beschädigter Wert im Spielstand wurde ersetzt. Das Original wurde aufbewahrt.':'')
  }
  s.lastSeen=Date.now()
  if(blocked)dialog('Spielstand nicht lesbar','Dein alter Spielstand ist nicht lesbar. Er wurde nicht überschrieben. Hier ist sein Text.',{code:r.raw,readOnly:true,
   yes:['Neu anfangen',()=>{store.startNew();blocked=false;save()}],no:['Ohne Speichern']})
  make(mode);save();status()
 }
 function say(v){clearTimeout(timer);set($('message'),v);timer=setTimeout(()=>set($('message'),''),2600)}
 function make(view){
  mode=view
  for(const key of ['buy','upgrade','research'])$(key).setAttribute('aria-pressed',String(mode===key))
  $('rows').replaceChildren()
  rows=(view==='research'?g.RESEARCH_IDS:m.ids).map((id,i)=>{
   const el=document.createElement('div');el.className='row'
   el.innerHTML='<div><b></b><div class="sub"></div><div class="gold note"></div></div><button></button>'
   const [title,sub,line,b]=el.querySelectorAll('b,.sub,.note,button')
   $('rows').append(el)
   b.onclick=()=>{
    if(!loaded)return
    const q=row.quote;row.held=false      // exactly what the button showed when it was pressed
    tick();const before=m.steady(),stage=view==='buy'?m.tier(s.machines[id].count):0,n=q?m.commit(q):0
    if(n){
     const what=view==='research'?m.tech[i]:view==='buy'?'+'+n+' '+short[i]:short[i]+' Tempo ×'+fmt(2**s.machines[id].level)
     const grew=view==='buy'&&m.tier(s.machines[id].count)>stage
     say(what+' · '+(m.steady()===before?'Geld/s gleich':fmt(before)+' → '+fmt(m.steady())+' Geld/s')+(grew?' · Neuer Anbau!':''))
     el.animate?.([{background:'#6b5520'},{background:'transparent'}],{duration:700,easing:'ease-out'})
     save()
    }
    else if(view==='research'&&g.researchStatus(s,id)==='locked')say('Voraussetzung fehlt. '+line.textContent)
    else if(q&&s.money<q.cost)say('Es fehlen '+fmt(Math.ceil(q.cost-s.money))+' Geld'+(q.n>1?' für '+q.n+(view==='buy'?' Stück':' Stufen'):'')+'.')
    else say('Angebot hat sich geändert. Bitte noch einmal tippen.')
    render()
   }
   const row={id,i,title,sub,line,b,quote:null,held:false}
   // while a finger is on the button its offer stands still
   b.onpointerdown=()=>{row.held=true};b.onpointercancel=b.onpointerleave=()=>{row.held=false}
   return row
  });$('qty').disabled=view==='research';render()
 }
 function render(){
  const flow=g.flows(s),base=m.steady(),[n,obj,p,h]=m.goal(),sec=Math.floor(played)
  set($('cash'),fmt(Math.floor(s.money))+' Geld');set($('rate'),'+'+fmt(flow.moneyPerSecond)+' Geld/s')
  set($('ore'),fmt(s.ore)+' Erz');set($('steel'),fmt(s.steel)+' Stahl')
  set($('time'),Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s')
  set($('objective'),obj);set($('step'),n<=5?n+' / 5':'✓');$('progress').value=p;set($('hint'),h)
  if(loaded)$('world').contentWindow?.postMessage({efSpeed:m.speed(),efGrowth:m.growth()},'*')       // never the counts of a game that is not loaded yet
  set($('qty'),'Menge '+qtyText())
  set($('status'),'Dauerhaft '+fmt(base)+' Geld/s · '+(ready?'Laststufe '+(m.speed()+1)+'/4':'Anlage wird geladen …'))
  for(const row of rows){
   const {id,i,title,sub,line,b}=row;if(row.held)continue
   row.quote=m.quote(mode,id,mode==='research'?1:qty)
   const research=mode==='research',p=m.plan(mode,id,research?1:qty),c=p.cost,t=research?g.RESEARCH[id]:null,d=research?g.researchStatus(s,id):'',next=p.after
   const name=research?m.tech[i]:m.names[i]
   set(title,research?name:name+' × '+s.machines[id].count)
   if(research){
    const effect=t.speed?Object.keys(t.speed).length===3?'Alle Maschinen':m.names[m.ids.indexOf(Object.keys(t.speed)[0])]:''
    set(sub,[effect?effect+' +'+Math.round((Object.values(t.speed)[0]-1)*100)+' %':'',t.steelBonus?'+'+t.steelBonus+' Geld pro Stahl':'',t.offlineHours?'Offline-Limit '+t.offlineHours+' h':''].filter(Boolean).join(' · '))
   }else {const goal=m.nextTier(s.machines[id].count);set(sub,fmt(g.rate(s,id))+' '+['Erz/s','Stahl/s',g.rate(s,id)===1?'Verkauf/s':'Verkäufe/s'][i]+' · Tempo ×'+fmt(2**s.machines[id].level)+(mode==='buy'&&goal?' · Anbau bei '+goal:''))}
   set(line,d==='done'?'Erforscht':d==='locked'?'Braucht '+t.requires.filter(x=>!s.research.includes(x)).map(x=>m.tech[g.RESEARCH_IDS.indexOf(x)]).join(', '):next===null?'Noch zu teuer':next===base?'Kapazität steigt · Geld/s gleich':fmt(base)+' → '+fmt(next)+' Geld/s')
   if(id==='R00'&&!s.research.length)set(line,'Öffnet drei Technologien')
   b.disabled=!loaded||d==='done';b.className=(research?s.money>=c&&d!=='locked'&&d!=='done':p.ok)?'can':''
   const step=research?'':mode==='buy'?'+'+(p.n||1)+'\n':'+'+(p.n||1)+' Stufe'+((p.n||1)>1?'n':'')+'\n'
   set(b,d==='done'?'✓':step+fmt(c)+' Geld');b.setAttribute('aria-label',name+' · '+b.textContent)
  }
 }
 for(const v of ['buy','upgrade','research'])$(v).onclick=()=>{tick();make(v)}
 $('qty').onclick=()=>{tick();qty=qty===1?10:qty===10?'max':1;say('Menge: '+qtyText());render();save()}
 $('export').onclick=()=>{
  if(!loaded)return;tick();const code=store.code(s,extra())
  dialog('Spielstand als Code','Kopiere den Text und bewahre ihn auf, zum Beispiel in deinen Notizen.',{code,readOnly:true,no:['Schließen'],
   yes:['Kopieren',()=>{const fail=()=>say('Bitte den Text antippen, alles markieren und kopieren.');try{navigator.clipboard.writeText(code).then(()=>say('Kopiert.'),fail)}catch(e){fail()}return false}]})
 }
 $('import').onclick=()=>{
  if(!loaded)return
  dialog('Code laden','Füge deinen Code ein. Er ersetzt den jetzigen Stand.',{code:'',no:['Abbrechen'],yes:['Laden',()=>{
   const got=store.read($('dlgCode').value)
   if(!got){say('Dieser Code ist nicht gültig.');return false}
   fresh(got.state,got.extra);say('Stand geladen.')       // a code gives no offline production: it counts from now
  }]})
 }
 $('reset').onclick=()=>{
  if(!loaded)return
  dialog('Wirklich neu anfangen?','Dein ganzer Fortschritt in dieser Testversion wird gelöscht. Das lässt sich nicht rückgängig machen. Dein Android-Spiel bleibt unberührt.',
   {no:['Abbrechen'],yes:['Alles löschen',()=>{mode='buy';fresh(g.newState(Date.now()),{played:0,qty:1});make('buy');say('Neue Fabrik.')}]})
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&away===null){save();away=Date.now()}
  else if(!document.hidden&&away!==null){
   away=null
   if(!loaded)return
   if(store.ahead(s))adopt();else{offline();s.lastSeen=Date.now()}
   save();render()
  }
 })
 addEventListener('pagehide',save)
 addEventListener('message',e=>{if(e.source===$('world').contentWindow&&e.data?.efReady)ready=true})
 make('buy');setInterval(()=>{if(!document.hidden){tick();render()}},250)
 setInterval(()=>{if(!document.hidden)save()},5000)
 // inside a Claude page a new version reloads it: hand the running game over (the same way 8.1 does)
 const hot=window.claude&&window.claude.hot
 if(hot&&hot.snapshot)hot.snapshot(()=>loaded&&!blocked?{save:store.code(s,extra())}:{})
 const begin=data=>store.load(data&&data.save,start)
 if(hot&&hot.ready)hot.ready(begin);else begin(hot&&hot.data)
})()
