const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog')
const paths={clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',users:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 3a4 4 0 0 1 0 8m1 3q5 1 5 7',arrow:'M3 12h18m-7-7 7 7-7 7',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01',close:'M5 5l14 14M5 19 19 5',download:'M12 3v12m-5-5 5 5 5-5M5 21h14'}
const icon=k=>`<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const params=new URLSearchParams(location.search),id=params.get('room'),demo=params.has('second')
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const slot='dinner-'+(demo?'guest':'host')+(id||''),key=localStorage[slot]||random()
localStorage[slot]=key
let polling=false,state,selected=0,focusStep,offset=0,busy=false,hide,failed=false,stopped=false,unsent
const link=location.origin+'/?room='+id
const button=(text,action,cls='wide',index='')=>`<button class="${cls}" data-act="${action}" data-i="${index}">${text}</button>`
function toast(msg){clearTimeout(hide);$('#notice').textContent=msg;$('#notice').style.display='block';hide=setTimeout(()=>$('#notice').style.display='none',3200)}
function dialog(title,content){
 modal.innerHTML=`<div class="row"><h2>${title}</h2><button class="plain" aria-label="Close" data-act="close">${icon('close')}</button></div>`+content
 modal.showModal();modal.scrollTop=0
}
const standalone=globalThis.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true,ios=/iPad|iPhone|iPod/.test(navigator.userAgent||'')
// Installed apps always open at /, so remember the kitchen in progress and offer to go back to it.
function lastKitchen(){try{return JSON.parse(localStorage['dinner-last']||'null')}catch{return null}}
function remember(value){try{if(demo)return;if(value)localStorage['dinner-last']=JSON.stringify(value);else delete localStorage['dinner-last']}catch{}}
let installPrompt
globalThis.addEventListener?.('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('#install').hidden=false})
globalThis.addEventListener?.('appinstalled',()=>{installPrompt=null;$('#install').hidden=true;toast('Installed. Find Dinner on your home screen.')})
$('#install').innerHTML=icon('download')+'Install app'
// Browsers expose service workers only on HTTPS and localhost, so the plain-HTTP LAN server simply skips this.
navigator.serviceWorker?.register('/sw.js').catch(console.error)
$('#help').innerHTML=icon('help')+'How it works'
$('#help').onclick=()=>dialog('How it works','<ol><li>Choose a recipe and check the ingredients for two.</li><li>Start a session and send the invite link to your cooking partner. On one device, open the second view in a new tab.</li><li>Work on your own steps. Start a timer to share your countdown, then tap Step done when ready.</li><li>Need help? Ask for a handoff. Your partner can accept and keep your timer running.</li></ol>'+(standalone?'':'<h3>Keep it on your home screen</h3><p>'+(ios?'In Safari, tap Share, then Add to Home Screen.':'Open your browser menu and choose Install app or Add to Home screen.')+' It opens full screen like any other app.</p>')+button('Got it','close','primary'))
const meta=r=>`<div class="meta">${icon('clock')} ${r.time} min <i></i>${icon('users')} Serves 2</div>`
function resume(){
 const last=lastKitchen()
 return last?.id?`<a class="resume" href="/?room=${encodeURIComponent(last.id)}"><span><small>Continue cooking</small><b>${esc(last.title)}${last.partner?' with '+esc(last.partner):''}</b></span>${icon('arrow')}</a>`:''
}
// The first three dishes come from the illustrated menu.jpg; later ones are SVGs from src/art, inlined at build time.
const colors=['#ffbfb5','#ffe995','#cdebbd','#ffd3a8','#c9dcf5','#e3d3f2'],drawings=/*@@DRAWINGS@@*/[]
function home(){
 const rays='<svg class="rays" viewBox="0 0 54 56" stroke="currentColor" stroke-width="6" stroke-linecap="round"><path d="M45 18 31 5M36 31 8 24M39 44 21 51"/></svg>'
 const spark='<svg class="spark" viewBox="0 0 42 48" fill="#fff9eb" stroke="#322019" stroke-width="2.4" stroke-linejoin="round"><path d="M17 7Q18 25 31 26Q18 28 17 45Q15 28 3 26Q15 24 17 7Z"/><path d="M34 2v12m-5-6h10"/></svg>'
 main.innerHTML=`<div class="hero"><h1>${rays}What’s for dinner?${rays}</h1><p>Pick a recipe, invite your partner, and cook together.</p></div>`+resume()+`<div class="grid">`+recipes.map((r,i)=>`<article class="card" data-act="recipe" data-i="${i}"><div class="art" style="--bg:${colors[i%colors.length]};--pos:${i*50}%">${spark}${i<3?'<div class="food"></div>':'<div class="food drawn">'+(drawings[i-3]||'')+'</div>'}${spark}</div><div class="copy"><h2>${r.title}</h2>${meta(r)}${button('View recipe '+icon('arrow'),'recipe','primary',i)}</div></article>`).join('')+'</div>'
}
function recipe(i){
 selected=i
 const r=recipes[i]
 dialog(r.title,meta(r)+'<h3>Ingredients</h3><ul>'+r.ingredients.map(x=>'<li>'+x+'</li>').join('')+'</ul><h3>Equipment</h3>'+r.gear+'<details><summary><h3 style="display:inline-block">All steps</h3></summary><ol>'+r.steps.map(([a,m,title,body],j)=>`<li><b>${title} · ${m} min · ${esc(state?.names?.[state.tasks[j].owner]||('Cook '+(a+1)))}</b><br>${body}</li>`).join('')+'</ol></details>'+button(id?'Back to cooking':'Start a session',id?'close':'name','primary'))
}
function form(join){
 return `<form><label>Your first name<input required maxlength="22" name="cook" placeholder="e.g. Alex" autocomplete="given-name" value="${demo?'Sam':''}"></label><button class="primary">${join?'Join session':'Create invite link'} ${icon('arrow')}</button><p role="alert"></p></form>`
}
function fmt(ms){const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
let audio,lock,armed=new Set()
// Browsers only allow sound after a tap, so the audio context is unlocked on the first click.
function unlock(){try{audio??=new AudioContext();audio.resume()}catch{}}
function chime(){
 navigator.vibrate?.([300,150,300,150,300])
 if(!audio)return
 try{for(const at of [0,.35,.7]){const o=audio.createOscillator(),g=audio.createGain(),t0=audio.currentTime+at;o.frequency.value=880;g.gain.setValueAtTime(.3,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.3);o.connect(g).connect(audio.destination);o.start(t0);o.stop(t0+.3)}}catch{}
}
async function awake(){if(id&&!lock&&!document.hidden)try{lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}catch{}}
function tick(){
 const now=Date.now()+offset
 document.querySelectorAll('[data-end]').forEach(el=>{const left=Number(el.dataset.end)-now;el.textContent=fmt(left);el.closest('.timer')?.classList.toggle('due',left<=0)})
 if(!state?.tasks||state.me<0)return
 // Ring once when one of my running timers crosses zero while this page is watching it.
 let due=false
 state.tasks.forEach((t,i)=>{
  if(t.owner!==state.me||t.done||!t.end)return
  const k=i+':'+t.end
  if(t.end>now)armed.add(k)
  else{due=true;if(armed.delete(k)){chime();toast('Time’s up: '+recipes[state.recipe].steps[i][2])}}
 })
 document.title=(due?'⏰ Time’s up · ':'')+'Make Dinner Together'
}
const clock=t=>t.end?`<span data-end="${t.end}"></span>`:''
function render(){
 const s=state,{me,tasks,names}=s,r=recipes[s.recipe]
 if(me===-1){main.innerHTML=`<div class="box"><h2>Cook with ${esc(s.host)}</h2><p>${r.title} for two</p>${form(true)}</div>`;return}
 if(names.length===1){
 remember({id,title:r.title})
 main.innerHTML=`<div class="box"><div class="sub">${r.title}</div><h2>Invite your partner</h2><p>Send this link to your second cook. Your steps will appear as soon as they join.</p><input readonly aria-label="Invite link" value="${esc(link)}"><div class="stack">${button('Copy invite link','copy','primary')}${navigator.share?button('Share link','share'):''}<a class="btn" href="${esc(link)}&amp;second=1" target="_blank" rel="noopener">Try it on this device ↗</a></div><p>Waiting for your partner…</p>${button('Full recipe','recipe','wide',s.recipe)}</div>`;return}
 const n=names.map(esc),other=1-me,steps=r.steps,ids=tasks.map((_,i)=>i),done=tasks.filter(t=>t.done).length
 remember(done===tasks.length?null:{id,title:r.title,partner:names[other]})
 if(done===tasks.length){main.innerHTML=`<div class="box"><div class="sub">${r.title}</div><h2>Dinner’s ready</h2><p>Enjoy your meal, ${n[0]} and ${n[1]}!</p><a class="btn primary" href="/">Cook another meal</a></div>`;return}
 const ready=a=>ids.filter(i=>tasks[i].owner===a&&available(s,i))
 const mine=ready(me),their=ready(other)
 const current=mine.includes(focusStep)?focusStep:mine[0]
 const describe=i=>steps[i][2]+(tasks[i].extra?' (+'+tasks[i].extra/60000+' min)':'')+' '+clock(tasks[i])
 function waiting(a){
 const next=ids.find(i=>tasks[i].owner===a&&!tasks[i].done)
 if(next===undefined)return 'All steps finished'
 const dep=steps[next][4].find(j=>!tasks[j].done)
 if(dep===undefined)return 'Ready'
 const owner=tasks[dep].owner,[cue,text]=steps[next][5]||[]
 if(owner===a)return 'Next: “'+steps[next][2]+'” after “'+steps[dep][2]+'”. '+clock(tasks[dep])
 return (cue===dep?text.replace('@',()=>n[owner]):'Waiting for '+n[owner]+' to finish “'+steps[dep][2]+'”.')+' '+clock(tasks[dep])
 }
 let out=`<section class="kitchen"><div class="row"><b>${r.title}</b>${button('Full recipe','recipe','plain',s.recipe)}</div><div class="partner"><b>${n[other]}</b> · ${their.map(describe).join(' • ')||waiting(other)}</div>`
 for(const i of their)if(tasks[i].ask)out+=`<div class="alert" role="alert"><b>${n[other]} needs a hand</b><p>Take over “${steps[i][2]}”?</p>${button('Accept handoff','accept','primary',i)}</div>`
 out+=`<div class="box step"><div class="sub">${n[me]} · ${done} of ${tasks.length} steps complete</div>`
 if(current===undefined)out+='<h2>'+(ids.some(i=>tasks[i].owner===me&&!tasks[i].done)?'Up next':'You’re all set')+'</h2><p>'+waiting(me)+'</p>'
 else{
 const i=current,t=tasks[i],[,m,title,body]=steps[i]
 out+=`<h2>${title}</h2><p>${body}</p><div class="timer row">${clock(t)||fmt(m*60000+t.extra)}${t.end?'<small class="shared">Shared timer</small><small class="up">Time’s up! Check the food</small>':button('Start timer','start','',i)}</div><div class="stack">${button('✓  Step done','done','primary',i)}${button('Need 2 more minutes','delay','wide',i)}${button(t.ask?'Cancel handoff request':'Ask '+n[other]+' to take over',t.ask?'cancel':'ask','plain',i)}</div>`
 }
 const last=ids.filter(i=>tasks[i].owner===me&&undoable(s,i)).sort((a,b)=>(tasks[b].doneAt||0)-(tasks[a].doneAt||0))[0]
 if(last!==undefined)out+=button('↶ Undo “'+steps[last][2]+'”','undo','plain undo',last)
 out+='</div>'
 for(const i of mine)if(i!==current)out+=button('Switch to '+describe(i),'switch','wide',i)
 main.innerHTML=out+'</section>';tick()
}
const res404=data=>/could not be found/.test(data.error)
// Actions retry with the same event id, so the server applies each tap at most once.
async function post(body,retries){
 for(let attempt=0;;attempt++){
 try{
 const start=Date.now(),res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body})
 if(res.status<500&&res.status!==409||attempt>=retries)return [start,await res.json()]
 }catch(err){if(attempt>=retries)throw err}
 await new Promise(r=>setTimeout(r,700*(attempt+1)))
 }
}
async function sync(op='read',index,name){
 if(stopped||busy||op==="read"&&polling)return
 if(op==="read")polling=true;else busy=true
 // A tap that never got an answer keeps its event id, so tapping again cannot apply it twice.
 const event=unsent?.op===op&&unsent.index===index?unsent.event:random()
 try{
 const [start,data]=await post(JSON.stringify({op,id,key,name,recipe:selected,index,epoch:state?.tasks?.[index]?.epoch,event}),op==='read'?0:3)
 if(op!=='read')unsent=undefined
 if(data.error){if(op==='read'){stopped=true;if(res404(data))remember(null);main.innerHTML='<div class="box">'+esc(data.error)+' <a href="/">Back home</a></div>'}else (document.querySelector('form [role=alert]')||$('#notice')).textContent=data.error;return}
 if(op==='create'){localStorage['dinner-host'+data.id]=key;location.assign('/?room='+data.id);return}
 offset=data.now-(start+Date.now())/2
 if(failed){failed=false;toast('Connected again')}
 if(data.rejected)toast(data.rejected)
 if(!state||data.version>state.version||state.me===-1&&data.me>=0){
 if(op==='accept')focusStep=index
 if(op==='undo')focusStep=index
 if(state?.tasks&&data.tasks?.some((t,i)=>t.ask&&t.owner!==data.me&&!state.tasks[i]?.ask))chime()
 if(op==='done'&&data.tasks[index].done){$('#check').style.display='block';setTimeout(()=>$('#check').style.display='none',700)}
 state=data;render()
 }
 }catch(err){
 failed=true;console.error(err)
 if(op==='read')toast('Connection lost. Reconnecting…')
 else{unsent={op,index,event};toast('Could not reach the kitchen. Tap again to retry.')}
 }
 finally{if(op==="read")polling=false;else busy=false}
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const name=e.target.elements.cook.value.trim()
 if(name)sync(id?'join':'create',undefined,name)
 else e.target.querySelector('[role=alert]').textContent='Enter your name.'
})
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el)return
 const op=el.dataset.act,i=Number(el.dataset.i)
 unlock();awake()
 if(op==='close')modal.close()
 else if(op==='recipe')recipe(i)
 else if(op==='name')dialog('Who’s cooking?',form(false))
 else if(op==='switch'){focusStep=i;render()}
 else if(op==='copy'){try{await navigator.clipboard.writeText(link);toast('Link copied')}catch{$('input').select();toast(document.execCommand('copy')?'Link copied':'Copy the selected link')}}
 else if(op==='install'){if(installPrompt){installPrompt.prompt();installPrompt=null;$('#install').hidden=true}}
 else if(op==='share'){try{await navigator.share({title:'Make Dinner Together',url:link})}catch{}}
 else if(!busy)sync(op,i)
})
if(id){
 main.innerHTML='<p>Opening your kitchen…</p>';sync()
 const refresh=()=>{tick();if(!document.hidden&&state?.me!==-1&&!state?.tasks.every(t=>t.done))sync()}
 setInterval(refresh,1000);document.addEventListener('visibilitychange',()=>{refresh();awake()});setInterval(tick,250)
}else home()
