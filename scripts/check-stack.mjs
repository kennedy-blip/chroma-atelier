import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const forbidden = new Set(['.ts','.tsx']);
const failures=[];
async function walk(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    if(entry.name==='node_modules'||entry.name==='.git'||entry.name==='.svelte-kit')continue;
    const path=join(dir,entry.name);
    if(entry.isDirectory())await walk(path);
    else if(forbidden.has(path.slice(path.lastIndexOf('.'))))failures.push(path);
    else if(entry.name==='tsconfig.json')failures.push(path);
    else if(entry.name.endsWith('.svelte')&& (await readFile(path,'utf8')).includes('lang="ts"'))failures.push(path+' (lang=ts)');
  }
}
await walk('.');
if(failures.length){console.error('TypeScript files/configuration are forbidden:',failures.join(', '));process.exit(1);}
console.log('Zero-TypeScript guard passed.');
