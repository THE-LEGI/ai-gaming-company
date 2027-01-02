'use strict';
// Web Crypto only. The signed metadata fixes the exact commit, version, path and SHA-256.
const AlphaChannel = (() => {
  const root='https://raw.githubusercontent.com/THE-LEGI/ai-gaming-company/';
  const base='Games/Game-001/Prototypes/Visual-001/';
  const feed=root+'alpha10p-android/'+base+'alpha10p/channel/latest.json';
  const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
  const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  async function check(envelope,pem,minimum){
    const key=await crypto.subtle.importKey('spki',bytes(pem),algorithm,false,['verify']);
    if(!await crypto.subtle.verify(algorithm,key,bytes(envelope.signature),new TextEncoder().encode(envelope.payload)))throw Error('Signatur ungültig');
    const m=JSON.parse(envelope.payload);
    if(m.channel!=='ef-alpha' || m.shell!==1 || !Number.isSafeInteger(m.build) || m.build<minimum ||
       !/^[a-f0-9]{40}$/.test(m.commit)||!/^alpha[0-9]+\/EF-[a-zA-Z0-9._-]+\.html$/.test(m.path)||
       !/^[0-9a-f]{64}$/.test(m.sha256)||!Number.isInteger(m.size)||m.size<1||m.size>16000000||
       typeof m.label!=='string'||typeof m.notes!=='string')throw Error('Unpassende Version');
    return m;
  }
  async function verify(m,buffer){
    const hash=await crypto.subtle.digest('SHA-256',buffer);
    if(buffer.byteLength!==m.size||Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')!==m.sha256)throw Error('Spieldatei beschädigt');
    return new TextDecoder('utf-8',{fatal:true}).decode(buffer);
  }
  async function download(url,limit){
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),45000);
    try{
      const response=await fetch(url,{signal:ctl.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
      if(!response.ok||Number(response.headers.get('Content-Length'))>limit)throw Error('Download fehlgeschlagen');
      const buf=await response.arrayBuffer();
      if(buf.byteLength>limit)throw Error('Zu groß');
      return buf;
    }finally{clearTimeout(timer)}
  }
  const gameUrl=m=>root+m.commit+'/'+base+m.path;
  // Each install gets its own storage slot. Reverting never feeds a newer save to older code.
  function prepare(html,slot){
    if(!/^ef-alpha10(?:-[a-f0-9]{24})?$/.test(slot)||!html.includes("NAME='ef-alpha10'")||!html.includes('id="settingsView"')||!html.includes("addEventListener('pagehide',save)"))throw Error('Spielstandformat nicht unterstützt');
    return html.replace(/ef-alpha10/g,slot).replace("addEventListener('pagehide',save)",
    "window.saveForAlphaUpdate=()=>{if(!loaded||blocked||!one.ready()||unread10)return false;save();return saved==='saved'&&!store.ahead(s)};addEventListener('pagehide',save)");
  }
  function migrate(storage,source,target){
    if(source===target||storage.getItem(target+'-save')!==null)throw Error('Speicher belegt');
    for(const suffix of ['-profile','-landscape','-reset','-save']){
      const value=storage.getItem(source+suffix);
      if(suffix==='-save'&&!value)throw Error('Kein Spielstand');
      if(value!==null){
        storage.setItem(target+suffix,value);
        if(storage.getItem(target+suffix)!==value)throw Error('Speicherfehler');
      }
    }
  }
  return {feed,check,verify,download,gameUrl,prepare,migrate};
})();
if(typeof module!=='undefined')module.exports=AlphaChannel;
