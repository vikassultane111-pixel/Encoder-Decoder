import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {release}=JSON.parse(read('dist/version.json'));
const html=read('dist/index.html');
assert.match(release,/^[a-f0-9]{20}$/);
assert.ok(html.includes('data-release="'+release+'"'));
const paths=Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1]);
assert.ok(paths.length>=20);
for(const path of paths){
  assert.ok(path.startsWith('/assets/'+release+'/'));
  assert.ok(existsSync(new URL('../dist'+path,import.meta.url)));
}
assert.equal(existsSync(new URL('../dist/tests',import.meta.url)),false);
assert.match(read('dist/_headers'),/^\/\n  Cache-Control: no-store/m);
assert.match(read('dist/_headers'),/^\/version.json\n  Cache-Control: no-store/m);
const run=async({input='',stored=input,key='',remember=true,focused=false,answer=false,tag='0123456789abcdef0123',sample=false,saveFailed=false,modal=false,hidden=false,privateData=false}={})=>{
  let now=180000,timer,reloads=0,click,requests=0,prompts=0;
  const notice={hidden:true};
  const elements={updateNotice:notice,updateReload:{addEventListener:(_,fn)=>{click=fn;}},modal:{open:modal}};
  const draft={tool:'base64',key,input,second:'',mode:1,style:'raw',sample};
  const events={};const session=new Map();
  const context={
    tabs:[{name:'Main Payload',drafts:{base64:draft}}],prefs:{remember},draftsKey:'test',
    saved:()=>({records:[{name:'Main Payload',docs:[{...draft,input:stored}]}]}),
    $:id=>elements[id],memoryOnly:()=>privateData,savePending:false,saveFailed,
    sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)},
    window:{addEventListener(){},location:{reload(){reloads++}},confirm(){prompts++;return answer}},
    document:{hidden,documentElement:{dataset:{release}},activeElement:{matches:()=>focused},addEventListener:(key,fn)=>{events[key]=fn;}},
    clearTimeout(){},AbortController,setTimeout:(fn,ms)=>{if(ms===16000)timer=fn;},setInterval(){},Date:{now:()=>now},
    flushSession(){},fetch:async(url,options)=>{
      requests++;assert.equal(url,'/version.json');assert.equal(options.cache,'no-store');
      if(!tag)throw Error('offline');
      return {ok:true,json:async()=>({release:tag})};
    }
  };
  runInNewContext(read('scripts/updates.js'),context);
  await new Promise(r=>setImmediate(r));
  now+=17000;timer?.();timer?.();
  const automatic=reloads;
  if(!notice.hidden&&!reloads)click();
  return {automatic,reloads,requests,prompts,hidden:notice.hidden};
};
assert.equal((await run({})).automatic,1);
assert.equal((await run({input:'saved'})).automatic,1);
assert.equal((await run({input:'draft',focused:true})).automatic,0);
assert.equal((await run({input:'draft',focused:true})).reloads,1);
assert.equal((await run({modal:true})).reloads,0);
assert.equal((await run({hidden:true})).requests,0);
for(const tag of [release,'bad-response',null])assert.ok((await run({tag})).hidden);
for(const scenario of [{remember:false},{key:'temporary'},{sample:true},{privateData:true},{stored:'other-window'},{saveFailed:true}]){
  const state=await run({input:'editing',...scenario});
  assert.equal(state.automatic,0);assert.equal(state.reloads,0);assert.equal(state.prompts,1);
}
assert.equal((await run({input:'test',privateData:true,answer:true})).reloads,1);
console.log('Versioned assets, refresh policy, offline, update notice and protection of drafts passed for',release);
