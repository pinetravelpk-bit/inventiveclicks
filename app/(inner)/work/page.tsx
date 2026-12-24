import type {Metadata} from 'next';
import {withSeo} from '../../../lib/cms';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {projects} from '../../../lib/content';
import {Breadcrumb,PageHero,CTA,Tag} from '../../../components/Inner';
const baseMetadata:Metadata={title:'Our Work & Creative Concepts | Inventive Clicks',description:'Explore e-commerce, local business and SaaS concepts that demonstrate our approach to design and growth.',alternates:{canonical:'/work'}};
export default function Work(){return <><Breadcrumb items={[{label:'Our Work'}]}/><PageHero eyebrow="SELECTED CREATIVE DIRECTIONS" title="Ideas you can see. Thinking you can follow." summary="Explore how strategy, design and technology can work together across different business challenges." icon={6}/><section className="container inner-section"><div className="portfolio-note"><Tag>ILLUSTRATIVE CONCEPTS</Tag><p>These projects demonstrate possible creative directions and scopes of work. They are not verified client case studies or performance results.</p></div><div className="project-list">{projects.map(p=><Link className="project-card" key={p.slug} href={`/work/${p.slug}`}><div className={`project-image project-image-${p.index}`} role="img" aria-label={`${p.category} concept artwork`}/><div className="project-copy"><Tag>{p.category.toUpperCase()} / CONCEPT</Tag><h2>{p.name}</h2><p>{p.summary}</p><span className="card-link">Explore the concept <ArrowRight size={18}/></span></div></Link>)}</div></section><CTA title="Have a challenge of your own?" text="Let’s explore what the right combination of strategy and creative could look like for your business."/></>}

export async function generateMetadata():Promise<Metadata>{return withSeo('/work',baseMetadata)}
