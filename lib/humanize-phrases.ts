// Phrase library, sentence restructuring and word variety for the free humanizer.
// Each entry replaces a stock AI or marketing phrase with plainer, more human wording.
import type {Tone} from './humanize-engine';

type Alts=string[]|((m:string,...g:string[])=>string[]);
export type PhraseRule={re:RegExp;to:Alts;skip?:Tone[];only?:Tone[]};
const P=(re:RegExp,to:Alts,opt:{skip?:Tone[];only?:Tone[]}={}):PhraseRule=>({re,to,...opt});
const NO_ACAD:{skip:Tone[]}={skip:['academic']};

// Verb-form helper: (base, s, ed, ing) for the matched suffix.
const form=(suffix:string|undefined,f:[string,string,string,string])=>{const s=(suffix||'').toLowerCase();return s==='s'||s==='es'?f[1]:s==='ed'||s==='d'?f[2]:s==='ing'?f[3]:f[0]};

export const phrases:PhraseRule[]=[
  // Openers, journeys and chapters
  P(/\b(?:be|mark) the (?:beginning|start) of an? (?:exciting |thrilling |wonderful )?new chapter in (your|their|our|his|her) (?:professional |career |personal )?(?:journey|life|career)\b/gi,(_m,p)=>[`be a fresh start for ${p} career`,`mark a new stage in ${p} career`,`open a new stage of ${p} working life`]),
  P(/\ban? (?:exciting |thrilling )?new chapter\b/gi,['a fresh start','a new stage','a new phase']),
  P(/\b(your|their|our|his|her) (?:professional|career|learning|fitness|wellness|business|growth) journey\b/gi,(_m,p)=>[`${p} career`,`${p} path`]),
  P(/\b(your|their|our|his|her) journey\b/gi,(_m,p)=>[`${p} path`,`${p} progress`]),
  P(/\bembark on (?:a|an|your|the) (?:journey|path) (?:of|to|towards?)\b/gi,['set out toward','start working toward']),
  P(/\btake (your|their|our) (\w+(?: \w+)?) to the next level\b/gi,(_m,p,x)=>[`push ${p} ${x} further`,`grow ${p} ${x}`,`raise ${p} ${x} a notch`]),
  P(/\blook no further than\b/gi,['try','start with']),
  P(/\blook no further[.!]?\s*/gi,['']),
  P(/\bit(?:'s| is) no secret that\s*/gi,['']),
  P(/\bhas never been (easier|more important|more accessible)\b/gi,(_m,a)=>[`is ${a} than ever`]),

  // Belief and commitment statements
  P(/\bwe (?:firmly |truly |strongly )?believe that\s+/gi,['We think ','In our view, ','For us, ']),
  P(/\bwe are (?:committed|dedicated) to\b/gi,['we care about','we focus on','we work hard at']),
  P(/\bwe pride ourselves on\b/gi,["we're proud of",'we take pride in']),
  P(/\bour (?:team of )?(?:experienced |dedicated |skilled |expert )?(?:professionals|experts|specialists)\b/gi,['our team','our people']),
  P(/\bour team of (?:experienced |dedicated |skilled )?(?:professionals|experts)\b/gi,['our team']),

  // Platforms, connections and access
  P(/\bour (platform|website|app|service|marketplace|network) connects\b/gi,['we connect','we link','we match']),
  P(/\bconnect(s|ed|ing)? (.{3,60}?) with (employers|companies|businesses|clients|customers|brands|recruiters)\b/gi,(_m,s,a,b)=>[`${form(s,['put','puts','put','putting'])} ${a} in touch with ${b}`,`${form(s,['match','matches','matched','matching'])} ${a} with ${b}`]),
  P(/\btalented individuals\b/gi,['skilled people','capable people','good people']),
  P(/\b(?:individuals|persons)\b/gi,['people']),
  P(/\bacross (?:various|different|a (?:wide )?(?:range|variety) of|diverse|multiple|numerous) (industries|sectors|fields|areas|domains)\b/gi,(_m,x)=>[`in all kinds of ${x}`,`in many ${x}`,`across many ${x}`]),
  P(/\b(?:a variety of|various|diverse)\b/gi,['different','all sorts of','many'],NO_ACAD),
  P(/\ba number of\b/gi,['several','a few'],NO_ACAD),
  P(/\beveryone deserves access to\b/gi,['everyone should be able to find','everyone should have a fair shot at']),
  P(/\bhave access to\b/gi,['can use','can reach']),

  // Jobs and careers
  P(/\bmeaningful (?:employment|job|career|work) opportunities\b/gi,['work that matters','jobs worth having','real, rewarding jobs']),
  P(/\b(?:employment|job) opportunities\b/gi,['jobs','job openings','openings']),
  P(/\bcareer opportunities\b/gi,['career openings','roles']),
  P(/\bcareer advancement\b/gi,['a step up','career growth','a promotion']),
  P(/\bcareer ambitions\b/gi,['career plans','ambitions']),
  P(/\bcareer options\b/gi,['roles','career paths']),
  P(/\b(your|their) professional goals\b/gi,(_m,p)=>[`${p} career goals`,`${p} goals`]),
  P(/\bsuit(s)? (your|their) (career |professional )?goals and lifestyle\b/gi,(_m,s,p)=>[`fit${s||''} ${p} goals and the way ${p==='your'?'you':'they'} live`,`fit${s||''} ${p} goals and ${p} life`]),
  P(/\b(?:a )?fresh graduate\b/gi,(m)=>/^a /i.test(m)?['a new graduate','a recent graduate']:['new graduate','recent graduate']),
  P(/\blooking for (your|their) first opportunity\b/gi,(_m,p)=>[`after ${p} first job`,`hunting for ${p} first role`,`chasing ${p} first break`]),
  P(/\b(your|their) first opportunity\b/gi,(_m,p)=>[`${p} first break`,`${p} first job`]),
  P(/\b(?:an? )?experienced professional seeking\b/gi,['someone experienced who wants','a seasoned professional after']),
  P(/\bseeking\b/gi,['looking for','after','wanting']),
  P(/\bplanning to switch (industries|careers|fields|jobs)\b/gi,(_m,x)=>[`ready to change ${x}`,`thinking about a move to new ${x}`]),
  P(/\bfinding the right (job|role|career|candidate|partner|agency|tool) can\b/gi,(_m,x)=>[`the right ${x} can`]),
  P(/\bcan transform (your|their|our) (future|life|lives|career|business|company)\b/gi,(_m,p,x)=>[`can change ${p} ${x}`,`can reshape ${p} ${x}`,`can set ${p} ${x} on a better course`]),
  P(/\btransform(s|ed|ing)?\b/gi,(_m,s)=>[form(s,['change','changes','changed','changing']),form(s,['reshape','reshapes','reshaped','reshaping'])],NO_ACAD),
  P(/\b(?:full-time and part-time|part-time and full-time) positions\b/gi,['full- and part-time roles','full-time or part-time work']),
  P(/\bpositions\b/gi,['roles','jobs'],NO_ACAD),
  P(/\bentry-level opportunities\b/gi,['entry-level roles','first jobs']),
  P(/\bfreelance projects\b/gi,['freelance work','freelance gigs']),
  P(/\band many (?:other|more) (sectors|industries|fields|areas|categories)\b/gi,()=>['and plenty more','and many more','and lots more besides']),
  P(/\bexplore (?:employment |job |career )?(?:opportunities|openings|jobs) in\b/gi,['Browse jobs in','Find openings in','Look through roles in']),

  // Process and convenience
  P(/\bthe job search process\b/gi,['job hunting','the job hunt','your job search']),
  P(/\bthe (buying|booking|ordering|checkout|hiring|onboarding|shopping) process\b/gi,(_m,x)=>[x.toLowerCase()==='hiring'?'hiring':x.toLowerCase()]),
  P(/\b(easier|faster|simpler|quicker|smoother|more convenient|more efficient|more affordable|more accessible|more reliable),\s+(easier|faster|simpler|quicker|smoother|more convenient|more efficient|more affordable|more accessible|more reliable),?\s+and\s+(easier|faster|simpler|quicker|smoother|more convenient|more efficient|more affordable|more accessible|more reliable)\b/gi,(_m,a,b,c)=>[`${b} and ${a}`,`${a} and ${c}`,`quicker and simpler`],NO_ACAD),
  P(/\bin a timely manner\b/gi,['on time','promptly']),
  P(/\b(?:hassle|stress)-free\b/gi,['easy','painless']),
  P(/\bwith ease\b/gi,['easily','without fuss']),
  P(/\bat your fingertips\b/gi,['a click away','right in front of you']),
  P(/\bone-stop (?:solution|shop|destination|platform)\b/gi,['single place','one place for everything']),
  P(/\btailored to (?:meet )?(your|their) (?:unique |specific |individual )?needs\b/gi,(_m,p)=>[`built around what ${p==='your'?'you':'they'} need`,`shaped to ${p} needs`]),
  P(/\bmeet(s)? (your|their) (?:unique |specific )?needs\b/gi,(_m,s,p)=>[`fit${s||''} what ${p==='your'?'you':'they'} need`,`cover${s||''} ${p} needs`]),
  P(/\buser-friendly\b/gi,['easy to use','simple to use']),
  P(/\bhigh-quality\b/gi,['good','well-made','solid'],NO_ACAD),
  P(/\btop-notch\b/gi,['excellent','first-rate']),
  P(/\bstand out from the (?:crowd|competition)\b/gi,['stand out','get noticed']),
  P(/\bin-depth\b/gi,['detailed','thorough']),
  P(/\bvaluable insights?\b/gi,['useful insight','real lessons']),
  P(/\bdrive (growth|results|sales|traffic|engagement|conversions)\b/gi,(_m,x)=>[`grow ${x}`,`lift ${x}`,`bring in ${x}`]),
  P(/\b(?:is|are) designed to\b/gi,(m)=>/^are/i.test(m)?['are built to','are made to']:['is built to','is made to']),
  P(/\baims? to\b/gi,(m)=>/^aims/i.test(m)?['sets out to','tries to']:['set out to','try to']),
  P(/\b(allow|enable)(s)? (you|them|users|businesses|us|people|customers|teams|marketers|brands|companies|students|readers) to\b/gi,(_m,_v,s,w)=>[`${s?'lets':'let'} ${w}`,`${s?'helps':'help'} ${w}`]),
  P(/\bhelps? (you|them|us) to\b/gi,(m,w)=>[m.replace(/ to$/i,'')]),
  P(/\bmake(s)? it (?:easy|easier) (?:for (you|them|us) )?to\b/gi,(_m,s,w)=>[w?`make${s||''} it simple for ${w} to`:`make${s||''} it simple to`]),
  P(/\bremains? one of the most (\w+) ways\b/gi,(m,a)=>[/^remains/i.test(m)?`is still among the most ${a} ways`:`are still among the most ${a} ways`,/^remains/i.test(m)?`is still one of the best ways`:`are still some of the best ways`]),
  P(/\bone of the most (effective|efficient|powerful|popular|important) ways\b/gi,()=>['one of the best ways','among the best ways']),
  P(/\b(?:a )?well-planned\b/gi,(m)=>/^a /i.test(m)?['a solid','a thought-out']:['solid','thought-out']),
  P(/\bstrong(?:er)? relationships\b/gi,(m)=>/^stronger/i.test(m)?['closer ties','better relationships']:['close ties','good relationships']),
  P(/\btend to perform (?:the )?best\b/gi,['usually work best','often do best']),
  P(/\bcontinuously improve\b/gi,['keep improving','keep sharpening']),
  P(/\bover time\b/gi,['as they go','bit by bit','over the months'],NO_ACAD),
  P(/\bkey metrics\b/gi,['the numbers that matter','core numbers']),
  P(/\bunderstand what works\b/gi,['see what works','learn what works']),
  P(/\bguides? readers toward the next step\b/gi,(m)=>/^guides/i.test(m)?['points readers to the next step','tells readers what to do next']:['point readers to the next step','tell readers what to do next']),
  P(/\bresonates? with\b/gi,(m)=>/^resonates/i.test(m)?['speaks to','lands with','clicks with']:['speak to','land with','click with']),
  P(/\bbased on (?:their |your )?(interests|preferences|needs)\b/gi,(_m,x)=>[`by ${x}`,`according to ${x}`]),
  P(/\b(also )?play(s)? an? (?:important|key|big|major|significant|vital|crucial|critical|essential) role(?=,| in deciding| here|\.)/gi,(_m,a,s)=>[`${a||''}matter${s||''}${a?'':' a lot'}`,`${a?'':'really '}matter${s||''}${a?' a lot':''}`]),
  P(/,\s+as they determine whether\b/gi,[', since they decide whether',', because they decide whether']),
  P(/\bdetermine(s)? whether\b/gi,(_m,s)=>[`decide${s||''} whether`]),
  P(/\b(?:it is|it's) (?:essential|crucial|vital|important|critical) (?:for (\w+(?: \w+)?) )?to\b/gi,(_m,who)=>who?[`${who} need to`,`${who} should`]:['you need to','it pays to']),
  P(/\bin today'?s? (?:job|labou?r) market\b/gi,['in the current job market','in this job market']),
  P(/\b(?:a |an )?(?:crucial|vital|essential|key) (?:component|element|aspect|part) of\b/gi,['a big part of','central to','core to']),
];

// Word variety: context-safe alternatives, applied to part of the matches only.
export const synonyms:[string,string[]][]=[
  ['businesses',['companies','firms']],['companies',['businesses','firms']],['customers',['clients','buyers']],
  ['discover',['find','uncover']],['discovers',['finds']],['explore',['look into','browse','check out']],['explores',['looks into']],
  ['exciting',['promising','great']],['convenient',['handy','easy']],['valuable',['useful','worthwhile']],
  ['essential',['key','vital']],['significant',['big','major']],['significantly',['greatly','a lot']],['ideal',['right','perfect']],
  ['innovative',['fresh','new','clever']],['diverse',['varied','wide']],['benefits',['perks','advantages']],
  ['currently',['right now','now']],['immediately',['right away','at once']],['typically',['usually','normally']],['frequently',['often']],
  ['quickly',['fast','swiftly']],['provide',['give','offer']],['provides',['gives','offers']],['providing',['giving','offering']],
  ['enhance',['improve','boost']],['enhances',['improves','boosts']],['improve',['boost','lift','sharpen']],['increase',['raise','grow','boost']],
  ['increases',['raises','grows','boosts']],['reduce',['cut','lower']],['reduces',['cuts','lowers']],['create',['make','build']],['creates',['makes','builds']],
  ['achieve',['reach','hit']],['achieves',['reaches']],['ensure',['make sure']],['ensures',['makes sure']],['require',['need']],['requires',['needs']],
  ['additional',['extra','more']],['approximately',['about','around']],['obtain',['get']],['assist',['help']],['meaningful',['worthwhile','real']],
  ['talented',['skilled','capable']],['experienced',['seasoned']],['dedicated',['committed']],['passionate',['keen']],['personalized',['personal','custom']],
  ['personalised',['personal','custom']],['tailored',['custom','made-to-fit']],['relevant',['fitting','useful']],['effortlessly',['easily']],
  ['numerous',['many','plenty of']],['substantial',['large','real']],['optimal',['best']],['utmost',['greatest']],['therefore',['so']],
  ['moreover',['also']],['furthermore',['also']],['directly',['straight']],['simply',['just']],['entire',['whole']],['assistance',['help']],
];
// Words left alone in academic writing.
export const academicSafe=new Set(['therefore','significant','significantly','numerous','substantial','currently','typically','frequently','provide','provides','providing','require','requires','approximately','obtain','assist','assistance','additional','relevant','diverse','enhance','enhances','increase','increases','reduce','reduces','achieve','achieves','create','creates']);

// Sentence-level restructuring. Returns the new sentence or null.
export function restructure(s:string,tone:Tone,pick:<T>(a:T[])=>T):string|null{
  if(tone==='academic')return null;
  // "Whether you are A, B, or C, main clause." -> "Maybe you're A, B or C. Either way, main clause."
  // Greedy list: the main clause is the part after the LAST comma, and list items
  // ("a new graduate", "an experienced professional") are never mistaken for it.
  let m=s.match(/^Whether (you are|you're|you’re|you) (.+), ((?:finding|choosing|getting|having|the|our|this|we|you|it|every|there|your)\b[^,]+)$/i);
  if(m){
    const list=m[2].replace(/,\s+or\s+/i,' or ');const main=m[3].replace(/^\w/,c=>c.toUpperCase());
    if(tone==='professional')return `${main.replace(/[.!?]$/,'')}, whether you're ${list}.`;
    return pick([`Maybe you're ${list}. Either way, ${m[3]}`,`You might be ${list}. ${main}`]);
  }
  // "From A to B, discover X." -> "Discover X, from A to B."
  m=s.match(/^From (.+?) to (.+), (discover|find|explore|choose from|browse|pick from|search) (.+?)([.!?])$/i);
  if(m){const v={discover:'Find',find:'Find',explore:'Browse','choose from':'Choose from',browse:'Browse','pick from':'Pick from',search:'Search'}[m[3].toLowerCase()]||'Find';
    const short=!/,/.test(m[2]);
    return pick(short?[`${v} ${m[4]}: anything from ${m[1]} to ${m[2]}${m[5]}`,`${v} ${m[4]}, whether that's ${m[1]} or ${m[2]}${m[5]}`]:[`${v} ${m[4]}: anything from ${m[1]} to ${m[2]}${m[5]}`,`${v} ${m[4]}. The choice runs from ${m[1]} to ${m[2]}${m[5]}`]);}
  // "By doing X, subject can Y." -> "Subject can Y by doing X."
  m=s.match(/^By ([a-z]+ing .+?), ((?:companies|businesses|brands|you|we|teams|marketers|people|users|customers|they)\b.+?)([.!?])$/i);
  if(m)return `${m[2].replace(/^\w/,c=>c.toUpperCase())} by ${m[1]}${m[3]}`;
  // "This allows/enables them to X." -> "That way they can X."
  m=s.match(/^This (?:allows|enables|helps) (them|you|us|businesses|companies|teams|users) to (.+)$/i);
  if(m){const who={them:'they',you:'you',us:'we'}[m[1].toLowerCase()]||m[1].toLowerCase();return pick([`That way ${who} can ${m[2]}`,`Now ${who} can ${m[2]}`]);}
  // "Finally, X." -> "Last of all, X." / "And X."
  m=s.match(/^Finally, (.+)$/);
  if(m&&tone!=='professional')return pick([`Last, ${m[1]}`,`And finally, ${m[1]}`,`One more thing: ${m[1]}`]);
  return null;
}
