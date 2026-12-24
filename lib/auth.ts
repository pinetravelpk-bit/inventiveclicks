// Admin login and team accounts.
// - The owner signs in with username "admin" and ADMIN_PASSWORD (or the password changed
//   in /admin/settings, stored as a scrypt hash in DATA_DIR/admin-auth.json).
// - Team members (DATA_DIR/users.json) sign in with their email and own password.
// Sessions are HMAC-signed, httpOnly, SameSite=Strict cookies valid for 7 days. Changing a
// password or disabling a user signs that person out everywhere.
import {createHmac,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {cookies,headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {cache} from 'react';
import {readJson,writeJson,appendLine} from './store';

export const COOKIE='ic_admin';
const TTL=7*864e5;
export const ROLES={admin:'Admin',editor:'Editor',sales:'Sales'} as const;
export type Role=keyof typeof ROLES;
export const ROLE_HELP:Record<Role,string>={admin:'Everything, including team, settings, backups and redirects.',editor:'Website content: portfolio, blog, SEO, pages, services, media and analytics.',sales:'Leads, follow-ups, notes and the dashboard.'};
type AuthFile={hash?:string;salt?:string;changedAt?:string};
export type User={id:string;name:string;email:string;role:Role;hash:string;salt:string;active:boolean;createdAt:string;lastLogin?:string};
export type Session={id:string;name:string;email:string;role:Role;owner:boolean};

const secret=()=>process.env.ADMIN_SESSION_SECRET||createHmac('sha256','ic-admin-session').update(process.env.ADMIN_PASSWORD||'unset').digest('hex');
const sign=(v:string)=>createHmac('sha256',secret()).update(v).digest('base64url');
const same=(a:string,b:string)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
export const hashPassword=(password:string)=>{const salt=randomBytes(16).toString('hex');return{salt,hash:scryptSync(password,salt,64).toString('hex')}};
const verify=(password:string,salt:string,hash:string)=>same(scryptSync(password,salt,64).toString('hex'),hash);

export const getUsers=()=>readJson<User[]>('users.json',[]);
export const saveUsers=(u:User[])=>writeJson('users.json',u);
export const adminEnabled=async()=>Boolean((await readJson<AuthFile>('admin-auth.json',{})).hash||(process.env.ADMIN_PASSWORD||'').length>=12);

// Owner password (username "admin").
export async function checkOwnerPassword(password:string){
  const a=await readJson<AuthFile>('admin-auth.json',{});
  if(a.hash&&a.salt)return verify(password,a.salt,a.hash);
  const env=process.env.ADMIN_PASSWORD||'';return env.length>=12&&same(password,env);
}
export async function setOwnerPassword(password:string){await writeJson('admin-auth.json',{...hashPassword(password),changedAt:new Date().toISOString()})}

// Returns the session identity for a username/email + password, or null.
export async function authenticate(login:string,password:string):Promise<Session|null>{
  const name=login.trim().toLowerCase();
  if(name==='admin'||name==='')return (await checkOwnerPassword(password))?{id:'owner',name:'Owner',email:'admin',role:'admin',owner:true}:null;
  const users=await getUsers();const u=users.find(x=>x.email.toLowerCase()===name&&x.active);
  if(!u||!verify(password,u.salt,u.hash))return null;
  u.lastLogin=new Date().toISOString();await saveUsers(users);
  return{id:u.id,name:u.name,email:u.email,role:u.role,owner:false};
}

// The stamp ties a cookie to the current password, so a password change signs people out.
async function stampFor(id:string){
  if(id==='owner'){const a=await readJson<AuthFile>('admin-auth.json',{});return sign('owner:'+(a.hash||process.env.ADMIN_PASSWORD||'')).slice(0,12)}
  const u=(await getUsers()).find(x=>x.id===id);return u&&u.active?sign(`user:${u.id}:${u.hash}:${u.role}`).slice(0,12):'';
}
export async function createSession(id:string){
  const exp=String(Date.now()+TTL),st=await stampFor(id),v=`${exp}.${id}.${st}`;
  (await cookies()).set(COOKIE,`${v}.${sign(v)}`,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/',maxAge:TTL/1000});
}
export async function destroySession(){(await cookies()).delete(COOKIE)}

export const currentUser=cache(async():Promise<Session|null>=>{
  const raw=(await cookies()).get(COOKIE)?.value||'';const [exp,id,st,sig]=raw.split('.');
  if(!exp||!id||!st||!sig||Number(exp)<Date.now()||!same(sig,sign(`${exp}.${id}.${st}`)))return null;
  const want=await stampFor(id);if(!want||!same(st,want))return null;
  if(id==='owner')return{id,name:'Owner',email:'admin',role:'admin',owner:true};
  const u=(await getUsers()).find(x=>x.id===id);return u?{id:u.id,name:u.name,email:u.email,role:u.role,owner:false}:null;
});
export const isAdmin=async()=>Boolean(await currentUser());

// For admin pages and server actions. Pass the other roles allowed; admin is always
// allowed, and with no roles listed only admins get in.
export async function requireRole(...roles:Role[]):Promise<Session>{
  const u=await currentUser();if(!u)redirect('/admin/login');
  if(u.role!=='admin'&&!roles.includes(u.role))redirect('/admin?denied=1');
  return u;
}
export const requireAdmin=()=>requireRole();
export const can=(u:Session,...roles:Role[])=>u.role==='admin'||roles.includes(u.role);

// Activity log: who changed what, newest last in DATA_DIR/activity.jsonl.
export async function logActivity(u:Session|null,action:string,target=''){
  const h=await headers();
  await appendLine('activity.jsonl',{at:new Date().toISOString(),user:u?.name||'Unknown',userId:u?.id||'',role:u?.role||'',action,target:target.slice(0,200),ip:h.get('cf-connecting-ip')||h.get('x-real-ip')||''});
}

// Login throttling: 8 failed tries per IP per 15 minutes.
const fails=new Map<string,{at:number;n:number}>();
export function loginBlocked(ip:string){const f=fails.get(ip);return Boolean(f&&Date.now()-f.at<15*6e4&&f.n>=8)}
export function loginFailed(ip:string){const f=fails.get(ip);const fresh=!f||Date.now()-f.at>15*6e4;fails.set(ip,{at:fresh?Date.now():f!.at,n:fresh?1:f!.n+1})}
export function loginOk(ip:string){fails.delete(ip)}
