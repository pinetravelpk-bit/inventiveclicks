// Applies the redirects set in /admin/system (DATA_DIR/redirects.json). The file is
// re-read at most every 5 seconds, so a new redirect works almost straight away.
import {NextResponse,type NextRequest} from 'next/server';
import {readFile,stat} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';

const DIR=process.env.DATA_DIR||(existsSync('/var/lib/inventiveclicks')?'/var/lib/inventiveclicks':path.join(process.cwd(),'.data'));
const FILE=path.join(DIR,'redirects.json');
let map=new Map<string,{to:string;code:number}>(),checked=0,mtime=0;

async function load(){
  if(Date.now()-checked<5000)return map;checked=Date.now();
  try{const s=await stat(FILE);if(s.mtimeMs!==mtime){mtime=s.mtimeMs;const list=JSON.parse(await readFile(FILE,'utf8')) as {from:string;to:string;code:number}[];map=new Map(list.map(r=>[r.from,{to:r.to,code:r.code===302?302:301}]))}}
  catch{map=new Map();mtime=0}
  return map;
}

export async function middleware(req:NextRequest){
  const m=await load();if(!m.size)return NextResponse.next();
  const key=(req.nextUrl.pathname.replace(/\/+$/,'')||'/').toLowerCase();const hit=m.get(key);
  if(!hit)return NextResponse.next();
  const target=/^https?:\/\//i.test(hit.to)?hit.to:new URL(hit.to,req.nextUrl.origin).toString();
  return NextResponse.redirect(target,hit.code);
}
export const config={runtime:'nodejs',matcher:['/((?!_next/|api/|admin|uploads/|favicon|.*\\.(?:png|jpe?g|webp|gif|svg|ico|css|js|txt|xml|mp4|woff2?)$).*)']};
