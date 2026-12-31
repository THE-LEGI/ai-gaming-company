// Evidence pictures of ALPHA 09A, taken from the packed game itself and reached with real taps; only a small letter in the corner is added.
//   node pictures09a.cjs <folder> [page]      PART=looks|night|lod|settings|small for one part
// a the works with one machine · b c d e f the open furnace in the five looks · g look 5 at night · h look 3 in rain · i lowland with dynamic detail · j the setting · k l the open furnace at 320x568 and 360x740
// exploration · m the settings "Testlandschaft" · n inspection at 300 %      small: b, e and m also at 320x568, 360x640 and 360x740
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),page=require('./page.cjs'),G=require('../../../Development/web/game-core.js')
const out=path.resolve(process.argv[2]||__dirname+'/evidence09a'),html=fs.readFileSync(path.resolve(process.argv[3]||__dirname+'/EF-Alpha09.html'),'utf8'),URL_='https://alpha.test/',T0=Date.UTC(2027,0,5,11),PART=process.env.PART,SEED={alpine:6,lowland:2,arid:5}
const game=n=>{const s=G.newState(T0);const far=Math.max(...n)>1;if(far){s.totalEarned=9e6;s.research=G.RESEARCH_IDS.slice(0,2);s.money=5e14}n.forEach((c,i)=>{const m=s.machines[G.MACHINE_IDS[i]];m.count=c;m.level=c<20?0:c<60?1:2});G.updateCompany(s);G.stageSeen(s);return s}
const letter=(p,t)=>p.evaluate(t=>{document.getElementById('letter')?.remove();if(!t)return;const d=document.createElement('div');d.id='letter';d.textContent=t;d.style.cssText='position:fixed;left:7px;bottom:4px;z-index:99999;font:600 15px system-ui;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none';document.body.append(d)},t)
;(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch()
 const open=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:true,isMobile:true,locale:'de-DE',timezoneId:'Europe/Berlin'});await c.route(URL_+'**',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
  await p.clock.install({time:T0});await p.clock.pauseAt(T0+1000);const {$,tap,row}=page(p),run=s=>p.clock.runFor(s*1000),world=(fn,...a)=>p.evaluate('(()=>{const F=document.getElementById("world").contentWindow,E=F.EFWorldPage;return ('+fn+')(...'+JSON.stringify(a)+')})()'),real=ms=>new Promise(f=>setTimeout(f,ms))
  await p.goto(URL_);await p.waitForFunction(()=>document.getElementById('saveStatus')?.textContent!=='Wird geladen …'&&document.getElementById('world').contentWindow?.EFWorldPage,null,{timeout:120000});await run(1)
  // messages between page and picture arrive in real time, not on the clock of the page
  const going=async()=>{const t=await world('()=>E.S.t');for(let i=0;i<50;i++){await run(.1);if(await world('()=>E.S.t')>t+.05)return;await real(40)}throw new Error('the picture stands still')}
  const load=async n=>{await tap('import');await p.fill('#dlgCode',G.serialize(game(n)));await run(.7);await $('dlgYes').tap();await run(1);await $('factory').tap();await going();await run(5)},light=async l=>{await tap('settings');await tap('theme-'+l);await $('factory').tap();await going();await run(2.5)}
  const country=async id=>{await tap('settings');await $('land-'+id).tap();await $('landApply').tap();for(let i=0;i<80;i++){await run(.1);await real(25);if(await world('id=>E.landscape.shown===id',id)&&await $('loading').isHidden())break}if(await world('()=>E.landscape.shown')!==id)throw new Error(id+' is not shown');await run(6)}
  const settled=async()=>{for(let i=0;i<40&&await world('()=>!E.R.land.settled()||F.document.getElementById("cv").classList.contains("dim")');i++)await run(.2)}
  const shot=async(name,l)=>{await settled();await run(.4);await letter(p,l||name[0]);await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:86});await letter(p,null);console.log(name)}
  return {c,p,$,tap,row,run,world,load,light,country,shot,going}}
 const furnace=async(X,z)=>{await X.world('z=>{const f=E.R.focusOf("furnace");E.cam.place(f.b,z)}',z||2.6);await X.run(4)}
 const parts={
 looks:async()=>{const X=await open(412,915);await X.light('day');await X.load([1,1,1]);await X.shot('a');let i=0;for(const n of [1,20,40,60,80]){await X.load([n,n,n]);await furnace(X);await X.shot('bcdef'[i++])}await X.c.close()},
 night:async()=>{const X=await open(412,915);await X.light('night');await X.load([80,80,80]);await X.run(45);await furnace(X);await X.shot('g');await X.light('day');await X.load([40,40,40]);await X.world('()=>E.env.setPreset("regen",true)');await furnace(X);await X.shot('h');await X.c.close()},
 lod:async()=>{const X=await open(412,915);await X.light('day');await X.load([60,60,60]);await X.country('lowland');await X.tap('settings');await X.$('lod-on').tap();await X.run(1);await X.$('factory').tap();await X.going();await X.run(3);await X.shot('i');
  await X.tap('settings');await X.p.evaluate(()=>{const t=document.getElementById('testland');document.getElementById('panel').scrollTop+=t.getBoundingClientRect().top-70});await letter(X.p,'j');await X.p.screenshot({path:out+'/j.jpg',type:'jpeg',quality:86});console.log('j');await X.c.close()},
 small:async()=>{for(const [w,h,l] of [[320,568,'k'],[360,740,'l']]){const X=await open(w,h);await X.light('day');await X.load([40,40,40]);await furnace(X,2.4);await X.shot(l);await X.c.close()}}}
 for(const k of Object.keys(parts))if(!PART||PART===k)await parts[k]()
 await b.close()})().catch(e=>{console.error(e);process.exit(1)})
