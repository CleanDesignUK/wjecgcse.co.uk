(()=>{
 if(!matchMedia('(pointer: coarse)').matches)return
 const sheet=document.createElement('dialog')
 if(!sheet.showModal)return
 sheet.id='saving'
 sheet.setAttribute('aria-labelledby','saveHeading')
 sheet.innerHTML='<h2 id="saveHeading">Save PDF</h2><strong></strong><p role="status">Check Downloads. If the file is missing, try one of the options below.</p><a target="_blank" rel="noopener">Open original PDF</a><button hidden id="fileShare">Share PDF</button><button id="copyPDF">Copy PDF link</button><input aria-label="PDF link" readonly hidden><p>In ChatGPT on Android, paste the link into Chrome and use the download icon. On iPhone, open in Safari and choose Share, then Save to Files.</p><button id="finishSave">Done</button>'
 document.body.append(sheet)
 const find=s=>sheet.querySelector(s),open=find('a'),copy=find('#copyPDF'),share=find('#fileShare'),box=find('input'),status=find('p')
 let serial=0
 find('#finishSave').onclick=()=>sheet.close()
 sheet.onclose=()=>{serial++;share.onclick=null}
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(box.value);copy.textContent='Link copied'}
  catch{box.hidden=false;box.focus();box.select();copy.textContent='Select and copy the link below'}
 }
 document.addEventListener('click',async e=>{
  const link=e.target.closest('a[data-save-pdf],a[data-act="download"],a[download][href$=".zip"]')
  if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  const id=++serial,url=new URL(link.href),name=decodeURIComponent(url.pathname.split('/').pop()),zip=name.endsWith('.zip')
  box.value=open.href=url.href
  find('strong').textContent=name.replace(/[-_]/g,' ')
  find('h2').textContent=zip?'Save ZIP':'Save PDF'
  open.textContent=zip?'Open ZIP file':'Open original PDF'
  open.hidden=zip
  copy.textContent=zip?'Copy ZIP link':'Copy PDF link'
  box.hidden=share.hidden=true
  status.textContent='Check Downloads. If the file is missing, try one of the options below.'
  sheet.showModal()
  if(zip)return
  try{
   const r=await fetch(url)
   if(!r.ok)throw Error()
   const blob=await r.blob()
   if(await blob.slice(0,5).text()!=='%PDF-')throw Error()
   if(id!==serial)return
   status.textContent='PDF available ('+Math.ceil(blob.size/1024)+' KB). Check Downloads. If nothing appeared, open the PDF or copy its link.'
   const files=[new File([blob],name,{type:'application/pdf'})]
   if(navigator.share&&navigator.canShare?.({files})){
    share.hidden=false
    share.onclick=async()=>{try{await navigator.share({files})}catch(err){if(err.name!=='AbortError')status.textContent='Sharing is unavailable. Copy the link to your browser instead.'}}
   }
  }catch{if(id===serial)status.textContent='The PDF could not be checked. Open the original to check your connection or sign in.'}
 })
})()
