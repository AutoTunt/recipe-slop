import test from 'node:test'
import assert from 'node:assert/strict'
import {extract,webUrl} from './extract.mjs'
import {api} from './server.mjs'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
const source='https://example.org/salad'
const html='<script type="application/ld+json">'+JSON.stringify({'@graph':[[{'@type':['Recipe'],name:'Lime &amp; kale',recipeIngredient:['1 lime','2 cups kale'],recipeInstructions:[{itemListElement:[{text:'Wash kale.'},{text:'Add lime.'}]}],totalTime:'PT1H5M',recipeCategory:'Lunch'}]]})+'</script>'
const recipe=extract(html,source)
test('reads nested recipe schema, entities, time and sections',()=>{
 assert.equal(recipe.minutes,65)
 assert.deepEqual(recipe.directions,['Wash kale.','Add lime.'])
 assert.equal(recipe.title,'Lime & kale')
 assert.equal(recipe.meal,'Lunch')
 assert.equal(extract('ordinary article',source),undefined)
})
test('validates URL format',()=>{
 for(const u of ['file:///etc','http://127.0.0.1','http://[::1]','https://localhost','https://user:pass@example.org'])assert.equal(webUrl(u),'')
 assert.equal(webUrl(source+'#recipe'),source)
})
test('save, deduplicate, filter, favorite and remove through SQL',async()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(fs.readFileSync('drizzle/0000_recipes.sql','utf8'))
 const binding={batch:items=>items.map(i=>i.run()),prepare(sql){
 const stmt=db.prepare(sql);let params=[]
 return {bind(...args){params=args;return this},all:()=>({results:stmt.all(...params)}),first:()=>stmt.get(...params),run:()=>({meta:stmt.run(...params)})}
 }}
 const call=(path='',method='GET',body)=>api(new Request('https://example.org/api/recipes'+path,{method,headers:{'content-type':'application/json'},body:JSON.stringify(body)}),binding)
 const saved=await call('','POST',recipe)
 assert.equal(saved.status,201)
 const {id}=await saved.json()
 assert.equal((await call('','POST',recipe)).status,409)
 const find=async q=>(await (await call('?'+q)).json()).some(x=>x.id===id)
 assert(await find('meal=Lunch&ingredients=lime,kale'))
 assert(!await find('meal=Dinner&ingredients=lime'))
 assert(!await find('ingredients=kale,soy'))
 assert(await find('ingredients=kale,soy&match=any'))
 assert(!await find('favorite=true'))
 await call('/'+id,'PATCH',{favorite:true})
 assert(await find('favorite=true'))
 await call('/'+id,'DELETE')
 assert.equal((await call('/'+id)).status,404)
})
