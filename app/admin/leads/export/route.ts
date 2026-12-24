// CSV download of the lead list (same filters as /admin/leads).
import {currentUser,can,logActivity} from '../../../../lib/auth';
import {getLeads,SOURCES,statusLabel} from '../../../../lib/leads';
import {csvResponse,pkTime} from '../../../../lib/admin';
export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function GET(req:Request){
  const me=await currentUser();if(!me||!can(me,'sales'))return new Response('Not found',{status:404});
  const u=new URL(req.url),q=(u.searchParams.get('q')||'').toLowerCase(),source=u.searchParams.get('source')||'',status=u.searchParams.get('status')||'';
  const list=(await getLeads()).filter(l=>(!source||l.source===source)&&(!status||l.status===status)&&(!q||[l.name,l.email,l.phone,l.summary].join(' ').toLowerCase().includes(q)));
  await logActivity(me,'Exported leads to CSV',`${list.length} leads`);
  return csvResponse('inventive-clicks-leads',['Received (PKT)','Source','Status','Name','Email','Phone','WhatsApp','Company / website','Summary','Details','Notes'],
    list.map(l=>[pkTime(l.at),SOURCES[l.source].label,statusLabel[l.status],l.name,l.email,l.phone,l.whatsapp,l.company,l.summary,l.fields.map(([k,v])=>`${k}: ${v}`).join(' | '),l.notes.map(n=>n.text).join(' | ')]));
}
