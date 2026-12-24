// Saves a humanizer lead (name, email, phone) and returns a 30-day unlock token.
import {saveLead,validateLead} from '../../../../../lib/audit/leads';
import {clientIp,issueToken} from '../../../../../lib/humanizer';
import {cleanSrc,srcText} from '../../../../../lib/leads';
import {notifyLead} from '../../../../../lib/notify';
export const dynamic='force-dynamic';
export const runtime='nodejs';

const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const tries=new Map<string,{day:string;n:number}>();

export async function POST(req:Request){
  let body:{name?:string;email?:string;phone?:string;src?:unknown};
  try{body=await req.json()}catch{return json({error:'Invalid request.'},400)}
  const ip=clientIp(req);
  const day=new Date().toISOString().slice(0,10);const t=tries.get(ip);const n=t&&t.day===day?t.n:0;
  if(n>=20)return json({error:'Too many requests today. Please try again tomorrow.'},429);
  tries.set(ip,{day,n:n+1});
  const lead=validateLead(body);
  if('error' in lead)return json({error:lead.error},400);
  const src=cleanSrc(body.src);
  await saveLead({at:new Date().toISOString(),...lead,website:'',score:0,source:'AI Humanizer',src,ip,userAgent:(req.headers.get('user-agent')||'').slice(0,200)});
  notifyLead('AI Humanizer',[['Name',lead.name],['Email',lead.email],['Phone',lead.phone],['Came from',srcText(src)]]);
  return json({token:issueToken()});
}
