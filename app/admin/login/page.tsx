import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {adminEnabled,isAdmin} from '../../../lib/auth';
import {login} from '../actions';
export const metadata:Metadata={title:'Sign in'};

const MSG:Record<string,[string,'ok'|'err']>={wrong:['That email or password is not right.','err'],blocked:['Too many attempts. Please wait 15 minutes and try again.','err'],out:['You have signed out.','ok']};

export default async function Login({searchParams}:{searchParams:Promise<{e?:string;next?:string}>}){
  if(await isAdmin())redirect('/admin');
  const {e,next}=await searchParams;const m=e?MSG[e]:undefined;
  if(!(await adminEnabled()))return <div className="adm-login"><form><h1>Admin is not set up</h1><p>Set ADMIN_PASSWORD (12 characters or more) in the server environment, then restart the website.</p></form></div>;
  return <div className="adm-login">
    <form action={login}>
      <a className="adm-brand" href="/"><img src="/logo.png" alt="" width={40} height={40}/><span>Inventive Clicks<small>Admin</small></span></a>
      <h1 style={{fontSize:20,textAlign:'center'}}>Sign in to your dashboard</h1>
      {m&&<p className={`adm-flash ${m[1]}`}>{m[0]}</p>}
      <input type="hidden" name="next" value={next||''}/>
      <label>Email or username<input type="text" name="username" required autoComplete="username" defaultValue="admin" autoCapitalize="none" spellCheck={false}/></label>
      <label>Password<input type="password" name="password" required autoComplete="current-password" autoFocus/></label>
      <button className="btn pri" type="submit" style={{justifyContent:'center'}}>Sign in</button>
      <p className="help" style={{textAlign:'center'}}>Team members sign in with their email address.</p>
    </form>
  </div>;
}
