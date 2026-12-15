import assert from 'node:assert/strict'
import {storage} from './server.mjs'
import worker from './worker/index.js'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {blobStore} from './netlify/blob-store.mjs'
const DB=storage(':memory:')
let env={DB}
const hex=()=>crypto.randomUUID().replaceAll('-','')
const html=await(await worker.fetch(new Request('http://test/'),env)).text()
const scripts=html.split('<script>')[1].split('</script>')[0]
function client(id,key){
 const nodes={},localStorage={['dinner-host'+(id||'')]:key}
 const context=vm.createContext({localStorage,location:{search:id?'?room='+id:'',origin:'http://test'},crypto,URLSearchParams,navigator:{},console,setTimeout(){},clearTimeout(){},setInterval(){},document:{querySelector:s=>nodes[s]??={style:{}},querySelectorAll:()=>[],addEventListener(){}},fetch:(url,options)=>worker.fetch(new Request('http://test'+url,options),env)})
 vm.runInContext(scripts,context)
 return {view:()=>nodes.main.innerHTML,run:expr=>vm.runInContext(expr,context)}
}
assert.match(client().view(),/Black Bean Tacos/)
{const home=client().view(),n=client().run('recipes.length');assert.equal(home.split('class="card"').length-1,n);assert.equal(home.split('class="food drawn"><svg').length-1,n-3)}
// Every recipe is internally consistent: earlier-step dependencies, real cues, both cooks busy,
// and the advertised time equals the critical path when both cooks work in parallel.
for(const r of client().run('recipes')){
 const finish=[]
 r.steps.forEach(([owner,min,title,body,deps,cue],i)=>{
  assert.ok(owner===0||owner===1,r.title+' step '+i)
  assert.ok(Number.isInteger(min)&&min>0&&title&&body,r.title+' step '+i)
  for(const d of deps)assert.ok(d<i,r.title+': step '+i+' depends on a later step')
  if(cue){assert.ok(deps.includes(cue[0]),r.title+': cue for step '+i+' is not a dependency');assert.equal(cue[1].split('@').length,2)}
  finish[i]=Math.max(0,...deps.map(d=>finish[d]))+min
 })
 assert.equal(r.time,Math.max(...finish),r.title+' advertised time')
 for(const cook of [0,1])assert.ok(r.steps.some(s=>s[0]===cook),r.title+' cook '+cook)
}
async function cook(recipe){
 let id
 const call=async(a,op='read',index,epoch=0,event=hex())=>{
 const body={op,id,name:['Alex','Sam'][a],key:String(a).repeat(32),recipe,index,epoch,event}
 const res=await worker.fetch(new Request('http://test/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),env)
 assert.equal(res.status,200);return res.json()
 }
 id=(await call(0,'create')).id
 await call(1,'join')
 const A=client(id,'0'.repeat(32)),B=client(id,'1'.repeat(32))
 await new Promise(r=>setImmediate(r))
 const act=async(c,op,i)=>c.run('sync('+JSON.stringify(op)+','+i+')')
 const refresh=async()=>Promise.all([act(A,'read'),act(B,'read')])
 await Promise.all([act(A,'start',0),act(B,'start',1)])
 const s=await call(0)
 assert.ok(s.tasks[0].end&&s.tasks[1].end)
 if(recipe===0){
 await Promise.all([call(0,'done',0),call(0,'done',0)])
 assert.equal((await call(0)).version,s.version+1)
 await call(1,'done',1);await call(0,'done',2)
 await refresh()
 await act(A,'start',4)
 const end=(await call(1)).tasks[4].end
 await act(A,'delay',4)
 await refresh()
 assert.match(B.view(),/\+2 min/);assert.match(B.view(),/Mix the salsa/)
 await act(B,'done',3)
 await call(1,'start',5);assert.equal((await call(0)).tasks[5].end,0)
 assert.match(B.view(),/when Alex says/)
 await act(A,'ask',4);await refresh();assert.match(B.view(),/Accept handoff/)
 await act(B,'accept',4)
 await call(0,'done',4,1)
 const C=client(id,'0'.repeat(32))
 await new Promise(r=>setImmediate(r));await refresh()
 for(const c of [A,B,C]){
 assert.equal(c.run('state.tasks[4].owner'),1)
 assert.equal(c.run('state.tasks[4].end'),end+120000)
 assert.ok(!c.run('state.tasks[4].done'))
 assert.ok(c.view().includes(String(end+120000)))
 }
 await act(B,'done',4);await refresh()
 assert.match(B.view(),/Warm the tortillas/);assert.match(A.view(),/Set out the filling/)
 }
 for(let i=0;i<20;i++){
 await refresh()
 const next=A.run('state.tasks.findIndex((t,i)=>available(state,i))')
 if(next<0)break
 const c=A.run('state.tasks['+next+'].owner')?B:A
 await act(c,'done',next)
 }
 await refresh()
 for(const c of [A,B])assert.match(c.view(),/Dinner’s ready/)
 console.log('Passed:',A.run('recipes[state.recipe].title'))
}
for(let i=0;i<client().run('recipes.length');i++)await cook(i)
console.log('  (storage: SQLite)')
// API edge cases
const post=(body,type='application/json')=>worker.fetch(new Request('http://test/api',{method:'POST',headers:{'Content-Type':type},body:typeof body==='string'?body:JSON.stringify(body)}),env)
const [A,B,C]=['a','b','c'].map(c=>c.repeat(32))
assert.equal((await post('{nope')).status,400)
assert.equal((await post('x'.repeat(5000))).status,413)
assert.equal((await post({op:'read',key:A,id:'x'},'text/plain')).status,400)
assert.equal((await post({op:'create',key:A,name:'Alex',recipe:0},'application/json; charset=utf-8')).status,200)
const room=(await (await post({op:'create',key:A,name:'Alex',recipe:0})).json()).id
assert.match((await (await post({op:'start',key:A,id:room,index:0,epoch:0,event:hex()})).json()).rejected,/partner to join/)
await post({op:'join',key:B,id:room,name:'Sam'})
assert.equal((await post({op:'join',key:C,id:room,name:'Kim'})).status,403)
assert.equal((await post({op:'done',key:A,id:room,index:0,epoch:0,event:'not-hex'})).status,400)
// The same event applied twice only counts once, and the retry still gets a normal answer.
const ev=hex(),d1=await (await post({op:'delay',key:A,id:room,index:0,epoch:0,event:ev})).json(),d2=await (await post({op:'delay',key:A,id:room,index:0,epoch:0,event:ev})).json()
assert.equal(d2.tasks[0].extra,120000);assert.equal(d2.version,d1.version);assert.equal(d2.rejected,undefined)
// Refused actions say why.
const why=async body=>(await (await post({key:A,id:room,epoch:0,event:hex(),...body})).json()).rejected
assert.match(await why({op:'done',index:1}),/Sam has this step/)
assert.match(await why({op:'done',index:2}),/not ready yet/)
await post({op:'ask',key:B,id:room,index:1,epoch:0,event:hex()})
await post({op:'cancel',key:B,id:room,index:1,epoch:1,event:hex()})
assert.match(await why({op:'accept',index:1,epoch:2}),/Sam cancelled the handoff/)
for(let i=0;i<14;i++)await post({op:'delay',key:A,id:room,index:0,epoch:0,event:hex()})
assert.match(await why({op:'delay',index:0}),/30 extra minutes/)
// Waiting copy follows whoever actually holds the blocking step after a handoff.
// Alex took over the salsa, so Sam's tortillas wait on salsa, not on the filling the custom text mentions.
const W=client(room,B);await new Promise(r=>setImmediate(r))
W.run('for(const i of [0,1,2])state.tasks[i].done=true;state.tasks[3].owner=0;render()')
assert.match(W.view(),/Waiting for Alex to finish “Mix the salsa”/);assert.doesNotMatch(W.view(),/filling is ready/)
W.run('state.tasks[3].done=true;render()');assert.match(W.view(),/Warm the tortillas when Alex says the filling is ready/)
W.run('state.tasks[3].done=false;state.tasks[3].owner=1;state.tasks[3].ask=false;state.me=0;render()')
assert.match(W.view(),/Sam<\/b> · Mix the salsa/)
// Undo reopens a finished step until the step that depends on it has started.
const U=(await (await post({op:'create',key:A,name:'Alex',recipe:2})).json()).id
await post({op:'join',key:B,id:U,name:'Sam'})
const act=async(k,op,index,epoch=0)=>(await post({op,key:k,id:U,index,epoch,event:hex()})).json()
await act(A,'done',0)
assert.match((await act(B,'undo',0)).rejected,/Alex has this step/)
let u=await act(A,'undo',0);assert.equal(u.rejected,undefined);assert.equal(u.tasks[0].done,false)
await act(A,'done',0,1);assert.ok((await act(A,'start',2)).tasks[2].end)
assert.match((await act(A,'undo',0)).rejected,/Too late to undo/)
const V=client(U,A);await new Promise(r=>setImmediate(r))
assert.doesNotMatch(V.view(),/Undo/)
// A running timer of mine rings exactly once when it reaches zero.
V.run('var rings=0;chime=()=>rings++;tick()')
assert.equal(V.run('rings'),0)
V.run('offset+=3600000;tick();tick()')
assert.equal(V.run('rings'),1);assert.match(V.run('$("#notice").textContent'),/Time’s up: Warm the flatbreads/)
V.run('focusStep=undefined;state.tasks[2].end=0;state.tasks[2].doneAt=Date.now();state.tasks[2].done=true;render()')
assert.match(V.view(),/Undo “Warm the flatbreads”/)
// Sessions older than a week are cleared when a new one is created.
DB.prepare("UPDATE kitchens SET data=json_set(data,'$.created',0) WHERE id=?").bind(room).run()
await post({op:'create',key:A,name:'Alex',recipe:1})
assert.equal((await post({op:'read',key:A,id:room})).status,404)
// PWA files are served with the right types, and unknown paths are 404s.
const get=async path=>worker.fetch(new Request('http://test'+path),env)
const manifest=await (await get('/manifest.webmanifest')).json()
assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/')
for(const {src} of manifest.icons)assert.equal((await get(src)).status,200)
for(const path of ['/icon-192.png','/icon-512.png','/apple-touch-icon.png']){
 const r=await get(path);assert.equal(r.headers.get('content-type'),'image/png')
 assert.deepEqual([...new Uint8Array(await r.arrayBuffer()).slice(1,4)],[80,78,71])
}
const sw=await (await get('/sw.js')).text()
assert.match(sw,/dinner-[0-9a-f]{12}/);assert.doesNotMatch(sw,/@@/)
assert.equal((await get('/nope')).status,404)
assert.match(html,/rel="manifest"/);assert.match(html,/apple-touch-icon/)
// The home screen offers to go back to an unfinished kitchen.
const R=client(undefined,A);R.run('localStorage["dinner-last"]=JSON.stringify({id:"r1",title:"Lemon <b>Pasta",partner:"Sam"});home()')
assert.match(R.view(),/Continue cooking/);assert.match(R.view(),/Lemon &lt;b&gt;Pasta with Sam/);assert.match(R.view(),/room=r1/)
R.run('localStorage["dinner-last"]="{broken";home()');assert.doesNotMatch(R.view(),/Continue cooking/)
console.log('Passed: API edge cases')
// Netlify Blobs adapter, against an in-memory store with the same conditional-write rules.
function fakeBlobs(){
 const m=new Map();let n=0
 return {
  async getWithMetadata(k){const e=m.get(k);return e?{data:structuredClone(e.v),etag:e.t,metadata:{}}:null},
  async setJSON(k,v,o={}){const e=m.get(k);if(o.onlyIfNew&&e||o.onlyIfMatch&&e?.t!==o.onlyIfMatch)return {modified:false};const t=String(++n);m.set(k,{v:structuredClone(v),t});return {modified:true,etag:t}},
  async list(){return {blobs:[...m].map(([key,e])=>({key,etag:e.t})),directories:[]}},
  async delete(k){m.delete(k)},
  map:m
 }
}
const blobs=fakeBlobs();env={STORE:blobStore(blobs)}
for(let i=0;i<client().run('recipes.length');i++)await cook(i)
console.log('  (storage: Netlify Blobs)')
const stale=(Date.now()-8*864e5).toString(36)+'-old';blobs.map.set(stale,{v:{version:0,data:'{}'},t:'x'})
await post({op:'create',key:A,name:'Alex',recipe:0})
assert.ok(!blobs.map.has(stale));assert.ok(blobs.map.size>3)
console.log('Passed: Netlify Blobs storage')
