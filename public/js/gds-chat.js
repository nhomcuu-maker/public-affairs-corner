(()=>{
  'use strict';
  // One same-origin chat UI for the public site; never redirects or stores raw questions.
  const root=document.getElementById('gds-chat-host') || document.body;
  const full=Boolean(document.getElementById('gds-chat-host'));
  // Search all domains so the assistant can answer questions beyond the current page.
  const domain='ALL';
  const el=(tag,cls,text,parent)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);if(parent)parent.appendChild(n);return n;};
  const wrap=el('section',full?'gds-chat gds-chat-full':'gds-chat gds-chat-popup',undefined,root);
  wrap.setAttribute('aria-label','Trợ lý Dân Sinh');
  if(!full){wrap.id='gds-chat-panel';wrap.hidden=true;}
  const header=el('header','gds-chat-header',undefined,wrap);
  const title=el('div','gds-chat-title',undefined,header);
  el('span','gds-chat-symbol','✦',title);el('span','', 'Trợ lý Dân Sinh',title);
  const actions=el('div','gds-chat-actions',undefined,header);
  const clear=el('button','gds-chat-clear','Cuộc trò chuyện mới',actions);clear.type='button';clear.title='Xóa nội dung chat khỏi trang hiện tại';
  let toggle;
  if(!full){
    const close=el('button','gds-chat-close','×',actions);close.type='button';close.setAttribute('aria-label','Đóng trò chuyện');
    close.addEventListener('click',()=>setOpen(false));
    toggle=el('button','gds-chat-launch','✦ Hỏi trợ lý',document.body);toggle.type='button';toggle.setAttribute('aria-controls','gds-chat-panel');toggle.setAttribute('aria-expanded','false');
    toggle.addEventListener('click',()=>setOpen(wrap.hidden));
  }
  const feed=el('div','gds-chat-messages',undefined,wrap);
  feed.setAttribute('role','log');feed.setAttribute('aria-live','polite');feed.setAttribute('aria-relevant','additions');feed.setAttribute('aria-label','Nội dung trò chuyện');
  const foot=el('div','gds-chat-bottom',undefined,wrap);
  el('p','gds-chat-hint','Phạm vi hỗ trợ: chỉ tra cứu pháp luật, thủ tục hành chính, quyền lợi dân sinh và phòng chống lừa đảo. Không gửi OTP, mật khẩu hoặc thông tin cá nhân; câu trả lời chỉ để tham khảo.',foot);
  const isStaticHost=typeof location!=='undefined' && location.hostname.endsWith('.github.io');
  const consentRow=el('div','gds-chat-consent',undefined,foot);
  if(isStaticHost)consentRow.hidden=true;
  const consentLabel=el('label','',undefined,consentRow);
  const consentCheck=el('input','',undefined,consentLabel);consentCheck.type='checkbox';consentCheck.checked=false;consentCheck.id='gds-chat-consent-save';
  el('span','',' Lưu hội thoại ẩn danh (tự xóa sau 180 ngày)',consentLabel);
  const deleteSavedBtn=el('button','gds-chat-delete-saved','Xóa hội thoại của tôi',consentRow);
  deleteSavedBtn.type='button';deleteSavedBtn.hidden=true;
  deleteSavedBtn.style.cssText='border:1px solid #cbd5e0;background:#fff;color:#b91c1c;border-radius:6px;padding:3px 9px;font-size:12px;cursor:pointer';
  let staff=false;
  if(full){
    const detail=el('details','gds-chat-staff',undefined,foot);
    el('summary','', 'Tùy chọn thử nghiệm nội bộ',detail);
    const label=el('label','',undefined,detail);
    const check=el('input','',undefined,label);check.type='checkbox';check.id='gds-chat-drafts';
    el('span','', 'Dùng bản nháp (yêu cầu đăng nhập và phân quyền)',label);
    check.addEventListener('change',()=>{staff=check.checked;clearChat();});
  }
  const form=el('form','gds-chat-form',undefined,foot);
  const input=el('textarea','gds-chat-input',undefined,form);input.rows=1;input.maxLength=240;input.required=true;input.setAttribute('aria-label','Nhập câu hỏi');input.placeholder='Nhập câu hỏi của bạn...';
  const submit=el('button','gds-chat-submit','Gửi',form);submit.type='submit';
  const cancelBtn=el('button','gds-chat-cancel','Hủy',form);cancelBtn.type='button';cancelBtn.hidden=true;
  const notice=el('p','gds-chat-notice',undefined,foot);notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  let waiting=false; let aborter=null; let sequence=0;
  const SESSION_KEY='gds_chat_session_v1';
  let recentQuestions=[]; // short, session-scoped conversation context (up to 10 turns); cleared on new chat
  let sessionHistory=[];
  let savedConversationId=null;
  function saveSession(){try{if(typeof sessionStorage!=='undefined')sessionStorage.setItem(SESSION_KEY,JSON.stringify(sessionHistory.slice(-10)));}catch{}}
  function loadSession(){
    try{
      if(typeof sessionStorage==='undefined')return [];
      const raw=sessionStorage.getItem(SESSION_KEY);
      const arr=raw?JSON.parse(raw):[];
      return Array.isArray(arr)?arr.filter(x=>x&&typeof x.q==='string'&&x.d&&typeof x.d==='object').slice(-10):[];
    }catch{return [];}
  }
  function makeClientToken(){const b=new Uint8Array(16);(window.crypto||globalThis.crypto).getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');}
  let clientToken=makeClientToken();
  function scroll(){feed.scrollTop=feed.scrollHeight;}
  function isEmergencyQuestion(q){const s=String(q||'').toLowerCase();return /(chuyển tiền|công an|tòa án|viện kiểm sát|otp|mã xác nhận|cài app|lừa đảo|chiếm đoạt|phong tỏa|bắt giữ|đe dọa)/.test(s);}
  function welcome(){
    const block=el('div','gds-chat-bubble gds-chat-bot',undefined,feed);
    el('p','', 'Xin chào! Bạn cần tìm hiểu về quyền lợi, thủ tục hành chính hay nhận diện lừa đảo?',block);
    if(isStaticHost){el('p','gds-chat-static-note','Bản trình diễn tĩnh — trợ lý cần máy chủ để trả lời. Bạn vẫn có thể xem hướng dẫn khẩn cấp hoặc tìm trong Thư viện.',block);}
    scroll();
  }
  function clearChat(){recentQuestions=[];sessionHistory=[];try{if(typeof sessionStorage!=='undefined')sessionStorage.removeItem(SESSION_KEY);}catch{}savedConversationId=null;clientToken=makeClientToken();deleteSavedBtn.hidden=true;sequence++;if(aborter){aborter.abort();aborter=null;}waiting=false;submit.disabled=false;cancelBtn.hidden=true;input.disabled=false;input.value='';notice.textContent='';feed.replaceChildren();welcome();}
  cancelBtn.addEventListener('click',()=>{
    if(!waiting||!aborter)return;
    sequence++;aborter.abort();aborter=null;waiting=false;submit.disabled=false;cancelBtn.hidden=true;input.disabled=false;
    const lastPending=feed.querySelector('.gds-chat-pending');
    if(lastPending)fail(lastPending,'Đã hủy yêu cầu tìm căn cứ.');
    notice.textContent='Đã hủy yêu cầu.';input.focus();
  });
  deleteSavedBtn.addEventListener('click',async()=>{
    if(!savedConversationId)return;
    deleteSavedBtn.disabled=true;
    try{
      const r=await fetch('/api/assistant/conversation/delete',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({conversationId:savedConversationId,clientToken})});
      if(!r.ok)throw Error('HTTP '+r.status);
      clearChat();notice.textContent='Đã xóa hoàn toàn hội thoại đã lưu.';
    }catch(err){notice.textContent='Không xóa được hội thoại: '+(err.message||String(err));}
    finally{deleteSavedBtn.disabled=false;}
  });
  clear.addEventListener('click',clearChat);welcome();
  if(!staff){
    const prev=loadSession();
    if(prev.length){
      sessionHistory=prev;
      recentQuestions=prev.filter(x=>x.d.status!=='OUT_OF_SCOPE'&&x.d.status!=='INSUFFICIENT_EVIDENCE').map(x=>x.q).slice(-10);
      for(const turn of prev){
        userBubble(turn.q);
        const bubble=el('div','gds-chat-bubble gds-chat-bot',undefined,feed);
        renderAnswer(bubble,turn.d);
      }
      scroll();
    }
  }
  function setOpen(state){wrap.hidden=!state;toggle?.setAttribute('aria-expanded',String(state));if(state){input.focus();scroll();}else toggle?.focus();}
  if(!full)document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!wrap.hidden)setOpen(false);});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit();}});
  function userBubble(text){const b=el('div','gds-chat-bubble gds-chat-user',undefined,feed);el('p','',text,b);scroll();}
  function safeLink(url){try{const x=new URL(url);return x.protocol==='https:'&&!x.username&&!x.password?x.href:null;}catch{return null;}}
  function uniqueStrings(values,max){if(!Array.isArray(values))return [];const seen=new Set();return values.filter(v=>{
    if(typeof v!=='string'||!v.trim())return false;
    const key=v.trim().toLocaleLowerCase('vi');if(seen.has(key))return false;seen.add(key);return true;
  }).slice(0,max).map(v=>v.trim());}
  function listSection(target,name,values,limit){const list=uniqueStrings(values,limit);if(!list.length)return;
    const section=el('section','gds-chat-section',undefined,target);el('strong','',name,section);const ul=el('ul','',undefined,section);for(const s of list)el('li','',s,ul);
  }
  function renderAnswer(target,d){
    target.replaceChildren();target.classList.remove('gds-chat-pending');
    const answer=d&&typeof d.answer==='object'?d.answer:{};
    const summary=typeof answer.summary==='string'&&answer.summary.trim()?answer.summary.trim():'Thiếu căn cứ: chưa có câu trả lời phù hợp.';
    const conclusionWrap=el('div','gds-chat-section',undefined,target);
    const isNonAnswer = d.status==='OUT_OF_SCOPE' || d.status==='NEEDS_CLARIFICATION';
    if(!isNonAnswer){
      el('strong','', 'Kết luận',conclusionWrap);
    }
    el('p','gds-chat-summary',summary,conclusionWrap);
    if(d.status==='INSUFFICIENT_EVIDENCE')el('p','gds-chat-subtle','Thiếu căn cứ: chưa tìm thấy tài liệu đủ điều kiện để kết luận.',target);
    if(domain==='SCAM'||d.urgentSafety){
      listSection(target,'Lưu ý quan trọng',answer.warnings,3);
      listSection(target,'Các bước thực hiện',answer.nextSteps,4);
    } else {
      listSection(target,'Các bước thực hiện',answer.nextSteps,4);
      listSection(target,'Lưu ý quan trọng',answer.warnings,3);
    }
    listSection(target,d.status==='NEEDS_CLARIFICATION'?'Mình cần hỏi thêm':'Thông tin cần làm rõ',answer.conditions,3);
    const evidence=Array.isArray(d.evidence)?d.evidence:[];
    const cited=Array.isArray(answer.citationIds)&&answer.citationIds.length?new Set(answer.citationIds):null;
    const seen=new Set();const sources=[];let reviewLabel=null;
    for(const s of evidence){
      if(!s||typeof s!=='object'||(cited&&!cited.has(s.id)))continue;
      if(!reviewLabel && s.sourceStatus==='accepted' && s.editorialStatus==='published'){
        reviewLabel=s.reviewLabel==='Phê duyệt nhanh'?'Phê duyệt nhanh':'Đã kiểm duyệt';
      }
      const url=safeLink(s.sourceUrl);if(!url||seen.has(url))continue;
      seen.add(url);sources.push({url,title:String(s.sourceTitle||s.title||'Tài liệu tham khảo').slice(0,150)});
      if(sources.length===3)break;
    }
    if(sources.length){const box=el('div','gds-chat-sources',undefined,target);el('strong','', 'Căn cứ',box);
      for(const s of sources){const a=el('a','',s.title+' ↗',box);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';}
    }
    if(!staff && reviewLabel){
      const badge=el('p','gds-chat-review-badge',reviewLabel,target);
      badge.style.cssText='display:inline-block;margin:6px 0;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:#dcfce7;color:#166534';
    }
    const related=Array.isArray(d.links)?d.links.slice(0,5):[];
    if(related.length){
      const relBox=el('div','gds-chat-related',undefined,target);el('strong','','Mục liên quan',relBox);
      const ul=el('ul','',undefined,relBox);
      for(const item of related){
        if(!item||typeof item!=='object')continue;
        const label=String(item.title||item.toTitle||item.businessCode||'').trim();
        if(!label)continue;
        const li=el('li','',undefined,ul);
        const a=el('a','',label,li);
        a.href='./tim-kiem-tri-thuc.html?q='+encodeURIComponent(label);
      }
    }
    if(staff)el('p','gds-chat-draft','ĐANG XEM BẢN NHÁP NỘI BỘ – nội dung chưa xác minh, không dùng làm hướng dẫn chính thức.',target);
    else if(d.status==='PROVIDER_UNAVAILABLE'||d.status==='RETRIEVAL_ONLY')el('p','gds-chat-subtle','Đây là kết quả tra cứu từ dữ liệu hiện có; AI chưa tạo được câu trả lời đầy đủ.',target);
    else if(d.status==='AI_GENERATED' && !sources.length)el('p','gds-chat-subtle','Thiếu căn cứ: chưa có nguồn đã kiểm chứng cho câu hỏi này; cần đối chiếu cơ quan có thẩm quyền.',target);
    scroll();
  }
  function fail(target,message,question){
    target.replaceChildren();target.classList.remove('gds-chat-pending');
    if(question && isEmergencyQuestion(question)){
      const urgent=el('p','', 'Khẩn cấp: Nếu bạn đang bị yêu cầu chuyển tiền hoặc đọc mã OTP, hãy DỪNG LẠI NGAY, không chuyển tiền, gọi ngay 113 hoặc số hotline in ở mặt sau thẻ ngân hàng của bạn.',target);
      urgent.style.cssText='font-weight:700;color:#991b1b;background:#fef2f2;padding:8px 10px;border-radius:8px;border:1px solid #fecaca;margin-bottom:8px;';
    }
    const cleanMsg=String(message||'không kết nối được máy chủ').replace(/\.+$/,'');
    el('p','','Trợ lý đang tạm ngưng ('+cleanMsg+').',target);
    const links=el('p','',undefined,target);
    links.style.cssText='margin-top:6px;font-size:13px;';
    const a1=el('a','','Cảnh báo lừa đảo',links);a1.href='canh-bao-lua-dao.html';a1.style.cssText='color:#1d4ed8;font-weight:600;text-decoration:underline;';
    el('span','',' · ',links);
    const a2=el('a','','Tìm trong thư viện',links);a2.href='thu-vien.html';a2.style.cssText='color:#1d4ed8;font-weight:600;text-decoration:underline;';
    scroll();
  }
  async function ask(question){
    if(waiting)return;
    const q=String(question||'').trim();
    if(q.length<5||q.length>240){notice.textContent='Hãy nhập câu hỏi từ 5 đến 240 ký tự.';input.focus();return;}
    notice.textContent='';userBubble(q);input.value='';
    const history=recentQuestions.slice(-10);
    recentQuestions=[...recentQuestions.slice(-9),q];
    const wantSave=Boolean(consentCheck.checked);
    const pending=el('div','gds-chat-bubble gds-chat-bot gds-chat-pending','Đang tìm căn cứ…',feed);scroll();
    waiting=true;input.disabled=true;submit.disabled=true;cancelBtn.hidden=false;
    const ticket=++sequence;aborter=new AbortController();
    try{
      const payload={question:q,domain,history,saveConversation:wantSave,consentGiven:wantSave,consentVersion:'v1-180d'};
      if(wantSave){payload.clientToken=clientToken;if(savedConversationId)payload.conversationId=savedConversationId;}
      const r=await fetch(staff?'/api/admin/assistant/ask':'/api/assistant/ask',{
        method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify(payload),signal:aborter.signal
      });
      const d=await r.json().catch(()=>({}));
      if(!r.ok){const msg=r.status===401?'Vui lòng đăng nhập bằng tài khoản nội bộ để sử dụng bản nháp.':r.status===403?'Bạn không có quyền truy cập nội dung này.':r.status===429?'Bạn hỏi quá nhanh. Vui lòng thử lại sau.':(Array.isArray(d.message)?d.message.join('; '):d.message)||'Không kết nối được máy chủ.';throw Error(msg);}
      if(ticket!==sequence)return;
      if(d && (d.status==='OUT_OF_SCOPE' || d.status==='INSUFFICIENT_EVIDENCE')){
        recentQuestions=recentQuestions.slice(0,-1);
      }
      if(!staff){
        sessionHistory=[...sessionHistory.slice(-9),{q,d}];
        saveSession();
      }
      if(wantSave&&d&&d.conversation&&d.conversation.conversationId){savedConversationId=d.conversation.conversationId;deleteSavedBtn.hidden=false;}
      renderAnswer(pending,d);
    }catch(e){if(ticket!==sequence||e.name==='AbortError')return;fail(pending,(e.message||'Không kết nối được máy chủ.'),q);}
    finally{if(ticket===sequence){waiting=false;input.disabled=false;submit.disabled=false;cancelBtn.hidden=true;aborter=null;input.focus();}}
  }
  form.addEventListener('submit',e=>{e.preventDefault();void ask(input.value);});
  const pageFooter=document.querySelector('footer');
  if(pageFooter && !pageFooter.querySelector('.gds-scope-footer')){
    const scopeNote=document.createElement('p');
    scopeNote.className='gds-scope-footer';
    scopeNote.style.cssText='margin:8px auto 0;max-width:1100px;font-size:12px;line-height:1.5;opacity:.9;text-align:center';
    scopeNote.textContent='Phạm vi hỗ trợ: Góc Dân Sinh chỉ hỗ trợ tra cứu pháp luật, thủ tục hành chính, quyền lợi dân sinh và phòng chống lừa đảo. Thông tin chỉ mang tính tham khảo, không thay thế tư vấn pháp lý hay quyết định của cơ quan có thẩm quyền.';
    pageFooter.appendChild(scopeNote);
  }
  window.GDSChat={open:(question)=>{if(!full)setOpen(true);if(question){input.value=String(question).slice(0,240);input.focus();}},ask:(question)=>{if(!full)setOpen(true);return ask(question);}};
})();
