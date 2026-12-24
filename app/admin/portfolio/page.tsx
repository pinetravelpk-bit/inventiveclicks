import type {Metadata} from 'next';
import Link from 'next/link';
import {Plus,ArrowUp,ArrowDown,Pencil,EyeOff} from 'lucide-react';
import Shell,{Flash} from '../Shell';
import {getPortfolioAll,shotUrl} from '../../../lib/cms';
import {sectors} from '../../../lib/portfolio';
import {movePortfolioItem} from '../actions';
export const metadata:Metadata={title:'Portfolio'};

export default async function PortfolioAdmin({searchParams}:{searchParams:Promise<{deleted?:string}>}){
  const {deleted}=await searchParams;const items=await getPortfolioAll();
  const label=(id:string)=>sectors.find(s=>s.id===id)?.label||id;
  return <Shell active="portfolio" roles={['editor']} title={`Portfolio (${items.length})`} actions={<Link className="btn pri" href="/admin/portfolio/new"><Plus size={16}/> Add project</Link>}>
    <Flash show={deleted==='1'}>Project deleted.</Flash>
    <p style={{marginBottom:14}}>The order here is the order on the <a href="/portfolio" target="_blank">portfolio page</a>. The first four also appear on the home page.</p>
    <div className="adm-items">{items.map((p,i)=><div className="adm-item" key={p.slug}>
      <img src={shotUrl(p,'sm')} alt=""/>
      <div><h3>{p.name} {p.hidden&&<span className="badge s-spam"><EyeOff size={11}/> Hidden</span>}</h3><p>{label(p.sector)} · {p.market} · {p.platform}</p></div>
      <div className="adm-item-actions">
        <form action={movePortfolioItem}><input type="hidden" name="slug" value={p.slug}/><input type="hidden" name="dir" value="-1"/><button className="btn sm" disabled={i===0} aria-label="Move up"><ArrowUp size={14}/></button></form>
        <form action={movePortfolioItem}><input type="hidden" name="slug" value={p.slug}/><input type="hidden" name="dir" value="1"/><button className="btn sm" disabled={i===items.length-1} aria-label="Move down"><ArrowDown size={14}/></button></form>
        <Link className="btn sm" href={`/admin/portfolio/${p.slug}`}><Pencil size={14}/> Edit</Link>
      </div>
    </div>)}</div>
  </Shell>;
}
