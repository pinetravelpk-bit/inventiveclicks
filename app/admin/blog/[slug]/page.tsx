import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,Trash2,ExternalLink} from 'lucide-react';
import Shell,{Flash} from '../../Shell';
import Confirm from '../../Confirm';
import {getArticlesAll,type Article} from '../../../../lib/cms';
import {saveArticle,deleteArticle} from '../../actions';
export const metadata:Metadata={title:'Edit post'};

const ERR:Record<string,string>={title:'Please enter a title.',slug:'Another post already uses that web address.',body:'Please write the article body. Start each section with “## ” and a heading.',image:'That file is not a usable image (JPG, PNG or WebP up to 10 MB).'};
const ICONS=['Megaphone','Search','Target','Social','Shopping','Code','Design','Influencer','Video','Team','Cube','Paper plane'];

export default async function EditPost({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{saved?:string;e?:string}>}){
  const {slug}=await params;const {saved,e}=await searchParams;
  const isNew=slug==='new';const a=isNew?null:(await getArticlesAll()).find(x=>x.slug===slug);if(!isNew&&!a)notFound();
  const v:Partial<Article>=a||{published:new Date().toISOString().slice(0,10),category:'Marketing',icon:0,sections:[],takeaways:[]};
  const body=(v.sections||[]).map(([h,t])=>`## ${h}\n${t}`).join('\n\n');
  return <Shell active="blog" roles={['editor']} title={isNew?'New post':'Edit post'} actions={<>{a&&!a.draft&&<a className="btn" href={`/blog/${a.slug}`} target="_blank" rel="noopener"><ExternalLink size={16}/> View</a>}<Link className="btn" href="/admin/blog"><ArrowLeft size={16}/> All posts</Link></>}>
    <Flash show={saved==='1'}>Saved. {a?.draft?'This post is a draft and is not on the website yet.':'The post is live on the blog.'}</Flash><Flash show={Boolean(e&&ERR[e])} tone="err">{e?ERR[e]:''}</Flash>
    <form action={saveArticle} className="adm-form">
      <input type="hidden" name="original" value={a?.slug||''}/>
      <fieldset><legend>Post</legend>
        <label>Title<input name="title" required maxLength={200} defaultValue={v.title} placeholder="A clear headline that answers a question"/></label>
        <div className="row3"><label>Category<input name="category" defaultValue={v.category}/></label><label>Publish date<input type="date" name="published" defaultValue={v.published}/></label><label>Web address<small>Leave empty to make one from the title.</small><input name="slug" defaultValue={v.slug} placeholder="my-post-title"/></label></div>
        <label>Summary<small>One or two sentences. Shown on the blog page and used as the Google description.</small><textarea name="summary" rows={2} maxLength={400} defaultValue={v.summary}/></label>
      </fieldset>
      <fieldset><legend>Article</legend>
        <label>Body<small>Start each section with <code>## </code> and its heading on its own line, then write the paragraphs under it. A blank line starts a new paragraph.</small><textarea name="body" rows={18} defaultValue={body} placeholder={'## Start with the problem\nYour first paragraph...\n\n## Choose the audience\nNext section...'}/></label>
        <label>Key takeaways<small>One per line. Shown as a checklist beside the article.</small><textarea name="takeaways" rows={4} defaultValue={(v.takeaways||[]).join('\n')}/></label>
      </fieldset>
      <fieldset><legend>Image</legend>
        {a?.cover&&<img className="adm-preview" src={a.cover} alt="Current cover"/>}
        <label>{a?.cover?'Replace cover image':'Cover image (optional)'}<small>Cropped to 1600×900. Without one, the icon below is used.</small><input type="file" name="cover" accept="image/png,image/jpeg,image/webp"/></label>
        {a?.cover&&<label className="check"><input type="checkbox" name="removeCover"/> Remove the cover image</label>}
        <label style={{maxWidth:280}}>Icon<select name="icon" defaultValue={String(v.icon??0)}>{ICONS.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label>
      </fieldset>
      <label className="check"><input type="checkbox" name="draft" defaultChecked={Boolean(v.draft)}/> Save as draft (not shown on the website)</label>
      <div className="form-foot"><button className="btn pri" type="submit">{isNew?'Publish post':'Save changes'}</button><Link className="btn" href="/admin/blog">Cancel</Link></div>
    </form>
    {a&&<form action={deleteArticle} style={{marginTop:8}}><input type="hidden" name="slug" value={a.slug}/><Confirm message={`Delete "${a.title}"? This cannot be undone.`}><Trash2 size={14}/> Delete post</Confirm></form>}
  </Shell>;
}
