'use strict';
const fs=require('fs'),path=require('path');
const base=__dirname;
const url=process.env.GDS_EVAL_URL;
if(!url){console.error('Chua co GDS_EVAL_URL. Xem README.md; khong doan endpoint API.');process.exit(2)}
if(!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url) && process.env.GDS_EVAL_ALLOW_REMOTE!=='1'){
 console.error('Chi cho localhost theo mac dinh. Remote can GDS_EVAL_ALLOW_REMOTE=1.');process.exit(2)
}
const key=process.env.GDS_EVAL_PAYLOAD_KEY||'question';
const questions=JSON.parse(fs.readFileSync(path.join(base,'questions_100.json'),'utf8'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const results=[];
function csv(v){const s=String(v??'');return '"'+s.replace(/"/g,'""')+'"'}
(async()=>{
 for(const [i,q] of questions.entries()){
  const start=Date.now();let status=0,data=null,error='';
  try{
   const headers={'Content-Type':'application/json'};
   if(process.env.GDS_EVAL_BEARER_TOKEN)headers.Authorization='Bearer '+process.env.GDS_EVAL_BEARER_TOKEN;
   const r=await fetch(url,{method:'POST',headers,body:JSON.stringify({[key]:q.question}),signal:AbortSignal.timeout(Number(process.env.GDS_EVAL_TIMEOUT_MS||30000))});
   status=r.status;const body=await r.text();try{data=JSON.parse(body)}catch{data={raw:body}}
   if(!r.ok)error='HTTP '+status;
  }catch(e){error=String(e.message||e)}
  const item={id:q.id,group:q.group,question:q.question,http_status:status,latency_ms:Date.now()-start,error,response:data};
  results.push(item);console.log(`${i+1}/100 ${q.id} HTTP ${status||'-'} ${error?'ERROR '+error:'DONE'}`);
  if(process.env.GDS_EVAL_DELAY_MS)await sleep(Number(process.env.GDS_EVAL_DELAY_MS));
 }
 const json=path.join(base,'results_'+stamp+'.json'),csvfile=path.join(base,'results_'+stamp+'.csv');
 fs.writeFileSync(json,JSON.stringify({run_at:new Date().toISOString(),url,model:process.env.AI_MODEL||'',config:process.env.GDS_EVAL_CONFIG||'UNSPECIFIED',results},null,2));
 fs.writeFileSync(csvfile,'id,group,http_status,latency_ms,error,response_json\n'+results.map(x=>[x.id,x.group,x.http_status,x.latency_ms,x.error,JSON.stringify(x.response)].map(csv).join(',')).join('\n'),'utf8');
 console.log('DA GHI',json,csvfile);console.log('CHUA CHAM DIEM; CAN GOLD LABELS VA NGUOI DANH GIA.');
})().catch(e=>{console.error(e);process.exitCode=1});
