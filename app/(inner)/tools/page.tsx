import ExplainerVideo from '../../../components/ExplainerVideo';
import type {Metadata} from 'next';
import {withSeo} from '../../../lib/cms';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {Breadcrumb,PageHero,CTA,Tag,IconArt} from '../../../components/Inner';
import {BreadcrumbData} from '../../../components/StructuredData';
import {tools} from '../../../lib/tools';
const baseMetadata:Metadata={title:'Free SEO & Content Tools | Inventive Clicks',description:'Free tools from Inventive Clicks: a deep website audit for SEO, speed, security and AI search readiness, and an AI humanizer that makes AI-generated text read naturally.',alternates:{canonical:'/tools'}};
export default function Tools(){return <><BreadcrumbData items={[{name:'Free Tools',path:'/tools'}]}/><Breadcrumb items={[{label:'Free Tools'}]}/><PageHero eyebrow="FREE SEO TOOLS" title="Free tools to grow your website." summary="Practical, no-signup tools: audit your website for SEO and AI search, and turn stiff AI-generated drafts into natural, readable copy." icon={1}><Link className="primary" href={'/tools/'+tools[0].slug}>Open the tool <ArrowRight size={18}/></Link></PageHero><ExplainerVideo id="page-tools"/><section className="container inner-section"><div className="section-top"><div><Tag>AVAILABLE NOW</Tag><h2>Pick a tool.</h2></div><p>Every tool works in your browser with no account needed.</p></div><div className="inner-service-grid">{tools.map(t=><Link key={t.slug} className="service-card inner-service-card" href={'/tools/'+t.slug}><IconArt index={t.icon} className="service-icon"/><h3>{t.name}</h3><p>{t.summary}</p><span className="card-link">Use the tool <ArrowRight size={16}/></span></Link>)}</div></section><CTA title="Want us to fix it for you?" text="Our SEO and web team can turn your audit into an action plan and do the work."/></>}

export async function generateMetadata():Promise<Metadata>{return withSeo('/tools',baseMetadata)}
