'use strict';
const {spawn}=require('node:child_process');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const testFiles=[
  'static-check.cjs','verify-frontend.cjs','integration-check.cjs',
  'test-auth-static.cjs','test-admin-static.cjs','test-workflow.cjs',
  'test-project-integrity.cjs','test-knowledge-static.cjs','test-search.cjs',
  'test-assistant.cjs','test-assistant-ai-mock.cjs','test-ai-intent.cjs','test-tinh-huong.cjs','test-otp-context.cjs','test-financial-emergency.cjs','test-money-lost.cjs','test-scam-handbook.cjs','test-redesign-integration.cjs','test-domain-assistant.cjs','test-feedback.cjs',
  'test-recovery-patch.cjs','test-nationwide.cjs','test-source-sync.cjs','test-official-public-library.cjs','test-official-download-and-task.cjs','test-official-feed-admin.cjs','test-public-start.cjs','test-evidence-intake.cjs','ui-smoke-test.cjs','test-public-reference-visibility.cjs','test-scam-categories.cjs','test-scam-article-flow.cjs','test-file-consistency.cjs','test-source-evidence.cjs','test-sql-feedback-status.cjs','test-sql-harness-safety.cjs',
  'test-security-and-ops.cjs','test-4-pages-and-roles.cjs','test-e2e-5steps-http.mjs','test-admin-workflow-e2e.mjs','test-repo-secrets.cjs','test-no-offtopic.cjs','test-review-label.cjs','test-chat-nang-cap.cjs','test-admin-upgrade.cjs','test-admin-permissions.cjs','test-organization-catalog.cjs',
  // Thêm 22/12/2026: trước đây nằm ngoài danh sách nên hỏng mà không ai biết.
  'test-conversation-compliance.cjs','test-ollama-grounded-and-insights.cjs','test-unified-chat.cjs','test-admin-console-apis.cjs','test-dual-db.cjs',
  'test-scope-guard.cjs','test-auth-otp.cjs','test-retention-cleanup.cjs','test-45-topics-and-adversarial.cjs','test-auto-check.cjs','test-chatbot-fullfix.cjs',
  'test-divorce-residence-suite.cjs','test-media-system.cjs','test-query-normalizer.cjs','test-three-domains.cjs',
];
const more=[
  ['tools/source/collect-sources.cjs','--self-test'],
  ['tools/source/review-evidence.cjs','--self-test'],
];
// Các bộ độc lập nhau nên chạy song song (tối đa 6 bộ một lúc); in kết quả theo từng bộ cho dễ đọc.
const jobs=[...testFiles.map(f=>['tools/'+f]),...more];
const limit=Math.max(1,Math.min(6,Math.floor(os.cpus().length/2)));
const failed=[];
let next=0,passed=0;
function runOne([file,...args]){
 return new Promise(resolve=>{
  const cp=spawn(process.execPath,[path.join(root,file),...args],{cwd:root,env:{...process.env,NODE_ENV:'test'}});
  const out=[];
  cp.stdout.on('data',d=>out.push(d));cp.stderr.on('data',d=>out.push(d));
  cp.on('error',e=>out.push(Buffer.from(String(e))));
  cp.on('close',code=>{
   console.log('\n=== '+file+' ===\n'+Buffer.concat(out).toString('utf8').trimEnd());
   if(code===0)passed++;else{failed.push(file);console.error('FAILED '+file+' (exit='+code+')');}
   resolve();
  });
 });
}
async function worker(){while(next<jobs.length)await runOne(jobs[next++]);}
Promise.all(Array.from({length:limit},worker)).then(()=>{
 if(failed.length){console.error('\nOFFLINE TESTS: '+failed.length+' suites FAILED: '+failed.join(', '));process.exit(1);}
 console.log('\nOFFLINE TESTS: '+passed+'/'+jobs.length+' suites PASSED. Live SQL/HTTP not included.');
});
