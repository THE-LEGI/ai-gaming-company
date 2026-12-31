// What the page around the picture tells about the building progression: icon, stage and next improvement on the cards, the message after a purchase, the explanation.
// Packed page in a Node sandbox (stand-in, no layout).  node progress.ui.check.cjs [page]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{open}=require('./standin.cjs'),G=require('../../../Development/web/game-core.js')
const page=process.argv[2]||__dirname+'/EF-Alpha08.html',T=1.8e12,ids=G.MACHINE_IDS,W=path.join(__dirname,'../tools/handover/world')
const P=require(W+'/progress.js');for(const f of fs.readdirSync(W+'/shell').filter(f=>f.endsWith('.parts.js')).sort())require(W+'/shell/'+f)
const B={mine:'mine',smelter:'furnace',depot:'depot'},NAME=['Bergwerk','Ofen','Lager'],AT=['am Bergwerk','am Ofen','am Lager']
const game=(counts,money=0,level=0)=>{const s=G.newState(T);s.totalEarned=1e5;ids.forEach((id,i)=>{s.machines[id]={count:counts[i],level}});G.updateCompany(s);G.stageSeen(s);s.money=money;return s}
const cost=(id,from,n)=>{const s=game([1,1,1]);s.machines[id].count=from;let sum=0;for(let i=0;i<n;i++){const c=G.buyCost(s,id);s.money=c;G.buy(s,id);sum+=c}return sum}
const start=(s,parts)=>{const m=new Map([['ef-alpha-save',G.serialize(s)]]);return open(page,{time:T,parts,globals:{localStorage:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}})}
const part=(id,de,from,until)=>({id,de,en:de,use:{de:'-',en:'-'},from,until,box:[[0,0,0],[1,1,1]],layer:'outside'})
const NONE={mine:[],furnace:[],depot:[]},buy=(p,i,q=1)=>{p.click('qty-'+q);p.clock(p.now()+1000);p.loop();p.card(i).button.onclick()}
// ---- the page has the rules and the names, not the pictures, and still is one file
{const p=start(game([1,1,1]));assert.ok(p.ctx.EFProgress,'the rules are part of the page');assert.equal(p.ctx.EFShellArt,undefined);assert.equal(JSON.stringify(p.ctx.EFProgress.STAGES),JSON.stringify(P.STAGES));assert.equal(JSON.stringify(p.ctx.EFProgress.PARTS),JSON.stringify(P.PARTS));console.log('PASS 1 — names and lists of parts are in the page')}
// ---- cards: icon and stage follow the count of their own building; the next improvement is named; nothing comes after the last
{const icon=(p,i)=>p.card(i)['.icon'].innerHTML,seen=ids.map(()=>new Set())
 for(const n of [1,19,20,39,40,59,60,79,80,300])ids.forEach((id,i)=>{const c=[1,1,1];c[i]=n;const p=start(game(c)),k=P.stage(n),x=P.next(B[id],n),say=p.look(i)['aria-label'];seen[i].add(icon(p,i))
  assert.equal(p.card(i)['.step'].textContent,'Ausbau '+(k+1)+'/5');assert.equal((p.card(i)['.pips'].innerHTML.match(/on/g)||[]).length,k+1);assert.equal(p.card(i)['.soon'].textContent,x?'neu ab '+x.count:'ausgebaut')
  assert.ok(say.includes('Ausbau '+(k+1)+' von 5: '+P.STAGES[B[id]][k].de),say);if(x)assert.ok(say.includes('ab '+x.count+' Maschinen: '+x.de),say)
  ids.forEach((o,j)=>{if(j!==i)assert.equal(p.card(j)['.step'].textContent,'Ausbau 1/5','the others stay')})})
 assert.deepEqual(seen.map(s=>s.size),[5,5,5],'five icons for each building');assert.equal(new Set(seen.flatMap(s=>[...s])).size,15)
 // small steps between the milestones
 const p=start(game([1,21,1]),{...NONE,furnace:[part('furnace.a','Gasleitung',25),part('furnace.b','Dachlüfter',25)]});assert.equal(p.card(1)['.soon'].textContent,'neu ab 25');assert.ok(p.look(1)['aria-label'].includes('ab 25 Maschinen: Gasleitung, Dachlüfter'))
 // tapping the upper part of a card explains it
 p.look(1).onclick();assert.equal(p.text('dlgTitle'),'Schmelzofen · Ausbau\u00a02\u00a0von\u00a05');assert.match(p.text('dlgText'),/^Jetzt: Ziegelofen\nVerstärkte Ziegelmauern mit Ankern, höherer Kamin\./);assert.match(p.text('dlgText'),/ab 25 Maschinen: Gasleitung, Dachlüfter/);assert.match(p.text('dlgText'),/ab 40 Maschinen: Ofenhalle mit Stahlrahmen/);assert.match(p.text('dlgText'),/Einkommen/)
 const q=start(game([1,1,200]),NONE);q.look(2).onclick();assert.match(q.text('dlgText'),/vollständig ausgebaut/);assert.doesNotMatch(q.text('dlgText'),/undefined|null/)
 console.log('PASS 2 — icon, stage, next improvement and explanation of every card, 15 different icons')}
