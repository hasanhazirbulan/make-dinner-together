// Regenerates the README images and demo frames from the real app.
//   npm install --no-save playwright && npx playwright install chromium
//   node docs/capture.mjs && python3 docs/make-gif.py
// Optional: PLAYWRIGHT_DIR=<folder with node_modules/playwright>, CHROMIUM_PATH=<browser binary>.
import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import {mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const root=new URL('..',import.meta.url).pathname
process.chdir(root)
execFileSync('node',['compile.mjs'])
const {chromium}=createRequire(process.env.PLAYWRIGHT_DIR?process.env.PLAYWRIGHT_DIR+'/x.js':import.meta.url)('playwright')
const {handler,storage}=await import(root+'server.mjs')
const recipes=new Function(readFileSync('src/recipes.js','utf8')+';return recipes')()
const images='docs/images/',frames='docs/frames/'
rmSync(frames,{recursive:true,force:true});mkdirSync(frames,{recursive:true});mkdirSync(images,{recursive:true})

const server=createServer(handler(storage(':memory:')))
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})

// Shared look for every generated image: the app's own palette, fonts, borders and shadows.
const css=readFileSync('src/style.css','utf8').replace('@@ART@@',readFileSync('src/menu.jpg').toString('base64'))
const drawings=['shakshuka','fried-rice','peanut-noodles'].map(n=>readFileSync('src/art/'+n+'.svg','utf8'))
const colors=['#ffbfb5','#ffe995','#cdebbd','#ffd3a8','#c9dcf5','#e3d3f2']
const base=`<style>${css}
:root,html,body{background:transparent!important}body{margin:0;padding:14px;color:#322019;font:17px/1.45 "Trebuchet MS",Arial,sans-serif}
.panel{background:#fff9eb;border:3px solid #322019;border-radius:28px;box-shadow:6px 7px 0 #322019;padding:34px 40px;overflow:hidden}
.serif{font-family:Georgia,serif;font-weight:900;letter-spacing:-.04em;-webkit-text-stroke:.018em}
.chip{display:inline-flex;align-items:center;gap:8px;border:2px solid #322019;border-radius:99px;padding:5px 14px;font-weight:bold;background:#fffdf7}
.n{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#dc4025;color:#fff;font:bold 20px Georgia;border:2px solid #322019;flex:none}
</style>`
async function render(name,html,width){
 const page=await browser.newPage({viewport:{width,height:400},deviceScaleFactor:2})
 await page.setContent(base+'<div class="shot" style="padding:0 10px 12px 0">'+html+'</div>');await page.waitForTimeout(150)
 await page.locator('.shot').screenshot({path:images+name,omitBackground:true})
 await page.close()
}
const pot=readFileSync('src/page.html','utf8').match(/<svg width="48".*?<\/svg>/)[0]
const tile=i=>`<div class="art" style="--bg:${colors[i]};--pos:${i*50}%;border:2px solid #322019;border-radius:16px;overflow:hidden">${i<3?'<div class="food"></div>':'<div class="food drawn">'+drawings[i-3]+'</div>'}</div>`

// Banner
await render('banner.png',`<div class="panel" style="text-align:center;padding:40px 40px 34px">
 <div style="display:flex;align-items:center;justify-content:center;gap:16px;color:#ca341c">${pot.replace('width="48" height="48"','width="78" height="78"')}<span class="serif" style="font-size:66px">Make Dinner Together</span></div>
 <p style="font-size:24px;margin:12px 0 22px;color:#684e3e">Two phones, one recipe. Split the steps, share the timers, hand off when you need a hand.</p>
 <div style="display:flex;gap:10px;justify-content:center;margin-bottom:28px;flex-wrap:wrap">${['📱 Installable app','⏱️ Shared live timers','🤝 Step handoffs','🔔 Time’s-up chimes','🍽️ Six recipes for two'].map(t=>`<span class="chip">${t}</span>`).join('')}</div>
 <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:14px">${recipes.map((_,i)=>tile(i)).join('')}</div>
</div>`,1280)

