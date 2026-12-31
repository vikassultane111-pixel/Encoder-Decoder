import {createHash} from 'node:crypto';
import {mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('.',import.meta.url));
const out=join(root,'dist');
const assets=['mark.svg'];
for(const folder of ['scripts','styles','fonts','vendor']){
  for(const name of (await readdir(join(root,folder))).sort())assets.push(folder+'/'+name);
}
const template=await readFile(join(root,'index.html'),'utf8');
const headers=await readFile(join(root,'_headers'),'utf8');
const digest=createHash('sha256').update(template).update(headers).update(await readFile(new URL(import.meta.url)));
const contents=new Map();
for(const path of assets){
  const bytes=await readFile(join(root,path));
  digest.update(path).update('\0').update(bytes);
  contents.set(path,bytes);
}
const release=digest.digest('hex').slice(0,20);
const folder='assets/'+release;
const html=template.replace('<html lang="en"',`<html lang="en" data-release="${release}"`)
  .replace(/(src|href)="((?:scripts|styles|fonts|vendor)\/[^"]+|mark\.svg)"/g,(_,attr,path)=>{
    if(!contents.has(path))throw Error('Missing asset '+path);
    return `${attr}="/${folder}/${path}"`;
  });
await rm(out,{recursive:true,force:true});
for(const [path,bytes] of contents){
  const target=join(out,folder,path);
  await mkdir(dirname(target),{recursive:true});
  await writeFile(target,bytes);
}
await writeFile(join(out,'index.html'),html);
await writeFile(join(out,'_headers'),headers);
await writeFile(join(out,'version.json'),JSON.stringify({release}));
console.log('DecoderX release '+release);
