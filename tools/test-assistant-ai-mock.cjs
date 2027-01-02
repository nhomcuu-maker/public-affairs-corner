'use strict';
// Legacy model-mode regression only. Public server defaults to grounded-only mode.
process.env.AI_ALLOW_UNVERIFIED_GENERAL='1';
const EXTRAS = require('./lib/assistant-extras.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ts=require('typescript');
const root=path.resolve(__dirname,'..');
function compile(f,overrides={}){
 const code=ts.transpileModule(fs.readFileSync(path.join(root,f),'utf8'),{
   fileName:f,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true,emitDecoratorMetadata:false},reportDiagnostics:true
 });
 assert.equal((code.diagnostics||[]).filter(x=>x.category===ts.DiagnosticCategory.Error).length,0);
 const mod={exports:{}};
 new Function('require','module','exports',code.outputText)((s)=>{
   if(s in overrides)return overrides[s];
   throw new Error('unexpected dependency '+s);
 },mod,mod.exports);
 return mod.exports;
}
const searchLogic=compile('src/search/search.logic.ts');
const logic=compile('src/assistant/assistant.logic.ts',{'../search/search.logic':searchLogic});
const triage=compile('src/assistant/assistant.triage.ts',{'../search/search.logic':searchLogic});
const intentClassifier=compile('src/assistant/intent-classifier.ts',{fs,path});
const mod=compile('src/assistant/assistant.service.ts',{
 '@nestjs/common':{Injectable:()=>x=>x,Logger:class{warn(){} log(){} debug(){}},ServiceUnavailableException:class extends Error{}},
 '../search/search.service':{SearchService:class{}},
 './assistant.logic':logic,
 './assistant.catalog':{catalogEvidence:()=>[]},
 './assistant.triage':triage, ...EXTRAS.assistantModules,
 './intent-classifier':intentClassifier,
});
const doc=(status='published')=>({versionId:1,businessCode:'GDS-MVP-LEGAL',domain:'LEGAL',title:'Quyền lợi BHTN',summary:'Cần kiểm tra quá trình đóng và lý do nghỉ việc',editorialStatus:status,sources:[{title:'Nguồn tham khảo',url:'https://example.org/x',status:status==='published'?'accepted':'pending_review'}]});
const search={
  retrieval:'RULE_BASED_LEXICAL',intent:'BENEFIT',urgentSafety:false,missingInformation:['Thời gian đóng bảo hiểm'],links:[],
  results:[doc()],related:[],
};
let lookup={...search};
const svc=new mod.AssistantService({
 search:async(_query,staff)=>lookup,
 excerptsForAssistant:async()=>new Map([[1,'Quy trình đăng ký trợ cấp phải kiểm tra điều kiện được ghi trong dữ liệu.']]),
});
// This test intentionally mocks the remote OpenAI-compatible provider.
// It must NOT inherit the live Ollama launcher environment: the expectation
// below is Authorization: Bearer mock-key, not the Ollama token.
const old={AI_PROVIDER:process.env.AI_PROVIDER,AI_API_KEY:process.env.AI_API_KEY,AI_MODEL:process.env.AI_MODEL,AI_ALLOW_STAFF_DRAFTS:process.env.AI_ALLOW_STAFF_DRAFTS,AI_BASE_URL:process.env.AI_BASE_URL,fetch:global.fetch};
process.env.AI_PROVIDER='openai';
delete process.env.AI_BASE_URL;
delete process.env.AI_ALLOW_STAFF_DRAFTS;
let total=0;async function run(name,cb){await cb();console.log('PASS '+(++total)+': '+name);}
(async()=>{
 await run('Without API key: honest retrieval only',async()=>{
   delete process.env.AI_API_KEY;delete process.env.AI_MODEL;
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'RETRIEVAL_ONLY');assert.equal(a.modelActive,false);
 });
 await run('No public evidence: model gives general guidance without fake citations',async()=>{
   process.env.AI_API_KEY='mock-key';process.env.AI_MODEL='mock-model';lookup={...search,results:[],related:[]};
   global.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Bạn có thể tìm hiểu điều kiện hưởng nhưng cần đối chiếu văn bản hiện hành.',citationIds:[],nextSteps:['Liên hệ trung tâm dịch vụ việc làm để đối chiếu hồ sơ.']})}}]})});
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'AI_GENERATED');assert.equal(a.answer.citationIds.length,0);lookup={...search};
 });
 await run('Mock provider returns AI-generated grounded answer',async()=>{
   let requests=0;
   global.fetch=async(_url,options)=>{requests++;assert(options.headers.Authorization==='Bearer mock-key');
     const body=JSON.parse(options.body);assert(body.messages[1].content.includes('S1'));
     assert(body.max_tokens<=900,'Groq miễn phí: 1000 token trả lời mỗi phút, xin quá thì bị từ chối 429');
     return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Theo chứng cứ cần đối chiếu điều kiện',citationIds:['S1'],conditions:['Cần biết thời gian đóng']})}}]})};
   };
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'AI_GENERATED');assert.deepEqual(a.answer.citationIds,['S1']);assert.equal(requests,1);
 });
 await run('Provider failure falls back without hallucination',async()=>{
   global.fetch=async()=>({ok:false,status:503});
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'PROVIDER_UNAVAILABLE');
 });
 await run('Staff drafts are NEVER sent by default',async()=>{
   lookup={...search,results:[doc('draft')]};process.env.AI_ALLOW_STAFF_DRAFTS='false';
   global.fetch=async()=>{throw Error('Draft leaked!');};
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},true);
   assert.equal(a.status,'RETRIEVAL_ONLY');assert.equal(a.mode,'STAFF_DRAFT_PREVIEW');
 });
 await run('Explicitly authorized staff preview is watermarked',async()=>{
   process.env.AI_ALLOW_STAFF_DRAFTS='true';
   global.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Bản nháp cần xác minh',citationIds:['S1']})}}]})});
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},true);
   assert.equal(a.status,'AI_GENERATED');assert(a.answer.warnings[0].includes('CHƯA XÁC MINH'));
 });
 await run('Sensitive email is removed BEFORE provider call',async()=>{
   lookup={...search,results:[doc('published')]};
   global.fetch=async(_u,options)=>{
     assert(!options.body.includes('user@domain.com'));
     return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Đối chiếu',citationIds:['S1']})}}]})};
   };
   const a=await svc.ask({question:'Hỏi quyền lợi qua user@domain.com được không?'},false);
   assert.equal(a.status,'AI_GENERATED');
 });
 // Mỗi câu chỉ gửi AI tối đa 3 tài liệu, sát tên thủ tục nhất, mỗi tài liệu một nguồn.
 const accepted=n=>({title:'Nguồn '+n,url:'https://example.org/'+n,status:'accepted'});
 const tt=(versionId,businessCode,title,sources=[accepted(versionId)])=>({versionId,businessCode,domain:'ADMIN',title,summary:'Thủ tục đăng ký thường trú và cư trú',editorialStatus:'published',sources});
 const residence=[
   tt(11,'LIEN-THONG','Thủ tục liên thông điện tử đăng ký khai sinh, đăng ký thường trú, cấp thẻ BHYT cho trẻ em',[accepted('a'),accepted('b')]),
   tt(12,'THUONG-TRU','Thủ tục đăng ký thường trú'),
   tt(13,'TAM-TRU','Thủ tục đăng ký tạm trú trực tuyến qua Cổng Dịch vụ công'),
   tt(14,'KHAI-TU','Thủ tục đăng ký khai tử và liên thông xóa đăng ký thường trú, trợ cấp mai táng'),
   tt(15,'TRE-EM','Đăng ký khai sinh, đăng ký thường trú, cấp thẻ bảo hiểm y tế cho trẻ em dưới 6 tuổi'),
 ];
 const residenceSvc=new mod.AssistantService({
   search:async()=>({...search,intent:'PROCEDURE',results:residence,related:[]}),
   excerptsForAssistant:async()=>new Map(residence.map(d=>[d.versionId,'Hướng dẫn đăng ký thường trú, cư trú theo tài liệu '+d.businessCode])),
 });
 const askResidence=async(pick)=>{
   let sent=[];
   global.fetch=async(_u,options)=>{
     sent=JSON.parse(JSON.parse(options.body).messages[1].content).evidence;
     return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Nộp hồ sơ tại cơ quan đăng ký cư trú.',citationIds:[pick(sent)]})}}]})};
   };
   const a=await residenceSvc.ask({question:'Đăng ký thường trú cần giấy tờ gì và nộp ở đâu?'},false);
   return {a,sent};
 };
 await run('At most 3 distinct documents are sent, closest title first',async()=>{
   const {a,sent}=await askResidence(s=>s[0].id);
   assert.equal(sent.length,3);assert.equal(sent[0].title,'Thủ tục đăng ký thường trú');
   assert.equal(new Set(sent.map(x=>x.title)).size,3);
   assert.equal(a.status,'AI_GENERATED');
   assert.deepEqual(a.evidence.map(x=>x.id),sent.map(x=>x.id));
   assert.equal(a.evidence.find(x=>x.id===a.answer.citationIds[0]).businessCode,'THUONG-TRU');
   assert(a.evidence.every(x=>!('excerpt' in x)));
 });
 await run('Citing a document that was NOT sent to the model is rejected',async()=>{
   const {a,sent}=await askResidence(s=>['S1','S2','S3','S4','S5','S6'].find(id=>!s.some(x=>x.id===id)));
   assert.equal(sent.length,3);
   assert.equal(a.status,'RETRIEVAL_ONLY');assert.equal(a.modelActive,false);
 });
 await run('Selection keeps search order on ties and respects the limit',async()=>{
   const e=(id,code,title)=>({id,businessCode:code,title});
   assert.deepEqual(logic.selectModelEvidence('xyz abc',[e('S1','A','Một'),e('S2','B','Hai')]).map(x=>x.id),['S1','S2']);
   assert.equal(logic.selectModelEvidence('thường trú',[e('S1','A','a'),e('S2','B','b'),e('S3','C','c'),e('S4','D','d')]).length,3);
   assert.deepEqual(logic.selectModelEvidence('thường trú',[]),[]);
 });
 await run('Top search result is always kept even when its title is a weaker match',async()=>{
   const e=(id,code,title)=>({id,businessCode:code,title});
   const picked=logic.selectModelEvidence('Điều kiện hưởng trợ cấp thất nghiệp là gì?',[
     e('S1','LUAT','Luật Việc làm số 74/2025/QH15: Quyền lợi trợ cấp thất nghiệp'),
     e('S2','TT-2026','Thủ tục hưởng trợ cấp thất nghiệp năm 2026'),
     e('S3','TT','Giải quyết hưởng trợ cấp thất nghiệp'),
     e('S4','TT-ONLINE','Thủ tục giải quyết hưởng trợ cấp thất nghiệp trực tuyến'),
   ]);
   assert.equal(picked.length,3);assert(picked.some(x=>x.id==='S1'));assert.equal(picked[0].id,'S3');
 });
 await run('Internal codes are never sent; real procedure codes are',async()=>{
   const {sent}=await askResidence(s=>s[0].id);
   assert(sent.every(x=>!('businessCode' in x)));
   const saved=residence[1].businessCode;residence[1].businessCode='1.004222';
   try{const real=await askResidence(s=>s[0].id);assert.equal(real.sent[0].businessCode,'1.004222');}
   finally{residence[1].businessCode=saved;}
 });
 await run('Short rate limit: waits and retries once; long or repeated limit falls back',async()=>{
   const limited=s=>({ok:false,status:429,headers:{get:()=>s}});
   const good={ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Đối chiếu điều kiện',citationIds:['S1']})}}]})};
   const ask=async replies=>{let n=0;global.fetch=async()=>replies[Math.min(n++,replies.length-1)];
     const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);return [a.status,n];};
   lookup={...search,results:[doc('published')]};
   assert.deepEqual(await ask([limited('0'),good]),['AI_GENERATED',2]);
   assert.deepEqual(await ask([limited('0'),limited('0')]),['PROVIDER_UNAVAILABLE',2]);
   assert.deepEqual(await ask([limited('600')]),['PROVIDER_UNAVAILABLE',1]);
   assert.deepEqual(await ask([limited(null)]),['PROVIDER_UNAVAILABLE',1]);
 });
 await run('AI rejects all sources: show safe guidance, never the unrelated document',async()=>{
   lookup={...search,results:[doc('published')]};let calls=0;
   global.fetch=async()=>{calls++;return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Kho chưa có tài liệu phù hợp.',citationIds:[]})}}]})};};
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'RETRIEVAL_ONLY');assert.equal(calls,2);assert.deepEqual(a.evidence,[]);assert.deepEqual(a.answer.citationIds,[]);
   assert(!a.answer.summary.includes('Quyền lợi BHTN'),a.answer.summary);
 });
 await run('Per-item citation marks: keep real ones, drop invented ones, list documents',async()=>{
   lookup={...search,results:[doc('published')]};
   global.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({
     summary:'Cần đối chiếu điều kiện trước khi nộp [S1].',documents:['Tờ khai đề nghị [S1]'],
     nextSteps:['Kiểm tra điều kiện [S1]','Bước tự bịa [S9]'],citationIds:[]})}}]})});
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'AI_GENERATED');assert.deepEqual(a.answer.citationIds,['S1']);
   assert.deepEqual(a.answer.nextSteps,['Kiểm tra điều kiện [S1]','Bước tự bịa']);
   assert.deepEqual(a.answer.documents,['Tờ khai đề nghị [S1]']);
 });
 await run('Fake VNeID app call: anti-scam steps at once, no AI call',async()=>{
   global.fetch=async()=>{throw Error('must not call AI');};
   const a=await svc.ask({question:'Có người gọi bảo cài app VNeID giả để cập nhật định danh, tôi phải làm sao?'},false);
   assert.equal(a.status,'SAFETY_GUIDANCE');assert(a.answer.nextSteps.length>=3);
   assert.equal(triage.fakeAppScamGuidance('Cách cài VNeID để đăng ký tạm trú trực tuyến'),null);
   assert.equal(triage.fakeAppScamGuidance('Giá vé xe buýt bao nhiêu?'),null);
 });
 await run('Red-light fine: unrelated fee circular is not evidence; topic guidance instead',async()=>{
   const circular={id:'S1',businessCode:'TT-117',domain:'LEGAL',title:'Thông tư 117/2026/TT-BTC miễn, giảm phí, lệ phí',summary:'Miễn giảm phí lệ phí phát triển công dân số',excerpt:'Mức thu phí, lệ phí và tiền phạt chậm nộp',sourceStatus:'accepted',editorialStatus:'published'};
   assert.equal(triage.gdsEvidenceFits('Vượt đèn đỏ bị phạt bao nhiêu tiền?',circular),false);
   assert.equal(triage.evidenceMatchesQuestion('Vượt đèn đỏ bị phạt bao nhiêu tiền?',circular),false);
   const g=triage.gdsSafeGuidance('Vượt đèn đỏ bị phạt bao nhiêu tiền?');
   assert(g&&/phạt/.test(g.summary)&&!/\d/.test(g.summary));
   assert(logic.createSystemPrompt(false).includes('TRẢ LỜI THẲNG'));
 });
 await run('Outdated agency names are replaced; divorce guidance is consistent',async()=>{
   const r=logic.replaceOutdatedAgencies;
   assert.equal(r('Tra cứu trên Cổng Chính phủ hoặc Bộ Lao động - Thương binh và Xã hội.'),'Tra cứu trên Cổng Chính phủ hoặc Bộ Nội vụ.');
   assert.equal(r('Liên hệ Phòng Lao động – Thương binh và Xã hội tại địa phương'),'Liên hệ Ủy ban nhân dân cấp xã tại địa phương');
   assert.equal(r('Hỏi Sở LĐTBXH'),'Hỏi Sở Nội vụ');
   assert(!/Thương binh/i.test(r('Hỏi Bộ/Phòng Lao động - Thương binh và Xã hội')));
   assert.equal(r('Trung tâm Dịch vụ việc làm tiếp nhận hồ sơ'),'Trung tâm Dịch vụ việc làm tiếp nhận hồ sơ');
   lookup={...search,results:[doc('published')]};
   global.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({
     summary:'Mức lương do Chính phủ quy định [S1].',nextSteps:['Hỏi Phòng Lao động - Thương binh và Xã hội [S1]'],citationIds:['S1']})}}]})});
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'AI_GENERATED');assert(!JSON.stringify(a.answer).includes('Thương binh'),JSON.stringify(a.answer));
   const g=triage.gdsSafeGuidance('Thủ tục ly hôn thuận tình như thế nào?');
   assert(g&&/Tòa án/.test(g.summary));
   assert(!g.warnings.some(w=>/không tự khẳng định/.test(w)),'warning contradicts listed steps');
 });
 await run('giả danh công an có hướng dẫn soạn sẵn, không cần AI',async()=>{
   global.fetch=async()=>{throw new Error('must not call AI');};
   const a=await svc.ask({question:'Có người gọi xưng công an bắt tôi chuyển tiền để điều tra'},false);
   assert.equal(a.status,'SAFETY_GUIDANCE');assert(/đừng chuyển tiền/i.test(a.answer.summary));
   for(const q of ['Công an gọi điện nói tôi liên quan vụ án rửa tiền','Số lạ nhắn tin là viện kiểm sát yêu cầu xác minh tài khoản'])
     assert(triage.policeImpersonationGuidance(q),q);
   for(const q of ['Công an xã tiếp nhận hồ sơ đăng ký tạm trú ở đâu?','Nộp phạt giao thông chuyển khoản cho công an được không?','Tôi gọi công an phường hỏi thủ tục xác nhận cư trú','Cảnh báo cuộc gọi giả danh công an yêu cầu chuyển tiền'])
     assert.equal(triage.policeImpersonationGuidance(q),null,q);
 });
 await run('ghi chú không nói "chưa xác minh" khi chỉ dùng tài liệu đã công bố',async()=>{
   lookup={...search,results:[doc('published')]};
   global.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({summary:'Cần kiểm tra quá trình đóng [S1].',citationIds:['S1']})}}]})});
   const a=await svc.ask({question:'Tôi nghỉ việc có trợ cấp không?'},false);
   assert.equal(a.status,'AI_GENERATED');assert(!/chưa qua quy trình/.test(a.notice),a.notice);
 });
 console.log('STEP 11 PROVIDER MOCK: '+total+'/'+total+' PASS; no external AI costs.');
})().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>{
 for(const key of ['AI_PROVIDER','AI_API_KEY','AI_MODEL','AI_ALLOW_STAFF_DRAFTS','AI_BASE_URL']){
   if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];
 }
 global.fetch=old.fetch;
});

