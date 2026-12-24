import type {Metadata} from 'next';
import {UserPlus,Trash2} from 'lucide-react';
import Shell,{Flash} from '../Shell';
import Confirm from '../Confirm';
import {getUsers,ROLES,ROLE_HELP,type Role} from '../../../lib/auth';
import {ago} from '../../../lib/admin';
import {saveUser,deleteUser} from '../actions';
export const metadata:Metadata={title:'Team'};

const ERR:Record<string,string>={fields:'Please enter a name, a valid email and a role.',email:'Another team member already uses that email.',short:'Passwords need at least 12 characters.'};
const RoleSelect=({v}:{v:Role})=><select name="role" defaultValue={v}>{(Object.keys(ROLES) as Role[]).map(r=><option key={r} value={r}>{ROLES[r]}</option>)}</select>;

export default async function Team({searchParams}:{searchParams:Promise<{saved?:string;deleted?:string;e?:string}>}){
  const sp=await searchParams;const users=await getUsers();
  return <Shell active="users" title={`Team (${users.length+1})`}>
    <Flash show={sp.saved==='1'}>Team member saved.</Flash><Flash show={sp.deleted==='1'}>Team member removed.</Flash><Flash show={Boolean(sp.e&&ERR[sp.e])} tone="err">{sp.e?ERR[sp.e]:''}</Flash>
    <section className="adm-card"><h2>Roles</h2>
      <dl className="adm-dl" style={{marginTop:10}}>{(Object.keys(ROLES) as Role[]).map(r=><div key={r} style={{display:'contents'}}><dt>{ROLES[r]}</dt><dd>{ROLE_HELP[r]}</dd></div>)}</dl>
    </section>
    <section className="adm-card"><h2>Members</h2><p>Each person signs in at /admin with their email and their own password. Disable someone to block their access straight away.</p>
      <div className="adm-items">
        <div className="adm-item" style={{gridTemplateColumns:'minmax(0,1fr) auto'}}><div><h3>Owner <span className="badge s-won">Admin</span></h3><p>Username “admin” · password from My account</p></div></div>
        {users.map(u=><details key={u.id} className="adm-item" style={{display:'block'}}>
          <summary style={{cursor:'pointer',display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}><strong>{u.name}</strong><span className="muted">{u.email}</span><span className="badge src">{ROLES[u.role]}</span>{!u.active&&<span className="badge s-lost">Disabled</span>}<small className="muted">{u.lastLogin?`last sign-in ${ago(u.lastLogin)}`:'never signed in'}</small></summary>
          <form action={saveUser} className="adm-form" style={{marginTop:14}}>
            <input type="hidden" name="id" value={u.id}/>
            <div className="row3"><label>Name<input name="name" required defaultValue={u.name}/></label><label>Email<input type="email" name="email" required defaultValue={u.email}/></label><label>Role<RoleSelect v={u.role}/></label></div>
            <div className="row2"><label>New password <small>Leave empty to keep the current one</small><input type="password" name="password" minLength={12} autoComplete="new-password"/></label><label className="check" style={{alignSelf:'end'}}><input type="checkbox" name="active" defaultChecked={u.active}/> Can sign in</label></div>
            <div className="adm-quick"><button className="btn pri" type="submit">Save</button></div>
          </form>
          <form action={deleteUser} style={{marginTop:8}}><input type="hidden" name="id" value={u.id}/><Confirm message={`Remove ${u.name} from the team?`}><Trash2 size={14}/> Remove</Confirm></form>
        </details>)}
      </div>
    </section>
    <section className="adm-card"><h2><UserPlus size={17} style={{verticalAlign:'-3px'}}/> Add a team member</h2><p>Share the password with them privately; they can change it under My account.</p>
      <form key={users.length} action={saveUser} className="adm-form">
        <div className="row3"><label>Name<input name="name" required placeholder="Ali Khan"/></label><label>Email<input type="email" name="email" required placeholder="ali@inventiveclicks.com"/></label><label>Role<RoleSelect v="sales"/></label></div>
        <label style={{maxWidth:420}}>Password <small>At least 12 characters</small><input type="password" name="password" required minLength={12} autoComplete="new-password"/></label>
        <div className="adm-quick"><button className="btn pri" type="submit">Add member</button></div>
      </form>
    </section>
  </Shell>;
}
