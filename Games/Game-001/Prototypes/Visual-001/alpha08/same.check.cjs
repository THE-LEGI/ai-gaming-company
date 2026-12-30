// The economy is the one of Alpha 07: the same steps give the same numbers to the last digit. Runs both packed pages, not the source files.
// node same.check.cjs [page] [older page]
const assert=require('node:assert/strict'),{open,scripts}=require('./standin.cjs'),fs=require('node:fs'),T=1.8e12
const NEW=process.argv[2]||__dirname+'/EF-Alpha08.html',OLD=process.argv[3]||__dirname+'/../alpha07/EF-Alpha07.html',KEY='ef-alpha-save'
const random=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
// ---- the rules themselves: GameCore, saves and the model of both pages are the same text
{const of=f=>scripts(fs.readFileSync(f,'utf8')),has=(l,k)=>l.find(t=>t.includes(k)),[a,b]=[of(OLD),of(NEW)];for(const k of ['root.GameCore = ','root.Saves = ','function firstShift(','function alphaStore('])assert.ok(has(a,k)&&has(b,k)===has(a,k),k+' differs');console.log('PASS 1 — GameCore, saves, model and store are the same text in both pages')}
// ---- the model: 40 random games of 400 steps (purchases of every size, research, contracts, reservation, time, offline time)
{const ctx=f=>open(f,{time:T}).ctx,pages=[OLD,NEW].map(ctx);let bought=0,paid=0
 for(let seed=1;seed<=40;seed++){const run=c=>{const g=c.GameCore,m=c.firstShift(g,T),r=random(seed),log=[],pick=a=>a[Math.floor(r()*a.length)];let now=T
   for(let i=0;i<400;i++){const k=r(),id=pick([...m.ids]);let out
    if(k<.4)out=m.commit(m.quote('buy',id,pick([1,10,'max'])));else if(k<.5)out=m.commit(m.quote('upgrade',id,pick([1,'max'])));else if(k<.6)out=m.act('research',pick([...g.RESEARCH_IDS]))
    else if(k<.66)out=m.accept(m.offer(pick([...m.GOODS]),pick([...m.SIZES])));else if(k<.7)out=g.setReserve(m.s,pick([...g.RESERVE_SHARES]));else if(k<.76)out=[g.deliver(m.s),g.completeContract(m.s)]
    else if(k<.8){now+=Math.floor(r()*4e7);out=g.applyOffline(m.s,now)}else{const t=r()*90;now+=t*1e3;m.advance(t);m.s.lastSeen=now;out=m.steady()}
    if(k<.5&&out)bought+=out;log.push([i,out,m.steady(),m.income(),m.goal(),m.speed()])}
   paid=Math.max(paid,m.s.totalEarned);return JSON.stringify([log,m.s])}
  const [a,b]=pages.map(run);assert.equal(b,a,'game '+seed)}
 assert.ok(bought>5000,'too few purchases '+bought);console.log('PASS 2 — 40 random games of 400 steps end in the same state ('+bought/2+' machines and levels bought, up to '+Math.round(paid).toLocaleString('de-DE')+' earned)')}
// ---- the whole page: the same presses at the same times store the same save and show the same money
{const store=()=>{const m=new Map();return {m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
 const run=f=>{const disk=store(),out=[],r=random(7);let p=open(f,{time:T,globals:{localStorage:disk}}),buys=0;const tick=n=>{for(let i=0;i<n;i++){p.clock(p.now()+1000);p.loop()}},see=()=>out.push([p.text('cash'),p.text('rate'),p.text('ore'),p.text('steel'),p.text('objective'),p.card(0)['.cost'].textContent,p.card(1)['.gain'].textContent])
  for(let i=0;i<260;i++){const k=r()
   if(k<.55){p.click(k<.42?'buy':'upgrade');p.click('qty-'+[1,1,10,'max'][Math.floor(r()*4)]);tick(1);const c=p.card(Math.floor(r()*3)).button;if(c.className.startsWith('can'))buys++;c.onclick()}
   else if(k<.65){p.click('research');p.clock(p.now()+700);const t=p.tech(Math.floor(r()*10)).button;if(!t.disabled)t.onclick()}
   else if(k<.72&&!p.get('cOffers').hidden){p.click('contracts');p.clock(p.now()+700);p.get('offers-'+(r()<.5?'ore':'steel')).children[Math.floor(r()*3)].nodes?.[3]?.onclick?.()}
   else if(k<.8){p.click('contracts');p.clock(p.now()+700);for(const id of ['reserve-50','deliver','collect']){p.clock(p.now()+700);p.get(id).onclick()}}
   else if(k<.86){p.hide(true);p.clock(p.now()+Math.floor(r()*3e7));p.hide(false);if(p.get('dialog').hidden===false)p.click('dlgYes')}
   else if(k<.9){p.autosave();const t=p.now()+5e5;p=open(f,{time:t,globals:{localStorage:disk}})}
   else tick(20+Math.floor(r()*90));see()}
  p.autosave();const save=JSON.parse(disk.m.get(KEY));delete save.revision.game;return {out,save,buys}}       // revision.game: the random name every new game gets
 const [a,b]=[run(OLD),run(NEW)];a.out.forEach((o,i)=>assert.deepEqual(b.out[i],o,'step '+i));assert.deepEqual(b.save,a.save);assert.ok(a.buys>30&&a.save.research.length>1,'too little played '+a.buys+' '+a.save.research)
 console.log('PASS 3 — 260 steps on the whole page ('+a.buys+' purchases, '+a.save.research.length+' researches, '+a.save.contracts.completed+' contracts): same figures, same save')}
