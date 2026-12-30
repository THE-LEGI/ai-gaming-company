// machine counts from which one more extension stands beside the building (same list as world/growth.js; checked by check.cjs)
const TIERS=[2,5,10,25],tier=count=>TIERS.filter(n=>count>=n).length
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
  return {n,cost:total,ok:s.money>=total,after:steady(copy),count:copy.machines[id]?.count,level:copy.machines[id]?.level}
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
  if(n<4)return [1,'Verdiene 4 Geld/s',n/4,'Kaufe ein zweites Bergwerk. Der Ofen braucht 2 Erz pro Stahl.']
  const slow=g.bottleneck(s).map(id=>names[ids.indexOf(id)]).join(' + ')
  const tip=slow?'Ausbauen: '+slow+'.':'Die Kette ist ausgeglichen. Für mehr Geld brauchen alle drei Bereiche mehr Leistung.'
  if(n<6)return [2,'Verdiene 6 Geld/s',n/6,tip]
  if(n<8)return [3,'Verdiene 8 Geld/s',n/8,tip]
  if(!done)return [4,'Eröffne das Labor',Math.min(1,s.money/g.RESEARCH.R00.cost),'Spare 1.500 Geld und öffne „Forschung“. Du kannst vorher weiter ausbauen.']
  if(s.research.length<2){       // any of the three technologies behind the laboratory completes this step, so the text must not name only one
   const raises=['R01','R02','R03'].filter(id=>preview('research',id)>n)
   return [5,'Erforsche deine erste Technologie',Math.min(1,s.money/g.RESEARCH.R01.cost),'Am günstigsten ist Bergbau I (2.500).'+(raises.length?' Sofort mehr Geld bringt: '+raises.map(id=>tech[g.RESEARCH_IDS.indexOf(id)]).join(', ')+'.':'')]
  }
  return [6,'Erste Schicht geschafft',1,'Baue frei weiter. '+tip]
 }
 const growth=()=>Object.fromEntries(ids.map(id=>[id,{count:s.machines[id].count,level:s.machines[id].level}]))
 return {s,steady:()=>steady(s),preview,plan,cost,speed,goal,ids,names,tech,growth,tier,nextTier:count=>TIERS.find(t=>t>count)||null,advance:dt=>g.simulate(s,dt),act}
}
if(typeof module!=='undefined'){module.exports=firstShift;firstShift.TIERS=TIERS}
