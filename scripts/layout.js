'use strict';

function drawTop(){
  const d=current(),t=catalog[d.tool],special=Object.hasOwn(workTools,t.id);
  const selected=special?t.id:'editor';
  const rows=(list,act,pick)=>Object.entries(list).map(([key,[label,ico]])=>
    `<button data-act="${act}" data-val="${key}" aria-label="${esc(label)}" title="${esc(label)}" ${key===pick?'aria-current="page"':''}>${icon(ico,20)}<span>${esc(label)}</span></button>`).join('');
  $('sidebar').innerHTML=`
    <div class="brand"><button data-act="shield" title="Triple-click for browser activity" aria-label="Browser activity shortcut">${icon('logo',33)}</button>
      <button class="wordmark" data-act="sidebar" title="Toggle sidebar" aria-label="Toggle sidebar"><span>DecoderX <b>Pro</b></span></button>
      <button class="unfold" data-act="sidebar" aria-label="Expand sidebar" title="Expand sidebar">${icon('sidebar',18)}</button></div>
    <div class="navscroll">
      <nav aria-label="Workspace"><h2>Workspace</h2>${rows({editor:['Editor','code'],...workTools},'workspace',selected)}</nav>
      <nav aria-label="Categories"><h2>Categories</h2>${rows(groups,'category',special?'':t.group)}</nav>
    </div>
    <div class="sidefooter">
      <button data-act="presence" title="Browser activity and your IP" aria-label="Browser activity and your IP">${icon('users',18)}<span>Browser activity</span><span id="onlineCount"></span></button>
      <div class="side-controls">${action('settings','settings','Settings','Settings','','',21)}
      ${action('theme',prefs.theme==='dark'?'sun':'moon','','Toggle theme','', '',18)}</div>
    </div>`;
  const manual=!['diff','jwt','time'].includes(d.tool)&&(!prefs.auto||t.option==='count');
  const mode=t.modes.length&&d.tool!=='json'?`<div class="operation" role="group" aria-label="Operation">${t.modes.map((label,i)=>`<button data-act="mode" data-val="${i}" aria-pressed="${d.mode===i}">${label}</button>`).join('')}</div>`:'';
  $('topbar').innerHTML=`
    ${action('sidebar','bars','','Open navigation','burger','',22)}
    <div class="chooser">
      <button class="crumb" data-act="category" data-val="${special?'recent':t.group}">${special?'Workspace':groups[t.group][0]}</button>
      <span class="slash">/</span>
      <button data-act="tools" class="toolbtn" aria-haspopup="dialog" title="Switch tool (Ctrl K)" aria-label="Switch tool, ${esc(t.name)}"><span>${esc(t.name)}</span>${icon('down',18)}</button>
    </div>${mode}
    <div class="app-actions">
      <button id="saveState" data-act="settings" aria-label="Draft storage settings"></button>
      ${manual?action('run','bolt',t.option==='count'?'Generate':'Run','Run tool','primary'):''}
      ${action('import','upload', 'Import','Import text file','outline')}
      ${action('more','more','','More actions','ghost','',22)}
    </div>`;
  renderPresence();
  document.title=t.name+' · DecoderX Pro';
}
function renderTabs(){
  const bar=$('tabs');
  bar.innerHTML=tabs.map((tab,i)=>`
    <div class="worktab ${i===active?'active':''}">
      <button data-act="tab" data-val="${i}" aria-pressed="${i===active}" title="${esc(tab.name)} · Double-click to rename">${icon('documentCode',14)}<span>${esc(tab.name)}</span></button>
      ${i===0?'':action('remove','x','','Close '+tab.name,'',i,16)}
    </div>`).join('')+action('new','plus','New tab','New tab','','',19);
  bar.querySelector('.active').scrollIntoView({block:'nearest',inline:'nearest'});
}

