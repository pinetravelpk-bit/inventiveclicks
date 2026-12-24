'use server';
// Every admin change goes through these server actions. Each one checks the signed-in
// person's role first and records what changed in the activity log.
// Next.js also rejects cross-site calls to server actions.
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {randomBytes} from 'node:crypto';
import sharp from 'sharp';
import {authenticate,createSession,destroySession,loginBlocked,loginFailed,loginOk,requireRole,logActivity,checkOwnerPassword,setOwnerPassword,getUsers,saveUsers,hashPassword,ROLES,type Role,type User} from '../../lib/auth';
import {STATUSES,updateMeta,getLead,statusLabel,type Status} from '../../lib/leads';
import {getSettings,saveSettings,digits,type Settings,type Hours} from '../../lib/settings';
import {getArticlesAll,getPortfolioAll,getSeo,saveArticles,savePortfolio,saveSeo,readTime,SEO_PAGES,type Article,type PortfolioItem} from '../../lib/cms';
import {sectors} from '../../lib/portfolio';
import {saveUpload} from '../../lib/store';
import {getSmtp,saveSmtp,sendMail,type Smtp} from '../../lib/notify';
import {getRedirects,saveRedirects,normPath} from '../../lib/redirects';
import {field,lines,slugify} from '../../lib/admin';
import {PAGES,DEFAULTS as BLOCK_DEFAULTS,getSaved as getSavedBlocks,saveBlocks} from '../../lib/blocks';
import {getServiceEdits,saveServiceEdits,getPlatformEdits,savePlatformEdits,type ServiceEdit,type PlatformEdit} from '../../lib/cms';
import {services as builtInServices} from '../../lib/content';
import {platforms as builtInPlatforms} from '../../lib/platforms';

const refreshSite=()=>revalidatePath('/','layout');
const ip=async()=>{const h=await headers();return h.get('cf-connecting-ip')||h.get('x-real-ip')||'local'};
const emailOk=(e:string)=>/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e);

// ---------- Login ----------
export async function login(form:FormData){
  const who=await ip();
  if(loginBlocked(who))redirect('/admin/login?e=blocked');
  const s=await authenticate(String(form.get('username')||''),String(form.get('password')||''));
  if(!s){loginFailed(who);redirect('/admin/login?e=wrong')}
  loginOk(who);await createSession(s.id);await logActivity(s,'Signed in');
  const next=String(form.get('next')||'');redirect(next.startsWith('/admin')&&!next.startsWith('//')?next:'/admin');
}
export async function logout(){await destroySession();redirect('/admin/login?e=out')}

export async function changePassword(form:FormData){
  const u=await requireRole('admin','editor','sales');
  const current=String(form.get('current')||''),next=String(form.get('next')||''),again=String(form.get('again')||'');
  const back='/admin/account';
  if(next.length<12)redirect(`${back}?pw=short`);
  if(next!==again)redirect(`${back}?pw=mismatch`);
  if(u.owner){if(!(await checkOwnerPassword(current)))redirect(`${back}?pw=wrong`);await setOwnerPassword(next)}
  else{const users=await getUsers();const me=users.find(x=>x.id===u.id);if(!me||!(await authenticate(me.email,current)))redirect(`${back}?pw=wrong`);
    const h=hashPassword(next);await saveUsers(users.map(x=>x.id===u.id?{...x,...h}:x))}
  await createSession(u.id);await logActivity(u,'Changed own password');redirect(`${back}?pw=ok`);
}

