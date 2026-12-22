(()=>{
const one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
for(const link of all('.paperActions a[target="_blank"]')){
 link.innerHTML='Open PDF<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3h7v7M21 3 10 14M10 5H4v15h15v-6"/></svg>'
}
const menu=one('#menu'),nav=one('#navigation')
if(menu){
 menu.hidden=false
 menu.onclick=()=>{let open=nav.classList.toggle('shown');menu.setAttribute('aria-expanded',open);menu.textContent=open?'Close':'Menu'}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('shown')){menu.click();menu.focus()}})
 nav.onclick=()=>{if(nav.classList.contains('shown'))menu.click()}
}
const key='wjec.progress.1',path=location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/')
let progress={}
function read(){try{let p=JSON.parse(localStorage.getItem(key)||'{}');if(p&&typeof p==='object')progress=p}catch{}}
read()
const rate=one('#rate'),states=['New','To revisit','Practising','Confident']
if(rate){
 rate.innerHTML='<b>How did you get on?</b><select aria-label="My confidence">'+states.map(x=>'<option>'+x+'</option>').join('')+'</select><small role="status">On this device only</small><a href="../../#plan">My revision plan</a>'
 let select=rate.querySelector('select')
 select.value=progress[path]?.state||'New'
 select.onchange=()=>{
  read()
  if(select.value==='New')delete progress[path]
  else progress[path]={state:select.value,date:Date.now()}
  try{localStorage.setItem(key,JSON.stringify(progress));rate.querySelector('small').textContent='Updated on this device'}catch{rate.querySelector('small').textContent='Storage unavailable. This change will be lost.'}
 }
 const back=one('.crumb a')
 try{const from=new URL(document.referrer);if(from.origin===location.origin&&/^\/(unit[123]\/)?$/.test(from.pathname)){back.textContent='Back to results';back.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&history.length>1){e.preventDefault();history.back()}}}}catch{}
}
const plan=one('#plan')
if(plan){
 let fields=['lookup','level','scope','progressFilter'].map(id=>one('#'+id)),rows=all('.resource')
 function decorate(){
  read()
  for(let row of rows){
   const id=row.querySelector('a').pathname,state=progress[id]?.state||'New'
   row.dataset.status=state
   const small=row.querySelector('small')
   small.dataset.original||=small.textContent
   small.textContent=small.dataset.original+(state==='New'?'':' · '+state)
  }
 }
 function summarize(){
  const available=rows.filter(r=>!r.hidden),conf=available.filter(r=>r.dataset.status==='Confident').length
  const time=r=>progress[r.querySelector('a').pathname]?.date||0
  const next=['To revisit','Practising','New'].map(x=>available.filter(r=>r.dataset.status===x).sort((a,b)=>time(a)-time(b))[0]).find(Boolean)
  plan.innerHTML='<details '+(location.hash==='#plan'||plan.querySelector('details')?.open?'open':'')+'><summary>My revision <span>'+conf+' of '+available.length+' confident</span></summary><progress max="'+(available.length||1)+'" value="'+conf+'" aria-label="Confident topics"></progress><p></p><small>Rate a topic after marking it. Your plan prioritises topics to revisit, then practice, then new topics. Progress stays in this browser.</small></details><button type="button">Reset filters</button>'
  const line=plan.querySelector('p')
  if(next){
   const topic=next.querySelector('a.lesson')
   line.textContent='Try next · Unit '+topic.pathname[5]+' · '
   line.append(topic.cloneNode(true))
  }else line.textContent=available.length?'Ready for a timed mock? Choose Predicted papers in the menu.':'Clear a filter to find more topics.'
  plan.querySelector('button').onclick=()=>{fields.forEach(el=>el.value='');refresh();fields[0].focus()}
 }
 function refresh(){update();summarize()}
 function restore(){
  decorate()
  let view=history.state?.library
  if(view)fields.forEach((el,i)=>el.value=view.values[i])
  refresh()
  if(view){all('.subject').forEach((g,i)=>g.open=view.groups.includes(i));requestAnimationFrame(()=>window.scrollTo(0,view.y))}
 }
 fields.forEach(el=>el[el.type==='search'?'oninput':'onchange']=refresh)
 window.addEventListener('hashchange',()=>{if(location.hash==='#plan')plan.querySelector('details').open=true})
 document.addEventListener('click',e=>{if(e.target.closest('a.lesson'))history.replaceState({library:{values:fields.map(el=>el.value),groups:all('.subject').flatMap((g,i)=>g.open?[i]:[]),y:scrollY}},'')},true)
 restore()
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
}
if(typeof strand!=='undefined'){
 const setup=()=>{
  if(!one('#filters'))return
  const sel=document.createElement('select')
  sel.className='groupPicker';sel.setAttribute('aria-label','Topic group')
  sel.add(new Option('All topic groups','-1'))
  groups.forEach(([title],i)=>sel.add(new Option(title,i)))
  sel.value=strand
  sel.onchange=()=>pick(Number(sel.value))
  one('#filters').before(sel)
 }
 const view=history.state?.unitView
 if(view&&view.hash===location.hash){query=view.q;tier=view.t;strand=view.s;render();requestAnimationFrame(()=>scrollTo(0,view.y))}
 setup()
 addEventListener('hashchange',setup)
 document.addEventListener('click',e=>{if(e.target.closest('a.lesson,a.try'))history.replaceState({unitView:{q:query,t:tier,s:strand,hash:location.hash,y:scrollY}},'')},true)
}
})()

