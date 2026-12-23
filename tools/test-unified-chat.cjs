const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');const read=s=>fs.readFileSync(path.join(root,s),'utf8');
const widget=read('public/js/gds-chat.js');new Function(widget);
assert(widget.includes("'/api/assistant/ask'"));
assert(widget.includes("'/api/admin/assistant/ask'"));
assert(widget.includes('GDSChat'));
assert(/const domain ?= ?'ALL'/.test(widget));
assert(widget.includes('sourceUrl'));
assert(/\.protocol ?===? ?'https:'/.test(widget));
assert(widget.includes('textContent'));
assert(!widget.includes('location.assign'));
assert(!widget.includes('localStorage'));
assert(!widget.includes('sessionStorage'));
for(const name of ['index','phap-luat-quyen-loi','thu-tuc-hanh-chinh','canh-bao-lua-dao','bieu-mau-bao-cao','tim-kiem-tri-thuc','bat-dau']){
 const html=read('public/'+name+'.html');
 assert(html.includes('/js/gds-chat.js')&&html.includes('/css/gds-chat.css'),name);
 assert(!html.includes('src="./js/gds-ai-topic-bridge.js"'),name);
 assert(!html.includes('src="./js/gds-ai-report-bridge.js"'),name);
 assert(!html.includes('src="./js/gds-ai-launcher.js"'),name);
 assert(!html.includes('id="chatModal"')&&!html.includes('id="aiChatModal"'),name);
}
const standalone=read('public/tro-ly-ai.html');assert(standalone.includes('id="gds-chat-host"'));
assert(!standalone.includes('gds-links')&&!standalone.includes('gds-evidence'));
// Phần này từng bị một commit chép đè bản cũ làm mất (21/12): người dân thấy mã thô "[S2]".
for(const t of ['Giấy tờ cần chuẩn bị','function citedText','gds-chat-cite',"answer.nextSteps, 8, true"])assert(widget.includes(t),'gds-chat.js thiếu: '+t);
const home=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
assert(home.includes('canh-bao-lua-dao.html#khan-cap'),'Trang chủ thiếu lối tắt khẩn cấp');
assert(fs.readFileSync(path.join(root,'public/canh-bao-lua-dao.html'),'utf8').includes('id="khan-cap"'));
console.log('UNIFIED CHAT STATIC: PASS (7 public pages, no redirect, compact answers, no persistent questions)');
