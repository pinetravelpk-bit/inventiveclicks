import type {Metadata} from 'next';
import Shell,{Flash} from '../Shell';
import {getSeo,SEO_PAGES} from '../../../lib/cms';
import {saveSeoAction} from '../actions';
export const metadata:Metadata={title:'SEO'};

export default async function Seo({searchParams}:{searchParams:Promise<{saved?:string}>}){
  const {saved}=await searchParams;const seo=await getSeo();
  return <Shell active="seo" roles={['editor']} title="SEO titles and descriptions">
    <Flash show={saved==='1'}>SEO saved. Search engines pick up the change on their next visit.</Flash>
    <section className="adm-card"><p>Leave a box empty to keep the page’s built-in title or description. Aim for titles under 60 characters and descriptions of 140–160 characters. Blog posts and portfolio items take their SEO from their own editors.</p></section>
    <form action={saveSeoAction} className="adm-form">
      {SEO_PAGES.map(([path,label])=>{const e=seo[path]||{};return <fieldset key={path}><legend>{label} <span className="muted" style={{fontWeight:400}}>{path}</span></legend>
        <label>Title<input type="text" name={`t:${path}`} defaultValue={e.title||''} maxLength={120} placeholder="Built-in title"/></label>
        <label>Description<textarea name={`d:${path}`} rows={2} defaultValue={e.description||''} maxLength={320} placeholder="Built-in description"/></label>
        <label className="check"><input type="checkbox" name={`n:${path}`} defaultChecked={Boolean(e.noindex)}/> Hide this page from search engines (noindex)</label>
      </fieldset>})}
      <div className="form-foot"><button className="btn pri" type="submit">Save SEO</button></div>
    </form>
  </Shell>;
}
