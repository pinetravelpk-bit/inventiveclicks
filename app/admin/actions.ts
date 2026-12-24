'use server';
// Every admin change goes through these server actions. Each one checks the session
// first; Next.js also rejects cross-site calls to server actions.
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import sharp from 'sharp';
import {checkPassword,createSession,destroySession,loginBlocked,loginFailed,loginOk,requireAdmin,setPassword} from '../../lib/auth';
import {STATUSES,updateMeta,type Status} from '../../lib/leads';
import {getSettings,saveSettings,digits,type Settings,type Hours} from '../../lib/settings';
import {getArticlesAll,getPortfolioAll,getSeo,saveArticles,savePortfolio,saveSeo,readTime,SEO_PAGES,type Article,type PortfolioItem} from '../../lib/cms';
import {sectors} from '../../lib/portfolio';
import {saveUpload} from '../../lib/store';
import {field,lines,slugify} from '../../lib/admin';

const refreshSite=()=>revalidatePath('/','layout');
const ip=async()=>{const h=await headers();return h.get('cf-connecting-ip')||h.get('x-real-ip')||'local'};

// ---------- Login ----------
export async function login(form:FormData){
  const who=await ip();
  if(loginBlocked(who))redirect('/admin/login?e=blocked');
  if(!(await checkPassword(String(form.get('password')||'')))){loginFailed(who);redirect('/admin/login?e=wrong')}
  loginOk(who);await createSession();
  const next=String(form.get('next')||'');redirect(next.startsWith('/admin')&&!next.startsWith('//')?next:'/admin');
}
export async function logout(){await destroySession();redirect('/admin/login?e=out')}

export async function changePassword(form:FormData){
  await requireAdmin();
  const current=String(form.get('current')||''),next=String(form.get('next')||''),again=String(form.get('again')||'');
  if(!(await checkPassword(current)))redirect('/admin/settings?pw=wrong#password');
  if(next.length<12)redirect('/admin/settings?pw=short#password');
  if(next!==again)redirect('/admin/settings?pw=mismatch#password');
  await setPassword(next);await createSession();redirect('/admin/settings?pw=ok#password');
}

// ---------- Leads ----------
export async function setLeadStatus(form:FormData){
  await requireAdmin();const id=field(form,'id',40),status=field(form,'status',20) as Status;
  if(STATUSES.includes(status))await updateMeta(id,m=>({...m,status}));
  redirect(`/admin/leads/${id}?saved=status`);
}
export async function addLeadNote(form:FormData){
  await requireAdmin();const id=field(form,'id',40),text=field(form,'note',2000);
  if(text)await updateMeta(id,m=>({...m,notes:[...(m.notes||[]),{at:new Date().toISOString(),text}],status:m.status&&m.status!=='new'?m.status:'contacted'}));
  redirect(`/admin/leads/${id}?saved=note`);
}
export async function deleteLead(form:FormData){
  await requireAdmin();const id=field(form,'id',40);await updateMeta(id,m=>({...m,deleted:true}));redirect('/admin/leads?deleted=1');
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
  await requireAdmin();const old=await getSettings();
  const s:Settings={...old,
    name:field(form,'name',80)||old.name,tagline:field(form,'tagline',120),description:field(form,'description',600),
    phone:field(form,'phone',30),whatsapp:digits(field(form,'whatsapp',30)).replace(/^0/,'92'),email:field(form,'email',120),
    street:field(form,'street',160),city:field(form,'city',80),region:field(form,'region',80),postalCode:field(form,'postalCode',20),country:field(form,'country',2).toUpperCase(),
    latitude:field(form,'latitude',20),longitude:field(form,'longitude',20),hours:parseHours(form.get('hours')),
    areaServed:field(form,'areaServed',600).split(',').map(x=>x.trim()).filter(Boolean),foundingDate:field(form,'foundingDate',10),priceRange:field(form,'priceRange',10),
    social:{facebook:url(field(form,'facebook',200)),instagram:url(field(form,'instagram',200)),linkedin:url(field(form,'linkedin',200)),youtube:url(field(form,'youtube',200)),tiktok:url(field(form,'tiktok',200)),x:url(field(form,'x',200)),google:url(field(form,'google',300)),other:url(field(form,'other',300))},
    googleVerification:field(form,'googleVerification',100),bingVerification:field(form,'bingVerification',100),ga4:field(form,'ga4',30).toUpperCase(),gtm:field(form,'gtm',30).toUpperCase(),
    announcement:{on:form.get('announceOn')==='on',text:field(form,'announceText',200),link:field(form,'announceLink',300),label:field(form,'announceLabel',40)},
    notifyEmail:field(form,'notifyEmail',120),
  };
  await saveSettings(s);refreshSite();redirect('/admin/settings?saved=1');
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
  await requireAdmin();const items=await getPortfolioAll();const original=field(form,'original',80);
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
  const next=prev?items.map(p=>p.slug===original?item:p):[item,...items];
  await savePortfolio(next);refreshSite();redirect(`/admin/portfolio/${slug}?saved=1`);
}
export async function deletePortfolioItem(form:FormData){
  await requireAdmin();const slug=field(form,'slug',80);await savePortfolio((await getPortfolioAll()).filter(p=>p.slug!==slug));refreshSite();redirect('/admin/portfolio?deleted=1');
}
export async function movePortfolioItem(form:FormData){
  await requireAdmin();const slug=field(form,'slug',80),dir=Number(form.get('dir'))||0;const items=[...await getPortfolioAll()];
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
  await requireAdmin();const items=await getArticlesAll();const original=field(form,'original',100);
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
  await saveArticles(prev?items.map(x=>x.slug===original?a:x):[a,...items]);refreshSite();redirect(`/admin/blog/${slug}?saved=1`);
}
export async function deleteArticle(form:FormData){
  await requireAdmin();const slug=field(form,'slug',100);await saveArticles((await getArticlesAll()).filter(a=>a.slug!==slug));refreshSite();redirect('/admin/blog?deleted=1');
}

// ---------- SEO ----------
export async function saveSeoAction(form:FormData){
  await requireAdmin();const seo=await getSeo();
  for(const [path] of SEO_PAGES){
    const title=field(form,`t:${path}`,120),description=field(form,`d:${path}`,320),noindex=form.get(`n:${path}`)==='on';
    if(title||description||noindex)seo[path]={title,description,noindex};else delete seo[path];
  }
  await saveSeo(seo);refreshSite();redirect('/admin/seo?saved=1');
}
