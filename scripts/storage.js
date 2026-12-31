'use strict';

// Only the fields below are eligible for browser storage. Results are recalculated.
const prefs={theme:'light',indent:4,wrap:true,auto:true,font:'auto',nums:true,pins:[...defaultPins],remember:true};
const settingsKey='dx_editor_prefs',draftsKey='dx_editor_tabs',legacyKey='dx_workspaces_v3';
const tabLimit=12,defaultTool='base64';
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
}else{
  try{if(localStorage.getItem('dx_theme_v3')==='dark')prefs.theme='dark';}catch{}
}
function savePrefs(){
  try{localStorage.setItem(settingsKey,JSON.stringify(prefs));}catch{notify('Settings apply to this session only');}
}
const privateTools=new Set(['jwt','curl','aes','passgen','hmac']);
function transientText(value){
  return /^\s*(?:(?:Bearer\s+)?eyJ[\w-]+\.[\w-]+\.[\w-]*\s*$|curl\s|-----BEGIN [^\n]*PRIVATE KEY-----)/i.test(value);
}
function memoryOnly(d){
  return privateTools.has(d.tool)||transientText(d.input)||transientText(d.second);
}
let saveTimer,savePending=false,saveFailed=false;
function deferSave(){
  if(!prefs.remember)return;
  savePending=true;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(saveSession,200);
}
function flushSession(){if(savePending)saveSession();}
function saveSession(){
  clearTimeout(saveTimer);
  savePending=false;
  if(!prefs.remember)return;
  const records=tabs.map(({name,tool,editor,drafts})=>{
    const docs=Object.values(drafts)
      .filter(d=>!d.sample&&!memoryOnly(d))
      .map(({tool,input,second,mode,style,inStyle,zone,unit,shift,waiting})=>({tool,input,second,mode,style,inStyle,zone,unit,shift,waiting}));
    return {name,tool,editor,docs};
  });
  try{
    localStorage.setItem(draftsKey,JSON.stringify({records,active,tabCounter}));
    saveFailed=false;
  }catch{
    if(!saveFailed)notify('Browser storage unavailable or full. Latest changes are in memory only.');
    saveFailed=true;
  }
  paintSaveState();
}
function paintSaveState(){
  const el=$('saveState');
  if(!el)return;
  const local=prefs.remember&&!memoryOnly(current())&&!saveFailed;
  el.textContent=local?'Autosave on':'Session only';
  el.title=local?'Drafts are saved in this browser':saveFailed?'Storage unavailable':'This input is not saved after reload';
  el.classList.toggle('temporary',!local);
}
function readTab(row){
  if(!Object.hasOwn(catalog,row?.tool))return;
  const tab=makeTab(row.tool);
  if(typeof row.name==='string'&&row.name.trim())tab.name=row.name.trim().slice(0,52);
  if(Object.hasOwn(catalog,row.editor)&&!Object.hasOwn(workTools,row.editor))tab.editor=row.editor;
  for(const doc of Array.isArray(row.docs)?row.docs:[]){
    if(!Object.hasOwn(catalog,doc?.tool)||typeof doc.input!=='string'||typeof doc.second!=='string'||memoryOnly(doc))continue;
    const d=tab.drafts[doc.tool]=newDraft(doc.tool);
    const waiting=!prefs.auto&&doc.waiting===true;
    Object.assign(d,{input:doc.input,second:doc.second,dirty:!waiting,waiting,seen:true});
    if(['min','pretty','raw'].includes(doc.style))d.style=doc.style;
    if(['min','pretty'].includes(doc.inStyle))d.inStyle=doc.inStyle;
    if(['ist','utc','local'].includes(doc.zone))d.zone=doc.zone;
    if(['auto','s','ms'].includes(doc.unit))d.unit=doc.unit;
    if(doc.tool==='caesar'&&Number.isFinite(Number(doc.shift)))d.shift=Number(doc.shift);
    if(Number.isInteger(doc.mode)&&catalog[doc.tool].modes[doc.mode])d.mode=doc.mode;
  }
  tabs.push(tab);
}
function restoreSession(){
  const data=prefs.remember?saved(draftsKey):null;
  if(Array.isArray(data?.records)){
    for(const row of data.records.slice(0,tabLimit))readTab(row);
    if(tabs.length){
      active=Number.isInteger(data.active)&&tabs[data.active]?data.active:0;
      if(Number.isSafeInteger(data.tabCounter)&&data.tabCounter>=tabCounter)tabCounter=data.tabCounter;
      return;
    }
  }
  if(prefs.remember&&!data){
    for(const row of previousTabs().slice(0,tabLimit))readTab(row);
    if(tabs.length){saveSession();return;}
  }
  tabs.push(makeTab(defaultTool));
}

// Migrate compatible same-origin v3 drafts without modifying the originals.
function previousTabs(){
  const old=saved(legacyKey);
  if(!Array.isArray(old))return [];
  const aliases={epoch:'time',extract_ips:'ips',extract_urls:'urls',aes_gcm:'aes',hmac_sha256:'hmac',
    string_utils:'case',csv2json:'csv',regex_tester:'regex'};
  const rows=[];
  for(const ws of old){
    if(!ws||typeof ws.input!=='string')continue;
    const id=Object.hasOwn(aliases,ws.algo)?aliases[ws.algo]:ws.algo;
    if(!Object.hasOwn(catalog,id))continue;
    const forward=ws.mode==='encode';
    const mode=id==='json'?Number(forward):id==='case'?Math.max(0,['upper','lower','title'].indexOf(ws.strUtilMode)):
      catalog[id].modes.length===2?Number(!forward):0;
    const doc={tool:id,mode,input:ws.input,second:'',shift:ws.caesarShift};
    rows.push({name:ws.name,tool:id,docs:memoryOnly(doc)?[]:[doc]});
  }
  return rows;
}
function legacyAvailable(){return previousTabs().some(row=>row.docs[0]?.input);}
function restoreLegacy(){
  const before=tabs.length;
  for(const row of previousTabs()){
    if(tabs.length>=tabLimit)break;
    const doc=row.docs[0];
    if(!doc?.input||tabs.some(t=>t.drafts[doc.tool]?.input===doc.input&&t.name===row.name))continue;
    readTab(row);
  }
  if(before===tabs.length)return notify(before===tabLimit?'Close a tab before importing':'No additional compatible tabs found');
  activate(before);
  notify('Restored '+(tabs.length-before)+' saved tab(s)');
}
