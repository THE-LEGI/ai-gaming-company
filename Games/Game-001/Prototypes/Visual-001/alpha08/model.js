function firstShift(g,now){
 const s=g.newState(now), ids=g.MACHINE_IDS, names=['Bergwerk','Schmelzofen','Verkaufslager'], tech=['Forschungslabor','Bergbau I','Metallurgie I','Handel I','Industrialisierung','Bergbau II','Metallurgie II','Logistik','Handel II','Automatisierung']
 const steady=x=>Math.min(g.rate(x,'mine')/g.ORE_PER_STEEL,g.rate(x,'smelter'),g.rate(x,'depot'))*g.steelPrice(x)
 const options={buy:g.buy,upgrade:g.upgrade,research:g.buyResearch}
 function price(x,mode,id){return mode==='research'?g.RESEARCH[id].cost:mode==='buy'?g.buyCost(x,id):g.upgradeCost(x,id)}
 // Bulk purchases (qty 1, 10 or 'max'): walk the real core on a copy, so every price and every result is exactly what the real purchases give.
 // A fixed quantity is all or nothing; 'max' is as many as the money pays for.
 function plan(mode,id,qty=1){
  const copy=JSON.parse(JSON.stringify(s)),max=qty==='max',limit=mode==='research'?1:max?1000:qty
  let n=0,total=0
  while(n<limit){
   const c=price(copy,mode,id);if(max&&total+c>s.money)break
   copy.money=c;if(!options[mode](copy,id))break
   total+=c;n++
  }
  if(!n){const c=price(s,mode,id);return {n:0,cost:c,ok:false,after:null}}
  return {n,cost:total,ok:s.money>=total,after:steady(copy),rate:mode==='research'?null:g.rate(copy,id),count:copy.machines[id]?.count,level:copy.machines[id]?.level}
 }
 const cost=(mode,id,qty=1)=>plan(mode,id,qty).cost
 const preview=(mode,id,qty=1)=>plan(mode,id,qty).after
 // books the plan with the same calls the game uses; returns how many were bought (0: nothing happened, no money taken)
 function act(mode,id,qty=1){
  const p=plan(mode,id,qty);if(!p.n||!p.ok)return 0
  let done=0;while(done<p.n&&options[mode](s,id))done++
  return done
 }
 function speed(){let n=steady(s);return n<4?0:n<8?1:n<24?2:3}
 function goal(){
  const n=steady(s), done=g.hasResearch(s,'R00')
  if(n<4)return [1,'Verdiene dauerhaft 4 Geld/s',n/4,'Kaufe ein zweites Bergwerk. Der Ofen braucht 2 Erz pro Stahl.']
  const slow=g.bottleneck(s).map(id=>names[ids.indexOf(id)]).join(' + ')
  const tip=slow?'Ausbauen: '+slow+'.':'Die Kette ist ausgeglichen. Für mehr Geld brauchen alle drei Bereiche mehr Leistung.'
  if(n<6)return [2,'Verdiene dauerhaft 6 Geld/s',n/6,tip]
  if(n<8)return [3,'Verdiene dauerhaft 8 Geld/s',n/8,tip]
  if(!done)return [4,'Eröffne das Labor',Math.min(1,s.money/g.RESEARCH.R00.cost),'Spare 1.500 Geld und öffne „Forschung“. Du kannst vorher weiter ausbauen.']
  if(s.research.length<2){       // any of the three technologies behind the laboratory completes this step, so the text must not name only one
   const raises=['R01','R02','R03'].filter(id=>preview('research',id)>n)
   return [5,'Erforsche deine erste Technologie',Math.min(1,s.money/g.RESEARCH.R01.cost),'Am günstigsten ist Bergbau I (2.500).'+(raises.length?' Sofort mehr Geld bringt: '+raises.map(id=>tech[g.RESEARCH_IDS.indexOf(id)]).join(', ')+'.':'')]
  }
  return guide()
 }
 // ---- the company: GameCore measures and grants; here are only the names and which open point the goal area shows
 const STAGE=['Kleinbetrieb','Fabrik','Industrieunternehmen','Industrieimperium']
 const AWARD={F1:'Erstes Geld',F2:'Großverdiener',F3:'Milliardär',P1:'Maschinenpark',P2:'Volle Kraft',P3:'Stahlgigant',R1:'Forschergeist',R2:'Erste Stufe geschafft',R3:'Alles erforscht',K1:'Erster Kunde',K2:'Stammlieferant',K3:'Gefragter Partner'}
 // the requirements of the next stage; "from each machine" is split into the three counts it consists of
 function needs(){
  const list=g.stageNeeds(s);if(!list)return null
  return list.flatMap(n=>n.measure==='each'?ids.map(id=>({measure:'each',id,goal:n.goal,now:s.machines[id].count,done:s.machines[id].count>=n.goal})):[n])
 }
 const slowest=()=>g.bottleneck(s).map(id=>names[ids.indexOf(id)]).join(' + ')
 const nextTech=()=>g.RESEARCH_IDS.filter(id=>!s.research.includes(id)&&g.researchStatus(s,id)!=='locked').sort((a,b)=>g.RESEARCH[a].cost-g.RESEARCH[b].cost)
 // After the introduction. The order is fixed and no requirement can open again, so the hint changes only when the player has done something.
 function guide(){
  const list=g.stageNeeds(s),c=s.company
  if(!list){
   const open=g.ACHIEVEMENTS.filter(a=>!c.achievements.includes(a.id)).map(a=>AWARD[a.id])
   return [6,STAGE[c.stage]+' erreicht',c.achievements.length/g.ACHIEVEMENTS.length,open.length?'Offene Erfolge: '+open.join(', ')+'.':'Alle Erfolge geschafft. Freiwillige Aufträge bringen weiter Geld und Punkte.',c.achievements.length+' / '+g.ACHIEVEMENTS.length+' Erfolge']
  }
  const all=needs(),n=['each','flow','research','earned'].map(k=>list.find(x=>x.measure===k&&!x.done)).find(Boolean)
  const low=ids.reduce((a,b)=>s.machines[b].count<s.machines[a].count?b:a),slow=slowest(),tech1=nextTech()[0],de=x=>x.toLocaleString('de-DE')
  const hint=!n?'':{
   each:()=>'Am wenigsten hast du: '+names[ids.indexOf(low)]+' ('+n.now+' von '+n.goal+'). Jede Maschinenart zählt einzeln.',
   flow:()=>'Gebraucht: '+de(n.goal)+' Stahl/s auf Dauer. '+(slow?'Es bremst: '+slow+'.':'Alle drei Bereiche brauchen mehr Leistung.'),
   research:()=>n.now+' von '+n.goal+' Forschungen fertig.'+(tech1?' Als Nächstes möglich: '+tech[g.RESEARCH_IDS.indexOf(tech1)]+' ('+de(g.RESEARCH[tech1].cost)+' Geld).':''),
   earned:()=>'Verdiene insgesamt '+de(n.goal)+' Geld. Schon ausgegebenes Geld zählt mit.'
  }[n.measure]()
  // the bar tells the same as the count beside it and still moves inside the open requirement
  const met=all.filter(x=>x.done).length
  return [6,'Ziel: '+STAGE[c.stage+1],n?(met+Math.min(.99,n.now/n.goal))/all.length:1,hint,met+' / '+all.length+' erfüllt']
 }
 // What a button offers, fixed at the moment it is shown: quantity, price and the state it was priced for.
 const owned=(mode,id)=>mode==='research'?s.research.length:s.machines[id][mode==='buy'?'count':'level']
 function quote(mode,id,qty=1){const p=plan(mode,id,qty);return {mode,id,n:p.n||1,cost:p.cost,from:owned(mode,id)}}
 // books exactly the quoted quantity at the quoted price, or nothing: newer money never makes the purchase bigger
 function commit(q){
  if(owned(q.mode,q.id)!==q.from)return 0
  const p=plan(q.mode,q.id,q.n)
  return p.n===q.n&&p.cost===q.cost&&p.ok?act(q.mode,q.id,q.n):0
 }
 // another game (loaded, reset) moves into the same state object, so every reference stays valid
 const replace=state=>{for(const k of Object.keys(s))delete s[k];Object.assign(s,state)}
 // ---- contracts: GameCore decides everything; here only what the screen shows is put together
 const GOODS=['steel','ore'],SIZES=g.CONTRACT_SIZES
 const offer=(good,size)=>g.contractOffer(s,good,size)
 // accepts exactly the offer that was shown, or nothing
 function accept(o){
  if(!o)return false
  const now=offer(o.good,o.size)
  return now.need===o.need&&now.reward===o.reward&&g.acceptContract(s,o.good,o.size)
 }
 function contract(){
  const c=s.contracts,a=c.active;if(!a)return null
  const available=g.contractAvailable(s),left=a.need-a.delivered
  return {good:a.good,size:a.size,need:a.need,reward:a.reward,points:g.CONTRACTS.sizes[a.size].points,delivered:a.delivered,held:c.held,reserve:c.reserve,
   free:s[a.good],available,left,covered:available>=left,done:g.contractDone(s)}
 }
 // Where the goods are, in whole pieces. The total is GameCore's owned(); the parts are cut from it one after the other,
 // so they always add up and nothing counts twice.
 const whole=n=>Math.floor(n+1e-6)
 function goods(good){
  const c=s.contracts,a=c.active&&c.active.good===good?c.active:null,total=whole(g.owned(s,good).total),delivered=a?whole(a.delivered):0,set=a?whole(a.delivered+c.held):0
  return {free:total-set,held:set-delivered,delivered,total}
 }
 // Money per second. steady: the lasting production, the same figure every purchase preview uses. stock: more for now, because stock is being
 // sold. held: less for now, because goods are put aside for the contract. now = steady + stock - held; free: now without the reservation.
 function income(){
  const now=g.flows(s).moneyPerSecond,c=s.contracts,base=steady(s),free=c.reserve?Math.max(now,g.flows({...s,contracts:{...c,reserve:0}}).moneyPerSecond):now
  return {now,free,steady:base,stock:Math.max(0,free-base),held:free-now}
 }
 const growth=()=>Object.fromEntries(ids.map(id=>[id,{count:s.machines[id].count,level:s.machines[id].level}]))
 return {s,replace,STAGE,AWARD,needs,slowest,nextTech,GOODS,SIZES,offer,accept,contract,goods,income,rank:()=>g.contractRank(s),steady:()=>steady(s),preview,plan,quote,commit,cost,speed,goal,ids,names,tech,growth,advance:dt=>g.simulate(s,dt),act}
}
if(typeof module!=='undefined')module.exports=firstShift
