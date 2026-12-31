'use strict';

const basicModes = ['Encode', 'Decode'];
const groups = {
  convert:['Encoders','layers'], data:['Parsers','page'], hashes:['Hashes & HMAC','hash'],
  network:['Network','nodes'], ciphers:['Ciphers & Crypto','padlock'],
  extract:['Extractors','archive'], utilities:['Utilities','wrench']
};
const workTools = { jwt:['JWT Inspector','jwt'], time:['Time Converter','calendar'], curl:['cURL','prompt'], diff:['Diff','split'] };
const catalog = {};
function register(group, rows) {
  for (const [id,name,ico,description,modes=[],sample='',option=''] of rows) {
    catalog[id]={id,group,name,ico,description,modes,sample,option};
  }
}
const jsonDemo=JSON.stringify({
  project:'DecoderX',
  version:'2.0',
  user:{id:1042,name:'Shiva',role:'Engineer'},
  tools:['Base64','JWT','JSON'],
  active:true,
  created_at:'2026-12-30T10:30:00Z'
},null,2);
const example='Hello, DecoderX!';
const csvSample='name,format,enabled\nDecoderX,Base64,true\nWorkspace,JSON,false';
const sampleDocument=JSON.stringify({
  instituteUrl:'dummy-data',
  uniqueId:'7253',
  module:'admission',
  emailId:'demo@example.com'
});
const encodedDemo=algosLib.b64Encode(sampleDocument);
register('convert',[
  ['base64','Base64','code','Convert UTF-8 text to and from Base64.',basicModes,encodedDemo],
  ['base64url','Base64 URL','link','URL-safe Base64 without trailing padding.',basicModes,algosLib.b64UrlEncode(example)],
  ['base32','Base32','brackets','Use the standard Base32 alphabet.',basicModes,algosLib.b32Encode(example)],
  ['url','URL codec','link','Encode or decode a single URL component.',basicModes,'Hello%2C%20DecoderX%21'],
  ['html','HTML entities','code','Escape special characters or decode entities.',basicModes,'&lt;p&gt;DecoderX&lt;/p&gt;'],
  ['unicode','Unicode escapes','text','Convert JavaScript Unicode escape sequences.',basicModes,'\\u0048\\u0069\\u0021'],
  ['hex','Hexadecimal','hash','Represent UTF-8 bytes in base 16.',basicModes,algosLib.toHex(example)],
  ['binary','Binary','brackets','Represent UTF-8 bytes as groups of eight bits.',basicModes,algosLib.toBin('Hello')],
  ['octal','Octal','brackets','Represent UTF-8 bytes in base 8.',basicModes,algosLib.toOctal(example)],
  ['gzip','Gzip','layers','Compress text to Base64 or decompress it.',['Compress','Expand'],jsonDemo],
  ['deflate','Deflate','layers','Convert between text and a Base64 zlib stream.',['Compress','Expand'],example],
  ['morse','Morse code','more','Encode and read international Morse code.',basicModes,'.... . .-.. .-.. ---']
]);
register('data',[
  ['jwt','JWT Inspector','jwt','Inspect claims and timestamps. Check an HS256 signature with a test key.',[],
   'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEwNDIiLCJuYW1lIjoiU2hpdmEiLCJyb2xlIjoiRW5naW5lZXIiLCJpYXQiOjE3OTg2NzUyMDAsImV4cCI6MTc5ODY3ODgwMH0.wx_4pCNJqrZgiJI_AOkd9d1fvhQfLawOC2veLIlgH68'],
  ['time','Time Converter','time','Unix epoch seconds or milliseconds, ISO 8601, local time, IST and UTC.',[],'1792411620'],
  ['curl','cURL Inspector','terminal','Read a cURL command locally. No requests are sent.',[],"curl 'https://example.com/projects?page=1' -H 'Accept: application/json'"],
  ['diff','Text Diff','diff','Compare two texts line by line.',[],jsonDemo],
  ['magic','Auto decode','layers','Identify common text formats and decode one layer.',[],encodedDemo],
  ['hexdump','Hex viewer','brackets','View the UTF-8 bytes of text at each offset.',[],example]
]);
register('data',[
  ['json','JSON Formatter','braces','Validate, beautify or minify JSON without rewriting values.',['Beautify','Minify'],sampleDocument],
  ['csv','CSV to JSON','grid','Convert CSV rows with a header to objects.',[],csvSample],
  ['tsv','TSV to JSON','grid','Convert tab-separated values to objects.',[],csvSample.replaceAll(',','\t')],
  ['jsoncsv','JSON to CSV','file','Convert a flat array of objects to CSV.',[],'[{"name":"Shiva","score":92},{"name":"Aria","score":89}]']
]);
register('utilities',[
  ['case','Text case','text','Change letter case.',['Upper','Lower','Title'],example],
  ['reverse','Reverse text','swap','Reverse a string by grapheme.',[],example],
  ['clean','Clean lines','align','Trim whitespace, sort or remove duplicate lines.',['Trim','Sort','Unique'],'  Base64  \nURL\nJSON\nURL'],
  ['regex','Regex tester','regex','Enter a regular expression, a line with --- and the text to match.',[],'/\\d+/g\n---\nInvoice 1234, shipment 9922'],
  ['redact','Redact fields','shield','Mask common sensitive JSON fields. Check the result before sharing.',[],'{"name":"Shiva","token":"demo","email":"sample@example.com"}']
]);
register('hashes',[
  ['sha256','SHA-256','hash','Calculate the SHA-256 digest and compare it with an expected value.',[],example,'hash'],
  ['sha512','SHA-512','hash','Calculate the SHA-512 digest.',[],example,'hash'],
  ['sha1','SHA-1 (legacy)','hash','Compare legacy SHA-1 checksums.',[],example,'hash'],
  ['hmac','HMAC-SHA256','lock','Calculate a message authentication code with a test key.',[],example,'key']
]);
register('ciphers',[
  ['aes','AES-256-GCM','lock','Authenticated text encryption with the DecoderX DX_AES1 format.',['Encrypt','Decrypt'],example,'key'],
  ['rot47','ROT47','swap','Rotate printable ASCII by 47 positions.',[],example],
  ['atbash','Atbash','swap','Mirror the Latin alphabet.',[],example],
  ['caesar','Caesar','text','Shift letters by a fixed number.',basicModes,'Uryyb, QrpbqreK!','shift'],
  ['vigenere','Vigenère','text','Use a repeating alphabetic key.',basicModes,algosLib.vigenereCipher(example,'KEY',false),'word']
]);
register('network',[
  ['urlparse','URL parser','link','View protocol, host, path and query parameters.',[],'https://example.com/products?category=tools&page=1'],
  ['cidr','CIDR calculator','network','Calculate the IPv4 address range for a subnet.',[],'192.0.2.10/24'],
  ['defang','Defang URL','shield','Make a URL non-clickable or restore it.',['Defang','Restore'],'https://example.com/docs'],
  ['ips','Find IPs','search','List unique IP addresses from pasted text.',[],'Client 192.0.2.5, host 198.51.100.2'],
  ['urls','Find URLs','search','List unique web addresses from text.',[],'Read https://example.com and https://example.org']
]);
register('utilities',[
  ['uuid','UUID generator','brackets','Generate random UUID v4 identifiers.',[],'5','count'],
  ['passgen','Password generator','lock','Generate a random password in the browser.',[],'24','count']
]);
for(const id of ['ips','urls'])catalog[id].group='extract';
catalog.magic.group='convert';
catalog.json.sample = '{"project":"DecoderX","version":"1.0",\n"settings":{"theme":"system","wrap":true,\n"indent":2},"formats":["JSON","CSV"]}';
const toolList=Object.values(catalog);
const defaultPins=['base64','url','json','jwt','time','curl','diff'];
const miniNames={url:'URL',json:'JSON',jwt:'JWT',time:'Time',curl:'cURL',diff:'Diff',base64url:'B64 URL',unicode:'Unicode',html:'HTML',base32:'Base32',hexdump:'Hex view',magic:'Auto',urlparse:'Parse URL',cidr:'CIDR',case:'Case',redact:'Redact',passgen:'Password',uuid:'UUID',hex:'Hex',regex:'Regex',sha1:'SHA-1',sha256:'SHA-256',sha512:'SHA-512',hmac:'HMAC',csv:'CSV',tsv:'TSV',jsoncsv:'JSON CSV',ips:'IPs',urls:'URLs'};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pretty=value=>JSON.stringify(value,null,4);
const rawHtmlDecode=s=>{
  const el=document.createElement('textarea');
  el.innerHTML=s.replaceAll('<','&lt;');
  return el.value;
};
function bytesToBase64(bytes) {
  let raw='';
  for(let i=0;i<bytes.length;i+=8192) raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(raw);
}
async function compress(text,format,decode) {
  const bytes=decode?Uint8Array.from(atob(text.trim()),c=>c.charCodeAt(0)):utf8Encoder.encode(text);
  const codec=decode?new DecompressionStream(format):new CompressionStream(format);
  const reader=new Blob([bytes]).stream().pipeThrough(codec).getReader();
  const parts=[];let length=0;
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    length+=value.byteLength;
    if(length>5242880){await reader.cancel();throw Error('Expanded data is over 5 MB.');}
    parts.push(value);
  }
  const result=new Uint8Array(await new Blob(parts).arrayBuffer());
  return decode?utf8Decoder.decode(result):bytesToBase64(result);
}
function readCurl(source){
  // This is a text parser only. Do not execute commands or resolve file arguments.
  const args=(source.replace(/\\\r?\n/g,' ').match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)||[])
    .map(a=>a.replace(/^(['"])([\s\S]*)\1$/,'$2'));
  if(args.shift()!=='curl')throw Error('Start with a cURL command.');
  const headers=[],data=[],options=[];
  let method,url;
  for(let i=0;i<args.length;i++){
    const a=args[i];
    if(['-X','--request'].includes(a))method=args[++i];
    else if(['-H','--header'].includes(a)){
      const field=(args[++i]||'').split(':')[0].trim();
      if(field) headers.push(field);
    }
    else if(['--data','--data-raw','--data-urlencode','--data-binary','-d','--json'].includes(a))data.push(args[++i]||'');
    else if(/^https?:\/\//i.test(a))url=new URL(a);
    else if(a.startsWith('-'))options.push(a.split('=')[0]);
  }
  if(!url)throw Error('Include a full HTTP or HTTPS URL.');
  return pretty({method:method||(data.length?'POST':'GET'),origin:url.origin,path:url.pathname,queryFields:[...url.searchParams.keys()],headers,bodyBytes:utf8Encoder.encode(data.join('&')).length,options});
}
function csvFromJson(text){
  const rows=JSON.parse(text);
  if(!Array.isArray(rows)||!rows.length||!rows.every(r=>r&&typeof r==='object'&&!Array.isArray(r)))throw Error('Enter an array of objects.');
  const keys=Array.from(new Set(rows.flatMap(r=>Object.keys(r))));
  const cell=v=>{
    let s=typeof v==='object'&&v?JSON.stringify(v):String(v??'');
    if(/^[\s]*[=+\-@]/.test(s)&&typeof v!=='number')s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  };
  return [keys,...rows.map(r=>keys.map(k=>Object.hasOwn(r,k)?r[k]:''))].map(r=>r.map(cell).join(',')).join('\r\n');
}
function regexMatches(input){
  const [first,...rest]=input.split(/\r?\n---\r?\n/);
  if(!rest.length)throw Error('Separate your pattern and text with a line containing ---');
  const script=`onmessage=e=>{
    try{
      const [pattern,text]=e.data, spec=pattern.match(/^\\/(.*)\\/([a-z]*)$/);
      const re=spec?new RegExp(spec[1],spec[2]):new RegExp(pattern,'g');
      const hits=[];
      for(const m of re.global?text.matchAll(re):[re.exec(text)]){
        if(!m)break;
        hits.push({index:m.index,match:m[0].slice(0,1000)});
        if(hits.length===500)break;
      }
      postMessage({hits});
    }catch(e){postMessage({error:e.message})}
  }`;
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
    const worker=new Worker(url);
    const finish=()=>{worker.terminate();URL.revokeObjectURL(url);clearTimeout(timer)};
    const timer=setTimeout(()=>{finish();reject(Error('Pattern took too long.'))},1000);
    worker.onmessage=({data})=>{finish();data.error?reject(Error(data.error)):resolve(pretty(data.hits));};
    worker.onerror=()=>{finish();reject(Error('Pattern worker unavailable.'))};
    worker.postMessage([first.trim(),rest.join('\n---\n')]);
  });
}
function detectedType(raw){
  const s=raw.trim();
  if(/^(?:Bearer\s+)?eyJ[\w-]*\.[\w-]+\.[\w-]*$/i.test(s))return 'jwt';
  if(/^-?\d{10}(?:\d{3})?$/.test(s))return 'time';
  if(/^curl\s/.test(s))return 'curl';
  if(/^H4sI/.test(s))return 'gzip';
  if(/^\d{4}-\d{2}-\d{2}/.test(s))return 'time';
  if(/^[\d.]+\/\d{1,2}$/.test(s))return 'cidr';
  if(/^https?:\/\//i.test(s))return 'urlparse';
  if(/^hxxps?(?:\[:\/\/\]|:\/\/)/i.test(s))return 'defang';
  if(/^\\u[\da-f]{4}/i.test(s))return 'unicode';
  if(/&(?:#\d+|amp|lt|gt|quot);/.test(s))return 'html';
  if(/^(?:[01]{8}\s+)+[01]{8}$/.test(s))return 'binary';
  if(/^(?:[0-9a-f]{2}\s+){2,}[0-9a-f]{2}$/i.test(s))return 'hex';
  if(/^[{\[]/.test(s)){try{JSON.parse(s);return 'json'}catch{}}
  if(/%[a-fA-F0-9]{2}/.test(s))return 'url';
  if(s.length>=8&&/^[\w+\/\s=-]+$/.test(s)){
    try{if(!/[\u0000-\u0008\ufffd]/.test(algosLib.b64Decode(s)))return 'base64'}catch{}
  }
  return null;
}
async function transform(d){
  const s=d.input,id=d.tool,k=d.key||'',m=d.mode,decode=m===1,L=algosLib;
  if(!s)return '';
  if(catalog[id].option==='key'&&!k)throw Error('Enter a test key to continue.');
  switch(id){
    case 'base64':case 'base64url':return decode?L.b64Decode(s):id==='base64'?L.b64Encode(s):L.b64UrlEncode(s);
    case 'base32':return decode?L.b32Decode(s):L.b32Encode(s);
    case 'url':return decode?decodeURIComponent(s):encodeURIComponent(s);
    case 'unicode':return decode?L.fromUnicode(s):L.toUnicode(s);
    case 'html':return decode?rawHtmlDecode(s):esc(s);
    case 'binary':return decode?L.fromBin(s):L.toBin(s);
    case 'hex':return decode?L.fromHex(s):L.toHex(s);
    case 'octal':return decode?L.fromOctal(s):L.toOctal(s);
    case 'morse':return decode?L.fromMorse(s):L.toMorse(s);
    case 'gzip':case 'deflate':return compress(s,id,decode);
    case 'caesar':return L.caesarCipher(s,Number(d.shift),decode);
    case 'vigenere':if(!/^[a-z]+$/i.test(k))throw Error('Use a letter-only key.');return L.vigenereCipher(s,k,decode);
    case 'aes':return decode?L.aesDecrypt(s,k):L.aesEncrypt(s,k);
    case 'rot47':return L.rot47(s);
    case 'atbash':return L.atbash(s);
    case 'sha1':case 'sha256':case 'sha512':return L.hash(s,id);
    case 'hmac':return L.hmacSha256(s,k);
    case 'magic':{
      const found=detectedType(s);
      if(!found)throw Error('Format not recognized. Select a tool from the library.');
      if(found==='jwt')return jwtReport(s,'');
      if(found==='time')return epochReport(s);
      return transform({...d,tool:found,mode:found==='json'?0:1});
    }
    case 'csv':return L.csv2json(s);
    case 'tsv':{
      const [head,...rows]=s.trim().split(/\r?\n/).map(r=>r.split('\t'));
      return pretty(rows.map(row=>Object.fromEntries(head.map((k,i)=>[k,row[i]||'']))));
    }
    case 'jsoncsv':return csvFromJson(s);
    case 'json':return formatJSON(s,m?'min':'pretty',d.indent);
    case 'redact':return JSON.stringify(JSON.parse(s),(key,v)=>/token|secret|password|e-?mail|phone|cookie|auth|api[_-]?key/i.test(key)?'[REDACTED]':v,4);
    case 'case':return L.stringUtils(s,['upper','lower','title'][m]);
    case 'reverse':return typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(s),v=>v.segment).reverse().join(''):L.rev(s);
    case 'clean':{const lines=s.split(/\r?\n/);return (m===0?lines.map(l=>l.trim()):m===1?lines.sort():[...new Set(lines)]).join('\n');}
    case 'cidr':return L.cidrCalc(s);
    case 'hexdump':return L.hexdump(s);
    case 'defang':return decode?L.refang(s):L.defang(s);
    case 'urlparse':return L.urlParse(s);
    case 'urls':return L.extractURLs(s);
    case 'ips':return L.extractIPs(s);
    case 'curl':return readCurl(s);
    case 'regex':return regexMatches(s);
    case 'uuid':case 'passgen':{
      const n=Number(s),password=id==='passgen',min=password?12:1,max=password?128:100;
      if(!Number.isInteger(n)||n<min||n>max)throw Error(`Choose a number from ${min} to ${max}.`);
      if(!password)return Array.from({length:n},()=>L.uuid()).join('\n');
      const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
      return Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>alphabet[b&63]).join('');
    }
    default:throw Error('Select a tool.');
  }
}

