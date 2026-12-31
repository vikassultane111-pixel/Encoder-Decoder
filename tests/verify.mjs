import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const scripts=['icons','time-jwt','codecs','format','tools','editor','inspectors'].map(name=>readFileSync(new URL(`../scripts/${name}.js`,import.meta.url),'utf8'));
const lib=new Function(scripts.join('\n')+'\nreturn {catalog,transform,unixTime,dateText,calendarTime,inspectJWT,claimStatus,checkSignature,readCurl,highlight,linesHTML,detectedType,jwtView,timeView,formatJSON,isJsonDocument};')();
const {catalog,transform,unixTime,dateText,calendarTime,inspectJWT,claimStatus,checkSignature,readCurl,highlight,linesHTML,detectedType,jwtView,timeView,formatJSON,isJsonDocument}=lib;
const convert=(tool,input,mode=0,key='example',shift=13)=>transform({tool,input,mode,key,shift});
let passed=0;
async function check(label,fn){
  try{await fn();passed++;}
  catch(e){console.error('Failed',label);throw e;}
}
for(const t of Object.values(catalog)){
  if(['html','regex','diff','time','jwt'].includes(t.id))continue;
  await check(t.name,async()=>{
    const str=await convert(t.id,t.sample,t.modes[1]==='Decode'?1:0,t.id==='vigenere'?'KEY':'example');
    assert.equal(typeof str,'string');assert.ok(str.length);
  });
}
for(const id of ['base64','base64url','base32','url','unicode','hex','binary','octal','gzip','deflate','caesar','vigenere','aes']){
  await check('UTF-8 '+id,async()=>{
    const raw='Hello! こんにちは · शिवा 😁\n<example> Music & art';
    assert.equal(await convert(id,await convert(id,raw),1),raw);
  });
}
await check('Numbers and time zones',()=>{
  assert.equal(unixTime('1792411620'),1792411620000);
  assert.equal(dateText(1792411620000,'ist'),'2026-10-19 17:37:00');
  assert.equal(calendarTime('19/10/2026 17:37:00','ist'),1792411620000);
  assert.equal(calendarTime('1970-01-01 05:30:00','ist'),0);
  assert.equal(calendarTime('1970-01-01T00:00:00Z','ist'),0);
  assert.equal(unixTime('-0.001'),-1);assert.equal(unixTime('20','ms'),20);
  assert.throws(()=>calendarTime('2026-02-29','utc'));
  assert.throws(()=>unixTime('0.0001'));
  assert.match(timeView({input:'1970-01-01T00:00:00Z',zone:'ist'}).output,/Unix seconds  0/);
});
await check('JWT inspector',async()=>{
  const t=inspectJWT(catalog.jwt.sample);
  assert.equal(t.header.alg,'HS256');
  assert.equal((await jwtView({input:catalog.jwt.sample,zone:'ist',key:''})).signature,'Not verified');
  assert.equal(claimStatus(t.times,t.payload.exp*1000),'Expired');
  assert.equal(await checkSignature(t,''),'Not verified');
  assert.throws(()=>inspectJWT('not a token'));
});
await check('cURL summary',()=>{
  const info=JSON.parse(readCurl(catalog.curl.sample));
  assert.equal(info.method,'GET');assert.equal(info.path,'/projects');
  assert.deepEqual(info.headers,['Accept']);assert.deepEqual(info.queryFields,['page']);
});
await check('Escaped editor values',()=>{
  assert.ok(!highlight('{"item":"<example>"}').includes('<example>'));
  assert.ok(!linesHTML('<example>').includes('<example>'));
});
await check('JSON syntax highlighting',()=>{
  const html=highlight('{"label" : "true", "count":-4.2e+3, "saved":true}');
  const classes=Array.from(html.matchAll(/class="(\w+)"/g),match=>match[1]);
  assert.deepEqual(classes,['punct','key','punct','str','punct','key','punct','num','punct','key','punct','bool','punct']);
});
await check('Invalid input',async()=>{
  for(const t of ['base64','hex','json','binary','cidr','csv','uuid','passgen'])await assert.rejects(convert(t,'@',1));
});
await check('Auto detection',()=>{
  for(const [name,expected] of Object.entries({time:'time',jwt:'jwt',base64:'base64',json:'json',url:'url',curl:'curl',cidr:'cidr'}))assert.equal(detectedType(catalog[name].sample),expected);
});

const source=String.raw`{ "id": 9007199254740993123456, "title": "keep    spaces", "escaped": "\\n,\\" , "precision": 1.200e+12, "empty": [{},[]], "id": "second" }`;
const minimal=String.raw`{"id":9007199254740993123456,"title":"keep    spaces","escaped":"\\n,\\","precision":1.200e+12,"empty":[{},[]],"id":"second"}`;
await check('Lossless minify',()=>assert.equal(formatJSON(source,'min'),minimal));
await check('Raw never rewrites input',()=>assert.equal(formatJSON(source,'raw'),source));
await check('Pretty and compact round trip',async()=>assert.equal(await convert('json',await convert('json',source),1),minimal));
await check('Four-space default',()=>assert.equal(formatJSON('{"x":[1]}'),'{\n    "x": [\n        1\n    ]\n}'));
await check('Two-space indent',()=>assert.equal(formatJSON('{"x":{}}','pretty',2),'{\n  "x": {}\n}'));
await check('Tab indent',()=>assert.equal(formatJSON('{"x":[]}','pretty','tab'),'{\n\t"x": []\n}'));
await check('Preserve escapes and Unicode',()=>{
  const doc=String.raw`{"escaped":"\u0061","name":"शिवा","text":"a , : b \" c"}`;
  assert.equal(formatJSON(formatJSON(doc),'min'),doc);
});
await check('Ignore non-JSON text in converters',()=>{
  assert.equal(isJsonDocument('plain text'),false);
  assert.equal(isJsonDocument('{"ok":true}'),true);
  assert.equal(isJsonDocument('{"bad":]'),false);
});
await check('Malformed input is rejected',()=>assert.throws(()=>formatJSON('{"oops":0,}','min')));
await check('JWT minified report',async()=>{
  const d={input:catalog.jwt.sample,zone:'ist',key:'',style:'min',indent:4};
  const compact=await jwtView(d),expanded=await jwtView({...d,style:'pretty'});
  assert.equal(compact.output.split('\n').length,1);
  assert.deepEqual(JSON.parse(compact.output),JSON.parse(expanded.output));
});
console.log(passed+' checks passed · '+Object.keys(catalog).length+' tools registered');
