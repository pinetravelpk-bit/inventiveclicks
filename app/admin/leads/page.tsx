import type {Metadata} from 'next';
import Link from 'next/link';
import {Download,Phone,Mail,MessageCircle} from 'lucide-react';
import Shell,{Flash} from '../Shell';
import {getLeads,SOURCES,STATUSES,statusLabel,type Source,type Status} from '../../../lib/leads';
import {ago,pkTime} from '../../../lib/admin';
import {digits} from '../../../lib/settings';
export const metadata:Metadata={title:'Leads'};
const PER=50;

export default async function Leads({searchParams}:{searchParams:Promise<{q?:string;source?:string;status?:string;page?:string;deleted?:string}>}){
  const sp=await searchParams;const all=await getLeads();
  const q=(sp.q||'').trim().toLowerCase();const source=(sp.source||'') as Source|'';const status=(sp.status||'') as Status|'';
  const list=all.filter(l=>(!source||l.source===source)&&(!status||l.status===status)&&(!q||[l.name,l.email,l.phone,l.company,l.summary,...l.fields.map(f=>f[1])].join(' ').toLowerCase().includes(q)));
  const page=Math.max(1,Number(sp.page)||1),pages=Math.max(1,Math.ceil(list.length/PER));const shown=list.slice((page-1)*PER,page*PER);
  const qs=(o:Record<string,string>)=>{const p=new URLSearchParams({...(q?{q}:{}),...(source?{source}:{}),...(status?{status}:{}),...o});for(const [k,v] of [...p])if(!v)p.delete(k);const s=p.toString();return s?`?${s}`:''};
  const counts=Object.fromEntries(STATUSES.map(st=>[st,all.filter(l=>l.status===st&&(!source||l.source===source)).length]));
  return <Shell active="leads" title={`Leads (${list.length})`} actions={<a className="btn" href={`/admin/leads/export${qs({})}`}><Download size={16}/> Export CSV</a>}>
    <Flash show={sp.deleted==='1'}>Lead deleted.</Flash>
    <div className="adm-chips"><Link href={`/admin/leads${qs({status:''})}`} className={!status?'on':''}>All</Link>{STATUSES.map(st=><Link key={st} href={`/admin/leads${qs({status:st,page:''})}`} className={status===st?'on':''}>{statusLabel[st]} ({counts[st]})</Link>)}</div>
    <form className="adm-filters" method="get">
      <input type="search" name="q" defaultValue={sp.q||''} placeholder="Search name, email, phone, details…"/>
      <select name="source" defaultValue={source}><option value="">All sources</option>{(Object.keys(SOURCES) as Source[]).map(k=><option key={k} value={k}>{SOURCES[k].label}</option>)}</select>
      {status&&<input type="hidden" name="status" value={status}/>}
      <button className="btn" type="submit">Filter</button>{(q||source)&&<Link className="btn" href={`/admin/leads${status?`?status=${status}`:''}`}>Clear</Link>}
    </form>
    {shown.length?<div className="adm-table-wrap"><table><thead><tr><th>Received</th><th>Name &amp; details</th><th>Source</th><th>Contact</th><th>Status</th></tr></thead><tbody>
      {shown.map(l=>{const wa=digits(l.whatsapp||l.phone);return <tr key={l.id}>
        <td className="muted" title={pkTime(l.at)}>{ago(l.at)}</td>
        <td><Link className="row-link" href={`/admin/leads/${l.id}`}>{l.name||'(no name)'}</Link><small>{l.summary}</small></td>
        <td><span className="badge src">{SOURCES[l.source].label}</span></td>
        <td><div className="adm-quick" style={{margin:0}}>{l.phone&&<a className="btn sm" href={`tel:${l.phone.replace(/[^\d+]/g,'')}`} title={l.phone}><Phone size={13}/></a>}{wa.length>=10&&<a className="btn sm wa" href={`https://wa.me/${wa.replace(/^0/,'92')}`} target="_blank" rel="noopener" title="WhatsApp"><MessageCircle size={13}/></a>}{l.email&&<a className="btn sm" href={`mailto:${l.email}`} title={l.email}><Mail size={13}/></a>}</div></td>
        <td><span className={`badge s-${l.status}`}>{statusLabel[l.status]}</span></td>
      </tr>})}
    </tbody></table></div>:<section className="adm-card"><p>No leads match. {all.length?'Try clearing the filters.':'Leads appear here when someone sends the contact form, careers form, website audit, AI humanizer, influencer or booking forms.'}</p></section>}
    {pages>1&&<div className="adm-filters" style={{marginTop:14}}>{page>1&&<Link className="btn" href={`/admin/leads${qs({page:String(page-1)})}`}>← Newer</Link>}<span className="muted" style={{alignSelf:'center'}}>Page {page} of {pages}</span>{page<pages&&<Link className="btn" href={`/admin/leads${qs({page:String(page+1)})}`}>Older →</Link>}</div>}
  </Shell>;
}
