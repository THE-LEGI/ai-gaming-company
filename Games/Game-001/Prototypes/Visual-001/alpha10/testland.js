// "Testlandschaft" (ALPHA 08C), only for trying out: which landscape stands around the works, its number, the regional art, the soft level of detail (ALPHA 09A) and the picture quality.
// Not part of the game: it knows nothing of money, machines or the save, and keeps its choice under a key of its own. Without this file the game runs on.
//   alphaLand.start()          what the picture shows first, as text for the page of the picture (window.EFStartWorld in bridge.js)
//   alphaLand.connect({...})   the buttons in the settings -> { message(), answer(state, lod), render(), busy() }; busy: the text "Landschaft wird gebaut" stands there
//   to the picture:   efWorld { n, record, art }  n counts the orders, the picture acts once on each; record null is the hand-made country of Alpha 07
//                     efQuality 'LOW', 'STANDARD' or 'HIGH'
//                     efLod true or false
//                     efVeil true or false: ground fog over unknown land (efKnown, the known areas, comes from the game itself)
//   from the picture: efLand { n, shown, seed, ok, art, wantsArt, reason, problems, diagnostics } (state of tools/handover/world/landscape.js)
//                     efLod { want, on, failed }  want: the last efLod it has acted on; failed: why the picture went on without it
// Kept in the browser: { record, art, quality, problem?, lod? }. lod: true, or not there at all; anything else means off. A record that cannot be read or shown stays as it is until the player chooses anew.
const alphaLand=(()=>{
 const KEY='ef-alpha10-landscape',OLDER='ef-alpha-landscape',MAX=4294967295,FORM={schema:1,generator:2,layout:'alpha07/1'},QUALITY=['LOW','STANDARD','HIGH']
 const NAME={original:'Originalwelt',alpine:'Alpen',lowland:'Flachland',arid:'Trockengebiet'},EXAMPLE={alpine:6,lowland:2,arid:5}       // seeds with a varied country, see procgen/README.md
 const store=f=>{try{return f(window.localStorage)}catch(e){return null}}
 // a record is a few short plain values; anything else (foreign or damaged storage) is only kept as text and never goes to the picture
 const small=v=>v===null||typeof v!=='object'&&String(v).length<=2000,flat=r=>small(r)||!Array.isArray(r)&&Object.keys(r).length<=12&&Object.values(r).every(small)
 const now={n:0,record:null,art:true,quality:null,problem:undefined,lod:false,veil:true}
 {const text=store(l=>l.getItem(KEY)||l.getItem(OLDER));if(text)try{const v=JSON.parse(text);if(v&&typeof v==='object'&&!Array.isArray(v)){if(v.record!==undefined)now.record=flat(v.record)?v.record:{unreadable:text.slice(0,2000)};if(typeof v.art==='boolean')now.art=v.art;now.lod=v.lod===true;now.veil=v.veil!==false;if(QUALITY.includes(v.quality))now.quality=v.quality;now.problem=v.problem}}catch(e){now.record={unreadable:text.slice(0,2000)}}}
 const keep=()=>store(l=>l.setItem(KEY,JSON.stringify({record:now.record,art:now.art,quality:now.quality,problem:now.problem,lod:now.lod||undefined,veil:now.veil?undefined:false})))
 const start=()=>JSON.stringify({n:now.n,record:now.record,art:now.art,quality:now.quality,lod:now.lod||undefined,veil:now.veil}).replace(/</g,'\\u003c')
 function connect({$,set,say,send,open,world}){
  const own=now.record&&Object.keys(EXAMPLE).includes(now.record.biome)?now.record:null,draft={...EXAMPLE};let pick=own?own.biome:'original',state=null,wait=0,begin,limit,note='',lost=false;if(own&&Number.isInteger(own.seed)&&own.seed>=0&&own.seed<=MAX)draft[pick]=own.seed
  const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on)),name=(biome,seed)=>NAME[biome]+(biome==='original'?'':' · Nummer '+seed)
  // the number as the player typed it, or null
  const typed=()=>{const t=String($('landSeed').value).trim();return /^\d{1,10}$/.test(t)&&+t<=MAX?+t:null}
  function choose(biome){if(pick!=='original'&&typed()!==null)draft[pick]=typed();pick=biome;note='';if(biome!=='original')$('landSeed').value=String(draft[biome]);render()}
  function order(change,busy){Object.assign(now,change);now.problem=undefined;keep()
   if(!busy){now.n++;send();return}
   // a country takes a moment and nothing moves meanwhile: the factory is opened, the text painted, then the work starts. The text stays until the answer
   // to this very order (`wait` is its number), or 12 s at most; of two quick orders only the last is sent
   wait=now.n+1;clearTimeout(begin);clearTimeout(limit);open();set($('loading'),'Landschaft wird gebaut …');$('loading').hidden=false;begin=setTimeout(()=>{now.n++;send()},80);limit=setTimeout(ready,12000)}
  function ready(){if(wait){wait=0;clearTimeout(limit);$('loading').hidden=true}}
  $('landApply').onclick=()=>{
   if(pick==='original')return world(null)
   const seed=typed();if(seed===null){note='Bitte eine ganze Zahl von 0 bis 4.294.967.295 eingeben.';return render()}
   draft[pick]=seed;note='';world({...FORM,biome:pick,seed})}
  $('landBack').onclick=()=>{choose('original');world(null)}
  $('landOther').onclick=()=>{let seed;do seed=1+Math.floor(Math.random()*99999);while(seed===typed());$('landSeed').value=String(seed);note='';render()}
  $('landSeed').oninput=()=>{if(note){note='';render()}}
  $('landSeed').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('landApply').onclick()}}
  // an on-screen keyboard takes the lower part of the window: the field that is typed in stays in sight, with the note and the button below it (scroll-margin in style.css)
  window.visualViewport?.addEventListener('resize',()=>{const e=$('landSeed');if(document.activeElement===e)e.scrollIntoView({block:'nearest'})})
  for(const k of Object.keys(NAME))$('land-'+k).onclick=()=>choose(k)
  for(const on of [true,false])$('art-'+(on?'on':'off')).onclick=()=>{if(now.art!==on){order({art:on},false);render()}}
  // the same country, only another way to keep its picture: no order, no waiting text
  for(const on of [true,false])$('lod-'+(on?'on':'off')).onclick=()=>{if(now.lod!==on||lost){now.lod=on;lost=false;keep();send();render()}}
  // the fog over unknown land (ALPHA 12 I6): the same country, only another way to show it
  for(const on of [true,false])$('veil-'+(on?'on':'off')).onclick=()=>{if(now.veil!==on){now.veil=on;keep();send();render()}}
  for(const q of QUALITY)$('quality-'+q).onclick=()=>{now.quality=q;keep();send();render()}
  if(own)$('landSeed').value=String(draft[pick])
  function answer(s,lod){
   if(lod&&lod.want===true&&lod.failed&&now.lod){now.lod=false;lost=true;keep();say('Dynamische Details gehen gerade nicht. Das normale Bild läuft weiter.');render()}
   if(!s||typeof s!=='object'||s.n!==now.n||s.n<wait)return
   ready();const old=state;state=s;if(old&&old.n===s.n&&old.ok===s.ok&&old.reason===s.reason)return
   if(s.reason){now.problem={reason:s.reason,problems:s.problems,diagnostics:s.diagnostics};keep()
    say(s.ok?'Bilder fehlen: Du siehst die Landschaft ohne die regionalen Zeichnungen.':'Landschaft geht gerade nicht. Du siehst die Originalwelt, dein Fortschritt bleibt.',5200)       // two lines at most on the narrowest screen: the picture stays free
   }else{if(now.problem){now.problem=undefined;keep()}if(old)say(name(s.shown,s.seed))}
   render()}
  const WHY={record:'Die gespeicherte Angabe ist unlesbar.',missing:'Ein Teil des Programms fehlt.',layout:'Sie gehört zu einem anderen Werk.',config:'Diese Angabe gibt es nicht.',version:'Sie stammt aus einer anderen Version.',invalid:'Mit dieser Nummer kam nichts Brauchbares heraus.',error:'Beim Bauen ist ein Fehler aufgetreten.'}
  function render(){
   for(const k of Object.keys(NAME))press('land-'+k,k===pick);$('landSeedRow').hidden=pick==='original'
   $('landSeed').setAttribute('aria-invalid',String(!!note));press('art-on',now.art);press('art-off',!now.art);press('lod-on',now.lod);press('lod-off',!now.lod);press('veil-on',now.veil);press('veil-off',!now.veil);set($('lodNote'),lost?'Ging nicht und ist wieder aus.':'Weichere Übergänge beim Zoomen.');for(const q of QUALITY)press('quality-'+q,q===(now.quality||'STANDARD'))
   const shown=state?name(state.shown,state.seed):'wird geladen …';set($('landNow'),'Zu sehen: '+shown)
   set($('landNote'),note||(state&&state.reason?(state.ok?'Ohne regionale Zeichnungen: ':'Die gewählte Landschaft ging nicht: ')+(WHY[state.reason]||'Beim Zeichnen ist ein Fehler aufgetreten.'):''))}
  return {answer,render,busy:()=>!!wait,record:()=>now.record,show:record=>{if(JSON.stringify(record)!==JSON.stringify(now.record)){choose(record?record.biome:'original');order({record},true)}},message:()=>({efWorld:{n:now.n,record:now.record,art:now.art},efLod:now.lod,efVeil:now.veil,...(now.quality?{efQuality:now.quality}:{})})}
 }
 return {start,connect}
})()
