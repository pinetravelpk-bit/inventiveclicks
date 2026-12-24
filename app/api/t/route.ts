// Page-view beacon for the built-in analytics (see lib/analytics.ts).
import {recordHit} from '../../../lib/analytics';
export const dynamic='force-dynamic';
export const runtime='nodejs';

export async function POST(req:Request){
  try{
    const b=JSON.parse((await req.text()).slice(0,2000)) as {p?:string;r?:string;s?:string};
    await recordHit({path:String(b.p||''),ref:String(b.r||''),source:String(b.s||''),ip:req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||'',ua:req.headers.get('user-agent')||'',country:req.headers.get('cf-ipcountry')||''});
  }catch{/* ignore malformed beacons */}
  return new Response(null,{status:204});
}