// ---- messages
{const news=p=>p.text('message').split('\n')[1]
 ids.forEach((id,i)=>{for(const [from,n] of [[19,1],[1,84],[39,10]]){const c=[1,1,1];c[i]=from;const p=start(game(c,cost(id,from,n)),NONE);buy(p,i,n===84?'max':n);const st=P.STAGES[B[id]][P.stage(from+n)],m=p.text('message')
  assert.ok(m.startsWith('+'+n+' '+NAME[i]+' · '),m);assert.equal(news(p),'Ausbau: '+st.de+' – '+st.what.de);assert.equal(m.split('Ausbau').length,2,'one message over several milestones');assert.equal(p.card(i)['.step'].textContent,'Ausbau '+(P.stage(from+n)+1)+'/5')}
  // nothing new between two steps, and never for a speed upgrade
  const c=[1,1,1];c[i]=20;const p=start(game(c,cost(id,20,1)),NONE);buy(p,i);assert.equal(news(p),undefined);assert.match(p.text('message'),/(dauerhaft|gleich)$/)})
 const u=start(game([19,80,59],1e9),NONE);u.click('upgrade');for(const i of [0,1,2]){u.clock(u.now()+1000);u.loop();u.card(i).button.onclick();assert.match(u.text('message'),/Tempo ×2/);assert.doesNotMatch(u.text('message'),/Ausbau|Neu/)}
 // small steps: the names of the new parts, many of them shortened
 const list={...NONE,depot:[part('depot.a','Regal am Tor',5),part('depot.b','Hoflampe',5),...['Rampe','Zaun','Schild','Leiter','Rinne'].map((n,k)=>part('depot.c'+k,n,10+k))]}
 {const p=start(game([1,1,4],cost('depot',4,1)),list);buy(p,2);assert.equal(news(p),'Neu am Lager: Regal am Tor, Hoflampe')}
 {const p=start(game([1,1,4],cost('depot',4,14)),list);buy(p,2,'max');assert.match(news(p),/^Neu am Lager: Regal am Tor, Hoflampe, Rampe, Zaun und noch 3 Teile$/)}
 // buying on quickly keeps the news readable: the next message of the same building carries it on, a later one does not, another building neither
 {const p=start(game([19,1,1],1e7),NONE);buy(p,0);const first=news(p);buy(p,0);assert.equal(news(p),first);assert.match(p.text('message'),/^\+1 Bergwerk/);buy(p,1);assert.equal(news(p),undefined);p.clock(p.now()+6000);p.loop();buy(p,0);assert.equal(news(p),undefined)}
 // but a purchase just before its end is not wiped away at once: its own line stays as long as that of any other purchase
 {const p=start(game([19,1,1],1e7),NONE);buy(p,0);p.clock(p.now()+3200);p.loop();const ms=[];p.ctx.setTimeout=(f,t)=>ms.push(t);buy(p,0);assert.match(news(p),/^Ausbau: /);assert.ok(ms.length&&Math.min(...ms)>=2600,'gone after '+ms+' ms')}
 // an achievement earned by the same purchase waits until the news has been read: together they would cover the building that is being converted
 {const p=start(game([19,40,40],cost('mine',19,1)),NONE);buy(p,0);p.loop();assert.match(news(p),/^Ausbau: /);assert.equal(p.text('award'),'');p.clock(p.now()+4600);p.loop();assert.equal(p.text('award'),'Erfolg: Maschinenpark');p.clock(p.now()+5100);p.loop();assert.equal(p.text('award'),'')}
 // ALPHA 08C: where the message may be two lines of 42 letters only (a low window), it is shortened until it stands in the line of the goal; what is left out stands in the explanation of the card
 const low=(p,lines=2,wide=42)=>{p.ctx.innerHeight=568;const rows=()=>p.text('message').split('\n').reduce((n,l)=>n+Math.ceil(l.length/wide),0);p.get('goal').getBoundingClientRect=()=>({top:300,bottom:348});p.get('message').getBoundingClientRect=()=>({top:rows()<=lines?300:280,bottom:345});return rows}
 {const l={...NONE,depot:[part('depot.a','Gummipuffer an der Verladekante',5),part('depot.b','Stromschiene des Krans',5)]},p=start(game([1,1,4],cost('depot',4,1)),l),rows=low(p);buy(p,2);assert.equal(news(p),'Neu: Gummipuffer an der Verladekante …');assert.equal(rows(),2);assert.match(p.text('message'),/^\+1 Lager · /);p.look(2).onclick();assert.match(p.text('dlgText'),/^Jetzt: [^\n]+\n[^\n]+\.\nSeitdem dazu: Gummipuffer an der Verladekante, Stromschiene des Krans\.\n/)}
 {const p=start(game([19,1,1],cost('mine',19,1)),NONE),rows=low(p);buy(p,0);assert.equal(news(p),'Ausbau: Verstärktes Gerüst');assert.equal(rows(),2);p.look(0).onclick();assert.ok(p.text('dlgText').includes(P.STAGES.mine[1].what.de));assert.doesNotMatch(p.text('dlgText'),/Seitdem/)}
 // the longest amounts: the unit of the cards, and still every figure
 {const p=start(game([85,500,500],cost('mine',85,315),33)),rows=low(p,2,39);buy(p,0,'max');assert.match(p.text('message'),/^\+315 Bergwerk · [\d.]+ → [\d.]+ Mrd\.\/s\nNeu: /);assert.equal(rows(),2)}
 // enough room: nothing is left out. An ordinary message that would reach into the picture gets the small type, a short one does not
 {const p=start(game([19,1,1],cost('mine',19,1)*3),NONE);low(p,4);buy(p,0);assert.equal(news(p),'Ausbau: Verstärktes Gerüst – '+P.STAGES.mine[1].what.de);low(p,0);p.clock(p.now()+6000);p.loop();buy(p,0);assert.equal(p.get('message').className,'news');low(p,9);p.clock(p.now()+6000);p.loop();buy(p,0);assert.equal(p.get('message').className,'')}
 console.log('PASS 3 — messages at milestones, small steps and jumps, shortened where the window is low; none for speed upgrades')}
// ---- loading, another save and a new game announce nothing and show the right stage at once
{const p=start(game([85,45,20]));assert.equal(p.text('message'),'');assert.deepEqual([0,1,2].map(i=>p.card(i)['.step'].textContent),['Ausbau 5/5','Ausbau 3/5','Ausbau 2/5']);const g0=p.sent().efGame
 p.click('import');p.get('dlgCode').value=G.serialize(game([1,60,1]));p.click('dlgYes');assert.equal(p.text('message'),'Stand geladen.');assert.notEqual(p.sent().efGame,g0,'told to the picture as another game');assert.equal(p.card(1)['.step'].textContent,'Ausbau 4/5')
 p.click('reset');p.click('dlgYes');assert.equal(p.text('message'),'Neue Fabrik.');assert.deepEqual([0,1,2].map(i=>p.card(i)['.step'].textContent),['Ausbau 1/5','Ausbau 1/5','Ausbau 1/5']);console.log('PASS 4 — nothing announced after loading, importing, starting anew')}
