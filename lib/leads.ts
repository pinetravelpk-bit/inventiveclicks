// Unified lead inbox: every form on the site writes its own JSONL file; this module
// reads them all into one list and keeps status, notes and deletions in leads-meta.json.
import {createHash} from 'node:crypto';
import {readJson,readLines,writeJson} from './store';

export const STATUSES=['new','contacted','qualified','won','lost','spam'] as const;
export type Status=typeof STATUSES[number];
export const statusLabel:Record<Status,string>={new:'New',contacted:'Contacted',qualified:'Qualified',won:'Won',lost:'Lost',spam:'Spam'};

export const SOURCES={
  enquiry:{label:'Project enquiry',file:'enquiries.jsonl'},
  career:{label:'Career application',file:'careers.jsonl'},
  audit:{label:'Website audit',file:'leads.jsonl'},
  humanizer:{label:'AI Humanizer',file:'leads.jsonl'},
  influencer:{label:'Influencer application',file:'influencers.jsonl'},
  brand:{label:'Brand campaign',file:'brand-enquiries.jsonl'},
  booking:{label:'Talent booking',file:'bookings.jsonl'},
} as const;
export type Source=keyof typeof SOURCES;

type Raw=Record<string,unknown>&{at?:string;name?:string;email?:string;phone?:string};
type Meta={status?:Status;notes?:{at:string;text:string;by?:string}[];deleted?:boolean;updatedAt?:string;followUp?:string;assignedTo?:string};
export type Attribution={landing?:string;ref?:string;utm?:string};
export type Lead={id:string;source:Source;at:string;name:string;email:string;phone:string;whatsapp:string;company:string;summary:string;fields:[string,string][];status:Status;notes:{at:string;text:string;by?:string}[];followUp:string;assignedTo:string;src:Attribution;page:string};
export const cleanSrc=(v:unknown):Attribution=>{if(!v||typeof v!=='object')return {};const o=v as Record<string,unknown>;const c=(x:unknown,n:number)=>String(x??'').replace(/[\r\n]/g,' ').slice(0,n);return {landing:c(o.landing,200),ref:c(o.ref,300),utm:c(o.utm,60)}};
export const srcText=(a:Attribution)=>[a.utm&&`utm: ${a.utm}`,a.ref&&`from ${a.ref}`,a.landing&&`landed on ${a.landing}`].filter(Boolean).join(' · ');
export const OPEN:Status[]=['new','contacted','qualified'];
export const today=()=>new Date(Date.now()+5*36e5).toISOString().slice(0,10); // Pakistan date
export const isDue=(l:Lead)=>Boolean(l.followUp&&l.followUp<=today()&&OPEN.includes(l.status));

const s=(v:unknown)=>Array.isArray(v)?v.join(', '):v==null?'':String(v);
const idOf=(file:string,r:Raw)=>createHash('sha1').update(`${file}|${r.at}|${r.email}|${r.name}`).digest('hex').slice(0,14);

// Label + key pairs shown on the lead page, per source.
const FIELDS:Record<Source,[string,string][]>={
  enquiry:[['Company / website','company'],['Service','service'],['Timeline','timeline'],['Contact preference','contactPref'],['WhatsApp','whatsapp'],['Project details','project'],['Page','page']],
  career:[['Specialty','specialty'],['Portfolio','portfolio'],['Location','location'],['WhatsApp','whatsapp'],['Experience','experience']],
  audit:[['Website audited','website'],['Audit score','score']],
  humanizer:[],
  influencer:[['Platform','platform'],['Profile','profileUrl'],['Followers','followers'],['Niche','niche'],['Location','location'],['Other profiles','otherProfiles'],['Rate','rate'],['Message','message']],
  brand:[['Company','company'],['Website','brandWebsite'],['Budget','budget'],['Platforms','platforms'],['Niche','niche'],['Goal','goal']],
  booking:[['Talent','talent'],['Company','company'],['Booking type','bookingType'],['Event date','eventDate'],['City','city'],['Details','details']],
};
const SUMMARY:Record<Source,(r:Raw)=>string>={
  enquiry:r=>[s(r.service),s(r.project).slice(0,110)].filter(Boolean).join(' · '),
  career:r=>[s(r.specialty),s(r.location)].filter(Boolean).join(' · '),
  audit:r=>`${s(r.website)} · score ${s(r.score)}`,
  humanizer:()=>'Unlocked long rewrites',
  influencer:r=>[s(r.platform),s(r.followers),s(r.niche)].filter(Boolean).join(' · '),
  brand:r=>[s(r.company),s(r.budget),s(r.goal).slice(0,80)].filter(Boolean).join(' · '),
  booking:r=>[s(r.talent),s(r.bookingType),s(r.eventDate)].filter(Boolean).join(' · '),
};

async function rawLeads(){
  const out:{source:Source;file:string;r:Raw}[]=[];
  const files=[...new Set(Object.values(SOURCES).map(x=>x.file))];
  const data=await Promise.all(files.map(f=>readLines<Raw>(f)));
  files.forEach((file,i)=>{for(const r of data[i]){
    let source=(Object.keys(SOURCES) as Source[]).find(k=>SOURCES[k].file===file)!;
    if(file==='leads.jsonl')source=r.source==='AI Humanizer'?'humanizer':'audit';
    out.push({source,file,r});
  }});
  return out;
}

export const getMeta=()=>readJson<Record<string,Meta>>('leads-meta.json',{});

export async function getLeads({includeDeleted=false}={}):Promise<Lead[]>{
  const [raws,meta]=await Promise.all([rawLeads(),getMeta()]);
  return raws.map(({source,file,r})=>{
    const id=idOf(file,r),m=meta[id]||{};
    if(m.deleted&&!includeDeleted)return null;
    return{id,source,at:s(r.at),name:s(r.name),email:s(r.email),phone:s(r.phone),whatsapp:s(r.whatsapp),company:s(r.company||r.website||r.brandWebsite),
      summary:SUMMARY[source](r),fields:FIELDS[source].map(([l,k])=>[l,s(r[k])] as [string,string]).filter(([,v])=>v),
      status:m.status||'new',notes:m.notes||[],followUp:m.followUp||'',assignedTo:m.assignedTo||'',
      src:(r.src&&typeof r.src==='object'?r.src:{}) as Attribution,page:s(r.page||(r.src as Attribution|undefined)?.landing)};
  }).filter((x):x is Lead=>Boolean(x)).sort((a,b)=>b.at.localeCompare(a.at));
}
export async function getLead(id:string){return (await getLeads()).find(l=>l.id===id)||null}

export async function updateMeta(id:string,change:(m:Meta)=>Meta){
  const meta=await getMeta();meta[id]={...change(meta[id]||{}),updatedAt:new Date().toISOString()};await writeJson('leads-meta.json',meta);
}
