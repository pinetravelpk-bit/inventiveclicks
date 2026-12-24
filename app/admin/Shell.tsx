import Link from 'next/link';
import {LayoutDashboard,Inbox,Settings,Briefcase,Newspaper,Search,LogOut,ExternalLink} from 'lucide-react';
import {requireAdmin} from '../../lib/auth';
import {getLeads} from '../../lib/leads';
import {logout} from './actions';

const NAV=[['','Dashboard',LayoutDashboard],['leads','Leads',Inbox],['portfolio','Portfolio',Briefcase],['blog','Blog',Newspaper],['seo','SEO',Search],['settings','Settings',Settings]] as const;

// Wraps every signed-in admin page: checks the session, then draws the sidebar.
export default async function Shell({active,title,actions,children}:{active:string;title:string;actions?:React.ReactNode;children:React.ReactNode}){
  await requireAdmin();
  const fresh=(await getLeads()).filter(l=>l.status==='new').length;
  return <div className="adm-app">
    <aside className="adm-side">
      <Link href="/admin" className="adm-brand"><img src="/logo.png" alt="" width={34} height={34}/><span>Inventive Clicks<small>Admin</small></span></Link>
      <nav>{NAV.map(([k,l,Icon])=><Link key={k} href={`/admin${k?'/'+k:''}`} className={active===k?'on':''}><Icon size={18}/><span>{l}</span>{k==='leads'&&fresh>0&&<b>{fresh}</b>}</Link>)}</nav>
      <div className="adm-side-foot">
        <a href="/" target="_blank" rel="noopener"><ExternalLink size={16}/> View website</a>
        <form action={logout}><button type="submit"><LogOut size={16}/> Sign out</button></form>
      </div>
    </aside>
    <main className="adm-main">
      <header className="adm-top"><h1>{title}</h1>{actions&&<div className="adm-top-actions">{actions}</div>}</header>
      {children}
    </main>
  </div>;
}

export function Flash({show,children,tone='ok'}:{show:boolean;children:React.ReactNode;tone?:'ok'|'err'}){return show?<p className={`adm-flash ${tone}`} role="status">{children}</p>:null}