// ---------- Team ----------
export async function saveUser(form:FormData){
  const me=await requireRole();const users=await getUsers();const id=field(form,'id',40);
  const name=field(form,'name',80),email=field(form,'email',120).toLowerCase(),role=field(form,'role',10) as Role,password=String(form.get('password')||'');
  if(!name||!emailOk(email)||!(role in ROLES))redirect(`/admin/users?e=fields`);
  if(users.some(x=>x.email===email&&x.id!==id)||email==='admin')redirect('/admin/users?e=email');
  if(id){const u=users.find(x=>x.id===id);if(!u)redirect('/admin/users');
    if(password&&password.length<12)redirect('/admin/users?e=short');
    const next:User={...u,name,email,role,active:form.get('active')==='on',...(password?hashPassword(password):{})};
    await saveUsers(users.map(x=>x.id===id?next:x));await logActivity(me,'Updated team member',`${name} (${ROLES[role]})${password?', new password':''}${next.active?'':', disabled'}`);
  }else{if(password.length<12)redirect('/admin/users?e=short');
    users.push({id:randomBytes(8).toString('hex'),name,email,role,active:true,createdAt:new Date().toISOString(),...hashPassword(password)});
    await saveUsers(users);await logActivity(me,'Added team member',`${name} (${ROLES[role]})`);}
  redirect('/admin/users?saved=1');
}
export async function deleteUser(form:FormData){
  const me=await requireRole();const id=field(form,'id',40);const users=await getUsers();const u=users.find(x=>x.id===id);
  await saveUsers(users.filter(x=>x.id!==id));await logActivity(me,'Removed team member',u?.name||id);redirect('/admin/users?deleted=1');
}

// ---------- Leads ----------
export async function setLeadStatus(form:FormData){
  const u=await requireRole('sales');const id=field(form,'id',40),status=field(form,'status',20) as Status;
  if(STATUSES.includes(status)){await updateMeta(id,m=>({...m,status}));const l=await getLead(id);await logActivity(u,`Set lead status to ${statusLabel[status]}`,l?.name||id)}
  redirect(`/admin/leads/${id}?saved=status`);
}
export async function setLeadFollowUp(form:FormData){
  // Quick buttons send quick=1|3|7 (days from today) or quick=clear; otherwise the date box is used.
  const u=await requireRole('sales');const id=field(form,'id',40);const quick=field(form,'quick',10);const assignedTo=field(form,'assignedTo',40);
  const date=quick==='clear'?'':/^\d+$/.test(quick)?new Date(Date.now()+5*36e5+Number(quick)*864e5).toISOString().slice(0,10):field(form,'followUp',10);
  const followUp=/^\d{4}-\d{2}-\d{2}$/.test(date)?date:'';
  await updateMeta(id,m=>({...m,followUp,assignedTo}));const l=await getLead(id);
  await logActivity(u,followUp?`Set follow-up for ${followUp}`:'Cleared follow-up',l?.name||id);redirect(`/admin/leads/${id}?saved=followup`);
}
export async function addLeadNote(form:FormData){
  const u=await requireRole('sales');const id=field(form,'id',40),text=field(form,'note',2000);
  if(text){await updateMeta(id,m=>({...m,notes:[...(m.notes||[]),{at:new Date().toISOString(),text,by:u.name}],status:m.status&&m.status!=='new'?m.status:'contacted'}));const l=await getLead(id);await logActivity(u,'Added a note',l?.name||id)}
  redirect(`/admin/leads/${id}?saved=note`);
}
export async function deleteLead(form:FormData){
  const u=await requireRole('sales');const id=field(form,'id',40);const l=await getLead(id);
  await updateMeta(id,m=>({...m,deleted:true}));await logActivity(u,'Deleted a lead',l?.name||id);redirect('/admin/leads?deleted=1');
}

