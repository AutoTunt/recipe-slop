import {build} from 'esbuild'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const mime={webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',css:'text/css',html:'text/html; charset=utf-8',js:'text/javascript'}
export async function assets(){
 const files={}
 for(const f of fs.readdirSync('public'))files['/'+f]=[mime[f.split('.').pop()],fs.readFileSync('public/'+f,'base64')]
 const client=await build({entryPoints:['client.js'],bundle:true,minify:true,write:false})
 files['/app.js']=[mime.js,Buffer.from(client.outputFiles[0].contents).toString('base64')]
 return files
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const files=await assets()
 await build({stdin:{contents:"import {respond} from './server.mjs';const files="+JSON.stringify(files)+";export default {fetch(req,env){return respond(req,env.DB,files)}}",resolveDir:process.cwd()},bundle:true,format:'esm',outfile:'dist/server/index.js',minify:true})
}
