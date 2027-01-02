(()=>{
 const $=id=>document.getElementById(id),g=GameCore,m=firstShift(g,Date.now()),s=m.s
 const fmt=n=>n>=1e15?n.toExponential(2):n>=1e12?fmt(Math.floor(n/1e10)/100)+'\u00a0Bio.':n.toLocaleString('de-DE',{maximumFractionDigits:2})
 const set=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 let ready=false,loaded=false,played=0,lastTick=Date.now(),mode='buy',qty=1,timer,away=null
 let built=false,verified=false,blocked=false,savedAt=null,saved='',copied=''
 const env={local:()=>window.localStorage,idb:()=>window.indexedDB,now:()=>Date.now()}
 const store=alphaStore(g,Saves,env),extra=()=>({played:Math.round(played),qty,raw:one.ready()?one.save():unread10})
 // ALPHA 10G: one game. `one` is the economy joined to GameCore; `unread10` keeps a village part that could not be read, untouched
 const one=alphaGame(g,s,{Trade:EFTrade,Adapter:EFEcoCoreAdapter,World:EFEcoWorld,Water:EF10_WATER,Identity:EFIdentity,Clock:EF11Clock,Exploration:EFExploration,Supplies:EFExSupplies,Geography:{of:p=>'g:'+Math.floor(p[0]/EF10_AREA)+':'+Math.floor(p[1]/EF10_AREA)}})
 let unread10=null,pictured=false,waiting10=null,starting=false,wasEarly=false
 const world10=()=>$('world').contentWindow.EF10World
 // a saved game can be read before the picture is there: then nothing is asked yet
const picture10=()=>{const w=$('world').contentWindow;return!!(w&&w.EF10World&&w.EFWorldPage)}
// places are looked for beside the screen (K-131): one question at a time, and until it is answered the building is not shown
const found=new Map();let asking=null,unsure=false      // unsure: a place was wanted that is not looked up yet
const ask=(type,standing,about)=>{const a=about||{reserve:one.reserves()},k=JSON.stringify([shownCountry,type,standing.map(i=>[i.type,i.at,i.variant||'']),a]);return{k,later:()=>world10().spotLater(type,standing,a).then(at=>{found.set(k,at);return at},()=>null)}}      // a question that failed is asked again, not remembered
const spot=(type,standing,about)=>{const q=ask(type,standing||[],about);if(found.has(q.k))return found.get(q.k);unsure=true;if(!asking&&picture10())asking=q.later().then(()=>{asking=null;send()});return null}
// every building of a new game gets its place before the game is shown
async function settle10(){for(let n=0;n<80;n++){one.items(spot);if(!asking)return;await asking}}
 const NAME={ore:'Erz',steel:'Stahl'},SIZE={small:'Klein',medium:'Mittel',large:'Groß'},points=n=>n+(n===1?'\u00a0Punkt':'\u00a0Punkte'),offers=[]
 const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,flash=(el,ms)=>{if(!calm)el.animate?.([{filter:'brightness(1.45)'},{filter:'none'}],{duration:ms,easing:'ease-out'})}
 const short=['Bergwerk','Ofen','Lager']
 // s.lastSeen is always the moment up to which the factory has been counted: that pair is what gets stored
 function tick(){
  if(!loaded||away!==null)return
  const now=Date.now(),dt=(now-lastTick)/1000;lastTick=now
  if(dt>5)offline();else if(dt>0){if(one.ready()){one.advance(dt);one.seen(now);const news=village.trips&&village.trips.fresh();if(news)say(news,4200)}else m.advance(dt);played+=dt}
  if(!one.ready())s.lastSeen=now
 }
 const span=sec=>{const h=Math.floor(sec/3600),min=Math.floor(sec%3600/60);return h?h+' h '+min+' min':min?min+' min '+Math.floor(sec%60)+' s':Math.floor(sec)+' s'}
 const signed=n=>(n<0?'−':'+')+fmt(Math.abs(Math.floor(n)))
 function reserved(before){
  const c=m.contract(),more=c?Math.floor(c.held-before):0;if(!c||c.done)return ''
  return (more>=1?'\nFür den Auftrag reserviert: +'+fmt(more)+' '+NAME[c.good]:'')+(c.covered?'\nDein Auftrag kann jetzt geliefert werden.':'')
 }
 // the time away, counted by the rules of 8.1 (with their limit of 2 to 8 hours), without any machine frames
 function offline(note){
  const have=good=>g.owned(s,good).total,before={ore:have('ore'),steel:have('steel'),held:s.contracts.held},v=one.ready()?one.absence(Date.now()):null,
   r=v?{awaySeconds:v.away,countedSeconds:v.counted,capped:v.capped,earned:v.money,village:v}:g.applyOffline(s,Date.now());lastTick=Date.now()
  if(r.awaySeconds<60&&!note){if(r.earned>=1)say('Zurück · +'+fmt(Math.floor(r.earned))+' Geld');return}
  const away=r.awaySeconds<60?'':'Du warst '+span(r.awaySeconds)+' weg.\n'+(r.capped?'Gewertet: '+span(r.countedSeconds)+' (mehr zählt nicht).\n':'')+
   'Geld: '+signed(r.earned)+(r.village?villageAway(r.village):'')+(!r.village||one.steelworks()?'\nErz: '+signed(have('ore')-before.ore)+' · Stahl: '+signed(have('steel')-before.steel):'')+reserved(before.held)+earnedAway()+(village.trips&&village.trips.summary()?'\n'+village.trips.summary():'')
  const show=()=>{welcome=true;dialog('Willkommen zurück',[note,away].filter(Boolean).join('\n'),{yes:['Weiter',()=>{unread=[]}]})}
  if(shown&&!welcome)next=show;else show()       // a question or a code field that is open stays; the summary follows
 }
 // achievements of the time away stand in the summary and are not announced a second time
 // they stay in it until it was closed, also when a second absence writes it anew
 let unread=[]
 function villageAway(v){const de={logs:'Rundholz',wood:'Bauholz',stone:'Baustein',vegetables:'Gemüse'},l=Object.entries(v.change).filter(([k,q])=>de[k]&&q).map(([k,q])=>de[k]+': '+signed(q));return (l.length?'\n'+l.join(' · '):'')+(v.completed.length?'\nFertig gebaut: '+v.completed.length:'')}
 function earnedAway(){unread.push(...newAwards());known=[...s.company.achievements];return unread.length?'\n'+(unread.length===1?'Neuer Erfolg: ':'Neue Erfolge: ')+unread.map(id=>m.AWARD[id]).join(', '):''}
 // ---- the dialog (a page in a preview has no confirm() of its own)
 let shown=false,welcome=false,next=null,quiet='dlgYes'       // quiet: the button that only closes the dialog; it gets the focus, and Escape presses it
 const focus=el=>el?.focus?.({preventScroll:true});let from=null
 function close(){$('dialog').hidden=true;$('app').inert=shown=welcome=false;closedAt=performance.now();settle();focus(from);if(next){const show=next;next=null;show()}}
 function dialog(title,text,o){window.efDialog=true      // (Android: the loading screen gives way to a question)
  const opened=performance.now();if(!shown)from=document.activeElement;shown=true;$('notice').hidden=true;set($('award'),'');set($('message'),'')       // a double tap must not answer what has only just appeared; an older message must not lie over it
  set($('dlgTitle'),title);set($('dlgText'),text)
  const code=$('dlgCode');code.hidden=o.code===undefined;code.value=o.code||'';code.readOnly=!!o.readOnly
  for(const [id,b] of [['dlgYes',o.yes],['dlgNo',o.no]]){$(id).hidden=!b;if(b){set($(id),b[0]);$(id).onclick=()=>{if(performance.now()-opened<600)return;if(!b[1]||b[1]()!==false)close()}}}
  quiet=o.no&&!o.no[1]?'dlgNo':'dlgYes';$('dialog').hidden=false;$('app').inert=true       // nothing behind the question can be reached, by keys neither: they go to the answer that changes nothing
  if(from!==document.body)focus($(quiet))       // had nothing the focus yet, a frame around the button would only puzzle on a phone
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
 let game=0       // counts the games shown here: a loaded or new one is not an upgrade of the one before
 function take(state,e){game++;told=null;wasEarly=false;settle();m.replace(state);one.drop();unread10=null;village.reset()
  if(e.raw){const got=one.load(e.raw);if(got.ok){if(land)land.show(one.country())}else unread10=e.raw}
  known=[...s.company.achievements];awards=[];unread=[];stage=s.company.stage;played=e.played;qty=e.qty;lastTick=Date.now();if(built)make(mode)}
 // a second window of the page is further: go on with its game instead of overwriting it
 function adopt(){
  const got=store.adopt();if(!got)return
  take(got.state,got.extra);offline();s.lastSeen=Date.now();say('Der Stand aus dem anderen Fenster wurde übernommen.');render()
 }
 function fresh(state,e,record){next=null;take(state,e);s.lastSeen=Date.now();blocked=false;verified=false
  const finish=()=>{saved=store.reset(s,extra());if(saved==='saved')savedAt=new Date();status();render()}
  if(one.ready()){finish();return}
  // a new game, or a code of an older version: its country first, then the village
  need(e.older?'adopt':'new',record===undefined?land.record():record,finish)
 }
 // the village part needs the country worked out by the picture (a few seconds, once): until then nothing runs and nothing is written
 function need(kind,record,then){
  loaded=false;found.clear();waiting10={kind,record,then};land.show(record);set($('loading'),'Deine Welt wird vorbereitet …');$('loading').hidden=false;tryStart()
 }
 function tryStart(){
  if(!waiting10||!pictured||starting)return
  const shownNow=JSON.stringify(shownRecord())===JSON.stringify(waiting10.record||null)
  if(!shownNow||land.busy())return
  starting=true
  setTimeout(async()=>{
   const {kind,record,then}=waiting10
   try{
    const region=await world10().regionOfLater(record?record.biome:'original')
    if(region.failed)throw new Error(region.failed)
    if(kind==='adopt'){const got=one.adopt({record,region,now:Date.now()});if(!got.ok)say('Dein altes Werk bleibt, wie es ist. Grundstücke ließen sich hier nicht zuordnen.',5200)}
    else{const p=EFTrade.profile(window.localStorage,'ef-alpha10-profile');one.start({record,region,first:p.options(region).first,now:Date.now()});p.created()}
    await settle10();waiting10=null;loaded=true;lastTick=Date.now();$('loading').hidden=true;if(one.steelworks())make(mode==='village'?'buy':mode);else{make('village');send();setTimeout(()=>{try{world10().goto('forestry')||world10().goto('farm')}catch(e){}},400)}then()
   }catch(e){window.efLoadError=true;waiting10=null;set($('loading'),'Die Welt ließ sich nicht vorbereiten: '+e.message)}
   starting=false
  },60)
 }
 let shownCountry=null
 const shownRecord=()=>shownCountry
 function start(r){
  if(r.state)take(r.state,r.extra)
  lastTick=Date.now();verified=!!r.fromStorage;blocked=r.kind==='blocked'
  if(blocked){
   dialog('Spielstand nicht lesbar','Dein alter Spielstand ist nicht lesbar. Er wurde nicht überschrieben. Hier ist sein Text.',{code:r.raw,readOnly:true,
    yes:['Neu anfangen',()=>{store.startNew();blocked=false;need('new',land.record(),()=>{save();render()})}],no:['Ohne Speichern']})
   status();return
  }
  if(!r.state)return olderGame()
  loaded=true
  if(unread10){
   blocked=true
   dialog('Dorf-Teil nicht lesbar','Geld, Stahl und Maschinen sind da. Dorf, Gebäude und Handel ließen sich nicht lesen. Der Spielstand wird nicht überschrieben, bis du „Neu anfangen“ wählst.',{yes:['Weiter']})
  }else if(!one.ready())return need('adopt',land.record(),()=>{save();status();render()})
  offline(r.kind==='recovered'?'Dein Spielstand wurde aus der Sicherungskopie geladen.':r.kind==='repaired'?'Ein beschädigter Wert im Spielstand wurde ersetzt. Das Original wurde aufbewahrt.':'')
  make(one.ready()&&!one.steelworks()?'village':mode);save();status()
 }
 // no save of this version yet: a game of Alpha 09 is taken along (its own save stays as it is), otherwise a new game begins
 function olderGame(){
  alphaStore(g,Saves,env,'ef-alpha').load(null,r=>{
   if(!r.state)return need('new',land.record(),()=>{save();status();render()})
   m.replace(r.state);known=[...s.company.achievements];stage=s.company.stage;played=r.extra.played;qty=r.extra.qty
   const before={money:s.money},got=g.applyOffline(s,Date.now())
   need('adopt',land.record(),()=>{save();status();render();dialog('Willkommen bei Alpha 10G','Dein Werk ist da, mit Geld, Stahl, Maschinen und Forschung. Neu dabei: dein Dorf mit Forst, Sägewerk und Steinbruch.'+(got.earned>=1?'\nIn der Zeit ohne dich: +'+fmt(Math.floor(got.earned))+' Geld.':''),{yes:['Weiter']})})
  })
 }
 // A message over the factory stays within the line of the goal (place): one that would reach into the picture is set in the small type of `news`.
 const high=()=>{const a=$('message').getBoundingClientRect?.(),b=$('goal').getBoundingClientRect?.();return !!(a&&b)&&a.top<b.top-.1}
 function say(v,ms=2600,cls=''){place();clearTimeout(timer);$('message').className=cls;set($('message'),v);if(!cls&&high())$('message').className='news';timer=setTimeout(()=>set($('message'),''),ms)}
 // ---- the building progression (ALPHA 08A): stages and parts come from world/progress.js, the same lists the picture draws. It follows the
 // number of machines of a building; speed upgrades do not change it.
 const LOOK=EFProgress,HOUSE={mine:'mine',smelter:'furnace',depot:'depot'},AT=['am Bergwerk','am Ofen','am Lager'];let told=null
 // The second line of a purchase message: the reached stage, or the new parts between two stages. Until the whole message fits into the line of the goal
 // (two lines of text below 700 pixels of height) the income gets its short form (`brief`), then names are left out from the end; the building stands in the first line and
 // need not be named again. Only the longest amounts need the form of the cards, "Mrd./s" for "Mrd. Geld/s". All names stand in the explanation of the card (explain). Buying on quickly at the same building keeps the news for as long as it would have stood there,
 // and never so short that the new first line cannot be read.
 function news(line,brief,i,from,to){
  const c=LOOK.change(HOUSE[m.ids[i]],from,to),t=performance.now()
  if(c)told={i,until:t+4500,head:c.milestone?'Ausbau: '+c.de:'Neu '+AT[i]+': ',list:(c.milestone?c.what.de:c.de).split(', '),big:c.milestone}
  if(!told||told.i!==i||t>=told.until||!told.list.length)return say(line)
  const {head,list,big}=told,left=n=>list.length-n,names=n=>list.slice(0,n).join(', '),texts=[]
  for(let n=Math.min(4,list.length);n;n--)for(const h of big?[head+' – ']:[head,'Neu: '])texts.push(h+names(n)+(!left(n)?'':big?' …':' und noch '+left(n)+(left(n)===1?' Teil':' Teile')))
  if(big)texts.push(head);else if(left(1))texts.push('Neu: '+names(1)+' …')
  told.end=Math.max(told.until,t+2600)
  const tight=brief.replace(/\. Geld\/s$/,'./s')
  for(const text of [line+'\n'+texts[0],...texts.map(x=>brief+'\n'+x),...texts.map(x=>tight+'\n'+x)]){say(text,told.end-t,'news');if(!high())break}
 }
 // ---- contracts
 // After a contract changes, other buttons stand where the finger just was: a double tap must not press those too.
 let settled=-1e9
 const settle=()=>{settled=performance.now()},early=()=>!loaded||performance.now()-settled<600
 function done(text,big){settle();say(text);render();if(big)flash($('contractView'),900);save()}
 for(const good of m.GOODS)for(const size of m.SIZES){
  const el=document.createElement('div');el.className='row'
  el.innerHTML='<div><b></b><div class="note"></div><div class="sub"></div></div><button class="can">Annehmen</button>'
  const [title,reward,usual,b]=el.querySelectorAll('b,.sub,.note,button'),row={good,size,title,reward,usual,b,offer:null};set(b,'Annehmen')
  $('offers-'+good).append(el);offers.push(row)
  b.onclick=()=>{
   if(early())return
   tick()
   if(m.accept(row.offer))done('Auftrag angenommen. Kein Zeitlimit.')
   else {say(s.contracts.active?'Es läuft schon ein Auftrag.':'Angebot hat sich geändert. Bitte noch einmal tippen.');render()}
  }
 }
 $('toResearch').onclick=()=>{tick();make('research')}
 $('deliver').onclick=()=>{
  if(early())return
  tick();const c=m.contract();if(!c)return
  const was=m.goods(c.good),n=was.free+was.held<1&&!c.covered?0:g.deliver(s)
  if(!(n>0)){say('Noch kein '+NAME[c.good]+' zum Liefern da.');return render()}
  if(g.contractDone(s))done('Alles geliefert! Hol dir deine Belohnung.',true)
  else {settle();say(fmt(m.goods(c.good).delivered-was.delivered)+' '+NAME[c.good]+' geliefert.');render();save()}
 }
 $('collect').onclick=()=>{
  if(early())return
  tick();const c=m.contract(),rank=m.rank().rank;if(!c||!g.completeContract(s))return
  const now=m.rank().rank
  done('Auftrag abgeschlossen: +'+fmt(c.reward)+' Geld, +'+points(c.points)+(now>rank?' · Rang '+now+' erreicht!':''),true)
 }
 for(const share of g.RESERVE_SHARES)$('reserve-'+share*100).onclick=()=>{if(early())return;tick();if(g.setReserve(s,share)){render();save()}}
 $('cancel').onclick=()=>{
  if(early())return
  const a=s.contracts.active;if(!a)return
  dialog('Auftrag abbrechen?','Alles Gelieferte und Reservierte kommt ins Lager zurück. Es kostet nichts, bringt aber auch keine Punkte.',
   {no:['Auftrag behalten'],yes:['Auftrag abbrechen',()=>{tick();if(s.contracts.active===a&&g.cancelContract(s))done('Auftrag abgebrochen. Du hast alles zurück.')}]})
 }
 function renderContracts(){
  const open=g.contractsOpen(s),c=m.contract(),r=m.rank()
  set($('rankTitle'),'Auftragsrang '+r.rank);set($('rankStep'),r.points+' / '+r.next+' Punkte');$('rankBar').value=r.points/r.next
  set($('rankHint'),'Dein Rang: +'+Math.round(r.bonus*100)+' % Belohnung (höchstens '+Math.round(g.CONTRACTS.maxRankBonus*100)+' %) · '+fmt(s.contracts.completed)+' abgeschlossen')
  $('cLocked').hidden=open;$('cOffers').hidden=!open||!!c;$('cActive').hidden=!c
  if(open&&!c)for(const row of offers){
   const o=row.offer=m.offer(row.good,row.size)
   set(row.title,SIZE[row.size]+' · '+fmt(o.need)+' '+NAME[row.good])
   set(row.reward,'Belohnung '+fmt(o.reward)+' Geld · '+points(o.points))
   set(row.usual,(row.good==='ore'?'Als Stahl verkauft: ':'Normal verkauft: ')+fmt(o.usual)+' Geld')
  }
  if(!c)return
  const parts=m.goods(c.good),pay=m.income(),good=NAME[c.good],ore=c.good==='ore',any=parts.free+parts.held>=1
  set($('cTitle'),SIZE[c.size]+' · '+fmt(c.need)+' '+good);set($('cState'),c.done?'Fertig':c.covered?'Bereit zum Liefern':'Läuft')
  const percent=c.done?100:Math.min(99,Math.floor(100*c.delivered/c.need));$('cBar').value=percent
  set($('cNeed'),fmt(c.need));set($('cDelivered'),fmt(parts.delivered));set($('cLeft'),fmt(c.need-parts.delivered));set($('cHeld'),fmt(parts.held));set($('cFree'),fmt(parts.free));set($('cPoints'),String(c.points))
  set($('cReward'),fmt(c.reward)+' Geld')
  $('deliver').hidden=c.done;$('collect').hidden=!c.done;$('reserveArea').hidden=c.done;$('cancel').hidden=c.done
  $('deliver').className='wide '+(any||c.covered?'can':'poor')
  set($('deliver'),c.covered?'Alles Nötige liefern':any?'Vorhandenes liefern':'Noch nichts zum Liefern da')
  set($('collect'),'Belohnung abholen: +'+fmt(c.reward)+' Geld')
  for(const share of g.RESERVE_SHARES)$('reserve-'+share*100).setAttribute('aria-pressed',String(share===c.reserve))
  set($('cReserveText'),c.reserve===0?(ore?'Reserviertes Erz wird nicht geschmolzen.':'Reservierter Stahl wird nicht verkauft.')+' So wird der Auftrag schneller voll, du verdienst bis dahin aber weniger.'
   :c.covered&&c.held>=c.left?'Es ist genug reserviert. Alles Weitere wird normal verarbeitet und verkauft.'
   :(c.reserve===1?'Der Vorrat und '+(ore?'alles neue ':'aller neue '):'Der Vorrat und die Hälfte vom neuen ')+good+(ore?' werden nicht geschmolzen,':' werden nicht verkauft,')+' sondern für den Auftrag zurückgelegt.'+(some(pay.held)?' Das kostet gerade '+amount(pay.held)+' Geld/s.':' Dein Einkommen ist gerade unverändert.'))
 }
 // ---- the company: stages and achievements as GameCore grants them
 let known=[...s.company.achievements],awards=[],awardsUntil=0,stage=s.company.stage,noticeAt=0
 const newAwards=()=>s.company.achievements.filter(id=>!known.includes(id)),rowsOf={}
 // big numbers short, and never rounded up to a goal that is not reached yet
 const big=n=>{const [d,u]=n>=1e15?[1,'']:n>=1e12?[1e12,'\u00a0Bio.']:n>=1e9?[1e9,'\u00a0Mrd.']:n>=1e6?[1e6,'\u00a0Mio.']:[1,''];return fmt(n>=100&&d===1?Math.floor(n):Math.floor(n/d*100+1e-6)/100)+u}
 const amount=v=>v<1e6?fmt(v):big(v),some=v=>amount(Math.abs(v))!=='0'       // some: as much as the shown figures can tell
 const ABOUT=['Der Anfang: ein paar Maschinen und viel vor dir.','Dein Betrieb läuft und ist fest im Geschäft.','Du produzierst im großen Stil.','Kaum jemand macht so viel Stahl wie du.']
 const GROUP={finance:'Finanzen',production:'Produktion',research:'Forschung',contracts:'Aufträge'}
 const ASK={earned:n=>'Insgesamt '+n+' Geld verdienen',machines:n=>'Zusammen '+n+' Maschinen besitzen',flow:n=>n+' Stahl/s auf Dauer schaffen',steelMade:n=>n+' Stahl herstellen',research:n=>n==='1'?'Das Forschungslabor erforschen':n+' Forschungen abschließen',contracts:n=>n==='1'?'Einen Auftrag abschließen':n+' Aufträge abschließen',rank:n=>'Auftragsrang '+n+' erreichen'}
 const NEED={
  earned:n=>['Insgesamt verdientes Geld','Alles je verdiente Geld, auch schon ausgegebenes. Jetzt auf dem Konto: '+big(s.money)+' Geld.'],
  each:n=>[m.names[m.ids.indexOf(n.id)]+' · Stück',n.id===m.ids[0]?'Jede Maschinenart braucht '+n.goal+' Stück. Zusammen hast du '+fmt(g.measure(s,'machines'))+', das zählt hier nicht.':''],
  flow:n=>['Stahl/s auf Dauer','So viel schafft die langsamste Maschinenart'+(m.slowest()?' (jetzt: '+m.slowest()+')':'')+'. Vorräte und Reservierungen ändern daran nichts.'],
  research:n=>['Abgeschlossene Forschungen','Nur fertige zählen. Verfügbar, aber noch nicht erforscht: '+m.nextTech().length+'.']}
 function goalRow(parent){
  const el=document.createElement('div');el.className='need'
  el.innerHTML='<div class="line"><b></b><span class="count"></span></div><progress max="1"></progress><small class="sub"></small>'
  const [title,count,bar,note]=el.querySelectorAll('b,.count,progress,.sub');parent.append(el)
  return (name,state,part,text,done)=>{set(title,name);set(count,state);bar.value=part;bar.setAttribute('aria-label',name);set(note,text);el.className='need'+(done?' done':'')}
 }
 function renderCompany(){
  const c=s.company,needs=m.needs(),ready=needs?needs.filter(n=>n.done).length:0
  set($('stageStep'),'Stufe '+(c.stage+1)+' von '+m.STAGE.length);$('stageBar').value=needs?ready/needs.length:1
  set($('companyName'),m.STAGE[c.stage]+' ('+g.COMPANY[c.stage].id+')');set($('companyAbout'),ABOUT[c.stage])
  if(rowsOf.stage!==c.stage){
   rowsOf.stage=c.stage;$('stages').replaceChildren();$('needs').replaceChildren()
   m.STAGE.forEach((name,i)=>{const el=document.createElement('li');el.className=i<c.stage?'past':i===c.stage?'now':'';set(el,g.COMPANY[i].id+' · '+name+' · '+(i<c.stage?'✓ erreicht':i===c.stage?'jetzt':'offen'));$('stages').append(el)})
   rowsOf.needs=(needs||[]).map(()=>goalRow($('needs')))
  }
  const left=g.ACHIEVEMENTS.length-c.achievements.length
  set($('nextTitle'),needs?'Nächste Stufe: '+m.STAGE[c.stage+1]:'✓ Höchste Stufe erreicht')
  set($('nextText'),needs?ready+' von '+needs.length+' Bedingungen erfüllt. Die Reihenfolge ist egal.':'Du hast alle vier Stufen geschafft. '+(left?'Noch offen: '+left+(left===1?' Erfolg':' Erfolge')+' und freiwillige Aufträge.':'Auch alle Erfolge sind geschafft. Freiwillige Aufträge gibt es weiter.'))
  ;(needs||[]).forEach((n,i)=>{const [name,text]=NEED[n.measure](n);rowsOf.needs[i](name,(n.done?'✓ ':'')+big(n.now)+' / '+big(n.goal),Math.min(1,n.now/n.goal),text,n.done)})
  set($('achCount'),'Erfolge: '+c.achievements.length+' von '+g.ACHIEVEMENTS.length)
  for(const group of Object.keys(GROUP)){
   const mine=g.ACHIEVEMENTS.filter(a=>a.group===group),has=a=>c.achievements.includes(a.id)
   rowsOf[group]??=mine.map(()=>goalRow($('ach-'+group)))
   set($('sum-'+group),GROUP[group]+' · '+mine.filter(has).length+' von '+mine.length)
   mine.forEach((a,i)=>{const now=g.measure(s,a.measure),done=has(a);rowsOf[group][i](m.AWARD[a.id],done?'✓ erreicht':'offen · '+big(now)+' / '+big(a.goal),done?1:Math.min(1,now/a.goal),ASK[a.measure](big(a.goal)),done)})
  }
 }
 // Announces what is new. Nothing of it comes while a dialog is open or while the message about a conversion stands there (it would cover the building), and a loaded game starts with everything it already has.
 function feedback(){
  if(!loaded)return
  const c=s.company,got=newAwards(),t=performance.now(),after=told?told.end:0,risen=c.stage>stage
  if(!shown){
   if(t>=awardsUntil)awards=[]
   if(got.length){awards.push(...got);known=[...c.achievements];awardsUntil=Math.max(t,after)+5000}
   set($('award'),!awards.length||t<after?'':(awards.length===1?'Erfolg: ':awards.length+' Erfolge: ')+awards.slice(0,3).map(id=>m.AWARD[id]).join(', ')+(awards.length>3?' und '+(awards.length-3)+' weitere':''))
   const open=c.seen<c.stage&&(t>=after||!$('notice').hidden)
   if(open){if($('notice').hidden)noticeAt=t;set($('noticeTitle'),'Neue Firmenstufe: '+m.STAGE[c.stage])}
   $('notice').hidden=!open
  }
  stage=c.stage;if(risen||got.length&&!shown)save()
 }
 const seen=go=>()=>{if(shown||performance.now()-noticeAt<600)return;closedAt=performance.now();settle();tick();g.stageSeen(s);if(go)make('company');else render();save()}
 // the second tap of a double tap must not press what lay under the message
 let closedAt=-1e9
 document.addEventListener('click',e=>{if(performance.now()-closedAt<600){e.stopPropagation();e.preventDefault()}},true)
 $('noticeOk').onclick=seen(false);$('noticeGo').onclick=seen(true)
 // ---- the frame: which section is open. The factory stays where it is; the other sections lie over it and its picture rests meanwhile.
 const SHOP=['buy','upgrade'],WORLD=['buy','upgrade','village'],SECTION={research:'researchView',contracts:'contractView',company:'companyView',settings:'settingsView'}
 let shop='buy',large=false
 function make(view){
  if(large)setLarge(false)
  if(view!==mode)$('panel').scrollTop=0
  mode=view;const inShop=SHOP.includes(view);if(inShop)shop=view
  $('panel').hidden=WORLD.includes(view);$('factoryView').inert=!WORLD.includes(view);$('choose').hidden=$('cards').hidden=view==='village';$('village').hidden=$('vnav').hidden=view!=='village';$('villageTab').setAttribute('aria-pressed',String(view==='village'));for(const k in SECTION)$(SECTION[k]).hidden=k!==view
  if(view==='contracts')settle()
  for(const key of SHOP)$(key).setAttribute('aria-pressed',String(key===shop))
  for(const key of ['factory','research','contracts','company','settings'])$(key).setAttribute('aria-pressed',String(key==='factory'?inShop:key===view))
  if(view==='village')village.reset()
  for(const r of rows)r.held=false
  place();render()
 }
 // messages stand in the line of the goal, never over prices and never over the picture (say, news); in the other sections above the navigation
 function place(){const r=$('goal').getBoundingClientRect?.();document.documentElement.style.setProperty('--toast',(r&&WORLD.includes(mode)&&!large?Math.min(innerHeight-60,Math.max(8,Math.floor(innerHeight-r.bottom)+3)):66)+'px')}       // in full screen style.css keeps them beside the buttons of the picture
 let explored=false,watchers=[]
 // The back gesture of the phone does what Escape does instead of leaving the game. The browser asks the window that has the focus, so the page
 // and the picture in it each hold one watcher while exploring. Where there is no CloseWatcher everything stays as it was.
 function watch(on){
  for(const w of watchers)w.destroy();watchers=[]
  if(on)for(const win of [()=>window,()=>$('world').contentWindow])try{const C=win().CloseWatcher;if(C){const w=new C();watchers.push(w);w.onclose=()=>{watch(false);escape();if(large)watch(true)}}}catch(e){}
 }
 function setLarge(on){
  large=on;document.body.classList.toggle('large',on);for(const id of ['top','goal','choose','cards','village','nav'])$(id).inert=on
  $('large').setAttribute('aria-pressed',String(on))
  $('large').setAttribute('aria-label',on?'Vollbild schließen':'Umgebung im Vollbild erkunden');$('large').innerHTML=on?alphaIcons.close:alphaIcons.full;place();send()
  watch(on);focus($(on?'world':'large'))       // the arrow keys move the picture at once
  if(on&&!explored){explored=true;say('Umsehen: mit einem Finger ziehen.')}
 }
 $('large').onclick=()=>{closedAt=performance.now();setLarge(!large)}       // the second tap of a double tap must not press what lies there now
 const escape=()=>{if(shown)$(quiet).onclick();else if(large)setLarge(false)}
 addEventListener('keydown',e=>{if(e.key==='Escape'){if(large)e.preventDefault();escape()}})       // prevented: one press must not reach the watcher as well
 addEventListener('resize',place);addEventListener('scroll',place)
 // ---- light: day or night of the interface follows the daylight the factory picture reports, unless the player has chosen one
 const LIGHT='ef-alpha-theme',hour=new Date().getHours()+new Date().getMinutes()/60
 let light='auto',dusk=hour>=20.8||hour<5.9
 try{const v=window.localStorage.getItem(LIGHT);if(['day','night'].includes(v))light=v}catch(e){}
 function paint(){
  const night=light==='night'||light==='auto'&&dusk
  document.documentElement.dataset.theme=night?'night':'day'
  for(const k of ['auto','day','night'])$('theme-'+k).setAttribute('aria-pressed',String(k===light))
  set($('themeText'),'Jetzt: '+(night?'Nacht':'Tag'))
 }
 for(const k of ['auto','day','night'])$('theme-'+k).onclick=()=>{light=k;try{window.localStorage.setItem(LIGHT,k)}catch(e){}paint();send()}
 // ---- two framings of the factory: B, the standard, shows more country, A shows the buildings larger. Kept beside the theme, never in the save.
 const FRAME='ef-alpha-frame';let framing='B'       // a choice made before stays
 try{const v=window.localStorage.getItem(FRAME);if(['A','B'].includes(v))framing=v}catch(e){}
 const frames=()=>{for(const k of ['A','B'])$('frame-'+k).setAttribute('aria-pressed',String(k===framing))}
 for(const k of ['A','B'])$('frame-'+k).onclick=()=>{framing=k;try{window.localStorage.setItem(FRAME,k)}catch(e){}frames();send()}
 frames()
 // ---- the landscape for trying out (testland.js)
 const land=alphaLand.connect({$,set,say,send:()=>send(),open:()=>{tick();make(one.ready()&&!one.steelworks()?'village':shop)},
  world:record=>dialog('Neue Welt beginnen?','Dein jetziger Spielstand in dieser Testversion wird ersetzt. Sichere ihn vorher als Code, wenn du ihn behalten willst.',{no:['Abbrechen'],yes:['Neu beginnen',()=>{fresh(g.newState(Date.now()),{played:0,qty:1},record);say('Neue Welt.')}]})})
 const village=alphaVillage({$,game:one,say:v=>say(v),dialog,save:()=>save(),spot:type=>{const q=ask(type,one.items(spot));return found.has(q.k)?Promise.resolve(found.get(q.k)):q.later()},refresh:()=>render(),
  map:()=>world10().areasLater(one.parcels()),
  show:key=>{send();setTimeout(()=>{try{const w=world10(),a=/^area:g:(-?\d+):(-?\d+)$/.exec(key);if(a)w.look([(+a[1]+.5)*EF10_AREA,(+a[2]+.5)*EF10_AREA]);else w.goto(key)}catch(e){}},120)},lib:{Clock:EF11Clock,Calendar:EFIdCalendar,Text:EFSetText,Progression:EFEcoProgression,Insight:EFEcoInsight,Content:EFSetContent,Land:EFSetLand}})       // the button that was pressed is hidden now: the focus goes to the section that is shown
 // never the counts of a game that is not loaded yet
 function send(){
  if(!loaded&&!waiting10)return
  const open=!one.ready()||one.steelworks();unsure=false
  const items=one.ready()?one.items(spot):[],whole=!asking&&!unsure      // every building has its place
  const sky=one.ready()?(c=>({h:c.hour,d:c.sun}))(one.calendar()):undefined
  // Android: the village as it stands, for the very first picture of the world (no stock, money or places to choose)
  const known=one.ready()&&one.knownAreas()||undefined      // ALPHA 12 I6: the fog lies over the other areas
  if(loaded&&!waiting10&&!pictured&&whole&&items.length)window.efStartup={record:land.record(),items,light,locked:!open,known,veil:land.message().efVeil}
  $('world').contentWindow?.postMessage({...land.message(),efPlaying:loaded&&!waiting10&&whole,      // the loading screen stays until the village is complete
    efKnown:known,efClock:sky,efSpeed:open?m.speed():0,efGrowth:m.growth(),efGame:game,efTheme:light,efLarge:large,efFrame:framing,efPause:!WORLD.includes(mode)||!!waiting10,efLocked:!open,efItems:asking?undefined:items},'*')      // not while places are still looked for: the ground is drawn once for all
 }
 // ---- ALPHA 11D.1: the button beside the goal. '@name' opens a section, everything else is a button of the village
 const ACTION={buy:'Kaufen',research:'Forschung',company:'Firma'}
 function aim(n){
  if(n<=3)return'@buy'
  if(n<=5)return'@research'
  const open=(m.needs()||[]).find(x=>!x.done)
  return!open||open.measure==='earned'?'@company':open.measure==='research'?'@research':'@buy'
 }
 function goTo(act,label){const b=$('goalGo');if(act==='@'+mode)act='';b.hidden=!act;if(b.dataset)b.dataset.act=act;set(b,act?label:'')}
 // ---- machines and research
 // The offer of a button is fixed when it is shown; pressing books exactly that or nothing.
 function press(row,view){
  if(!loaded)return
  const {id,i}=row,q=row.quote;row.held=false
  tick();const before=m.steady(),had=s.machines[id]?.count,n=q&&q.mode===view?m.commit(q):0
  if(n){
   const what=view==='research'?m.tech[i]+(id==='R00'?' · Aufträge geöffnet':''):view==='buy'?'+'+n+' '+short[i]:short[i]+' Tempo ×'+amount(2**s.machines[id].level)
   const line=what+' · '+(m.steady()===before?'Geld/s gleich':fmt(before)+' → '+fmt(m.steady())+' Geld/s dauerhaft')
   if(view==='buy'){const [flow,unit]=change(before,m.steady());news(line,what+' · '+(m.steady()===before?'Geld/s gleich':flow+' '+unit+'Geld/s'),i,had,had+n)}else say(line)
   flash(row.el,700);save()
  }
  else if(view==='research'&&g.researchStatus(s,id)==='locked')say('Voraussetzung fehlt. '+row.line.textContent)
  else if(q&&s.money<q.cost)say('Es fehlen '+spoken(Math.ceil(q.cost-s.money))+' Geld'+(q.n>1?' für '+q.n+(view==='buy'?' Stück':' Stufen'):'')+'.')
  else say('Angebot hat sich geändert. Bitte noch einmal tippen.')
  render()
 }
 function entry(parent,cls,html,parts,data,view){
  const el=document.createElement('div');el.className=cls;el.innerHTML=html
  const found=el.querySelectorAll(parts.map(p=>p[1]).join(',')),row={...data,el,quote:null,held:false};parts.forEach((p,k)=>{row[p[0]]=found[k]});parent.append(el)
  const b=row.b;b.onclick=()=>press(row,view())
  // while a finger is on the button its offer stands still
  b.onpointerdown=()=>{row.held=true};b.onpointercancel=b.onpointerleave=()=>{row.held=false}
  return row
 }
 const cards=m.ids.map((id,i)=>entry($('cards'),'unit','<span class="head" aria-hidden="true"><i class="icon"></i><span class="stage"><small class="step"></small><span class="pips"></span><small class="soon"></small></span></span><span class="brake" hidden>Engpass</span><b></b><span class="own"></span><span class="flow"></span><span class="what"></span><span class="gain"></span><button><span class="n"></span><span class="cost"></span></button>',
  [['icon','.icon'],['step','.step'],['pips','.pips'],['soon','.soon'],['brake','.brake'],['title','b'],['own','.own'],['flow','.flow'],['what','.what'],['gain','.gain'],['b','button'],['n','.n'],['cost','.cost']],{id,i},()=>shop))
 // The upper part of a card explains the stage of the building; what stands there in short form is its label in full.
 for(const row of cards){const b=row.look=document.createElement('button');b.className='look';b.onclick=()=>{if(loaded)explain(row)};row.el.append(b)}
 const later=x=>'ab '+fmt(x.count)+' Maschinen: '+x.de
 function explain(row){
  const id=HOUSE[row.id],n=s.machines[row.id].count,k=LOOK.stage(n),x=LOOK.next(id,n),now=LOOK.STAGES[id][k],goal=LOOK.MILESTONES[k+1]
  const since=LOOK.active(id,n).filter(p=>p.from>LOOK.MILESTONES[k]).map(p=>p.de).join(', ')       // the small steps since the stage was reached: a message may have shortened them
  dialog(m.names[row.i]+' · Ausbau\u00a0'+(k+1)+'\u00a0von\u00a05',['Jetzt: '+now.de+'\n'+now.what.de+'.'+(since?'\nSeitdem dazu: '+since+'.':''),!x?'Dieses Gebäude ist vollständig ausgebaut.':(x.milestone?'Nächste Stufe ':'Als Nächstes neu ')+later(x)+'.'+(x.milestone?'':goal?'\nNächste Stufe '+later({count:goal,de:LOOK.STAGES[id][k+1].de})+'.':''),
   'Der Ausbau kommt von selbst mit der Zahl der Maschinen. Am Einkommen ändert er nichts.'].join('\n\n'),{yes:['Weiter']})
 }
 // written only when the count has changed: the cards are refreshed four times a second
 function renderLook(row,count){
  if(row.shown===count)return;row.shown=count
  const id=HOUSE[row.id],k=LOOK.stage(count),x=LOOK.next(id,count)
  if(row.k!==k){row.k=k;row.icon.innerHTML=alphaIcons[row.id][k];row.pips.innerHTML='<i class="on"></i>'.repeat(k+1)+'<i></i>'.repeat(4-k);set(row.step,'Ausbau '+(k+1)+'/5')}
  set(row.soon,x?'neu ab '+fmt(x.count):'ausgebaut')
  row.look.setAttribute('aria-label',m.names[row.i]+' · Ausbau '+(k+1)+' von 5: '+LOOK.STAGES[id][k].de+(x?' · neu '+later(x):' · vollständig ausgebaut')+' · erklären')
 }
 const techs=g.RESEARCH_IDS.map((id,i)=>entry($('techs'),'row','<div><b></b><div class="sub"></div><div class="note"></div></div><button></button>',[['title','b'],['sub','.sub'],['line','.note'],['b','button']],{id,i},()=>'research'))
 const rows=[...cards,...techs]
 // two amounts in one unit, small enough for the column, each with two or three true digits and never alike when they differ
 const plain=(n,d)=>n.toLocaleString('de-DE',{maximumFractionDigits:d}),UNITS=[[1,''],[1e3,'Tsd. '],[1e6,'Mio. '],[1e9,'Mrd. '],[1e12,'Bio. ']]
 function change(a,b){
  const top=Math.max(a,b),[d,u]=UNITS.find(x=>top/x[0]<1e5)||UNITS[4],digits=x=>x>=100?0:x>=10?1:x>=.1||!x?2:Math.ceil(-Math.log10(x))+1
  let more=0,x,y;do{x=plain(a/d,digits(a/d)+more);y=plain(b/d,digits(b/d)+more)}while(x===y&&a!==b&&++more<7)
  return [x+' → '+y,u]
 }
 const gain=n=>n<1e-9?'+0 Geld/s':'+'+(n<1e6?plain(n,n<100?2:n<1e4?1:0)+' Geld/s':plain(n/(n>=1e9?1e9:1e6),2)+(n>=1e9?' Mrd./s':' Mio./s'))
 const price=n=>n<1e9||n>=1e15?fmt(n):n>=1e12?plain(Math.ceil(n/1e10)/100,2)+'\u00a0Bio.':plain(Math.ceil(n/1e7)/100,2)+'\u00a0Mrd.'       // rounded up: never looks cheaper than it is
 const spoken=n=>n>=1e15?'über 1.000\u00a0Bio.':price(n)       // in a sentence never as 1.15e+15
 function renderCard(row,base,slow){
  const {id,i,b}=row,q=qty==='max'&&!m.plan(shop,id,'max').n?1:qty,p=m.plan(shop,id,q),count=s.machines[id].count,buy=shop==='buy'
  renderLook(row,count);row.soon.style.visibility=buy?'':'hidden'       // beside a speed it would read as a speed to reach
  row.quote=m.quote(shop,id,qty)
  const [flow,unit]=change(g.rate(s,id),p.rate),plus=Math.max(0,p.after-base),better=gain(plus),n=row.quote.n
  set(row.title,m.names[i]==='Verkaufslager'?'Lager':m.names[i]);set(row.own,buy?fmt(count)+(count===1?' Maschine':' Maschinen'):'Tempo ×'+amount(2**s.machines[id].level))
  set(row.flow,flow);row.flow.className='flow'+(flow.length>12?' long':'');set(row.what,unit+['Erz/s','Stahl/s','Verkauf/s'][i])
  set(row.gain,better);row.gain.className='gain'+(plus<1e-9?' none':better.length>12?' long':'')
  row.brake.hidden=!slow.includes(id)
  const cost=price(row.quote.cost);set(row.n,'+'+n+(buy?'':n===1?' Stufe':' Stufen'));set(row.cost,cost)
  b.disabled=!loaded;b.className=(m.plan(shop,id,qty).ok?'can':'poor')+(cost.length>8?' long':'')
  b.setAttribute('aria-label',m.names[i]+' · +'+n+(buy?'':n===1?' Stufe':' Stufen')+' · '+spoken(row.quote.cost)+' Geld · '+better+(b.className.startsWith('can')?'':' · zu wenig Geld'))
 }
 function renderTech(row,base){
  const {id,i,b}=row,t=g.RESEARCH[id],d=g.researchStatus(s,id),p=m.plan('research',id,1),next=p.after
  row.quote=m.quote('research',id,1)
  const effect=t.speed?Object.keys(t.speed).length===3?'Alle Maschinen':m.names[m.ids.indexOf(Object.keys(t.speed)[0])]:''
  set(row.title,m.tech[i]);set(row.sub,[effect?effect+' +'+Math.round((Object.values(t.speed)[0]-1)*100)+' %':'',t.steelBonus?'+'+t.steelBonus+' Geld pro Stahl':'',t.offlineHours?'Offline-Limit '+t.offlineHours+' h':''].filter(Boolean).join(' · '))
  set(row.line,d==='done'?'Erforscht':d==='locked'?'Braucht '+t.requires.filter(x=>!s.research.includes(x)).map(x=>m.tech[g.RESEARCH_IDS.indexOf(x)]).join(', '):id==='R00'?'Öffnet Aufträge und drei Technologien':next===base?'Kapazität steigt · Geld/s gleich':fmt(base)+' → '+fmt(next)+' Geld/s')
  b.disabled=!loaded||d==='done';b.className=d==='done'?'done':d==='locked'?'lock':p.ok?'can':'poor'
  set(b,d==='done'?'✓':fmt(p.cost)+' Geld');b.setAttribute('aria-label',m.tech[i]+' · '+(d==='done'?'erforscht':(d==='locked'?'gesperrt · ':'')+b.textContent+(b.className==='poor'?' · zu wenig Geld':'')))
 }
 function render(){
  const base=m.steady(),[n,obj,p,h,stepText]=m.goal(),sec=Math.floor(played)
  // stock in the top line: at most three or four digits and a unit, so that all of it fits beside each other on the narrowest screen
  const stock=v=>{if(v<1e5||v>=1e15)return fmt(Math.floor(v));const [d,u]=[...UNITS].reverse().find(x=>v>=x[0]);return fmt(v/d<10?Math.floor(v/d*10)/10:Math.floor(v/d))+'\u00a0'+u.trim()}
  set($('cash'),s.money<1e6?fmt(Math.floor(s.money))+' Geld':big(s.money));set($('rate'),'+'+amount(base)+' Geld/s')
  // the overview counts what lies in the open contract too; the line above the picture says where it is
  for(const good of m.GOODS)set($(good),stock(m.goods(good).total))
  const c=m.contract(),pay=m.income(),parts=c&&m.goods(c.good)
  // first the lasting income; what comes in at this moment stands below it only while it differs, with the reason
  const apart=some(pay.now-pay.steady)&&amount(pay.now)!==amount(pay.steady);set($('rateNow'),apart?'jetzt '+amount(pay.now)+(pay.now<pay.steady?' (Auftrag)':' (Vorrat)'):'')
  $('income').setAttribute('aria-label',$('cash').textContent+' · dauerhaft '+$('rate').textContent+(apart?' · '+$('rateNow').textContent:'')+' · Einkommen erklären')
  $('assigned').hidden=!c
  set($('assigned'),!c?'':NAME[c.good]+': '+stock(parts.free)+' frei · '+stock(parts.held)+' reserviert · '+stock(parts.delivered)+' geliefert'+
   (c.reserve?'\n'+c.reserve*100+' % reserviert: '+(some(pay.held)?'kostet gerade '+amount(pay.held)+' Geld/s':'Einkommen gerade unverändert'):''))
  set($('contractsMark'),!c?'':c.done?'fertig':Math.min(99,Math.floor(100*c.delivered/c.need))+' %')
  set($('objective'),obj);stepNow=stepText||'';set($('step'),(stepText||n+' / 5').replace(' erfüllt',''));$('progress').value=p;set($('hint'),h);guided=n>5
  let act=aim(n),label=ACTION[act.slice(1)]||''       // what the button beside the goal does, after the works is open
  for(const k of [1,10,'max'])$('qty-'+k).setAttribute('aria-pressed',String(k===qty))
  const early=one.ready()&&!one.steelworks();document.body.classList.toggle('early',early)
  if(wasEarly&&one.ready()&&!early)dialog('Das Eisenwerk läuft!','Bergwerk, Ofen und Lager sind wieder offen. Unter „Fabrik“ baust du sie aus.',{yes:['Ansehen',()=>{make('buy')}],no:['Später']})
  wasEarly=early
  if(early&&(SHOP.includes(mode)||['research','contracts','company'].includes(mode)))return make('village')
  if(one.ready()&&early){const next=village.goal();set($('objective'),next.title);set($('hint'),next.text);set($('step'),'');stepNow='';$('progress').value=next.p;guided=false;act=next.act;label=next.label
   const have=one.view().res;set($('mLogs'),stock(have.logs?have.logs.stock:0));set($('mWood'),stock(have.wood?have.wood.stock:0))}
  goTo(act,label)
  if(mode==='village')village.render()
  else if(SHOP.includes(mode)){const slow=g.bottleneck(s);for(const row of cards)if(!row.held)renderCard(row,base,slow)}
  else if(mode==='research'){for(const row of techs)if(!row.held)renderTech(row,base)}
  else if(mode==='contracts')renderContracts()
  else if(mode==='company')renderCompany()
  else {
   set($('time'),Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s')
   land.render();set($('status'),'Dauerhaft '+fmt(base)+' Geld/s · '+(ready?'Laststufe '+(m.speed()+1)+'/4':'Anlage wird geladen …'))
  }
  send();feedback()
 }
 let guided=false,stepNow='',gearAt=-1e9
 for(const [id,icon] of [['iOre','ore'],['iSteel','steel'],['iCoin','coin'],['iMore','more'],['large','full'],['settings','settings'],['iLock','research']])$(id).innerHTML=alphaIcons[icon]
 for(const k of ['factory','research','contracts','company']){const i=$(k).querySelector?.('i');if(i)i.innerHTML=alphaIcons[k]}
 for(const v of ['buy','upgrade','research','contracts','company'])$(v).onclick=()=>{tick();make(v)}
 $('factory').onclick=()=>{tick();make(shop)}
 $('villageTab').onclick=()=>{tick();make('village')}
 $('settingsBack').onclick=()=>{tick();make('village')}
 $('goalGo').onclick=()=>{const act=loaded&&$('goalGo').dataset.act;if(!act)return;tick();if(act[0]==='@')make(act.slice(1));else{if(mode!=='village')make('village');village.press(act)}}
 $('settings').onclick=()=>{if(performance.now()-gearAt<400)return;gearAt=performance.now();tick();make(mode==='settings'?shop:'settings')}
 $('income').onclick=()=>{if(!loaded)return;if(one.ready()&&!one.steelworks())return dialog('Geld im Dorf','Was übrig ist, wird verkauft. Unter „Handel“ kaufst du, was fehlt.',{yes:['Verstanden']});const i=m.income(),line=(t,v,sign='+')=>t+': '+sign+amount(v)+'\u00a0Geld/s'
  dialog('Dein Einkommen',[line('Dauerhaft aus der Produktion',i.steady),some(i.stock)?line('Dazu gerade aus dem Vorrat',i.stock)+' – nur bis er verkauft ist':'',some(i.held)?line('Für den Auftrag zurückgelegt',i.held,'−')+' – nur bis genug reserviert ist':'',some(i.stock)||some(i.held)?line('Jetzt zusammen',i.now):'Mehr kommt gerade nicht dazu.','','Die grünen Zahlen auf den Karten zeigen immer den dauerhaften Gewinn: ohne Vorrat und ohne Auftrag.'].filter((t,k)=>t||k===4).join('\n'),{yes:['Verstanden']})}
 $('goal').onclick=()=>{if(loaded)dialog($('objective').textContent,$('hint').textContent+(stepNow?'\n'+stepNow+'.':'')+(one.ready()&&!one.steelworks()?'\n\nDein Weg zum Stahl: Sägewerk → Holzbrücke → Steinbruch → Steinstraße → Eisenbergwerk':''),{yes:['Weiter'],...(guided?{no:['Zur Firma',()=>{tick();make('company')}]}:{})})}
 for(const k of [1,10,'max'])$('qty-'+k).onclick=()=>{tick();qty=k;render();save()}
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
   fresh(got.state,{...got.extra,older:!got.extra.raw});say('Stand geladen.')       // a code gives no offline production: it counts from now
  }]})
 }
 $('reset').onclick=()=>{
  if(!loaded)return
  dialog('Wirklich neu anfangen?','Dein ganzer Fortschritt in dieser Testversion wird gelöscht. Das lässt sich nicht rückgängig machen. Dein Android-Spiel bleibt unberührt.',
   {no:['Abbrechen'],yes:['Alles löschen',()=>{mode='village';fresh(g.newState(Date.now()),{played:0,qty:1});say('Neues Spiel.')}]})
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
 addEventListener('message',e=>{
  const d=e.data;if(e.source!==$('world').contentWindow||!d)return
  if(d.efEscape)return escape()
  if(d.efPick){if(one.ready()){make('village');village.pick(d.efPick)}return}
  if(!d.efReady)return
  if(d.efPresented&&loaded)window.efPresented=true
  if(!ready)setTimeout(()=>{if(!land.busy()&&!waiting10)$('loading').hidden=true},180)       // the first picture seen already has the right light
  if(!ready)try{$('world').contentWindow.addEventListener('keydown',e=>{if(e.key==='Escape')e.preventDefault()})}catch(e){}       // the picture reports the key itself
  ready=true;pictured=true;if(d.efShown!==undefined)shownCountry=d.efShown;land.answer(d.efLand,d.efLod);tryStart()
  if(d.efDay>.55&&dusk||d.efDay<.45&&!dusk){dusk=!dusk;paint()}
 })
 $('villageTab').querySelector('i').innerHTML=alphaIcons.company
 built=true;paint();make('buy');setInterval(()=>{if(!document.hidden){tick();render()}},250)
 setInterval(()=>{if(!document.hidden)save()},5000)
 // inside a Claude page a new version reloads it: hand the running game over (the same way 8.1 does)
 const hot=window.claude&&window.claude.hot
 if(hot&&hot.snapshot)hot.snapshot(()=>loaded&&!blocked?{save:store.code(s,extra())}:{})
 const begin=data=>store.load(data&&data.save,start)
 if(hot&&hot.ready)hot.ready(begin);else begin(hot&&hot.data)
})()
