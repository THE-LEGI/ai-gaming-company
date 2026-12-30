// What a machine column promises is what GameCore does: every text on the page against the real purchase.  node preview.check.cjs [page]
const assert=require('node:assert/strict'),fs=require('node:fs'),{open}=require('./standin.cjs'),G=require('../../../Development/web/game-core.js')
const page=process.argv[2]||__dirname+'/EF-Alpha08.html',T=1.8e12,ids=G.MACHINE_IDS,copy=s=>JSON.parse(JSON.stringify(s))
const storage=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){m.set(k,String(v))},removeItem:k=>m.delete(k)}}
const put=s=>{const d=storage();s.lastSeen=T;d.m.set('ef-alpha-save',G.serialize(s));return d},start=(d,time=T,globals={})=>open(page,{time,globals:{localStorage:d,...globals}})
const UNIT={'Tsd.':1e3,'Mio.':1e6,'Mrd.':1e9,'Bio.':1e12},num=t=>{const m=t.match(/^\+?([\d.]+(?:,\d+)?)/);return Number(m[1].replace(/\./g,'').replace(',','.'))},unit=t=>UNIT[(t.match(/Tsd\.|Mio\.|Mrd\.|Bio\./)||[])[0]]||1
// a rounded text is right to half of its last digit
const near=(text,scale,real,what)=>{const digits=(text.match(/,(\d+)/)||['',''])[1].length;assert.ok(Math.abs(num(text)*scale-real)<=.5000001*scale/10**digits+real*1e-9,what+': '+text+' ×'+scale+' for '+real)}
const steady=s=>{const c=copy(s);c.ore=c.steel=0;c.contracts=G.newState(0).contracts;return G.flows(c).moneyPerSecond}
let shown=0
{ // ---- all three machine kinds, both actions, three quantities, from the first minute to the last stage
 const games=[[1,1,1,0,0],[9,5,7,3,2],[2,1,1,0,1],[33,40,31,6,5],[75,75,75,14,10],[120,90,140,22,10],[400,380,390,30,10],[900,1300,2100,7,10]]
 for(const [a,b,c,level,research] of games)for(const money of [0,60,5212,1e6,3e9,1e13]){
  const s=G.newState(T);s.research=G.RESEARCH_IDS.slice(0,research);[a,b,c].forEach((n,i)=>{s.machines[ids[i]].count=n;s.machines[ids[i]].level=level});s.totalEarned=money;s.money=money;G.updateCompany(s);s.company.seen=s.company.stage
  const p=start(put(s))
  for(const mode of ['buy','upgrade'])for(const qty of ['1','10','max']){p.click(mode);p.click('qty-'+qty)
   ids.forEach((id,i)=>{
    const card=p.card(i),price=mode==='buy'?G.buyCost:G.upgradeCost,op=mode==='buy'?G.buy:G.upgrade,after=copy(s);let n=0,paid=0
    const limit=qty==='max'?Infinity:Number(qty);while(n<limit){const cost=price(after,id);if(qty==='max'&&n&&paid+cost>s.money)break;after.money=cost;if(!op(after,id))break;paid+=cost;n++;if(qty==='max'&&paid>s.money)break}
    const what=[a,b,c,level,money,mode,qty,id].join(' '),[from,to]=card['.flow'].textContent.split(' → '),scale=unit(card['.what'].textContent)
    assert.equal(num(card['.n'].textContent),n,what);assert.equal(/Stufe/.test(card['.n'].textContent),mode==='upgrade')
    near(from,scale,G.rate(s,id),what+' now');near(to,scale,G.rate(after,id),what+' after');assert.notEqual(from,to,what);for(const [t,r] of [[from,G.rate(s,id)],[to,G.rate(after,id)]])assert.ok(Math.abs(num(t)*scale-r)<=.05*r,what+': '+t+' is too rough for '+r)
    assert.equal(card['.what'].textContent.replace(/^\S+\. /,''),['Erz/s','Stahl/s','Verkauf/s'][i])
    near(card['.gain'].textContent,unit(card['.gain'].textContent),steady(after)-steady(s),what+' income')
    const cost=card['.cost'].textContent;if(/[a-z]/i.test(cost)&&!/e\+/.test(cost)){const v=num(cost)*unit(cost);assert.ok(v>=paid*(1-1e-12)&&v<=paid*1.01,what+' price '+cost+' for '+paid)}else if(!/e\+/.test(cost))near(cost,1,paid,what+' price')
    assert.equal(card.button.className.startsWith('can'),paid<=s.money,what+' colour');assert.equal(card['.own'].textContent,mode==='buy'?s.machines[id].count.toLocaleString('de-DE')+(s.machines[id].count===1?' Maschine':' Maschinen'):level<20?'Tempo ×'+(2**level).toLocaleString('de-DE'):card['.own'].textContent);if(level>=20&&mode==='upgrade'){const t=card['.own'].textContent.replace('Tempo ×',''),v=num(t)*unit(t);assert.ok(v<=2**level&&v>.99*2**level,t)}
    shown++
   })}
  assert.equal(p.get('cards').children.length,3);ids.forEach((id,i)=>assert.equal(p.card(i)['.brake'].hidden,!G.bottleneck(s).includes(id)))
 }
 console.log('PASS 1 —',shown,'offers: count, production before and after, income, price and colour as GameCore books them')
}
{ // ---- the example of the assignment
 const s=G.newState(T);s.research=['R00','R01'];[[9,3],[20,3],[20,3]].forEach(([n,l],i)=>{s.machines[ids[i]].count=n;s.machines[ids[i]].level=l});s.money=1000
 const p=start(put(s)),c=p.card(0);assert.deepEqual([c.b.textContent,c['.own'].textContent,c['.flow'].textContent,c['.what'].textContent,c['.n'].textContent,c['.cost'].textContent],['Bergwerk','9 Maschinen','108 → 120','Erz/s','+1','52'])
 c.button.onclick();assert.match(p.text('message'),/^\+1 Bergwerk · /);assert.equal(p.card(0)['.flow'].textContent.split(' → ')[0],'120');assert.equal(p.text('cash'),'948 Geld')
 console.log('PASS 2 — Bergwerk, 9 Maschinen, 108 → 120 Erz/s, +1 for 52; after the purchase 120 is the production')
}
{ // ---- day and night: same names, only colours; readable
 const css=fs.readFileSync(__dirname+'/style.css','utf8'),block=re=>Object.fromEntries([...css.match(re)[1].matchAll(/--([a-z]+):(#[0-9a-f]{6})/g)].map(m=>[m[1],m[2]])),day=block(/:root\{([^}]*)\}/),night=block(/data-theme=night\]\{([^}]*)\}/)
 assert.deepEqual(Object.keys(day),Object.keys(night));assert.equal(css.match(/data-theme=night/g).length,1,'night changes the tokens and nothing else');assert.doesNotMatch(css.match(/data-theme=night\]\{([^}]*)\}/)[1].replace(/--[a-z]+:#[0-9a-f]{6};?/g,''),/\S/)
 assert.deepEqual([day.bg,day.panel,day.btn,day.hi,day.text,day.good],['#0c3033','#153e40','#f5b640','#ffdc83','#fff1d5','#77dfb2']);assert.deepEqual([night.bg,night.panel,night.btn,night.hi,night.text,night.good],['#172331','#243343','#e9a348','#ffce83','#ffeac7','#82d9b3'])
 const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)}
 for(const t of [day,night])t.edge='#'+[1,3,5].map(i=>Math.round(parseInt(t.btn.slice(i,i+2),16)*.62+parseInt(t.lo.slice(i,i+2),16)*.38).toString(16).padStart(2,'0')).join('')       // the darkest part of a gold button
 let low=99;for(const [name,t] of [['day',day],['night',night]])for(const [a,b] of [['text','bg'],['text','panel'],['text','raised'],['muted','bg'],['muted','panel'],['hi','bg'],['hi','panel'],['hi','raised'],['good','bg'],['good','panel'],['ink','btn'],['ink','hi'],['offtext','off'],['ink','edge']]){const r=ratio(t[a],t[b]);low=Math.min(low,r);assert.ok(r>=4.5,name+' '+a+' on '+b+' '+r.toFixed(2))}
 console.log('PASS 3 — day and night share all token names; lowest contrast of text',low.toFixed(1)+':1')
}
{ // ---- the interface follows the daylight of the picture, or the choice of the player; the choice is no part of the save
 const d=storage(),p=start(d),root=p.get('html').dataset,sky=v=>p.events.message({source:p.get('world').contentWindow,data:{efReady:1,efDay:v}});p.loop()
 assert.equal(p.sent().efTheme,'auto');sky(1);assert.equal(root.theme,'day');sky(.5);assert.equal(root.theme,'day','no flicker at the border');sky(.3);assert.equal(root.theme,'night');sky(.5);assert.equal(root.theme,'night');sky(.7);assert.equal(root.theme,'day')
 p.events.message({source:{},data:{efReady:1,efDay:0}});assert.equal(root.theme,'day','only the picture may say so')
 p.click('theme-night');assert.equal(root.theme,'night');assert.equal(p.sent().efTheme,'night');sky(1);assert.equal(root.theme,'night');p.autosave();assert.doesNotMatch(d.m.get('ef-alpha-save'),/theme|night/)
 const q=start(d);assert.equal(q.get('html').dataset.theme,'night');q.click('theme-auto');q.events.message({source:q.get('world').contentWindow,data:{efReady:1,efDay:1}});assert.equal(q.get('html').dataset.theme,'day');assert.equal(q.get('theme-auto')['aria-pressed'],'true')
 d.m.set('ef-alpha-theme','<x>');assert.equal(start(d).sent().efTheme,'auto')
 console.log('PASS 4 — automatic light with a dead band, own choice, stored apart from the save')
}
{ // ---- sections: all four and the settings, one at a time; the factory keeps its tab
 const p=start(storage()),views=['researchView','contractView','companyView','settingsView'],open_=()=>views.filter(v=>!p.get(v).hidden)
 for(const [id,v] of [['research','researchView'],['contracts','contractView'],['company','companyView'],['settings','settingsView']]){p.click('upgrade');p.click(id);assert.deepEqual(open_(),[v]);assert.equal(p.get('panel').hidden,false);assert.equal(p.get(id)['aria-pressed'],'true');assert.equal(p.get('factory')['aria-pressed'],'false');assert.equal(p.sent().efPause,true)
  p.click('factory');assert.deepEqual(open_(),[]);assert.equal(p.get('panel').hidden,true);assert.equal(p.get('upgrade')['aria-pressed'],'true','back to the same tab');assert.equal(p.sent().efPause,false)}
 p.click('large');assert.equal(p.sent().efLarge,true);p.click('company');assert.equal(p.sent().efLarge,false)
 console.log('PASS 5 — sections open one at a time, the picture rests behind them, full screen ends with them')
}
