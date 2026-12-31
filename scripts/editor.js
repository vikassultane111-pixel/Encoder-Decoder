'use strict';

const $ = id => document.getElementById(id);
const action=(act,ico,label='',title=label,cls='',val='',size=17)=>`<button type="button" data-act="${act}" data-val="${esc(val)}" title="${esc(title)}" aria-label="${esc(title)}" class="btn ${label?'':'square'} ${cls}">${ico?icon(ico,size):''}${label?`<span>${esc(label)}</span>`:''}</button>`;
const hasJson=s=>{
  if(s.length>220000||!/^\s*[\[{]/.test(s))return false;
  try{JSON.parse(s);return true;}catch{return false;}
};
function highlight(text){
  const token=/"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?|true|false|null/gi;
  let html='',pos=0;
  for(const m of text.matchAll(token)){
    const val=m[0],kind=val.startsWith('"')?(/^\s*:/.test(text.slice(m.index+val.length,m.index+val.length+128))?'key':'str'):/^[\d-]/.test(val)?'num':'bool';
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
function alignLines(id,diffs){
  const field=$(id),mirror=$(id+'-mirror');
  if(!field||!mirror)return;
  const heavy=field.value.length>220000||field.value.split('\n',5001).length>5000;
  mirror.hidden=heavy;if(heavy)field.classList.remove('segmented');
  if(!heavy){
    const jwt=current().tool==='jwt'&&/^[\w-]+\.[\w-]+\.[\w-]*$/.test(field.value)&&field.value.length<8000;
    const json=!diffs&&isJsonDocument(field.value);
    mirror.classList.toggle('syntax',json);
    field.classList.toggle('segmented',jwt||json);
    mirror.innerHTML=jwt?'<div class="line" data-num="1">'+field.value.split('.').map((part,i)=>'<span class="'+['key','str','bool'][i]+'">'+esc(part)+'</span>').join('<span class="period">.</span>')+'</div>':linesHTML(field.value,json,diffs);
    mirror.style.left=(jwt||json)?(-field.scrollLeft)+'px':'0';
    mirror.style.transform=`translateY(-${field.scrollTop}px)`;
    mirror.style.width=field.clientWidth+'px';
  }
}
function bindField(id,prop){
  const field=$(id);
  if(!field)return;
  const d=current();
  field.value=d[prop];
  // A native paste replaces the untouched example in a single undoable edit.
  field.onpaste=()=>{
    if(d.sample&&field.selectionStart===field.selectionEnd)field.select();
  };
  field.oninput=()=>{
    d[prop]=field.value;
    d.sample=false;d.inStyle='';
    if(d.tool==='diff')showDiff();
    else{alignLines(id);syncControls();queueRun();}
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
  const mainAction=first?
    action('paste','clipboard','Paste','Paste from clipboard','pane-action','in',19)+action('input-menu','more','','Input actions','ghost','',21):
    action('copy','copy','Copy',diff?'Copy modified text':'Copy output','pane-action','out',19)+action('download','download','','Download output','ghost','',20);
  const back=expanded?action('expand','shrink','','Restore split view','restore',side,16):'';
  const hint=d.tool==='jwt'?'Paste a JWT here…':d.tool==='time'?'Enter Unix time or a date…':diff?'Paste original text…':catalog[d.tool].option==='count'?d.tool==='uuid'?'How many UUIDs? (1–100)':'Length (12–128)':d.tool==='regex'?'Pattern, then --- on its own line, then text…':d.tool==='base64'&&d.mode?'Paste Base64 here…':'Type or paste here…';
  const body=first?(time?timeInput(d):editorMarkup('input',label,hint)+(jwt?jwtControls(d):'')):diff?editorMarkup('second',label,'Paste modified text…'):`<div id="output" class="${jwt||time?'inspector':'code result'}" tabindex="0" role="region" aria-label="${label}"></div>`;
  return `<section id="${side}Panel" class="panel">
    <div class="panelhead"><strong>${label}</strong>
    <div class="spacer"></div>${mainAction}${back}</div>
    ${body}
    ${first?'<button data-act="sample" id="example" hidden>Load sample</button>':'<span id="status" role="status" hidden></span>'}
  </section>`;
}
function syncControls(){
  const d=current();
  $('example').hidden=Boolean(d.input);
  syncFormats(d);
}
function setStatus(text,kind=''){
  $('status').hidden=current().tool!=='diff'&&kind!=='error'&&text!=='Digest matches'&&text!=='Working…';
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
  if(d.error||!d.output){
    output.innerHTML=`<div class="placeholder ${d.error?'error':''}">${d.error?icon('info',19):''}${esc(d.error||(d.waiting?'Run the tool to update the result.':d.input?'No output':'Result will appear here…'))}</div>`;
    setStatus(d.error?'Check input':d.waiting?'Ready to run':d.input?'Empty result':'Waiting for input',d.error?'error':'');
  }else{
    output.innerHTML=special?d.view:linesHTML(d.output,json);
    if(tool.option==='hash'&&d.key.trim()){
      const match=d.output.toLowerCase()===d.key.trim().toLowerCase();
      setStatus(match?'Digest matches':'Digest mismatch',match?'ok':'error');
    }else if(d.tool==='jwt')setStatus(d.signature,d.signature==='Signature verified'?'ok':'');
    else setStatus(d.tool==='json'?(d.mode?'Minified':'Beautified'):d.tool==='time'?'Converted':tool.modes===basicModes?(d.mode?'Decoded':'Encoded'):'Complete','ok');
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
  const d=current();
  clearTimeout(runTimer);
  revision++;
  d.raw='';d.output='';d.error='';d.view='';
  d.waiting=!prefs.auto&&!['time','jwt'].includes(d.tool);
  d.dirty=!d.waiting;
  if(d.waiting){outputView(d);return;}
  if(!d.input){runNow();return;}
  const swap=$('rail').querySelector('.swap');
  if(swap)swap.disabled=true;
  setStatus('Working…');
  runTimer=setTimeout(runNow,d.tool==='aes'?420:115);
}
async function runNow(){
  const d=current(),stamp=++revision;
  clearTimeout(runTimer);
  if(d.tool==='diff')return showDiff();
  d.waiting=false;d.dirty=true;
  try{
    if(d.input.length>5242880)throw Error('Use up to 5 MB of text per input.');
    const result=!d.input?{output:''}:d.tool==='jwt'?await jwtView(d):d.tool==='time'?timeView(d):{output:await transform(d)};
    if(stamp!==revision||d!==current())return;
    updateDisplayedResult(d,result);
  }catch(e){
    if(stamp!==revision||d!==current())return;
    Object.assign(d,{raw:'',output:'',view:'',dirty:false,error:e.name==='InvalidCharacterError'?'Invalid Base64. Check the characters and padding.':e.message||'Check the value and try again.'});
  }
  outputView(d);
}
