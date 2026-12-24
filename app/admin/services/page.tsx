import type {Metadata} from 'next';
import Link from 'next/link';
import {Pencil,ExternalLink,EyeOff} from 'lucide-react';
import Shell from '../Shell';
import {getServiceEdits,getPlatformEdits} from '../../../lib/cms';
import {services} from '../../../lib/content';
import {platforms} from '../../../lib/platforms';
import {serviceGroups} from '../../../lib/service-groups';
export const metadata:Metadata={title:'Services & platforms'};

const Row=({href,view,name,sub,edited,hidden}:{href:string;view:string;name:string;sub:string;edited:boolean;hidden:boolean})=><tr>
  <td><Link className="row-link" href={href}>{name}</Link><small>{sub}</small></td>
  <td>{hidden?<span className="badge s-spam"><EyeOff size={11}/> Hidden</span>:edited?<span className="badge edited">Edited</span>:<span className="muted">Original</span>}</td>
  <td><div className="adm-quick" style={{margin:0,justifyContent:'flex-end'}}><a className="btn sm" href={view} target="_blank" rel="noopener"><ExternalLink size={13}/></a><Link className="btn sm" href={href}><Pencil size={13}/> Edit</Link></div></td></tr>;

export default async function ServicesAdmin(){
  const [se,pe]=await Promise.all([getServiceEdits(),getPlatformEdits()]);
  const grouped=new Set(serviceGroups.flatMap(g=>g.slugs));
  return <Shell active="services" roles={['editor']} title="Services & platforms">
    <p style={{marginBottom:14}}>Edit the headline, summary, scope, deliverables, FAQ and SEO of any service or platform page, or hide a page you no longer offer. Fields you leave unchanged keep the original text.</p>
    {[...serviceGroups.map(g=>[g.name,g.slugs] as const),['Other services',services.filter(s=>!grouped.has(s.slug)).map(s=>s.slug)] as const].filter(([,sl])=>sl.length).map(([g,slugs])=><section className="adm-card" key={g}><h2>{g}</h2>
      <div className="adm-table-wrap" style={{marginTop:10}}><table><tbody>{slugs.map(slug=>{const s=services.find(x=>x.slug===slug);if(!s)return null;return <Row key={slug} href={`/admin/services/${slug}`} view={`/services/${slug}`} name={s.name} sub={(se[slug]?.summary||s.summary).slice(0,110)} edited={Boolean(se[slug])} hidden={Boolean(se[slug]?.hidden)}/>})}</tbody></table></div>
    </section>)}
    <section className="adm-card"><h2>Platform pages</h2>
      <div className="adm-table-wrap" style={{marginTop:10}}><table><tbody>{platforms.map(p=><Row key={p.slug} href={`/admin/platforms/${p.slug}`} view={`/platforms/${p.slug}`} name={`${p.name} marketing`} sub={p.kind==='commerce'?'Marketplace & e-commerce':'Social media'} edited={Boolean(pe[p.slug])} hidden={Boolean(pe[p.slug]?.hidden)}/>)}</tbody></table></div>
    </section>
  </Shell>;
}
