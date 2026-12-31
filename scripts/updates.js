'use strict';

// Keep session-only drafts, keys, and unsaved changes out of automatic reloads.
function hasUnsavedWorkspace(){
  if(savePending||saveFailed)return true;
  const data=prefs.remember?saved(draftsKey):null;
  return tabs.some((tab,i)=>{
    const row=data?.records?.[i];
    if((i||tab.name!=='Main Payload')&&row?.name!==tab.name)return true;
    return Object.values(tab.drafts).some(d=>{
      if(d.key||d.waiting||(d.output&&['uuid','passgen'].includes(d.tool)))return true;
      if(!d.input&&!d.second)return false;
      if(d.sample||memoryOnly(d)||!prefs.remember)return true;
      const doc=row?.docs?.find(x=>x.tool===d.tool);
      return !doc||doc.input!==d.input||doc.second!==d.second||doc.mode!==d.mode||doc.style!==d.style;
    });
  });
}
function watchReleases(){
  const release=document.documentElement.dataset.release;
  if(!release)return;
  const bar=$('updateNotice'),retryKey='dx_last_release_reload';
  let next='',checking=false,lastCheck=0,lastActivity=Date.now(),timer;
  function reload(manual){
    if(!next||document.hidden||$('modal').open)return;
    flushSession();
    const unsafe=hasUnsavedWorkspace();
    if(!manual){
      if(unsafe||document.activeElement?.matches('textarea,input,select,[contenteditable]'))return;
      if(Date.now()-lastActivity<15000)return;
      try{
        if(sessionStorage.getItem(retryKey)===next)return;
        sessionStorage.setItem(retryKey,next);
      }catch{return;}
    }else if(unsafe&&!window.confirm('Some text or results are only in this tab. Reloading will discard them. Reload anyway?'))return;
    window.location.reload();
  }
  function schedule(){
    clearTimeout(timer);
    if(next&&!document.hidden)timer=setTimeout(()=>reload(false),16000);
  }
  async function check(){
    if(checking||document.hidden||Date.now()-lastCheck<5000)return;
    checking=true;lastCheck=Date.now();
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await fetch('/version.json',{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
      if(!response.ok)return;
      const info=await response.json();
      if(!/^[a-f0-9]{20}$/.test(info?.release))return;
      next=info.release===release?'':info.release;
      bar.hidden=!next;
      if(!next){try{sessionStorage.removeItem(retryKey);}catch{}}
      schedule();
    }catch{ /* Keep the running editor usable offline. */ }
    finally{clearTimeout(timeout);checking=false;}
  }
  $('updateReload').addEventListener('click',()=>reload(true));
  for(const event of ['keydown','pointerdown','input','focusout','wheel']){
    document.addEventListener(event,()=>{lastActivity=Date.now();if(next)schedule();},{passive:true});
  }
  window.addEventListener('online',check);
  window.addEventListener('pageshow',e=>{if(e.persisted)check();});
  window.addEventListener('focus',check);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
  setInterval(check,120000);
  check();
}
watchReleases();
