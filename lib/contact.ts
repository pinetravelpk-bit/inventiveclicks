// Server-side contact helpers built from /admin/settings. Client components use
// useContact() from components/SettingsProvider instead.
import {getSettings,phoneDisplay,telHref,validWhatsApp,whatsappLink} from './settings';
export async function getContact(){
  const s=await getSettings();
  return{phone:phoneDisplay(s.phone),international:s.phone,tel:telHref(s.phone),email:s.email,hasWhatsApp:validWhatsApp(s.whatsapp),whatsappHref:(msg?:string)=>whatsappLink(s.whatsapp,msg)};
}
