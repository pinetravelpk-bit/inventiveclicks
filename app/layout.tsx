import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import './effects.css';
import './longform.css';
import './cube.css';
import './ambient.css';
import './humanizer.css';
import {FloatingContact} from '../components/ContactActions';
import {SettingsProvider,PublicOnly,AnnouncementBar} from '../components/SettingsProvider';
import Tracker from '../components/Tracker';
import {JsonLd,siteUrl} from '../components/StructuredData';
import {organizationSchema,organizationId} from '../lib/business';
import {getSettings,publicSettings} from '../lib/settings';
import {withSeo,hiddenSlugs} from '../lib/cms';
import {services} from '../lib/content';

const base: Metadata = { icons: { icon: [{ url: '/favicon-32.png', sizes: '32x32', type: 'image/png' }, { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' }], apple: '/apple-touch-icon.png' }, title: 'Inventive Clicks | Digital Marketing, SEO & Web Development', description: 'A creative and performance digital agency. Digital marketing, SEO, PPC, web development, branding, e-commerce and remote staffing.', applicationName: 'Inventive Clicks', metadataBase: new URL('https://inventiveclicks.com'), alternates:{canonical:'/'}, openGraph:{type:'website',siteName:'Inventive Clicks',locale:'en_US'}, twitter:{card:'summary_large_image'}, robots:{index:true,follow:true,googleBot:{index:true,follow:true,'max-snippet':-1,'max-image-preview':'large','max-video-preview':-1}}, formatDetection:{telephone:false} };

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const other: Record<string, string> = {};
  if (s.bingVerification) other['msvalidate.01'] = s.bingVerification;
  // The home page is a client component, so its admin SEO override is applied here.
  return withSeo('/', { ...base, verification: { ...(s.googleVerification ? { google: s.googleVerification } : {}), ...(Object.keys(other).length ? { other } : {}) } });
}
export const viewport: Viewport = { themeColor: '#050912', colorScheme: 'dark' };

const safeId = (v: string, re: RegExp) => (re.test(v) ? v : '');

export default async function RootLayout({children}:{children:React.ReactNode}){
  const s = await getSettings();
  const hidden = await hiddenSlugs();
  const ga4 = safeId(s.ga4, /^G-[A-Z0-9]{4,20}$/), gtm = safeId(s.gtm, /^GTM-[A-Z0-9]{4,12}$/);
  return <html lang="en"><body>
    <JsonLd data={organizationSchema(services.map(x=>x.name), s)}/>
    <JsonLd data={{'@type':'WebSite','@id':siteUrl+'/#website',name:s.name,url:siteUrl,inLanguage:'en',description:s.description,publisher:{'@id':organizationId}}}/>
    <SettingsProvider value={{...publicSettings(s),hidden}}>
      <PublicOnly><AnnouncementBar/></PublicOnly>
      {children}
      <FloatingContact/>
      <Tracker/>
    </SettingsProvider>
    {ga4 && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`} strategy="afterInteractive"/><Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga4}');`}</Script></>}
    {gtm && <Script id="gtm" strategy="afterInteractive">{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtm}');`}</Script>}
  </body></html>;
}
