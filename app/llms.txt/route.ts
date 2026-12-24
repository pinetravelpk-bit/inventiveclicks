import {llmsIndex} from '../../lib/llms';
import {businessFrom} from '../../lib/business';
import {getSettings} from '../../lib/settings';
import {getArticles} from '../../lib/cms';
export const revalidate=3600;
export async function GET(){return new Response(llmsIndex(businessFrom(await getSettings()),await getArticles()),{headers:{'Content-Type':'text/plain; charset=utf-8'}})}
