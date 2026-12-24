import type {Metadata} from 'next';
import Link from 'next/link';
import {Plus,Pencil,ExternalLink} from 'lucide-react';
import Shell,{Flash} from '../Shell';
import {getArticlesAll} from '../../../lib/cms';
export const metadata:Metadata={title:'Blog'};

export default async function BlogAdmin({searchParams}:{searchParams:Promise<{deleted?:string}>}){
  const {deleted}=await searchParams;const items=[...await getArticlesAll()].sort((a,b)=>b.published.localeCompare(a.published));
  return <Shell active="blog" roles={['editor']} title={`Blog (${items.length})`} actions={<Link className="btn pri" href="/admin/blog/new"><Plus size={16}/> New post</Link>}>
    <Flash show={deleted==='1'}>Post deleted.</Flash>
    {items.length?<div className="adm-table-wrap"><table><thead><tr><th>Published</th><th>Title</th><th>Category</th><th>Status</th><th></th></tr></thead><tbody>
      {items.map(a=><tr key={a.slug}><td className="muted">{a.published}</td><td><Link className="row-link" href={`/admin/blog/${a.slug}`}>{a.title}</Link><small>{a.summary}</small></td><td>{a.category}</td>
        <td>{a.draft?<span className="badge s-spam">Draft</span>:<span className="badge s-won">Published</span>}</td>
        <td><div className="adm-quick" style={{margin:0}}><Link className="btn sm" href={`/admin/blog/${a.slug}`}><Pencil size={13}/> Edit</Link>{!a.draft&&<a className="btn sm" href={`/blog/${a.slug}`} target="_blank" rel="noopener"><ExternalLink size={13}/></a>}</div></td></tr>)}
    </tbody></table></div>:<section className="adm-card"><p>No posts yet.</p></section>}
  </Shell>;
}
