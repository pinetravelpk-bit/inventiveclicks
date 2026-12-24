import {llmsFull} from '../../lib/llms';
import {businessFrom} from '../../lib/business';
import {getSettings} from '../../lib/settings';
export const revalidate=3600;
export async function GET(){return new Response(llmsFull(businessFrom(await getSettings())),{headers:{'Content-Type':'text/plain; charset=utf-8'}})}
