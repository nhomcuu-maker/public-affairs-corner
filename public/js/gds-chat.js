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
    expandLink = el('a', 'gds-chat-expand', '↗', actions); expandLink.href = './tro-ly-ai.html'; expandLink.target = '_blank'; expandLink.rel = 'noopener noreferrer'; expandLink.title = 'Mở rộng ra tab mới'; expandLink.setAttribute('aria-label', 'Mở rộng ra tab mới');
    const minimize = el('button', 'gds-chat-close', '—', actions); minimize.type = 'button'; minimize.title = 'Thu nhỏ xuống góc màn hình'; minimize.setAttribute('aria-label', 'Thu nhỏ trò chuyện');
    minimize.addEventListener('click', () => setOpen(false));
    const close = el('button', 'gds-chat-close', '×', actions); close.type = 'button'; close.title = 'Đóng trò chuyện'; close.setAttribute('aria-label', 'Đóng trò chuyện');
    close.addEventListener('click', () => setOpen(false));
    toggle = el('button', 'gds-chat-launch', '✦ Hỏi trợ lý', document.body); toggle.type = 'button'; toggle.setAttribute('aria-controls', 'gds-chat-panel'); toggle.setAttribute('aria-expanded', 'false');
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
    try