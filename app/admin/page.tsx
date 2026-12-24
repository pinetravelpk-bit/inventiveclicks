import Link from 'next/link';
import {ArrowRight,CalendarClock} from 'lucide-react';
import Shell,{Flash} from './Shell';
import {getLeads,SOURCES,statusLabel,isDue,today,type Source} from '../../lib/leads';
import {getSettings} from '../../lib/settings';
import {getArticlesAll,getPortfolioAll} from '../../lib/cms';
import {getRange} from '../../lib/analytics';
import {requireRole,can} from '../../lib/auth';
import {getSmtp} from '../../lib/notify';
import {readJson} from '../../lib/store';
import {ago} from '../../lib/admin';

export default async function Dashboard({searchParams}:{searchParams:Promise<{denied?:string}>}){
  const {denied}=await searchParams;const u=await requireRole('editor','sales');
  const sales=can(u,'sales'),editor=can(u,'editor'),admin=u.role==='admin';
  const [leads,s,articles,portfolio,auth,range,smtp]=await Promise.all([sales?getLeads():[],getSettings(),getArticlesAll(),getPortfolioAll(),readJson<{hash?:string}>('admin-auth.json',{}),editor?getRange(14):[],getSmtp()]);
  const week=Date.now()-7*864e5,month=Date.now()-30*864e5,t=today();
  const due=leads.filter(isDue).sort((a,b)=>a.followUp.localeCompare(b.followUp));
  const bySource=(Object.keys(SOURCES) as Source[]).map(k=>[k,leads.filter(l=>l.source===k).length,leads.filter(l=>l.source===k&&new Date(l.at).getTime()>month).length] as const).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
  const last7=range.slice(-7),prev7=range.slice(0,7);const v7=last7.reduce((a,d)=>a+d.visitors,0),vp=prev7.reduce((a,d)=>a+d.visitors,0);
  const maxV=Math.max(1,...range.map(d=>d.views));
  const setup:[boolean,string,string][]=[
    [Boolean(s.phone&&s.whatsapp),'Phone and WhatsApp number','/admin/settings#contact'],
    [Boolean(s.email),'Business email address','/admin/settings#contact'],
    [Boolean(s.street&&s.city&&s.country),'Office address (for Google Maps and local SEO)','/admin/settings#address'],
    [s.hours.length>0,'Opening hours','/admin/settings#address'],
    [Object.values(s.social).some(Boolean),'Social media links','/admin/settings#social'],
    [smtp.enabled,'Email alerts for new leads','/admin/settings#alerts'],
    [Boolean(auth.hash),'Owner password changed from the temporary one','/admin/account'],
  ];
  return <Shell active="" roles={['editor','sales']} title={`Welcome, ${u.name}`} actions={sales?<Link className="btn pri" href="/admin/leads">Open leads <ArrowRight size={16}/></Link>:<Link className="btn pri" href="/admin/blog/new">New blog post <ArrowRight size={16}/></Link>}>
    <Flash show={denied==='1'} tone="err">Your role does not have access to that page.</Flash>
    <div className="adm-stats">
      {sales&&<><div className="adm-stat"><span>New leads</span><strong>{leads.filter(l=>l.status==='new').length}</strong><small>waiting for a reply</small></div>
      <div className="adm-stat"><span>Follow-ups due</span><strong style={{color:due.length?'var(--a-warn)':undefined}}>{due.length}</strong><small>today or overdue</small></div>
      <div className="adm-stat"><span>Leads, 7 days</span><strong>{leads.filter(l=>new Date(l.at).getTime()>week).length}</strong><small>{leads.length} all time · {leads.filter(l=>l.status==='won').length} won</small></div></>}
      {editor&&<div className="adm-stat"><span>Visitors, 7 days</span><strong>{v7.toLocaleString()}</strong><small>{vp?`${v7>=vp?'▲':'▼'} ${Math.abs(Math.round((v7-vp)/vp*100))}% vs week before`:'tracking started recently'}</small></div>}
      {editor&&!sales&&<div className="adm-stat"><span>Content</span><strong>{portfolio.length}</strong><small>projects · {articles.length} blog posts</small></div>}
    </div>
    <div className="adm-two">
      <div>
        {sales&&<section className="adm-card"><h2><CalendarClock size={17} style={{verticalAlign:'-3px'}}/> Follow-ups due</h2><p>Leads to contact today or that are overdue.</p>
          {due.length?<div className="adm-table-wrap"><table><tbody>{due.slice(0,8).map(l=><tr key={l.id}><td><span className={`badge ${l.followUp<t?'s-lost':'s-qualified'}`}>{l.followUp===t?'Today':l.followUp}</span></td><td><Link className="row-link" href={`/admin/leads/${l.id}`}>{l.name}</Link><small>{SOURCES[l.source].label}</small></td><td><span className={`badge s-${l.status}`}>{statusLabel[l.status]}</span></td></tr>)}</tbody></table></div>:<p>Nothing due. Set a follow-up date on any lead to see it here.</p>}
        </section>}
        {sales&&<section className="adm-card">
          <h2>Latest leads</h2><p>Newest first. Click a name to see everything they sent.</p>
          {leads.length?<div className="adm-table-wrap"><table><thead><tr><th>Received</th><th>Name</th><th>Source</th><th>Status</th></tr></thead><tbody>
            {leads.slice(0,8).map(l=><tr key={l.id}><td className="muted">{ago(l.at)}</td><td><Link className="row-link" href={`/admin/leads/${l.id}`}>{l.name||'(no name)'}</Link><small>{l.summary}</small></td><td><span className="badge src">{SOURCES[l.source].label}</span></td><td><span className={`badge s-${l.status}`}>{statusLabel[l.status]}</span></td></tr>)}
          </tbody></table></div>:<p>No leads yet. They appear here as soon as someone uses a form on the website.</p>}
        </section>}
        {editor&&<section className="adm-card"><h2>Traffic, last 14 days</h2><p><Link href="/admin/analytics">Open full analytics →</Link></p>
          <div className="adm-spark">{range.map(d=><span key={d.date} title={`${d.date}: ${d.views} views, ${d.visitors} visitors`} style={{height:`${Math.max(4,d.views/maxV*100)}%`}}/>)}</div>
        </section>}
      </div>
      <div>
        {sales&&<section className="adm-card"><h2>Where leads come from</h2><p>All time, with the last 30 days in brackets.</p>
          {bySource.length?<ul className="adm-check">{bySource.map(([k,n,m])=><li key={k} className="ok"><span>{n}</span><Link href={`/admin/leads?source=${k}`}>{SOURCES[k].label}</Link><small className="muted">({m})</small></li>)}</ul>:<p>Nothing yet.</p>}
        </section>}
        {editor&&<section className="adm-card"><h2>Quick actions</h2><div className="adm-quick" style={{marginTop:6}}>
          <Link className="btn" href="/admin/blog/new">New blog post</Link><Link className="btn" href="/admin/portfolio/new">Add portfolio project</Link><Link className="btn" href="/admin/seo">Edit SEO</Link></div></section>}
        {admin&&<section className="adm-card"><h2>Setup checklist</h2><p>Complete these for better local SEO and lead handling.</p>
          <ul className="adm-check">{setup.map(([ok,label,href])=><li key={label} className={ok?'ok':'no'}><span>{ok?'✓':'!'}</span><Link href={href}>{label}</Link></li>)}</ul>
        </section>}
      </div>
    </div>
  </Shell>;
}
