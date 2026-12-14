import sources from './sources.json' with {type:'json'}
import {writeFile} from 'node:fs/promises'
import {loadPage} from './server.mjs'
for(const [file,items] of Object.entries(sources)){
 const records=[]
 for(const item of items){
  try{
   const page=await loadPage(item.source)
   if(!page)throw Error('No recipe returned')
   records.push({...page,...item})
   console.log('Read',item.title)
  }catch(err){console.warn('Skipped',item.source,err.message)}
 }
 if(records.length)await writeFile(file+'.json',JSON.stringify(records,null,2))
}
