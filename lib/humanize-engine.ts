// Free, rule-based AI humanizer. Runs entirely in the browser: no API, no server cost.
// It removes common machine-writing habits, simplifies inflated wording, varies sentence
// rhythm and applies tone rules, while leaving facts, numbers, links, code and quotes alone.

import {phrases,synonyms,academicSafe,restructure} from './humanize-phrases';

export type Tone='standard'|'casual'|'professional'|'academic'|'simple';
export type Stats={phrases:number;structure:number;filler:number;words:number;transitions:number;splits:number;dashes:number;contractions:number};
export type Result={text:string;stats:Stats;changes:number;englishOnly:boolean};

type Alt=string|string[];
type Rule={re:RegExp;to:Alt|((m:string,...g:string[])=>Alt);kind:keyof Stats;tones?:Tone[];skip?:Tone[]};

// ---------- seeded randomness so "Rewrite again" gives a different version ----------
function rng(seed:number){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

const ALL:Tone[]=['standard','casual','professional','academic','simple'];
const NOT_ACADEMIC:Tone[]=['standard','casual','professional','simple'];

// ---------- 1. Filler openers, closers and hedges (removed or shortened) ----------
const filler:Rule[]=[
  {re:/\b(?:it is|it's|it’s) (?:important|crucial|essential|worth|interesting) (?:to note|noting|to mention|mentioning|to remember|remembering|to highlight|to point out) that /gi,to:'',kind:'filler'},
  {re:/\b(?:it should be noted|it must be noted|it goes without saying|needless to say) that /gi,to:'',kind:'filler'},
  {re:/\b(?:needless to say|it goes without saying|notably|importantly|interestingly enough|in essence|at its core),\s*/gi,to:'',kind:'filler'},
  {re:/\b(?:in|in the) (?:today's|today’s|this) (?:fast-paced|digital|modern|ever-changing|ever-evolving|rapidly changing|rapidly evolving|competitive|dynamic|increasingly digital|interconnected)(?: digital| modern| business)? (?:world|age|era|landscape|environment|day and age|marketplace),\s*/gi,to:['Today, ','These days, ','Now, '],kind:'filler'},
  {re:/\bin this day and age,\s*/gi,to:['Today, ','These days, '],kind:'filler'},
  {re:/\bin (?:the|an) (?:ever-evolving|ever-changing|rapidly evolving|fast-paced|constantly evolving|dynamic) (?:world|realm|field|landscape|space|industry) of /gi,to:'in ',kind:'filler'},
  {re:/\b(?:the |an? )?(?:ever-evolving|ever-changing|constantly evolving) /gi,to:(m)=>/^the /i.test(m)?['the changing ','today’s ']:/^an? /i.test(m)?'a changing ':'changing ',kind:'words'},
  {re:/\b(?:in conclusion|to conclude|to sum up|in summary|to summarize|to summarise|all things considered),\s*/gi,to:'',kind:'filler',tones:['standard','professional','simple']},
  {re:/\b(?:in conclusion|to conclude|to sum up|in summary|to summarize|to summarise|all things considered),\s*/gi,to:['So, ','All in all, ',''],kind:'filler',tones:['casual']},
  {re:/\b(?:in conclusion|to sum up|to summarize|to summarise|all things considered),\s*/gi,to:'Overall, ',kind:'filler',tones:['academic']},
  {re:/\bultimately,\s*/gi,to:['In the end, ',''],kind:'filler',skip:['academic']},
  {re:/\bat the end of the day,\s*/gi,to:['In the end, ',''],kind:'filler'},
  {re:/\b(?:with that being said|that being said|having said that),\s*/gi,to:['Still, ','Even so, ','That said, '],kind:'filler'},
  {re:/(?:^|(?<=[.!?]\s))let(?:'s|’s| us) (?:dive|delve|jump|get started|explore|take a (?:closer |deep )?look)(?: in| into it| right in)?[.!:]\s*/gim,to:'',kind:'filler'},
  {re:/\bwhen it comes to /gi,to:['For ','With ','When it comes to '],kind:'filler'},
  {re:/\bessentially,\s*/gi,to:['Basically, ',''],kind:'filler',tones:['casual']},
  {re:/\bessentially,\s*/gi,to:'',kind:'filler',tones:['standard','simple','professional']},
  {re:/\bin today's world\b|\bin today’s world\b/gi,to:['today','these days'],kind:'filler'},
];

// ---------- 2. Stacked transitions (varied or dropped) ----------
const TRANS:Record<Tone,string[]>={
  standard:['Also, ','On top of that, ','','Plus, '],
  casual:['Plus, ','And ','On top of that, ','','Also, '],
  professional:['Also, ','','Beyond that, ','In addition, '],
  academic:['In addition, ','','Further, ','Also, '],
  simple:['Also, ','','And '],
};
const transition:Rule={re:/(^[ \t]*(?:[-*+]\s+|\d+[.)]\s+)?|[.!?]["”)]?\s+)(?:moreover|furthermore|additionally|in addition|what's more|what’s more),\s*/gim,to:()=>'',kind:'transitions'};

// ---------- 3. Inflated words and wordy phrases ----------
const words:Rule[]=[
  {re:/\bdelve(s|d)? (?:deep(?:er|ly)? )?into\b/gi,to:(_m,s)=>s==='s'?['explores','looks at','digs into']:s==='d'?['explored','looked at','dug into']:['explore','look at','dig into'],kind:'words'},
  {re:/\bdelving (?:deep(?:er|ly)? )?into\b/gi,to:['exploring','looking at','digging into'],kind:'words'},
  {re:/\b(?:a )?rich tapestry of\b/gi,to:'a wide mix of',kind:'words'},
  {re:/\btapestry of\b/gi,to:'mix of',kind:'words'},
  {re:/\b(digital|business|marketing|online|competitive|modern|current|tech|technology|financial|educational|media|retail|social media|SEO|e-commerce|ecommerce|healthcare|AI) landscape\b/gi,to:(_m,a)=>[`${a} world`,`${a} space`],kind:'words'},
  {re:/\blandscape of\b/gi,to:'world of',kind:'words'},
  {re:/\bleverag(e|es|ed|ing)\b/gi,to:(_m,s)=>({e:'use',es:'uses',ed:'used',ing:'using'}[s.toLowerCase()]||'use'),kind:'words'},
  {re:/\butili[sz](e|es|ed|ing)\b/gi,to:(_m,s)=>({e:'use',es:'uses',ed:'used',ing:'using'}[s.toLowerCase()]||'use'),kind:'words'},
  {re:/\bfacilitat(e|es|ed|ing)\b/gi,to:(_m,s)=>({e:'support',es:'supports',ed:'supported',ing:'supporting'}[s.toLowerCase()]||'support'),kind:'words',skip:['academic']},
  {re:/\bseamlessly\b/gi,to:['smoothly','easily'],kind:'words'},
  {re:/\bseamless\b/gi,to:['smooth','easy'],kind:'words'},
  {re:/\brobust\b/gi,to:['strong','solid'],kind:'words',skip:['academic']},
  {re:/\belevat(e|es|ed|ing)\b/gi,to:(_m,s)=>({e:['improve','lift'],es:['improves','lifts'],ed:['improved','lifted'],ing:['improving','lifting']}[s.toLowerCase()]||'improve'),kind:'words'},
  {re:/\bunlock(s|ed|ing)? (the|your|their|its|our) (?:full |true )?potential of\b/gi,to:(_m,s)=>({'':'get the most out of',s:'gets the most out of',ed:'got the most out of',ing:'getting the most out of'}[(s||'').toLowerCase()]||'get the most out of'),kind:'words'},
  {re:/\bunlock(s|ed|ing)? (your|their|its|our|the) (?:full |true )?potential\b/gi,to:(_m,s,p)=>`${({'':'reach',s:'reaches',ed:'reached',ing:'reaching'} as Record<string,string>)[(s||'').toLowerCase()]||'reach'} ${p.toLowerCase()} potential`,kind:'words'},
  {re:/\bembark(s|ed|ing)? on\b/gi,to:(_m,s)=>({'':'start',s:'starts',ed:'started',ing:'starting'}[(s||'').toLowerCase()]||'start'),kind:'words'},
  {re:/\bnavigat(e|es|ed|ing) the (?:complexities|intricacies|challenges) of\b/gi,to:(_m,s)=>({e:'deal with',es:'deals with',ed:'dealt with',ing:'dealing with'}[s.toLowerCase()]||'deal with'),kind:'words'},
  {re:/\bin order to\b/gi,to:'to',kind:'words'},
  {re:/\ba plethora of\b/gi,to:(m)=>['plenty of','a lot of'].map(x=>x),kind:'words',skip:['academic']},
  {re:/\ba plethora of\b/gi,to:'many',kind:'words',tones:['academic']},
  {re:/\b(?:a )?myriad of\b/gi,to:'many',kind:'words'},
  {re:/\bmyriad\b/gi,to:'many',kind:'words'},
  {re:/\bplay(s|ed|ing)? an? (?:crucial|pivotal|vital|key|significant|critical|important|integral|instrumental) role in\b/gi,to:(_m,s)=>({'':['matter a lot for','are central to'],s:['matters a lot for','is central to'],ed:['mattered a lot for','was central to'],ing:['mattering for']}[(s||'').toLowerCase()]||'matter for'),kind:'words'},
  {re:/\bcrucial\b/gi,to:['key','important'],kind:'words'},
  {re:/\bpivotal\b/gi,to:'key',kind:'words'},
  {re:/\bparamount\b/gi,to:'essential',kind:'words'},
  {re:/\b(?:a )?game[- ]changer\b/gi,to:['a big shift','a major step'],kind:'words'},
  {re:/\bgame[- ]changing\b/gi,to:'major',kind:'words'},
  {re:/\bcutting[- ]edge\b/gi,to:['modern','the latest'],kind:'words'},
  {re:/\bstate[- ]of[- ]the[- ]art\b/gi,to:['modern','up-to-date'],kind:'words',skip:['academic']},
  {re:/\bfoster(s|ed|ing)?\b/gi,to:(_m,s)=>({'':'encourage',s:'encourages',ed:'encouraged',ing:'encouraging'}[(s||'').toLowerCase()]||'encourage'),kind:'words'},
  {re:/\bbolster(s|ed|ing)?\b/gi,to:(_m,s)=>({'':'strengthen',s:'strengthens',ed:'strengthened',ing:'strengthening'}[(s||'').toLowerCase()]||'strengthen'),kind:'words'},
  {re:/\bcomprehensive\b/gi,to:['complete','full','thorough'],kind:'words',skip:['academic']},
  {re:/\bmeticulously\b/gi,to:'carefully',kind:'words'},
  {re:/\bmeticulous\b/gi,to:'careful',kind:'words'},
  {re:/\bintricate\b/gi,to:'detailed',kind:'words'},
  {re:/\bin the realm of\b/gi,to:'in',kind:'words'},
  {re:/\brealm\b/gi,to:['world','area'],kind:'words'},
  {re:/\b(?:a |is a |stands as a )?testament to\b/gi,to:(m)=>/^is a /i.test(m)?'shows':/^stands as a /i.test(m)?'shows':/^a /i.test(m)?'proof of':'proof of',kind:'words'},
  {re:/\bendeavou?rs\b/gi,to:'efforts',kind:'words'},
  {re:/\bendeavou?r\b/gi,to:'effort',kind:'words'},
  {re:/\bcommenc(e|es|ed|ing)\b/gi,to:(_m,s)=>({e:'start',es:'starts',ed:'started',ing:'starting'}[s.toLowerCase()]||'start'),kind:'words'},
  {re:/\bprior to\b/gi,to:'before',kind:'words'},
  {re:/\bsubsequently\b/gi,to:['later','then'],kind:'words'},
  {re:/\bnumerous\b/gi,to:'many',kind:'words',skip:['academic']},
  {re:/\ba (?:wide|broad|diverse|vast) (?:range|array|variety|spectrum|selection) of\b/gi,to:['all kinds of','many','a wide range of'],kind:'words',skip:['academic']},
  {re:/\bharness(?:es|ed|ing)? the power of\b/gi,to:'use',kind:'words'},
  {re:/\bharness(es|ed|ing)?\b/gi,to:(_m,s)=>({'':'use',es:'uses',ed:'used',ing:'using'}[(s||'').toLowerCase()]||'use'),kind:'words'},
  {re:/\bempower(s|ed|ing)? (you|users|teams|businesses|people|them|us|customers|clients|students) to\b/gi,to:(_m,s,w)=>`${({'':'help',s:'helps',ed:'helped',ing:'helping'} as Record<string,string>)[(s||'').toLowerCase()]||'help'} ${w} to`,kind:'words'},
  {re:/\bboasts\b/gi,to:'has',kind:'words'},
  {re:/\bnestled\b/gi,to:'set',kind:'words'},
  {re:/\bbustling\b/gi,to:'busy',kind:'words'},
  {re:/\bdive (?:deep(?:er)? )?into\b/gi,to:['look at','get into'],kind:'words'},
  {re:/\bembrac(e|es|ed|ing)\b/gi,to:(_m,s)=>({e:'adopt',es:'adopts',ed:'adopted',ing:'adopting'}[s.toLowerCase()]||'adopt'),kind:'words'},
  {re:/\bensur(e|es|ed|ing)\b/gi,to:(_m,s)=>({e:'make sure',es:'makes sure',ed:'made sure',ing:'making sure'}[s.toLowerCase()]||'make sure'),kind:'words',tones:['casual','simple']},
  {re:/\bdue to the fact that\b/gi,to:'because',kind:'words'},
  {re:/\bin spite of the fact that\b/gi,to:'although',kind:'words'},
  {re:/\bin the event that\b/gi,to:'if',kind:'words'},
  {re:/\bat this point in time\b/gi,to:'now',kind:'words'},
  {re:/\ba (?:large|significant|considerable) number of\b/gi,to:'many',kind:'words'},
  {re:/\bthe (?:vast )?majority of\b/gi,to:'most',kind:'words'},
  {re:/\bfor the purpose of\b/gi,to:'for',kind:'words'},
  {re:/\b(?:with regards? to|in regards? to)\b/gi,to:'about',kind:'words',skip:['academic']},
  {re:/\b(is|are) able to\b/gi,to:'can',kind:'words'},
  {re:/\bwill be able to\b/gi,to:'can',kind:'words'},
  {re:/\b(was|were) able to\b/gi,to:'could',kind:'words',skip:['academic']},
  {re:/\b(?:has|have) the (?:ability|capacity) to\b/gi,to:'can',kind:'words'},
  {re:/\bin the near future\b/gi,to:'soon',kind:'words'},
  {re:/\bon a (daily|weekly|monthly|regular) basis\b/gi,to:(_m,a)=>a.toLowerCase()==='regular'?'regularly':a.toLowerCase(),kind:'words'},
  {re:/\bfirst and foremost\b/gi,to:'first',kind:'words'},
  {re:/\beach and every\b/gi,to:'every',kind:'words'},
  {re:/\bin today's\b|\bin today’s\b/gi,to:'in today’s',kind:'words'},
];

// Extra plain-English swaps for the Simple tone.
const simple:Rule[]=[
  ['approximately','about'],['purchased','bought'],['obtain','get'],['obtains','gets'],['obtained','got'],['assist','help'],['assists','helps'],['assisted','helped'],['assistance','help'],
  ['individuals','people'],['regarding','about'],['sufficient','enough'],['demonstrate','show'],['demonstrates','shows'],['demonstrated','showed'],['additional','more'],['consequently','so'],
  ['terminate','end'],['require','need'],['requires','needs'],['required','needed'],['objective','goal'],['objectives','goals'],['methodology','method'],['optimal','best'],['commonly','often'],
  ['frequently','often'],['initial','first'],['initially','at first'],['indicate','show'],['indicates','shows'],['implement','put in place'],['beneficial','helpful'],['enhance','improve'],['enhances','improves'],['enhanced','improved'],
].map(([a,b])=>({re:new RegExp(`\\b${a}\\b`,'gi'),to:b,kind:'words' as const,tones:['simple'] as Tone[]}));
const simpleStarts:Rule[]=[
  {re:/(^|[.!?]["”)]?\s+)however,\s*/gim,to:(_m,p)=>p+'But ',kind:'words',tones:['simple','casual']},
  {re:/(^|[.!?]["”)]?\s+)therefore,\s*/gim,to:(_m,p)=>p+'So ',kind:'words',tones:['simple','casual']},
  {re:/(^|[.!?]["”)]?\s+)thus,\s*/gim,to:(_m,p)=>p+'So ',kind:'words',tones:['simple','casual','standard']},
];

// ---------- 4. Contractions ----------
const CONTRACT:[string,string][]=[
  ['do not',"don't"],['does not',"doesn't"],['did not',"didn't"],['cannot',"can't"],['can not',"can't"],['will not',"won't"],['would not',"wouldn't"],['should not',"shouldn't"],['could not',"couldn't"],
  ['is not',"isn't"],['are not',"aren't"],['was not',"wasn't"],['were not',"weren't"],['have not',"haven't"],['has not',"hasn't"],['had not',"hadn't"],
  ['it is',"it's"],['that is',"that's"],['there is',"there's"],['what is',"what's"],['you are',"you're"],['we are',"we're"],['they are',"they're"],['I am',"I'm"],
  ['you will',"you'll"],['we will',"we'll"],['they will',"they'll"],['you have',"you've"],['we have',"we've"],['they have',"they've"],['let us',"let's"],
];
const PRO_CONTRACT=new Set(['do not','does not','did not','cannot','can not','is not','are not','will not','it is','you are','we are','that is','there is']);

// ---------- helpers ----------
const matchCase=(src:string,out:string)=>{
  if(!out)return out;
  if(src.length>1&&src===src.toUpperCase()&&/[A-Z]/.test(src))return out.toUpperCase();
  return /^[A-Z]/.test(src)?out[0].toUpperCase()+out.slice(1):out;
};
const wordCount=(s:string)=>(s.match(/\S+/g)||[]).length;

export function humanize(input:string,tone:Tone,seed=1):Result{
  const rand=rng(seed*2654435761);
  const pick=(a:Alt)=>Array.isArray(a)?a[Math.floor(rand()*a.length)]:a;
  const stats:Stats={phrases:0,structure:0,filler:0,words:0,transitions:0,splits:0,dashes:0,contractions:0};
  const latin=(input.match(/[A-Za-z]/g)||[]).length,nonLatin=(input.match(/[؀-ۿ]/g)||[]).length;
  const englishOnly=nonLatin>latin;

  // Protect things that must never change: code, links, emails and quoted text.
  const vault:string[]=[];
  const protect=(s:string)=>s.replace(/```[\s\S]*?```|`[^`\n]+`|https?:\/\/[^\s)>\]]+|www\.[^\s)>\]]+|[\w.+-]+@[\w-]+\.[\w.]+|"[^"\n]{1,400}"|“[^”\n]{1,400}”/g,m=>{vault.push(m);return`${vault.length-1}`});
  const restore=(s:string)=>s.replace(/(\d+)/g,(_,i)=>vault[Number(i)]);
  let text=protect(input.replace(/\r\n/g,'\n'));
  if(englishOnly)return{text:input,stats,changes:0,englishOnly};

  const applies=(r:Rule)=>(!r.tones||r.tones.includes(tone))&&!(r.skip&&r.skip.includes(tone));
  const run=(r:Rule)=>{
    if(!applies(r))return;
    text=text.replace(r.re,(m:string,...args:unknown[])=>{
      const groups=args.slice(0,-2).map(g=>typeof g==='string'?g:'') as string[];
      const raw=typeof r.to==='function'?r.to(m,...groups):r.to;
      const out=pick(raw);
      if(out.toLowerCase()===m.toLowerCase())return m;
      stats[r.kind]++;
      // Keep a leading sentence boundary captured by the pattern.
      return matchCase(m.replace(/^[^A-Za-z]*/,''),out);
    });
  };

  filler.forEach(run);
  // Transitions: vary, so the same connector never repeats back to back.
  let last='';
  text=text.replace(transition.re,(m,pre:string)=>{
    const opts=TRANS[tone].filter(o=>o!==last);const o=pick(opts);last=o;stats.transitions++;return pre+o;
  });
  // Stock phrases -> human wording.
  for(const r of phrases){
    if(r.skip?.includes(tone)||(r.only&&!r.only.includes(tone)))continue;
    text=text.replace(r.re,(m:string,...args:unknown[])=>{
      const groups=args.slice(0,-2).map(g=>typeof g==='string'?g:'') as string[];
      const alts=typeof r.to==='function'?r.to(m,...groups):r.to;
      const out=pick(alts);
      if(out.toLowerCase()===m.toLowerCase())return m;
      stats.phrases++;return matchCase(m,out);
    });
  }
  // Sentence-level restructuring.
  text=text.split('\n').map(line=>{
    if(/^\s*(#|\||>)/.test(line))return line;
    return line.split(/(?<=[.!?]["”)]?)\s+(?=[A-Z"“(])/).map(sentence=>{
      const lead=sentence.match(/^(\s*(?:[-*+]|\d+[.)])\s+)?/)![0];
      const out=restructure(sentence.slice(lead.length),tone,(a)=>a[Math.floor(rand()*a.length)]);
      if(out&&out!==sentence.slice(lead.length)){stats.structure++;return lead+out}
      return sentence;
    }).join(' ');
  }).join('\n');
  words.forEach(run);
  // Word variety on part of the matches, so the text changes without reading like a thesaurus.
  const rate={standard:0.55,casual:0.65,professional:0.45,academic:0.3,simple:0.6}[tone];
  const used=new Map<string,number>();
  for(const [w,alts] of synonyms){
    if(tone==='academic'&&academicSafe.has(w))continue;
    text=text.replace(new RegExp(`\\b${w}\\b`,'gi'),m=>{
      // Rotate through the original and its alternatives so one word never repeats everywhere.
      if(rand()>rate)return m;const opts=[...alts,m.toLowerCase()];const out=opts[(used.get(w)??Math.floor(rand()*opts.length))%opts.length];
      used.set(w,((used.get(w)??0)+1));if(out===m.toLowerCase())return m;stats.words++;return matchCase(m,out);
    });
  }
  simple.forEach(run);simpleStarts.forEach(r=>{if(!applies(r))return;text=text.replace(r.re,(m,...a)=>{stats.words++;return (r.to as (m:string,...g:string[])=>string)(m,...(a.slice(0,-2) as string[]))})});

  // Dashes used as punctuation become commas.
  // A dash before a new clause ("...websites — we build...") becomes a full stop.
  text=text.replace(/(?<!\d)\s*(?:—|\s–\s|\s--\s)\s*(?!\d)(?=(\w+))/g,(_m,next:string)=>{
    stats.dashes++;
    return /^(?:we|you|they|it|i|he|she|this|that|these|those|there|our|your|their)$/i.test(next)&&tone!=='academic'?'. ':', ';
  });

  // Contractions by tone (academic expands them instead).
  if(tone==='academic'){
    const expand:[RegExp,string][]=[[/\bdon't\b/gi,'do not'],[/\bdoesn't\b/gi,'does not'],[/\bcan't\b/gi,'cannot'],[/\bwon't\b/gi,'will not'],[/\bisn't\b/gi,'is not'],[/\baren't\b/gi,'are not'],[/\bit's\b/gi,'it is'],[/\bthat's\b/gi,'that is'],[/\bthere's\b/gi,'there is'],[/\bwe're\b/gi,'we are'],[/\bthey're\b/gi,'they are'],[/\byou're\b/gi,'you are'],[/\bdidn't\b/gi,'did not'],[/\bwasn't\b/gi,'was not'],[/\bshouldn't\b/gi,'should not'],[/\bwouldn't\b/gi,'would not'],[/\bcouldn't\b/gi,'could not'],[/\bhaven't\b/gi,'have not'],[/\bhasn't\b/gi,'has not']];
    for(const [re,to] of expand)text=text.replace(re,m=>{stats.contractions++;return matchCase(m,to)});
  }else{
    for(const [full,short] of CONTRACT){
      if(tone==='professional'&&!PRO_CONTRACT.has(full))continue;
      // Only contract mid-sentence, never right before punctuation ("that is." stays).
      text=text.replace(new RegExp(`\\b${full}\\b(?=\\s+[A-Za-z\\uE000])`,'gi'),m=>{
        if(tone==='professional'&&rand()<0.4)return m;
        stats.contractions++;return matchCase(m,short);
      });
    }
  }

  // Sentence rhythm: split very long sentences at natural joints.
  const limit={standard:30,casual:26,professional:34,academic:44,simple:18}[tone];
  text=text.split('\n').map(line=>{
    if(/^\s*(#|\||>)/.test(line))return line;
    const m=line.match(/^(\s*(?:[-*+]|\d+[.)])\s+)?([\s\S]*)$/)!;const marker=m[1]||'';let body=m[2];
    body=body.split(/(?<=[.!?]["”)]?)\s+(?=[A-Z"“(])/).map(sentence=>{
      const n=wordCount(sentence);if(n<=limit)return sentence;
      const joints=tone==='academic'||tone==='professional'?[/;\s+/g,/,\s+and\s+(?=\w+\s\w+)/g]:[/;\s+/g,/,\s+(?:and|but|so)\s+(?=\w+\s\w+)/g,/,\s+which\s+(?=is|are|was|were|means|makes|helps|gives)/g];
      for(const j of joints){
        let best=-1,bestLen=0,bestScore=1;
        for(const hit of sentence.matchAll(j)){
          const before=wordCount(sentence.slice(0,hit.index));const ratio=before/n;
          if(ratio<0.25||ratio>0.8)continue;
          // Never split inside a list ("open rates, click-through rates, and conversions").
          const head=sentence.slice(0,hit.index);const lastComma=head.lastIndexOf(',');
          if(/,\s+and\s+/i.test(hit[0])&&lastComma>=0&&head.length-lastComma<40)continue;
          if(wordCount(sentence.slice(hit.index!+hit[0].length))<6)continue;
          const score=Math.abs(ratio-0.5);
          if(score<bestScore){bestScore=score;best=hit.index!;bestLen=hit[0].length}
        }
        if(best>=0){
          const joint=sentence.slice(best,best+bestLen);const rest=sentence.slice(best+bestLen);
          let lead='';const conj=joint.match(/,\s+(and|but|so)\s+/i);
          if(/,\s+which\s+/i.test(joint))lead='This ';
          else if(conj&&tone!=='professional'&&tone!=='academic'){lead=conj[1].toLowerCase()==='and'?(rand()<0.5?'And ':''):conj[1][0].toUpperCase()+conj[1].slice(1).toLowerCase()+' '}
          stats.splits++;
          const second=lead?lead+rest:rest.charAt(0).toUpperCase()+rest.slice(1);
          return sentence.slice(0,best).replace(/[,;]$/,'')+'. '+second;
        }
      }
      return sentence;
    }).join(' ');
    return marker+body;
  }).join('\n');

  // Clean up spacing, punctuation and capitals left by removals.
  text=text
    .replace(/[ \t]{2,}/g,' ')
    .replace(/\s+([,.;:!?])/g,'$1')
    .replace(/,\s*,/g,',')
    .replace(/,([.!?])/g,'$1')
    .replace(/([.!?])\s*,\s*/g,'$1 ');
  // Capitalise sentence starts (skip words with inner capitals like iPhone, and abbreviations).
  text=text.replace(/(^|\n[ \t]*(?:[-*+]\s+|\d+[.)]\s+|#+\s+)?|(?<!\b(?:e\.g|i\.e|etc|vs|Mr|Mrs|Dr|St|No))[.!?]["”)]?\s+)([a-z][a-z'’-]*)/g,(m,pre:string,w:string)=>pre+w[0].toUpperCase()+w.slice(1));
  // Fix a/an after swapped words.
  text=text.replace(/\b(a|an|A|An) ([A-Za-z][\w-]*)/g,(m,art:string,w:string)=>{
    if(/^[A-Z]{2,}/.test(w))return m;
    const lw=w.toLowerCase();
    const vowelSound=/^[aeiou]/.test(lw)&&!/^(?:uni|use|usu|ur[aeiou]|eu|one|once|ewe)/.test(lw)||/^(?:hour|honest|honou?r|heir)/.test(lw);
    const want=vowelSound?'an':'a';if(art.toLowerCase()===want)return m;
    return (art[0]==='A'?want[0].toUpperCase()+want.slice(1):want)+' '+w;
  });
  text=restore(text).replace(/[ \t]+$/gm,'');

  const changes=Object.values(stats).reduce((a,b)=>a+b,0);
  return{text,stats,changes,englishOnly};
}
