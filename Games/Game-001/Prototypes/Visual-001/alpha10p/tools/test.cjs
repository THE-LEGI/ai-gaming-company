const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const C=require('../channel.js'),read=p=>fs.readFileSync(p,'utf8');
(async()=>{
 const env=JSON.parse(read('channel/latest.json'));
 const pub=read('update-public.pem').split('\n').filter(l=>!l.startsWith('-')).join('');
 const m=await C.check(env,pub,1);
 await assert.rejects(C.check({...env,payload:env.payload+' '},pub,1),/Signatur/);
 await assert.rejects(C.check(env,pub,m.build+1),/Version/);
 const buf=fs.readFileSync(process.argv[2]);
 const html=await C.verify(m,buf);
 const wrong=Buffer.from(buf);wrong[3]^=1;
 await assert.rejects(C.verify(m,wrong),/beschädigt/);
 const collect=s=>Array.from(s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),x=>x[1]);
 const scripts=collect(read('out/index.html'));assert.equal(scripts.length,2);
 new vm.Script(scripts.join('\n'));
 const embedded=JSON.parse(scripts[1].split('const bundled=')[1].split(',pub=')[0]);
 assert.equal(require('node:crypto').createHash('sha256').update(embedded).digest('hex'),'856ca4efba03387c2e729b94a5beae6549346d0e483612fcea1b3f81f0c4cfea');
 const slot='ef-alpha10-'+'a'.repeat(24);
 for(const game of [html,embedded]){
   const page=C.prepare(game,slot);
   assert(page.includes('window.saveForAlphaUpdate='));
   assert(page.includes("NAME='"+slot+"'"));
   const parts=collect(page);assert(parts.length>=10);
   for(const part of parts)new vm.Script(part);
 }
 const map=new Map([['ef-alpha10-save','sample'],['ef-alpha10-profile','first']]);
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 C.migrate(storage,'ef-alpha10',slot);
 assert.equal(storage.getItem(slot+'-save'),'sample');
 assert.equal(storage.getItem(slot+'-profile'),'first');
 storage.setItem(slot+'-save','changed');
 assert.equal(storage.getItem('ef-alpha10-save'),'sample');
 assert.throws(()=>C.migrate(storage,'ef-alpha10',slot),/belegt/);
 assert.throws(()=>C.migrate({...storage,setItem(){throw Error('quota')}},slot,'other'),/quota/);
 assert.equal(storage.getItem(slot+'-save'),'changed');
 assert.throws(()=>C.prepare('',slot));
 assert.throws(()=>C.prepare(html,'production'));
 console.log('PASS signed feed, tampering, version, digest, host and game syntax, save slots, quota, compatibility');
})().catch(err=>{console.error(String(err).slice(0,350));process.exitCode=1})
