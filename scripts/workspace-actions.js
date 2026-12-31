'use strict';

function askClearAll(){
  dialog('Clear all tabs?',`<div class="settings">
    <p>This removes the current workspace and its saved drafts from this browser. Main Payload will reopen with Base64. Your preferences and any previous version backups will stay.</p>
    <div class="credit">${action('dismiss','','Cancel','Cancel','outline')}${action('clear-confirmed','trash','Clear all tabs','Confirm clear all tabs','danger')}</div>
  </div>`);
}
function clearWorkspaces(){
  dismiss();
  tabCounter=active=0;
  recent=[defaultTool];zoom='';
  tabs.splice(0,tabs.length,makeTab(defaultTool));
  current().seen=true;
  clearTimeout(saveTimer);savePending=false;
  try{localStorage.removeItem(draftsKey);}catch{notify('Could not clear saved tabs on this device');}
  draw();saveSession();
  $('input').focus();
}
function chainOutput(){
  const d=current();
  if(!d.output||d.error)return;
  if(zoom==='out'){zoom='';showWorkspace();}
  setInput(d.output);
  $('input').focus();
  notify('Output moved to input');
}

// Reuse the small format label as a shortcut, leaving any prior draft intact.
function suggestTool(value,json){
  const el=$('jsonLabel');
  const id=json?'json':detectedType(value);
  const here=id===current().tool;
  el.hidden=!id||(here&&!json);
  if(el.hidden)return;
  const name=json?'JSON Data':miniNames[id]||catalog[id].name;
  el.innerHTML=icon('wand',12)+esc(name);
  el.dataset.val=id;el.dataset.act='suggested';
  el.disabled=here;
  el.title=here?'Valid JSON':'Open with '+catalog[id].name;
}
function useSuggestion(id){
  const tab=tabs[active],prev=current(),value=prev.input;
  if(!value||id===prev.tool||!Object.hasOwn(catalog,id))return;
  const other=tab.drafts[id];
  if(other&&!other.sample&&other.input&&other.input!==value){
    if(tabs.length>=tabLimit)return notify('Close a tab first to keep both drafts');
    newTab(id);
  }
  const d=tabs[active].drafts[id]??=newDraft(id);
  if(d.input!==value||d.sample){
    Object.assign(d,newDraft(id),{input:value,seen:true,dirty:true,sample:prev.sample});
    if(['gzip','deflate','defang'].includes(id))d.mode=1;
  }
  chooseTool(id);
}
function qrCode(){
  const d=current(),text=d.tool==='diff'?d.second:d.output;
  if(!text)return notify('No output to display');
  if(utf8Encoder.encode(text).length>2331)return notify('Use up to 2,331 bytes for a QR code');
  try{
    qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
    const code=qrcode(0,'M');
    code.addData(text);code.make();
    const svg=code.createSvgTag({cellSize:6,title:'QR code of the current output'});
    dialog('Output QR code',`<div class="settings"><div class="qr-image">${svg}</div>
      <div class="credit"><span>Generated on this device</span><a class="btn outline" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}" download="DecoderX.svg">${icon('download',16)}Save SVG</a></div></div>`);
  }catch{notify('Unable to fit this output in a QR code');}
}
function feedback(){
  dialog('Feedback for Mr Shiva',`<form class="settings feedback-form" id="feedbackForm">
    <label>Your name<input required maxlength="70" id="senderName" autocomplete="name" placeholder="Name"></label>
    <label>Topic<select id="feedbackTopic"><option>Suggestion</option><option>Bug report</option><option>Other</option></select></label>
    <textarea required id="feedbackText" aria-label="Feedback message" maxlength="1200" rows="5" placeholder="What could work better?"></textarea>
    <p>Only these details go into the WhatsApp draft. Review the message there before sending. Leave out private data.</p>
    <div class="credit">${action('dismiss','','Cancel','Cancel','outline')}<button class="btn primary">Open WhatsApp</button></div></form>`);
  $('feedbackForm').onsubmit=e=>{
    e.preventDefault();
    const name=$('senderName').value.trim(),message=$('feedbackText').value.trim();
    if(!name||!message)return notify('Enter a name and message');
    const text='DecoderX Pro · '+$('feedbackTopic').value+'\n'+name+'\n\n'+message;
    window.open('https://wa.me/917058789475?text='+encodeURIComponent(text),'_blank','noopener,noreferrer');
    dismiss();
  };
}
