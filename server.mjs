import {DatabaseSync} from 'node:sqlite'
import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import worker from './worker/index.js'
export function storage(path='dinners.sqlite'){
 const db=new DatabaseSync(path)
 db.exec('CREATE TABLE IF NOT EXISTS kitchens (id TEXT PRIMARY KEY NOT NULL, version INTEGER NOT NULL, data TEXT NOT NULL)')
 return {prepare(sql){const q=db.prepare(sql);return {bind(...params){return {first:()=>q.get(...params),run:()=>({meta:q.run(...params)})}}}}}
}
export function handler(DB){
 return async(req,res)=>{
 try{
 const chunks=[];let size=0
 for await(const chunk of req){chunks.push(chunk);if((size+=chunk.length)>4096){res.writeHead(413).end();return}}
 const body=size?Buffer.concat(chunks):undefined
 const result=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body}),{DB})
 res.writeHead(result.status,Object.fromEntries(result.headers)).end(Buffer.from(await result.arrayBuffer()))
 }catch(e){console.error(e);if(!res.headersSent)res.writeHead(500);res.end()}
 }
}
if(process.argv[1]===new URL(import.meta.url).pathname||process.argv[1]===decodeURIComponent(new URL(import.meta.url).pathname)){
 const port=Number(process.env.PORT||3180)
 createServer(handler(storage())).listen(port,'0.0.0.0',()=>{
 for(const a of Object.values(networkInterfaces()).flat())if(a.family==='IPv4')console.log('Open http://'+a.address+':'+port)
 })
}
