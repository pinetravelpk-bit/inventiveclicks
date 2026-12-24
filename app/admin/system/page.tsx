import type {Metadata} from 'next';
import {Download,Trash2,ArrowRight} from 'lucide-react';
import Shell,{Flash} from '../Shell';
import Confirm from '../Confirm';
import {getRedirects} from '../../../lib/redirects';
import {pkTime} from '../../../lib/admin';
import {addRedirect,deleteRedirect} from '../actions';
export const metadata:Metadata={title:'Backups & redirects'};

const R:Record<string,[string,'ok'|'err']>={added:['Redirect saved. It works within a few seconds.','ok'],removed:['Redirect removed.','ok'],bad:['Enter an old address (not the home page, /admin or /api) and where it should go.','err'],loop:['A page cannot redirect to itself.','err']};

export default async function System({searchParams}:{searchParams:Promise<{r?:string}>}){
  const {r}=await searchParams;const list=await getRedirects();
  return <Shell active="system" title="Backups & redirects">
    <section className="adm-card"><h2>Backup</h2>
      <p>Downloads every lead, setting, portfolio project, blog post, SEO entry, redirect and analytics day as one compressed file. Keep a copy somewhere safe, for example once a month. Passwords and the email password are not included; uploaded images stay on the server.</p>
      <div className="adm-quick"><a className="btn pri" href="/admin/backup"><Download size={16}/> Download backup</a></div>
    </section>
    <section className="adm-card" id="redirects"><h2>Redirects</h2>
      <p>Send visitors and Google from an old address to a new one, for example after renaming a page or moving from an old website. Use 301 for permanent moves (keeps SEO value) and 302 for temporary ones.</p>
      {r&&R[r]&&<p className={`adm-flash ${R[r][1]}`}>{R[r][0]}</p>}
      <form key={list.length} action={addRedirect} className="adm-form" style={{marginBottom:18}}>
        <div className="row3"><label>Old address<input name="from" required placeholder="/old-page or https://inventiveclicks.com/old-page"/></label><label>New address<input name="to" required placeholder="/services/seo or https://…"/></label><label>Type<select name="code" defaultValue="301"><option value="301">301 Permanent</option><option value="302">302 Temporary</option></select></label></div>
        <label>Note (optional)<input name="note" maxLength={120} placeholder="Why this redirect exists"/></label>
        <div className="adm-quick"><button className="btn pri" type="submit">Add redirect</button></div>
      </form>
      {list.length?<div className="adm-table-wrap"><table><thead><tr><th>From</th><th></th><th>To</th><th>Type</th><th>Added</th><th></th></tr></thead><tbody>
        {list.map(x=><tr key={x.from}><td><code>{x.from}</code>{x.note&&<small>{x.note}</small>}</td><td><ArrowRight size={14}/></td><td><code>{x.to}</code></td><td>{x.code}</td><td className="muted">{pkTime(x.createdAt)}</td>
          <td><form action={deleteRedirect}><input type="hidden" name="from" value={x.from}/><Confirm message={`Remove the redirect from ${x.from}?`}><Trash2 size={13}/></Confirm></form></td></tr>)}
      </tbody></table></div>:<p>No redirects yet.</p>}
    </section>
  </Shell>;
}
