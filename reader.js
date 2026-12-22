(() => {
  const base = new URL('.', document.currentScript.src);
  const modal = document.createElement('dialog');
  if (!modal.showModal) return;
  modal.className = 'paperReader';
  modal.setAttribute('aria-labelledby','paperName');
  modal.innerHTML = '<div class="readTitle"><button data-act="close" autofocus>Close</button><strong id="paperName"></strong><a data-act="download" download>Download</a></div>'+
    '<div class="readTools"><button data-act="prev" aria-label="Previous page">‹</button><select data-act="page" aria-label="Choose page"></select><button data-act="next" aria-label="Next page">›</button><button data-act="minus" aria-label="Zoom out">−</button><button data-act="fit" aria-label="Fit page to width">Fit</button><button data-act="plus" aria-label="Zoom in">+</button></div>'+
    '<div class="readPane" tabindex="0"><div role="status"></div><div class="sheetImage"></div></div>'+
    '<div class="readFoot"><a data-act="open">Open original PDF</a><button data-act="share" hidden>Save / Share</button><button data-act="help" aria-label="How to save a PDF" aria-expanded="false" aria-controls="saveTips">?</button></div>'+
    '<div id="saveTips" hidden role="status"><b>PDF missing from Downloads?</b> On iPhone or iPad, choose Share → Save to Files. On Android, open the original PDF and use the download icon or menu. If you are inside an app, open this page in Safari or Chrome.</div>';
  document.body.append(modal);
  const get = a => modal.querySelector('[data-act="'+a+'"]');
  const pane = modal.querySelector('.readPane'), stage = pane.lastElementChild, message = pane.firstElementChild;
  let current, serial=0, resizeTimer;
  function controls(){
    const s=current;
    get('prev').disabled=!s.doc||s.page<=1;
    get('next').disabled=!s.doc||s.page>=s.doc.numPages;
    get('page').disabled=!s.doc;
    get('page').value=s.page;
    get('minus').disabled=!s.doc||s.zoom<=1;
    get('plus').disabled=!s.doc||s.zoom>=4;
    get('fit').disabled=!s.doc;
    get('fit').textContent=s.zoom===1?'Fit':Math.round(s.zoom*100)+'%';
  }
  function error(s){
    if(current!==s)return;
    stage.replaceChildren();
    message.textContent='This preview could not load. Try Open original PDF or Download. If asked, sign in again.';
    pane.scrollTo(0,0);
  }
  async function draw(reset=true){
    const s=current;
    if(!s?.doc)return;
    const ticket=++serial;
    s.render?.cancel();
    controls();
    const across=(pane.scrollLeft+pane.clientWidth/2)/pane.scrollWidth;
    const down=(pane.scrollTop+pane.clientHeight/2)/pane.scrollHeight;
    if(reset){stage.replaceChildren();message.textContent='Loading page '+s.page+'…';}
    try{
      const page=await s.doc.getPage(s.page);
      if(ticket!==serial)return;
      const size=page.getViewport({scale:1});
      const width=Math.min(pane.clientWidth-12,940)*s.zoom;
      const resolution=Math.min(2250,width*Math.max(1.6,Math.min(devicePixelRatio,3)));
      const vp=page.getViewport({scale:resolution/size.width});
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
      canvas.style.width=width+'px';
      canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Page '+s.page+' of '+s.doc.numPages);
      s.render=page.render({canvasContext:canvas.getContext('2d'),viewport:vp});
      await s.render.promise;
      if(ticket!==serial)return;
      message.textContent='';
      stage.replaceChildren(canvas);
      pane.scrollTo(reset?0:across*pane.scrollWidth-pane.clientWidth/2,reset?0:down*pane.scrollHeight-pane.clientHeight/2);
      page.cleanup();
    }catch(e){if(ticket===serial)error(s);}
  }
  function dispose(){
    if(!current)return;
    ++serial;
    const s=current;current=null;
    s.abort.abort();s.render?.cancel();s.job?.destroy().catch(()=>{});

    stage.replaceChildren();modal.close();
    document.documentElement.classList.remove('readingPaper');
    s.trigger.focus({preventScroll:true});
  }
  function leave(){
    const back=current?.pushed&&history.state?.wjecReader;
    dispose();
    if(back)history.back();
  }
  modal.oncancel=e=>{e.preventDefault();leave()};
  window.addEventListener('popstate',dispose);
  get('close').onclick=leave;
  get('prev').onclick=()=>{current.page--;draw()};
  get('next').onclick=()=>{current.page++;draw()};
  get('page').onchange=e=>{current.page=Number(e.target.value);draw()};
  get('minus').onclick=()=>{current.zoom-=0.5;draw(false)};
  get('plus').onclick=()=>{current.zoom+=0.5;draw(false)};
  get('fit').onclick=()=>{current.zoom=1;draw()};
  const tips=modal.querySelector('#saveTips');
  function showHelp(visible){
    tips.hidden=!visible;
    get('help').setAttribute('aria-expanded',String(visible));
  }
  get('help').onclick=()=>showHelp(tips.hidden);
  // Preserve the native link and its user gesture even when previewing fails.
  get('download').onclick=()=>showHelp(true);
  get('share').onclick=async()=>{
    const s=current;
    try{await navigator.share({files:[s.file]})}
    catch(e){
      if(current!==s||e.name==='AbortError')return;
      get('share').hidden=true;
      showHelp(true);
    }
  };
  modal.onkeydown=e=>{
    if(e.target.tagName==='SELECT')return;
    if(e.key==='ArrowLeft')get('prev').click();
    if(e.key==='ArrowRight')get('next').click();
  };
  window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>draw(false),200)});
  async function openPaper(trigger,url){
    const s=current={trigger,page:Number(new URLSearchParams(url.hash.slice(1)).get('page'))||1,zoom:1,abort:new AbortController()};
    const name=decodeURIComponent(url.pathname.split('/').pop());
    modal.querySelector('strong').textContent=name.replace(/[-_]/g,' ').replace(/\.pdf$/i,'');
    get('open').href=url.href;
    url.hash='';
    get('download').href=url.href;get('download').download=trigger.download||name;
    showHelp(false);
    get('page').replaceChildren(new Option('Loading…','1'));
    get('share').hidden=true;
    message.textContent='Opening PDF…';
    controls();modal.showModal();pane.scrollTo(0,0);
    document.documentElement.classList.add('readingPaper');
    try{history.pushState({wjecReader:true},'');s.pushed=true}catch{}
    try{
      const [pdf,res]=await Promise.all([import(new URL('pdfjs/pdf.js',base).href),fetch(url,{signal:s.abort.signal})]);
      if(!res.ok)throw Error();
      const bytes=new Uint8Array(await res.arrayBuffer());
      if(current!==s)return;
      if(String.fromCharCode(...bytes.subarray(0,5))!=='%PDF-')throw Error();
      // A real File is only needed for the device share sheet. The Download
      // action always keeps the original same-origin HTTPS URL.
      try{
        if(navigator.share&&navigator.canShare&&window.File){
          const file=new File([bytes],get('download').download,{type:'application/pdf'});
          if(navigator.canShare({files:[file]})){
            s.file=file;
            get('share').hidden=false;
          }
        }
      }catch{ /* Some embedded browsers disallow sharing. */ }
      pdf.GlobalWorkerOptions.workerSrc=new URL('pdfjs/worker.js',base).href;
      s.job=pdf.getDocument({data:bytes,standardFontDataUrl:new URL('pdfjs/standard_fonts/',base).href,isEvalSupported:false,useWasm:false});
      s.doc=await s.job.promise;
      if(current!==s)return;
      s.page=Math.max(1,Math.min(s.doc.numPages,Math.trunc(s.page)));
      get('page').replaceChildren(...Array.from({length:s.doc.numPages},(_,i)=>new Option((i+1)+' / '+s.doc.numPages,i+1)));
      draw();
    }catch(e){error(s)}
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||a.closest('#saving')||a.hasAttribute('data-save-pdf')||current||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||modal.contains(a))return;
    const url=new URL(a.href);
    if(url.origin!==location.origin||!url.pathname.toLowerCase().endsWith('.pdf'))return;
    e.preventDefault();openPaper(a,url);
  });
})();
// Keep the native click uninterrupted. The host app may discard downloads,
// so give the pupil an independent way to open or share the same bytes.
(()=>{
 const sheet=document.createElement('dialog')
 if(!sheet.showModal)return
 sheet.id='saving'
 sheet.setAttribute('aria-labelledby','saveHeading')
 sheet.innerHTML='<h2 id="saveHeading">Save PDF</h2><strong></strong><p role="status">Check Downloads. If the file is missing, try one of the options below.</p><a>Open original PDF</a><button hidden id="fileShare">Share PDF</button><button id="copyPDF">Copy PDF link</button><input aria-label="PDF link" readonly hidden><p>In ChatGPT on Android, paste the link into Chrome and use the download icon. On iPhone, open in Safari and choose Share, then Save to Files.</p><button id="finishSave">Done</button>'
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
