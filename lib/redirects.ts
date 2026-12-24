// URL redirects managed in /admin/system, stored in DATA_DIR/redirects.json.
import {readJson,writeJson} from './store';
export type Redirect={from:string;to:string;code:301|302;note?:string;createdAt:string};
export const getRedirects=()=>readJson<Redirect[]>('redirects.json',[]);
export const saveRedirects=(r:Redirect[])=>writeJson('redirects.json',r);
// "/Old-Page/" and "/old-page" are treated as the same address.
export const normPath=(p:string)=>{let x=p.trim();try{if(/^https?:\/\//i.test(x))x=new URL(x).pathname}catch{/* keep */}x=('/'+x.replace(/^\/+/,'')).replace(/\/+$/,'')||'/';return x.toLowerCase()};
