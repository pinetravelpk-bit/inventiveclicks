// AI Humanizer server helpers: the signed unlock token issued after a visitor shares
// name, email and phone. The rewriting itself runs in the browser (lib/humanize-engine.ts).
import {createHmac,randomBytes} from 'node:crypto';

const fallbackSecret=randomBytes(32).toString('hex');
const secret=()=>process.env.HUMANIZER_SECRET||fallbackSecret;
const sign=(payload:string)=>createHmac('sha256',secret()).update(payload).digest('base64url');
export function issueToken(){const exp=String(Date.now()+30*864e5);return exp+'.'+sign(exp)}
export const clientIp=(req:Request)=>req.headers.get('cf-connecting-ip')||req.headers.get('x-real-ip')||'unknown';
