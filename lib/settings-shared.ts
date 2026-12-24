// Settings types, defaults and helpers shared by server and client code (no file access here).

export type Hours={days:string[];opens:string;closes:string};
export type Settings={
  name:string;tagline:string;description:string;
  phone:string;whatsapp:string;email:string;
  street:string;city:string;region:string;postalCode:string;country:string;latitude:string;longitude:string;
  hours:Hours[];areaServed:string[];foundingDate:string;priceRange:string;
  social:{facebook:string;instagram:string;linkedin:string;youtube:string;tiktok:string;x:string;google:string;other:string};
  googleVerification:string;bingVerification:string;ga4:string;gtm:string;
  announcement:{on:boolean;text:string;link:string;label:string};
  notifyEmail:string;
};

export const defaultSettings:Settings={
  name:'Inventive Clicks',tagline:'Ideas. Strategy. Real Results.',
  description:'Inventive Clicks is a creative and performance digital agency providing digital marketing, SEO, PPC, social media marketing, e-commerce marketing, web development, branding, content creation and remote staffing.',
  phone:'+92 343 5853835',whatsapp:'923435853835',email:'',
  street:'',city:'',region:'',postalCode:'',country:'',latitude:'',longitude:'',
  hours:[],areaServed:[],foundingDate:'',priceRange:'',
  social:{facebook:'',instagram:'',linkedin:'',youtube:'',tiktok:'',x:'',google:'',other:''},
  googleVerification:'96qNdUdvHauC-KTISh2XrXx7N4n3unhps0MjEmBzSJI',bingVerification:'',ga4:'',gtm:'',
  announcement:{on:false,text:'',link:'',label:''},
  notifyEmail:'',
};

export const mergeSettings=(s:Partial<Settings>):Settings=>({...defaultSettings,...s,social:{...defaultSettings.social,...(s.social||{})},announcement:{...defaultSettings.announcement,...(s.announcement||{})}});

// What client components need (no secrets live in settings, but keep it small).
export type PublicSettings=Pick<Settings,'name'|'phone'|'whatsapp'|'email'|'social'|'announcement'>&{hidden?:{services:string[];platforms:string[]}};
export const publicSettings=(s:Settings):PublicSettings=>({name:s.name,phone:s.phone,whatsapp:s.whatsapp,email:s.email,social:s.social,announcement:s.announcement});

// Phone helpers shared by server and client code.
export const digits=(v:string)=>v.replace(/\D/g,'');
export const telHref=(phone:string)=>{const d=digits(phone);return d?`tel:+${d.replace(/^0/,'92')}`:''};
export const phoneDisplay=(phone:string)=>{const d=digits(phone);return d.startsWith('92')&&d.length===12?`0${d.slice(2,5)} ${d.slice(5)}`:phone};
export const validWhatsApp=(n:string)=>/^[1-9]\d{7,14}$/.test(digits(n));
export const whatsappLink=(n:string,message='Hello Inventive Clicks, I would like to discuss a project.')=>validWhatsApp(n)?`https://wa.me/${digits(n)}?text=${encodeURIComponent(message)}`:'/contact#whatsapp-contact';
