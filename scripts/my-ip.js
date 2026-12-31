'use strict';

// Fetch the current address only when the visitor opens My IP. No background calls.
let shieldClicks=0,shieldTimer,ipRequest;
function handleShield(){
  clearTimeout(shieldTimer);
  if(++shieldClicks===3){
    shieldClicks=0;
    showAddress();
  }else shieldTimer=setTimeout(()=>shieldClicks=0,600);
}
function showAddress(){
  toggleSidebar(false);
  dialog('My IP',`<div class="settings">
    <div class="own-address"><div>Public IP address<code id="ownAddress" aria-live="polite">Checking…</code></div>
      <button class="btn square" id="copyAddress" data-act="copy-address" aria-label="Copy my IP" title="Copy my IP" disabled>${icon('copy',17)}</button></div>
    <p>This is the address Cloudflare sees for this connection. A VPN or proxy may change it. DecoderX does not save it or show it to other visitors.</p>
    <div class="credit"><button class="btn outline" id="ipRefresh" data-act="ip-refresh">Refresh IP</button>${action('dismiss','','Done','Done','primary')}</div>
  </div>`);
  return lookupAddress();
}
async function lookupAddress(){
  const address=$('ownAddress'),copy=$('copyAddress'),refresh=$('ipRefresh');
  if(!address)return;
  ipRequest?.abort();
  const controller=ipRequest=new AbortController();
  const timer=setTimeout(()=>controller.abort(),7000);
  address.textContent='Checking…';
  refresh.disabled=copy.disabled=true;
  try{
    const response=await fetch('/cdn-cgi/trace',{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
    if(!response.ok)throw Error();
    const match=(await response.text()).match(/^ip=([\da-f:.]{3,45})\s*$/im);
    if(!match)throw Error();
    address.textContent=match[1];copy.disabled=false;
    refresh.textContent='Refresh IP';
  }catch{
    address.textContent='Address unavailable';
    refresh.textContent='Retry';
  }finally{
    clearTimeout(timer);
    refresh.disabled=false;
    if(ipRequest===controller)ipRequest=null;
  }
}
