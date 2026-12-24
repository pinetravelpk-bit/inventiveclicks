'use client';
// Gives client components the admin-managed contact details (phone, WhatsApp, social links).
import {createContext,useContext} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {X} from 'lucide-react';
import {useState} from 'react';
import {defaultSettings,publicSettings,phoneDisplay,telHref,validWhatsApp,whatsappLink,type PublicSettings} from '../lib/settings-shared';

const Ctx=createContext<PublicSettings>(publicSettings(defaultSettings));
export function SettingsProvider({value,children}:{value:PublicSettings;children:React.ReactNode}){return <Ctx.Provider value={value}>{children}</Ctx.Provider>}
export const useSettings=()=>useContext(Ctx);
export function useContact(){
  const s=useSettings();
  return{phone:phoneDisplay(s.phone),tel:telHref(s.phone),email:s.email,hasWhatsApp:validWhatsApp(s.whatsapp),whatsappHref:(msg?:string)=>whatsappLink(s.whatsapp,msg),social:s.social};
}
// Hides public-site chrome (floating buttons, announcement) inside /admin.
export function PublicOnly({children}:{children:React.ReactNode}){return usePathname()?.startsWith('/admin')?null:<>{children}</>}

export function AnnouncementBar(){
  const {announcement:a}=useSettings();const [closed,setClosed]=useState(false);
  if(!a.on||!a.text||closed)return null;
  return <div className="ic-announce" role="region" aria-label="Announcement"><p>{a.text}{a.link&&<> <Link href={a.link}>{a.label||'Learn more'} →</Link></>}</p><button type="button" aria-label="Close announcement" onClick={()=>setClosed(true)}><X size={16}/></button></div>;
}
