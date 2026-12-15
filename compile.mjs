import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=file=>readFileSync('src/'+file,'utf8'),base64=file=>readFileSync('src/'+file).toString('base64')
// Each marker must appear exactly once, so a stray match can never swallow the wrong text.
function fill(text,marker,value){
 if(text.split(marker).length!==2)throw new Error('Expected exactly one '+marker)
 return text.replace(marker,()=>value)
}
const css=fill(read('style.css'),'@@ART@@',base64('menu.jpg'))
// Drawings for recipes after the first three, in recipe order.
const drawings=['shakshuka','fried-rice','peanut-noodles'].map(name=>read('art/'+name+'.svg').trim())
const client=fill(read('client.js'),'/*@@DRAWINGS@@*/[]',JSON.stringify(drawings))
const html=fill(fill(read('page.html'),'/*@@STYLE@@*/',css),'/*@@SCRIPT@@*/',read('recipes.js')+'\n'+client)
const manifest={
 name:'Make Dinner Together',short_name:'Dinner',description:'Pick a recipe, invite your partner, and cook together.',
 id:'/',start_url:'/',scope:'/',display:'standalone',orientation:'portrait',background_color:'#fff9eb',theme_color:'#fff9eb',
 icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any maskable'},{src:'/icon.svg',sizes:'any',type:'image/svg+xml'}]
}
const icons={'/icon-192.png':'icons/icon-192.png','/icon-512.png':'icons/icon-512.png','/apple-touch-icon.png':'icons/icon-180.png'}
// The service worker cache name changes whenever any shipped file changes.
const version=createHash('sha256').update(html+JSON.stringify(manifest)+Object.values(icons).map(base64).join()).digest('hex').slice(0,12)
const assets={
 '/manifest.webmanifest':{type:'application/manifest+json',text:JSON.stringify(manifest)},
 '/sw.js':{type:'text/javascript;charset=utf-8',text:fill(read('sw.js'),'@@VERSION@@',version)},
 '/icon.svg':{type:'image/svg+xml',text:read('icons/icon.svg')},
 ...Object.fromEntries(Object.entries(icons).map(([path,file])=>[path,{type:'image/png',base64:base64(file)}]))
}
writeFileSync('worker/index.js',read('recipes.js')+'\n'+read('api.js')+'\nconst html='+JSON.stringify(html)+'\nconst assets='+JSON.stringify(assets)+'\n')
