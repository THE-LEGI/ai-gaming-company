(()=>{
 const $=id=>document.getElementById(id),g=GameCore,m=firstShift(g,Date.now()),s=m.s
 const fmt=n=>n>=1e12?n.toExponential(2):n.toLocaleString('de-DE',{maximumFractionDigits:2})
 const set=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 let ready=false,loaded=false,played=0,lastTick=Date.now(),mode='buy',qty=1,rows=[],timer,away=null
 let verified=false,blocked=false,savedAt=null,saved='',copied=''
 const store=alphaStore(g,Saves,{local:()=>window.localStorage,idb:()=>window.indexedDB,now:()=>Date.now()}),extra=()=>({played:Math.round(played),qty})
 const NAME={ore:'Erz',steel:'Stahl'},SIZE={small:'Klein',medium:'Mittel',large:'Groß'},points=n=>n+(n===1?'\u00a0Punkt':'\u00a0Punkte'),offers=[]
 const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,flash=(el,ms)=>{if(!calm)el.animate?.([{background:'#6b5520'},{background:'transparent'}],{duration:ms,easing:'ease-out'})}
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
 function reserved(before){
  const c=m.contract(),more=c?Math.floor(c.held-before):0;if(!c||c.done)return ''
  return (more>=1?'\nFür den Auftrag reserviert: +'+fmt(more)+' '+NAME[c.good]:'')+(c.covered?'\nDein Auftrag kann jetzt geliefert werden.':'')
 }
 // the time away, counted by the rules of 8.1 (with their limit of 2 to 8 hours), without any machine frames
 function offline(note){
  const have=good=>g.owned(s,good).total,before={ore:have('ore'),steel:have('steel'),held:s.contracts.held},r=g.applyOffline(s,Date.now());lastTick=Date.now()
  if(r.awaySeconds<60&&!note){if(r.earned>=1)say('Zurück · +'+fmt(Math.floor(r.earned))+' Geld');return}
  const away=r.awaySeconds<60?'':'Du warst '+span(r.awaySeconds)+' weg.\n'+(r.capped?'Gewertet: '+span(r.countedSeconds)+' (mehr zählt nicht).\n':'')+
   'Geld: '+signed(r.earned)+'\nErz: '+signed(have('ore')-before.ore)+' · Stahl: '+signed(have('steel')-before.steel)+reserved(before.held)+earnedAway()
  const show=()=>{welcome=true;dialog('Willkommen zurück',[note,away].filter(Boolean).join('\n'),{yes:['Weiter',()=>{unread=[]}]})}
  if(shown&&!welcome)next=show;else show()       // a question or a code field that is open stays; the summary follows
 }
 // achievements of the time away stand in the summary and are not announced a second time
 // they stay in it until it was closed, also when a second absence writes it anew
 let unread=[]
 function earnedAway(){unread.push(...newAwards());known=[...s.company.achievements];return unread.length?'\n'+(unread.length===1?'Neuer Erfolg: ':'Neue Erfolge: ')+unread.map(id=>m.AWARD[id]).join(', '):''}
 // ---- the dialog (a page in a preview has no confirm() of its own)
 let shown=false,welcome=false,next=null
 function close(){$('dialog').hidden=true;shown=welcome=false;settle();if(next){const show=next;next=null;show()}}
 function dialog(title,text,o){
  const opened=performance.now();shown=true;$('notice').hidden=true;set($('award'),'')       // a double tap must not answer what has only just appeared
  set($('dlgTitle'),title);set($('dlgText'),text)
  const code=$('dlgCode');code.hidden=o.code===undefined;code.value=o.code||'';code.readOnly=!!o.readOnly
  for(const [id,b] of [['dlgYes',o.yes],['dlgNo',o.no]]){$(id).hidden=!b;if(b){set($(id),b[0]);$(id).onclick=()=>{if(performance.now()-opened<600)return;if(!b[1]||b[1]()!==false)close()}}}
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
 function take(state,e){settle();m.replace(state);known=[...s.company.achievements];awards=[];unread=[];stage=s.company.stage;played=e.played;qty=e.qty;lastTick=Date.now();if(rows.length)make(mode)}
 // a second window of the page is further: go on with its game instead of overwriting it
 function adopt(){
  const got=store.adopt();if(!got)return
  take(got.state,got.extra);offline();s.lastSeen=Date.now();say('Der Stand aus dem anderen Fenster wurde übernommen.');render()
 }
 function fresh(state,e){next=null;take(state,e);s.lastSeen=Date.now();blocked=false;verified=false;saved=store.reset(s,extra());if(saved==='saved')savedAt=new Date();status();render()}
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
 // ---- contracts
 // After a contract changes, other buttons stand where the finger just was: a double tap must not press those too.
 let settled=-1e9
 const settle=()=>{settled=performance.now()},early=()=>!loaded||performance.now()-settled<600
 function done(text,big){settle();say(text);render();if(big)flash($('contractView'),900);save()}
 for(const good of m.GOODS)for(const size of m.SIZES){
  const el=document.createElement('div');el.className='row'
  el.innerHTML='<div><b></b><div class="gold note"></div><div class="sub"></div></div><button>Annehmen</button>'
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
  set($('objective'),'Auftragsrang '+r.rank);set($('step'),r.points+' / '+r.next+' Punkte');$('progress').value=r.points/r.next
  set($('hint'),'Dein Rang: +'+Math.round(r.bonus*100)+' % Belohnung (höchstens '+Math.round(g.CONTRACTS.maxRankBonus*100)+' %) · '+fmt(s.contracts.completed)+' abgeschlossen')
  $('cLocked').hidden=open;$('cOffers').hidden=!open||!!c;$('cActive').hidden=!c
  if(open&&!c)for(const row of offers){
   const o=row.offer=m.offer(row.good,row.size)
   set(row.title,SIZE[row.size]+' · '+fmt(o.need)+' '+NAME[row.good])
   set(row.reward,'Belohnung '+fmt(o.reward)+' Geld · '+points(o.points))
   set(row.usual,(row.good==='ore'?'Als Stahl verkauft: ':'Normal verkauft: ')+fmt(o.usual)+' Geld')
  }
  if(!c)return
  const parts=m.goods(c.good),pay=m.income(),good=NAME[c.good],ore=c.good==='ore',some=parts.free+parts.held>=1
  set($('cTitle'),SIZE[c.size]+' · '+fmt(c.need)+' '+good);set($('cState'),c.done?'Fertig':c.covered?'Bereit zum Liefern':'Läuft')
  const percent=c.done?100:Math.min(99,Math.floor(100*c.delivered/c.need));$('cBar').value=percent
  set($('cNeed'),fmt(c.need));set($('cDelivered'),fmt(parts.delivered));set($('cLeft'),fmt(c.need-parts.delivered));set($('cHeld'),fmt(parts.held));set($('cFree'),fmt(parts.free));set($('cPoints'),String(c.points))
  set($('cReward'),fmt(c.reward)+' Geld')
  $('deliver').hidden=c.done;$('collect').hidden=!c.done;$('reserveArea').hidden=c.done;$('cancel').hidden=c.done
  $('deliver').className='wide'+(some||c.covered?' can':'')
  set($('deliver'),c.covered?'Alles Nötige liefern':some?'Vorhandenes liefern':'Noch nichts zum Liefern da')
  set($('collect'),'Belohnung abholen: +'+fmt(c.reward)+' Geld')
  for(const share of g.RESERVE_SHARES)$('reserve-'+share*100).setAttribute('aria-pressed',String(share===c.reserve))
  const lower=pay.now<pay.free-1e-9?' Einkommen jetzt: '+fmt(pay.now)+' statt '+fmt(pay.free)+' Geld/s.':''
  set($('cReserveText'),c.reserve===0?(ore?'Reserviertes Erz wird nicht geschmolzen.':'Reservierter Stahl wird nicht verkauft.')+' So wird der Auftrag schneller voll, du verdienst bis dahin aber weniger.'
   :c.covered&&c.held>=c.left?'Es ist genug reserviert. Alles Weitere wird normal verarbeitet und verkauft.'
   :(c.reserve===1?'Der Vorrat und '+(ore?'alles neue ':'aller neue '):'Der Vorrat und die Hälfte vom neuen ')+good+(ore?' werden nicht geschmolzen,':' werden nicht verkauft,')+' sondern für den Auftrag zurückgelegt.'+lower)
 }
 // ---- the company: stages and achievements as GameCore grants them
 let known=[...s.company.achievements],awards=[],awardsUntil=0,stage=s.company.stage,noticeAt=0
 const newAwards=()=>s.company.achievements.filter(id=>!known.includes(id)),rowsOf={}
 // big numbers short, and never rounded up to a goal that is not reached yet
 const big=n=>{const [d,u]=n>=1e12?[1,'']:n>=1e9?[1e9,'\u00a0Mrd.']:n>=1e6?[1e6,'\u00a0Mio.']:[1,''];return fmt(n>=100&&d===1?Math.floor(n):Math.floor(n/d*100+1e-6)/100)+u}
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
  set($('objective'),m.STAGE[c.stage]);set($('step'),'Stufe '+(c.stage+1)+' von '+m.STAGE.length);$('progress').value=needs?ready/needs.length:1
  set($('hint'),'Erreichte Stufen und Erfolge bleiben dir immer.')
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
 // Announces what is new. Nothing of it comes while a dialog is open, and a loaded game starts with everything it already has.
 function feedback(){
  if(!loaded)return
  const c=s.company,got=newAwards(),t=performance.now(),risen=c.stage>stage
  if(!shown){
   if(t>=awardsUntil)awards=[]
   if(got.length){awards.push(...got);known=[...c.achievements];awardsUntil=t+5000}
   set($('award'),!awards.length?'':(awards.length===1?'Erfolg: ':awards.length+' Erfolge: ')+awards.slice(0,3).map(id=>m.AWARD[id]).join(', ')+(awards.length>3?' und '+(awards.length-3)+' weitere':''))
   const open=c.seen<c.stage
   if(open){if($('notice').hidden)noticeAt=t;set($('noticeTitle'),'Neue Firmenstufe: '+m.STAGE[c.stage])}
   $('notice').hidden=!open
  }
  stage=c.stage;if(risen||got.length&&!shown)save()
 }
 const seen=go=>()=>{if(shown||performance.now()-noticeAt<600)return;closedAt=performance.now();settle();tick();g.stageSeen(s);if(go)toCompany();else render();save()}
 // the second tap of a double tap must not press what lay under the message
 let closedAt=-1e9
 document.addEventListener('click',e=>{if(performance.now()-closedAt<600){e.stopPropagation();e.preventDefault()}},true)
 const toCompany=()=>{make('company');$('companyView').scrollIntoView?.({block:'start'})}
 $('noticeOk').onclick=seen(false);$('noticeGo').onclick=seen(true);$('toCompany').onclick=()=>{tick();toCompany()}
 function make(view){
  mode=view
  $('contractView').hidden=view!=='contracts';$('companyView').hidden=view!=='company';$('rows').hidden=view==='contracts'||view==='company'
  if(view==='contracts')settle()
  for(const key of ['buy','upgrade','research','contracts','company'])$(key).setAttribute('aria-pressed',String(mode===key))
  $('rows').replaceChildren()
  rows=view==='contracts'||view==='company'?[]:(view==='research'?g.RESEARCH_IDS:m.ids).map((id,i)=>{
   const el=document.createElement('div');el.className='row'
   el.innerHTML='<div><b></b><div class="sub"></div><div class="gold note"></div></div><button></button>'
   const [title,sub,line,b]=el.querySelectorAll('b,.sub,.note,button')
   $('rows').append(el)
   b.onclick=()=>{
    if(!loaded)return
    const q=row.quote;row.held=false      // exactly what the button showed when it was pressed
    tick();const before=m.steady(),stage=view==='buy'?m.tier(s.machines[id].count):0,n=q?m.commit(q):0
    if(n){
     const what=view==='research'?m.tech[i]+(id==='R00'?' · Aufträge geöffnet':''):view==='buy'?'+'+n+' '+short[i]:short[i]+' Tempo ×'+fmt(2**s.machines[id].level)
     const grew=view==='buy'&&m.tier(s.machines[id].count)>stage
     say(what+' · '+(m.steady()===before?'Geld/s gleich':fmt(before)+' → '+fmt(m.steady())+' Geld/s')+(grew?' · Neuer Anbau!':''))
     flash(el,700)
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
  });$('qty').disabled=view==='research'||view==='contracts'||view==='company';render()
 }
 function render(){
  const flow=g.flows(s),base=m.steady(),[n,obj,p,h,stepText]=m.goal(),sec=Math.floor(played)
  set($('cash'),fmt(Math.floor(s.money))+' Geld');set($('rate'),'+'+fmt(flow.moneyPerSecond)+' Geld/s')
  // the overview counts what lies in the open contract too; the line below says where it is
  for(const good of m.GOODS)set($(good),fmt(m.goods(good).total)+' '+NAME[good])
  const c=m.contract(),pay=m.income(),parts=c&&m.goods(c.good)
  set($('assigned'),!c?'':'Davon '+NAME[c.good]+': '+fmt(parts.free)+' frei · '+fmt(parts.held)+' reserviert · '+fmt(parts.delivered)+' geliefert'+
   (pay.now<pay.free-1e-9?'\nWegen der Reservierung: '+fmt(pay.now)+' statt '+fmt(pay.free)+' Geld/s':''))
  set($('contracts'),'Aufträge'+(!c?'':c.done?'\nfertig':'\n'+Math.min(99,Math.floor(100*c.delivered/c.need))+' %'))
  set($('time'),Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s')
  $('toCompany').hidden=n<=5||mode==='contracts'||mode==='company'
  if(mode==='contracts')renderContracts()
  else if(mode==='company')renderCompany()
  else {set($('objective'),obj);set($('step'),stepText||n+' / 5');$('progress').value=p;set($('hint'),h)}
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
   if(id==='R00'&&!s.research.length)set(line,'Öffnet Aufträge und drei Technologien')
   b.disabled=!loaded||d==='done';b.className=(research?s.money>=c&&d!=='locked'&&d!=='done':p.ok)?'can':''
   const step=research?'':mode==='buy'?'+'+(p.n||1)+'\n':'+'+(p.n||1)+' Stufe'+((p.n||1)>1?'n':'')+'\n'
   set(b,d==='done'?'✓':step+fmt(c)+' Geld');b.setAttribute('aria-label',name+' · '+b.textContent)
  }
  feedback()
 }
 for(const v of ['buy','upgrade','research','contracts','company'])$(v).onclick=()=>{tick();make(v)}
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
