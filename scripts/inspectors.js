'use strict';
function zoneOptions(d){
  return `<select id="zone" aria-label="Time zone">${Object.entries(timeZones).map(([k,v])=>`<option value="${k}" ${d.zone===k?'selected':''}>${v}${k==='local'?' · '+esc(localZoneName):k==='ist'?' · India':''}</option>`).join('')}</select>`;
}
function jwtControls(d){
  return `<div class="parameters">
    <label>Show claim times in ${zoneOptions(d)}</label>
    <label>HS256 test key <input type="password" id="verifyKey" placeholder="Optional" autocomplete="off"></label>
    <p>Decoding alone does not verify a signature. Use test tokens and keys here.</p>
  </div>`;
}
async function jwtView(d){
  const t=inspectJWT(d.input),now=Date.now(),signature=await checkSignature(t,d.key);
  const jsonText=value=>formatJSON(JSON.stringify(value),d.style||'pretty',d.indent);
  const fields=[['Header',t.header],['Payload',t.payload]].map(([label,val])=>`<div class="json-block"><b class="${label==='Header'?'key':'str'}">${label}</b><pre>${highlight(jsonText(val))}</pre></div>`).join('');
  const claims=t.times.map(({key,ms})=>`<div class="claim"><span>${jwtTimes[key]} <code>${key}</code></span><code>${ms===null?'Invalid time':esc(dateText(ms,d.zone))+' '+timeZones[d.zone]}</code></div>`).join('');
  const status=claimStatus(t.times,now);
  const view=`<div class="inspection"><div class="labels"><span>${esc(t.header.alg)}</span><span>${esc(status)}</span><span class="${signature==='Signature verified'?'ok':'warn'}">${esc(signature)}</span></div>
  ${claims}${fields}<div class="json-block"><b class="bool">Signature</b><pre>${esc(t.signature||'Missing')}</pre></div></div>`;
  const output=jsonText({header:t.header,payload:t.payload,signature:t.signature,verification:signature,timeStatus:status,times:Object.fromEntries(t.times.map(({key,ms})=>[key,ms===null?null:dateText(ms,d.zone)+' '+timeZones[d.zone]]))});
  return {output,view,signature};
}
function timeInput(d){
  return `<div class="timeform">
   <label>Unix timestamp or date<input type="text" id="input" placeholder="Unix seconds, milliseconds or ISO date" spellcheck="false" autocomplete="off"></label>
   <div class="dateactions">${action('now','time','Use now','Use current time','tint')}
   <label class="pick">${icon('calendar',16)} Pick date<input type="datetime-local" id="picker" step="1" aria-label="Pick date"></label></div>
   <label>Time zone for dates ${zoneOptions(d)}</label>
   <label>Unix units
   <select id="units"><option value="auto">Auto-detect</option><option value="s">Seconds</option><option value="ms">Milliseconds</option></select></label>
   <p>Enter YYYY-MM-DD HH:mm:ss or DD/MM/YYYY. A time zone in your input overrides the selection above.</p>
   <p>For values before 1970 or close to the epoch, select seconds or milliseconds explicitly.</p>
   </div>`;
}
function timeView(d){
  const epoch=/^[+-]?\d+(\.\d+)?$/.test(d.input.trim());
  const ms=epoch?unixTime(d.input,d.unit):calendarTime(d.input,d.zone);
  const unix=[['Unix seconds',String(ms/1000)],['Unix milliseconds',String(ms)]];
  const dates=[['India · IST',dateText(ms,'ist')],['UTC',dateText(ms,'utc')],['Local · '+localZoneName,dateText(ms,'local')],['ISO 8601',new Date(ms).toISOString()]];
  const rows=epoch?[...dates,...unix]:[...unix,...dates];
  const view=`<div class="timegrid">${rows.map(([name,value],i)=>`<div class="timeitem"><div><span>${esc(name)}</span><code>${esc(value)}</code></div>${action('value','copy','','Copy '+name,'ghost',value)}</div>`).join('')}</div>`;
  return {view,output:rows.map(r=>r.join('  ')).join('\n')};
}
function bindInspectors(d){
  if(d.tool==='jwt')$('input-body').classList.add('token-editor');
  if($('zone'))$('zone').onchange=e=>{d.zone=e.target.value;deferSave();runNow();};
  if($('units')){
    $('units').value=d.unit;
    $('units').onchange=e=>{d.unit=e.target.value;deferSave();runNow();};
    $('picker').onchange=e=>{if(e.target.value)setInput(e.target.value.replace('T',' '));};
  }
  if($('verifyKey')){
    $('verifyKey').value=d.key;
    $('verifyKey').oninput=e=>{d.key=e.target.value;queueRun();};
  }
}
