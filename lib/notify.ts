// New-lead email alerts through the business's own mailbox (SMTP), e.g. Hostinger email
// (smtp.hostinger.com, port 465) or Gmail with an app password (smtp.gmail.com, 465).
// SMTP details live in DATA_DIR/smtp.json, set in /admin/settings by an admin.
import nodemailer from 'nodemailer';
import {readJson,writeJson} from './store';

export type Smtp={host:string;port:number;secure:boolean;user:string;pass:string;from:string;to:string;enabled:boolean};
export const defaultSmtp:Smtp={host:'',port:465,secure:true,user:'',pass:'',from:'',to:'',enabled:false};
export const getSmtp=async()=>({...defaultSmtp,...await readJson<Partial<Smtp>>('smtp.json',{})});
export const saveSmtp=(s:Smtp)=>writeJson('smtp.json',s);
const ready=(s:Smtp)=>Boolean(s.host&&s.user&&s.pass&&s.to);

const esc=(v:string)=>v.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));

export async function sendMail(s:Smtp,subject:string,rows:[string,string][],link?:string){
  const t=nodemailer.createTransport({host:s.host,port:s.port,secure:s.secure,auth:{user:s.user,pass:s.pass},connectionTimeout:10000,greetingTimeout:10000});
  const html=`<div style="font:14px/1.5 Arial,sans-serif;color:#111"><h2 style="margin:0 0 12px">${esc(subject)}</h2><table cellpadding="6" style="border-collapse:collapse">${rows.filter(([,v])=>v).map(([k,v])=>`<tr><td style="color:#666;vertical-align:top;white-space:nowrap"><b>${esc(k)}</b></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table>${link?`<p><a href="${link}" style="display:inline-block;background:#6d4ce0;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open in admin</a></p>`:''}</div>`;
  await t.sendMail({from:s.from||s.user,to:s.to,subject,html,text:rows.filter(([,v])=>v).map(([k,v])=>`${k}: ${v}`).join('\n')+(link?`\n\n${link}`:'')});
}

// Fire-and-forget: a failed alert never breaks the form the visitor submitted.
export function notifyLead(source:string,rows:[string,string][]){
  void (async()=>{try{const s=await getSmtp();if(!s.enabled||!ready(s))return;
    const name=rows.find(([k])=>k==='Name')?.[1]||'Someone';
    await sendMail(s,`New lead: ${name} (${source})`,rows,'https://inventiveclicks.com/admin/leads');
  }catch(e){console.error('lead alert failed',(e as Error).message)}})();
}