// How it works
const flow=[['🥘','Pick a recipe','Six dinners for two, each with ingredients, equipment and a plan split between two cooks.','#ffbfb5'],['💌','Send the invite','One tap copies or shares a private link. Your partner opens it and types their name.','#ffe995'],['⏱️','Cook in parallel','Each phone shows only your next step. Timers are shared, so you both see the same countdown.','#cdebbd'],['🎉','Hand off and finish','Swamped? Ask your partner to take over a step. When every step is done, dinner is ready.','#c9dcf5']]
await render('how-it-works.png',`<div class="panel"><div style="display:flex;align-items:stretch;gap:0">${flow.map(([emoji,title,text,bg],i)=>`
 ${i?'<div style="display:grid;place-items:center;width:46px;font-size:34px;font-weight:bold;color:#dc4025">→</div>':''}
 <div style="flex:1;background:${bg};border:2px solid #322019;border-radius:20px;padding:20px 18px;box-shadow:3px 4px 0 #322019">
  <div style="display:flex;align-items:center;justify-content:space-between"><span class="n">${i+1}</span><span style="font-size:46px">${emoji}</span></div>
  <div class="serif" style="font-size:26px;margin:12px 0 6px">${title}</div><div style="font-size:16px">${text}</div>
 </div>`).join('')}</div></div>`,1280)

// Timeline: when each step happens if both cooks work through their own steps in order.
function plan(r){
 const free=[0,0],finish=[],rows=[]
 r.steps.forEach(([cook,min,title,,deps],i)=>{
  const start=Math.max(free[cook],...deps.map(d=>finish[d]),0)
  finish[i]=start+min;free[cook]=finish[i];rows.push({i,cook,start,min,title,deps})
 })
 return rows
}
{
 const r=recipes[0],rows=plan(r),scale=990/r.time,solo=r.steps.reduce((t,s)=>t+s[1],0),laneY=[70,190],h=78
 const x=m=>150+m*scale,bar=['#ff9d8a','#ffd95c']
 const arrows=rows.flatMap(s=>s.deps.filter(d=>rows[d].cook!==s.cook).map(d=>{
  const a=rows[d],x1=x(a.start+a.min),y1=laneY[a.cook]+(a.cook?0:h),x2=x(s.start)+10,y2=laneY[s.cook]+(s.cook?0:h)
  return `<path d="M${x1-6} ${y1} C${x1-6} ${(y1+y2)/2} ${x2} ${(y1+y2)/2} ${x2} ${y2}" stroke="#322019" stroke-width="2.4" fill="none" stroke-dasharray="6 5" marker-end="url(#tip)"/>`
 })).join('')
 await render('timeline.png',`<div class="panel" style="padding:30px 34px 26px">
 <div style="display:flex;justify-content:space-between;align-items:baseline;gap:20px;flex-wrap:wrap"><div class="serif" style="font-size:32px">${r.title}: who does what, when</div>
 <div style="font-size:18px"><b style="color:#dc4025;font-size:24px">${r.time} min</b> together · <s>${solo} min</s> alone</div></div>
 <div style="position:relative;height:310px;margin-top:14px">
  ${['Cook 1','Cook 2'].map((c,k)=>`<div class="chip" style="position:absolute;left:0;top:${laneY[k]+22}px;background:${bar[k]}">${c}</div>`).join('')}
  ${Array.from({length:r.time/2+1},(_,k)=>`<div style="position:absolute;left:${x(k*2)}px;top:16px;bottom:24px;border-left:1.5px dashed #32201930"></div><div style="position:absolute;left:${x(k*2)-12}px;bottom:0;width:24px;text-align:center;font-size:13px;color:#684e3e">${k*2}</div>`).join('')}
  <div style="position:absolute;left:${x(0)}px;top:0;font-size:13px;color:#684e3e">minutes →</div>
  ${rows.map(s=>`<div style="position:absolute;left:${x(s.start)+2}px;top:${laneY[s.cook]}px;width:${s.min*scale-4}px;height:${h}px;background:${bar[s.cook]};border:2px solid #322019;border-radius:12px;box-shadow:2px 3px 0 #322019;padding:6px 8px;font-size:14px;line-height:1.2;overflow:hidden;box-sizing:border-box"><b>${s.title}</b><div style="font-size:12px;margin-top:3px">${s.min} min</div></div>`).join('')}
  <svg style="position:absolute;inset:0;overflow:visible" width="100%" height="100%"><defs><marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 10 5 0 10z" fill="#322019"/></marker></defs>${arrows}</svg>
 </div>
 <div style="font-size:15px;color:#684e3e;margin-top:6px">Dashed arrows: a step that waits for the other cook. The app shows “Warm the tortillas when Alex says the filling is ready” until it can start.</div>
 </div>`,1280)
}

