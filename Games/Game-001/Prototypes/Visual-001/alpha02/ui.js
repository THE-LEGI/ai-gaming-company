(()=>{
 const $=id=>document.getElementById(id),g=GameCore,m=firstShift(g,Date.now()),s=m.s
 const fmt=n=>n>=1e12?n.toExponential(2):n.toLocaleString('de-DE',{maximumFractionDigits:2})
 const set=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 let ready=false,start=performance.now(),last=start,mode='buy',qty=1,rows=[],timer,away=null
 const short=['Bergwerk','Ofen','Lager'],qtyText=()=>qty==='max'?'Max':'×'+qty
 function tick(){if(away!==null)return;const t=performance.now();m.advance(Math.max(0,(t-last)/1000));last=t}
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
    tick();const before=m.steady(),p=m.plan(view,id,qty),stage=view==='buy'?m.tier(s.machines[id].count):0,n=m.act(view,id,qty)
    if(n){
     const what=view==='research'?m.tech[i]:view==='buy'?'+'+n+' '+short[i]:short[i]+' Tempo ×'+fmt(2**s.machines[id].level)
     const grew=view==='buy'&&m.tier(s.machines[id].count)>stage
     say(what+' · '+(m.steady()===before?'Geld/s gleich':fmt(before)+' → '+fmt(m.steady())+' Geld/s')+(grew?' · Neuer Anbau!':''))
     el.animate?.([{background:'#6b5520'},{background:'transparent'}],{duration:700,easing:'ease-out'})
    }
    else if(view==='research'&&g.researchStatus(s,id)==='locked')say('Voraussetzung fehlt. '+line.textContent)
    else say('Es fehlen '+fmt(Math.ceil(p.cost-s.money))+' Geld'+(p.n>1?' für '+p.n+' Stück':'')+'.')
    render()
   }
   return {id,i,title,sub,line,b}
  });$('qty').disabled=view==='research';render()
 }
 function render(){
  const flow=g.flows(s),base=m.steady(),[n,obj,p,h]=m.goal(),sec=Math.floor((last-start)/1000)
  set($('cash'),fmt(Math.floor(s.money))+' Geld');set($('rate'),'+'+fmt(flow.moneyPerSecond)+' Geld/s')
  set($('ore'),fmt(s.ore)+' Erz');set($('steel'),fmt(s.steel)+' Stahl')
  set($('time'),Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s')
  set($('objective'),obj);set($('step'),n<=5?n+' / 5':'✓');$('progress').value=p;set($('hint'),h)
  $('world').contentWindow?.postMessage({efSpeed:m.speed(),efGrowth:m.growth()},'*')
  set($('qty'),'Menge '+qtyText())
  set($('status'),'Dauerhaft '+fmt(base)+' Geld/s · '+(ready?'Laststufe '+(m.speed()+1)+'/4':'Anlage wird geladen …'))
  for(const {id,i,title,sub,line,b} of rows){
   const research=mode==='research',p=m.plan(mode,id,research?1:qty),c=p.cost,t=research?g.RESEARCH[id]:null,d=research?g.researchStatus(s,id):'',next=p.after
   const name=research?m.tech[i]:m.names[i]
   set(title,research?name:name+' × '+s.machines[id].count)
   if(research){
    const effect=t.speed?Object.keys(t.speed).length===3?'Alle Maschinen':m.names[m.ids.indexOf(Object.keys(t.speed)[0])]:''
    set(sub,[effect?effect+' +'+Math.round((Object.values(t.speed)[0]-1)*100)+' %':'',t.steelBonus?'+'+t.steelBonus+' Geld pro Stahl':'',t.offlineHours?'Offline-Limit '+t.offlineHours+' h in 8.1':''].filter(Boolean).join(' · '))
   }else {const goal=m.nextTier(s.machines[id].count);set(sub,fmt(g.rate(s,id))+' '+['Erz/s','Stahl/s',g.rate(s,id)===1?'Verkauf/s':'Verkäufe/s'][i]+' · Tempo ×'+fmt(2**s.machines[id].level)+(mode==='buy'&&goal?' · Anbau bei '+goal:''))}
   set(line,d==='done'?'Erforscht':d==='locked'?'Braucht '+t.requires.filter(x=>!s.research.includes(x)).map(x=>m.tech[g.RESEARCH_IDS.indexOf(x)]).join(', '):next===null?'Noch zu teuer':next===base?'Kapazität steigt · Geld/s gleich':fmt(base)+' → '+fmt(next)+' Geld/s')
   if(id==='R00'&&!s.research.length)set(line,'Öffnet drei Technologien')
   b.disabled=d==='done';b.className=(research?s.money>=c&&d!=='locked'&&d!=='done':p.ok)?'can':''
   const step=research?'':mode==='buy'?'+'+(p.n||1)+'\n':'+'+(p.n||1)+' Stufe'+((p.n||1)>1?'n':'')+'\n'
   set(b,d==='done'?'✓':step+fmt(c)+' Geld');b.setAttribute('aria-label',name+' · '+b.textContent)
  }
 }
 for(const v of ['buy','upgrade','research'])$(v).onclick=()=>{tick();make(v)}
 $('qty').onclick=()=>{tick();qty=qty===1?10:qty===10?'max':1;say('Menge: '+qtyText());render()}
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&away===null){tick();away=Date.now();s.lastSeen=away}
  else if(!document.hidden&&away!==null){const r=g.applyOffline(s,Date.now());away=null;last=performance.now();say('Zurück · +'+fmt(r.earned)+' Geld');render()}
 })
 addEventListener('message',e=>{if(e.source===$('world').contentWindow&&e.data?.efReady)ready=true})
 make('buy');setInterval(()=>{if(!document.hidden){tick();render()}},250)
})()
