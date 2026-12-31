'use strict';

// Only persist explicitly selected settings. Do not serialize results or key fields.
const prefs={theme:'light',indent:2,wrap:true,auto:true,font:'auto',nums:true,pins:[...defaultPins],remember:false};
const settingsKey='dx_editor_prefs',draftsKey='dx_editor_tabs';
function saved(key){
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
const stored=saved(settingsKey);
if(stored){
  for(const name of ['wrap','nums','auto','remember'])if(typeof stored[name]==='boolean')prefs[name]=stored[name];
  if(stored.theme==='dark')prefs.theme='dark';
  if(['tab',2,4].includes(stored.indent))prefs.indent=stored.indent;
  if([13,14,15,16,18].includes(stored.font))prefs.font=stored.font;
  if(Array.isArray(stored.pins))prefs.pins=stored.pins.filter(id=>Object.hasOwn(catalog,id));
}
function savePrefs(){
  try{localStorage.setItem(settingsKey,JSON.stringify(prefs));}catch{notify('Settings apply to this session only');}
}
function saveSession(){
  if(!prefs.remember)return;
  const records=tabs.map(({name,tool,editor,drafts})=>{
    const docs=Object.values(drafts)
      .filter(d=>!d.sample&&!['jwt','curl','aes','passgen','hmac'].includes(d.tool))
      .map(({tool,input,second,mode,style})=>({tool,input,second,mode,style}));
    return {name,tool,editor,docs};
  });
  try{localStorage.setItem(draftsKey,JSON.stringify({records,active}));}
  catch{notify('Browser storage full. Latest edits are in memory only.');}
}
function restoreSession(){
  const data=prefs.remember?saved(draftsKey):null;
  if(Array.isArray(data?.records)&&data.records.length){
    for(const row of data.records.slice(0,12)){
      if(!Object.hasOwn(catalog,row?.tool))continue;
      const tab=makeTab(row.tool);
      if(typeof row.name==='string')tab.name=row.name;
      if(Object.hasOwn(catalog,row.editor))tab.editor=row.editor;
      for(const doc of Array.isArray(row.docs)?row.docs:[]){
        if(!Object.hasOwn(catalog,doc?.tool)||typeof doc.input!=='string'||typeof doc.second!=='string')continue;
        const d=tab.drafts[doc.tool]=newDraft(doc.tool);
        Object.assign(d,{input:doc.input,second:doc.second,dirty:true,seen:true});
        if(['min','pretty','raw'].includes(doc.style))d.style=doc.style;
        if(Number.isInteger(doc.mode)&&catalog[doc.tool].modes[doc.mode])d.mode=doc.mode;
      }
      tabs.push(tab);
    }
    if(tabs.length){active=Number.isInteger(data.active)&&tabs[data.active]?data.active:0;return;}
  }
  tabs.push(makeTab('json'));
  sample(current());current().seen=true;
}

// Read legacy data only on request. Never rewrite the previous app's storage.
function legacyAvailable(){
  const old=saved('dx_workspaces_v3');
  return Array.isArray(old)&&old.some(w=>w?.input);
}
function restoreLegacy(){
  const before=tabs.length;
  const old=saved('dx_workspaces_v3');
  const aliases={epoch:'time',extract_ips:'ips',extract_urls:'urls',aes_gcm:'aes',hmac_sha256:'hmac',
    string_utils:'case',csv2json:'csv',regex_tester:'regex'};
  if(Array.isArray(old)&&old.some(w=>w?.input)){
    for(const ws of old){
      if(!ws||typeof ws.input!=='string'||!ws.input)continue;
      const id=Object.hasOwn(aliases,ws.algo)?aliases[ws.algo]:ws.algo;
      if(!Object.hasOwn(catalog,id)||['jwt','passgen','aes','hmac'].includes(id))continue;
      const tab=makeTab(id);
      if(typeof ws.name==='string')tab.name=ws.name;
      const d=tab.drafts[id]=newDraft(id);
      const forward=ws.mode==='encode';
      const mode=id==='json'?Number(forward):catalog[id].modes.length===2?Number(!forward):0;
      Object.assign(d,{mode,input:ws.input,dirty:true,seen:true});
      tabs.push(tab);
    }
  }
  if(before===tabs.length)return notify('No compatible saved tabs were found');
  activate(before);
  notify('Restored '+(tabs.length-before)+' saved tab(s)');
}
