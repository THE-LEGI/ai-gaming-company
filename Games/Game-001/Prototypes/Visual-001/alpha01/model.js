function firstShift(g,now){
 const s=g.newState(now), ids=g.MACHINE_IDS, names=['Bergwerk','Schmelzofen','Verkaufslager'], tech=['Forschungslabor','Bergbau I','Metallurgie I','Handel I','Industrialisierung','Bergbau II','Metallurgie II','Logistik','Handel II','Automatisierung']
 const steady=x=>Math.min(g.rate(x,'mine')/g.ORE_PER_STEEL,g.rate(x,'smelter'),g.rate(x,'depot'))*g.steelPrice(x)
 const options={buy:g.buy,upgrade:g.upgrade,research:g.buyResearch}
 function cost(mode,id){return mode==='research'?g.RESEARCH[id].cost:mode==='buy'?g.buyCost(s,id):g.upgradeCost(s,id)}
 function preview(mode,id){
  const copy=JSON.parse(JSON.stringify(s));copy.money=cost(mode,id)
  return options[mode](copy,id)?steady(copy):null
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
  if(s.research.length<2)return [5,'Erforsche Bergbau I',Math.min(1,s.money/g.RESEARCH.R01.cost),'Die erste Technologie erhöht die Förderung um 50 %.']
  return [6,'Erste Schicht geschafft',1,'Baue frei weiter. '+tip]
 }
 return {s,steady:()=>steady(s),preview,cost,speed,goal,ids,names,tech,advance:dt=>g.simulate(s,dt),act:(mode,id)=>options[mode](s,id)}
}
if(typeof module!=='undefined')module.exports=firstShift
