import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,ExternalLink,RotateCcw} from 'lucide-react';
import Shell,{Flash} from '../../Shell';
import Confirm from '../../Confirm';
import {PairsField} from '../../Fields';
import {getPlatformEdits} from '../../../../lib/cms';
import {platforms} from '../../../../lib/platforms';
import {savePlatform,resetPlatform} from '../../actions';
export const metadata:Metadata={title:'Edit platform'};

export default async function EditPlatform({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{saved?:string;reset?:string}>}){
  const {slug}=await params;const sp=await searchParams;const base=platforms.find(p=>p.slug===slug);if(!base)notFound();
  const e=(await getPlatformEdits())[slug]||{};const v={...base,...e};
  const L=({n,l,list}:{n:string;l:string;list:string[]})=><label>{l}<small>One per line.</small><textarea name={n} rows={6} defaultValue={list.join('\n')}/></label>;
  return <Shell active="services" roles={['editor']} title={`Edit: ${base.name} marketing`} actions={<><a className="btn" href={`/platforms/${slug}`} target="_blank" rel="noopener"><ExternalLink size={16}/> View page</a><Link className="btn" href="/admin/services"><ArrowLeft size={16}/> All pages</Link></>}>
    <Flash show={sp.saved==='1'}>Saved. The platform page is updated.</Flash><Flash show={sp.reset==='1'}>Reset to the original content.</Flash>
    <form key={e.updatedAt||'orig'} action={savePlatform} className="adm-form">
      <input type="hidden" name="slug" value={slug}/>
      <fieldset><legend>Top of the page</legend>
        <label>Headline<input name="headline" defaultValue={v.headline}/></label>
        <label>Summary<textarea name="summary" rows={3} defaultValue={v.summary}/></label>
      </fieldset>
      <fieldset><legend>What we do on {base.name}</legend>
        <div className="row3"><L n="organic" l="Organic" list={v.organic}/><L n="paid" l="Paid" list={v.paid}/><L n="optimization" l="Optimization" list={v.optimization}/></div>
        <label>Note<textarea name="note" rows={3} defaultValue={v.note}/></label>
      </fieldset>
      <fieldset><legend>FAQ</legend><PairsField name="faq" value={v.faq} cols={['Question','Answer']}/></fieldset>
      <fieldset><legend>SEO and visibility</legend>
        <label>SEO title<input name="seoTitle" defaultValue={e.seoTitle||''} maxLength={120} placeholder={`${base.name} Marketing, Ads & Optimization | Inventive Clicks`}/></label>
        <label>SEO description<small>Leave empty to use the summary.</small><textarea name="seoDescription" rows={2} defaultValue={e.seoDescription||''} maxLength={320}/></label>
        <label className="check"><input type="checkbox" name="hidden" defaultChecked={Boolean(e.hidden)}/> Hide this page (removes it from the website, menus and sitemap)</label>
      </fieldset>
      <div className="form-foot"><button className="btn pri" type="submit">Save page</button></div>
    </form>
    {Object.keys(e).length>0&&<form action={resetPlatform} style={{marginTop:8}}><input type="hidden" name="slug" value={slug}/><Confirm className="btn sm" message={`Reset ${base.name} to the original content?`}><RotateCcw size={13}/> Reset to original</Confirm></form>}
  </Shell>;
}
