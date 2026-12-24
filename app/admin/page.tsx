import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import Shell from './Shell';
import {getLeads,SOURCES,statusLabel,type Source} from '../../lib/leads';
import {getSettings} from '../../lib/settings';
import {getArticlesAll,getPortfolioAll} from '../../lib/cms';
import {readJson} from '../../lib/store';
import {ago} from '../../lib/admin';

export default async function Dashboard(){
  const [leads,s,articles,portfolio,auth]=await Promise.all([getLeads(),getSettings(),getArticlesAll(),getPortfolioAll(),readJson<{hash?:string}>('admin-auth.json',{})]);
  const week=Date.now()-7*864e5,month=Date.now()-30*864e5;
  const newCount=leads.filter(l=>l.status==='new').length;
  const thisWeek=leads.filter(l=>new Date(l.at).getTime()>week).length;
  const won=leads.filter(l=>l.status==='won').length;
  const bySource=(Object.keys(SOURCES) as Source[]).map(k=>[k,leads.filter(l=>l.source===k).length,leads.filter(l=>l.source===k&&new Date(l.at).getTime()>month).length] as const).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
  const setup:[boolean,string,string][]=[
    [Boolean(s.phone&&s.whatsapp),'Phone and WhatsApp number','/admin/settings#contact'],
    [Boolean(s.email),'Business email address','/admin/settings#contact'],
    [Boolean(s.street&&s.city&&s.country),'Office address (for Google Maps and local SEO)','/admin/settings#address'],
    [s.hours.length>0,'Opening hours','/admin/settings#address'],
    [Object.values(s.social).some(Boolean),'Social media links','/admin/settings#social'],
    [Boolean(s.ga4||s.gtm),'Google Analytics or Tag Manager','/admin/settings#tracking'],
    [Boolean(auth.hash),'Admin password changed from the default','/admin/settings#password'],
  ];
  return <Shell active="" title="Dashboard" actions={<Link className="btn pri" href="/admin/leads">Open leads <ArrowRight size={16}/></Link>}>
    <div className="adm-stats">
      <div className="adm-stat"><span>New leads</span><strong>{newCount}</strong><small>waiting for a reply</small></div>
      <div className="adm-stat"><span>Last 7 days</span><strong>{thisWeek}</strong><small>leads received</small></div>
      <div className="adm-stat"><span>All leads</span><strong>{leads.length}</strong><small>{won} won</small></div>
      <div className="adm-stat"><span>Content</span><strong>{portfolio.length}</strong><small>portfolio projects · {articles.length} blog posts</small></div>
    </div>
    <div className="adm-two">
      <section className="adm-card">
        <h2>Latest leads</h2><p>Newest first. Click a name to see everything they sent.</p>
        {leads.length?<div className="adm-table-wrap"><table><thead><tr><th>Received</th><th>Name</th><th>Source</th><th>Status</th></tr></thead><tbody>
          {leads.slice(0,10).map(l=><tr key={l.id}><td className="muted">{ago(l.at)}</td><td><Link className="row-link" href={`/admin/leads/${l.id}`}>{l.name||'(no name)'}</Link><small>{l.summary}</small></td><td><span className="badge src">{SOURCES[l.source].label}</span></td><td><span className={`badge s-${l.status}`}>{statusLabel[l.status]}</span></td></tr>)}
        </tbody></table></div>:<p>No leads yet. They will appear here as soon as someone uses a form on the website.</p>}
      </section>
      <div>
        <section className="adm-card"><h2>Where leads come from</h2><p>All time, with the last 30 days in brackets.</p>
          {bySource.length?<ul className="adm-check">{bySource.map(([k,n,m])=><li key={k} className="ok"><span>{n}</span><Link href={`/admin/leads?source=${k}`}>{SOURCES[k].label}</Link><small className="muted">({m})</small></li>)}</ul>:<p>Nothing yet.</p>}
        </section>
        <section className="adm-card"><h2>Setup checklist</h2><p>Complete these for better local SEO and tracking.</p>
          <ul className="adm-check">{setup.map(([ok,label,href])=><li key={label} className={ok?'ok':'no'}><span>{ok?'✓':'!'}</span><Link href={href}>{label}</Link></li>)}</ul>
        </section>
      </div>
    </div>
  </Shell>;
}