// Architecture
const box=(title,text,bg,extra='')=>`<div style="background:${bg};border:2px solid #322019;border-radius:18px;padding:14px 16px;box-shadow:3px 4px 0 #322019;${extra}"><b style="font-size:18px">${title}</b><div style="font-size:14.5px;margin-top:3px">${text}</div></div>`
await render('architecture.png',`<div class="panel" style="padding:30px 34px">
 <div class="serif" style="font-size:32px;margin-bottom:20px">How it fits together</div>
 <div style="display:grid;grid-template-columns:230px 150px 1fr 70px 300px;align-items:center">
  <div style="display:grid;gap:16px">${box('📱 Alex’s phone','Installed app or browser tab','#ffbfb5')}${box('📱 Sam’s phone','Joined from the invite link','#cdebbd')}</div>
  <div style="text-align:center;font-size:14px;color:#684e3e"><div style="font-size:34px;color:#dc4025">⇄</div>POST /api<br>every second<br>and on every tap</div>
  ${box('🧠 One fetch handler','<code>src/api.js</code> decides everything: who owns a step, what is ready, handoffs, undo and timer deadlines.<br><br>Taps carry an event id, so a retried tap is applied once. Writes only succeed if nobody changed the kitchen first.','#ffe995')}
  <div style="text-align:center;font-size:34px;color:#dc4025">→</div>
  <div style="display:grid;gap:12px">${box('💻 Your computer','<code>npm start</code> · Node + SQLite','#fffdf7')}${box('🌐 Netlify (live)','Functions + Blobs','#c9dcf5')}${box('☁️ Cloudflare','Workers + D1','#e3d3f2')}</div>
 </div></div>`,1280)

// Demo: two phones cooking the tacos.
const phone=async name=>{
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2})
 const page=await ctx.newPage();return page
}
const A=await phone('Alex'),B=await phone('Sam')
const shot=async p=>'data:image/png;base64,'+(await p.screenshot()).toString('base64')
const scenes=[]
async function scene(caption,hold,detail=''){
 await Promise.all([A,B].map(p=>p.addStyleTag({content:'#check{display:none!important}'})));await A.waitForTimeout(600)
 const [a,b]=await Promise.all([shot(A),shot(B)])
 scenes.push({caption,hold})
 const page=await browser.newPage({viewport:{width:820,height:960},deviceScaleFactor:1})
 await page.setContent(base+`<div class="shot" style="width:800px;padding:0 8px 10px 0;box-sizing:border-box"><div style="width:792px;background:#fff9eb;border:3px solid #322019;border-radius:28px;padding:22px 0 26px;box-sizing:border-box;box-shadow:6px 7px 0 #322019">
  <div style="display:flex;align-items:center;gap:14px;padding:0 30px;height:84px"><span class="n" style="width:46px;height:46px;font-size:24px">${scenes.length}</span><div><div class="serif" style="font-size:30px;line-height:1.1">${caption}</div><div style="font-size:16px;color:#684e3e;margin-top:4px">${detail}</div></div></div>
  <div style="display:flex;justify-content:center;gap:34px;margin-top:14px">${[[a,'Alex','#ffbfb5'],[b,'Sam','#cdebbd']].map(([src,who,bg])=>`<div style="text-align:center"><span class="chip" style="background:${bg};margin-bottom:10px">${who}’s phone</span><div style="width:330px;height:714px;border:3px solid #322019;border-radius:36px;overflow:hidden;box-shadow:5px 6px 0 #322019;background:#fff9eb"><img src="${src}" style="width:330px;display:block"></div></div>`).join('')}</div>
 </div></div>`)
 await page.locator('.shot').screenshot({path:frames+String(scenes.length).padStart(2,'0')+'.png',omitBackground:true})
 await page.close()
}
const tap=(p,act)=>p.locator(`button[data-act="${act}"]`).first().click({timeout:8000})
const sees=(p,text)=>p.getByText(text,{exact:false}).first().waitFor({timeout:8000})
const step=(p,title)=>p.locator('.step h2',{hasText:title}).waitFor({timeout:8000})
const settle=()=>new Promise(r=>setTimeout(r,1400))

