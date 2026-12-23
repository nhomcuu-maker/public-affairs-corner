(() => {
  'use strict';
  // One same-origin chat UI for the public site; never redirects or stores raw questions.
  const root = document.getElementById('gds-chat-host') || document.body;
  const full = Boolean(document.getElementById('gds-chat-host'));
  // Search all domains so the assistant can answer questions beyond the current page.
  const domain = 'ALL';
  const el = (tag, cls, text, parent) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = String(text); if (parent) parent.appendChild(n); return n; };
  const wrap = el('section', full ? 'gds-chat gds-chat-full' : 'gds-chat gds-chat-popup', undefined, root);
  wrap.setAttribute('aria-label', 'Trợ lý Dân Sinh');
  if (!full) { wrap.id = 'gds-chat-panel'; wrap.hidden = true; }
  const sidebar = el('aside', 'gds-chat-sidebar', undefined, wrap);
  sidebar.setAttribute('aria-label', 'Lịch sử hội thoại');
  sidebar.hidden = !full || (typeof window !== 'undefined' && window.innerWidth <= 760);
  const newChatSideBtn = el('button', 'gds-chat-new-btn', '+ Cuộc trò chuyện mới', sidebar);
  newChatSideBtn.type = 'button';
  const sidebarHead = el('div', 'gds-chat-sidebar-head', undefined, sidebar);
  el('span', '', 'Gần đây', sidebarHead);
  const delAllSideBtn = el('button', '', 'Xóa tất cả', sidebarHead); delAllSideBtn.type = 'button'; delAllSideBtn.hidden = true;
  const historyDrawer = el('div', 'gds-chat-history', undefined, sidebar);
  const mainCol = el('div', 'gds-chat-main', undefined, wrap);
  const header = el('header', 'gds-chat-header', undefined, mainCol);
  const title = el('div', 'gds-chat-title', undefined, header);
  el('span', 'gds-chat-symbol', '✦', title); el('span', '', 'Trợ lý Dân Sinh', title);
  const actions = el('div', 'gds-chat-actions', undefined, header);
  const historyBtn = el('button', 'gds-chat-clear', full ? '☰ Lịch sử' : 'Lịch sử', actions); historyBtn.type = 'button'; historyBtn.hidden = !full; historyBtn.title = 'Mở thanh lịch sử hội thoại';
  const clear = el('button', 'gds-chat-clear', full ? 'Cuộc trò chuyện mới' : 'Đoạn mới', actions); clear.type = 'button'; clear.title = 'Bắt đầu một đoạn hội thoại mới'; clear.setAttribute('aria-label', 'Cuộc trò chuyện mới');
  let toggle; let expandLink = null;
  if (!full) {
    // Thay đổi đường dẫn này thành file ảnh linh vật của bạn (ví dụ: './assets/linh-vat-gds.png')
    const MASCOT_IMG_URL = './images/linh-vat-gds.png';

    if (!document.getElementById('gds-ai-fab-style')) {
      const style = document.createElement('style');
      style.id = 'gds-ai-fab-style';
      style.textContent = `
        .gds-chat-launch.gds-ai-fab-wrapper {
          position: fixed !important;
          right: 22px !important;
          bottom: 22px !important;
          z-index: 9999 !important;
          display: inline-flex !important;
          flex-direction: row !important;
          align-items: center !important;
          gap: 14px !important;
          padding: 0 !important;
          margin: 0 !important;
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          cursor: pointer !important;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        }
        /* Bong bóng chat 2 dòng */
        .gds-ai-bubble-wrap {
          position: relative !important;
          background: #ffffff !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 16px !important;
          padding: 10px 16px !important;
          box-shadow: 0 10px 25px rgba(15, 23, 42, 0.1) !important;
          text-align: left !important;
          transition: transform 0.25s ease, opacity 0.25s ease !important;
          animation: gdsFloatBubble 4s ease-in-out infinite !important;
        }
        .gds-ai-bubble-wrap::after {
          content: '' !important;
          position: absolute !important;
          right: -7px !important;
          top: 50% !important;
          width: 12px !important;
          height: 12px !important;
          background: #ffffff !important;
          border-right: 1px solid #e2e8f0 !important;
          border-top: 1px solid #e2e8f0 !important;
          transform: translateY(-50%) rotate(45deg) !important;
        }
        .gds-ai-bubble-title {
          display: block !important;
          font-size: 14px !important;
          font-weight: 700 !important;
          color: #0f172a !important;
          line-height: 1.3 !important;
          white-space: nowrap !important;
        }
        .gds-ai-bubble-sub {
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
          margin-top: 3px !important;
          font-size: 12.5px !important;
          color: #475569 !important;
          white-space: nowrap !important;
        }
        .gds-ai-online-dot {
          width: 8px !important;
          height: 8px !important;
          border-radius: 50% !important;
          background: #10b981 !important;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.25) !important;
          flex-shrink: 0 !important;
        }
        /* Vùng chứa linh vật & hiệu ứng sóng nhấp nháy */
        .gds-ai-mascot-box {
          position: relative !important;
          width: 64px !important;
          height: 64px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex-shrink: 0 !important;
        }
        .gds-ai-mascot-box::before,
        .gds-ai-mascot-box::after {
          content: '' !important;
          position: absolute !important;
          inset: -6px !important;
          border-radius: 50% !important;
          background: rgba(37, 99, 235, 0.25) !important;
          z-index: 0 !important;
          animation: gdsPulseRing 2.2s cubic-bezier(0.24, 0, 0.38, 1) infinite !important;
        }
        .gds-ai-mascot-box::after {
          animation-delay: 1.1s !important;
        }
        .gds-ai-mascot-img {
          position: relative !important;
          z-index: 1 !important;
          width: 60px !important;
          height: 60px !important;
          border-radius: 50% !important;
          object-fit: cover !important;
          border: 3px solid #ffffff !important;
          box-shadow: 0 8px 20px rgba(37, 99, 235, 0.35) !important;
          background: #1d4ed8 !important;
          transition: transform 0.2s ease !important;
        }
        .gds-chat-launch.gds-ai-fab-wrapper:hover .gds-ai-mascot-img {
          transform: scale(1.08) !important;
        }
        .gds-ai-badge-dot {
          position: absolute !important;
          top: 2px !important;
          right: 2px !important;
          z-index: 2 !important;
          width: 14px !important;
          height: 14px !important;
          border-radius: 50% !important;
          background: #0ea5e9 !important;
          border: 2px solid #ffffff !important;
          box-shadow: 0 2px 6px rgba(14, 165, 233, 0.5) !important;
        }
        @keyframes gdsPulseRing {
          0% { transform: scale(0.95); opacity: 0.85; }
          100% { transform: scale(1.55); opacity: 0; }
        }
        @keyframes gdsFloatBubble {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @media (max-width: 480px) {
          .gds-chat-launch.gds-ai-fab-wrapper { right: 14px !important; bottom: 14px !important; gap: 10px !important; }
          .gds-ai-bubble-wrap { padding: 8px 12px !important; }
          .gds-ai-bubble-title { font-size: 13px !important; }
          .gds-ai-bubble-sub { font-size: 11.5px !important; }
          .gds-ai-mascot-box { width: 54px !important; height: 54px !important; }
          .gds-ai-mascot-img { width: 52px !important; height: 52px !important; }
        }
      `;
      document.head.appendChild(style);
    }
    expandLink = el('a', 'gds-chat-expand', '↗', actions); expandLink.href = './tro-ly-ai.html'; expandLink.target = '_blank'; expandLink.rel = 'noopener noreferrer'; expandLink.title = 'Mở rộng ra tab mới'; expandLink.setAttribute('aria-label', 'Mở rộng ra tab mới');
    const minimize = el('button', 'gds-chat-close', '—', actions); minimize.type = 'button'; minimize.title = 'Thu nhỏ xuống góc màn hình'; minimize.setAttribute('aria-label', 'Thu nhỏ trò chuyện');
    minimize.addEventListener('click', () => setOpen(false));
    const close = el('button', 'gds-chat-close', '×', actions); close.type = 'button'; close.title = 'Đóng trò chuyện'; close.setAttribute('aria-label', 'Đóng trò chuyện');
    close.addEventListener('click', () => setOpen(false));
    toggle = el('button', 'gds-chat-launch gds-ai-fab-wrapper', undefined, document.body);
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'gds-chat-panel');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Trợ lý Dân Sinh - Bạn cần tra cứu thông tin gì?');
    toggle.innerHTML = `
      <span class="gds-ai-bubble-wrap">
        <span class="gds-ai-bubble-title">Bạn cần tra cứu thông tin?</span>
        <span class="gds-ai-bubble-sub">
          <span class="gds-ai-online-dot" aria-hidden="true"></span>
          <span>Trợ lý AI sẵn sàng hỗ trợ</span>
        </span>
      </span>
      <span class="gds-ai-mascot-box" aria-hidden="true">
        <img class="gds-ai-mascot-img" src="${MASCOT_IMG_URL}" alt="Linh vật GDS" />
        <span class="gds-ai-badge-dot"></span>
      </span>
    `;
    toggle.addEventListener('click', () => setOpen(wrap.hidden));
  }
  const feed = el('div', 'gds-chat-messages', undefined, mainCol);
  feed.setAttribute('role', 'log'); feed.setAttribute('aria-live', 'polite'); feed.setAttribute('aria-relevant', 'additions'); feed.setAttribute('aria-label', 'Nội dung trò chuyện');
  const foot = el('div', 'gds-chat-bottom', undefined, mainCol);
  el('p', 'gds-chat-hint', 'Phạm vi hỗ trợ: chỉ tra cứu pháp luật, thủ tục hành chính, quyền lợi dân sinh và phòng chống lừa đảo. Không gửi OTP, mật khẩu hoặc thông tin cá nhân; câu trả lời chỉ để tham khảo.', foot);
  const isStaticHost = typeof location !== 'undefined' && location.hostname.endsWith('.github.io');
  const consentRow = el('div', 'gds-chat-consent', undefined, foot);
  if (isStaticHost) consentRow.hidden = true;
  const consentLabel = el('label', '', undefined, consentRow);
  const consentCheck = el('input', '', undefined, consentLabel); consentCheck.type = 'checkbox'; consentCheck.checked = false; consentCheck.id = 'gds-chat-consent-save';
  const consentText = el('span', '', ' Lưu hội thoại ẩn danh (tự xóa sau 180 ngày)', consentLabel);
  const deleteSavedBtn = el('button', 'gds-chat-delete-saved', 'Xóa hội thoại của tôi', consentRow);
  deleteSavedBtn.type = 'button'; deleteSavedBtn.hidden = true;
  deleteSavedBtn.style.cssText = 'border:1px solid #cbd5e0;background:#fff;color:#b91c1c;border-radius:6px;padding:3px 9px;font-size:12px;cursor:pointer';
  let staff = false;
  if (full) {
    const detail = el('details', 'gds-chat-staff', undefined, foot);
    el('summary', '', 'Tùy chọn thử nghiệm nội bộ', detail);
    const label = el('label', '', undefined, detail);
    const check = el('input', '', undefined, label); check.type = 'checkbox'; check.id = 'gds-chat-drafts';
    el('span', '', 'Dùng bản nháp (yêu cầu đăng nhập và phân quyền)', label);
    check.addEventListener('change', () => { staff = check.checked; clearChat(); });
  }
  const form = el('form', 'gds-chat-form', undefined, foot);
  const input = el('textarea', 'gds-chat-input', undefined, form); input.rows = 1; input.maxLength = 240; input.required = true; input.setAttribute('aria-label', 'Nhập câu hỏi'); input.placeholder = 'Nhập câu hỏi của bạn...';
  const submit = el('button', 'gds-chat-submit', 'Gửi', form); submit.type = 'submit';
  const cancelBtn = el('button', 'gds-chat-cancel', 'Hủy', form); cancelBtn.type = 'button'; cancelBtn.hidden = true;
  const notice = el('p', 'gds-chat-notice', undefined, foot); notice.setAttribute('role', 'status'); notice.setAttribute('aria-live', 'polite');
  let waiting = false; let aborter = null; let sequence = 0;
  let recentQuestions = []; // short, in-memory conversation context (up to 10 turns); cleared on new chat
  let savedConversationId = null;
  let isLoggedIn = false;
  let savedConversations = [];
  delAllSideBtn.addEventListener('click', async () => {
    delAllSideBtn.disabled = true;
    try {
      const r = await fetch('/api/assistant/conversation/delete', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({}) });
      if (r.ok) { savedConversations = []; renderHistoryList(); clearChat(); notice.textContent = 'Đã xóa toàn bộ lịch sử chat.'; }
    } finally { delAllSideBtn.disabled = false; }
  });
  function renderHistoryList() {
    historyDrawer.replaceChildren();
    delAllSideBtn.hidden = !isLoggedIn || !savedConversations.length;
    if (!isLoggedIn) {
      const p = el('p', 'gds-chat-history-empty', 'Đăng nhập để lưu và xem lại các đoạn hội thoại ở thanh bên. ', historyDrawer);
      if (!isStaticHost) { const a = el('a', '', 'Đăng nhập', p); a.href = './login.html'; }
      return;
    }
    if (!savedConversations.length) { el('p', 'gds-chat-history-empty', 'Chưa có đoạn hội thoại nào được lưu.', historyDrawer); return; }
    for (const c of savedConversations) {
      const row = el('div', 'gds-chat-history-item' + (c.id === savedConversationId ? ' is-active' : ''), undefined, historyDrawer);
      const pick = el('button', 'gds-chat-history-pick', c.title || 'Cuộc trò chuyện', row); pick.type = 'button';
      pick.title = c.title || 'Cuộc trò chuyện';
      pick.addEventListener('click', () => { if (!full || (typeof window !== 'undefined' && window.innerWidth <= 760)) sidebar.hidden = true; void loadUserHistory(c.id); });
      const delOne = el('button', 'gds-chat-history-del', '×', row); delOne.type = 'button'; delOne.title = 'Xóa đoạn hội thoại này';
      delOne.addEventListener('click', async () => {
        const r = await fetch('/api/assistant/conversation/delete', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify({ conversationId: c.id }) });
        if (r.ok) { if (c.id === savedConversationId) clearChat(); void loadUserHistory(c.id === savedConversationId ? null : savedConversationId); }
      });
    }
  }
  renderHistoryList();
  async function loadUserHistory(targetCid) {
    if (isStaticHost || staff) return;
    try {
      const url = targetCid ? '/api/assistant/history?conversationId=' + encodeURIComponent(targetCid) : '/api/assistant/history';
      const r = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      if (!r.ok) return;
      const h = await r.json();
      if (!h || !h.loggedIn) return;
      isLoggedIn = true;
      historyBtn.hidden = false;
      consentText.textContent = ' Lưu lịch sử chat vào tài khoản (tự xóa sau 180 ngày)';
      deleteSavedBtn.textContent = 'Xóa hội thoại này';
      savedConversations = Array.isArray(h.conversations) ? h.conversations : [];
      renderHistoryList();
      if (h.conversationId) {
        savedConversationId = h.conversationId; deleteSavedBtn.hidden = false;
        if (expandLink) expandLink.href = './tro-ly-ai.html?conversationId=' + encodeURIComponent(savedConversationId);
        if (Array.isArray(h.messages) && h.messages.length) {
          recentQuestions = []; feed.replaceChildren();
          for (const m of h.messages) {
            if (m.role === 'user') { userBubble(m.text); recentQuestions = [...recentQuestions.slice(-9), m.text]; }
            else { const b = el('div', 'gds-chat-bubble gds-chat-bot', undefined, feed); el('p', 'gds-chat-summary', m.text, b); }
          }
          scroll();
        }
      }
    } catch { }
  }
  historyBtn.addEventListener('click', () => { sidebar.hidden = !sidebar.hidden; if (!sidebar.hidden) renderHistoryList(); });
  newChatSideBtn.addEventListener('click', () => { clearChat(); if (!full || (typeof window !== 'undefined' && window.innerWidth <= 760)) sidebar.hidden = true; });
  function makeClientToken() { const b = new Uint8Array(16); (window.crypto || globalThis.crypto).getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); }
  let clientToken = makeClientToken();
  function scroll() { feed.scrollTop = feed.scrollHeight; }
  function isEmergencyQuestion(q) { const s = String(q || '').toLowerCase(); return /(chuyển tiền|công an|tòa án|viện kiểm sát|otp|mã xác nhận|cài app|lừa đảo|chiếm đoạt|phong tỏa|bắt giữ|đe dọa)/.test(s); }
  function welcome() {
    const block = el('div', 'gds-chat-bubble gds-chat-bot', undefined, feed);
    el('p', '', 'Xin chào! Bạn cần tìm hiểu về quyền lợi, thủ tục hành chính hay nhận diện lừa đảo?', block);
    scroll();
  }
  function clearChat() { recentQuestions = []; savedConversationId = null; if (expandLink) expandLink.href = './tro-ly-ai.html'; clientToken = makeClientToken(); deleteSavedBtn.hidden = true; sequence++; if (aborter) { aborter.abort(); aborter = null; } waiting = false; submit.disabled = false; cancelBtn.hidden = true; input.disabled = false; input.value = ''; notice.textContent = ''; feed.replaceChildren(); welcome(); }
  cancelBtn.addEventListener('click', () => {
    if (!waiting || !aborter) return;
    sequence++; aborter.abort(); aborter = null; waiting = false; submit.disabled = false; cancelBtn.hidden = true; input.disabled = false;
    const lastPending = feed.querySelector('.gds-chat-pending');
    if (lastPending) fail(lastPending, 'Đã hủy yêu cầu tìm căn cứ.');
    notice.textContent = 'Đã hủy yêu cầu.'; input.focus();
  });
  deleteSavedBtn.addEventListener('click', async () => {
    if (!savedConversationId && !isLoggedIn) return;
    deleteSavedBtn.disabled = true;
    try {
      const delPayload = isLoggedIn ? { conversationId: savedConversationId || undefined } : { conversationId: savedConversationId, clientToken };
      const r = await fetch('/api/assistant/conversation/delete', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(delPayload) });
      if (!r.ok) throw Error('HTTP ' + r.status);
      clearChat(); notice.textContent = 'Đã xóa hoàn toàn lịch sử chat đã lưu.';
    } catch (err) { notice.textContent = 'Không xóa được hội thoại: ' + (err.message || String(err)); }
    finally { deleteSavedBtn.disabled = false; }
  });
  clear.addEventListener('click', clearChat); welcome();
  if (!staff && !isStaticHost) {
    const initialCid = new URLSearchParams(location.search).get('conversationId');
    void loadUserHistory(initialCid || null);
  }
  function setOpen(state) { wrap.hidden = !state; toggle?.setAttribute('aria-expanded', String(state)); if (state) { input.focus(); scroll(); } else toggle?.focus(); }
  if (!full) document.addEventListener('keydown', e => { if (e.key === 'Escape' && !wrap.hidden) setOpen(false); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  function userBubble(text) { const b = el('div', 'gds-chat-bubble gds-chat-user', undefined, feed); el('p', '', text, b); scroll(); }
  function safeLink(url) { try { const x = new URL(url); return x.protocol === 'https:' && !x.username && !x.password ? x.href : null; } catch { return null; } }
  function uniqueStrings(values, max) {
    if (!Array.isArray(values)) return []; const seen = new Set(); return values.filter(v => {
      if (typeof v !== 'string' || !v.trim()) return false;
      const key = v.trim().toLocaleLowerCase('vi'); if (seen.has(key)) return false; seen.add(key); return true;
    }).slice(0, max).map(v => v.trim());
  }
  // Dấu "[S1]" cuối mỗi ý: bỏ khỏi chữ, thay bằng liên kết nhỏ "[1]" tới đúng nguồn trong mục Căn cứ.
  let citeMap = new Map();
  function citedText(parent, tag, cls, text) {
    const node = el(tag, cls, undefined, parent); const refs = [];
    const plain = String(text).replace(/\s*\[(S\d+(?:\s*,\s*S\d+)*)\]/g, (_m, g) => { for (const id of g.split(',')) refs.push(id.trim()); return ''; }).trim();
    node.append(document.createTextNode(plain));
    for (const id of [...new Set(refs)]) {
      const src = citeMap.get(id); if (!src) continue;
      const a = el('a', 'gds-chat-cite', '[' + src.n + ']', node); a.href = src.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.referrerPolicy = 'no-referrer';
      a.title = 'Nguồn: ' + src.title; a.setAttribute('aria-label', 'Nguồn ' + src.n + ': ' + src.title);
      a.style.cssText = 'margin-left:4px;font-size:12px;font-weight:700;text-decoration:none';
    }
    return node;
  }
  function listSection(target, name, values, limit, ordered) {
    const list = uniqueStrings(values, limit); if (!list.length) return;
    const section = el('section', 'gds-chat-section', undefined, target); el('strong', '', name, section); const ul = el(ordered ? 'ol' : 'ul', '', undefined, section); for (const s of list) citedText(ul, 'li', '', s);
  }
  function renderAnswer(target, d) {
    target.replaceChildren(); target.classList.remove('gds-chat-pending');
    const answer = d && typeof d.answer === 'object' ? d.answer : {};
    const summary = typeof answer.summary === 'string' && answer.summary.trim() ? answer.summary.trim() : 'Thiếu căn cứ: chưa có câu trả lời phù hợp.';
    const evidence = Array.isArray(d.evidence) ? d.evidence : [];
    const cited = Array.isArray(answer.citationIds) && answer.citationIds.length ? new Set(answer.citationIds) : null;
    const seen = new Map(); const sources = []; let reviewLabel = null; citeMap = new Map();
    for (const s of evidence) {
      if (!s || typeof s !== 'object' || (cited && !cited.has(s.id))) continue;
      if (!reviewLabel && s.sourceStatus === 'accepted' && s.editorialStatus === 'published') {
        reviewLabel = s.reviewLabel || 'Đã kiểm duyệt';
      }
      const url = safeLink(s.sourceUrl); if (!url) continue;
      if (seen.has(url)) { citeMap.set(s.id, seen.get(url)); continue; }
      if (sources.length === 3) continue;
      const src = { n: sources.length + 1, url, title: String(s.title || s.sourceTitle || 'Tài liệu tham khảo').slice(0, 150), sourceTitle: String(s.sourceTitle || '').slice(0, 150) };
      seen.set(url, src); citeMap.set(s.id, src); sources.push(src);
    }
    const conclusionWrap = el('div', 'gds-chat-section', undefined, target);
    const isNonAnswer = d.status === 'OUT_OF_SCOPE' || d.status === 'NEEDS_CLARIFICATION';
    if (!isNonAnswer) {
      el('strong', '', 'Kết luận', conclusionWrap);
    }
    citedText(conclusionWrap, 'p', 'gds-chat-summary', summary);
    if (d.status === 'INSUFFICIENT_EVIDENCE') el('p', 'gds-chat-subtle', 'Thiếu căn cứ: chưa tìm thấy tài liệu đủ điều kiện để kết luận.', target);
    listSection(target, 'Giấy tờ cần chuẩn bị', answer.documents, 10);
    if (domain === 'SCAM' || d.urgentSafety) {
      listSection(target, 'Lưu ý quan trọng', answer.warnings, 3);
      listSection(target, 'Các bước thực hiện', answer.nextSteps, 8, true);
    } else {
      listSection(target, 'Các bước thực hiện', answer.nextSteps, 8, true);
      listSection(target, 'Lưu ý quan trọng', answer.warnings, 3);
    }
    listSection(target, d.status === 'NEEDS_CLARIFICATION' ? 'Mình cần hỏi thêm' : 'Thông tin cần làm rõ', answer.conditions, 3);
    if (sources.length) {
      const box = el('div', 'gds-chat-sources', undefined, target); el('strong', '', 'Căn cứ', box);
      for (const s of sources) {
        const label = '[' + s.n + '] ' + s.title + (s.sourceTitle && s.sourceTitle !== s.title ? ' (' + s.sourceTitle + ')' : '') + ' ↗';
        const a = el('a', '', label, box); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.referrerPolicy = 'no-referrer';
      }
    }
    if (!staff && reviewLabel && sources.length > 0 && d && d.status === 'AI_GENERATED') {
      const badge = el('p', 'gds-chat-review-badge', reviewLabel, target);
      badge.style.cssText = 'display:inline-block;margin:6px 0;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:#dcfce7;color:#166534';
    }
    const related = Array.isArray(d.links) ? d.links.slice(0, 5) : [];
    if (related.length) {
      const relBox = el('div', 'gds-chat-related', undefined, target); el('strong', '', 'Mục liên quan', relBox);
      const ul = el('ul', '', undefined, relBox);
      for (const item of related) {
        if (!item || typeof item !== 'object') continue;
        const label = String(item.title || item.toTitle || item.businessCode || '').trim();
        if (!label) continue;
        const li = el('li', '', undefined, ul);
        const a = el('a', '', label, li);
        a.href = './tim-kiem-tri-thuc.html?q=' + encodeURIComponent(label);
      }
    }
    if (staff) el('p', 'gds-chat-draft', 'ĐANG XEM BẢN NHÁP NỘI BỘ – nội dung chưa xác minh, không dùng làm hướng dẫn chính thức.', target);
    else if (d.status === 'PROVIDER_UNAVAILABLE' || d.status === 'RETRIEVAL_ONLY') el('p', 'gds-chat-subtle', 'Đây là kết quả tra cứu từ dữ liệu hiện có; AI chưa tạo được câu trả lời đầy đủ.', target);
    else if (d.status === 'AI_GENERATED' && !sources.length) el('p', 'gds-chat-subtle', 'Thiếu căn cứ: chưa có nguồn đã kiểm chứng cho câu hỏi này; cần đối chiếu cơ quan có thẩm quyền.', target);
    scroll();
  }
  function fail(target, message, question) {
    target.replaceChildren(); target.classList.remove('gds-chat-pending');
    if (question && isEmergencyQuestion(question)) {
      const urgent = el('p', '', 'Khẩn cấp: Nếu bạn đang bị yêu cầu chuyển tiền hoặc đọc mã OTP, hãy DỪNG LẠI NGAY, không chuyển tiền, gọi ngay 113 hoặc số hotline in ở mặt sau thẻ ngân hàng của bạn.', target);
      urgent.style.cssText = 'font-weight:700;color:#991b1b;background:#fef2f2;padding:8px 10px;border-radius:8px;border:1px solid #fecaca;margin-bottom:8px;';
    }
    const cleanMsg = String(message || 'không kết nối được máy chủ').replace(/\.+$/, '');
    el('p', '', 'Trợ lý đang tạm ngưng (' + cleanMsg + ').', target);
    const links = el('p', '', undefined, target);
    links.style.cssText = 'margin-top:6px;font-size:13px;';
    const a1 = el('a', '', 'Cảnh báo lừa đảo', links); a1.href = 'canh-bao-lua-dao.html'; a1.style.cssText = 'color:#1d4ed8;font-weight:600;text-decoration:underline;';
    el('span', '', ' · ', links);
    const a2 = el('a', '', 'Tìm trong thư viện', links); a2.href = 'thu-vien.html'; a2.style.cssText = 'color:#1d4ed8;font-weight:600;text-decoration:underline;';
    scroll();
  }
  async function ask(question) {
    if (waiting) return;
    const q = String(question || '').trim();
    if (q.length < 5 || q.length > 240) { notice.textContent = 'Hãy nhập câu hỏi từ 5 đến 240 ký tự.'; input.focus(); return; }
    notice