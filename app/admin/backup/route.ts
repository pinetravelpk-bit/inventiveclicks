// One-click backup: every content, settings, lead and analytics file in DATA_DIR as one
// gzipped JSON download. Password hashes and the SMTP password are left out on purpose.
import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {currentUser,logActivity} from '../../../lib/auth';
import {DATA_DIR} from '../../../lib/store';
export const dynamic='force-dynamic';
export const runtime='nodejs';

const SKIP=new Set(['admin-auth.json','smtp.json','users.json']);

export async function GET(){
  const u=await currentUser();if(!u||u.role!=='admin')return new Response('Not found',{status:404});
  const files:Record<string,string>={};
  async function walk(dir:string,prefix:string){
    for(const e of await readdir(dir,{withFileTypes:true}).catch(()=>[])){
      if(e.isDirectory()){if(e.name==='analytics')await walk(path.join(dir,e.name),`${prefix}${e.name}/`);continue}
      if(!/\.(json|jsonl)$/.test(e.name)||SKIP.has(e.name)||e.name.endsWith('.tmp'))continue;
      files[prefix+e.name]=await readFile(path.join(dir,e.name),'utf8');
    }
  }
  await walk(DATA_DIR,'');
  await logActivity(u,'Downloaded a backup',`${Object.keys(files).length} files`);
  const body=gzipSync(JSON.stringify({site:'inventiveclicks.com',createdAt:new Date().toISOString(),note:'Uploaded images are in DATA_DIR/uploads and are not included.',files}));
  return new Response(new Uint8Array(body),{headers:{'Content-Type':'application/gzip','Content-Disposition':`attachment; filename="inventiveclicks-backup-${new Date().toISOString().slice(0,10)}.json.gz"`,'Cache-Control':'no-store'}});
}
