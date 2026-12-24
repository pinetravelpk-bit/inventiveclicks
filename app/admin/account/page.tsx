import type {Metadata} from 'next';
import Shell from '../Shell';
import {requireRole,ROLES,ROLE_HELP} from '../../../lib/auth';
import {changePassword} from '../actions';
export const metadata:Metadata={title:'My account'};

const PW:Record<string,[string,'ok'|'err']>={ok:['Password changed. Other devices have been signed out.','ok'],wrong:['Your current password is not right.','err'],short:['Use at least 12 characters for the new password.','err'],mismatch:['The two new passwords do not match.','err']};

export default async function Account({searchParams}:{searchParams:Promise<{pw?:string}>}){
  const {pw}=await searchParams;const u=await requireRole('editor','sales');
  return <Shell active="account" roles={['editor','sales']} title="My account">
    <div className="adm-two">
      <section className="adm-card">
        <h2>Change password</h2><p>Use at least 12 characters. You stay signed in on this device; other devices are signed out.</p>
        {pw&&PW[pw]&&<p className={`adm-flash ${PW[pw][1]}`}>{PW[pw][0]}</p>}
        <form action={changePassword} className="adm-form" style={{maxWidth:420}}>
          <label>Current password<input type="password" name="current" required autoComplete="current-password"/></label>
          <label>New password<input type="password" name="next" required minLength={12} autoComplete="new-password"/></label>
          <label>Repeat new password<input type="password" name="again" required minLength={12} autoComplete="new-password"/></label>
          <button className="btn pri" type="submit">Change password</button>
        </form>
      </section>
      <section className="adm-card"><h2>{u.name}</h2><p>{u.owner?'Owner account · signs in with the username "admin"':u.email}</p>
        <dl className="adm-dl" style={{marginTop:12}}><dt>Role</dt><dd>{ROLES[u.role]}</dd><dt>Can manage</dt><dd>{ROLE_HELP[u.role]}</dd></dl>
      </section>
    </div>
  </Shell>;
}
