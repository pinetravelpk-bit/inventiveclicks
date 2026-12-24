// Admin login: one admin account. The password is ADMIN_PASSWORD from the server
// environment until it is changed in /admin/settings (then a scrypt hash is stored).
// Sessions are HMAC-signed, httpOnly, SameSite=Strict cookies valid for 7 days.
import {createHmac,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {readJson,writeJson} from './store';

export const COOKIE='ic_admin';
const TTL=7*864e5;
type AuthFile={hash?:string;salt?:string;changedAt?:string};

const secret=()=>process.env.ADMIN_SESSION_SECRET||createHmac('sha256','ic-admin-session').update(process.env.ADMIN_PASSWORD||'unset').digest('hex');
const sign=(v:string)=>createHmac('sha256',secret()).update(v).digest('base64url');
const same=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};

export const adminEnabled=async()=>Boolean((await readJson<AuthFile>('admin-auth.json',{})).hash||(process.env.ADMIN_PASSWORD||'').length>=12);

export async function checkPassword(password:string){
  const a=await readJson<AuthFile>('admin-auth.json',{});
  if(a.hash&&a.salt)return same(scryptSync(password,a.salt,64).toString('hex'),a.hash);
  const env=process.env.ADMIN_PASSWORD||'';return env.length>=12&&same(password,env);
}
export async function setPassword(password:string){
  const salt=randomBytes(16).toString('hex');
  await writeJson('admin-auth.json',{hash:scryptSync(password,salt,64).toString('hex'),salt,changedAt:new Date().toISOString()});
}

// Token: "<expiry>.<passwordStamp>.<sig>" so changing the password signs everyone out.
async function stamp(){const a=await readJson<AuthFile>('admin-auth.json',{});return sign('v1:'+(a.hash||process.env.ADMIN_PASSWORD||'')).slice(0,12)}
export async function createSession(){
  const exp=String(Date.now()+TTL),st=await stamp(),v=`${exp}.${st}`;
  (await cookies()).set(COOKIE,`${v}.${sign(v)}`,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:TTL/1000});
}
export async function destroySession(){(await cookies()).delete(COOKIE)}
export async function isAdmin(){
  const raw=(await cookies()).get(COOKIE)?.value||'';const [exp,st,sig]=raw.split('.');
  if(!exp||!st||!sig||Number(exp)<Date.now())return false;
  return same(sig,sign(`${exp}.${st}`))&&same(st,await stamp());
}
// For admin pages and server actions.
export async function requireAdmin(){if(!(await isAdmin()))redirect('/admin/login')}

// Login throttling: 8 failed tries per IP per 15 minutes.
const fails=new Map<string,{at:number;n:number}>();
export function loginBlocked(ip:string){const f=fails.get(ip);return Boolean(f&&Date.now()-f.at<15*6e4&&f.n>=8)}
export function loginFailed(ip:string){const f=fails.get(ip);const fresh=!f||Date.now()-f.at>15*6e4;fails.set(ip,{at:fresh?Date.now():f!.at,n:fresh?1:f!.n+1})}
export function loginOk(ip:string){fails.delete(ip)}
