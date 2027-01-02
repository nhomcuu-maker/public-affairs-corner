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
  const sidebarTop = el('div', 'gds-chat-sidebar-top', undefined, sidebar);
  const newChatSideBtn = el('button', 'gds-chat-new-btn', '+ Cuộc trò chuyện mới', sidebarTop);
  newChatSideBtn.type = 'button';
  const closeSideBtn = el('button', 'gds-chat-sidebar-back', '←', sidebarTop);
  closeSideBtn.type = 'button';
  closeSideBtn.title = 'Ẩn lịch sử trò chuyện';
  closeSideBtn.setAttribute('aria-label', 'Ẩn lịch sử trò chuyện');
  const sidebarHead = el('div', 'gds-chat-sidebar-head', undefined, sidebar);
  el('span', '', 'Gần đây', sidebarHead);
  const delAllSideBtn = el('button', '', 'Xóa tất cả', sidebarHead); delAllSideBtn.type = 'button'; delAllSideBtn.hidden = true;
  const historyDrawer = el('div', 'gds-chat-history', undefined, sidebar);
  const mainCol = el('div', 'gds-chat-main', undefined, wrap);
  const header = el('header', 'gds-chat-header', undefined, mainCol);
  const title = el('div', 'gds-chat-title', undefined, header);
  const symbol = el('span', 'gds-chat-symbol', undefined, title);
  const symbolImg = document.createElement('img');
  symbolImg.src = './assets/logo-fox.jpg';
  symbolImg.alt = '';
  symbolImg.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;transform:scale(1.06);';
  symbol.style.cssText = 'padding:0;overflow:hidden;border-radius:50%;background:transparent;border:1.5px solid rgba(255,255,255,0.85);';
  symbol.appendChild(symbolImg);
  el('span', '', 'Trợ lý Dân Sinh', title);
  const actions = el('div', 'gds-chat-actions', undefined, header);
  const historyBtn = el('button', 'gds-chat-clear', full ? '☰ Lịch sử' : 'Lịch sử', actions); historyBtn.type = 'button'; historyBtn.hidden = !full; historyBtn.title = sidebar.hidden ? 'Mở thanh lịch sử hội thoại' : 'Ẩn thanh lịch sử hội thoại'; historyBtn.setAttribute('aria-expanded', String(!sidebar.hidden));
  const clear = el('button', 'gds-chat-clear', full ? 'Cuộc trò chuyện mới' : 'Đoạn mới', actions); clear.type = 'button'; clear.title = 'Bắt đầu một đoạn hội thoại mới'; clear.setAttribute('aria-label', 'Cuộc trò chuyện mới');
  let toggle; let expandLink = null;
  if (!full) {
    // Inject CSS directly so the GDS logo and sliding bubble always look right
    if (!document.getElementById('gds-ai-fab-style')) {
      const style = document.createElement('style');
      style.id = 'gds-ai-fab-style';
      style.textContent = `
        .gds-chat-launch.gds-ai-fab-wrapper {
          position: fixed !important;
          right: 67px !important;
          bottom: 25px !important;
          z-index: 9999 !important;
          display: inline-flex !important;
          flex-direction: row !important;
          align-items: center !important;
          gap: 10px !important;
          padding: 0 !important;
          margin: 0 !important;
          width: auto !important;
          height: auto !important;
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          cursor: pointer !important;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        }
        .gds-ai-bubble-clip {
          display: inline-block !important;
          overflow: hidden !important;
          max-width: 260px !important;
          border-radius: 999px !important;
        }
        .gds-ai-bubble {
          display: inline-flex !important;
          align-items: center !important;
          white-space: nowrap !important;
          background: #ffffff !important;
          color: #0f172a !important;
          font-size: 13.5px !important;
          font-weight: 600 !important;
          padding: 9px 15px !important;
          border-radius: 999px !important;
          border: 1px solid #cbd5e1 !important;
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.12) !important;
          animation: gdsSlideInOut 6s ease-in-out infinite !important;
        }
        .gds-ai-fab-wrapper:hover .gds-ai-bubble {
          animation-play-state: paused !important;
          transform: translateX(0) !important;
          opacity: 1 !important;
        }
        .gds-ai-logo-btn {
          width: 74px !important;
          height: 74px !important;
          min-width: 74px !important;
          min-height: 74px !important;
          padding: 0 !important;
          overflow: hidden !important;
          border-radius: 50% !important;
          background: transparent !important;
          border: 2px solid #ffffff !important;
          box-shadow: 0 10px 25px rgba(37, 99, 235, 0.32) !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          flex-shrink: 0 !important;
          transition: transform 0.2s ease, box-shadow 0.2s ease !important;
        }
        .gds-ai-mascot-img {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          border-radius: 50% !important;
          display: block !important;
          transform: scale(1.06) !important;
        }
        .gds-ai-fab-wrapper:hover .gds-ai-logo-btn {
          transform: scale(1.08) !important;
          box-shadow: 0 12px 28px rgba(37, 99, 235, 0.45) !important;
        }
        @keyframes gdsSlideInOut {
          0%, 10% { transform: translateX(110%); opacity: 0; }
          20%, 70% { transform: translateX(0); opacity: 1; }
          82%, 100% { transform: translateX(110%); opacity: 0; }
        }
        @media (max-width: 480px) {
          .gds-chat-launch.gds-ai-fab-wrapper { right: 14px !important; bottom: 16px !important; gap: 8px !important; }
          .gds-ai-bubble { font-size: 12.5px !important; padding: 8px 12px !important; }
          .gds-ai-logo-btn { width: 58px !important; height: 58px !important; min-width: 58px !important; min-height: 58px !important; }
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
    toggle.setAttribute('aria-label', 'GDS - Bạn cần tra cứu thông tin gì?');
    toggle.innerHTML = `
      <span class="gds-ai-bubble-clip">
        <span class="gds-ai-bubble">Bạn cần tra cứu thông tin gì?</span>
      </span>
      <span class="gds-ai-logo-btn" aria-hidden="true">
        <img class="gds-ai-mascot-img" src="./assets/logo-fox.jpg" alt="">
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
  let recentTurns = []; // includes last assistant replies (context only, never legal evidence)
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
      pick.addEventListener('click', () => { if (!full || (typeof window !== 'undefined' && window.innerWidth <= 760)) setSidebarOpen(false); void loadUserHistory(c.id); });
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
          recentQuestions = []; recentTurns = []; feed.replaceChildren();
          for (const m of h.messages) {
            if (m.role === 'user') { userBubble(m.text); recentQuestions = [...recentQuestions.slice(-9), m.text]; recentTurns = [...recentTurns.slice(-9), { role: 'user', text: String(m.text).slice(0, 240) }]; }
            else { const b = el('div', 'gds-chat-bubble gds-chat-bot', undefined, feed); el('p', 'gds-chat-summary', m.text, b); recentTurns = [...recentTurns.slice(-9), { role: 'assistant', text: String(m.text).slice(0, 600) }]; }
          }
          scroll();
        }
      }
    } catch { }
  }
  function setSidebarOpen(open) {
    sidebar.hidden = !open;
    historyBtn.setAttribute('aria-expanded', String(open));
    historyBtn.title = open ? 'Ẩn thanh lịch sử hội thoại' : 'Mở thanh lịch sử hội thoại';
    if (open) renderHistoryList();
  }
  historyBtn.addEventListener('click', () => setSidebarOpen(sidebar.hidden));
  closeSideBtn.addEventListener('click', () => { setSidebarOpen(false); if (!historyBtn.hidden) historyBtn.focus(); });
  newChatSideBtn.addEventListener('click', () => { clearChat(); if (!full || (typeof window !== 'undefined' && window.innerWidth <= 760)) setSidebarOpen(false); });
  mainCol.addEventListener('click', e => {
    if (!sidebar.hidden && (!full || (typeof window !== 'undefined' && window.innerWidth <= 760))) {
      if (!historyBtn.contains(e.target)) setSidebarOpen(false);
    }
  });
  function makeClientToken() { const b = new Uint8Array(16); (window.crypto || globalThis.crypto).getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); }
  let clientToken = makeClientToken();
  function scroll() { feed.scrollTop = feed.scrollHeight; }
  function isEmergencyQuestion(q) { const s = String(q || '').toLowerCase(); return /(chuyển tiền|công an|tòa án|viện kiểm sát|otp|mã xác nhận|cài app|lừa đảo|chiếm đoạt|phong tỏa|bắt giữ|đe dọa)/.test(s); }
  function welcome() {
    const empty = el('div', 'gds-chat-empty-state', undefined, feed);
    el('p', 'gds-chat-empty-text', 'Bạn cần tìm kiếm thông tin gì?', empty);
  }
  function dismissWelcome() {
    const empty = feed.querySelector('.gds-chat-empty-state');
    if (!empty) return;
    empty.classList.add('is-leaving');
    setTimeout(() => { if (empty.parentNode) empty.remove(); }, 280);
  }
  function clearChat() { recentQuestions = []; recentTurns = []; savedConversationId = null; if (expandLink) expandLink.href = './tro-ly-ai.html'; clientToken = makeClientToken(); deleteSavedBtn.hidden = true; sequence++; if (aborter) { aborter.abort(); aborter = null; } waiting = false; submit.disabled = false; cancelBtn.hidden = true; input.disabled = false; input.value = ''; notice.textContent = ''; feed.replaceChildren(); welcome(); }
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
  if (!full) document.addEventListener('keydown', e => { if (e.key === 'Escape' && !wrap.hidden) { if (!sidebar.hidden) setSidebarOpen(false); else setOpen(false); } });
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
  // Hướng dẫn có cấu trúc do máy chủ dựng từ tài liệu đã duyệt (hoặc phân hệ lừa đảo), không phải do AI viết.
  function guideSection(parent, section) {
    const items = uniqueStrings(section.items, 20); if (!items.length) return;
    const box = el('section', 'gds-chat-section' + (section.tone === 'warning' ? ' gds-chat-alert' : ''), undefined, parent);
    el('strong', '', section.title, box);
    const list = el(section.ordered ? 'ol' : 'ul', '', undefined, box);
    // Số "Bước n" đã có trong chữ thì không đánh số hai lần.
    if (section.ordered && /^Bước \d+/i.test(items[0])) list.style.listStyle = 'none';
    for (const item of items) el('li', '', item, list);
  }
  function legalBasisBox(parent, basis) {
    if (!Array.isArray(basis) || !basis.length) return;
    const box = el('section', 'gds-chat-section gds-chat-basis', undefined, parent); el('strong', '', 'Căn cứ pháp lý', box);
    const ul = el('ul', '', undefined, box);
    for (const b of basis.slice(0, 8)) {
      const li = el('li', '', undefined, ul);
      el('span', 'gds-chat-basis-name', [b.documentNumber, b.title].filter(Boolean).join(' – '), li);
      const meta = [b.issuer, b.status, b.effectiveFrom ? 'hiệu lực từ ' + b.effectiveFrom.split('-').reverse().join('/') : ''].filter(Boolean).join(' · ');
      if (meta) el('span', 'gds-chat-basis-meta', meta, li);
      if (Array.isArray(b.provisions) && b.provisions.length) el('span', 'gds-chat-basis-meta', 'Điều khoản: ' + b.provisions.join('; '), li);
    }
  }
  function plainTextOf(target) {
    const closed = [...target.querySelectorAll('details:not([open])')]; closed.forEach(x => { x.open = true; });
    const skip = [...target.querySelectorAll('.gds-chat-tools,.gds-chat-followups')]; skip.forEach(x => { x.style.display = 'none'; });
    let text = target.innerText;
    closed.forEach(x => { x.open = false; }); skip.forEach(x => { x.style.display = ''; });
    const links = [...target.querySelectorAll('.gds-chat-sources a')].map(a => a.textContent.replace(' ↗', '') + ': ' + a.href);
    if (links.length) text += '\n\nĐường dẫn nguồn:\n' + links.join('\n');
    return text.replace(/\n{3,}/g, '\n\n').trim() + '\n\n(Góc Dân Sinh – thông tin tham khảo, cần đối chiếu cơ quan có thẩm quyền.)';
  }
  function answerTools(target) {
    const bar = el('div', 'gds-chat-tools', undefined, target);
    const copy = el('button', '', 'Sao chép', bar); copy.type = 'button';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(plainTextOf(target)); copy.textContent = 'Đã sao chép'; }
      catch { copy.textContent = 'Không sao chép được'; }
      setTimeout(() => { copy.textContent = 'Sao chép'; }, 2000);
    });
    const save = el('button', '', 'Lưu hướng dẫn', bar); save.type = 'button';
    save.addEventListener('click', () => {
      // Tệp tạo ngay trên máy người dùng, không gửi đi đâu.
      const url = URL.createObjectURL(new Blob(['\ufeff' + plainTextOf(target)], { type: 'text/plain;charset=utf-8' }));
      const a = el('a', '', '', document.body); a.href = url; a.download = 'huong-dan-goc-dan-sinh.txt'; a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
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
    const guide = d.guide && Array.isArray(d.guide.sections) ? d.guide : null;
    const isScam = guide?.type === 'SCAM';
    if (guide?.urgency) el('span', 'gds-chat-urgency' + (guide.urgency === 'KHẨN CẤP' ? ' is-urgent' : ''), 'Mức độ: ' + guide.urgency, conclusionWrap);
    if (!isNonAnswer) {
      el('strong', '', isScam || d.urgentSafety ? 'Đánh giá tình huống' : 'Kết luận', conclusionWrap);
    }
    citedText(conclusionWrap, 'p', 'gds-chat-summary', summary);
    if (d.status === 'INSUFFICIENT_EVIDENCE') el('p', 'gds-chat-subtle', 'Thiếu căn cứ: chưa tìm thấy tài liệu đủ điều kiện để kết luận.', target);
    const count = key => guide ? uniqueStrings(guide.sections.find(x => x.key === key)?.items, 20).length : 0;
    // Danh sách chép từ tài liệu đầy đủ hơn câu trả lời thì dùng danh sách đó, tránh hiện hai lần.
    const ownDocs = uniqueStrings(answer.documents, 10).length, ownSteps = uniqueStrings(answer.nextSteps, 8).length;
    const useGuideDocs = !isScam && count('documents') > ownDocs;
    const useGuideSteps = !isScam && count('steps') > ownSteps;
    listSection(target, 'Giải thích', answer.explanation, 6);
    if (!count('audience') && !count('conditions')) listSection(target, 'Đối tượng và điều kiện', answer.eligibility, 8);
    if (!useGuideDocs) listSection(target, 'Giấy tờ cần chuẩn bị', answer.documents, 10);
    if (domain === 'SCAM' || d.urgentSafety) {
      listSection(target, 'Lưu ý quan trọng', answer.warnings, 5);
      listSection(target, isScam ? 'Việc cần làm ngay' : 'Các bước thực hiện', answer.nextSteps, 8, true);
    } else {
      if (!useGuideSteps) listSection(target, 'Các bước thực hiện', answer.nextSteps, 8, true);
      listSection(target, 'Lưu ý quan trọng', answer.warnings, 5);
    }
    if (typeof answer.example === 'string' && answer.example.trim()) citedText(target, 'p', 'gds-chat-example', answer.example);
    listSection(target, d.status === 'NEEDS_CLARIFICATION' ? 'Mình cần hỏi thêm' : 'Thông tin cần làm rõ', answer.conditions, 3);
    if (guide) {
      const holder = isScam ? el('div', 'gds-chat-guide', undefined, target) : el('details', 'gds-chat-guide', undefined, target);
      // AI đã trả lời thẳng thì phần chép từ tài liệu để thu gọn, trừ khi nó đang thay cho danh sách của AI.
      if (!isScam) { holder.open = d.status !== 'AI_GENERATED' || useGuideDocs || useGuideSteps; el('summary', '', 'Chi tiết theo tài liệu: ' + String(guide.title || '').slice(0, 150), holder); }
      const said = new Set(uniqueStrings(answer.nextSteps, 20));
      for (const section of guide.sections) {
        if (!section || (section.key === 'documents' && !isScam && !useGuideDocs) || (section.key === 'steps' && !isScam && !useGuideSteps)) continue;
        if (isScam && section.key === 'assessment') continue;
        // Bước của phân hệ lừa đảo trùng với câu trả lời thì bỏ; khác thì cho mở xem thêm mục đích từng bước.
        if (isScam && section.key === 'steps') {
          if (uniqueStrings(section.items, 20).every(x => said.has(x))) continue;
          const more = el('details', 'gds-chat-more', undefined, holder); el('summary', '', 'Xem từng bước và mục đích của mỗi bước', more);
          guideSection(more, section); continue;
        }
        guideSection(holder, section);
      }
      legalBasisBox(target, guide.legalBasis);
    }
    if (sources.length) {
      const box = el('div', 'gds-chat-sources', undefined, target); el('strong', '', 'Nguồn văn bản gốc', box);
      for (const s of sources) {
        const label = '[' + s.n + '] ' + s.title + (s.sourceTitle && s.sourceTitle !== s.title ? ' (' + s.sourceTitle + ')' : '') + ' ↗';
        const a = el('a', '', label, box); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.referrerPolicy = 'no-referrer';
      }
    }
    if (!staff && reviewLabel && sources.length > 0 && d && d.status === 'AI_GENERATED') {
      const badge = el('p', 'gds-chat-review-badge', reviewLabel, target);
      badge.style.cssText = 'display:inline-block;margin:6px 0;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700;background:#dcfce7;color:#166534';
    }
    // Không tự mở sang chuyện khác: mục liên quan chỉ hiện khi chưa có câu trả lời theo tài liệu.
    const related = !guide && d.status !== 'AI_GENERATED' && Array.isArray(d.links) ? d.links.slice(0, 5) : [];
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
    if (!isNonAnswer) answerTools(target);
    const followUps = uniqueStrings(guide?.followUps, 3);
    if (followUps.length) {
      const box = el('div', 'gds-chat-followups', undefined, target); el('strong', '', 'Bạn có thể hỏi tiếp', box);
      for (const q of followUps) { const chip = el('button', '', q, box); chip.type = 'button'; chip.addEventListener('click', () => { void ask(q); }); }
    }
    if (staff) el('p', 'gds-chat-draft', 'ĐANG XEM BẢN NHÁP NỘI BỘ – nội dung chưa xác minh, không dùng làm hướng dẫn chính thức.', target);
    else if (d.status === 'PROVIDER_UNAVAILABLE' || d.status === 'RETRIEVAL_ONLY') el('p', 'gds-chat-subtle', 'Đây là kết quả tra cứu từ dữ liệu hiện có; AI chưa tạo được câu trả lời đầy đủ.', target);
    else if (d.status === 'AI_GENERATED' && !sources.length) el('p', 'gds-chat-subtle', 'Thiếu căn cứ: chưa có nguồn đã kiểm chứng cho câu hỏi này; cần đối chiếu cơ quan có thẩm quyền.', target);
    feed.scrollTop += target.getBoundingClientRect().top - feed.getBoundingClientRect().top - 8;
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
    notice.textContent = ''; dismissWelcome(); userBubble(q); input.value = '';
    const history = recentQuestions.slice(-10);
    const turns = recentTurns.slice(-10);
    recentQuestions = [...recentQuestions.slice(-9), q];
    recentTurns = [...recentTurns.slice(-9), { role: 'user', text: q.slice(0, 240) }];
    const wantSave = Boolean(consentCheck.checked);
    const pending = el('div', 'gds-chat-bubble gds-chat-bot gds-chat-pending', 'Đang tìm căn cứ…', feed); scroll();
    waiting = true; input.disabled = true; submit.disabled = true; cancelBtn.hidden = false;
    const ticket = ++sequence; aborter = new AbortController();
    try {
      const payload={question:q,domain,history,turns,saveConversation:wantSave,consentGiven:wantSave,consentVersion:'v1-180d'};
      if (wantSave) { payload.clientToken = clientToken; if (savedConversationId) payload.conversationId = savedConversationId; }
      const r = await fetch(staff ? '/api/admin/assistant/ask' : '/api/assistant/ask', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload), signal: aborter.signal
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { const msg = r.status === 401 ? 'Vui lòng đăng nhập bằng tài khoản nội bộ để sử dụng bản nháp.' : r.status === 403 ? 'Bạn không có quyền truy cập nội dung này.' : r.status === 429 ? 'Bạn hỏi quá nhanh. Vui lòng thử lại sau.' : (Array.isArray(d.message) ? d.message.join('; ') : d.message) || 'Không kết nối được máy chủ.'; throw Error(msg); }
      if (ticket !== sequence) return;
      if (d && (d.status === 'OUT_OF_SCOPE' || d.status === 'INSUFFICIENT_EVIDENCE')) {
        recentQuestions = recentQuestions.slice(0, -1);
        recentTurns = recentTurns.slice(0, -1);
      } else if (d && d.answer && typeof d.answer.summary === 'string' && d.answer.summary.trim()) {
        recentTurns = [...recentTurns.slice(-9), { role: 'assistant', text: d.answer.summary.trim().slice(0, 600) }];
      }
      if (wantSave && d && d.conversation && d.conversation.conversationId) {
        savedConversationId = d.conversation.conversationId; deleteSavedBtn.hidden = false;
        if (expandLink) expandLink.href = './tro-ly-ai.html?conversationId=' + encodeURIComponent(savedConversationId);
        if (isLoggedIn) {
          fetch('/api/assistant/history?conversationId=' + encodeURIComponent(savedConversationId), { credentials: 'same-origin', cache: 'no-store' })
            .then(r => r.ok ? r.json() : null)
            .then(h => { if (h && Array.isArray(h.conversations)) { savedConversations = h.conversations; renderHistoryList(); } })
            .catch(() => { });
        }
      }
      renderAnswer(pending, d);
    } catch (e) { if (ticket !== sequence || e.name === 'AbortError') return; fail(pending, (e.message || 'Không kết nối được máy chủ.'), q); }
    finally { if (ticket === sequence) { waiting = false; input.disabled = false; submit.disabled = false; cancelBtn.hidden = true; aborter = null; input.focus(); } }
  }
  form.addEventListener('submit', e => { e.preventDefault(); void ask(input.value); });
  const pageFooter = document.querySelector('footer');
  if (pageFooter && !pageFooter.querySelector('.gds-scope-footer')) {
    const scopeNote = document.createElement('p');
    scopeNote.className = 'gds-scope-footer';
    scopeNote.style.cssText = 'margin:8px auto 0;max-width:1100px;font-size:12px;line-height:1.5;opacity:.9;text-align:center';
    scopeNote.textContent = 'Phạm vi hỗ trợ: Góc Dân Sinh chỉ hỗ trợ tra cứu pháp luật, thủ tục hành chính, quyền lợi dân sinh và phòng chống lừa đảo. Thông tin chỉ mang tính tham khảo, không thay thế tư vấn pháp lý hay quyết định của cơ quan có thẩm quyền.';
    pageFooter.appendChild(scopeNote);
  }
  window.GDSChat = { open: (question) => { if (!full) setOpen(true); if (question) { input.value = String(question).slice(0, 240); input.focus(); } }, ask: (question) => { if (!full) setOpen(true); return ask(question); } };
})();