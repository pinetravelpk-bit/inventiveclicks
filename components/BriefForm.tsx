'use client';
import {useEffect,useState} from 'react';
import {Send,CheckCircle2,MessageCircle,AlertTriangle,Loader2} from 'lucide-react';
import {platforms} from '../lib/platforms';
import {services} from '../lib/content';
import {useContact} from './SettingsProvider';
import {getAttribution} from './Tracker';

// Project enquiries and career applications. Submissions are saved on the server
// (DATA_DIR/enquiries.jsonl or careers.jsonl) and appear in /admin/leads.
export default function BriefForm({career=false}:{career?:boolean}){
 const {hasWhatsApp,whatsappHref}=useContact();
 const [sent,setSent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [same,setSame]=useState(true),[phone,setPhone]=useState(''),[service,setService]=useState(''),[draft,setDraft]=useState('');
 useEffect(()=>{const value=new URLSearchParams(window.location.search).get('service');if(value&&[...services.map(s=>s.name),...platforms.map(p=>p.name+' Marketing')].includes(value))setService(value)},[]);
 function values(form:HTMLFormElement){const data=Object.fromEntries(new FormData(form).entries()) as Record<string,string>;if(same)data.whatsapp=phone;return data}
 function prepare(form:HTMLFormElement){const d=values(form);const labels:Record<string,string>={name:'Name',email:'Email',phone:'Phone',whatsapp:'WhatsApp',contactPref:'Contact preference',company:'Company',service:'Service',timeline:'Timeline',project:'Project',specialty:'Specialty',portfolio:'Portfolio',location:'Location',experience:'Experience'};return `INVENTIVE CLICKS: ${career?'CANDIDATE PROFILE':'PROJECT ENQUIRY'}\n\n${Object.entries(d).filter(([k,v])=>v&&labels[k]).map(([k,v])=>`${labels[k]}: ${v}`).join('\n\n')}`}
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();setError('');setBusy(true);
  try{
   const res=await fetch('/api/enquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...values(e.currentTarget),type:career?'career':'enquiry',page:location.pathname,src:getAttribution()})});
   const data=await res.json().catch(()=>({}));
   if(!res.ok){setError(data.error||'Something went wrong. Please try again or contact us on WhatsApp.');return}
   setSent(true);
  }catch{setError('Connection lost. Please try again.')}
  finally{setBusy(false)}
 }
 if(sent)return <div className="form-sent" role="status"><CheckCircle2 size={34}/><h3>{career?'Thanks, your profile has been received.':'Thanks, your brief has been received.'}</h3><p>{career?'Our team reviews every profile and will contact you if a suitable role opens.':'A senior member of our team will reply within one working day.'}</p>{hasWhatsApp&&<a className="whatsapp-link" href={whatsappHref(career?'Hello Inventive Clicks, I just sent my candidate profile.':'Hello Inventive Clicks, I just sent a project brief on your website.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> Message us on WhatsApp</a>}</div>;
 return <form className="brief-form" onChange={()=>setDraft('')} onSubmit={submit}>
 <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp-field" aria-hidden="true"/>
 <div className="form-pair"><label>Your name<input required autoComplete="name" name="name" placeholder="Full name" maxLength={120}/></label><label>Email address<input required autoComplete="email" type="email" name="email" placeholder="you@company.com" maxLength={254}/></label></div>
 <div className="form-pair"><label>Phone number <small>Include country code</small><input type="tel" inputMode="tel" autoComplete="tel" name="phone" placeholder="e.g. +92 3XX XXXXXXX" value={phone} onChange={e=>setPhone(e.target.value)} maxLength={25}/></label><label>Preferred way to contact you<select name="contactPref"><option>Email</option><option>Phone call</option><option>WhatsApp</option></select></label></div>
 <div className="whatsapp-fields" id="whatsapp-contact"><label className="checkbox-label"><input type="checkbox" checked={same} onChange={e=>setSame(e.target.checked)}/> Use my phone number for WhatsApp</label>{!same&&<label>WhatsApp number <small>Optional · include country code</small><input type="tel" inputMode="tel" autoComplete="off" name="whatsapp" placeholder="e.g. +92 3XX XXXXXXX" maxLength={25}/></label>}</div>
 {career?<><label>Your specialty<select required name="specialty" defaultValue=""><option disabled value="">Select your area</option>{['Marketing & strategy','SEO & paid media','Design & branding','Content & social','Web development','Client services & operations'].map(x=><option key={x}>{x}</option>)}</select></label><div className="form-pair"><label>Portfolio or profile URL<input type="url" name="portfolio" placeholder="https://…"/></label><label>Location and time zone<input name="location" placeholder="City / time zone"/></label></div><label>Your experience and availability<textarea required rows={5} name="experience" placeholder="Relevant experience, work samples and availability." maxLength={4000}/></label></>:<><label>Company or website<input name="company" autoComplete="organization" placeholder="Your company or website" maxLength={200}/></label><div className="form-pair"><label>What can we help with?<select required name="service" value={service} onChange={e=>setService(e.target.value)}><option disabled value="">Choose a service</option>{services.map(s=><option key={s.slug}>{s.name}</option>)}{platforms.map(p=><option key={p.slug}>{p.name} Marketing</option>)}<option>More than one service</option></select></label><label>Preferred timeline<select name="timeline"><option>Let’s discuss</option><option>Within a month</option><option>1 to 3 months</option><option>3+ months</option></select></label></div><label>Tell us about your project<textarea required name="project" rows={5} placeholder="What do you want to improve? Include your goals, current website and any deadline." maxLength={4000}/></label></>}
 <p className="form-note">Your details go only to the Inventive Clicks team and are used to reply to you. See our privacy policy.</p>
 {error&&<p className="tool-error" role="alert"><AlertTriangle size={17}/> {error}</p>}
 <div className="form-actions"><button className="primary" type="submit" disabled={busy}>{busy?<><Loader2 size={17} className="spin"/> Sending...</>:<>{career?'Send Candidate Profile':'Send Project Brief'} <Send size={17}/></>}</button>{hasWhatsApp&&<button className="whatsapp-link" type="button" onClick={e=>{const form=e.currentTarget.form!;if(form.reportValidity())setDraft(prepare(form))}}>Or send on WhatsApp <MessageCircle size={18}/></button>}</div>
 {draft&&<div className="whatsapp-preview"><h3>Review your message</h3><p>Your name and contact details below will be included.</p><pre>{draft}</pre><a className="whatsapp-link" href={whatsappHref(draft)} target="_blank" rel="noopener noreferrer">Open WhatsApp <MessageCircle size={18}/></a></div>}
 </form>
}
