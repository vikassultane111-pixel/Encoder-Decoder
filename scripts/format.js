'use strict';

// Validate once, then reflow the original JSON tokens. This keeps exact string
// escapes, original key order, duplicate keys, and numbers outside JS precision.
function formatJSON(source,style='pretty',spaces=4){
  if(style==='raw')return source;
  JSON.parse(source);
  const compact=style==='min',indent=spaces==='tab'?'\t':' '.repeat(spaces===2?2:4);
  const tokens=/"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^\s{}\[\],:"]+/g;
  let out='',prev='',depth=0;
  for(const match of source.matchAll(tokens)){
    const token=match[0];
    if(compact){out+=token;continue;}
    const opening=token==='{'||token==='[';
    const closing=token==='}'||token===']';
    const afterOpen=prev==='{'||prev==='[';
    if(closing)depth--;
    if(depth>512||out.length>5242880)throw Error('Too much nesting for the formatted view. Choose Minify.');
    if((closing&&!afterOpen)||(!closing&&afterOpen)||prev===',')out+='\n'+indent.repeat(depth);
    out+=token===':'?': ':token;
    if(opening)depth++;
    prev=token;
  }
  return out;
}
function isJsonDocument(text){
  if(!text||text.length>5242880||!/^\s*[\[{]/.test(text))return false;
  try{JSON.parse(text);return true;}catch{return false;}
}
function jsonStyle(d){
  return d.tool==='json'?(d.mode===1?'min':'pretty'):d.style;
}

// The editor keeps a stable focus target while results update asynchronously.
function syncFormats(d){
  const rail=$('rail');
  if(!rail)return;
  const special=['time','diff'].includes(d.tool);
  const result=!special&&(d.tool==='json'||d.tool==='jwt'||isJsonDocument(d.raw));
  const input=!special&&!result&&isJsonDocument(d.input);
  const raw=result&&!['json','jwt'].includes(d.tool);
  const selected=input?d.inStyle:jsonStyle(d);
  const direction=input?'in':'out';
  const format=(style,title)=>`<button data-act="format-${direction}" data-val="${style}"
    aria-label="${title}${input?' input':''}" aria-pressed="${selected===style}" data-tip="${title}${input?' input':''}">${icon(style,20)}</button>`;
  const swap=d.tool==='diff'||d.tool==='json'||catalog[d.tool].modes===basicModes||['gzip','deflate','aes','defang'].includes(d.tool);
  const move=swap?'Swap input and output':'Use output as input';
  const showSwap=!['time','jwt','uuid','passgen'].includes(d.tool);
  const key=[d.tool,raw,result,input].join('-');
  if(rail.dataset.key!==key){
    rail.dataset.key=key;
    rail.innerHTML=(
      (input||result?format('pretty','Beautify'):'')+
      (showSwap?`<button data-act="swap" class="swap" aria-label="${move}" data-tip="${move}">${icon(swap?'swap':'right',22)}</button>`:'')+
      (input||result?format('min','Minify'):'')+
      (raw?format('raw','Raw'):'')
    );
  }
  for(const b of rail.querySelectorAll('[data-val]'))b.setAttribute('aria-pressed',String(b.dataset.val===selected));
  const button=rail.querySelector('.swap');
  if(button)button.disabled=d.tool==='diff'?!(d.input||d.second):!d.output;
  rail.classList.toggle('empty',!rail.childElementCount);
}
function formatInput(style){
  const d=current();
  try{
    const value=formatJSON(d.input,style,d.indent);
    if(value.length>5242880)throw Error('Formatted input is over the editor limit.');
    d.inStyle=style;
    const field=$('input');
    field.value=value;field.scrollTop=0;field.scrollLeft=0;
    d.input=value;d.sample=false;
    alignLines('input');syncControls();queueRun();
  }catch(e){notify(e.message);}
}
function formatOutput(style){
  deferSave();
  const d=current();
  if(d.tool==='json')d.mode=style==='min'?1:0;
  d.style=style;
  const out=$('output');
  if(out){out.scrollTop=0;out.scrollLeft=0;}
  if(d.tool==='json'||d.tool==='jwt'||d.dirty||d.waiting){
    syncFormats(d);
    return runNow();
  }
  if(!d.raw)return syncFormats(d);
  try{
    d.output=formatJSON(d.raw,style,d.indent);
    d.error='';
    outputView(d);
    $('output').scrollTop=0;$('output').scrollLeft=0;
  }catch(e){
    d.style='raw';d.output=d.raw;outputView(d);notify(e.message);
  }
}
function updateDisplayedResult(d,result){
  const raw=result.output;
  let output=raw;
  if(!['jwt','json','diff','time'].includes(d.tool)&&d.style!=='raw'&&isJsonDocument(raw)){
    try{output=formatJSON(raw,d.style,d.indent);}
    catch(e){d.style='raw';notify(e.message);}
  }
  Object.assign(d,{error:'',dirty:false},result,{raw,output});
}
