import {DatabaseSync} from 'node:sqlite'
import http from 'node:http'
import fs from 'node:fs'
import {respond} from './server.mjs'
import {assets} from './build.mjs'
const sqlite=new DatabaseSync('sprig.sqlite')
if(!sqlite.prepare("select name from sqlite_master where name='recipes'").get())sqlite.exec(fs.readFileSync('drizzle/0000_recipes.sql','utf8'))
const DB={batch:arr=>arr.map(stmt=>stmt.run()),prepare(sql){
 const s=sqlite.prepare(sql)
 let args=[]
 return {bind(...values){args=values;return this},first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}
}}
const files=await assets()
http.createServer(async(req,res)=>{
 const chunks=[]
 for await(const b of req)chunks.push(b)
 const url=(req.headers['x-forwarded-proto']||'http')+'://'+req.headers.host+req.url
 const response=await respond(new Request(url,{headers:req.headers,method:req.method,body:chunks.length?Buffer.concat(chunks):undefined}),DB,files)
 res.writeHead(response.status,Object.fromEntries(response.headers))
 res.end(Buffer.from(await response.arrayBuffer()))
}).listen(Number(process.argv[process.argv.indexOf('--port')+1])||Number(process.env.PORT)||3000,process.argv.includes('--host')?process.argv[process.argv.indexOf('--host')+1]:'127.0.0.1')
