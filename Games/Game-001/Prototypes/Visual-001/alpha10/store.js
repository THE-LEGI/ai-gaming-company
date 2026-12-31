// The Alpha save. Format, revisions, backup copy and the choice between the two are those of version 8.1
// (Development/web/game-core.js and saves.js, read at build time); only the names are Alpha's own, so a production save is
// never read, changed or migrated. No screen access here.
//   env: { local(): a Storage, idb(): an IDBFactory, now(): milliseconds }. Each may throw or return nothing.
function alphaStore(G,Saves,env,NAME='ef-alpha10'){
 const SAVE=NAME+'-save',ASIDE=NAME+'-save-unreadable',RESET=NAME+'-reset',DATABASE=NAME+'-backup',MAX_TEXT=200000
 // saves.js names the production database itself; the factory handed to it opens Alpha's database instead
 const backup=Saves.store(()=>{const idb=env.idb();return {open:(_,version)=>idb.open(DATABASE,version)}})
 const CHECK={usable:t=>!!G.deserialize(t,env.now()),damaged:t=>G.isDamaged(t),progress:t=>{const s=G.deserialize(t,env.now());return s?s.totalEarned:-1}}
 let revision=null,blocked=null,written=null,copying=false,queued=null
 const local=fn=>{try{return {ok:true,v:fn(env.local())}}catch(e){return {ok:false,v:null}}}
 const get=key=>local(l=>l.getItem(key)).v||null
 const lastReset=()=>{const at=Number(get(RESET));return at>0&&isFinite(at)?at:0}
 const persistent=()=>local(l=>{l.setItem(NAME+'-probe','1');l.removeItem(NAME+'-probe')}).ok
 // keeps a text the game cannot use (completely); earlier ones stay
 function aside(text){local(l=>{let key=ASIDE;while(l.getItem(key)!==null){if(l.getItem(key)===text)return;key+='+'}l.setItem(key,text)})}
 // what the game keeps beside the core state: play time and the chosen quantity
 function extraOf(text){
  let a;try{a=JSON.parse(text).alpha}catch(e){}
  return {played:a&&a.played>0&&isFinite(a.played)?a.played:0,qty:a&&(a.qty===10||a.qty==='max')?a.qty:1}
 }
 // ALPHA 10G: the economy and the places of the buildings lie in the same text as the game: one save, always of one moment
 const open=text=>({state:G.deserialize(text,env.now()),extra:{...extraOf(text),raw:rawOf(text)}})
 function rawOf(text){try{const a=JSON.parse(text);return a.economy?{economy:a.economy,g10:a.g10}:null}catch(e){return null}}
 function textOf(state,extra){const raw=JSON.parse(G.serialize(state)),{raw:keep,...alpha}=extra;raw.alpha=alpha;if(keep){raw.economy=keep.economy;raw.g10=keep.g10}return Saves.stamp(JSON.stringify(raw),revision)}

 // kind: 'new', 'loaded', 'repaired' (a broken value was replaced), 'recovered' (from the backup copy), 'blocked' (a save is
 // there but cannot be read: nothing is written until startNew() or reset())
 function decide(stored,hot){
  const found=Saves.open(stored,CHECK),copy=found&&found.revision.generation>=lastReset()?found:null
  const texts=[hot,get(SAVE)].filter(Boolean),at=t=>({text:t,revision:Saves.revisionOf(t)}),
   primary=texts.filter(t=>CHECK.usable(t)).sort((a,b)=>Saves.order(at(b),at(a),CHECK.progress))[0]||texts[0]||null      // the later one: the page may have saved once more after handing over
  const choice=Saves.choose(primary,copy,CHECK),fromStorage=choice.from==='copy'||primary===get(SAVE)   // not merely handed over by the page
  if(choice.from==='copy'){
   texts.forEach(t=>{if(!Saves.intact(t,CHECK))aside(t)})
   revision={...copy.revision}
   return {kind:'recovered',why:choice.why,fromStorage,...open(copy.text)}
  }
  if(choice.from==='primary'){
   const broken=G.isDamaged(primary);if(broken)aside(primary)
   revision=Saves.revisionOf(primary)||Saves.first(lastReset())
   return {kind:broken?'repaired':'loaded',fromStorage,...open(primary)}
  }
  revision=Saves.first(lastReset())
  if(primary){blocked=primary;return {kind:'blocked',raw:primary,state:null,extra:extraOf('')}}
  return {kind:'new',state:null,extra:extraOf('')}
 }
 // another window has stored a later game than this one holds
 function ahead(state){
  const there=get(SAVE);if(blocked||!there||there===written||!CHECK.usable(there))return false
  const r=Saves.revisionOf(there)
  return !!r&&Saves.order({text:there,revision:r},{text:G.serialize(state),revision},CHECK.progress)>0
 }
 function load(hot,done){
  let stored
  backup.visit(s=>{stored=s},()=>done(decide(stored,hot)),true)
 }

 const api={load,persistent,ahead,onCopy:null}
 function copy(text){queued=text;if(!copying)send()}
 function send(){
  const text=queued,mine={text,revision:Saves.revisionOf(text)};queued=null;copying=true
  backup.visit(stored=>{
   const there=Saves.open(stored,CHECK)
   return there&&Saves.order(mine,there,CHECK.progress)<0?null:Saves.record(text,'')
  },how=>{copying=false;if(api.onCopy)api.onCopy(how);if(queued)send()})
 }
 // 'saved', 'failed' (the storage refused; the copy is still tried), 'off' (blocked) or 'stale' (another window is further)
 api.write=(state,extra)=>{
  if(blocked)return 'off'
  if(ahead(state))return 'stale'
  const there=get(SAVE)
  if(there&&there!==written&&!CHECK.usable(there))aside(there)
  revision.number++
  const text=textOf(state,extra)
  if(!Saves.intact(text,CHECK))return 'failed'
  const ok=local(l=>l.setItem(SAVE,text)).ok
  if(ok)written=text
  copy(text)
  return ok?'saved':'failed'
 }
 // takes over what another window has stored
 api.adopt=()=>{const there=get(SAVE);if(!there||!CHECK.usable(there))return null;revision=Saves.revisionOf(there)||revision;written=there;return open(there)}
 api.startNew=()=>{if(blocked){aside(blocked);blocked=null}}
 // a new game of a later generation: no save and no copy from before wins against it
 api.reset=(state,extra)=>{
  api.startNew()
  revision=Saves.afterReset(Math.max(lastReset(),revision?revision.generation:0),env.now())
  local(l=>l.setItem(RESET,String(revision.generation)))
  written=get(SAVE)
  return api.write(state,extra)
 }
 // the save as a text the player can keep and give back (fallback where the browser keeps nothing)
 api.code=(state,extra)=>textOf(state,extra)
 api.read=code=>{
  const text=String(code).trim()
  return text&&text.length<=MAX_TEXT&&CHECK.usable(text)&&!CHECK.damaged(text)?open(text):null
 }
 return api
}
if(typeof module!=='undefined')module.exports=alphaStore
