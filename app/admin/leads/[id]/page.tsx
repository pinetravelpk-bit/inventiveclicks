import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ArrowLeft,Phone,Mail,MessageCircle,Trash2} from 'lucide-react';
import Shell,{Flash} from '../../Shell';
import Confirm from '../../Confirm';
import {getLead,SOURCES,STATUSES,statusLabel,isDue,today} from '../../../../lib/leads';
import {getUsers,currentUser} from '../../../../lib/auth';
import {pkTime,ago} from '../../../../lib/admin';
import {digits} from '../../../../lib/settings';
import {setLeadStatus,addLeadNote,deleteLead,setLeadFollowUp} from '../../actions';
export const metadata:Metadata={title:'Lead'};

const link=(v:string)=>/^https?:\/\//i.test(v)||/^[\w-]+\.[a-z]{2,}(\/|$)/i.test(v)?<a href={/^https?:/i.test(v)?v:`https://${v}`} target="_blank" rel="noopener nofollow">{v}</a>:v;

export default async function LeadPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string}>}){
  const {id}=await params;const {saved}=await searchParams;const [l,users,me]=await Promise.all([getLead(id),getUsers(),currentUser()]);if(!l)notFound();
  const team=[{id:'owner',name:'Owner'},...users.filter(u=>u.active&&(u.role==='admin'||u.role==='sales')).map(u=>({id:u.id,name:u.name}))];
  const wa=digits(l.whatsapp||l.phone).replace(/^0/,'92');
  const hello=encodeURIComponent(`Hello ${l.name.split(' ')[0]}, this is Inventive Clicks. Thank you for getting in touch.`);
  return <Shell active="leads" roles={['sales']} title={l.name||'Lead'} actions={<Link className="btn" href="/admin/leads"><ArrowLeft size={16}/> All leads</Link>}>
    <Flash show={saved==='status'}>Status updated.</Flash><Flash show={saved==='note'}>Note added.</Flash><Flash show={saved==='followup'}>Follow-up saved.</Flash>
    {isDue(l)&&<p className="adm-flash err">Follow-up was due {l.followUp===today()?'today':`on ${l.followUp}`}.</p>}
    <div className="adm-two">
      <div>
        <section className="adm-card">
          <h2>{SOURCES[l.source].label}</h2><p>Received {pkTime(l.at)} ({ago(l.at)}), Pakistan time.</p>
          <dl className="adm-dl">
            <dt>Name</dt><dd>{l.name}</dd>
            {l.email&&<><dt>Email</dt><dd><a href={`mailto:${l.email}`}>{l.email}</a></dd></>}
            {l.phone&&<><dt>Phone</dt><dd><a href={`tel:${l.phone.replace(/[^\d+]/g,'')}`}>{l.phone}</a></dd></>}
            {l.fields.map(([k,v])=><div key={k} style={{display:'contents'}}><dt>{k}</dt><dd>{link(v)}</dd></div>)}
          </dl>
          <div className="adm-quick">
            {l.phone&&<a className="btn" href={`tel:${l.phone.replace(/[^\d+]/g,'')}`}><Phone size={15}/> Call</a>}
            {wa.length>=10&&<a className="btn wa" href={`https://wa.me/${wa}?text=${hello}`} target="_blank" rel="noopener"><MessageCircle size={15}/> WhatsApp</a>}
            {l.email&&<a className="btn" href={`mailto:${l.email}?subject=${encodeURIComponent('Your enquiry with Inventive Clicks')}&body=${hello}`}><Mail size={15}/> Email</a>}
          </div>
        </section>
        <section className="adm-card"><h2>How they found us</h2><p>Their first visit before sending the form.</p>
          {l.src.landing||l.src.ref||l.src.utm?<dl className="adm-dl" style={{marginTop:10}}>
            {l.src.landing&&<><dt>First page</dt><dd>{l.src.landing}</dd></>}
            <dt>Came from</dt><dd>{l.src.ref?link(l.src.ref):'Direct visit or search'}</dd>
            {l.src.utm&&<><dt>Campaign</dt><dd>{l.src.utm}</dd></>}
          </dl>:<p>Not recorded (this lead arrived before tracking was added).</p>}
        </section>
      </div>
      <div>
        <section className="adm-card"><h2>Status</h2><p>Track where this lead is.</p>
          <form key={l.status} action={setLeadStatus} className="adm-filters" style={{margin:0}}><input type="hidden" name="id" value={l.id}/>
            <select name="status" defaultValue={l.status}>{STATUSES.map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}</select><button className="btn pri" type="submit">Save</button></form>
        </section>
        <section className="adm-card"><h2>Follow-up</h2><p>When to contact them next. Due leads show on the dashboard and under “Follow-up due”.</p>
          {/* key: remount after a save so the boxes show the saved values */}
          <form key={`${l.followUp}|${l.assignedTo}`} action={setLeadFollowUp} className="adm-form"><input type="hidden" name="id" value={l.id}/>
            <div className="row2"><label>Date<input type="date" name="followUp" defaultValue={l.followUp}/></label>
              <label>Assigned to<select name="assignedTo" defaultValue={l.assignedTo||me?.id||''}><option value="">Nobody</option>{team.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label></div>
            <div className="adm-quick" style={{margin:0}}><button className="btn pri" type="submit">Save follow-up</button></div>
          </form>
          <div className="adm-quick">
            {([['Tomorrow','1'],['In 3 days','3'],['Next week','7'],...(l.followUp?[['Clear','clear']]:[])] as [string,string][]).map(([lab,q])=><form key={lab} action={setLeadFollowUp}>
              <input type="hidden" name="id" value={l.id}/><input type="hidden" name="quick" value={q}/><input type="hidden" name="assignedTo" value={l.assignedTo||me?.id||''}/>
              <button className="btn sm" type="submit">{lab}</button></form>)}
          </div>
        </section>
        <section className="adm-card"><h2>Notes</h2><p>Calls, follow-ups and anything to remember. Only the team sees these.</p>
          <div className="adm-notes">{l.notes.length?l.notes.map((n,i)=><div className="adm-note" key={i}><small>{pkTime(n.at)}{n.by?` · ${n.by}`:''}</small>{n.text}</div>):<p>No notes yet.</p>}</div>
          <form key={l.notes.length} action={addLeadNote} className="adm-form"><input type="hidden" name="id" value={l.id}/><textarea name="note" rows={3} placeholder="e.g. Called on Monday, sending a proposal by Friday" required/><button className="btn pri" type="submit">Add note</button></form>
        </section>
        <section className="adm-card"><h2>Delete</h2><p>Removes the lead from this list.</p>
          <form action={deleteLead}><input type="hidden" name="id" value={l.id}/><Confirm message="Delete this lead? It will disappear from the list."><Trash2 size={14}/> Delete lead</Confirm></form>
        </section>
      </div>
    </div>
  </Shell>;
}
