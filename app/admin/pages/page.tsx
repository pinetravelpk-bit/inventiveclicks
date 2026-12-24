import type {Metadata} from 'next';
import Link from 'next/link';
import {Pencil,ExternalLink} from 'lucide-react';
import Shell from '../Shell';
import {PAGES,getSaved} from '../../../lib/blocks';
export const metadata:Metadata={title:'Home & About'};

export default async function PagesAdmin(){
  const saved=await getSaved();
  return <Shell active="pages" roles={['editor']} title="Home & About text">
    <p style={{marginBottom:14}}>Edit the text of each section. Anything you have not changed keeps the original wording, and you can always reset a page to the original.</p>
    <div className="adm-items">{PAGES.map(p=>{const keys=p.sections.flatMap(s=>s.fields.map(f=>f.key));const n=keys.filter(k=>k in saved).length;return <div className="adm-item" key={p.id} style={{gridTemplateColumns:'minmax(0,1fr) auto'}}>
      <div><h3>{p.label} {n>0&&<span className="badge edited">{n} edited</span>}</h3><p>{p.sections.length} sections · {keys.length} editable fields</p></div>
      <div className="adm-item-actions"><a className="btn sm" href={p.url} target="_blank" rel="noopener"><ExternalLink size={13}/> View</a><Link className="btn sm pri" href={`/admin/pages/${p.id}`}><Pencil size={13}/> Edit</Link></div>
    </div>})}</div>
  </Shell>;
}