function draw(){
  applyPrefs();showWorkspace();
}
function openMore(anchor,inputMenu=false){
  const d=current(),tool=catalog[d.tool];
  const line=(act,ico,name,val='',shortcut='')=>`<button data-act="${act}" data-val="${val}">${icon(ico,17)}${esc(name)}${shortcut?`<span>${shortcut}</span>`:''}</button>`;
  const expand=zoom?line('expand','shrink','Restore split view',zoom,'Esc'):line('expand','expand','Expand input','in')+line('expand','expand','Expand output','out');
  const el=$('modal');
  const common=line('sample','bulb','Load sample')+line('clear','trash','Clear input');
  const options=inputMenu?
    line('copy','copy','Copy input','in')+common+'<hr>'+line('wrap','wrap',prefs.wrap?'Turn off word wrap':'Turn on word wrap')+line('expand',zoom?'shrink':'expand',zoom?'Restore split view':'Expand input','in'):
    line('tools','grid','All tools','','Ctrl K')+line('rename','pencil','Rename tab')+line('new','plus','New tab','','Alt N')+
    '<hr>'+expand+line('stats','align','Text statistics')+common+line('clear-all','trash','Clear all tabs')+
    '<hr>'+line('settings','settings','Settings')+line('shortcuts','keyboard','Keyboard shortcuts')+line('feedback','message','Feedback')+line('about','info','About '+tool.name);
  el.className='more-menu';
  el.innerHTML=`<h2 class="sr-only" id="modal-name">${inputMenu?'Input':'More'} actions</h2><div class="menuitems">${options}</div>`;
  const rect=anchor.getBoundingClientRect();
  el.style.setProperty('--menu-r',Math.max(9,Math.min(innerWidth-263,innerWidth-rect.right))+'px');
  el.style.setProperty('--menu-t',Math.min(innerHeight/2,rect.bottom+5)+'px');
  el.showModal();
}
function renameTab(){
  dialog('Rename tab',`<form id="renamer" class="settings"><input id="tabname" aria-label="Tab name" required maxlength="52" autocomplete="off" value="${esc(tabs[active].name)}"><div class="credit">${action('dismiss','','Cancel')}<button class="btn primary">Rename</button></div></form>`);
  $('tabname').select();
  $('renamer').onsubmit=e=>{
    e.preventDefault();
    const name=$('tabname').value.trim();
    if(!name)return notify('Enter a tab name');
    tabs[active].name=name;
    dismiss();renderTabs();saveSession();
  };
}
function textStats(text){
  const frequency=new Map();
  let chars=0,words=0,inWord=false,entropy=0;
  for(const c of text){
    chars++;
    frequency.set(c,(frequency.get(c)||0)+1);
    const word=!/\s/u.test(c);
    if(word&&!inWord)words++;
    inWord=word;
  }
  for(const n of frequency.values()){
    const p=n/chars;
    entropy-=p*Math.log2(p);
  }
  const lines=text?1+(text.match(/\r\n|\r|\n/g)||[]).length:0;
  return [lines,words,chars,utf8Encoder.encode(text).length,entropy.toFixed(2)];
}
function statistics(){
  const d=current(),diff=d.tool==='diff';
  const input=textStats(d.input),output=textStats(diff?d.second:d.output);
  const rows=['Lines','Words','Characters','UTF-8 bytes','Bits per character'].map((name,i)=>
    `<tr><th scope="row">${name}</th><td>${input[i].toLocaleString()}</td><td>${output[i].toLocaleString()}</td></tr>`).join('');
  dialog('Text statistics',`<table class="text-stats"><thead><tr><th>Measure</th><th>${diff?'Original':'Input'}</th><th>${diff?'Modified':'Output'}</th></tr></thead><tbody>${rows}</tbody></table>`);
}
function settings(){
  dialog('Editor settings',`<div class="settings">
    <label>Appearance ${switcher('theme',[['light','Light'],['dark','Dark']])}</label>
    <label>Code size (px) ${switcher('font',[['auto','Auto'],['13','13'],['14','14'],['15','15'],['16','16'],['18','18']])}</label>
    <label>JSON indent ${switcher('indent',[['2','2 spaces'],['4','4 spaces'],['tab','Tabs']])}</label>
    <label>Line numbers ${switcher('nums',[['true','Show'],['false','Hide']])}</label>
    <label>Word wrap ${switcher('wrap',[['true','On'],['false','Off']])}</label>
    <label>Auto-convert ${switcher('auto',[['true','On'],['false','Off']])}</label>
    <label>Remember drafts ${switcher('remember',[['true','On'],['false','Off']])}</label>
    <p>Autosave keeps your tabs and inputs in this browser. Key fields, JWT, cURL, AES, HMAC and password drafts stay in memory. Turn it off to remove saved drafts on this device.</p>
    ${legacyAvailable()?action('restore-legacy','recent','Import previous tabs','Import previous tabs','outline'):''}
    <div class="credit"><span>Mr Shiva · <a href="https://83fd6d72.decoderx.pages.dev/" target="_blank" rel="noopener noreferrer">Previous version</a></span> ${action('dismiss','','Done','Done','primary')}</div>
  </div>`);
}
let section='pins';
function library(initial='pins'){
  section=initial;
  dialog('Choose a tool',`<div class="find">${icon('search',18)}<input id="query" type="search" placeholder="Search all ${toolList.length} tools" aria-label="Find a tool" autocomplete="off"><kbd>Esc</kbd></div>
    <div class="picker-body"><nav id="categories" aria-label="Tool categories"></nav><div id="library"></div></div>`,true);
  $('query').oninput=fillLibrary;
  fillLibrary();$('query').focus();
}
function fillLibrary(){
  const q=$('query').value.toLowerCase().trim();
  const options={pins:['Favorites','star'],recent:['Recent','recent'],...groups};
  const categoryList=Object.entries(options);
  $('categories').innerHTML=categoryList.map(([key,[label,ico]])=>`<button data-act="group" data-val="${key}" aria-pressed="${!q&&section===key}">${icon(ico,16)}${label}</button>`).join('')+
   `<select id="groupPicker" aria-label="Browse category">${categoryList.map(([key,[label]])=>`<option value="${key}" ${section===key?'selected':''}>${label}</option>`).join('')}</select>`;
  $('groupPicker').onchange=e=>{section=e.target.value;$('query').value='';fillLibrary();};
  const matches=t=>[t.name,t.id,groups[t.group][0],t.description,miniNames[t.id]||'',...t.modes].join(' ').toLowerCase().includes(q);
  const list=q?toolList.filter(matches):section==='pins'?prefs.pins.map(id=>catalog[id]):section==='recent'?recent.map(id=>catalog[id]):toolList.filter(t=>t.group===section);
  $('library').innerHTML=list.length?list.map(t=>{
    const saved=prefs.pins.includes(t.id);
    return `<div class="toolrow ${saved?'saved':''}">
      <button class="toolname" title="${esc(t.description)}" data-act="tool" data-val="${t.id}">${icon(t.ico,17)}${esc(t.name)}${current().tool===t.id?icon('check',16):''}</button>
      <button class="pin" data-act="pin" data-val="${t.id}" aria-label="${saved?'Remove from favorites':'Add to favorites'} ${esc(t.name)}" title="${saved?'Remove from favorites':'Add to favorites'}">${icon('star',15,saved)}</button></div>`;
    }).join(''):`<p>${q?'No tools found. Try another search.':'Select the star next to a tool to add it here.'}</p>`;
  $('library').scrollTop=0;
}
function applySetting(key,value){
  const d=current();
  prefs[key]=(key==='font'&&value!=='auto')||(key==='indent'&&value!=='tab')?Number(value):['auto','nums','wrap','remember'].includes(key)?value==='true':value;
  if(key==='remember'&&!prefs.remember){
    try{localStorage.removeItem(draftsKey);savePending=false;clearTimeout(saveTimer);}catch{notify('Could not remove saved drafts');}
  }
  if(key==='auto'&&prefs.auto){
    for(const tab of tabs)for(const item of Object.values(tab.drafts))if(item.waiting)item.dirty=true;
  }
  if(key==='indent'){
    for(const tab of tabs)for(const draft of Object.values(tab.drafts)){
      draft.indent=prefs.indent;
      if(draft.tool==='json'||draft.style==='pretty')draft.dirty=true;
    }
    if(d.inStyle==='pretty')formatInput('pretty');

  }
  savePrefs();saveSession();draw();settings();
}
function attachDrop(){
  const input=$('inPanel');
  input.ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();input.classList.add('drop')}};
  input.ondragleave=()=>input.classList.remove('drop');
  input.ondrop=e=>{
    input.classList.remove('drop');
    const file=e.dataTransfer.files[0];
    if(file){e.preventDefault();readLocalFile(file);}
  };
}