// ---------- Settings ----------
const DAY:Record<string,string>={mon:'Monday',tue:'Tuesday',wed:'Wednesday',thu:'Thursday',fri:'Friday',sat:'Saturday',sun:'Sunday'};
const ORDER=Object.keys(DAY);
// "Mon-Fri 09:00-18:00" or "Sat 10:00-14:00", one per line.
function parseHours(v:FormDataEntryValue|null):Hours[]{
  return lines(v).flatMap(l=>{const m=l.toLowerCase().match(/^([a-z]{3})[a-z]*(?:\s*-\s*([a-z]{3})[a-z]*)?\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/);
    if(!m||!DAY[m[1]]||(m[2]&&!DAY[m[2]]))return [];const a=ORDER.indexOf(m[1]),b=m[2]?ORDER.indexOf(m[2]):a;if(b<a)return [];
    const pad=(t:string)=>t.padStart(5,'0');return [{days:ORDER.slice(a,b+1).map(d=>DAY[d]),opens:pad(m[3]),closes:pad(m[4])}]});
}
const url=(v:string)=>!v?'':/^https?:\/\//i.test(v)?v:`https://${v}`;
export async function saveSettingsAction(form:FormData){
  const u=await requireRole();const old=await getSettings();
  const s:Settings={...old,
    name:field(form,'name',80)||old.name,tagline:field(form,'tagline',120),description:field(form,'description',600),
    phone:field(form,'phone',30),whatsapp:digits(field(form,'whatsapp',30)).replace(/^0/,'92'),email:field(form,'email',120),
    street:field(form,'street',160),city:field(form,'city',80),region:field(form,'region',80),postalCode:field(form,'postalCode',20),country:field(form,'country',2).toUpperCase(),
    latitude:field(form,'latitude',20),longitude:field(form,'longitude',20),hours:parseHours(form.get('hours')),
    areaServed:field(form,'areaServed',600).split(',').map(x=>x.trim()).filter(Boolean),foundingDate:field(form,'foundingDate',10),priceRange:field(form,'priceRange',10),
    social:{facebook:url(field(form,'facebook',200)),instagram:url(field(form,'instagram',200)),linkedin:url(field(form,'linkedin',200)),youtube:url(field(form,'youtube',200)),tiktok:url(field(form,'tiktok',200)),x:url(field(form,'x',200)),google:url(field(form,'google',300)),other:url(field(form,'other',300))},
    googleVerification:field(form,'googleVerification',100),bingVerification:field(form,'bingVerification',100),ga4:field(form,'ga4',30).toUpperCase(),gtm:field(form,'gtm',30).toUpperCase(),
    announcement:{on:form.get('announceOn')==='on',text:field(form,'announceText',200),link:field(form,'announceLink',300),label:field(form,'announceLabel',40)},
    notifyEmail:old.notifyEmail,
  };
  await saveSettings(s);refreshSite();await logActivity(u,'Updated site settings');redirect('/admin/settings?saved=1');
}
export async function saveSmtpAction(form:FormData){
  const u=await requireRole();const old=await getSmtp();
  const s:Smtp={host:field(form,'host',120),port:Number(field(form,'port',5))||465,secure:form.get('secure')==='on',user:field(form,'user',160),
    pass:String(form.get('pass')||'')||old.pass,from:field(form,'from',160),to:field(form,'to',300),enabled:form.get('enabled')==='on'};
  await saveSmtp(s);await logActivity(u,'Updated lead email alerts',s.enabled?`on, to ${s.to}`:'off');
  if(form.get('test')==='1'){try{await sendMail(s,'Test: Inventive Clicks lead alerts are working',[['Sent by',u.name],['Time',new Date().toLocaleString('en-GB',{timeZone:'Asia/Karachi'})]],'https://inventiveclicks.com/admin');}
    catch(e){redirect(`/admin/settings?mail=fail&why=${encodeURIComponent((e as Error).message.slice(0,140))}#alerts`)}redirect('/admin/settings?mail=sent#alerts')}
  redirect('/admin/settings?mail=saved#alerts');
}

