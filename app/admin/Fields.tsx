'use client';
// Repeating "title + text" rows (FAQs, cards, offerings) with add, remove and reorder.
// The rows are sent to the server as JSON in a hidden input.
import {useState} from 'react';
import {Plus,ArrowUp,ArrowDown,X} from 'lucide-react';

export function PairsField({name,value,cols=['Title','Text']}:{name:string;value:[string,string][];cols?:[string,string]}){
  const [rows,setRows]=useState<[string,string][]>(value.length?value:[['','']]);
  const set=(i:number,j:0|1,v:string)=>setRows(r=>r.map((row,k)=>k===i?(j===0?[v,row[1]]:[row[0],v]) as [string,string]:row));
  const move=(i:number,d:number)=>setRows(r=>{const n=[...r];const j=i+d;if(j<0||j>=n.length)return r;[n[i],n[j]]=[n[j],n[i]];return n});
  return <div className="adm-pairs">
    <input type="hidden" name={name} value={JSON.stringify(rows)}/>
    {rows.map((row,i)=><div className="adm-pair" key={i}>
      <span className="adm-pair-n">{i+1}</span>
      <div className="adm-pair-fields">
        <input type="text" value={row[0]} placeholder={cols[0]} aria-label={`${cols[0]} ${i+1}`} onChange={e=>set(i,0,e.target.value)}/>
        <textarea rows={Math.min(6,Math.max(2,Math.ceil(row[1].length/90)))} value={row[1]} placeholder={cols[1]} aria-label={`${cols[1]} ${i+1}`} onChange={e=>set(i,1,e.target.value)}/>
      </div>
      <div className="adm-pair-tools">
        <button type="button" className="btn sm" onClick={()=>move(i,-1)} disabled={i===0} aria-label="Move up"><ArrowUp size={13}/></button>
        <button type="button" className="btn sm" onClick={()=>move(i,1)} disabled={i===rows.length-1} aria-label="Move down"><ArrowDown size={13}/></button>
        <button type="button" className="btn sm danger" onClick={()=>setRows(r=>r.length>1?r.filter((_,k)=>k!==i):[['','']])} aria-label="Remove"><X size={13}/></button>
      </div>
    </div>)}
    <button type="button" className="btn sm" onClick={()=>setRows(r=>[...r,['','']])}><Plus size={13}/> Add {cols[0].toLowerCase()}</button>
  </div>;
}