await Promise.all([A.goto(url),B.goto(url)])
await scene('Pick a recipe',2400,'Six dinners for two, on any phone.')
await A.locator('.card').first().locator('button').click();await A.waitForTimeout(400)
await scene('Check what you need',2400,'Ingredients, equipment and every step, split between two cooks.')
await tap(A,'name');await A.fill('input[name=cook]','Alex');await A.click('form button')
await A.locator('input[readonly]').waitFor()
await B.goto(await A.locator('input[readonly]').inputValue());await B.fill('input[name=cook]','Sam')
await scene('Share the invite',2600,'Alex sends the link. Sam opens it and types a name.')
await B.click('form button');await Promise.all([step(A,'Prep the beans'),step(B,'Chop the toppings')])
await scene('Each phone shows your own step',2600,'Both cooks start at once, so dinner takes 22 minutes, not 34.')
await Promise.all([tap(A,'start'),tap(B,'start')]);await Promise.all([sees(A,'Shared timer'),sees(B,'Shared timer')]);await A.waitForTimeout(2200)
await scene('Start a shared timer',2600,'Both phones count down from the same server deadline.')
await tap(A,'done');await step(A,'Soften the onion');await settle()
await scene('Tick off a step',2600,'Alex moves on, and Sam sees it within a second.')
await tap(B,'done');await tap(A,'done');await step(A,'Cook the filling');await tap(A,'start');await sees(A,'Shared timer')
await tap(A,'ask');await sees(B,'Accept handoff')
await scene('Need a hand? Ask for a handoff',2800,'Sam’s phone chimes with Alex’s request.')
await tap(B,'accept');await step(B,'Cook the filling');await settle()
await scene('Sam takes over, timer and all',2800,'The step moves phones and keeps its countdown.')
// Polling re-syncs the clock every second, so pause it while time is skipped ahead.
const skip=ms=>Promise.all([A,B].map(p=>p.evaluate(ms=>{stopped=ms>0;offset+=ms;tick()},ms)))
await skip(7*60000);await B.waitForTimeout(400)
await scene('Time’s up!',2600,'Seven minutes later: the timer turns red, chimes and vibrates. You confirm when it’s ready.')
await skip(-7*60000)
for(let n=0;n<14;n++){
 for(const p of [A,B])if(await p.locator('button[data-act="done"]').count())await tap(p,'done')
 await settle()
 if(await A.getByText('Dinner’s ready').count()&&await B.getByText('Dinner’s ready').count())break
}
await Promise.all([sees(A,'Dinner’s ready'),sees(B,'Dinner’s ready')])
await scene('Dinner’s ready',3600,'Every step done, on both phones.')
writeFileSync(frames+'scenes.json',JSON.stringify(scenes))

await browser.close();server.close()
console.log('Wrote',scenes.length,'demo frames and README images')
