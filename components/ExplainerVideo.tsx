// Explainer video for a page. Videos live in DATA_DIR/videos (served by nginx at /videos/),
// listed in videos.json; a page without an entry simply shows nothing.
import fs from 'node:fs';
import path from 'node:path';
import {DATA_DIR} from '../lib/store';
import {JsonLd,siteUrl} from './StructuredData';
import {Tag} from './Inner';

type Video={title:string;description:string;duration:number;uploadDate:string};
function manifest():Record<string,Video>{
  try{return JSON.parse(fs.readFileSync(path.join(DATA_DIR,'videos','videos.json'),'utf8'))}catch{return {}}
}
const iso=(s:number)=>`PT${Math.floor(s/60)}M${Math.round(s%60)}S`;

export default function ExplainerVideo({id,label='WATCH THE EXPLAINER'}:{id:string;label?:string}){
  const v=manifest()[id];
  if(!v)return null;
  const base=`/videos/${id}-web`;
  return <section className="container inner-section explainer-video">
    <div className="section-top"><div><Tag>{label}</Tag><h2>{v.title}</h2></div><p>A {Math.max(1,Math.round(v.duration/60))}-minute overview with captions. Press play to watch.</p></div>
    <div className="ev-frame">
      <video controls preload="none" playsInline poster={base+'.jpg'} width={1920} height={1080}>
        <source src={base+'.mp4'} type="video/mp4"/>
        <track kind="captions" src={base+'.vtt'} srcLang="en" label="English"/>
      </video>
    </div>
    <JsonLd data={{'@type':'VideoObject',name:v.title,description:v.description,thumbnailUrl:siteUrl+base+'.jpg',contentUrl:siteUrl+base+'.mp4',uploadDate:v.uploadDate,duration:iso(v.duration),inLanguage:'en',publisher:{'@id':siteUrl+'/#organization'}}}/>
  </section>;
}
