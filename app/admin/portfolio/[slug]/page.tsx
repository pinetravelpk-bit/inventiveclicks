import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,Trash2} from 'lucide-react';
import Shell,{Flash} from '../../Shell';
import Confirm from '../../Confirm';
import {getPortfolioAll,shotUrl,type PortfolioItem} from '../../../../lib/cms';
import {sectors} from '../../../../lib/portfolio';
import {savePortfolioItem,deletePortfolioItem} from '../../actions';
export const metadata:Metadata={title:'Edit project'};

const ERR:Record<string,string>={name:'Please enter the project name.',slug:'Another project already uses that web address. Choose a different one.',image:'That file is not a usable image (JPG, PNG or WebP up to 10 MB).'};

export default async function EditProject({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{saved?:string;e?:string}>}){
  const {slug}=await params;const {saved,e}=await searchParams;
  const isNew=slug==='new';const p=isNew?null:(await getPortfolioAll()).find(x=>x.slug===slug);if(!isNew&&!p)notFound();
  const v:Partial<PortfolioItem>=p||{sector:'business',accent:'#6d4ce0',features:[]};
  return <Shell active="portfolio" roles={['editor']} title={isNew?'Add project':`Edit: ${p!.name}`} actions={<Link className="btn" href="/admin/portfolio"><ArrowLeft size={16}/> All projects</Link>}>
    <Flash show={saved==='1'}>Saved. The portfolio page is updated.</Flash><Flash show={Boolean(e&&ERR[e])} tone="err">{e?ERR[e]:''}</Flash>
    <form action={savePortfolioItem} className="adm-form">
      <input type="hidden" name="original" value={p?.slug||''}/>
      <fieldset><legend>Project</legend>
        <div className="row2"><label>Project name<input name="name" required defaultValue={v.name} placeholder="e.g. Kaghan Naran"/></label><label>Short ID<small>Lowercase, used for image names. Leave empty to make one from the name.</small><input name="slug" defaultValue={v.slug} placeholder="kaghan-naran"/></label></div>
        <div className="row3"><label>Category<select name="sector" defaultValue={v.sector}>{sectors.filter(s=>s.id!=='all').map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><label>Market / location<input name="market" defaultValue={v.market} placeholder="Islamabad, Pakistan"/></label><label>Platform<input name="platform" defaultValue={v.platform} placeholder="Next.js, WordPress, Custom build"/></label></div>
        <label>Summary<small>One or two sentences about what the website does. No client links are published.</small><textarea name="summary" rows={3} defaultValue={v.summary}/></label>
        <label>Key features<small>One per line, up to 8.</small><textarea name="features" rows={4} defaultValue={(v.features||[]).join('\n')}/></label>
        <label style={{maxWidth:260}}>Accent colour<small>Used for the browser frame.</small><input type="color" name="accent" defaultValue={v.accent}/></label>
        <label className="check"><input type="checkbox" name="hidden" defaultChecked={Boolean(v.hidden)}/> Hide this project from the website</label>
      </fieldset>
      <fieldset><legend>Screenshot</legend>
        {p&&<img className="adm-preview" src={shotUrl(p,'lg')} alt="Current screenshot"/>}
        <label>{p?'Replace screenshot':'Upload screenshot'}<small>A desktop homepage screenshot, ideally 1440×900 or larger. It is cropped from the top to 1440×900 and 800×500 automatically.</small><input type="file" name="image" accept="image/png,image/jpeg,image/webp"/></label>
      </fieldset>
      <div className="form-foot"><button className="btn pri" type="submit">{isNew?'Add project':'Save changes'}</button><Link className="btn" href="/admin/portfolio">Cancel</Link></div>
    </form>
    {p&&<form action={deletePortfolioItem} style={{marginTop:8}}><input type="hidden" name="slug" value={p.slug}/><Confirm message={`Delete "${p.name}" from the portfolio? This cannot be undone.`}><Trash2 size={14}/> Delete project</Confirm></form>}
  </Shell>;
}
