import {getReport,saveLead,validateLead} from '../../../../../lib/audit/leads';
import {cleanSrc,srcText} from '../../../../../lib/leads';
import {notifyLead} from '../../../../../lib/notify';
export const dynamic='force-dynamic';
export const runtime='nodejs';

const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const tries=new Map<string,{day:string;n:number}>();

export async function POST(req:Request){
  let body:{id?:string;name?:string;email?:string;phone?:string;src?:unknown};
  try{body=await req.json()}catch{return json({error:'Invalid request.'},400)}
  const ip=req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||'unknown';
  const day=new Date().toISOString().slice(0,10);const t=tries.get(ip);const n=t&&t.day===day?t.n:0;
  if(n>=40) return json({error:'Too many requests today. Please try again tomorrow.'},429);
  tries.set(ip,{day,n:n+1});

  const report=getReport(String(body.id||''));
  if(!report) return json({error:'This audit has expired. Please run it again.'},410);
  const lead=validateLead(body);
  if('error' in lead) return json({error:lead.error},400);
  const src=cleanSrc(body.src);
  await saveLead({at:new Date().toISOString(),...lead,website:report.finalUrl,score:report.score,src,ip,userAgent:(req.headers.get('user-agent')||'').slice(0,200)});
  notifyLead('Website audit',[['Name',lead.name],['Email',lead.email],['Phone',lead.phone],['Website audited',report.finalUrl],['Score',String(report.score)],['Came from',srcText(src)]]);
  return json(report);
}
