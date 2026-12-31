'use strict';

let tabCounter=0,active=0,zoom='',recent=[defaultTool],toastTimer;
const makeTab=id=>({
  name:++tabCounter===1?'Main Payload':'Tab '+tabCounter,
  tool:id,editor:Object.hasOwn(workTools,id)?defaultTool:id,drafts:{}
});
const tabs=[];
function newDraft(id){
  const tool=catalog[id];
  return {tool:id,indent:prefs.indent,style:['json','jwt'].includes(id)?'pretty':'raw',raw:'',inStyle:'',sample:false,input:'',second:'',mode:tool.modes===basicModes?1:0,key:tool.option==='word'?'KEY':'',shift:13,output:'',view:'',zone:'ist',unit:'auto',waiting:false,error:'',dirty:false};
}
function current(){
  const tab=tabs[active];
  return tab.drafts[tab.tool]??=newDraft(tab.tool);
}
function sample(d){
  const t=catalog[d.tool];
  Object.assign(d,newDraft(d.tool),{input:t.sample,dirty:true,sample:true,indent:d.indent});
  if(d.tool==='base64')d.style='pretty';
  
  if(d.tool==='diff')d.second=jsonDemo.replace('Engineer','Developer').replace('true','false');
}
function notify(message){
  clearTimeout(toastTimer);
  const root=$('modal').open?$('modal'):document.body;
  root.append($('toast'));
  $('toast').textContent=message;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,2400);
}
function applyPrefs(){
  const root=document.documentElement;
  root.dataset.theme=prefs.theme;
  root.classList.toggle('nowrap',!prefs.wrap);
  root.classList.toggle('unnumbered',!prefs.nums);
  root.style.setProperty('--editor-size',prefs.font==='auto'?'var(--default-code-size, 13px)':prefs.font+'px');
}
const media=matchMedia('(max-width: 970px)');
function toggleSidebar(open){
  const root=document.documentElement;
  if(media.matches){
    const show=open??!root.classList.contains('drawer');
    root.classList.toggle('drawer',show);
    $('main').inert=show;
    $('sidebar').inert=!show;
    if(show)$('sidebar').querySelector('.wordmark').focus();
    else if($('sidebar').contains(document.activeElement))$('topbar').querySelector('.burger').focus();
  }else{
    $('main').inert=$('sidebar').inert=false;
    root.classList.remove('drawer');
    if(open===undefined)root.classList.toggle('collapsed');
  }
  requestAnimationFrame(realign);
}
media.addEventListener('change',()=>toggleSidebar(false));
function chooseTool(id){
  dismiss();
  toggleSidebar(false);
  const tab=tabs[active],previous=current();
  const special=Object.hasOwn(workTools,id);
  tab.tool=id;zoom='';
  if(!special)tab.editor=id;
  recent=[id,...recent.filter(x=>x!==id)].slice(0,10);
  const d=current();
  if(!d.seen&&!d.input){
    if(!previous.sample&&!special&&!Object.hasOwn(workTools,previous.tool)
       &&previous.input&&!['jwt','aes','passgen','hmac'].includes(previous.tool)&&catalog[id].option!=='count'){
      d.input=previous.input;
      if(catalog[id].modes===basicModes&&isJsonDocument(d.input))d.mode=0;
      d.dirty=true;
    }else if(['time','jwt','diff','curl','json','base64','uuid','passgen'].includes(id))sample(d);
  }
  d.seen=true;
  draw();saveSession();
}
function setInput(value){
  const d=current();
  deferSave();
  d.input=value;d.inStyle='';d.sample=false;$('input').value=value;
  if(d.tool==='diff')showDiff();
  else{alignLines('input');queueRun();}
}
function dismiss(){
  ipRequest?.abort();
  document.body.append($('toast'));$('toast').hidden=true;
  $('modal').close();
  $('modal').innerHTML='';
}
function dialog(title,content,large=false){
  document.body.append($('toast'));$('toast').hidden=true;
  const el=$('modal');
  el.className=large?'large':'';
  el.innerHTML=`<div class="dialoghead"><h2 id="modal-name">${esc(title)}</h2>${action('dismiss','x','','Close dialog','ghost','',21)}</div>${content}`;
  if(!el.open)el.showModal();
}
function switcher(key,options){
  return `<div class="modes">${options.map(([v,label])=>action('pref','',label,label,String(prefs[key])===v?'selected':'',key+'='+v)).join('')}</div>`;
}
function shortcuts(){
  const pairs=[['Open all tools','Ctrl K'],['Run conversion','Ctrl Enter'],['Beautify JSON','Alt B'],['Minify JSON','Alt M'],['Swap panels','Alt S'],['New workspace','Alt N'],['Exit expanded view or dialog','Esc']];
  dialog('Keyboard shortcuts',`<div class="settings">${pairs.map(([what,keys])=>`<label>${what}<kbd>${keys}</kbd></label>`).join('')}<p>On macOS, use Command in place of Ctrl.</p></div>`);
}
async function copyText(value,button){
  if(!value)return notify('Nothing to copy yet');
  try{await navigator.clipboard.writeText(value);}
  catch{
    const field=document.createElement('textarea');
    field.value=value;field.className='copyfallback';document.body.append(field);
    field.select();let ok=false;
    try{ok=document.execCommand('copy');}catch{}
    field.remove();
    if(!ok)return notify('Select the text and use Ctrl+C');
  }
  if(button?.isConnected&&button.classList.contains('pane-action')){
    clearTimeout(button.restoreIcon);
    button.classList.add('did-copy');
    button.querySelector('svg').outerHTML=icon('check',16);
    button.restoreIcon=setTimeout(()=>{
      button.classList.remove('did-copy');
      button.querySelector('svg').outerHTML=icon('copy',16);
    },1200);
  }
  notify('Copied to clipboard');
}
function downloadResult(d){
  const value=d.tool==='diff'?d.second:d.output;
  if(!value)return notify('No output to download');
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));
  a.href=url;a.download='DecoderX-'+d.tool+((d.tool==='json'||isJsonDocument(value))?'.json':d.tool==='jsoncsv'?'.csv':'.txt');
  a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function swapText(d){
  if(['jwt','time','uuid','passgen'].includes(d.tool))return;
  if(d.tool==='diff')[d.input,d.second]=[d.second,d.input];
  else{
    if(!d.output)return notify('Enter some text first');
    d.input=d.output;
    if(d.tool==='json'||catalog[d.tool].modes===basicModes||['gzip','deflate','aes','defang'].includes(d.tool))d.mode=1-d.mode;
  }
  d.inStyle='';d.output='';d.raw='';d.dirty=true;d.sample=false;showWorkspace();deferSave();
  $('rail').querySelector('.swap')?.classList?.add('moving');
}
function activate(i){
  active=i;zoom='';
  chooseTool(current().tool);
}
function newTab(id=defaultTool,mode){
  if(tabs.length>=tabLimit)return notify('Close a workspace to open another');
  tabs.push(makeTab(id));active=tabs.length-1;
  current().seen=true;
  if(mode!==undefined)current().mode=mode;
  activate(active);
}
function closeTab(i){
  if(!Number.isInteger(i)||i<1||!tabs[i])return;
  if(Object.values(tabs[i].drafts).some(d=>!d.sample&&(d.input||d.second||d.key))){
    dialog('Close '+tabs[i].name+'?',`<div class="settings"><p>This clears the inputs in this workspace.</p><div class="credit">${action('dismiss','','Cancel','Cancel','outline')}${action('confirmed','','Close workspace','Close this workspace','primary',i)}</div></div>`);
  }else removeTab(i);
}
function removeTab(i){
  if(!Number.isInteger(i)||i<1||!tabs[i])return;
  tabs.splice(i,1);activate(Math.max(0,active-(i<=active?1:0)));
}
async function handle(act,v,button){
  const d=current();
  if($('modal').open&&$('modal').classList.contains('more-menu'))dismiss();
  switch(act){
    case 'my-ip':return showAddress();
    case 'shield':return handleShield();
    case 'ip-refresh':return lookupAddress();
    case 'copy-address':return copyText($('ownAddress').textContent);
    case 'sidebar':return toggleSidebar();
    case 'workspace':return chooseTool(v==='editor'?tabs[active].editor:v);
    case 'category':toggleSidebar(false);return library(v);
    case 'tools':return library(Object.hasOwn(workTools,d.tool)?'pins':catalog[d.tool].group);
    case 'locate':{
      if(zoom==='out'){zoom='';showWorkspace();}
      const input=$('input'),start=Number(v);
      input.focus();
      input.setSelectionRange(start,Math.min(input.value.length,start+1));
      const line=input.value.slice(0,start).split('\n').length;
      const row=$('input-mirror')?.querySelector('[data-num="'+line+'"]');
      if(row)input.scrollTop=Math.max(0,row.offsetTop-input.clientHeight/3);
      return;
    }
    case 'wrap':{
      prefs.wrap=!prefs.wrap;
      savePrefs();applyPrefs();realign();
      $('inPanel').querySelector('.wrap-toggle')?.setAttribute('aria-pressed',String(prefs.wrap));
      return;
    }
    case 'rename':return renameTab();
    case 'stats':return statistics();
    case 'input-menu':return openMore(button,true);
    case 'more':return openMore(button);
    case 'group':section=v;$('query').value='';return fillLibrary();
    case 'pin':{
      if(prefs.pins.includes(v))prefs.pins=prefs.pins.filter(x=>x!==v);
      else prefs.pins.push(v);
      savePrefs();
      return fillLibrary();
    }
    case 'tool':return chooseTool(v);
    case 'settings':toggleSidebar(false);return settings();
    case 'restore-legacy':return restoreLegacy();
    case 'pref':return applySetting(...v.split('='));
    case 'about':return dialog(catalog[d.tool].name,`<div class="settings"><p>${esc(catalog[d.tool].description)}</p>${action('tools','grid','Browse all tools','Browse all tools','outline')}</div>`);
    case 'shortcuts':return shortcuts();
    case 'dismiss':return dismiss();
    case 'clear-all':return askClearAll();
    case 'clear-confirmed':return clearWorkspaces();
    case 'qr':return qrCode();
    case 'chain':return chainOutput();
    case 'suggested':return useSuggestion(v);
    case 'theme':prefs.theme=prefs.theme==='light'?'dark':'light';savePrefs();applyPrefs();drawTop();paintSaveState();return;
    case 'feedback':return feedback();
    case 'clear':deferSave();zoom='';Object.assign(d,newDraft(d.tool),{mode:d.mode,zone:d.zone,unit:d.unit,indent:d.indent,seen:true});showWorkspace();$('input').focus();return;
    case 'sample':
      if(!d.sample&&(d.input||d.second)){
        if(tabs.length>=tabLimit)return notify('Close a tab to open the sample');
        newTab(d.tool,d.mode);
      }
      sample(current());deferSave();zoom='';return showWorkspace();
    case 'import':$('openFile').click();return;
    case 'format-in':return formatInput(v);
    case 'format-out':return formatOutput(v);
    case 'mode':{
      if(d.mode===+v)return;
      if(d.sample&&catalog[d.tool].modes===basicModes&&d.output)d.input=d.output;
      d.mode=+v;d.inStyle='';d.dirty=true;deferSave();return showWorkspace();
    }
    case 'swap':return swapText(d);
    case 'expand':zoom=zoom?'':v;return showWorkspace();
    case 'copy':return copyText(v==='in'?d.input:d.tool==='diff'?d.second:d.output,button);
    case 'value':return copyText(v);
    case 'paste':{
      if(zoom==='out'){zoom='';showWorkspace();}
      try{
        const s=await navigator.clipboard.readText();
        if(d===current()&&s)setInput(s);
        else if(!s)notify('Clipboard is empty');
      }catch{$('input').focus();notify('Use Ctrl+V to paste into the editor');}
      return;
    }
    case 'now':setInput(String(d.unit==='s'?Math.floor(Date.now()/1000):Date.now()));return;
    case 'run':return runNow();
    case 'download':return downloadResult(d);
    case 'tab':if(active!==+v)activate(+v);return;
    case 'remove':return closeTab(+v);
    case 'confirmed':dismiss();return removeTab(+v);
    case 'new':return newTab();
  }
}
function realign(){
  if(current().tool==='diff')showDiff();
  else alignLines('input');
}
document.addEventListener('dblclick',event=>{
  if(event.target.closest('[data-act=tab]'))renameTab();
});
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-act]');
  if(el)handle(el.dataset.act,el.dataset.val,el);
  else if(event.target===$('modal')){
    const r=event.target.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dismiss();
  }
});
$('modal').addEventListener('cancel',e=>{e.preventDefault();dismiss();});
document.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(key==='escape'&&document.documentElement.classList.contains('drawer')&&!$('modal').open)return toggleSidebar(false);
  if(e.altKey&&!$('modal').open&&(key==='b'||key==='m')){
    const target=document.querySelector('.rail [data-val="'+(key==='b'?'pretty':'min')+'"]');
    if(target){e.preventDefault();target.click();}
    return;
  }
  if($('modal').open&&$('modal').classList.contains('more-menu')&&['arrowdown','arrowup'].includes(key)){
    e.preventDefault();
    const list=[...$('modal').querySelectorAll('button')];
    const at=list.indexOf(document.activeElement);
    list[(at+(key==='arrowdown'?1:-1)+list.length)%list.length]?.focus();
    return;
  }
  if(e.ctrlKey||e.metaKey){
    if(key==='k'){e.preventDefault();toggleSidebar(false);library();return;}
    if(key==='enter'&&!$('modal').open){e.preventDefault();runNow();return;}
  }
  if($('modal').open){
    if($('query')){
      const entries=[...document.querySelectorAll('#library .toolname')];
      const i=entries.indexOf(document.activeElement);
      if(key==='enter'&&e.target===$('query')){e.preventDefault();entries[0]?.click();}
      if(key==='arrowdown'||key==='arrowup'){
        e.preventDefault();
        if(key==='arrowup'&&i<=0)$('query').focus();
        else entries[(i+(key==='arrowup'?-1:1))%entries.length]?.focus();
      }
    }
    return;
  }
  if(key==='escape'&&zoom){zoom='';showWorkspace();}
  if(e.altKey&&key==='s'){e.preventDefault();swapText(current());}
  if(e.altKey&&key==='n'){e.preventDefault();newTab();}
});
$('openFile').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';
  if(file)readLocalFile(file);
});
async function readLocalFile(file){
  const d=current();
  if(file.size>5242880)return notify('Choose a text file up to 5 MB');
  try{
    const text=await file.text();
    if(d!==current())return;
    if(d.input&&!d.sample){
      if(tabs.length>=tabLimit)return notify('Close a tab before importing');
      newTab(d.tool,d.mode);
      tabs[active].name=file.name.slice(0,52);
      renderTabs();
    }
    if(zoom==='out'){zoom='';showWorkspace();}
    setInput(text);notify('File imported');
  }catch{notify('File could not be read');}
}
window.addEventListener('resize',realign);
document.fonts.ready.then(realign);
window.addEventListener('pagehide',flushSession);
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden')flushSession();
});
restoreSession();
recent=[current().tool];current().seen=true;
draw();
toggleSidebar(false);