;(()=>{
 const id='G-GJXZF8P94P',key='wjec.stats.v1',footer=document.querySelector('footer')
 const notice=document.createElement('aside')
 notice.className='privacyChoice'
 notice.setAttribute('aria-label','Optional analytics')
 notice.innerHTML='<div><b>Help improve these worksheets?</b><p>Optional Google Analytics cookies measure page visits, PDF clicks and tutoring referrals. Your searches and revision ratings stay in this browser.</p><details><summary>Privacy and storage</summary><p>Clean Design UK uses Google Analytics to understand how pupils use the site. If you agree, Google receives the page path, device information, a cookie identifier and the resources you click. Advertising features are disabled. Analytics cookies last up to 90 days. We remember your choice here for 90 days. You can change it in the footer. Removing site data also clears bookmarks and revision progress. <a href="https://policies.google.com/technologies/partner-sites">How Google uses information</a></p></details></div><div><button type="button">Decline</button><button type="button">Allow analytics</button></div>'
 const change=document.createElement('button')
 change.className='manageStats';change.type='button';change.textContent='Privacy and cookies'
 footer.append(document.createElement('br'),change)
 footer.before(notice)
 function read(){try{const v=JSON.parse(localStorage.getItem(key));return v?.until>Date.now()?v.allow:null}catch{return null}}
 const live=location.hostname==='wjecgcse.co.uk'
 let started=false
 function start(){
  if(started||!live||read()!==true)return
  started=true
  window.dataLayer=window.dataLayer||[]
  function tag(){window.dataLayer.push(arguments)}
  window.gtag=tag
  tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})
  tag('js',new Date())
  tag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:'none',cookie_expires:7776000,cookie_update:false,page_location:location.origin+location.pathname,page_referrer:''})
  tag('event','page_view',{page_title:document.title})
  const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(s)
  document.addEventListener('click',e=>{
   const a=e.target.closest('a[href]')
   if(!a||read()!==true)return
   const url=new URL(a.href)
   if(url.origin===location.origin&&/\.(pdf|zip)$/i.test(url.pathname))tag('event',a.hasAttribute('download')?'resource_download_click':'resource_open',{file_name:url.pathname.split('/').pop()})
   if(url.searchParams.get('utm_campaign')==='parent_tuition')tag('event','tutoring_referral',{link_domain:url.hostname})
  },true)
 }
 function stop(){
  window['ga-disable-'+id]=true
  for(const name of ['_ga','_ga_'+id.slice(2)])document.cookie=name+'=;Path=/;Max-Age=0;SameSite=Lax'
 }
 function choose(allow){
  try{localStorage.setItem(key,JSON.stringify({allow,until:Date.now()+7776000000}))}catch{}
  notice.hidden=true
  if(allow){window['ga-disable-'+id]=false;start()}
  else stop()
 }
 notice.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(i===1))
 change.onclick=()=>{notice.hidden=false;notice.querySelector('button').focus()}
 notice.hidden=read()!==null||self!==top
 if(read()===true)start()
 else stop()
 addEventListener('storage',e=>{if(e.key===key||e.key===null){if(read()!==true)stop();notice.hidden=read()!==null}})
})()
