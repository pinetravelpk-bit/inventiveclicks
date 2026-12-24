// Saves project enquiries (contact page) and career applications (careers page).
import {appendLine} from '../../../lib/store';
import {cleanSrc,srcText} from '../../../lib/leads';
import {notifyLead} from '../../../lib/notify';
export const dynamic='force-dynamic';
export const runtime='nodejs';

const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const tries=new Map<string,{day:string;n:number}>();
const str=(v:unknown,max:number)=>String(v??'').trim().slice(0,max);
const line=(v:unknown,max:number)=>str(v,max).replace(/\s+/g,' ');
const tel=(v:unknown)=>line(v,25).replace(/[^\d+()\s-]/g,'');

export async function POST(req:Request){
  let b:Record<string,unknown>;
  try{b=await req.json()}catch{return json({error:'Invalid request.'},400)}
  if(b.website)return json({ok:true}); // honeypot: hidden field only bots fill in
  const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||'unknown';
  const day=new Date().toISOString().slice(0,10);const t=tries.get(ip);const n=t&&t.day===day?t.n:0;
  if(n>=15)return json({error:'Too many submissions today. Please contact us on WhatsApp instead.'},429);
  tries.set(ip,{day,n:n+1});

  const career=b.type==='career';
  const name=line(b.name,120),email=line(b.email,254).toLowerCase(),phone=tel(b.phone),whatsapp=tel(b.whatsapp);
  if(name.length<2)return json({error:'Please enter your name.'},400);
  if(!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email))return json({error:'Please enter a valid email address.'},400);
  if(phone&&phone.replace(/\D/g,'').length<7)return json({error:'Please enter a valid phone number with country code.'},400);
  const src=cleanSrc(b.src);const who:[string,string][]=[['Name',name],['Email',email],['Phone',phone],['WhatsApp',whatsapp]];
  const base={at:new Date().toISOString(),name,email,phone,whatsapp,page:line(b.page,120),src,ip,userAgent:(req.headers.get('user-agent')||'').slice(0,200)};

  if(career){
    const experience=str(b.experience,4000);
    if(experience.length<10)return json({error:'Please tell us a little about your experience.'},400);
    await appendLine('careers.jsonl',{...base,specialty:line(b.specialty,80),portfolio:line(b.portfolio,300),location:line(b.location,120),experience});
    notifyLead('Career application',[...who,['Specialty',line(b.specialty,80)],['Portfolio',line(b.portfolio,300)],['Experience',experience],['Came from',srcText(src)]]);
  }else{
    const project=str(b.project,4000);
    if(project.length<10)return json({error:'Please tell us a little about your project.'},400);
    await appendLine('enquiries.jsonl',{...base,contactPref:line(b.contactPref,30),company:line(b.company,200),service:line(b.service,120),timeline:line(b.timeline,60),project});
    notifyLead('Project enquiry',[...who,['Company',line(b.company,200)],['Service',line(b.service,120)],['Timeline',line(b.timeline,60)],['Project',project],['Came from',srcText(src)]]);
  }
  return json({ok:true});
}
