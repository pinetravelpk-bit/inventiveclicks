'use client';
import {useEffect,useRef,useState} from 'react';
import {AlertTriangle,Check,Copy,Loader2,LockOpen,RotateCcw,ShieldCheck,Sparkles,Wand2} from 'lucide-react';
import {humanize,type Result,type Tone} from '../lib/humanize-engine';
import {getAttribution} from './Tracker';

const TONES:[Tone,string,string][]=[
  ['standard','Standard','Clear, natural everyday writing.'],
  ['casual','Casual','Relaxed and conversational.'],
  ['professional','Professional','Polished, for business and clients.'],
  ['academic','Academic','Formal, for essays and reports.'],
  ['simple','Simple','Plain English anyone can follow.'],
];
const FREE_WORDS=300,MAX_WORDS=3000,MIN_WORDS=10;
const UNLOCK_KEY='ic-humanizer-token',LEAD_KEY='ic-audit-lead';
const countWords=(s:string)=>(s.trim().match(/\S+/g)||[]).length;
const read=(k:string)=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{/* storage unavailable */}};
const plural=(n:number,one:string,many:string)=>`${n} ${n===1?one:many}`;

export default function AiHumanizer(){
  const [input,setInput]=useState(''),[tone,setTone]=useState<Tone>('standard');
  const [result,setResult]=useState<Result|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false);
  const [unlocked,setUnlocked]=useState(false),[gate,setGate]=useState(false);
  const [lead,setLead]=useState({name:'',email:'',phone:''}),[unlocking,setUnlocking]=useState(false),[leadError,setLeadError]=useState('');
  const seed=useRef(1);const outRef=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const t=read(UNLOCK_KEY);if(t&&Number(t.split('.')[0])>Date.now())setUnlocked(true);
    try{const l=JSON.parse(read(LEAD_KEY)||'null');if(l&&typeof l==='object')setLead(p=>({name:String(l.name||p.name),email:String(l.email||p.email),phone:String(l.phone||p.phone)}))}catch{/* ignore */}
  },[]);

  const words=countWords(input),limit=unlocked?MAX_WORDS:FREE_WORDS,over=words>limit;

  function run(again=false,isUnlocked=unlocked){
    setError('');setCopied(false);
    if(words<MIN_WORDS){setError(`Please paste at least ${MIN_WORDS} words.`);return}
    if(words>(isUnlocked?MAX_WORDS:FREE_WORDS)){if(!isUnlocked){setGate(true);return}setError(`Please keep each rewrite under ${MAX_WORDS.toLocaleString()} words. Split longer documents at headings.`);return}
    seed.current=again?seed.current+1:1;setBusy(true);setGate(false);
    // Short pause so the change is visible; the rewrite itself is instant and runs on this device.
    setTimeout(()=>{
      try{const r=humanize(input,tone,seed.current);setResult(r);
        if(r.englishOnly)setError('The humanizer currently works on English text. Urdu script is left unchanged.');
        else if(!r.changes)setError('Your text already reads naturally. We found nothing to change in this tone; try another tone.');
        setTimeout(()=>outRef.current?.scrollIntoView({behavior:'smooth',block:'nearest'}),50);
      }catch{setError('Something went wrong. Please try again.')}
      setBusy(false);
    },450);
  }

  async function unlock(e:React.FormEvent){
    e.preventDefault();setLeadError('');setUnlocking(true);
    try{
      const res=await fetch('/api/tools/humanize/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...lead,src:getAttribution()})});
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.token){setLeadError(data.error||'Please check your details and try again.');return}
      write(UNLOCK_KEY,data.token);write(LEAD_KEY,JSON.stringify(lead));
      setUnlocked(true);setGate(false);setError('');run(false,true);
    }catch{setLeadError('Connection lost. Please try again.')}
    finally{setUnlocking(false)}
  }

  async function copy(){if(!result)return;try{await navigator.clipboard.writeText(result.text);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{setError('Copy failed. Select the text and copy it manually.')}}

  const s=result?.stats;
  const summary=s?[
    s.phrases&&plural(s.phrases,'phrase rewritten','phrases rewritten'),
    s.structure&&plural(s.structure,'sentence restructured','sentences restructured'),
    s.filler&&plural(s.filler,'filler phrase removed','filler phrases removed'),
    s.words&&plural(s.words,'word or phrase simplified','words and phrases simplified'),
    s.transitions&&plural(s.transitions,'transition varied','transitions varied'),
    s.splits&&plural(s.splits,'long sentence split','long sentences split'),
    s.dashes&&plural(s.dashes,'dash replaced','dashes replaced'),
    s.contractions&&plural(s.contractions,tone==='academic'?'contraction expanded':'contraction added',tone==='academic'?'contractions expanded':'contractions added'),
  ].filter(Boolean) as string[]:[];

  return <div className="hz-tool">
    <div className="hz-tones" role="radiogroup" aria-label="Writing tone">
      {TONES.map(([id,label,hint])=><button key={id} type="button" role="radio" aria-checked={tone===id} className={tone===id?'active':''} onClick={()=>setTone(id)} title={hint}>{label}</button>)}
    </div>
    <div className="hz-panes">
      <div className="hz-pane">
        <div className="hz-head"><label htmlFor="hz-input">Your text</label><span className={over?'hz-count over':'hz-count'}>{words.toLocaleString()} / {limit.toLocaleString()} words</span></div>
        <textarea id="hz-input" value={input} onChange={e=>setInput(e.target.value)} placeholder="Paste your AI-generated or stiff-sounding English text here..." spellCheck/>
        <div className="hz-actions">
          <button className="primary" type="button" onClick={()=>run()} disabled={busy||!input.trim()}>{busy?<><Loader2 size={17} className="spin"/> Humanizing...</>:<><Wand2 size={17}/> Humanize text</>}</button>
          {input&&!busy&&<button type="button" className="hz-clear" onClick={()=>{setInput('');setResult(null);setError('')}}>Clear</button>}
          <small>{unlocked?<><LockOpen size={13}/> Unlocked: up to {MAX_WORDS.toLocaleString()} words</>:<><ShieldCheck size={13}/> Free, unlimited, up to {FREE_WORDS} words</>}</small>
        </div>
      </div>
      <div className="hz-pane hz-out" ref={outRef} aria-live="polite">
        <div className="hz-head"><span>Humanized text</span>{result&&<span className="hz-count">{countWords(result.text).toLocaleString()} words</span>}</div>
        <div className={'hz-result'+(result?'':' empty')}>{result?result.text:'Your natural, human-sounding version will appear here.'}</div>
        {result&&summary.length>0&&<ul className="hz-summary">{summary.map(x=><li key={x}><Check size={13}/>{x}</li>)}</ul>}
        {result&&!busy&&<div className="hz-actions">
          <button type="button" className="outline" onClick={copy}>{copied?<><Check size={16}/> Copied</>:<><Copy size={16}/> Copy text</>}</button>
          <button type="button" className="outline" onClick={()=>run(true)}><RotateCcw size={16}/> Rewrite again</button>
        </div>}
      </div>
    </div>
    {error&&<p className="tool-error" role="alert"><AlertTriangle size={17}/> {error}</p>}
    {gate&&!unlocked&&<form className="brief-form hz-gate" onSubmit={unlock}>
      <div><Sparkles size={22}/><h3>Humanize up to {MAX_WORDS.toLocaleString()} words at a time</h3><p>Free rewrites take up to {FREE_WORDS} words. Add your name, email and phone number to unlock long documents, still free. Our team may contact you once about content or SEO help; see our privacy policy.</p></div>
      <label>Full name<input required autoComplete="name" value={lead.name} onChange={e=>setLead({...lead,name:e.target.value})} placeholder="Your name" maxLength={100}/></label>
      <label>Email address<input required type="email" autoComplete="email" value={lead.email} onChange={e=>setLead({...lead,email:e.target.value})} placeholder="you@company.com" maxLength={254}/></label>
      <label>Phone or WhatsApp<input required type="tel" autoComplete="tel" value={lead.phone} onChange={e=>setLead({...lead,phone:e.target.value})} placeholder="+92 3XX XXXXXXX" maxLength={25}/></label>
      {leadError&&<p className="tool-error" role="alert"><AlertTriangle size={17}/> {leadError}</p>}
      <button className="primary" type="submit" disabled={unlocking}>{unlocking?<><Loader2 size={17} className="spin"/> Unlocking...</>:<><LockOpen size={17}/> Unlock and humanize</>}</button>
    </form>}
  </div>;
}
