// Admin-managed content: portfolio projects, blog articles and per-page SEO.
// Until something is saved in the admin, the built-in content from the code is used.
import {cache} from 'react';
import type {Metadata} from 'next';
import {readJson,writeJson} from './store';
import {projects as builtInProjects,type Project} from './portfolio';
import {articles as builtInArticles,services as builtInServices,type Service} from './content';
import {platforms as builtInPlatforms,type Platform} from './platforms';

// ---------- Portfolio ----------
export type PortfolioItem=Project&{image?:string;thumb?:string;hidden?:boolean};
export const getPortfolioAll=cache(async()=>readJson<PortfolioItem[]>('portfolio.json',builtInProjects));
export const getPortfolio=cache(async()=>(await getPortfolioAll()).filter(p=>!p.hidden));
export const savePortfolio=(items:PortfolioItem[])=>writeJson('portfolio.json',items);
export const shotUrl=(p:PortfolioItem,size:'sm'|'lg')=>(size==='sm'?p.thumb||p.image:p.image)||`/portfolio/${p.slug}${size==='sm'?'-sm':''}.webp`;

// ---------- Blog ----------
export type Article={slug:string;published:string;title:string;category:string;read:string;icon:number;summary:string;sections:[string,string][];takeaways:string[];cover?:string;draft?:boolean};
export const getArticlesAll=cache(async()=>readJson<Article[]>('articles.json',builtInArticles as Article[]));
export const getArticles=cache(async()=>(await getArticlesAll()).filter(a=>!a.draft).sort((a,b)=>b.published.localeCompare(a.published)));
export const saveArticles=(items:Article[])=>writeJson('articles.json',items);
export const readTime=(a:Pick<Article,'sections'|'summary'>)=>`${Math.max(2,Math.round(([a.summary,...a.sections.flat()].join(' ').split(/\s+/).length)/220))} min read`;

// ---------- SEO overrides ----------
export const SEO_PAGES:[string,string][]=[
  ['/','Home'],['/about','About'],['/services','Services'],['/contact','Contact'],['/careers','Careers'],
  ['/portfolio','Portfolio'],['/work','Our Work'],['/blog','Blog'],['/tools','Free Tools'],
  ['/tools/website-audit','Website Audit tool'],['/tools/ai-humanizer','AI Humanizer tool'],['/influencers','Influencers'],
];
export type SeoEntry={title?:string;description?:string;ogImage?:string;noindex?:boolean};
export const getSeo=cache(async()=>readJson<Record<string,SeoEntry>>('seo.json',{}));
export const saveSeo=(s:Record<string,SeoEntry>)=>writeJson('seo.json',s);

// Applies an admin override on top of a page's own metadata.
export async function withSeo(path:string,base:Metadata):Promise<Metadata>{
  const o=(await getSeo())[path];if(!o)return base;
  const og={...(base.openGraph||{})} as Record<string,unknown>;
  if(o.title)og.title=o.title;if(o.description)og.description=o.description;if(o.ogImage)og.images=[{url:o.ogImage}];
  return{...base,...(o.title?{title:{absolute:o.title}}:{}),...(o.description?{description:o.description}:{}),openGraph:og as Metadata['openGraph'],...(o.noindex?{robots:{index:false,follow:true}}:{})};
}

// ---------- Services and platforms ----------
// Edits override the built-in content field by field; anything not edited stays as coded.
type Seo={hidden?:boolean;seoTitle?:string;seoDescription?:string};
export type ServiceEdit=Partial<Pick<Service,'eyebrow'|'headline'|'summary'|'intro'|'audience'|'offerings'|'deliverables'|'faq'>>&Seo&{updatedAt?:string};
export type PlatformEdit=Partial<Pick<Platform,'headline'|'summary'|'organic'|'paid'|'optimization'|'note'|'faq'>>&Seo&{updatedAt?:string};
export const getServiceEdits=cache(async()=>readJson<Record<string,ServiceEdit>>('services.json',{}));
export const getPlatformEdits=cache(async()=>readJson<Record<string,PlatformEdit>>('platforms.json',{}));
export const saveServiceEdits=(e:Record<string,ServiceEdit>)=>writeJson('services.json',e);
export const savePlatformEdits=(e:Record<string,PlatformEdit>)=>writeJson('platforms.json',e);
const clean=<T extends object>(o:T)=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==''&&!(Array.isArray(v)&&!v.length)));
export const getServicesAll=cache(async()=>{const e=await getServiceEdits();return builtInServices.map(s=>({...s,...clean(e[s.slug]||{})}) as Service&Seo)});
export const getServices=cache(async()=>(await getServicesAll()).filter(s=>!s.hidden));
export const getPlatformsAll=cache(async()=>{const e=await getPlatformEdits();return builtInPlatforms.map(p=>({...p,...clean(e[p.slug]||{})}) as Platform&Seo)});
export const getPlatforms=cache(async()=>(await getPlatformsAll()).filter(p=>!p.hidden));
export async function hiddenSlugs(){const [s,p]=await Promise.all([getServiceEdits(),getPlatformEdits()]);return{services:Object.keys(s).filter(k=>s[k].hidden),platforms:Object.keys(p).filter(k=>p[k].hidden)}}