// ---------- Redirects ----------
export async function addRedirect(form:FormData){
  const u=await requireRole();const from=normPath(field(form,'from',300));let to=field(form,'to',500);
  if(!to||from==='/'||from.startsWith('/admin')||from.startsWith('/api'))redirect('/admin/system?r=bad');
  if(!/^https?:\/\//i.test(to))to='/'+to.replace(/^\/+/,'');
  if(normPath(to)===from)redirect('/admin/system?r=loop');
  const list=(await getRedirects()).filter(r=>r.from!==from);
  list.unshift({from,to,code:form.get('code')==='302'?302:301,note:field(form,'note',120),createdAt:new Date().toISOString()});
  await saveRedirects(list);await logActivity(u,'Added redirect',`${from} → ${to}`);redirect('/admin/system?r=added#redirects');
}
export async function deleteRedirect(form:FormData){
  const u=await requireRole();const from=field(form,'from',300);await saveRedirects((await getRedirects()).filter(r=>r.from!==from));
  await logActivity(u,'Removed redirect',from);redirect('/admin/system?r=removed#redirects');
}

// ---------- Images ----------
async function processImage(file:File|null,base:string,sizes:{w:number;h:number;suffix:string}[]){
  if(!file||typeof file==='string'||!file.size)return null;
  if(file.size>10*1024*1024||!/^image\//.test(file.type))throw new Error('image');
  const buf=Buffer.from(await file.arrayBuffer());const stamp=Date.now().toString(36);const out:Record<string,string>={};
  for(const s of sizes){const data=await sharp(buf).rotate().resize(s.w,s.h,{fit:'cover',position:'top'}).webp({quality:82}).toBuffer();out[s.suffix]=await saveUpload(`${base}-${stamp}${s.suffix}.webp`,data)}
  return out;
}

// ---------- Portfolio ----------
export async function savePortfolioItem(form:FormData){
  const u=await requireRole('editor');const items=await getPortfolioAll();const original=field(form,'original',80);
  const name=field(form,'name',120);if(!name)redirect(`/admin/portfolio/${original||'new'}?e=name`);
  let slug=slugify(field(form,'slug',80)||name);if(!slug)slug=`project-${Date.now().toString(36)}`;
  if(items.some(p=>p.slug===slug&&p.slug!==original))redirect(`/admin/portfolio/${original||'new'}?e=slug`);
  const prev=items.find(p=>p.slug===original);
  const sector=field(form,'sector',20) as PortfolioItem['sector'];
  let shots:Record<string,string>|null=null;
  try{shots=await processImage(form.get('image') as File|null,`portfolio-${slug}`,[{w:1440,h:900,suffix:''},{w:800,h:500,suffix:'-sm'}])}catch{redirect(`/admin/portfolio/${original||'new'}?e=image`)}
  const item:PortfolioItem={...(prev||{} as PortfolioItem),slug,name,
    sector:sectors.some(x=>x.id===sector)?sector:'business',market:field(form,'market',120),platform:field(form,'platform',60),
    accent:/^#[0-9a-f]{6}$/i.test(field(form,'accent',7))?field(form,'accent',7):'#6d4ce0',
    summary:field(form,'summary',400),features:lines(form.get('features')).slice(0,8),hidden:form.get('hidden')==='on',
    ...(shots?{image:shots[''],thumb:shots['-sm']}:{})};
  await savePortfolio(prev?items.map(p=>p.slug===original?item:p):[item,...items]);refreshSite();
  await logActivity(u,prev?'Edited portfolio project':'Added portfolio project',name);redirect(`/admin/portfolio/${slug}?saved=1`);
}
export async function deletePortfolioItem(form:FormData){
  const u=await requireRole('editor');const slug=field(form,'slug',80);await savePortfolio((await getPortfolioAll()).filter(p=>p.slug!==slug));refreshSite();
  await logActivity(u,'Deleted portfolio project',slug);redirect('/admin/portfolio?deleted=1');
}
export async function movePortfolioItem(form:FormData){
  await requireRole('editor');const slug=field(form,'slug',80),dir=Number(form.get('dir'))||0;const items=[...await getPortfolioAll()];
  const i=items.findIndex(p=>p.slug===slug),j=i+dir;if(i>=0&&j>=0&&j<items.length){[items[i],items[j]]=[items[j],items[i]];await savePortfolio(items);refreshSite()}
  redirect('/admin/portfolio');
}

// ---------- Blog ----------
// Body format: "## Heading" starts a section; the lines after it are its text.
function parseBody(v:FormDataEntryValue|null):[string,string][]{
  const out:[string,string][]=[];let cur:[string,string[]]|null=null;
  for(const raw of String(v??'').replace(/\r/g,'').split('\n')){const l=raw.trim();
    if(l.startsWith('## ')){if(cur)out.push([cur[0],cur[1].join('\n\n')]);cur=[l.slice(3).trim(),[]]}
    else if(l){if(!cur)cur=['Overview',[]];cur[1].push(l)}}
  if(cur)out.push([cur[0],cur[1].join('\n\n')]);return out.filter(([h,t])=>h&&t);
}
export async function saveArticle(form:FormData){
  const u=await requireRole('editor');const items=await getArticlesAll();const original=field(form,'original',100);
  const title=field(form,'title',200);if(!title)redirect(`/admin/blog/${original||'new'}?e=title`);
  let slug=slugify(field(form,'slug',100)||title);if(!slug)slug=`post-${Date.now().toString(36)}`;
  if(items.some(a=>a.slug===slug&&a.slug!==original))redirect(`/admin/blog/${original||'new'}?e=slug`);
  const sections=parseBody(form.get('body'));if(!sections.length)redirect(`/admin/blog/${original||'new'}?e=body`);
  const prev=items.find(a=>a.slug===original);
  let cover:Record<string,string>|null=null;
  try{cover=await processImage(form.get('cover') as File|null,`blog-${slug}`,[{w:1600,h:900,suffix:''}])}catch{redirect(`/admin/blog/${original||'new'}?e=image`)}
  const published=/^\d{4}-\d{2}-\d{2}$/.test(field(form,'published',10))?field(form,'published',10):new Date().toISOString().slice(0,10);
  const a:Article={...(prev||{} as Article),slug,title,published,category:field(form,'category',60)||'Insights',summary:field(form,'summary',400),
    sections,takeaways:lines(form.get('takeaways')).slice(0,10),icon:Math.min(11,Math.max(0,Number(form.get('icon'))||0)),draft:form.get('draft')==='on',
    read:'',...(cover?{cover:cover['']}:{}),...(form.get('removeCover')==='on'?{cover:undefined}:{})};
  a.read=readTime(a);
  await saveArticles(prev?items.map(x=>x.slug===original?a:x):[a,...items]);refreshSite();
  await logActivity(u,prev?'Edited blog post':'Published blog post',title+(a.draft?' (draft)':''));redirect(`/admin/blog/${slug}?saved=1`);
}
export async function deleteArticle(form:FormData){
  const u=await requireRole('editor');const slug=field(form,'slug',100);await saveArticles((await getArticlesAll()).filter(a=>a.slug!==slug));refreshSite();
  await logActivity(u,'Deleted blog post',slug);redirect('/admin/blog?deleted=1');
}

// ---------- SEO ----------
export async function saveSeoAction(form:FormData){
  const u=await requireRole('editor');const seo=await getSeo();
  for(const [path] of SEO_PAGES){
    const title=field(form,`t:${path}`,120),description=field(form,`d:${path}`,320),noindex=form.get(`n:${path}`)==='on';
    if(title||description||noindex)seo[path]={title,description,noindex};else delete seo[path];
  }
  await saveSeo(seo);refreshSite();await logActivity(u,'Updated SEO titles and descriptions');redirect('/admin/seo?saved=1');
}

// ---------- Content: home/about blocks, services, platforms ----------
const parsePairs=(v:FormDataEntryValue|null):[string,string][]=>{try{const a=JSON.parse(String(v||'[]'));return Array.isArray(a)?a.map((r:unknown[])=>[String(r?.[0]??'').trim().slice(0,300),String(r?.[1]??'').trim().slice(0,4000)] as [string,string]).filter(([x,y])=>x||y).slice(0,60):[]}catch{return []}};
const parseParagraphs=(v:FormDataEntryValue|null)=>String(v??'').replace(/\r/g,'').split(/\n\s*\n/).map(x=>x.replace(/\s*\n\s*/g,' ').trim()).filter(Boolean).slice(0,30);
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);

export async function savePageBlocks(form:FormData){
  const u=await requireRole('editor');const id=field(form,'page',10);const page=PAGES.find(p=>p.id===id);if(!page)redirect('/admin/pages');
  const saved=await getSavedBlocks();let changed=0;
  for(const f of page.sections.flatMap(s=>s.fields)){
    const raw=form.get(f.key);const v=f.type==='pairs'?parsePairs(raw):f.type==='paragraphs'?parseParagraphs(raw):f.type==='lines'?lines(raw).slice(0,60):String(raw??'').trim().slice(0,f.type==='text'?300:4000);
    if(same(v,BLOCK_DEFAULTS[f.key])){if(f.key in saved){delete saved[f.key];changed++}}else if(!same(v,saved[f.key])){saved[f.key]=v;changed++}
  }
  await saveBlocks(saved);refreshSite();await logActivity(u,`Edited ${page.label.toLowerCase()} text`,`${changed} field${changed===1?'':'s'} changed`);redirect(`/admin/pages/${id}?saved=1`);
}
export async function resetPageBlocks(form:FormData){
  const u=await requireRole('editor');const id=field(form,'page',10);const page=PAGES.find(p=>p.id===id);if(!page)redirect('/admin/pages');
  const saved=await getSavedBlocks();for(const f of page.sections.flatMap(s=>s.fields))delete saved[f.key];
  await saveBlocks(saved);refreshSite();await logActivity(u,`Reset ${page.label.toLowerCase()} text to the original`);redirect(`/admin/pages/${id}?reset=1`);
}

export async function saveService(form:FormData){
  const u=await requireRole('editor');const slug=field(form,'slug',80);const base=builtInServices.find(s=>s.slug===slug);if(!base)redirect('/admin/services');
  const next={eyebrow:field(form,'eyebrow',120),headline:field(form,'headline',200),summary:field(form,'summary',500),intro:field(form,'intro',2000),audience:field(form,'audience',1000),
    offerings:parsePairs(form.get('offerings')),deliverables:lines(form.get('deliverables')).slice(0,30),faq:parsePairs(form.get('faq'))};
  const edit:ServiceEdit={};
  for(const [k,v] of Object.entries(next))if(!same(v,(base as unknown as Record<string,unknown>)[k])&&!(Array.isArray(v)?!v.length:!v))(edit as Record<string,unknown>)[k]=v;
  const seoTitle=field(form,'seoTitle',120),seoDescription=field(form,'seoDescription',320);if(seoTitle)edit.seoTitle=seoTitle;if(seoDescription)edit.seoDescription=seoDescription;
  if(form.get('hidden')==='on')edit.hidden=true;
  const all=await getServiceEdits();if(Object.keys(edit).length){edit.updatedAt=new Date().toISOString();all[slug]=edit}else delete all[slug];
  await saveServiceEdits(all);refreshSite();await logActivity(u,'Edited service page',`${base.name}${edit.hidden?' (hidden)':''}`);redirect(`/admin/services/${slug}?saved=1`);
}
export async function resetService(form:FormData){
  const u=await requireRole('editor');const slug=field(form,'slug',80);const all=await getServiceEdits();delete all[slug];await saveServiceEdits(all);refreshSite();
  await logActivity(u,'Reset service page to the original',builtInServices.find(s=>s.slug===slug)?.name||slug);redirect(`/admin/services/${slug}?reset=1`);
}
export async function savePlatform(form:FormData){
  const u=await requireRole('editor');const slug=field(form,'slug',80);const base=builtInPlatforms.find(p=>p.slug===slug);if(!base)redirect('/admin/services');
  const next={headline:field(form,'headline',200),summary:field(form,'summary',800),organic:lines(form.get('organic')).slice(0,30),paid:lines(form.get('paid')).slice(0,30),
    optimization:lines(form.get('optimization')).slice(0,30),note:field(form,'note',800),faq:parsePairs(form.get('faq'))};
  const edit:PlatformEdit={};
  for(const [k,v] of Object.entries(next))if(!same(v,(base as unknown as Record<string,unknown>)[k])&&!(Array.isArray(v)?!v.length:!v))(edit as Record<string,unknown>)[k]=v;
  const seoTitle=field(form,'seoTitle',120),seoDescription=field(form,'seoDescription',320);if(seoTitle)edit.seoTitle=seoTitle;if(seoDescription)edit.seoDescription=seoDescription;
  if(form.get('hidden')==='on')edit.hidden=true;
  const all=await getPlatformEdits();if(Object.keys(edit).length){edit.updatedAt=new Date().toISOString();all[slug]=edit}else delete all[slug];
  await savePlatformEdits(all);refreshSite();await logActivity(u,'Edited platform page',`${base.name}${edit.hidden?' (hidden)':''}`);redirect(`/admin/platforms/${slug}?saved=1`);
}
export async function resetPlatform(form:FormData){
  const u=await requireRole('editor');const slug=field(form,'slug',80);const all=await getPlatformEdits();delete all[slug];await savePlatformEdits(all);refreshSite();
  await logActivity(u,'Reset platform page to the original',builtInPlatforms.find(p=>p.slug===slug)?.name||slug);redirect(`/admin/platforms/${slug}?reset=1`);
}
