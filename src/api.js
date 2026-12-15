const reply=(data,status=200)=>Response.json({...data,now:Date.now()},{status,headers:{'Cache-Control':'no-store'}})
const hex=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
const actions=['accept','ask','cancel','done','start','delay','undo'],maxBody=4096,maxExtra=30*60000,expiry=7*864e5
// Storage interface: get(id) -> row {id, version, data} or null, insert(id, data),
// update(row, data) -> false if someone else changed the row first, purge(cutoff).
// This adapter covers D1 and node:sqlite; netlify/blob-store.mjs covers Netlify Blobs.
function sqlStore(db){
 return {
  async get(id){return await db.prepare('SELECT * FROM kitchens WHERE id=?').bind(id).first()??null},
  async insert(id,data){await db.prepare('INSERT INTO kitchens VALUES (?,0,?)').bind(id,data).run()},
  async update(row,data){return !!(await db.prepare('UPDATE kitchens SET data=?,version=version+1 WHERE id=? AND version=?').bind(data,row.id,row.version).run()).meta.changes},
  async purge(cutoff){await db.prepare("DELETE FROM kitchens WHERE json_extract(data,'$.created')<?").bind(cutoff).run()}
 }
}
async function api(request,store){
 if(request.method!=='POST'||!/^application\/json\b/i.test(request.headers.get('content-type')||''))return reply({error:'Invalid request'},400)
 const text=await request.text()
 if(text.length>maxBody)return reply({error:'Request too large'},413)
 let body
 try{body=JSON.parse(text)}catch{return reply({error:'Invalid request'},400)}
 const {op,id,key,name,recipe,index,epoch,event}=body||{}
 if(!hex(key))return reply({error:'Invalid device key'},400)
 const person=typeof name==='string'&&name.trim().slice(0,22)
 if(op==='create'){
  if(!Number.isInteger(recipe)||!recipes[recipe]||!person)return reply({error:'Choose a recipe and enter your name'},400)
  await store.purge(Date.now()-expiry)
  // The base-36 time prefix lets key-value stores expire old sessions from a key listing alone.
  const id=Date.now().toString(36)+'-'+crypto.randomUUID(), state={recipe,names:[person],keys:[key],tasks:initial(recipe),recent:[],created:Date.now()}
  await store.insert(id,JSON.stringify(state))
  return reply({id})
 }
 if(typeof id!=='string'||id.length>64)return reply({error:'This invite could not be found.'},404)
 if(actions.includes(op)&&!hex(event))return reply({error:'Invalid request'},400)
 for(let attempt=0;attempt<8;attempt++){
  const row=await store.get(id)
  if(!row)return reply({error:'This invite could not be found.'},404)
  const s=JSON.parse(row.data)
  let me=s.keys.indexOf(key), changed=false, rejected
  if(me<0){
   if(s.keys.length===2)return reply({error:'Both cooks have joined. Reopen this link in your original browser.'},403)
   if(op!=='join'||!person)return reply({recipe:s.recipe,host:s.names[0],me})
   me=1;s.names.push(person);s.keys.push(key);changed=true
  }
  if(actions.includes(op)&&!s.recent.includes(event)){
   const t=Number.isInteger(index)&&s.tasks[index]
   if(s.keys.length<2)rejected='Wait for your partner to join.'
   else if(!t)rejected='That step does not exist.'
   else if(op==='undo'){
    if(t.owner!==me)rejected=s.names[t.owner]+' has this step now.'
    else if(!t.done)rejected='That step is not done yet.'
    else if(!undoable(s,index))rejected='Too late to undo. The next step has already started.'
    else{t.done=false;t.epoch++;changed=true}
   }
   else if(t.done)rejected='That step is already done.'
   else if(!available(s,index))rejected='That step is not ready yet.'
   else if(op==='accept'){
    if(t.owner===me)rejected='This step is already yours.'
    else if(!t.ask)rejected=s.names[t.owner]+' cancelled the handoff request.'
    else if(t.epoch!==epoch)rejected='This step just changed. Please check and try again.'
    else{t.owner=me;t.ask=false;t.epoch++;changed=true}
   }
   else if(t.owner!==me)rejected=s.names[t.owner]+' has this step now.'
   else if(t.epoch!==epoch)rejected='This step just changed. Please check and try again.'
   else if(op==='ask'||op==='cancel'){if(t.ask!==(op==='ask')){t.ask=op==='ask';t.epoch++;changed=true}}
   else if(op==='done'){t.done=true;t.ask=false;t.doneAt=Date.now();changed=true}
   else if(op==='start'){if(!t.end){t.end=Date.now()+recipes[s.recipe].steps[index][1]*60000+t.extra;changed=true}}
   else if(op==='delay'){
    if(t.extra>=maxExtra)rejected='You can add up to 30 extra minutes.'
    else{if(t.end)t.end=Math.max(Date.now(),t.end)+120000;t.extra+=120000;changed=true}
   }
   if(changed)s.recent=[...s.recent.slice(-99),event]
  }
  if(changed&&!await store.update(row,JSON.stringify(s)))continue
  return reply({me,names:s.names,tasks:s.tasks,recipe:s.recipe,version:row.version+Number(changed),...rejected&&{rejected}})
 }
 return reply({error:'Kitchen busy. Please try again.'},409)
}
function asset({type,text,base64}){
 const body=text??Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
 return new Response(body,{headers:{'Content-Type':type,'Cache-Control':'no-cache'}})
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname
 if(path==='/api')return api(request,env.STORE||sqlStore(env.DB))
 if(Object.hasOwn(assets,path))return asset(assets[path])
 if(path!=='/')return new Response('Not found',{status:404})
 return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8','Referrer-Policy':'no-referrer'}})
}}
