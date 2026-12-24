import type {Metadata} from 'next';
import Link from 'next/link';
import Shell from '../Shell';
import {getRange,sumCounts} from '../../../lib/analytics';
import {getLeads,SOURCES} from '../../../lib/leads';
export const metadata:Metadata={title:'Analytics'};

const RANGES=[7,30,90];
const COUNTRY:Record<string,string>={PK:'Pakistan',US:'United States',GB:'United Kingdom',AE:'UAE',SA:'Saudi Arabia',CA:'Canada',AU:'Australia',IN:'India',DE:'Germany',QA:'Qatar',OM:'Oman',KW:'Kuwait',BH:'Bahrain',CN:'China',SG:'Singapore',NL:'Netherlands',FR:'France',TR:'Turkey',MY:'Malaysia',XX:'Unknown',T1:'Tor'};
const host=(r?:string)=>{try{return r?new URL(r).hostname.replace(/^www\./,''):''}catch{return ''}};

function Bars({rows,total,label=(k:string)=>k,limit=10}:{rows:[string,number][];total:number;label?:(k:string)=>string;limit?:number}){
  if(!rows.length)return <p>No data yet.</p>;const max=rows[0][1]||1;
  return <ul className="adm-bars">{rows.slice(0,limit).map(([k,n])=><li key={k}><span className="adm-bar" style={{width:`${Math.max(3,n/max*100)}%`}}/><span className="adm-bar-label">{label(k)}</span><b>{n.toLocaleString()}</b><small>{total?Math.round(n/total*100):0}%</small></li>)}</ul>;
}

export default async function Analytics({searchParams}:{searchParams:Promise<{d?:string}>}){
  const sp=await searchParams;const days=RANGES.includes(Number(sp.d))?Number(sp.d):30;
  const [range,leadsAll]=await Promise.all([getRange(days),getLeads()]);
  const start=range[0].date;const leads=leadsAll.filter(l=>new Date(new Date(l.at).getTime()+5*36e5).toISOString().slice(0,10)>=start);
  const views=range.reduce((a,d)=>a+d.views,0),visitors=range.reduce((a,d)=>a+d.visitors,0);
  const leadsByDay=new Map<string,number>();for(const l of leads){const d=new Date(new Date(l.at).getTime()+5*36e5).toISOString().slice(0,10);leadsByDay.set(d,(leadsByDay.get(d)||0)+1)}
  const maxV=Math.max(1,...range.map(d=>d.views));const W=760,H=180,bw=W/range.length;
  const count=(f:(l:typeof leads[number])=>string)=>{const m=new Map<string,number>();for(const l of leads){const k=f(l)||'(unknown)';m.set(k,(m.get(k)||0)+1)}return [...m.entries()].sort((a,b)=>b[1]-a[1])};
  const devices=sumCounts(range,'devices');
  return <Shell active="analytics" roles={['editor']} title="Website analytics" actions={<div className="adm-chips" style={{margin:0}}>{RANGES.map(r=><Link key={r} href={`/admin/analytics?d=${r}`} className={days===r?'on':''}>Last {r} days</Link>)}</div>}>
    <div className="adm-stats">
      <div className="adm-stat"><span>Page views</span><strong>{views.toLocaleString()}</strong><small>last {days} days</small></div>
      <div className="adm-stat"><span>Visitors</span><strong>{visitors.toLocaleString()}</strong><small>unique per day, added up</small></div>
      <div className="adm-stat"><span>Leads</span><strong>{leads.length}</strong><small>from all forms</small></div>
      <div className="adm-stat"><span>Conversion</span><strong>{visitors?(leads.length/visitors*100).toFixed(1):'0.0'}%</strong><small>leads ÷ visitors</small></div>
    </div>
    <section className="adm-card"><h2>Traffic and leads per day</h2><p>Bars are page views; the dots mark days with leads. Hover a bar for the numbers.</p>
      <svg viewBox={`0 0 ${W} ${H+24}`} className="adm-chart" role="img" aria-label="Page views per day">
        {range.map((d,i)=>{const h=d.views/maxV*H,l=leadsByDay.get(d.date)||0;return <g key={d.date}><title>{`${d.date}: ${d.views} views, ${d.visitors} visitors, ${l} leads`}</title>
          <rect x={i*bw+bw*.15} y={H-h} width={bw*.7} height={Math.max(h,1)} rx={2} className="v"/>{l>0&&<circle cx={i*bw+bw/2} cy={Math.max(8,H-h-8)} r={Math.min(7,3+l)} className="l"/>}
          {(range.length<=31?i%Math.ceil(range.length/8)===0:i%15===0)&&<text x={i*bw+bw/2} y={H+16} textAnchor="middle">{d.date.slice(5)}</text>}</g>})}
      </svg>
    </section>
    <div className="adm-two">
      <section className="adm-card"><h2>Top pages</h2><p>Most viewed pages.</p><Bars rows={sumCounts(range,'pages')} total={views} limit={15}/></section>
      <div>
        <section className="adm-card"><h2>Where visitors come from</h2><p>Other websites that sent visitors (direct visits not shown).</p><Bars rows={sumCounts(range,'refs')} total={views}/></section>
        <section className="adm-card"><h2>Campaigns (utm_source)</h2><p>Add <code>?utm_source=facebook</code> to links you share to see them here.</p><Bars rows={sumCounts(range,'sources')} total={views}/></section>
      </div>
    </div>
    <div className="adm-two">
      <section className="adm-card"><h2>Countries</h2><Bars rows={sumCounts(range,'countries')} total={views} label={k=>COUNTRY[k]||k}/></section>
      <section className="adm-card"><h2>Devices</h2><Bars rows={devices} total={views}/></section>
    </div>
    <h2 style={{margin:'10px 0 14px'}}>Where leads come from</h2>
    <div className="adm-two">
      <section className="adm-card"><h2>By form</h2><Bars rows={count(l=>SOURCES[l.source].label)} total={leads.length}/></section>
      <section className="adm-card"><h2>By first page visited</h2><Bars rows={count(l=>l.src.landing||l.page)} total={leads.length}/></section>
    </div>
    <section className="adm-card"><h2>By website or campaign that sent them</h2><p>Leads saved before this feature was added show as unknown.</p><Bars rows={count(l=>l.src.utm?`utm: ${l.src.utm}`:host(l.src.ref)||(l.src.landing?'Direct / search':''))} total={leads.length}/></section>
  </Shell>;
}
