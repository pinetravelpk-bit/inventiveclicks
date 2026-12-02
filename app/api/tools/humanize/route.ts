// Streams a humanized rewrite as NDJSON lines: {"t":"text"} ... then {"done":true} or {"error":"..."}.
import Anthropic from '@anthropic-ai/sdk';
import {LIMITS,MODEL,clientIp,configured,countWords,dailyCap,isTone,record,systemPrompt,usage,validToken} from '../../../../lib/humanizer';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=120;

const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
let client:Anthropic|null=null;

export async function POST(req:Request){
  if(!configured())return json({error:'The AI Humanizer is being set up. Please try again a little later.'},503);
  let body:{text?:unknown;tone?:unknown;token?:unknown};
  try{body=await req.json()}catch{return json({error:'Invalid request.'},400)}

  const text=String(body.text??'').replace(/\r\n/g,'\n').trim();
  const tone=isTone(body.tone)?body.tone:'standard';
  const unlocked=validToken(body.token);
  const words=countWords(text);
  const maxWords=unlocked?LIMITS.unlockedWords:LIMITS.freeWords;
  if(words<LIMITS.minWords)return json({error:`Please paste at least ${LIMITS.minWords} words so there is enough to rewrite.`},400);
  if(words>LIMITS.unlockedWords)return json({error:`Please keep each rewrite under ${LIMITS.unlockedWords.toLocaleString()} words. Split longer documents into sections.`},413);
  if(words>maxWords)return json({error:`Free rewrites are limited to ${LIMITS.freeWords} words. Add your details to humanize up to ${LIMITS.unlockedWords.toLocaleString()} words at a time.`,gate:true},402);

  const ip=clientIp(req);const used=usage(ip);
  const perDay=unlocked?LIMITS.unlockedPerDay:LIMITS.freePerDay;
  if(used.site>=dailyCap())return json({error:'The humanizer has reached today’s limit. Please try again tomorrow.'},429);
  if(used.ip>=perDay)return json(unlocked?{error:'You have used today’s rewrites. Please come back tomorrow.'}:{error:`You have used your ${LIMITS.freePerDay} free rewrites for today. Add your details to get ${LIMITS.unlockedPerDay} a day.`,gate:true},429);
  record(ip);

  client??=new Anthropic();
  const enc=new TextEncoder();
  const stream=new ReadableStream<Uint8Array>({
    async start(controller){
      const send=(o:unknown)=>controller.enqueue(enc.encode(JSON.stringify(o)+'\n'));
      let wrote=false;
      try{
        const run=client!.beta.messages.stream({
          model:MODEL,
          max_tokens:16000,
          betas:['server-side-fallback-2026-07-01'],
          fallbacks:'default',
          output_config:{effort:'low'},
          system:systemPrompt(tone),
          messages:[{role:'user',content:`<draft>\n${text}\n</draft>`}],
        },{signal:req.signal});
        for await(const event of run){
          if(event.type==='content_block_delta'&&event.delta.type==='text_delta'){wrote=true;send({t:event.delta.text})}
        }
        const final=await run.finalMessage();
        if(final.stop_reason==='refusal')send({error:wrote?'The rewrite stopped early. Please try again or edit the text.':'This text could not be rewritten. Please check it and try again.'});
        else if(final.stop_reason==='max_tokens')send({error:'The rewrite was cut short. Please try a shorter section.'});
        else send({done:true});
      }catch(error){
        if(req.signal.aborted){controller.close();return}
        let message='Something went wrong. Please try again in a moment.';
        if(error instanceof Anthropic.RateLimitError)message='The humanizer is busy right now. Please try again in a minute.';
        else if(error instanceof Anthropic.AuthenticationError)message='The humanizer is being set up. Please try again a little later.';
        else if(error instanceof Anthropic.APIError)console.error('humanize API error',error.status,error.message);
        else console.error('humanize error',error);
        send({error:message});
      }
      controller.close();
    },
  });
  return new Response(stream,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store','X-Accel-Buffering':'no'}});
}
