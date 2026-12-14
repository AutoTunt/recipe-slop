import {decode} from 'html-entities'
export const meals=['Breakfast','Lunch','Dinner','Snack','Dessert']
const clean=t=>decode(String(t??'').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim()
const first=x=>Array.isArray(x)?first(x[0]):x
function minutes(s){
 const parts=String(s).match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i)
 return parts? (+parts[1]||0)*1440+(+parts[2]||0)*60+(+parts[3]||0)+Math.ceil((+parts[4]||0)/60):0
}
export function webUrl(value){
 try{
 const u=new URL(value)
 if(!/^https?:$/.test(u.protocol)||u.port||u.username||u.password||!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname)||/\.(local|localhost|internal|invalid|test|lan|home|arpa)$/i.test(u.hostname))return ''
 u.hash=''
 return u.href
 }catch{return ''}
}
function steps(x){
 if(Array.isArray(x))return x.flatMap(steps)
 if(typeof x==='string')return x.split(/\n+/).map(clean)
 return x?.itemListElement?steps(x.itemListElement):[clean(x?.text||x?.name)]
}
function mealType(a){
 const t=a.recipeCategory+' '+a.name
 return /dessert|cookie|cake(?!s?\b.*pancake)|brownie|ice cream/i.test(t)&&!/pancake/i.test(t)?'Dessert':/breakfast|brunch|pancake|omelet|oats/i.test(t)?'Breakfast':/snack|appetizer|dip|hummus/i.test(t)?'Snack':/lunch|salad|sandwich|soup/i.test(t)?'Lunch':'Dinner'
}
export function parse(a,source){
 const im=first(a.image)
 let image=''
 try{image=webUrl(new URL(im?.url||im?.contentUrl||im||'',source))}catch{}
 return {title:clean(a.name),source,image:im?image:'',meal:mealType(a),minutes:minutes(a.totalTime)||minutes(a.prepTime)+minutes(a.cookTime),servings:clean(first(a.recipeYield)).replace(/\s+servings?$/i,''),ingredients:steps(a.recipeIngredient||a.ingredients).filter(Boolean),directions:steps(a.recipeInstructions).filter(Boolean)}
}
export function extract(html,source){
 for(const tag of html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi)){
 let j
 try{j=JSON.parse(tag[1].trim().replace(/^<!--|-->$/g,''))}catch{continue}
 const todo=[j]
 while(todo.length){
 const a=todo.pop()
 if(!a||typeof a!=='object')continue
 if([a['@type']].flat().some(t=>/(^|\/)Recipe$/i.test(t))){
 const r=parse(a,source)
 if(r.title&&r.ingredients.length&&r.directions.length)return r
 }
 for(const v of Object.values(a))if(v&&typeof v==='object')todo.push(v)
 }
 }
}
