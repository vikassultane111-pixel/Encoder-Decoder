'use strict';

// Count visible DecoderX windows on this origin without registering visitors.
// Messages contain only a disposable page nonce and a presence signal.
let channel=null,windowNonce='',pollTimer,ownIp='',ipLoading=false,ipFailed=false;
const visibleWindows=new Map();
let shieldClicks=0,shieldTimer;
function handleShield(){
  clearTimeout(shieldTimer);
  if(++shieldClicks===3){
    shieldClicks=0;
    showPresence();
  }else shieldTimer=setTimeout(()=>shieldClicks=0,600);
}
function renderPresence(){
  const now=Date.now();
  for(const [key,seen] of visibleWindows)if(now-seen>15000)visibleWindows.delete(key);
  const total=visibleWindows.size+1;
  if($('onlineCount'))$('onlineCount').textContent=total;
  if(!$('presencePanel'))return;
  $('liveTotal').textContent=total;
  $('ownAddress').textContent=ipLoading?'Checking…':ownIp||(ipFailed?'Unavailable':'Select Show IP');
  $('copyAddress').disabled=!ownIp;
  $('liveRefresh').disabled=ipLoading;
  $('liveRefresh').textContent=ownIp?'Refresh IP':ipFailed?'Retry':'Show IP';
}
function showPresence(){
  toggleSidebar(false);
  const device=/Mobile|Android|iPhone|iPad/i.test(navigator.userAgent)?'Mobile':'Desktop';
  dialog('Browser activity',`<div class="settings" id="presencePanel">
    <div class="online-total"><span>Active DecoderX tabs</span><strong id="liveTotal"></strong><span id="liveDetail">This browser · ${device}</span></div>
    <div class="own-address"><div>Your public IP<code id="ownAddress"></code></div>
      <button class="btn square" id="copyAddress" data-act="copy-address" aria-label="Copy my IP" title="Copy my IP">${icon('copy',17)}</button></div>
    <p>Show IP asks Cloudflare for your current address on this site. DecoderX keeps it in memory and never shares it with other visitors. The count includes visible browser tabs on this site.</p>
    <div class="credit"><button class="btn outline" id="liveRefresh" data-act="live-refresh">Show IP</button>${action('dismiss','','Done','Done','primary')}</div>
  </div>`);
  renderPresence();
}
async function lookupAddress(){
  if(ipLoading)return;
  ipLoading=true;ownIp='';renderPresence();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
  try{
    const res=await fetch('/cdn-cgi/trace',{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
    if(!res.ok)throw Error();
    const match=(await res.text()).match(/^ip=([\da-f:.]{3,45})\s*$/im);
    if(!match)throw Error();
    ownIp=match[1];ipFailed=false;
  }catch{ipFailed=true;}
  finally{clearTimeout(timer);ipLoading=false;renderPresence();}
}
function startPresence(){
  if(!window.BroadcastChannel)return;
  try{
    windowNonce=crypto.randomUUID();
    channel=new BroadcastChannel('dx_visible_pages');
  }catch{return;}
  const signal=type=>channel.postMessage({type,id:windowNonce});
  channel.onmessage=({data})=>{
    if(!data||data.id===windowNonce||typeof data.id!=='string')return;
    if(data.type==='bye')visibleWindows.delete(data.id);
    else if(data.type==='hello'||data.type==='here'){
      visibleWindows.set(data.id,Date.now());
      if(data.type==='hello'&&!document.hidden)signal('here');
    }
    renderPresence();
  };
  function updateWindows(){
    clearInterval(pollTimer);visibleWindows.clear();renderPresence();
    if(document.hidden){signal('bye');return;}
    signal('hello');
    pollTimer=setInterval(()=>{signal('here');renderPresence();},6000);
  }
  document.addEventListener('visibilitychange',updateWindows);
  window.addEventListener('pagehide',()=>{clearInterval(pollTimer);signal('bye');});
  window.addEventListener('pageshow',e=>{if(e.persisted)updateWindows();});
  updateWindows();
}
