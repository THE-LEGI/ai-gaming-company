// Disposable landscape data, separate from the save and update databases.
window.EFMap=(()=>{
 const records=new Map(),dirty=new Set(),stats={hit:[],miss:[],written:0,failed:false};
 let db,alarm;
 const stamp='10G1-dorf-land-v1|';
 function check(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  return h>>>0
 }
 function prepare(){return new Promise(done=>{
  const timer=setTimeout(()=>{stats.failed=true;done()},750);
  const end=()=>{clearTimeout(timer);done()};
  try{
   const r=indexedDB.open('ef-dorf-land',1);
   r.onupgradeneeded=()=>r.result.createObjectStore('maps',{keyPath:'slot'});
   r.onblocked=r.onerror=()=>{stats.failed=true;end()};
   r.onsuccess=()=>{
    db=r.result;db.onversionchange=()=>{db.close();db=null};
    try{
     const req=db.transaction('maps').objectStore('maps').getAll(null,4);
     req.onerror=()=>{stats.failed=true;end()};
     req.onsuccess=()=>{
      for(const row of req.result)if(!records.has(row.slot)&&typeof row.text==='string'&&row.text.length<=2400000&&typeof row.key==='string'&&row.key.startsWith(stamp))records.set(row.slot,row);
      end()
     }
    }catch(_){stats.failed=true;end()}
   }
  }catch(_){stats.failed=true;end()}
 })}
 function flush(){
  if(!db||!dirty.size)return;
  try{
   const tx=db.transaction('maps','readwrite'),list=Array.from(dirty);
   for(const slot of list)tx.objectStore('maps').put(records.get(slot));
   dirty.clear();tx.oncomplete=()=>stats.written+=list.length;
   tx.onabort=()=>stats.failed=true
  }catch(_){stats.failed=true}
 }
 addEventListener('pagehide',flush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 function use(slot,key,create,valid){
  if(!db)return create();
  key=stamp+key;
  const row=records.get(slot);
  if(row&&row.key===key)try{
   if(check(key+row.text)===row.sum){
    const value=JSON.parse(row.text);
    if(valid(value)){if(stats.hit.length<20)stats.hit.push(slot);return value}
   }
  }catch(_){}
  if(stats.miss.length<20)stats.miss.push(slot);
  const value=create();
  try{
   if(valid(value)){
    const text=JSON.stringify(value);
    if(text.length<=2400000){
      records.set(slot,{slot,key,text,sum:check(key+text)});dirty.add(slot);
      clearTimeout(alarm);alarm=setTimeout(flush,150)
    }
   }
  }catch(_){stats.failed=true}
  return value
 }
 return {prepare,use,stats,flush}
})();
