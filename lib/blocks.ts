// Editable text blocks for the home and about pages (/admin/pages). Each field has a
// default from the code; saved changes live in DATA_DIR/blocks.json and override it.
import {cache} from 'react';
import {readJson,writeJson} from './store';
import * as H from './home-content';
import * as P from './page-content';

export type FieldType='text'|'longtext'|'paragraphs'|'lines'|'pairs';
export type Field={key:string;label:string;type:FieldType;help?:string;cols?:[string,string]};
type Pair=[string,string];
const QA:[string,string]=['Question','Answer'],TT:[string,string]=['Title','Text'];

const ABOUT_TITLE='Marketing, design and development with a shared brief.';
const ABOUT_SUMMARY='Inventive Clicks supports marketing, websites, creative work and remote staffing. We begin by agreeing what the project needs to achieve and who is responsible for each part.';

export const PAGES:{id:'home'|'about';label:string;url:string;sections:{title:string;fields:Field[]}[]}[]=[
  {id:'home',label:'Home page',url:'/',sections:[
    {title:'Hero',fields:[{key:'home.heroLead',label:'Introduction under the headline',type:'longtext'}]},
    {title:'Why choose us',fields:[{key:'home.whyIntro',label:'Intro paragraphs',type:'paragraphs'},{key:'home.whyUs',label:'Reasons (cards)',type:'pairs',cols:TT}]},
    {title:'Industries',fields:[{key:'home.industries',label:'Industries',type:'pairs',cols:['Industry','Description'],help:'The service links under each card stay as they are.'}]},
    {title:'AI search section',fields:[{key:'home.aiSearch.intro',label:'Intro',type:'longtext'},{key:'home.aiSearch.points',label:'Points',type:'pairs',cols:TT},{key:'home.aiSearch.close',label:'Closing text',type:'longtext'}]},
    {title:'Pakistan & USA section',fields:[{key:'home.local.intro',label:'Intro',type:'longtext'},{key:'home.local.points',label:'Points',type:'lines'}]},
    {title:'Promo cards',fields:[{key:'home.toolsPromo.title',label:'Free tool card: title',type:'text'},{key:'home.toolsPromo.text',label:'Free tool card: text',type:'longtext'},{key:'home.influencerPromo.title',label:'Influencer card: title',type:'text'},{key:'home.influencerPromo.text',label:'Influencer card: text',type:'longtext'}]},
    {title:'FAQ',fields:[{key:'home.homeFaq',label:'Questions and answers',type:'pairs',cols:QA,help:'Also published as FAQ structured data for Google and AI search.'}]},
  ]},
  {id:'about',label:'About page',url:'/about',sections:[
    {title:'Hero',fields:[{key:'about.heroTitle',label:'Headline',type:'text'},{key:'about.heroSummary',label:'Summary',type:'longtext'}]},
    {title:'Our story',fields:[{key:'about.aboutStory',label:'Story sections',type:'pairs',cols:['Heading','Text']}]},
    {title:'How we work',fields:[{key:'about.aboutValues',label:'Values',type:'pairs',cols:TT},{key:'about.aboutEngagement',label:'Engagement steps',type:'pairs',cols:TT},{key:'about.aboutCapabilities',label:'Capabilities',type:'pairs',cols:TT}]},
    {title:'Industries and commitments',fields:[{key:'about.aboutIndustries',label:'Industries',type:'lines'},{key:'about.aboutCommitments',label:'Commitments',type:'pairs',cols:TT}]},
    {title:'Pakistan-based, globally capable',fields:[{key:'about.aboutGlobal',label:'Paragraphs',type:'paragraphs'}]},
    {title:'What we do not do',fields:[{key:'about.aboutNotDo',label:'Paragraphs',type:'paragraphs'}]},
    {title:'FAQ',fields:[{key:'about.aboutFaq',label:'Main questions',type:'pairs',cols:QA},{key:'about.aboutMoreFaq',label:'More questions',type:'pairs',cols:QA},{key:'about.aboutLastFaq',label:'Extra questions',type:'pairs',cols:QA}]},
  ]},
];

