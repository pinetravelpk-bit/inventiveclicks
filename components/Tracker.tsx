'use client';
// Sends one page view per page to /api/t and remembers how the visitor first arrived
// (landing page, referrer, utm_source) so forms can tell the admin where a lead came from.
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';

const KEY='ic_src';
export type Attribution={landing?:string;ref?:string;utm?:string};
export function getAttribution():Attribution{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return v&&Date.now()-v.t<30*864e5?{landing:v.landing,ref:v.ref,utm:v.utm}:{}}catch{return {}}}

export default function Tracker(){
  const path=usePathname();
  useEffect(()=>{
    if(!path||path.startsWith('/admin'))return;
    const q=new URLSearchParams(location.search);const utm=q.get('utm_source')||q.get('source')||'';
    let first=false;try{first=!sessionStorage.getItem('ic_seen');sessionStorage.setItem('ic_seen','1')}catch{/* storage blocked */}
    const ref=first?document.referrer:'';
    try{const old=getAttribution();if(!old.landing||utm)localStorage.setItem(KEY,JSON.stringify({t:Date.now(),landing:path,ref:ref||old.ref||'',utm:utm||old.utm||''}))}catch{/* storage blocked */}
    const body=JSON.stringify({p:path,r:ref,s:utm});
    if(navigator.sendBeacon)navigator.sendBeacon('/api/t',body);else void fetch('/api/t',{method:'POST',body,keepalive:true});
  },[path]);
  return null;
}
