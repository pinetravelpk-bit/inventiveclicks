// JSON file storage in DATA_DIR (server only). Admin-managed content and leads live here,
// outside the code, so they survive deploys.
import {existsSync} from 'node:fs';
import {mkdir,readFile,rename,writeFile,appendFile} from 'node:fs/promises';
import path from 'node:path';

const PROD_DIR='/var/lib/inventiveclicks';
export const DATA_DIR=process.env.DATA_DIR||(existsSync(PROD_DIR)?PROD_DIR:path.join(process.cwd(),'.data'));
export const UPLOAD_DIR=path.join(DATA_DIR,'uploads');

export async function readJson<T>(file:string,fallback:T):Promise<T>{
  try{return JSON.parse(await readFile(path.join(DATA_DIR,file),'utf8')) as T}catch{return fallback}
}
// Atomic write: a crash mid-write never leaves a half-written file.
export async function writeJson(file:string,data:unknown){
  await mkdir(DATA_DIR,{recursive:true});
  const target=path.join(DATA_DIR,file),tmp=`${target}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp,JSON.stringify(data,null,1));await rename(tmp,target);
}
export async function readLines<T>(file:string):Promise<T[]>{
  try{return (await readFile(path.join(DATA_DIR,file),'utf8')).split('\n').filter(Boolean).flatMap(l=>{try{return [JSON.parse(l) as T]}catch{return []}})}catch{return []}
}
export async function appendLine(file:string,record:Record<string,unknown>){
  await mkdir(DATA_DIR,{recursive:true});await appendFile(path.join(DATA_DIR,file),JSON.stringify(record)+'\n');
}
export async function saveUpload(name:string,data:Buffer){
  await mkdir(UPLOAD_DIR,{recursive:true});await writeFile(path.join(UPLOAD_DIR,name),data);return `/uploads/${name}`;
}
