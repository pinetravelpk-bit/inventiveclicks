// Small helpers shared by the admin pages.
export const adminHeaders={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};

export function csvResponse(name:string,head:string[],rows:unknown[][]){
  // Prefix cells that start with = + - @ so spreadsheet apps never run them as formulas.
  const q=(v:unknown)=>{let x=String(v??'');if(/^[=+\-@]/.test(x))x="'"+x;return `"${x.replace(/"/g,'""')}"`};
  const csv=[head.map(q).join(','),...rows.map(r=>r.map(q).join(','))].join('\n');
  return new Response('\ufeff'+csv,{headers:{...adminHeaders,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="${name}-${new Date().toISOString().slice(0,10)}.csv"`}});
}

export const pkTime=(iso:string)=>{const d=new Date(iso);return isNaN(+d)?'':d.toLocaleString('en-GB',{timeZone:'Asia/Karachi',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})};
export const ago=(iso:string)=>{const s=(Date.now()-new Date(iso).getTime())/1000;if(s<60)return 'just now';if(s<3600)return `${Math.floor(s/60)} min ago`;if(s<86400)return `${Math.floor(s/3600)} h ago`;const d=Math.floor(s/86400);return d<30?`${d} day${d>1?'s':''} ago`:pkTime(iso).slice(0,11)};
export const slugify=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g,'').trim().replace(/[\s_]+/g,'-').replace(/-+/g,'-').slice(0,80);
export const lines=(v:FormDataEntryValue|null)=>String(v??'').split('\n').map(x=>x.trim()).filter(Boolean);
export const field=(f:FormData,k:string,max=500)=>String(f.get(k)??'').trim().slice(0,max);
