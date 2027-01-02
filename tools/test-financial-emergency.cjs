'use strict';
const EXTRAS = require('./lib/assistant-extras.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
function load(file,deps={}){const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true}}).outputText;const mod={exports:{}};new Function('require','module','exports',code)((id)=>{if(Object.hasOwn(deps,id))return deps[id];if(id.startsWith('node:'))return require(id);throw Error('Unknown dep '+id)},mod,mod.exports);return mod.exports;}
const search=load('src/search/search.logic.ts');
const catalog=load('src/assistant/assistant.catalog.ts');
const logic=load('src/assistant/assistant.logic.ts',{'../search/search.logic':search,'./assistant.catalog':catalog});
const triage=load('src/assistant/assistant.triage.ts',{'../search/search.logic':search,'./assistant.catalog':catalog});
const intentClassifier=load('src/assistant/intent-classifier.ts',{fs,path});
const service=load('src/assistant/assistant.service.ts',{'@nestjs/common':{Injectable:()=>x=>x,Logger:class{warn(){}},ServiceUnavailableException:class extends Error{}},'../search/search.service':{},'./assistant.logic':logic,'./assistant.triage':triage, ...EXTRAS.assistantModules,'./assistant.catalog':catalog,'./intent-classifier':intentClassifier});
let searchCalls=0;const svc=new service.AssistantService({search:async()=>{searchCalls++;throw Error('SQL offline')}});
(async()=>{
 const h=['nhân viên ngân hàng yêu cầu tôi cung cấp otp','tôi lỡ cung cấp rồi'];
 const x=await svc.ask({question:'tôi không còn truy cập vào ví điện tử của tôi nữa và tôi thấy thông báo trừ hết tiền của tôi rồi',history:h},false);
 assert.equal(x.status,'SAFETY_GUIDANCE');assert.equal(x.urgentSafety,true);
 assert.match(x.answer.summary,/ví điện tử.*trừ tiền|ví điện tử có giao dịch trừ tiền/i);
 assert(x.answer.nextSteps.some(s=>/tổng đài/i.test(s)));
 assert(x.answer.nextSteps.some(s=>/tra soát/i.test(s)));
 assert(x.answer.nextSteps.some(s=>/công an/i.test(s)));
 assert(!x.answer.citationIds.length);
 const y=await svc.ask({question:'tôi không đăng nhập được vào ví điện tử',history:h},false);
 assert.equal(y.status,'SAFETY_GUIDANCE');
 const z=await svc.ask({question:'Tôi bị trừ tiền dù không thực hiện giao dịch',history:[]},false);
 assert.equal(z.status,'SAFETY_GUIDANCE');
 const unrelated=triage.financialEmergencyFirstAid('tôi đi làm hộ chiếu',h);
 assert.equal(unrelated,null);
 assert.equal(searchCalls,0,'Time critical first-aid must not wait for SQL');
 // Đã chuyển tiền cho kẻ gian: gọi ngân hàng phải là bước đầu tiên, rồi bằng chứng, rồi công an.
 for(const [q,history] of [
  ['Tôi vừa chuyển 20 triệu cho kẻ giả danh công an, giờ làm gì?',[]],
  ['lỡ chuyển khoản cho lừa đảo',[]],
  ['Mẹ tôi đã gửi tiền cho bọn lừa đảo hôm qua',[]],
  ['Người ta gọi nói con tôi cấp cứu, tôi đã chuyển 20 triệu rồi',[]],
  ['tôi vừa chuyển 5 triệu rồi',['Có người giả danh công an gọi cho tôi']],
 ]){
  const r=await svc.ask({question:q,history},false);
  assert.equal(r.status,'SAFETY_GUIDANCE',q);assert.equal(r.urgentSafety,true,q);
  assert.match(r.answer.nextSteps[0],/^GỌI NGAY tổng đài chính thức/,q);
  assert.match(r.answer.nextSteps[0],/tra soát/,q);assert.match(r.answer.nextSteps[0],/phong tỏa/,q);
  assert.match(r.answer.nextSteps[1],/biên lai/,q);assert.match(r.answer.nextSteps[2],/công an/i,q);
  assert.match(r.answer.summary,/không chắc/i,q);
 }
 // Bấm link lạ rồi mất tiền, không nhắc ngân hàng: vẫn phải hướng dẫn ngay, ngắt mạng trước.
 for(const q of ['tôi nhấp vào link lạ xong mất hết tiền','cài app theo người ta chỉ rồi bay sạch tiền','quét mã qr xong mất trắng tiền']){
  const r=await svc.ask({question:q},false);
  assert.equal(r.status,'SAFETY_GUIDANCE',q);assert.match(r.answer.nextSteps[0],/tắt wifi/,q);
  assert.match(r.answer.nextSteps[1],/^GỌI NGAY tổng đài/,q);
 }
 assert.equal(triage.financialEmergencyFirstAid('tôi đánh bạc mất hết tiền'),null);
 // Chưa chuyển tiền: khuyên đừng chuyển và tự gọi xác minh, không nói như đã mất tiền.
 for(const q of ['Có người gọi bảo con tôi cấp cứu cần chuyển tiền gấp','số lạ nhắn tin nói ba tôi bị tai nạn kêu chuyển khoản viện phí','Có người gọi bảo con tôi cấp cứu cần chuyển tiền, tôi chưa chuyển']){
  const r=await svc.ask({question:q},false);
  assert.equal(r.status,'SAFETY_GUIDANCE',q);
  const text=JSON.stringify(r.answer);
  assert.doesNotMatch(text,/đã mất|tra soát/i,q);
  assert.match(r.answer.nextSteps[0],/^Đừng chuyển tiền/,q);assert.match(text,/nhà trường|bệnh viện/,q);
 }
 // Giao dịch bình thường, chưa chuyển, hoặc tiền đi chiều ngược lại: không phải khẩn cấp.
 for(const q of ['chuyển tiền đặt cọc mua nhà cần lưu ý gì','Kẻ giả danh công an đòi 20 triệu nhưng tôi chưa chuyển','Tôi vừa chuyển nhà, có người giả danh công an tới hỏi','Con tôi cấp cứu ở bệnh viện thì bảo hiểm trả bao nhiêu','Tôi vừa chuyển khoản tiền học phí cho trường'])
  assert.equal(triage.financialEmergencyFirstAid(q),null,q);
 assert.equal(triage.shouldClarifyScam('chuyển tiền đặt cọc mua nhà cần lưu ý gì'),null);
 assert.equal(search.analyze('chuyển tiền đặt cọc mua nhà cần lưu ý gì').urgentSafety,false);
 // Có dấu hiệu ép hoặc lừa thì vẫn phải cảnh báo dù có từ "đặt cọc".
 assert.equal(search.analyze('Họ yêu cầu chuyển tiền đặt cọc mua nhà gấp cần lưu ý gì').urgentSafety,true);
 assert.equal(triage.shouldClarifyScam('tôi bị lừa chuyển tiền đặt cọc mua nhà'),'scam');
 assert.doesNotMatch(triage.scamClarification('người lạ bảo chuyển tiền','scam',false).summary,/đã mất/);
 assert.equal(searchCalls,0,'Time critical first-aid must not wait for SQL');
 console.log('FINANCIAL EMERGENCY: PASS (wallet lost money, OTP follow-up, account lock, no false citations)');
})().catch(e=>{console.error(e);process.exitCode=1});
