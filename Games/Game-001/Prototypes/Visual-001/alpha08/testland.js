// "Testlandschaft" (ALPHA 08C), only for trying out: which landscape stands around the works, its number, the regional art and the picture quality.
// Not part of the game: it knows nothing of money, machines or the save, and keeps its choice under a key of its own. Without this file the game runs on.
//   alphaLand.start()          what the picture shows first, as text for the page of the picture (window.EFStartWorld in bridge.js)
//   alphaLand.connect({...})   the buttons in the settings -> { message(), answer(state), render() }
//   to the picture:   efWorld { n, record, art }  n counts the orders, the picture acts once on each; record null is the hand-made country of Alpha 07
//                     efQuality 'LOW', 'STANDARD' or 'HIGH'
//   from the picture: efLand { n, shown, seed, ok, art, wantsArt, reason, problems, diagnostics } (state of tools/handover/world/landscape.js)
// Kept in the browser: { record, art, quality, problem? }. A record that cannot be read or shown stays as it is until the player chooses anew.
const alphaLand=(()=>{
 const KEY='ef-alpha-landscape',MAX=4294967295,FORM={schema:1,generator:2,layout:'alpha07/1'},QUALITY=['LOW','STANDARD','HIGH']
 const NAME={original:'Originalwelt',alpine:'Alpen',lowland:'Flachland',arid:'Trockengebiet'},EXAMPLE={alpine:6,lowland:2,arid:5}       // seeds with a varied country, see procgen/README.md
 const store=f=>{try{return f(window.localStorage)}catch(e){return null}}
 const now={n:0,record:null,art:true,quality:null,problem:undefined}
 {const text=store(l=>l.getItem(KEY));if(text)try{const v=JSON.parse(text);if(v&&typeof v==='object'&&!Array.isArray(v)){if(v.record!==undefined)now.record=v.record;if(typeof v.art==='boolean')now.art=v.art;if(QUALITY.includes(v.quality))now.quality=v.quality;now.problem=v.problem}}catch(e){now.record={unreadable:text.slice(0,2000)}}}
 const keep=()=>store(l=>l.setItem(KEY,JSON.stringify({record:now.record,art:now.art,quality:now.quality,problem:now.problem})))
 const start=()=>JSON.stringify({n:now.n,record:now.record,art:now.art,quality:now.quality}).replace(/</g,'\\u003c')
 function connect({$,set,say,send,open}){
  const own=now.record&&EXAMPLE[now.record.biome]?now.record:null,draft={...EXAMPLE};let pick=own?own.biome:'original',state=null,wait=false,note='';if(own&&Number.isInteger(own.seed))draft[pick]=own.seed
  const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on)),name=(biome,seed)=>NAME[biome]+(biome==='original'?'':' · Nummer '+seed)
  // the number as the player typed it, or null
  const typed=()=>{const t=String($('landSeed').value).trim();return /^\d{1,10}$/.test(t)&&+t<=MAX?+t:null}
  function choose(biome){if(pick!=='original'&&typed()!==null)draft[pick]=typed();pick=biome;note='';if(biome!=='original')$('landSeed').value=String(draft[biome]);render()}
  function order(change,busy){Object.assign(now,change);now.problem=undefined;keep()
   if(!busy){now.n++;send();return}
   // a country takes a moment and nothing moves meanwhile: the factory is opened, the text painted, then the work starts
   wait=true;open();set($('loading'),'Landschaft wird gebaut …');$('loading').hidden=false;setTimeout(()=>{now.n++;send()},80);const n=now.n+1;setTimeout(()=>{if(now.n===n)ready()},12000)}
  function ready(){if(wait){wait=false;$('loading').hidden=true}}
  $('landApply').onclick=()=>{
   if(pick==='original')return order({record:null},true)
   const seed=typed();if(seed===null){note='Bitte eine ganze Zahl von 0 bis 4.294.967.295 eingeben.';return render()}
   draft[pick]=seed;note='';order({record:{...FORM,biome:pick,seed}},true)}
  $('landBack').onclick=()=>{choose('original');order({record:null},true)}
  $('landOther').onclick=()=>{let seed;do seed=1+Math.floor(Math.random()*99999);while(seed===typed());$('landSeed').value=String(seed);note='';render()}
  $('landSeed').oninput=()=>{if(note){note='';render()}}
  for(const k of Object.keys(NAME))$('land-'+k).onclick=()=>choose(k)
  for(const on of [true,false])$('art-'+(on?'on':'off')).onclick=()=>{if(now.art!==on){order({art:on},false);render()}}
  for(const q of QUALITY)$('quality-'+q).onclick=()=>{now.quality=q;keep();send();render()}
  if(own)$('landSeed').value=String(draft[pick])
  function answer(s){
   if(!s||typeof s!=='object'||s.n!==now.n)return
   ready();const old=state;state=s;if(old&&old.n===s.n&&old.ok===s.ok&&old.reason===s.reason)return
   if(s.reason){now.problem={reason:s.reason,problems:s.problems,diagnostics:s.diagnostics};keep()
    say(s.ok?'Einige Zeichnungen dieser Landschaft fehlen. Du siehst sie ohne die regionalen Zeichnungen.':'Diese Landschaft geht gerade nicht. Du siehst die Originalwelt. Dein Fortschritt ist unverändert.',5200)
   }else{if(now.problem){now.problem=undefined;keep()}if(old)say(name(s.shown,s.seed))}
   render()}
  function render(){
   for(const k of Object.keys(NAME))press('land-'+k,k===pick);$('landSeedRow').hidden=pick==='original'
   press('art-on',now.art);press('art-off',!now.art);for(const q of QUALITY)press('quality-'+q,q===(now.quality||'STANDARD'))
   const shown=state?name(state.shown,state.seed):'wird geladen …';set($('landNow'),'Zu sehen: '+shown)
   set($('landNote'),note||(state&&state.reason?(state.ok?'Ohne regionale Zeichnungen':'Die gewählte Landschaft ging nicht')+' (Grund: '+state.reason+').':''))}
  return {answer,render,message:()=>({efWorld:{n:now.n,record:now.record,art:now.art},...(now.quality?{efQuality:now.quality}:{})})}
 }
 return {start,connect}
})()
