// First-party, cookie-free website analytics stored in DATA_DIR/analytics/YYYY-MM-DD.json.
// No IP address is stored: a visitor is a salted hash that changes every day, and past
// days keep only the count. Hits are buffered in memory and written every 20 seconds.
import {createHash,randomBytes} from 'node:crypto';
import {mkdir,readFile,rename,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {DATA_DIR} from './store';

const DIR=path.join(DATA_DIR,'analytics');
type Counts=Record<string,number>;
export type Day={date:string;views:number;visitors:number;v?:Record<string,1>;salt?:string;pages:Counts;refs:Counts;countries:Counts;devices:Counts;sources:Counts};
const empty=(date:string):Day=>({date,views:0,visitors:0,v:{},salt:randomBytes(16).toString('hex'),pages:{},refs:{},countries:{},devices:{},sources:{}});
export const pkDate=(t=Date.now())=>new Date(t+5*36e5).toISOString().slice(0,10);

async function load(date:string):Promise<Day|null>{try{return JSON.parse(await readFile(path.join(DIR,`${date}.json`),'utf8'))}catch{return null}}
async function save(d:Day){await mkdir(DIR,{recursive:true});const f=path.join(DIR,`${d.date}.json`),tmp=`${f}.${process.pid}.tmp`;await writeFile(tmp,JSON.stringify(d));await rename(tmp,f)}

let cur:Day|null=null,dirty=false,timer:NodeJS.Timeout|null=null;
async function day(){
  const date=pkDate();
  if(cur&&cur.date===date)return cur;
  if(cur){await flush();await compact(cur)}
  cur=(await load(date))||empty(date);if(!cur.v)cur.v={};if(!cur.salt)cur.salt=randomBytes(16).toString('hex');
  return cur;
}
// A finished day keeps only counts: the visitor hashes and salt are deleted.
async function compact(d:Day){d.visitors=Object.keys(d.v||{}).length||d.visitors;delete d.v;delete d.salt;await save(d)}
async function flush(){if(cur&&dirty){dirty=false;cur.visitors=Object.keys(cur.v||{}).length;await save(cur)}}

const BOT=/bot|crawl|spider|slurp|preview|monitor|headless|lighthouse|pagespeed|curl|wget|python|go-http|axios|node-fetch|facebookexternalhit|whatsapp|telegram/i;
const inc=(o:Counts,k:string)=>{if(k)o[k]=(o[k]||0)+1};
const device=(ua:string)=>/ipad|tablet/i.test(ua)?'Tablet':/mobi|android|iphone/i.test(ua)?'Mobile':'Desktop';
function refHost(ref:string){try{const h=new URL(ref).hostname.replace(/^www\./,'');return /inventiveclicks\.com$/.test(h)?'':h}catch{return ''}}

export async function recordHit(h:{path:string;ref:string;source:string;ip:string;ua:string;country:string}){
  if(!h.path.startsWith('/')||h.path.startsWith('/admin')||h.path.startsWith('/api')||BOT.test(h.ua)||!h.ua)return;
  const d=await day();
  const vid=createHash('sha256').update(d.salt+h.ip+h.ua).digest('hex').slice(0,12);
  d.views++;d.v![vid]=1;inc(d.pages,h.path.split('?')[0].slice(0,120));inc(d.devices,device(h.ua));inc(d.countries,h.country.slice(0,2).toUpperCase());
  const host=refHost(h.ref);if(host)inc(d.refs,host);if(h.source)inc(d.sources,h.source.slice(0,40).toLowerCase());
  dirty=true;if(!timer){timer=setInterval(()=>{void flush()},20000);timer.unref?.()}
}

export async function getRange(days:number):Promise<Day[]>{
  await flush();
  const out:Day[]=[];
  for(let i=days-1;i>=0;i--){const date=pkDate(Date.now()-i*864e5);const d=date===cur?.date?cur:await load(date);
    out.push(d?{...d,visitors:d.v?Object.keys(d.v).length:d.visitors,v:undefined,salt:undefined}:{...empty(date),v:undefined,salt:undefined})}
  return out;
}
export const sumCounts=(days:Day[],key:'pages'|'refs'|'countries'|'devices'|'sources')=>{const t:Counts={};for(const d of days)for(const [k,n] of Object.entries(d[key]))t[k]=(t[k]||0)+n;return Object.entries(t).sort((a,b)=>b[1]-a[1])};
export async function analyticsDays(){try{return (await readdir(DIR)).filter(f=>/^\d{4}-\d{2}-\d{2}\.json$/.test(f)).length}catch{return 0}}
