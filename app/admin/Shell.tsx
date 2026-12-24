import Link from 'next/link';
import {LayoutDashboard,Inbox,Settings,Briefcase,Newspaper,Search,LogOut,ExternalLink,BarChart3,Users,History,Wrench,UserCircle,FileText,Layers} from 'lucide-react';
import {requireRole,ROLES,type Role,type Session} from '../../lib/auth';
import {getLeads,isDue} from '../../lib/leads';
import {logout} from './actions';

type Item=[string,string,typeof Inbox,Role[]];
const GROUPS:[string,Item[]][]=[
  ['',[['','Dashboard',LayoutDashboard,['editor','sales']],['leads','Leads',Inbox,['sales']],['analytics','Analytics',BarChart3,['editor']]]],
  ['Content',[['pages','Home & About',FileText,['editor']],['services','Services & platforms',Layers,['editor']],['portfolio','Portfolio',Briefcase,['editor']],['blog','Blog',Newspaper,['editor']],['seo','SEO',Search,['editor']]]],
  ['Admin',[['settings','Settings',Settings,[]],['users','Team',Users,[]],['activity','Activity log',History,[]],['system','Backups & redirects',Wrench,[]]]],
];
const allowed=(u:Session,roles:Role[])=>u.role==='admin'||roles.includes(u.role);

// Wraps every signed-in admin page: checks the role, then draws the sidebar.
export default async function Shell({active,title,actions,roles=[],children}:{active:string;title:string;actions?:React.ReactNode;roles?:Role[];children:React.ReactNode}){
  const u=await requireRole(...roles);
  const leads=allowed(u,['sales'])?await getLeads():[];
  const fresh=leads.filter(l=>l.status==='new').length,due=leads.filter(isDue).length;
  return <div className="adm-app">
    <aside className="adm-side">
      <Link href="/admin" className="adm-brand"><img src="/logo.png" alt="" width={34} height={34}/><span>Inventive Clicks<small>Admin</small></span></Link>
      <nav>{GROUPS.map(([g,items])=>{const vis=items.filter(([,,,r])=>allowed(u,r));if(!vis.length)return null;return <div key={g||'main'} className="adm-navgroup">{g&&<span className="adm-navlabel">{g}</span>}
        {vis.map(([k,l,Icon])=><Link key={k} href={`/admin${k?'/'+k:''}`} className={active===k?'on':''}><Icon size={18}/><span>{l}</span>{k==='leads'&&(fresh>0||due>0)&&<b title={`${fresh} new, ${due} follow-ups due`}>{fresh+due}</b>}</Link>)}</div>})}</nav>
      <div className="adm-side-foot">
        <Link href="/admin/account" className={active==='account'?'on':''}><UserCircle size={16}/> {u.name} <small className="muted">· {ROLES[u.role]}</small></Link>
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
