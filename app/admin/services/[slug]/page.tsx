import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,ExternalLink,RotateCcw} from 'lucide-react';
import Shell,{Flash} from '../../Shell';
import Confirm from '../../Confirm';
import {PairsField} from '../../Fields';
import {getServiceEdits} from '../../../../lib/cms';
import {services} from '../../../../lib/content';
import {saveService,resetService} from '../../actions';
export const metadata:Metadata={title:'Edit service'};

export default async function EditService({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{saved?:string;reset?:string}>}){
  const {slug}=await params;const sp=await searchParams;const base=services.find(s=>s.slug===slug);if(!base)notFound();
  const e=(await getServiceEdits())[slug]||{};const v={...base,...e};
  return <Shell active="services" roles={['editor']} title={`Edit: ${base.name}`} actions={<><a className="btn" href={`/services/${slug}`} target="_blank" rel="noopener"><ExternalLink size={16}/> View page</a><Link className="btn" href="/admin/services"><ArrowLeft size={16}/> All services</Link></>}>
    <Flash show={sp.saved==='1'}>Saved. The service page is updated.</Flash><Flash show={sp.reset==='1'}>Reset to the original content.</Flash>
    <form key={e.updatedAt||'orig'} action={saveService} className="adm-form">
      <input type="hidden" name="slug" value={slug}/>
      <fieldset><legend>Top of the page</legend>
        <div className="row2"><label>Small heading above the title<input name="eyebrow" defaultValue={v.eyebrow}/></label><label>Service name<small>Shown in menus; not editable here so links stay correct.</small><input value={base.name} disabled readOnly/></label></div>
        <label>Headline<input name="headline" defaultValue={v.headline}/></label>
        <label>Summary<small>Also used as the Google description unless you set one below.</small><textarea name="summary" rows={3} defaultValue={v.summary}/></label>
      </fieldset>
      <fieldset><legend>What the service includes</legend>
        <label>Introduction<textarea name="intro" rows={4} defaultValue={v.intro}/></label>
        <label>A good fit for<textarea name="audience" rows={3} defaultValue={v.audience}/></label>
        <div className="adm-fieldblock"><span className="adm-fieldlabel">Scope (the work involved)</span><PairsField name="offerings" value={v.offerings} cols={['Title','Description']}/></div>
        <label>Deliverables<small>One per line.</small><textarea name="deliverables" rows={6} defaultValue={v.deliverables.join('\n')}/></label>
      </fieldset>
      <fieldset><legend>FAQ</legend><PairsField name="faq" value={v.faq} cols={['Question','Answer']}/></fieldset>
      <fieldset><legend>SEO and visibility</legend>
        <label>SEO title<small>Leave empty for “{base.name} Services | Inventive Clicks”.</small><input name="seoTitle" defaultValue={e.seoTitle||''} maxLength={120}/></label>
        <label>SEO description<small>Leave empty to use the summary.</small><textarea name="seoDescription" rows={2} defaultValue={e.seoDescription||''} maxLength={320}/></label>
        <label className="check"><input type="checkbox" name="hidden" defaultChecked={Boolean(e.hidden)}/> Hide this service (removes it from the website, menus and sitemap)</label>
      </fieldset>
      <div className="form-foot"><button className="btn pri" type="submit">Save service</button><span className="muted">Long-form guide sections further down the page stay as they are.</span></div>
    </form>
    {Object.keys(e).length>0&&<form action={resetService} style={{marginTop:8}}><input type="hidden" name="slug" value={slug}/><Confirm className="btn sm" message={`Reset ${base.name} to the original content?`}><RotateCcw size={13}/> Reset to original</Confirm></form>}
  </Shell>;
}
