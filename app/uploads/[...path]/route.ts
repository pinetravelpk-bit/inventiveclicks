// Serves images uploaded in the admin (stored in DATA_DIR/uploads, outside the build).
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {UPLOAD_DIR} from '../../../lib/store';
export const dynamic='force-dynamic';
export const runtime='nodejs';

const TYPES:Record<string,string>={'.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.avif':'image/avif'};

export async function GET(_req:Request,{params}:{params:Promise<{path:string[]}>}){
  const parts=(await params).path;
  if(!parts.length||parts.some(p=>!/^[a-z0-9][a-z0-9._-]*$/i.test(p)||p.includes('..')))return new Response('Not found',{status:404});
  const file=path.join(UPLOAD_DIR,...parts);const type=TYPES[path.extname(file).toLowerCase()];
  if(!type||!file.startsWith(UPLOAD_DIR+path.sep))return new Response('Not found',{status:404});
  try{const data=await readFile(file);return new Response(new Uint8Array(data),{headers:{'Content-Type':type,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}})}
  catch{return new Response('Not found',{status:404})}
}
