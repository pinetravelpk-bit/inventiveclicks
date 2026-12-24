import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,ExternalLink,RotateCcw} from 'lucide-react';
import Shell,{Flash} from '../../Shell';
import Confirm from '../../Confirm';
import {PairsField} from '../../Fields';
import {PAGES,DEFAULTS,getSaved,type Field} from '../../../../lib/blocks';
import {savePageBlocks,resetPageBlocks} from '../../actions';
export const metadata:Metadata={title:'Edit page text'};

function Input({f,value,edited}:{f:Field;value:unknown;edited:boolean}){
  const label=<>{f.label} {edited&&<span className="badge edited">edited</span>}{f.help&&<small>{f.help}</small>}</>;
  if(f.type==='pairs')return <div className="adm-fieldblock"><span className="adm-fieldlabel">{label}</span><PairsField name={f.key} value={value as [string,string][]} cols={f.cols}/></div>;
  if(f.type==='paragraphs')return <label>{label}<small>Leave a blank line between paragraphs.</small><textarea name={f.key} rows={8} defaultValue={(value as string[]).join('\n\n')}/></label>;
  if(f.type==='lines')return <label>{label}<small>One item per line.</small><textarea name={f.key} rows={6} defaultValue={(value as string[]).join('\n')}/></label>;
  if(f.type==='longtext')return <label>{label}<textarea name={f.key} rows={4} defaultValue={String(value)}/></label>;
  return <label>{label}<input name={f.key} defaultValue={String(value)}/></label>;
}

export default async function EditPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string;reset?:string}>}){
  const {id}=await params;const sp=await searchParams;const page=PAGES.find(p=>p.id===id);if(!page)notFound();
  const saved=await getSaved();const stamp=JSON.stringify(page.sections.flatMap(s=>s.fields.map(f=>saved[f.key]??''))).length;
  return <Shell active="pages" roles={['editor']} title={`Edit: ${page.label}`} actions={<><a className="btn" href={page.url} target="_blank" rel="noopener"><ExternalLink size={16}/> View page</a><Link className="btn" href="/admin/pages"><ArrowLeft size={16}/> Back</Link></>}>
    <Flash show={sp.saved==='1'}>Saved. The {page.label.toLowerCase()} is updated.</Flash><Flash show={sp.reset==='1'}>Reset to the original text.</Flash>
    <form key={stamp} action={savePageBlocks} className="adm-form">
      <input type="hidden" name="page" value={page.id}/>
      {page.sections.map(s=><fieldset key={s.title}><legend>{s.title}</legend>
        {s.fields.map(f=><Input key={f.key} f={f} value={f.key in saved?saved[f.key]:DEFAULTS[f.key]} edited={f.key in saved}/>)}
      </fieldset>)}
      <div className="form-foot"><button className="btn pri" type="submit">Save {page.label.toLowerCase()}</button><span className="muted">Changes go live straight away.</span></div>
    </form>
    <form action={resetPageBlocks} style={{marginTop:8}}><input type="hidden" name="page" value={page.id}/><Confirm className="btn sm" message={`Reset all ${page.label.toLowerCase()} text to the original wording?`}><RotateCcw size={13}/> Reset to original</Confirm></form>
  </Shell>;
}
