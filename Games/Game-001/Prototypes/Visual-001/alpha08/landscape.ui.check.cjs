// ALPHA 08C: the section "Testlandschaft" of the packed page with a DOM stand-in: what is chosen, sent, kept and said. No layout, no drawing.
const assert=require('node:assert/strict'),{open,scripts}=require('./standin.cjs')
const page=process.argv[2]||__dirname+'/EF-Alpha08.html',KEY='ef-alpha-landscape',SAVE='ef-alpha-save',done=t=>console.log('PASS '+t)
const start=(m=new Map())=>{const jobs=[],P=open(page,{time:1.8e12,globals:{localStorage:{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)},setTimeout:(f,ms)=>{if(ms<5000)jobs.push(f);return 1}}})
 const run=()=>{while(jobs.length)jobs.shift()()},answer=land=>P.events.message({source:P.get('world').contentWindow,data:{efReady:1,efDay:1,efLand:land}}),type=v=>{P.get('landSeed').value=v;P.get('landSeed').oninput?.()}
 const first=()=>JSON.parse(P.get('world').srcdoc.match(/window\.EFStartWorld=(.*?)\n/)[1])
 return {...P,m,run,answer,type,first,world:()=>P.sent()?.efWorld,kept:()=>m.has(KEY)?JSON.parse(m.get(KEY)):null}}
const REC=(biome,seed)=>({schema:1,generator:2,layout:'alpha07/1',biome,seed}),J=v=>JSON.parse(JSON.stringify(v))
const ok=(n,r,art=true)=>({n,shown:r?r.biome:'original',seed:r?r.seed:null,ok:true,art,wantsArt:art,reason:null,problems:[],diagnostics:null})

{const P=start();P.loop();assert.deepEqual(J(P.first()),{n:0,record:null,art:true,quality:null});assert.deepEqual(J(P.world()),{n:0,record:null,art:true});assert(!P.m.has(KEY));P.answer(ok(0,null));P.click('settings');P.loop()
 assert.match(P.text('landNow'),/Originalwelt/);assert.equal(P.get('land-original')['aria-pressed'],'true');assert.equal(P.get('landSeedRow').hidden,true);assert.equal(P.get('quality-STANDARD')['aria-pressed'],'true');assert.equal(P.get('art-on')['aria-pressed'],'true');done('a game without a landscape record shows the original world and stores nothing')}

{const P=start();P.loop();P.answer(ok(0,null));P.run();P.loop();P.press('buy');P.card(0).button.onclick();const money=P.text('cash');assert.equal(money,'0 Geld');P.click('settings')
 for(const [biome,name] of [['alpine','Alpen'],['lowland','Flachland'],['arid','Trockengebiet']]){
  P.click('settings');P.click('land-'+biome);assert.equal(P.get('land-'+biome)['aria-pressed'],'true');assert.equal(P.get('landSeedRow').hidden,false);const seed=+P.get('landSeed').value;assert(Number.isInteger(seed)&&seed>0,'an example number stands there')
  const before=P.world().n,saved=P.m.get(SAVE);P.click('landApply');assert.equal(P.get('settingsView').hidden,true,'the factory is shown');assert.equal(P.get('loading').hidden,false);assert.match(P.text('loading'),/Landschaft/);assert.equal(P.world().n,before,'first the text is painted, then the work starts')
  P.run();assert.deepEqual(J(P.world()),{n:before+1,record:REC(biome,seed),art:true});assert.deepEqual(P.kept().record,REC(biome,seed));P.answer(ok(before,null));assert.equal(P.get('loading').hidden,false,'an older answer does not count')
  P.answer(ok(before+1,REC(biome,seed)));P.run();assert.equal(P.get('loading').hidden,true);P.loop();assert.equal(P.text('cash'),money);assert.equal(P.m.get(SAVE),saved);assert(!/landscape|biome|alpha07\/1/.test(P.m.get(SAVE)||''),'nothing of it in the save')
  P.click('settings');P.loop();assert.match(P.text('landNow'),new RegExp(name+'.*'+seed));P.click('factory')}
 const n=P.world().n;P.click('settings');P.click('landBack');P.run();assert.deepEqual(J(P.world()),{n:n+1,record:null,art:true});assert.equal(P.kept().record,null);done('three landscapes and back: sent once each, kept under a key of its own, money and save untouched')}