export const DEFAULTS:Record<string,unknown>={
  'home.heroLead':H.heroLead,'home.whyIntro':H.whyIntro,'home.whyUs':H.whyUs,'home.industries':H.industries.map(i=>[i.name,i.text]),
  'home.aiSearch.intro':H.aiSearch.intro,'home.aiSearch.points':H.aiSearch.points,'home.aiSearch.close':H.aiSearch.close,
  'home.local.intro':H.local.intro,'home.local.points':H.local.points,
  'home.toolsPromo.title':H.toolsPromo.title,'home.toolsPromo.text':H.toolsPromo.text,'home.influencerPromo.title':H.influencerPromo.title,'home.influencerPromo.text':H.influencerPromo.text,
  'home.homeFaq':H.homeFaq,
  'about.heroTitle':ABOUT_TITLE,'about.heroSummary':ABOUT_SUMMARY,'about.aboutStory':P.aboutStory,'about.aboutValues':P.aboutValues,'about.aboutEngagement':P.aboutEngagement,
  'about.aboutCapabilities':P.aboutCapabilities,'about.aboutIndustries':P.aboutIndustries,'about.aboutCommitments':P.aboutCommitments,'about.aboutGlobal':P.aboutGlobal,
  'about.aboutNotDo':P.aboutNotDo,'about.aboutFaq':P.aboutFaq,'about.aboutMoreFaq':P.aboutMoreFaq,'about.aboutLastFaq':P.aboutLastFaq,
};

export const getSaved=()=>readJson<Record<string,unknown>>('blocks.json',{});
export const saveBlocks=(b:Record<string,unknown>)=>writeJson('blocks.json',b);

export const getBlocks=cache(async()=>{
  const saved=await getSaved();const v=<T,>(k:string)=>(k in saved?saved[k]:DEFAULTS[k]) as T;
  const industries=v<Pair[]>('home.industries').map(([name,text],i)=>({name,text,links:H.industries.find(x=>x.name===name)?.links||H.industries[i]?.links||[]}));
  return{
    home:{heroLead:v<string>('home.heroLead'),whyIntro:v<string[]>('home.whyIntro'),whyUs:v<Pair[]>('home.whyUs'),industries,
      aiSearch:{intro:v<string>('home.aiSearch.intro'),points:v<Pair[]>('home.aiSearch.points'),close:v<string>('home.aiSearch.close')},
      local:{...H.local,intro:v<string>('home.local.intro'),points:v<string[]>('home.local.points')},
      homeFaq:v<Pair[]>('home.homeFaq'),toolsPromo:{title:v<string>('home.toolsPromo.title'),text:v<string>('home.toolsPromo.text')},
      influencerPromo:{title:v<string>('home.influencerPromo.title'),text:v<string>('home.influencerPromo.text')}},
    about:{heroTitle:v<string>('about.heroTitle'),heroSummary:v<string>('about.heroSummary'),aboutStory:v<Pair[]>('about.aboutStory'),aboutValues:v<Pair[]>('about.aboutValues'),
      aboutEngagement:v<Pair[]>('about.aboutEngagement'),aboutCapabilities:v<Pair[]>('about.aboutCapabilities'),aboutIndustries:v<string[]>('about.aboutIndustries'),
      aboutCommitments:v<Pair[]>('about.aboutCommitments'),aboutGlobal:v<string[]>('about.aboutGlobal'),aboutNotDo:v<string[]>('about.aboutNotDo'),
      aboutFaq:v<Pair[]>('about.aboutFaq'),aboutMoreFaq:v<Pair[]>('about.aboutMoreFaq'),aboutLastFaq:v<Pair[]>('about.aboutLastFaq')},
  };
});
export type HomeContent=Awaited<ReturnType<typeof getBlocks>>['home'];
