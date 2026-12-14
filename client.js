import {BookOpen,Heart,CodeXml,Plus,Search,SlidersHorizontal,ArrowDownWideNarrow,ChevronDown,Croissant,Salad,CookingPot,Apple,CakeSlice,LayoutGrid,Clock,Users,X,Link,Check} from 'lucide'
const icons={BookOpen,Heart,CodeXml,Plus,Search,SlidersHorizontal,ArrowDownWideNarrow,ChevronDown,Croissant,Salad,CookingPot,Apple,CakeSlice,LayoutGrid,Clock,Users,X,Link,Check}
const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(i,w=19)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[i].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}</svg>`
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
const dialog=$('dialog'),search=$('.search input'),grid=$('#grid')
const meals=['Breakfast','Lunch','Dinner','Snack','Dessert']
let meal='',favorites=false,selected=[],match='all',list=[],all=[],requestNo=0,toastTimer
async function call(url,method='GET',data){
 const res=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const body=await res.json()
 if(!res.ok)throw Error(body.error||'Request failed')
 return body
}
function toast(msg){
 $('#toast').hidden=false;$('#toast').textContent=msg;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('#toast').hidden=true,3500)
}
function modal(body){
 dialog.innerHTML=`<button class="close" aria-label="Close">${icon('X')}</button>`+body
 $('.close').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left||e.target===dialog&&e.clientX>dialog.getBoundingClientRect().right)dialog.close()}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.hidden=true},true)
function endpoint(){
 const p=new URLSearchParams()
 if(search.value.trim())p.set('q',search.value.trim())
 if(meal)p.set('meal',meal)
 if(selected.length){p.set('ingredients',selected.join(','));if(match==='any')p.set('match',match)}
 if(favorites)p.set('favorite','true')
 if($('#sort').value)p.set('sort',$('#sort').value)
 return '/api/recipes'+(p.size?'?'+p:'')
}
const photo=r=>`<div class="photo">${r.image?'<img src="'+esc(r.image)+'" alt="">':''}</div>`
const meta=r=>`<div class="meta">${r.minutes?'<span>'+icon('Clock')+r.minutes+' min</span>':''}${r.servings?'<span>'+icon('Users')+(/^\d+$/.test(r.servings)?'Serves ':'')+esc(r.servings)+'</span>':''}</div>`
function render(){
 grid.innerHTML=list.map((r,i)=>`<article>${photo(r)}<div class="cardbody"><span class="badge ${r.meal}">${r.meal}</span><h3><button data-open="${i}">${esc(r.title)}</button></h3>${meta(r)}</div><button class="heart" data-star="${i}" aria-label="Favorite ${esc(r.title)}" aria-pressed="${r.favorite}">${icon('Heart',21)}</button></article>`).join('')
 if(!list.length){
 const emptyFav=favorites&&!meal&&!search.value&&!selected.length
 grid.innerHTML=`<div class="empty"><h2>${emptyFav?'No favorites yet':'No recipes found'}</h2><p>${emptyFav?'Tap the heart on a recipe to keep it here.':'Try another ingredient or clear your filters.'}</p><button class="outline" id="reset">${emptyFav?'Browse library':'Reset search'}</button></div>`
 $('#reset').onclick=()=>reset(false)
 }
}
async function refresh(){
 const id=++requestNo
 $('#library').classList.toggle('active',!favorites)
 $('#favorites').classList.toggle('active',favorites)
 $('h1').textContent=favorites?'Favorites':'Recipe library'
 $('#tags').innerHTML=(selected.length>1?(match==='all'?'All of':'Any of'):'')+selected.map((s,i)=>`<button data-remove="${i}">${esc(s)}${icon('X',14)}</button>`).join('')
 document.querySelectorAll('#types button').forEach(b=>{b.classList.toggle('active',meal===b.dataset.meal);b.setAttribute('aria-pressed',meal===b.dataset.meal)})
 try{
 const url=endpoint(),items=await call(url)
 if(id!==requestNo)return
 if(url==='/api/recipes')all=items
 list=items;render()
 }catch(e){grid.textContent=e.message}
}
function reset(fav){favorites=fav;meal='';selected=[];search.value='';$('#sort').value='';refresh()}
$('#types').innerHTML=['',...meals].map((m,i)=>`<button data-meal="${m}">${icon(['LayoutGrid','Croissant','Salad','CookingPot','Apple','CakeSlice'][i],17)}${m||'All recipes'}</button>`).join('')
$('#types').onclick=e=>{const b=e.target.closest('button');if(b){meal=b.dataset.meal;refresh()}}
$('#tags').onclick=e=>{const b=e.target.closest('button');if(b){selected.splice(+b.dataset.remove,1);refresh()}}
$('#sort').onchange=refresh
$('#library').onclick=()=>reset(false)
$('#favorites').onclick=()=>reset(true)
let timer
search.oninput=()=>{clearTimeout(timer);timer=setTimeout(refresh,140)}
grid.onclick=async e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.open)return detail(list[b.dataset.open])
 if(b.dataset.star){
 const r=list[b.dataset.star];b.disabled=true
 try{await call('/api/recipes/'+r.id,'PATCH',{favorite:!r.favorite});await refresh()}catch(err){toast(err.message);b.disabled=false}
 }
}
function detail(r){
 modal(`${photo(r)}<div class="pad"><h2>${esc(r.title)}</h2>${meta(r)}
 <p>${r.meal} · <a href="${esc(r.source)}" target="_blank" rel="noreferrer">View on ${esc(new URL(r.source).hostname.replace('www.',''))}</a></p>
 <h3>Ingredients</h3>${r.ingredients.map(s=>'<label class="check"><input type="checkbox">'+esc(s)+'</label>').join('')}
 <h3>Directions</h3><ol>${r.directions.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
 ${r.id.length===36?'<button class="danger" id="delete">Remove from library</button>':''}</div>`)
 if($('#delete'))$('#delete').onclick=async()=>{
 if(!confirm('Remove this imported recipe?'))return
 try{await call('/api/recipes/'+r.id,'DELETE');dialog.close();reset(false);toast('Recipe removed')}catch(e){$('#delete').textContent=e.message}
 }
}
$('#filter').onclick=async()=>{
 const pending=new Set(selected)
 modal(`<div class="pad"><h2>Filter by ingredients</h2>
 <label class="field">Find an ingredient<input id="find" placeholder="Try garlic, lemon, or rice" autofocus></label>
 <div id="choices" class="options"></div>
 <div class="row end"><button id="clear">Clear</button><label class="sort"><select id="mode" aria-label="Ingredient match"><option value="all">Match all</option><option value="any">Match any</option></select>${icon('ChevronDown')}</label><button class="primary" id="apply">Apply filters</button></div></div>`)
 $('#mode').value=match
 if(!all.length)all=await call('/api/recipes')
 const pool='garlic,lemon,chicken,tomato,olive oil,egg,butter,cheese,salmon,rice,honey,basil,flour,avocado,onion,spinach,banana,soy sauce,pepper,cream,chocolate,parsley,milk,sugar,cucumber,beans,beans,chickpeas,feta,parmesan,spaghetti,broccoli,mushroom,carrot,potato,beef,chili,vanilla,cinnamon,vinegar'.split(',')
 const lines=all.flatMap(r=>r.ingredients).join(' ').toLowerCase()
 function choices(){
 const q=$('#find').value.trim().toLowerCase().replaceAll(',','')
 const words=[...new Set([...pending,...(q?[q]:[]),...pool.filter(s=>lines.includes(s)&&s.includes(q))])]
 $('#choices').innerHTML=words.map(s=>`<button class="${pending.has(s)?'chosen':''}" aria-pressed="${pending.has(s)}">${esc(s)}</button>`).join('')
 }
 $('#choices').onclick=e=>{if(e.target.tagName==='BUTTON'){const t=e.target.textContent;if(pending.has(t))pending.delete(t);else pending.add(t);$('#find').value='';choices()}}
 $('#find').oninput=choices
 $('#find').onkeydown=e=>{if(e.key==='Enter'&&e.target.value.trim()){pending.add(e.target.value.trim().toLowerCase().replaceAll(',',''));e.target.value='';choices()}}
 $('#clear').onclick=()=>{pending.clear();$('#find').value='';choices()}
 $('#apply').onclick=()=>{selected=[...pending];match=$('#mode').value;dialog.close();refresh()}
 choices()
}
$('#api').onclick=()=>{
 const urls=[endpoint(),'/api/meals',...(list[0]?['/api/recipes/'+list[0].id]:[])]
 modal(`<div class="pad"><h2>Recipe API</h2><p>Run a live query using your current library filters.</p>
 <label class="field">Endpoint<select id="route"><option>Filtered recipes</option><option>Meal types</option>${list.length?'<option>First matching recipe</option>':''}</select></label>
 <code id="url"></code><pre></pre>
 <div class="row"><button class="outline" id="copy">Copy URL</button><button class="primary" id="run">Run query</button></div>
 <h3>Query parameters</h3><p>Filter by meal, q, favorite, or a comma-separated list of ingredients. Set match to all or any. Sort by time or title.</p>
 <code>GET /api/recipes?meal=Dinner&amp;ingredients=garlic,lemon</code>
 <h3>Import a recipe</h3><p>POST a JSON object with a url to <code>/api/extract</code>. Review the returned recipe object and POST it to <code>/api/recipes</code> to save it. Requests require site access.</p></div>`)
 const getUrl=()=>urls[$('#route').selectedIndex]
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+getUrl());$('#copy').textContent='Copied'}catch{$('#url').textContent=location.origin+getUrl()}}
 $('#route').onchange=$('#run').onclick=async()=>{
 const url=getUrl(),pre=$('pre');$('#url').textContent='GET '+url;pre.textContent='Loading…';$('#copy').textContent='Copy URL'
 try{const result=await call(url);if($('#route')&&getUrl()===url)pre.textContent=JSON.stringify(result,null,2)}catch(e){pre.textContent=e.message}
 }
 $('#run').click()
}
$('#add').onclick=async()=>{
 modal(`<div class="pad"><h2>Import recipe</h2><form><label class="field">Recipe URL<input type="url" required autofocus placeholder="https://…" id="link"></label>
 <p>Use a public recipe page with structured recipe data.</p><p class="error" role="alert"></p>
 <div class="row"><button class="primary" id="extract">${icon('Link')}Extract recipe</button><button type="button" id="manual">Enter manually</button></div></form>
 <h3>Try an example</h3><div class="options" id="samples"></div></div>`)
 const form=$('form'),input=$('#link')
 $('#manual').onclick=()=>{if(input.reportValidity()&&/^https?:\/\//i.test(input.value))review({source:input.value,meal:'Dinner',ingredients:[],directions:[]})}
 form.onsubmit=async e=>{
 e.preventDefault()
 const b=$('#extract');b.disabled=true;b.textContent='Reading recipe…';$('.error').textContent=''
 try{const data=await call('/api/extract','POST',{url:input.value});if(dialog.open&&form.isConnected)review(data.recipe,data.cached)}
 catch(err){if(form.isConnected){$('.error').textContent=err.message;b.disabled=false;b.textContent='Extract recipe'}}
 }
 try{const samples=await call('/api/examples');if(!form.isConnected)return; if(!samples.length)$('#samples').previousElementSibling.hidden=true
 samples.forEach(r=>{const b=document.createElement('button');b.textContent=r.title;b.onclick=()=>{input.value=r.source;form.requestSubmit()};$('#samples').append(b)})
 }catch{}
}
function review(r,cached){
 modal(`<div class="pad"><h2>Review recipe</h2><p>${cached?'The publisher was unavailable. Showing a saved copy of this example. ':''}<a href="${esc(r.source)}" target="_blank" rel="noreferrer">View original recipe</a></p>
 <form>
 <label class="field">Name<input name="title" required value="${esc(r.title)}"></label>
 <div class="row"><label class="field">Meal type<select name="meal">${meals.map(m=>'<option '+(r.meal===m?'selected':'')+'>'+m+'</option>').join('')}</select></label>
 <label class="field">Minutes<input name="minutes" type="number" min="0" value="${r.minutes||''}"></label>
 <label class="field">Servings<input name="servings" value="${esc(r.servings)}"></label></div>
 <label class="field">Ingredients · one per line<textarea required rows="6" name="ingredients">${esc(r.ingredients.join('\n'))}</textarea></label>
 <label class="field">Directions · one step per line<textarea required rows="7" name="directions">${esc(r.directions.join('\n'))}</textarea></label>
 <p class="error" role="alert"></p><button class="primary">${icon('Check')}Save to library</button></form></div>`)
 $('form').onsubmit=async e=>{
 e.preventDefault();const item=Object.fromEntries(new FormData(e.target))
 for(const k of ['ingredients','directions'])item[k]=item[k].split('\n').map(s=>s.trim()).filter(Boolean)
 try{await call('/api/recipes','POST',{...r,...item,minutes:Number(item.minutes)});dialog.close();reset(false);toast('Recipe added to library')}
 catch(err){$('.error').textContent=err.message}
 }
}
refresh()
