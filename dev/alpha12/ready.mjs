// Read-only view of the Alpha 12 work order. Never infers approval from a commit.
import { readFileSync } from 'node:fs';
const rows=readFileSync(new URL('./PLAN.md',import.meta.url),'utf8').split('\n')
  .filter(line=>/^\| [IWGA]\d+ \|/.test(line))
  .map(line=>{
    const [,id,needs,goal]=line.split('|').map(v=>v.trim());
    return {id,needs:needs==='frei'?[]:needs.split(/\s+/),goal}
  });
const byId=new Map(rows.map(r=>[r.id,r]));
if(byId.size!==24||rows.length!==24)throw Error('Missing or duplicate tasks');
function check(id,path=[]){
  if(!byId.has(id)||path.includes(id))throw Error([...path,id].join(' -> '));
  for(const k of byId.get(id).needs)check(k,[...path,id])
}
for(const {id} of rows)check(id);
const done=new Set(process.argv.slice(2));
for(const id of done){
  check(id);
  for(const k of byId.get(id).needs)if(!done.has(k))throw Error(id+' needs '+k)
}
for(const r of rows)if(!done.has(r.id)&&r.needs.every(k=>done.has(k)))console.log(r.id+' '+r.goal)