{const P=start();P.loop();P.click('settings');P.click('land-alpine');const n=P.world().n
 for(const v of ['','abc','-1','1.5','1e3','4294967296','99999999999','0x10',' ']){P.type(v);P.click('landApply');P.run();P.loop();assert.equal(P.world().n,n,'sent for '+v);assert(!P.m.has(KEY));assert.equal(P.get('settingsView').hidden,false);assert.match(P.text('landNote'),/0 bis 4\.294\.967\.295/)}
 for(const v of ['0','4294967295',' 7 ']){P.click('settings');P.click('settings');P.get('settingsView').hidden&&P.click('settings');P.type(v);assert.equal(P.text('landNote'),'');P.click('landApply');P.run();assert.equal(P.world().record.seed,+v)}
 const seen=new Set();P.click('settings');for(let i=0;i<30;i++){P.click('landOther');const v=P.get('landSeed').value;assert(/^\d{1,10}$/.test(v)&&+v>0&&+v<=4294967295);seen.add(v)}assert(seen.size>25);assert.equal(P.world().record.seed,7,'another number alone changes nothing yet');done('only whole numbers from 0 to 4294967295 are taken; another number can be drawn')}

{const m=new Map([[KEY,JSON.stringify({record:REC('arid',5),art:false,quality:'LOW'})]]),P=start(m);P.loop();assert.deepEqual(J(P.first()),{n:0,record:REC('arid',5),art:false,quality:'LOW'});assert.deepEqual(J(P.world()),{n:0,record:REC('arid',5),art:false});assert.equal(P.sent().efQuality,'LOW')
 P.answer(ok(0,REC('arid',5),false));P.click('settings');P.loop();assert.equal(P.get('land-arid')['aria-pressed'],'true');assert.equal(P.get('landSeed').value,'5');assert.equal(P.get('art-off')['aria-pressed'],'true');assert.equal(P.get('quality-LOW')['aria-pressed'],'true')
 P.click('art-on');P.run();assert.deepEqual(J(P.world()),{n:1,record:REC('arid',5),art:true});assert.equal(P.get('settingsView').hidden,false,'art and quality are changed without leaving the settings');P.click('quality-HIGH');assert.equal(P.sent().efQuality,'HIGH');assert.equal(P.world().n,1,'quality builds no country');assert.deepEqual(P.kept(),{record:REC('arid',5),art:true,quality:'HIGH'});done('the choice is there again after the next start; art and quality act at once')}

{const m=new Map(),P=start(m);P.loop();P.answer(ok(0,null));P.run();P.click('settings');P.click('land-lowland');P.click('landApply');P.run();const r=P.world().record,cash=P.text('cash')
 P.answer({n:1,shown:'original',seed:null,ok:false,art:false,wantsArt:true,reason:'invalid',problems:['no way through'],diagnostics:{seed:2}});P.run();assert.equal(P.get('loading').hidden,true);assert.match(P.text('message'),/Originalwelt/);assert.match(P.text('message'),/Fortschritt/);assert.equal(P.text('cash'),cash)
 assert.deepEqual(P.kept().record,J(r),'the request is kept');assert.equal(P.kept().problem.reason,'invalid');assert.deepEqual(P.kept().problem.problems,['no way through']);P.click('settings');P.loop();assert.match(P.text('landNow'),/Originalwelt/);assert.match(P.text('landNote'),/invalid/)
 P.click('landApply');P.run();P.answer({n:2,shown:'lowland',seed:2,ok:true,art:false,wantsArt:true,reason:'art',problems:['view: no drawing'],diagnostics:null});P.run();assert.match(P.text('message'),/[Zz]eichnung/);assert.equal(P.kept().problem.reason,'art')
 P.click('settings');P.click('landApply');P.run();P.answer(ok(3,r));assert.equal(P.kept().problem,undefined,'solved');done('a landscape that cannot be shown: short message, progress and request kept, reason recorded')}

for(const text of ['{"record":','[]','"x"','null','{"record":{"schema":9,"biome":"</script><b>"},"art":true,"quality":"ULTRA"}']){const m=new Map([[KEY,text]]),P=start(m);P.loop();const f=P.first();assert.equal(typeof f.art,'boolean');assert.equal(f.quality,null);P.loop();assert.equal(m.get(KEY),text,'what was there stays until the player chooses anew')
 if(text.startsWith('{"record":{'))assert.equal(f.record.biome,'</script><b>');for(const s of scripts(P.html))assert(!s.includes('<b>"'));assert.equal(P.text('cash').includes('Geld'),true)}
{const no=()=>{throw new Error('denied')},P=open(page,{time:1.8e12,globals:{localStorage:{getItem:no,setItem:no,removeItem:no}}});P.loop();assert.equal(P.sent().efWorld.record,null);P.click('settings');P.click('land-arid');P.click('landBack')}
done('an unreadable or foreign record harms nothing; without storage the choice holds until the page closes')
