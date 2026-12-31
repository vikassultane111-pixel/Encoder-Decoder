import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html=read('index.html');
const scripts=Array.from(html.matchAll(/<script src="([^"]+)"/g),m=>read(m[1])).join('\n');
const divs={},fake=(id)=>divs[id]??={
 id,innerHTML:'',inert:false,hidden:false,open:false,
 querySelector:()=>({scrollIntoView(){},focus(){}}),querySelectorAll:()=>[],
 style:{setProperty(){}},classList:{add(){},remove(){},toggle(){},contains(){}},dataset:{},addEventListener(){},
 showModal(){this.open=true},close(){this.open=false},focus(){},replaceChildren(){},contains(){},select(){}
};
const document={body:{append(){}},documentElement:fake('root'),addEventListener(){}, fonts:{ready:Promise.resolve()},getElementById(id){if(['parameter','verifyKey','zone','units','second'].includes(id))return null;return fake(id)}};
const win={addEventListener(){}},storage=new Map(),localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const init=()=>new Function('document','window','matchMedia','localStorage','requestAnimationFrame',scripts+'\nreturn {handle,chooseTool,runNow,current,tabs,saveSession,prefs,applySetting,setInput,formatJSON,restoreLegacy,legacyAvailable,jsonIssue,textCount};')(document,win,()=>({matches:false,...win}),localStorage,fn=>fn());
const {current,handle,chooseTool,tabs,setInput,runNow,saveSession,prefs,applySetting,formatJSON}=init();
const step=()=>new Promise(res=>setImmediate(res));
await step();
assert.equal(current().tool,'json');
assert.equal(current().output.split('\n').length,13);
assert.match(fake('sidebar').innerHTML,/DecoderX <b>Pro<\/b>/);
assert.equal(fake('jsonLabel').hidden,false);
assert.match(fake('rail').innerHTML,/aria-label="Minify"/);
assert.ok(!fake('rail').innerHTML.includes('>Beautify<'));
const original=current().input;
await handle('format-out','min');await step();
assert.equal(current().output,formatJSON(original,'min'));
assert.equal(current().input,original);
await handle('format-out','pretty');await step();
assert.equal(current().output,formatJSON(original,'pretty',4));
await handle('swap');await step();
assert.equal(current().input.split('\n').length,13);
await handle('new');await step();assert.equal(current().input,'');assert.equal(tabs.length,2);
setInput('{"abc":100000000000000000000000001}');await runNow();assert.match(current().output,/100000000000000000000000001/);
await handle('tab','0');assert.equal(current().input.split('\n').length,13);
await handle('workspace','time');await step();assert.match(current().output,/India/);
await handle('workspace','editor');await step();assert.equal(current().tool,'json');
await handle('format-out','pretty');await step();
applySetting('indent','2');await step();
assert.match(current().output,/\n  "project"/);
applySetting('remember','true');await step();saveSession();const app2=init();await step();assert.equal(app2.tabs.length,2);
setInput('{invalid');await runNow();assert.ok(current().error);assert.equal(current().output,'');
console.log('Layout, icons, JSON behavior, tab isolation, settings, error handling and draft restoration passed.');
applySetting('remember','false');
assert.ok(!storage.has('dx_editor_tabs'));
const old=JSON.stringify([{name:'My notes',algo:'json',mode:'decode',input:'{"x":10}'}]);
storage.set('dx_workspaces_v3',old);
const fresh=init();await step();
assert.equal(fresh.current().input,original);
assert.equal(fresh.legacyAvailable(),true);
fresh.restoreLegacy();await step();
assert.equal(fresh.current().input,'{"x":10}');
assert.equal(storage.get('dx_workspaces_v3'),old);
console.log('Previous workspace import passed.');

assert.equal(fresh.textCount('one\n🙂'),'2 lines · 5 chars');
fresh.setInput('aaaaaa');await fresh.runNow();
assert.match(fake('output').innerHTML,/Invalid JSON/);
assert.match(fake('output').innerHTML,/Line 1, column 1/);
assert.doesNotMatch(fake('output').innerHTML,/aaaaaa/);
assert.equal(fake('status').hidden,true);
assert.equal(fake('jsonLabel').hidden,true);
fresh.setInput('{\n  "a": 1,\n}');await fresh.runNow();
assert.match(fake('output').innerHTML,/trailing comma/);
assert.match(fake('output').innerHTML,/Line 2, column 9/);
fresh.setInput('{"a": 1}');await fresh.runNow();
assert.match(fake('status').innerHTML,/Valid JSON/);
assert.equal(fake('status').hidden,false);
console.log('Editor feedback and line positions passed.');
