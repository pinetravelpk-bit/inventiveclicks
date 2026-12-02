'use client';
import {useEffect,useRef,useState} from 'react';
import {AlertTriangle,Check,Copy,Loader2,LockOpen,RotateCcw,Sparkles,Wand2} from 'lucide-react';

const TONES=[
  ['standard','Standard','Clear, natural everyday writing.'],
  ['casual','Casual','Relaxed and conversational.'],
  ['professional','Professional','Polished, for business and clients.'],
  ['academic','Academic','Formal, for essays and reports.'],
  ['simple','Simple','Plain English anyone can follow.'],
] as const;
type Tone=typeof TONES[number][0];
const FREE_WORDS=300,MAX_WORDS=1500,MIN_WORDS=20;
const TOKEN_KEY='ic-humanizer-token',LEAD_KEY='ic-audit-lead';
const countWords=(s:string)=>(s.trim().match(/\S+/g)||[]).length;
const read=(k:string)=>{try{return localStorage.getItem(k)}catch{return null}};
const write=(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{/* storage unavailable */}};

export default function AiHumanizer(){
  const [input,setInput]=useState(''),[tone,setTone]=useState<Tone>('standard');
  const [output,setOutput]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false);
  const [token,setToken]=useState(''),[gate,setGate]=useState(false);
  const [lead,setLead]=useState({name:'',email:'',phone:''}),[unlocking,setUnlocking]=useState(false),[leadError,setLeadError]=useState('');
  const abort=useRef<AbortController|null>(null);
  const outRef=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const t=read(TOKEN_KEY);if(t&&Number(t.split('.')[0])>Date.now())setToken(t);
    try{const l=JSON.parse(read(LEAD_KEY)||'null');if(l&&typeof l==='object')setLead(p=>({name:String(l.name||p.name),email:String(l.email||p.email),phone:String(l.phone||p.phone)}))}catch{/* ignore */}
    return()=>abort.current?.abort();
  },[]);

  const words=countWords(input),limit=token?MAX_WORDS:FREE_WORDS;
  const over=words>limit,outWords=countWords(output);

  async function run(useToken=token){
    if(busy)return;
    setError('');setCopied(false);
    if(words<MIN_WORDS){setError(`Please paste at least ${MIN_WORDS} words.`);return}
    if(words>(useToken?MAX_WORDS:FREE_WORDS)){if(!useToken){setGate(true);return}setError(`Please keep each rewrite under ${MAX_WORDS.toLocaleString()} words.`);return}
    setBusy(true);setOutput('');setGate(false);
    const ctrl=new AbortController();abort.current=ctrl;
    try{
      const res=await fetch('/api/tools/humanize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:input,tone,token:useToken||undefined}),signal:ctrl.signal});
      if(!res.ok||!res.body){
        const data=await res.json().catch(()=>({error:'Something went wrong. Please try again.'}));
        if(data.gate&&!useToken)setGate(true);
        setError(data.error||'Something went wrong. Please try again.');return;
      }
      const reader=res.body.getReader();const dec=new TextDecoder();let buf='',text='';
      for(;;){
        const {value,done}=await reader.read();if(done)break;
        buf+=dec.decode(value,{stream:true});
        let i;while((i=buf.indexOf('\n'))>=0){
          const line=buf.slice(0,i);buf=buf.slice(i+1);if(!line.trim())continue;
          const msg=JSON.parse(line) as {t?:string;error?:string;done?:boolean};
          if(msg.t){text+=msg.t;setOutput(text)}
          if(msg.error)setError(msg.error);
        }
      }
      setTimeout(()=>outRef.current?.scrollIntoView({behavior:'smooth',block:'nearest'}),50);
    }catch(e){if((e as Error).name!=='AbortError')setError('Connection lost. Please try again.')}
    finally{setBusy(false);abort.current=null}
  }

  async function unlock(e:React.FormEvent){
    e.preventDefault();setLeadError('');setUnlocking(true);
    try{
      const res=await fetch('/api/tools/humanize/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(lead)});
      const data=await res.json().catch(()=>({}));
      if(!res.ok||!data.token){setLeadError(data.error||'Please check your details and try again.');return}
      write(TOKEN_KEY,data.token);write(LEAD_KEY,JSON.stringify(lead));
      setToken(data.token);setGate(false);setError('');
      void run(data.token);
    }catch{setLeadError('Connection lost. Please try again.')}
    finally{setUnlocking(false)}
  }

  async function copy(){try{await navigator.clipboard.writeText(output);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{setError('Copy failed. Select the text and copy it manually.')}}

  return <div className="hz-tool">
    <div className="hz-tones" role="radiogroup" aria-label="Writing tone">
      {TONES.map(([id,label,hint])=><button key={id} type="button" role="radio" aria-checked={tone===id} className={tone===id?'active':''} onClick={()=>setTone(id)} title={hint}>{label}</button>)}
    </div>
    <div className="hz-panes">
      <div className="hz-pane">
        <div className="hz-head"><label htmlFor="hz-input">Your text</label><span className={over?'hz-count over':'hz-count'}>{words.toLocaleString()} / {limit.toLocaleString()} words</span></div>
        <textarea id="hz-input" value={input} onChange={e=>setInput(e.target.value)} placeholder="Paste your AI-generated or stiff-sounding text here..." spellCheck/>
        <div className="hz-actions">
          <button className="primary" type="button" onClick={()=>run()} disabled={busy||!input.trim()}>{busy?<><Loader2 size={17} className="spin"/> Humanizing...</>:<><Wand2 size={17}/> Humanize text</>}</button>
          {input&&!busy&&<button type="button" className="hz-clear" onClick={()=>{setInput('');setOutput('');setError('')}}>Clear</button>}
          <small>{token?<><LockOpen size={13}/> Unlocked: up to {MAX_WORDS.toLocaleString()} words per rewrite</>:<>Free: up to {FREE_WORDS} words, {5} rewrites a day</>}</small>
        </div>
      </div>
      <div className="hz-pane hz-out" ref={outRef} aria-live="polite">
        <div className="hz-head"><span>Humanized text</span>{output&&<span className="hz-count">{outWords.toLocaleString()} words</span>}</div>
        <div className={'hz-result'+(output?'':' empty')}>{output||(busy?'Rewriting...':'Your natural, human-sounding version will appear here.')}{busy&&output&&<span className="hz-caret"/>}</div>
        {output&&!busy&&<div className="hz-actions">
          <button type="button" className="outline" onClick={copy}>{copied?<><Check size={16}/> Copied</>:<><Copy size={16}/> Copy text</>}</button>
          <button type="button" className="outline" onClick={()=>run()}><RotateCcw size={16}/> Rewrite again</button>
        </div>}
      </div>
    </div>
    {error&&<p className="tool-error" role="alert"><AlertTriangle size={17}/> {error}</p>}
    {gate&&!token&&<form className="brief-form hz-gate" onSubmit={unlock}>
      <div><Sparkles size={22}/><h3>Humanize up to {MAX_WORDS.toLocaleString()} words at a time</h3><p>Add your name, email and phone number to unlock longer rewrites and 25 rewrites a day, free. Our team may contact you once about content or SEO help; see our privacy policy.</p></div>
      <label>Full name<input required autoComplete="name" value={lead.name} onChange={e=>setLead({...lead,name:e.target.value})} placeholder="Your name" maxLength={100}/></label>
      <label>Email address<input required type="email" autoComplete="email" value={lead.email} onChange={e=>setLead({...lead,email:e.target.value})} placeholder="you@company.com" maxLength={254}/></label>
      <label>Phone or WhatsApp<input required type="tel" autoComplete="tel" value={lead.phone} onChange={e=>setLead({...lead,phone:e.target.value})} placeholder="+92 3XX XXXXXXX" maxLength={25}/></label>
      {leadError&&<p className="tool-error" role="alert"><AlertTriangle size={17}/> {leadError}</p>}
      <button className="primary" type="submit" disabled={unlocking}>{unlocking?<><Loader2 size={17} className="spin"/> Unlocking...</>:<><LockOpen size={17}/> Unlock and humanize</>}</button>
    </form>}
  </div>;
}
