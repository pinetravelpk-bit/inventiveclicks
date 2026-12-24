import type {Metadata} from 'next';
import Link from 'next/link';
import Shell from '../Shell';
import {readLines} from '../../../lib/store';
import {pkTime,ago} from '../../../lib/admin';
export const metadata:Metadata={title:'Activity log'};

type Entry={at:string;user:string;role:string;action:string;target:string;ip:string};
const PER=100;

export default async function Activity({searchParams}:{searchParams:Promise<{who?:string;page?:string}>}){
  const sp=await searchParams;const all=(await readLines<Entry>('activity.jsonl')).reverse();
  const people=[...new Set(all.map(e=>e.user))];const list=sp.who?all.filter(e=>e.user===sp.who):all;
  const page=Math.max(1,Number(sp.page)||1),pages=Math.max(1,Math.ceil(list.length/PER));const shown=list.slice((page-1)*PER,page*PER);
  const q=(o:Record<string,string>)=>{const p=new URLSearchParams({...(sp.who?{who:sp.who}:{}),...o});for(const [k,v] of [...p])if(!v)p.delete(k);const s=p.toString();return s?`?${s}`:''};
  return <Shell active="activity" title="Activity log">
    <p style={{marginBottom:14}}>Every sign-in and every change made in the admin, newest first. Times are Pakistan time.</p>
    <div className="adm-chips"><Link href="/admin/activity" className={!sp.who?'on':''}>Everyone</Link>{people.map(p=><Link key={p} href={`/admin/activity${q({who:p,page:''})}`} className={sp.who===p?'on':''}>{p}</Link>)}</div>
    {shown.length?<div className="adm-table-wrap"><table><thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead><tbody>
      {shown.map((e,i)=><tr key={i}><td className="muted" title={pkTime(e.at)}>{ago(e.at)}<small>{pkTime(e.at)}</small></td><td>{e.user}<small>{e.role}</small></td><td>{e.action}</td><td className="muted">{e.target}</td></tr>)}
    </tbody></table></div>:<section className="adm-card"><p>Nothing recorded yet.</p></section>}
    {pages>1&&<div className="adm-filters" style={{marginTop:14}}>{page>1&&<Link className="btn" href={`/admin/activity${q({page:String(page-1)})}`}>← Newer</Link>}<span className="muted" style={{alignSelf:'center'}}>Page {page} of {pages}</span>{page<pages&&<Link className="btn" href={`/admin/activity${q({page:String(page+1)})}`}>Older →</Link>}</div>}
  </Shell>;
}
