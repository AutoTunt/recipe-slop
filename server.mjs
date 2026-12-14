import {extract,webUrl,meals} from './extract.mjs'
import seed from './recipes.json' with {type:'json'}
import examples from './examples.json' with {type:'json'}

const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
const error=(message,status=400)=>json({error:message},status)
const insert='INSERT OR IGNORE INTO recipes(id,source,recipe,created) VALUES(?,?,?,?)'
let initialized
async function initialize(db){
 if(!(await db.prepare('SELECT id FROM recipes LIMIT 1').first())&&seed.length){
 await db.batch(seed.map((r,i)=>db.prepare(insert).bind(r.id,r.source,JSON.stringify(r),-i)))
 }
}
export async function loadPage(url){
 const signal=AbortSignal.timeout(8500)
 for(let i=0;i<5;i++){
 if(!webUrl(url))break
 const res=await fetch(url,{signal,redirect:'manual',headers:{accept:'text/html,application/xhtml+xml'}})
 if(res.status>=300&&res.status<400&&res.headers.has('location')){
 url=new URL(res.headers.get('location'),url).href
 continue
 }
 if(!res.ok||!res.headers.get('content-type')?.includes('html'))break
 let html='',total=0
 const decoder=new TextDecoder()
 for await(const chunk of res.body){
 total+=chunk.length
 if(total>4000000)break
 html+=decoder.decode(chunk,{stream:true})
 }
 return extract(html,url)
 }
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export function matches(r,p){
 const q=norm(p.get('q')||'').trim(),meal=p.get('meal')
 const terms=p.getAll('ingredients').flatMap(v=>v.split(',')).map(t=>norm(t).trim()).filter(Boolean)
 const lines=r.ingredients.map(norm)
 const has=t=>lines.some(line=>line.includes(t))
 return (!meal||norm(r.meal)===norm(meal))&&(p.get('favorite')!=='true'||r.favorite)&&
 (!q||norm(r.title).includes(q)||has(q))&&(!terms.length||(p.get('match')==='any'?terms.some(has):terms.every(has)))
}
function unpack(row){
 return {...JSON.parse(row.recipe),favorite:!!row.favorite}
}
export async function api(req,db){
 const u=new URL(req.url),p=u.searchParams,path=u.pathname.slice(5),method=req.method
 if(method!=='GET'&&((req.headers.has('origin')&&req.headers.get('origin')!==u.origin)||!req.headers.get('content-type')?.startsWith('application/json')))return error('Use a same-origin JSON request.',403)
 if(path==='meals')return json(meals)
 if(path==='examples')return json(examples.map(({title,source})=>({title,source})))
 let data
 if(method==='POST'||method==='PATCH'){
 try{const body=await req.text();if(body.length>80000)return error('Recipe is too long.');data=JSON.parse(body)||{}}catch{return error('Expected JSON.')}
 }
 if(path==='extract'&&method==='POST'){
 const link=webUrl(data.url)
 if(!link)return error('Enter a full public recipe URL, including https://.')
 const sample=examples.find(a=>a.source===link)
 let r
 try{r=await loadPage(link)}catch{}
 if(!r&&!sample)return error('No readable recipe found. The site may block access or lack Recipe metadata. Try another link or enter the recipe manually.',422)
 return json({recipe:r?{...r,image:sample?.image||r.image}:sample,cached:!r})
 }
 await (initialized??=initialize(db).catch(e=>{initialized=null;throw e}))
 if(path==='recipes'&&method==='GET'){
 const {results}=await db.prepare('SELECT recipe,favorite FROM recipes ORDER BY created DESC').all()
 const list=results.map(unpack).filter(r=>matches(r,p))
 if(p.get('sort')==='time')list.sort((a,b)=>(a.minutes||Infinity)-(b.minutes||Infinity))
 if(p.get('sort')==='title')list.sort((a,b)=>a.title.localeCompare(b.title))
 return json(list)
 }
 if(path==='recipes'&&method==='POST'){
 const {title,meal,minutes,servings,ingredients,directions}=data
 const source=webUrl(data.source)
 const valid=x=>Array.isArray(x)&&x.length&&x.every(s=>typeof s==='string'&&s.trim())
 if(!source||typeof title!=='string'||!title.trim()||!meals.includes(meal)||!valid(ingredients)||!valid(directions)||!Number.isInteger(minutes)||minutes<0||minutes>100000)return error('Check the URL, title, time, meal type, ingredients and steps.')
 const id=crypto.randomUUID()
 const image=examples.find(r=>r.source===source)?.image||webUrl(data.image)
 const r={id,title:title.trim(),meal,source,minutes,servings:String(servings||''),ingredients,directions,image}
 const result=await db.prepare(insert).bind(id,source,JSON.stringify(r),Date.now()).run()
 if(!result.meta.changes)return error('This URL is already in your library.',409)
 return json({...r,favorite:false},201)
 }
 const id=path.match(/^recipes\/([a-z0-9-]+)$/)?.[1]
 if(id){
 if(method==='PATCH'&&typeof data.favorite==='boolean')await db.prepare('UPDATE recipes SET favorite=? WHERE id=?').bind(+data.favorite,id).run()
 if(method==='DELETE'&&id.length===36){
 await db.prepare('DELETE FROM recipes WHERE id=?').bind(id).run()
 return json({deleted:id})
 }
 if(method==='GET'||method==='PATCH'){
 const row=await db.prepare('SELECT recipe,favorite FROM recipes WHERE id=?').bind(id).first()
 if(row)return json(unpack(row))
 }
 }
 return error('Route or recipe not found.',404)
}
export async function respond(req,db,assets){
 try{
 const path=new URL(req.url).pathname
 if(path.startsWith('/api/'))return await api(req,db)
 const file=assets[path==='/'?'/index.html':path]
 if(!Array.isArray(file))return new Response('Not found',{status:404})
 return new Response(Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)),{headers:{'content-type':file[0],'referrer-policy':'no-referrer','cache-control':path.endsWith('.webp')||path.endsWith('.woff2')?'private, max-age=86400':'no-cache','content-security-policy':"default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'"}})
 }catch(e){console.error(e.message);return error('The recipe service is unavailable. Please retry.',500)}
}
