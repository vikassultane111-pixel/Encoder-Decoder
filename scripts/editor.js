'use strict';

const $ = id => document.getElementById(id);
const action=(act,ico,label='',title=label,cls='',val='',size=17)=>`<button type="button" data-act="${act}" data-val="${esc(val)}" title="${esc(title)}" aria-label="${esc(title)}" class="btn ${label?'':'square'} ${cls}">${ico?icon(ico,size):''}${label?`<span>${esc(label)}</span>`:''}</button>`;
const hasJson=s=>{
  if(s.length>220000||!/^\s*[\[{]/.test(s))return false;
  try{JSON.parse(s);return true;}catch{return false;}
};
function highlight(text){
  const token=/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?|true|false|null|[{}\[\],:]/gi;
  let html='',pos=0;
  for(const m of text.matchAll(token)){
    const val=m[0],kind=val.startsWith('"')?(/^\s*:/.test(text.slice(m.index+val.length,m.index+val.length+128))?'key':'str'):/^[\d-]/.test(val)?'num':/^[a-z]/i.test(val)?'bool':'punct';
    html+=esc(text.slice(pos,m.index))+`<span class="${kind}">${esc(val)}</span>`;
    pos=m.index+val.length;
  }
  return html+esc(text.slice(pos));
}
function editorMarkup(id,label,hint){
  return `<div class="editbody" id="${id}-body"><div id="${id}-mirror" class="mirror code" aria-hidden="true"></div><textarea id="${id}" class="code" aria-label="${esc(label)}" placeholder="${esc(hint)}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></textarea></div>`;
}
function linesHTML(text,json=false,diffs=null){
  if(text.length>220000||text.split('\n',5001).length>5000)return esc(text);
  return text.split('\n').map((s,i)=>`<div class="line${diffs?.has(i)?' changed':''}" data-num="${i+1}">${s?(json?highlight(s):esc(s)):'\u200b'}</div>`).join('');
}
// Highlight the logical line even when it wraps across several visual rows.
function markCaret(field,mirror){
  if(!mirror||mirror.hidden||document.activeElement!==field)return;
  const pos=field.selectionStart;
  let row=0;
  const text=field.value;
  for(let i=0;i<pos;i++)if(text.charCodeAt(i)===10)row++;
  const line=mirror.children[row];
  if(!line||line===field.caretLine)return;
  field.caretLine?.classList.remove('caret-row');
  line.classList.add('caret-row');
  field.caretLine=line;
}
function alignLines(id,diffs){
  const field=$(id),mirror=$(id+'-mirror');
  if(!field||!mirror)return;
  const heavy=field.value.length>220000||field.value.split('\n',5001).length>5000;
  mirror.hidden=heavy;
  if(heavy){
    field.classList.remove('segmented');
    field.caretLine=null;
    if(id==='input'&&$('jsonLabel'))$('jsonLabel').hidden=true;
  }
  if(!heavy){
    const jwt=current().tool==='jwt'&&/^[\w-]+\.[\w-]+\.[\w-]*$/.test(field.value)&&field.value.length<8000;
    const json=!diffs&&isJsonDocument(field.value);
    if(id==='input'&&$('jsonLabel'))suggestTool(field.value,json);
    mirror.classList.toggle('syntax',json);
    field.classList.toggle('segmented',jwt||json);
    mirror.innerHTML=jwt?'<div class="line" data-num="1">'+field.value.split('.').map((part,i)=>'<span class="'+['key','str','bool'][i]+'">'+esc(part)+'</span>').join('<span class="period">.</span>')+'</div>':linesHTML(field.value,json,diffs);
    mirror.style.left=(jwt||json)?(-field.scrollLeft)+'px':'0';
    mirror.style.transform=`translateY(-${field.scrollTop}px)`;
    mirror.style.width=field.clientWidth+'px';
    markCaret(field,mirror);
  }
}
function bindField(id,prop){
  const field=$(id);
  if(!field)return;
  const d=current();
  field.value=d[prop];
  const mirror=$(id+'-mirror');
  if(mirror){
    field.onfocus=field.onselectionchange=()=>markCaret(field,mirror);
  }
  // A native paste replaces the untouched example in a single undoable edit.
  field.onpaste=()=>{
    if(d.sample&&field.selectionStart===field.selectionEnd)field.select();
  };
  field.oninput=()=>{
    d[prop]=field.value;deferSave();
    d.sample=false;d.inStyle='';
    if(d.tool==='diff')showDiff();
    else{alignLines(id);queueRun();}
  };
  field.onscroll=()=>{
    const mirror=$(id+'-mirror');
    if(mirror&&field.classList.contains('segmented'))mirror.style.left=(-field.scrollLeft)+'px';
    if(mirror)mirror.style.transform=`translateY(-${field.scrollTop}px)`;
  };
  alignLines(id);
}
function panel(side){
  const d=current(),first=side==='in',diff=d.tool==='diff',jwt=d.tool==='jwt',time=d.tool==='time';
  const label=diff?(first?'Original':'Modified'):first?(jwt?'Token':time?'Date or timestamp':'Input'):(jwt?'Decoded':time?'Converted time':'Output');
  const expanded=zoom===side;
  const copyTitle=diff?(first?'Copy original text':'Copy modified text'):(first?'Copy input':'Copy output');
  const quickCopy=action('copy','copy','',first?copyTitle:copyTitle+' to clipboard','pane-action',side,16);
  const mainAction=first?
    quickCopy+action('paste','clipboard','Paste','Paste from clipboard','pane-action','in',19)+action('input-menu','more','','Input actions','ghost','',21):
    (!diff&&!jwt&&!time&&catalog[d.tool].option!=='count'?action('chain','chain','','Chain output to input','ghost','',18):'')+
    action('qr','qr','','Show output QR code','ghost','',17)+action('copy','copy','Copy',copyTitle,'pane-action','out',19)+action('download','download','','Download output','ghost','',20);
  const back=expanded?action('expand','shrink','','Restore split view','restore',side,16):'';
  const hint=d.tool==='jwt'?'Paste a JWT here…':d.tool==='time'?'Enter Unix time or a date…':diff?'Paste original text…':catalog[d.tool].option==='count'?d.tool==='uuid'?'How many UUIDs? (1–100)':'Length (12–128)':d.tool==='regex'?'Pattern, then --- on its own line, then text…':d.tool==='base64'&&d.mode?'Paste Base64 here…':'Type or paste here…';
  const body=first?(time?timeInput(d):editorMarkup('input',label,hint)+(jwt?jwtControls(d):'')):diff?editorMarkup('second',label,'Paste modified text…'):`<div id="output" class="${jwt||time?'inspector':'code result'}" tabindex="0" role="region" aria-label="${label}"></div>`;
  const stats=!jwt&&!time?`<span class="counts" id="${side}Count"></span>`:'';
  const wrap=first&&!jwt&&!time?`<button class="wrap-toggle" data-act="wrap" aria-pressed="${prefs.wrap}" title="Toggle word wrap">${icon('wrap',15)}<span>Wrap</span></button>`:'';
  const feedback=first?'<button data-act="sample" id="example" hidden>Load sample</button>':'<span id="status" role="status" hidden></span>';
  const typeTag=first&&!time&&!jwt&&!diff?`<button id="jsonLabel" class="type-tag" hidden type="button"></button>`:'';
  return `<section id="${side}Panel" class="panel">
    <div class="panelhead"><strong>${label}</strong>${first?typeTag:quickCopy}
    <div class="spacer"></div>${mainAction}${back}</div>
    ${body}
    <footer class="panel-foot">${stats}${feedback}${wrap}</footer>
  </section>`;
}
// Browser error messages vary and can echo the entire submitted value.
// Keep the message short and only show a location if we know the position.
function jsonIssue(source,message){
  let offset;
  let hint='Check the quotes, commas and brackets in your JSON.';
  const start=source.search(/\S/);
  const location=message.match(/(?:at position|at character) (\d+)/i);
  const pair=message.match(/line (\d+) column (\d+)/i);
  if(location)offset=Number(location[1]);
  else if(pair){
    const lines=source.split('\n');
    const row=Number(pair[1])-1;
    if(row>=0&&row<lines.length)offset=lines.slice(0,row).reduce((n,s)=>n+s.length+1,0)+Number(pair[2])-1;
  }
  if(start<0){
    hint='Enter a JSON value to format.';
  }else if(!/["{\[\d-]/.test(source[start])&&!/^(true|false|null)\b/.test(source.slice(start))){
    hint='Wrap plain text in double quotes, or paste a JSON object or array.';
    offset=start;
  }else if(/unterminated string/i.test(message)){
    hint='Add a closing double quote to the string.';
  }else if(/unexpected end|end of data/i.test(message)){
    hint='The JSON ends early. Check for a missing value, quote or closing bracket.';
    offset=source.length;
  }else if(offset!=null&&/[}\]]/.test(source[offset])&&/,\s*$/.test(source.slice(0,offset))){
    hint='Remove the trailing comma before the closing bracket or brace.';
    offset=source.lastIndexOf(',',offset);
  }else if(/property name|double-quoted/i.test(message)){
    hint='Enclose each property name in double quotes.';
  }else if(/expected ':'/i.test(message)){
    hint='Add a colon between the property name and its value.';
  }else if(/expected ','/i.test(message)){
    hint='Separate values with a comma and check the closing bracket or brace.';
  }else if(/non-whitespace character/i.test(message)){
    hint='Remove extra text after the first JSON value.';
  }
  if(!Number.isInteger(offset)||offset<0||offset>source.length)return {hint};
  let line=1,column=1;
  for(let i=0;i<offset;i++){
    if(source[i]==='\n'){line++;column=1;}
    else column++;
  }
  return {hint,offset,line,column};
}

function showIssue(output,d){
  const json=d.tool==='json'&&d.syntaxError;
  const issue=json?jsonIssue(d.input,d.error):{hint:d.error};
  const jump=issue.offset==null?'':`<button type="button" data-act="locate" data-val="${issue.offset}" title="Go to input">Line ${issue.line}, column ${issue.column} ${icon('enter',14)}</button>`;
  output.innerHTML=`<div class="issue" role="alert">${icon('info',17)}<div><b>${json?'Invalid JSON':'Unable to convert'}</b><p>${esc(issue.hint)}</p>${jump}</div></div>`;
  output.scrollTop=output.scrollLeft=0;
}

function textCount(text){
  if(!text)return '';
  if(text.length>220000)return (utf8Encoder.encode(text).length/1048576).toFixed(2)+' MiB';
  const lines=1+(text.match(/\n/g)||[]).length;
  const chars=[...text].length;
  return lines.toLocaleString()+(lines===1?' line':' lines')+' · '+chars.toLocaleString()+(chars===1?' char':' chars');
}

function syncControls(){
  const d=current();
  paintSaveState();
  $('example').hidden=Boolean(d.input);
  const result=d.tool==='diff'?d.second:d.output;
  if($('inCount'))$('inCount').textContent=textCount(d.input);
  if($('outCount'))$('outCount').textContent=textCount(result);
  $('inPanel').querySelector('[data-act="copy"]').disabled=!d.input;
  for(const button of $('outPanel').querySelectorAll('[data-act="download"], [data-act="copy"], [data-act="chain"], [data-act="qr"]')){
    button.disabled=!result;
  }
  syncFormats(d);
}
function setStatus(text,kind=''){
  $('status').hidden=!text||!(current().tool==='diff'||kind==='error'||['Digest matches','Valid JSON','Working…'].includes(text));
  $('status').className=kind;
  $('status').innerHTML=(kind==='ok'?icon('checkCircle',15):kind==='error'?icon('info',15):'')+esc(text);
}
function showDiff(){
  const d=current(),a=d.input.split('\n'),b=d.second.split('\n'),diffs=new Set();
  for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i])diffs.add(i);
  alignLines('input',diffs);alignLines('second',diffs);
  syncControls();
  if(Math.max(d.input.length,d.second.length)>220000)setStatus(`${diffs.size} lines differ`);
  else setStatus(diffs.size?`${diffs.size} differing line${diffs.size===1?'':'s'}`:'Identical',diffs.size?'':'ok');
}
function outputView(d){
  const output=$('output');
  if(!output)return;
  const json=d.tool==='json'||hasJson(d.output),tool=catalog[d.tool],special=['jwt','time'].includes(d.tool);
  output.classList.toggle('plain',d.output.length>220000||d.output.split('\n',5001).length>5000);
  output.classList.toggle('diagnostic',Boolean(d.error));
  if(d.error){
    showIssue(output,d);
    setStatus('');
  }else if(!d.output){
    const hint=d.waiting?'Run the tool to update the result.':d.input?'No output':'Result will appear here…';
    output.innerHTML=`<div class="placeholder">${hint}</div>`;
    setStatus('');
  }else{
    output.innerHTML=special?d.view:linesHTML(d.output,json);
    if(tool.option==='hash'&&d.key.trim()){
      const match=d.output.toLowerCase()===d.key.trim().toLowerCase();
      setStatus(match?'Digest matches':'Digest mismatch',match?'ok':'error');
    }else if(d.tool==='jwt')setStatus(d.signature,d.signature==='Signature verified'?'ok':'');
    else setStatus(d.tool==='json'?'Valid JSON':'','ok');
  }
  syncControls();
}
function extraField(d){
  const opt=catalog[d.tool].option;
  const labels={hash:'Expected digest (optional)',key:'Test key',shift:'Shift',word:'Keyword'};
  if(!labels[opt])return '';
  const type=opt==='shift'?'number':opt==='key'?'password':'text';
  return `<label class="field">${labels[opt]}<input type="${type}" id="parameter" autocomplete="off" spellcheck="false" placeholder="${opt==='hash'?'Paste a hash to compare':'Enter a value'}"></label>`;
}
function showWorkspace(){
  clearTimeout(runTimer);revision++;
  const d=current(),t=catalog[d.tool];
  drawTop();
  renderTabs();
  $('workspace').innerHTML=`${extraField(d)}
   <div class="panels ${zoom?'zoom-'+zoom:''}">
   ${panel('in')}
   <div class="rail" id="rail" role="group" aria-label="Editor actions"></div>
   ${panel('out')}</div>`;
  attachDrop();
  bindField('input','input');
  if($('second'))bindField('second','second');
  if($('parameter')){
    const p=t.option==='shift'?'shift':'key';
    $('parameter').value=d[p];
    $('parameter').oninput=e=>{d[p]=e.target.value;queueRun();};
  }
  bindInspectors(d);
  syncControls();
  if(d.tool==='diff')showDiff();
  else if(d.dirty||['jwt','time'].includes(d.tool))runNow();
  else outputView(d);
}
let runTimer,revision=0;
function queueRun(){
  deferSave();
  const d=current();
  clearTimeout(runTimer);
  revision++;
  d.raw='';d.output='';d.error='';d.view='';d.syntaxError=false;
  d.waiting=!prefs.auto&&!['time','jwt'].includes(d.tool);
  d.dirty=!d.waiting;
  if(d.waiting){outputView(d);return;}
  if(!d.input){runNow();return;}
  syncControls();
  setStatus('');
  runTimer=setTimeout(runNow,d.tool==='aes'?420:115);
}
async function runNow(){
  const d=current(),stamp=++revision;
  clearTimeout(runTimer);
  if(d.tool==='diff')return showDiff();
  if(d.waiting)deferSave();
  d.waiting=false;d.dirty=true;
  try{
    if(d.input.length>5242880)throw Error('Use up to 5 MB of text per input.');
    const result=!d.input?{output:''}:d.tool==='jwt'?await jwtView(d):d.tool==='time'?timeView(d):{output:await transform(d)};
    if(stamp!==revision||d!==current())return;
    d.syntaxError=false;
    updateDisplayedResult(d,result);
  }catch(e){
    if(stamp!==revision||d!==current())return;
    Object.assign(d,{raw:'',output:'',view:'',dirty:false,syntaxError:e instanceof SyntaxError,error:e.name==='InvalidCharacterError'?'Invalid Base64. Check the characters and padding.':e.message||'Check the value and try again.'});
  }
  outputView(d);
}
