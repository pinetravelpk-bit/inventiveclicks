import type {Metadata} from 'next';
import Shell,{Flash} from '../Shell';
import {getSettings} from '../../../lib/settings';
import {saveSettingsAction,saveSmtpAction} from '../actions';
import {getSmtp} from '../../../lib/notify';
export const metadata:Metadata={title:'Settings'};

const SHORT:Record<string,string>={Monday:'Mon',Tuesday:'Tue',Wednesday:'Wed',Thursday:'Thu',Friday:'Fri',Saturday:'Sat',Sunday:'Sun'};
const PW:Record<string,[string,'ok'|'err']>={ok:['Password changed. Use the new password next time you sign in.','ok'],wrong:['Your current password is not right.','err'],short:['Use at least 12 characters for the new password.','err'],mismatch:['The two new passwords do not match.','err']};

export default async function SettingsPage({searchParams}:{searchParams:Promise<{saved?:string;mail?:string;why?:string}>}){
  const {saved,mail,why}=await searchParams;const [s,smtp]=await Promise.all([getSettings(),getSmtp()]);
  const hours=s.hours.map(h=>`${SHORT[h.days[0]]}${h.days.length>1?'-'+SHORT[h.days[h.days.length-1]]:''} ${h.opens}-${h.closes}`).join('\n');
  const T=({n,l,v,h,type='text',ph}:{n:string;l:string;v:string;h?:string;type?:string;ph?:string})=><label>{l}{h&&<small>{h}</small>}<input type={type} name={n} defaultValue={v} placeholder={ph}/></label>;
  return <Shell active="settings" title="Settings">
    <Flash show={saved==='1'}>Settings saved. The website is updated.</Flash>
    <form action={saveSettingsAction} className="adm-form">
      <fieldset id="business"><legend>Business</legend>
        <div className="row2"><T n="name" l="Business name" v={s.name}/><T n="tagline" l="Tagline" v={s.tagline}/></div>
        <label>Short description<small>Used in Google structured data and for AI assistants (llms.txt).</small><textarea name="description" rows={3} defaultValue={s.description}/></label>
      </fieldset>
      <fieldset id="contact"><legend>Contact details</legend>
        <p className="help">Shown in the footer, contact page, WhatsApp buttons and Google structured data across the whole site.</p>
        <div className="row3"><T n="phone" l="Phone number" v={s.phone} ph="+92 343 5853835"/><T n="whatsapp" l="WhatsApp number" v={s.whatsapp} h="With country code, e.g. 923435853835" ph="923435853835"/><T n="email" type="email" l="Email address" v={s.email} ph="hello@inventiveclicks.com"/></div>
      </fieldset>
      <fieldset id="address"><legend>Address and hours (local SEO)</legend>
        <p className="help">Match these exactly to your Google Business Profile. With a full address, the site tells Google you are a local business.</p>
        <T n="street" l="Street address" v={s.street}/>
        <div className="row3"><T n="city" l="City" v={s.city} ph="Islamabad"/><T n="region" l="Province / state" v={s.region} ph="Islamabad Capital Territory"/><T n="postalCode" l="Postal code" v={s.postalCode}/></div>
        <div className="row3"><T n="country" l="Country code" v={s.country} h="2 letters, e.g. PK or US" ph="PK"/><T n="latitude" l="Latitude" v={s.latitude} h="Optional map pin" ph="33.6844"/><T n="longitude" l="Longitude" v={s.longitude} ph="73.0479"/></div>
        <label>Opening hours<small>One line each, like <code>Mon-Fri 09:00-18:00</code> or <code>Sat 10:00-14:00</code>.</small><textarea name="hours" rows={3} defaultValue={hours}/></label>
        <div className="row3"><T n="areaServed" l="Areas served" v={s.areaServed.join(', ')} h="Comma separated" ph="Islamabad, Rawalpindi, Pakistan, United States"/><T n="foundingDate" l="Founded (year or date)" v={s.foundingDate} ph="2020"/><T n="priceRange" l="Price range" v={s.priceRange} ph="$$"/></div>
      </fieldset>
      <fieldset id="social"><legend>Social media</legend>
        <p className="help">Full profile links. They appear in the footer and tell Google which profiles are yours.</p>
        <div className="row2"><T n="facebook" l="Facebook" v={s.social.facebook}/><T n="instagram" l="Instagram" v={s.social.instagram}/></div>
        <div className="row2"><T n="linkedin" l="LinkedIn" v={s.social.linkedin}/><T n="youtube" l="YouTube" v={s.social.youtube}/></div>
        <div className="row2"><T n="tiktok" l="TikTok" v={s.social.tiktok}/><T n="x" l="X (Twitter)" v={s.social.x}/></div>
        <div className="row2"><T n="google" l="Google Business Profile link" v={s.social.google}/><T n="other" l="Other (Clutch, Behance…)" v={s.social.other}/></div>
      </fieldset>
      <fieldset id="tracking"><legend>Search engines and analytics</legend>
        <div className="row2"><T n="googleVerification" l="Google Search Console code" v={s.googleVerification} h="Only the content value of the meta tag"/><T n="bingVerification" l="Bing Webmaster code" v={s.bingVerification}/></div>
        <div className="row2"><T n="ga4" l="Google Analytics 4 ID" v={s.ga4} ph="G-XXXXXXXXXX"/><T n="gtm" l="Google Tag Manager ID" v={s.gtm} ph="GTM-XXXXXXX"/></div>
      </fieldset>
      <fieldset id="announcement"><legend>Announcement bar</legend>
        <label className="check"><input type="checkbox" name="announceOn" defaultChecked={s.announcement.on}/> Show a bar at the top of every page</label>
        <T n="announceText" l="Message" v={s.announcement.text} ph="Free website audit for new clients this month"/>
        <div className="row2"><T n="announceLink" l="Link (optional)" v={s.announcement.link} ph="/tools/website-audit"/><T n="announceLabel" l="Link text" v={s.announcement.label} ph="Run the audit"/></div>
      </fieldset>
            <div className="form-foot"><button className="btn pri" type="submit">Save settings</button><span className="muted">Changes go live on the website straight away.</span></div>
    </form>

    <section className="adm-card" id="alerts" style={{marginTop:10}}>
      <h2>Email alerts for new leads</h2>
      <p>Get an email the moment someone sends any form. Use your own mailbox: for Hostinger email use host <code>smtp.hostinger.com</code>, port <code>465</code>; for Gmail use <code>smtp.gmail.com</code>, port <code>465</code> and an app password from your Google account (not your normal password).</p>
      {mail==='sent'&&<p className="adm-flash ok">Test email sent. Check the inbox (and spam folder) of {smtp.to}.</p>}
      {mail==='saved'&&<p className="adm-flash ok">Email alert settings saved.</p>}
      {mail==='fail'&&<p className="adm-flash err">The test email could not be sent: {why||'unknown error'}. Check the host, port, username and password.</p>}
      <form action={saveSmtpAction} className="adm-form">
        <label className="check"><input type="checkbox" name="enabled" defaultChecked={smtp.enabled}/> Send an email for every new lead</label>
        <div className="row3"><label>SMTP host<input name="host" defaultValue={smtp.host} placeholder="smtp.hostinger.com"/></label><label>Port<input name="port" defaultValue={String(smtp.port)} placeholder="465"/></label><label className="check" style={{alignSelf:'end'}}><input type="checkbox" name="secure" defaultChecked={smtp.secure}/> Secure (SSL, port 465)</label></div>
        <div className="row2"><label>Mailbox username<input name="user" defaultValue={smtp.user} placeholder="leads@inventiveclicks.com" autoComplete="off"/></label><label>Mailbox password<small>{smtp.pass?'Saved. Leave empty to keep it.':'Not set yet.'}</small><input type="password" name="pass" autoComplete="new-password"/></label></div>
        <div className="row2"><label>From address <small>Usually the same as the username</small><input name="from" defaultValue={smtp.from} placeholder="Inventive Clicks <leads@inventiveclicks.com>"/></label><label>Send alerts to <small>Separate several addresses with commas</small><input name="to" defaultValue={smtp.to} placeholder="you@gmail.com, sales@inventiveclicks.com"/></label></div>
        <div className="adm-quick"><button className="btn pri" type="submit">Save</button><button className="btn" type="submit" name="test" value="1">Save and send a test email</button></div>
      </form>
    </section>
    <section className="adm-card"><h2>Your password</h2><p>Change it under <a href="/admin/account">My account</a>. Team members are managed under <a href="/admin/users">Team</a>.</p></section>
  </Shell>;
}
