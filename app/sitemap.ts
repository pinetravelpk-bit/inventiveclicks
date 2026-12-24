import {platforms} from '../lib/platforms';
import type {MetadataRoute} from 'next';
import {services,projects} from '../lib/content';
import {getArticles,hiddenSlugs} from '../lib/cms';
import {tools} from '../lib/tools';
export const revalidate=3600;
export default async function sitemap():Promise<MetadataRoute.Sitemap> {const lastModified=new Date();const articles=await getArticles();const hide=await hiddenSlugs();const paths=['','/about','/services','/work','/careers','/blog','/portfolio','/influencers','/influencers/maria-zeb','/tools',...tools.map(t=>'/tools/'+t.slug),'/contact','/privacy-policy','/terms-and-conditions',...services.filter(s=>!hide.services.includes(s.slug)).map(s=>'/services/'+s.slug),...platforms.filter(p=>!hide.platforms.includes(p.slug)).map(p=>'/platforms/'+p.slug),...projects.map(p=>'/work/'+p.slug),...articles.map(a=>'/blog/'+a.slug)];return paths.map(path=>({url:'https://inventiveclicks.com'+path,lastModified,changeFrequency:path===''||path==='/blog'?'weekly':'monthly',priority:path===''?1:path.split('/').length===2?.8:.6}))}
