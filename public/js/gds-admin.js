(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = String(text);
    if (cls) node.className = cls;
    return node;
  };
  const fmtDate = (v) => {
    if (!v) return '';
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? String(v).slice(0, 10) : d.toLocaleString('vi-VN');
  };
  const fmtShortDate = (v) => (v ? String(v).slice(0, 10) : '—');

  const SECTION_NAMES_VI = {
    dashboard: 'Tổng quan',
    knowledge: 'Quản lý kho tri thức',
    intake: 'Tiếp nhận & nguồn tài liệu',
    workflow: 'Phê duyệt & công bố',
    validity: 'Hậu kiểm & Quản lý vòng đời',
    rag: 'Dữ liệu AI',
    feedback: 'Phản hồi người dùng',
    users: 'Tài khoản & phân quyền',
    system: 'Quản lý hệ thống',
    trash: 'Thùng rác',
  };
  const SECTION_NAMES_EN = {
    dashboard: 'Dashboard',
    knowledge: 'Knowledge Base',
    intake: 'Document Intake',
    workflow: 'Review & Publishing',
    validity: 'Validity & Post-Review',
    rag: 'RAG Management',
    feedback: 'User Feedback',
    users: 'Users & Roles',
    system: 'System Management',
    trash: 'Trash',
  };

  const STATUS_LABEL = {
    draft: 'Bản nháp',
    review: 'Chờ kiểm duyệt',
    rejected: 'Cần chỉnh sửa',
    approved: 'Chờ phê duyệt',
    cho_xac_minh: 'Chờ xác minh',
    cho_phe_duyet: 'Chờ phê duyệt',
    published: 'Đã công bố',
    archived: 'Đã lưu trữ',
  };
  const STATUS_LABEL_EN = {
    draft: 'Draft',
    review: 'In Review',
    rejected: 'Needs Revision',
    approved: 'Verified, awaiting approval',
    cho_xac_minh: 'Awaiting verification',
    cho_phe_duyet: 'Awaiting approval',
    published: 'Published',
    archived: 'Archived',
  };
  const RISK_LABEL = {
    thap: ['Thấp', 'Low'],
    trung_binh: ['Trung bình', 'Medium'],
    cao: ['Cao', 'High'],
  };
  const TRACK_LABEL = {
    nhanh: ['Luồng nhanh', 'Fast-track'],
    fast_track: ['Luồng nhanh', 'Fast-track'],
    xac_minh: ['Cần xác minh', 'Verification required'],
    verify_track: ['Cần xác minh', 'Verification required'],
  };
  const ACTION_LABEL = {
    publish: ['Công bố', 'Publish'],
    approve: ['Phê duyệt', 'Approve'],
    reject: ['Trả lại', 'Reject'],
    submit: ['Gửi duyệt', 'Submit'],
    classify: ['Phân luồng', 'Classify'],
    auto_check: ['Kiểm tra tự động', 'Auto-check'],
    content_check: ['Đối chiếu nội dung', 'Content Check'],
    edit: ['Chỉnh sửa', 'Edit'],
    revise: ['Sửa lại', 'Revise'],
    withdraw: ['Gỡ công bố', 'Withdraw'],
    undo_withdraw: ['Hoàn tác gỡ công bố (trong 30 giây)', 'Undo Withdrawal (within 30s)'],
    propose_withdraw: ['Đề xuất gỡ công bố', 'Propose Withdrawal'],
    decline_withdraw: ['Không gỡ (từ chối đề xuất)', 'Decline Withdrawal'],
    update_link: ['Cập nhật liên kết', 'Update Link'],
    dismiss_issue: ['Bỏ qua cảnh báo', 'Dismiss Issue'],
    create_version: ['Tạo phiên bản mới', 'New Version'],
  };

  const state = {
    user: null,
    lang: new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'vi',
    section: 'dashboard',
    kmDomain: '',
    kmPage: 1,
    wfStatus: '',
    wfTrack: '',
    intakeOptions: null,
    selectedVersionId: null,
  };

  const t = (vi, en) => (state.lang === 'en' ? en : vi);
  const statusLabel = (code) => {
    const k = String(code || '').trim().toLowerCase();
    return state.lang === 'en' ? (STATUS_LABEL_EN[k] || code) : (STATUS_LABEL[k] || code);
  };
  const fmtVnDateTime = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '—';
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour12: false,
    }).formatToParts(d);
    const get = (type) => parts.find((p) => p.type === type)?.value || '00';
    return `${get('hour')}:${get('minute')}:${get('second')} - ${get('day')}/${get('month')}/${get('year')}`;
  };

  const docStatusLabel = (editorialStatus, withdrawnAt, reviewTrack) => {
    // Bài luồng nhanh đang 'review' là chờ Người phê duyệt, không qua Kiểm duyệt viên.
    if (String(editorialStatus || '').trim().toLowerCase() === 'review' && reviewTrack === 'nhanh') {
      return t('Chờ phê duyệt', 'Awaiting approval');
    }
    if (String(editorialStatus || '').trim().toLowerCase() === 'published' && withdrawnAt) {
      return t('Đã gỡ công bố', 'Unpublished');
    }
    return statusLabel(editorialStatus);
  };
  const docStatusClass = (editorialStatus, withdrawnAt) => {
    if (String(editorialStatus || '').trim().toLowerCase() === 'published' && withdrawnAt) {
      return 'withdrawn';
    }
    return String(editorialStatus || '').trim().toLowerCase();
  };
  const riskLabel = (code) => {
    const k = String(code || '').trim().toLowerCase();
    const pair = RISK_LABEL[k];
    return pair ? (state.lang === 'en' ? pair[1] : pair[0]) : (code || '—');
  };
  const trackLabel = (code) => {
    const k = String(code || '').trim().toLowerCase();
    const pair = TRACK_LABEL[k];
    return pair ? (state.lang === 'en' ? pair[1] : pair[0]) : t('Chưa phân luồng', 'Unassigned');
  };
  const actionLabel = (code) => {
    const k = String(code || '').trim().toLowerCase();
    const pair = ACTION_LABEL[k];
    return pair ? (state.lang === 'en' ? pair[1] : pair[0]) : (code || '—');
  };

  function applyAdminLang() {
    document.documentElement.lang = state.lang;
    const sel = byId('adminLang');
    if (sel) sel.value = state.lang;
    const secNames = state.lang === 'en' ? SECTION_NAMES_EN : SECTION_NAMES_VI;
    for (const btn of document.querySelectorAll('#sidebarNav .nav-item')) {
      const lb = btn.querySelector('.nav-label');
      const sec = btn.dataset.section;
      if (lb) {
        lb.textContent = sec === 'workflow' ? workflowMenuLabel() : (secNames[sec] || lb.textContent);
      }
    }
    const pubBtn = byId('btnPublicSite');
    if (pubBtn) pubBtn.textContent = t('← Website công khai', '← Public Website');
    const outBtn = byId('logout');
    if (outBtn) outBtn.textContent = t('Đăng xuất', 'Sign out');
    const wfTabs = {
      cho_xac_minh: ['Chờ kiểm duyệt', 'Awaiting verification'],
      cho_phe_duyet: ['Chờ phê duyệt', 'Awaiting approval'],
      draft: ['Bản nháp', 'Draft'],
      rejected: ['Cần chỉnh sửa', 'Needs Revision'],
      published: ['Đã công bố', 'Published'],
    };
    for (const b of document.querySelectorAll('#wfStatusTabs .tab-btn')) {
      const pair = wfTabs[b.dataset.wf];
      if (pair) b.textContent = t(pair[0], pair[1]);
    }
    const trTabs = { '': ['Tất cả luồng', 'All Tracks'], nhanh: ['Luồng nhanh', 'Fast-track'], xac_minh: ['Cần xác minh', 'Verification Required'] };
    for (const b of document.querySelectorAll('#wfTrackFilter .tab-btn')) {
      const pair = trTabs[b.dataset.track || ''];
      if (pair) b.textContent = t(pair[0], pair[1]);
    }
    const dTabs = {
      overview: ['1. Xem nội dung', '1. View Content'],
      content: ['2. Nội dung & Chỉnh sửa', '2. Content & Edit'],
      validity: ['3. Hiệu lực & Văn bản liên quan', '3. Validity & Legal Bases'],
      links: ['4. Đường dẫn & Minh chứng', '4. Links & Evidence'],
      issues: ['5. Kiểm tra & Gợi ý', '5. Diagnostics & Suggestions'],
      media: ['6. Hình ảnh minh họa', '6. Illustrations'],
      history: ['7. Lịch sử phiên bản', '7. Version History'],
    };
    for (const b of document.querySelectorAll('#detailTabs .tab-btn')) {
      const pair = dTabs[b.dataset.dtab];
      if (pair) {
        const pill = b.querySelector('.pill-count');
        b.textContent = t(pair[0], pair[1]);
        if (pill) { b.append(' ', pill); }
      }
    }
    const h2Map = {
      'sec-dashboard': ['Tổng quan hệ thống quản trị tri thức', 'Knowledge Management Dashboard'],
      'sec-knowledge': ['Quản lý kho tri thức', 'Knowledge Base'],
      'sec-intake': ['Tiếp nhận & nguồn tài liệu', 'Document Intake & Sources'],
      'sec-workflow': ['Kiểm duyệt & công bố (Kiểm duyệt độc lập 5 bước)', 'Review & Publishing (5-Step Independent Workflow)'],
      'sec-validity': ['Hiệu lực văn bản & hậu kiểm', 'Legal Validity & Post-Review'],
      'sec-rag': ['Quản lý & Đánh giá RAG', 'RAG Management & Evaluation'],
      'sec-feedback': ['Phản hồi người dùng & Nhu cầu thông tin', 'User Feedback & Information Needs'],
      'sec-users': ['Tài khoản & phân quyền', 'Accounts & Role Permissions'],
      'sec-system': ['Quản lý hệ thống & Danh mục', 'System & Category Management'],
    };
    for (const [id, pair] of Object.entries(h2Map)) {
      const h2 = document.querySelector(`#${id} h2`);
      if (h2) h2.textContent = t(pair[0], pair[1]);
    }
    const bc = byId('breadcrumb');
    if (bc) bc.replaceChildren(el('span', t('Quản trị / ', 'Admin / ')), el('strong', state.section === 'workflow' ? workflowMenuLabel() : (secNames[state.section] || state.section)));
  }

  function hasAnyRole(...roles) {
    const userRoles = state.user?.roles || [];
    // Vai trò Quản trị thấy đủ nút; tự duyệt bài mình chỉ dành cho Quản trị chính (canManageUsers).
    return userRoles.includes('admin') || roles.some((r) => userRoles.includes(r));
  }

  // Quản trị viên cao nhất (máy chủ quyết định qua /api/auth/me, cờ canManageUsers).
  function canManageUsers() {
    return state.user?.canManageUsers === true;
  }

  function workflowMenuLabel() {
    const isRev = hasAnyRole('reviewer');
    const isPub = hasAnyRole('publisher');
    const isAdm = hasAnyRole('admin');
    if (isRev && !isPub && !isAdm) return t('Kiểm duyệt tài liệu', 'Document Review');
    if (isPub && !isRev && !isAdm) return t('Phê duyệt & công bố', 'Approval & Publishing');
    return t('Kiểm duyệt & công bố', 'Review & Publishing');
  }

  // Mục menu được thấy theo vai trò (thiết kế 21/12/2026 + chuẩn hóa 24/12/2026). Máy chủ vẫn chặn từng API.
  function canSeeSection(sec) {
    if (sec === 'users' || sec === 'system') return canManageUsers();
    if (sec === 'trash') return canManageUsers();
    if (sec === 'intake') return hasAnyRole('editor', 'admin');
    if (sec === 'workflow') return hasAnyRole('reviewer', 'publisher', 'admin');
    return hasAnyRole('editor', 'reviewer', 'publisher', 'admin');
  }

  function applyMenuPermissions() {
    for (const btn of document.querySelectorAll('#sidebarNav .nav-item')) {
      const sec = btn.dataset.section;
      btn.hidden = !canSeeSection(sec);
      if (sec === 'workflow') {
        const lb = btn.querySelector('.nav-label');
        if (lb) lb.textContent = workflowMenuLabel();
      }
    }
    // Ẩn tiêu đề nhóm khi mọi mục trong nhóm đều bị ẩn.
    for (const title of document.querySelectorAll('#sidebarNav .nav-group-title')) {
      let node = title.nextElementSibling;
      let anyVisible = false;
      while (node && !node.classList.contains('nav-group-title')) {
        if (node.classList.contains('nav-item') && !node.hidden) anyVisible = true;
        node = node.nextElementSibling;
      }
      title.hidden = !anyVisible;
    }
    const btnResync = byId('btnRagResync');
    if (btnResync) btnResync.hidden = !canManageUsers();
    const canWriteContent = hasAnyRole('editor', 'admin');
    const btnGoIntake = byId('btnGoIntake');
    if (btnGoIntake) btnGoIntake.hidden = !canWriteContent;
    const kmSelAll = byId('kmSelectAll');
    if (kmSelAll) {
      kmSelAll.hidden = !canWriteContent;
      if (kmSelAll.parentElement && kmSelAll.parentElement.tagName === 'TH') {
        kmSelAll.parentElement.hidden = !canWriteContent;
      }
    }
  }

  function showAlert(msg, kind = 'info') {
    const box = byId('globalAlert');
    if (!msg) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.className = kind === 'error' ? 'notice error' : kind === 'ok' ? 'notice ok' : kind === 'warn' ? 'notice warn' : 'notice';
    box.textContent = msg;
  }

  async function api(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = res.status === 401
        ? 'Phiên đăng nhập hết hạn hoặc chưa đăng nhập.'
        : res.status === 403
          ? (data.message || 'Tài khoản không có quyền thực hiện thao tác này.')
          : (data.message || 'HTTP ' + res.status);
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // Custom modal confirmation (no browser prompt/confirm, no HTML string injection)
  function askConfirm({ title, message, requireText, placeholder }) {
    return new Promise((resolve) => {
      const modal = byId('confirmModal');
      const titleEl = byId('confirmTitle');
      const msgEl = byId('confirmMessage');
      const wrap = byId('confirmInputWrap');
      const input = byId('confirmInput');
      const okBtn = byId('confirmOk');
      const cancelBtn = byId('confirmCancel');

      titleEl.textContent = title || 'Xác nhận thao tác';
      msgEl.textContent = message || '';
      if (requireText !== undefined) {
        wrap.hidden = false;
        input.value = '';
        input.placeholder = placeholder || '';
      } else {
        wrap.hidden = true;
        input.value = '';
      }
      modal.hidden = false;

      const cleanup = (val) => {
        modal.hidden = true;
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        resolve(val);
      };
      cancelBtn.onclick = () => cleanup(null);
      okBtn.onclick = () => {
        if (requireText === 'CONG_BO' && input.value.trim() !== 'CONG_BO') {
          input.focus();
          return;
        }
        cleanup(requireText !== undefined ? input.value.trim() : true);
      };
    });
  }

  // Hộp thoại nhập lý do / tích xác nhận cho các nút duyệt. Người dùng tự nhập, không điền sẵn câu mẫu.
  // fields: [{ name, kind: 'textarea'|'text'|'checkbox'|'select', label, minLength, placeholder, options, exact }]
  function askForm({ title, message, fields, okText }) {
    return new Promise((resolve) => {
      const back = el('div', undefined, 'modal-backdrop');
      back.setAttribute('role', 'dialog');
      back.setAttribute('aria-modal', 'true');
      const card = el('div', undefined, 'modal-card modal-form');
      card.append(el('h3', title || 'Xác nhận thao tác'));
      if (message) card.append(el('p', message));
      const inputs = {};
      for (const f of fields) {
        const lb = el('label', undefined, f.kind === 'checkbox' ? 'tick-label' : '');
        let inp;
        if (f.kind === 'textarea') {
          inp = document.createElement('textarea');
          inp.rows = 3;
        } else if (f.kind === 'select') {
          inp = document.createElement('select');
          for (const o of f.options || []) {
            const opt = el('option', o.label);
            opt.value = o.value;
            inp.append(opt);
          }
        } else {
          inp = document.createElement('input');
          inp.type = f.kind === 'checkbox' ? 'checkbox' : 'text';
        }
        if (f.placeholder) inp.placeholder = f.placeholder;
        if (f.value && f.kind !== 'checkbox') inp.value = f.value;
        if (f.kind === 'checkbox') lb.append(inp, document.createTextNode(' ' + f.label));
        else {
          const req = f.minLength ? ` (ít nhất ${f.minLength} ký tự)` : '';
          lb.append(document.createTextNode(f.label + req));
          lb.append(inp);
        }
        inputs[f.name] = inp;
        card.append(lb);
      }
      const err = el('div', '', 'notice error');
      err.hidden = true;
      const actions = el('div', undefined, 'modal-actions');
      const cancel = el('button', 'Hủy');
      cancel.type = 'button';
      const ok = el('button', okText || 'Xác nhận', 'primary');
      ok.type = 'button';
      actions.append(cancel, ok);
      card.append(err, actions);
      back.append(card);
      document.body.append(back);
      const first = fields.length ? inputs[fields[0].name] : null;
      if (first) first.focus();
      const close = (val) => { back.remove(); resolve(val); };
      cancel.onclick = () => close(null);
      ok.onclick = () => {
        const out = {};
        for (const f of fields) {
          const inp = inputs[f.name];
          if (f.kind === 'checkbox') {
            if (f.required && !inp.checked) { err.textContent = `Cần tích: ${f.label}`; err.hidden = false; return; }
            out[f.name] = inp.checked;
          } else {
            const v = inp.value.trim();
            if (f.minLength && v.length < f.minLength) {
              err.textContent = `${f.label}: cần ít nhất ${f.minLength} ký tự (đang có ${v.length}).`;
              err.hidden = false;
              inp.focus();
              return;
            }
            if (f.exact && v !== f.exact) { err.textContent = `${f.label}: gõ đúng ${f.exact}.`; err.hidden = false; inp.focus(); return; }
            out[f.name] = v;
          }
        }
        close(out);
      };
    });
  }

  // Cảnh báo khi có thay đổi chưa lưu và người dùng muốn rời đi / đóng / chuyển tab.
  function askUnsavedChanges() {
    return new Promise((resolve) => {
      const back = el('div', undefined, 'modal-backdrop');
      back.setAttribute('role', 'dialog');
      back.setAttribute('aria-modal', 'true');
      const card = el('div', undefined, 'modal-card');
      card.append(
        el('h3', 'Bạn chưa lưu thay đổi'),
        el('p', 'Những thay đổi chưa được lưu có thể bị mất nếu bạn rời khỏi trang này.'),
      );
      const actions = el('div', undefined, 'modal-actions-3');
      const btnCancel = el('button', 'Hủy');
      btnCancel.type = 'button';
      const btnDiscard = el('button', 'Rời đi không lưu', 'danger');
      btnDiscard.type = 'button';
      const btnSaveGo = el('button', 'Lưu và tiếp tục', 'primary');
      btnSaveGo.type = 'button';
      actions.append(btnCancel, btnDiscard, btnSaveGo);
      card.append(actions);
      back.append(card);
      document.body.append(back);
      btnSaveGo.focus();

      const close = (val) => { back.remove(); resolve(val); };
      btnCancel.onclick = () => close('cancel');
      btnDiscard.onclick = () => close('discard');
      btnSaveGo.onclick = () => close('save');
    });
  }

  async function guardUnsavedChanges(onProceed) {
    if (!state.detailDirty) {
      await onProceed();
      return true;
    }
    const choice = await askUnsavedChanges();
    if (choice === 'cancel') return false;
    if (choice === 'discard') {
      setDetailDirty(false);
      await onProceed();
      return true;
    }
    if (choice === 'save') {
      if (typeof state.activeSaveFn === 'function') {
        const saved = await state.activeSaveFn();
        if (!saved) return false;
      }
      setDetailDirty(false);
      await onProceed();
      return true;
    }
    return false;
  }

  // Navigation
  // Ghi mục, bài và thẻ đang xem lên địa chỉ (#knowledge/188/links) để tải lại trang vẫn ở đúng chỗ.
  function syncRoute() {
    const panel = byId('detailPanel');
    let route = state.section || 'dashboard';
    if (panel && !panel.hidden && state.selectedVersionId) route += `/${state.selectedVersionId}/${state.detailTab || 'overview'}`;
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}#${route}`);
  }

  async function restoreRoute() {
    const [sec, version, tab] = window.location.hash.slice(1).split('/');
    const known = Array.from(document.querySelectorAll('#sidebarNav .nav-item'), (b) => b.dataset.section);
    switchSectionImmediate(known.includes(sec) ? sec : 'dashboard');
    if (/^\d+$/.test(version || '')) await openDetail(Number(version), /^[a-z]+$/.test(tab || '') ? tab : 'overview');
  }

  function switchSection(sec) {
    if (state.detailDirty) {
      void guardUnsavedChanges(() => switchSectionImmediate(sec));
      return;
    }
    switchSectionImmediate(sec);
  }

  function switchSectionImmediate(sec) {
    if (!canSeeSection(sec)) sec = 'dashboard';
    state.section = sec;
    clearAndCloseDetailPanel();
    for (const btn of document.querySelectorAll('#sidebarNav .nav-item')) {
      btn.classList.toggle('active', btn.dataset.section === sec);
    }
    for (const panel of document.querySelectorAll('.admin-sec')) {
      panel.hidden = panel.id !== 'sec-' + sec;
    }
    const bc = byId('breadcrumb');
    const secNames = state.lang === 'en' ? SECTION_NAMES_EN : SECTION_NAMES_VI;
    const secTitle = sec === 'workflow' ? workflowMenuLabel() : (secNames[sec] || sec);
    bc.replaceChildren(el('span', t('Quản trị / ', 'Admin / ')), el('strong', secTitle));
    byId('sidebar').classList.remove('open');
    showAlert('');

    if (sec === 'dashboard') void loadOverview();
    else if (sec === 'knowledge') void loadKnowledge();
    else if (sec === 'intake') void initIntake();
    else if (sec === 'workflow') void loadWorkflowQueue();
    else if (sec === 'validity') void loadValidity();
    else if (sec === 'rag') void loadRagOverview();
    else if (sec === 'feedback') void loadFeedbackAll();
    else if (sec === 'users') void loadUsers();
    else if (sec === 'system') void loadSystem();
    else if (sec === 'trash') void loadTrash();
    syncRoute();
  }

  // 1. TỔNG QUAN
  async function loadOverview() {
    const stats = byId('overviewStats');
    const charts = byId('overviewCharts');
    const tasks = byId('overviewTasks');
    const actBody = byId('recentActivityBody');
    stats.replaceChildren(el('div', 'Đang tải số liệu thực tế...', 'notice'));

    try {
      const data = await api('/api/admin/overview');
      const bySt = data.byStatus || {};
      const byDom = data.byDomainItems || {};
      const pend = data.pendingCounts || {};

      const cards = [
        { label: 'Tổng mục tri thức', value: data.totalItems ?? 0, sub: 'Khái niệm / bài viết gốc', sec: 'knowledge' },
        { label: 'Tổng phiên bản', value: data.totalVersions ?? 0, sub: 'Tất cả trạng thái biên tập', sec: 'knowledge' },
        { label: 'Đã công bố (hiện hành)', value: data.publishedActive ?? bySt.published ?? 0, sub: `Gỡ công bố / lưu trữ: ${data.withdrawnCount ?? 0}`, sec: 'knowledge', status: 'published' },
        { label: 'Đã gửi duyệt', value: bySt.review ?? 0, sub: 'Rủi ro cao chờ Kiểm duyệt viên; rủi ro thấp chờ Người phê duyệt', sec: 'workflow', wf: 'cho_xac_minh' },
        { label: 'Đã xác minh', value: bySt.approved ?? 0, sub: 'Chờ Người phê duyệt công bố', sec: 'workflow', wf: 'cho_phe_duyet' },
        { label: 'Bản nháp / Cần sửa', value: (bySt.draft ?? 0) + (bySt.rejected ?? 0), sub: `${bySt.draft ?? 0} nháp · ${bySt.rejected ?? 0} trả lại`, sec: 'knowledge', status: 'draft' },
        { label: 'Nguồn chưa xác minh', value: pend.unverifiedSources ?? 0, sub: 'Cần đối chiếu minh chứng', sec: 'knowledge' },
        { label: 'Đề xuất gỡ công bố', value: pend.withdrawProposals ?? 0, sub: 'Chờ Người phê duyệt gỡ hoặc không gỡ', sec: 'workflow', wf: 'de_xuat_go' },
        { label: 'Đến hạn hậu kiểm', value: pend.duePostReview ?? 0, sub: `Báo cáo sai sót mở: ${pend.openContentReports ?? 0}`, sec: 'validity' },
      ];
      stats.replaceChildren();
      for (const c of cards) {
        const card = el('div', undefined, 'stat-card clickable');
        card.onclick = () => {
          if (c.wf) {
            state.wfStatus = c.wf;
            switchSection('workflow');
          } else if (c.status) {
            const stSel = byId('filters').querySelector('[name="status"]');
            if (stSel) stSel.value = c.status;
            state.kmPage = 1;
            switchSection('knowledge');
          } else {
            switchSection(c.sec);
          }
        };
        card.append(el('div', c.label, 'label'), el('div', c.value, 'value'), el('div', c.sub, 'sub'));
        stats.append(card);
      }

      // Badges — thay thế badge màu vàng trên sidebar bằng số lượng inline (n) qua refreshNavCounts().
      const fbPend = canSeeSection('feedback') ? ((pend.openPublicFeedback ?? 0) + (pend.openAssistantFeedback ?? 0)) : 0;
      const setBadge = (id, count) => {
        const b = byId(id);
        if (!b) return;
        b.textContent = String(count);
        b.hidden = count <= 0;
      };
      setBadge('badgeWorkflow', 0);
      setBadge('badgeValidity', 0);
      setBadge('badgeFeedback', fbPend);
      void refreshNavCounts();
      const totalPend = fbPend;
      const pill = byId('pendingSummary');
      pill.textContent = t(`${totalPend} việc cần xử lý`, `${totalPend} pending tasks`);
      pill.hidden = totalPend <= 0;

      // Charts (Domain + Status bars)
      charts.replaceChildren();
      const maxDom = Math.max(1, byDom.LEGAL || 0, byDom.ADMIN || 0, byDom.SCAM || 0);
      const domLabels = [
        ['LEGAL — Pháp luật & Quyền lợi', byDom.LEGAL || 0],
        ['ADMIN — Thủ tục hành chính', byDom.ADMIN || 0],
        ['SCAM — Cảnh báo lừa đảo', byDom.SCAM || 0],
      ];
      for (const [label, val] of domLabels) {
        const row = el('div', undefined, 'bar-row');
        const meta = el('div', undefined, 'bar-meta');
        meta.append(el('span', label), el('strong', `${val} mục`));
        const track = el('div', undefined, 'bar-track');
        const fill = el('div', undefined, 'bar-fill');
        fill.style.width = `${Math.round((val / maxDom) * 100)}%`;
        track.append(fill);
        row.append(meta, track);
        charts.append(row);
      }

      // Tasks list
      tasks.replaceChildren();
      const taskItems = [
        [`${bySt.review ?? 0} phiên bản đã gửi duyệt (chờ xác minh hoặc chờ phê duyệt nhanh)`, 'workflow'],
        [`${bySt.approved ?? 0} phiên bản đã xác minh, chờ Người phê duyệt công bố`, 'workflow'],
        [`${pend.withdrawProposals ?? 0} đề xuất gỡ công bố chờ Người phê duyệt`, 'workflow'],
        [`${pend.duePostReview ?? 0} văn bản đến hạn hậu kiểm`, 'validity'],
        [`${pend.openPublicFeedback ?? 0} ý kiến người dùng chờ phản hồi`, 'feedback'],
        [`${pend.openAssistantFeedback ?? 0} đánh giá trợ lý AI chưa xem xét`, 'feedback'],
      ];
      for (const [text, target] of taskItems) {
        const row = el('div', undefined, 'wf-row');
        row.style.justifyContent = 'space-between';
        row.style.padding = '6px 0';
        row.style.borderBottom = '1px solid var(--line)';
        const btn = el('button', 'Xử lý →');
        btn.type = 'button';
        btn.onclick = () => switchSection(target);
        row.append(el('span', text), btn);
        tasks.append(row);
      }

      // Recent activity
      actBody.replaceChildren();
      const acts = data.recentActivity || [];
      if (!acts.length) {
        const tr = el('tr');
        const td = el('td', t('Chưa có hoạt động quản trị nào.', 'No recent admin activity.'));
        td.colSpan = 5;
        tr.append(td);
        actBody.append(tr);
      } else {
        for (const a of acts) {
          const tr = el('tr');
          const tdStatus = el('td', undefined, 'cell-nowrap');
          const stBtn = el('button', `${statusLabel(a.fromStatus)} → ${statusLabel(a.toStatus)}`, 'btn-compact');
          stBtn.type = 'button';
          stBtn.title = t('Xem chi tiết & lịch sử phiên bản này', 'Open version details & history');
          stBtn.onclick = () => { if (a.versionId) void openDetail(a.versionId, 'history'); };
          tdStatus.append(stBtn);
          tr.append(
            el('td', fmtDate(a.occurredAt)),
            el('td', a.actorName || t('Hệ thống', 'System')),
            el('td', `${a.businessCode || ''} — ${a.title || ''}`),
            el('td', actionLabel(a.action)),
            tdStatus,
          );
          actBody.append(tr);
        }
      }
    } catch (err) {
      stats.replaceChildren();
      showAlert(err.message, 'error');
    }
  }

  // 2. KHO TRI THỨC
  const selectedKmIds = new Set();
  const selectedWfIds = new Set();
  let wfCurrentRows = [];

  function canBulkPublishCurrentTab() {
    return hasAnyRole('publisher', 'admin') && (state.wfStatus === 'da_phe_duyet' || state.wfStatus === 'cho_phe_duyet');
  }

  function refreshWfBatchBar() {
    const bar = byId('wfBatchBar');
    if (!bar) return;
    const enabled = canBulkPublishCurrentTab() && wfCurrentRows.length > 0;
    bar.hidden = !enabled;
    if (!enabled) return;
    const countEl = byId('wfBatchCount');
    if (countEl) countEl.textContent = `Đã chọn ${selectedWfIds.size}/${wfCurrentRows.length} tài liệu`;
    const btnSel = byId('wfBatchPublishSelected');
    if (btnSel) {
      btnSel.disabled = selectedWfIds.size === 0;
      btnSel.textContent = selectedWfIds.size > 0
        ? `Công bố đã chọn (${selectedWfIds.size})`
        : 'Công bố đã chọn';
    }
    const btnAll = byId('wfBatchPublishAll');
    if (btnAll) {
      btnAll.textContent = `Công bố tất cả (${wfCurrentRows.length})`;
      btnAll.disabled = wfCurrentRows.length === 0;
    }
    const selAll = byId('wfSelectAll');
    if (selAll) {
      selAll.checked = wfCurrentRows.length > 0 && selectedWfIds.size === wfCurrentRows.length;
      selAll.indeterminate = selectedWfIds.size > 0 && selectedWfIds.size < wfCurrentRows.length;
    }
  }

  async function runBulkPublish(targets) {
    if (!targets.length) {
      showViewportToast('Chưa chọn tài liệu nào để công bố.', '', 4000);
      return;
    }
    const hasFastPending = targets.some((r) => r.editorialStatus === 'review' && r.reviewTrack === 'nhanh');
    const f = await askForm({
      title: `Xác nhận công bố ${targets.length} tài liệu`,
      message: hasFastPending
        ? `Hệ thống sẽ kiểm tra và công bố ${targets.length} tài liệu đã chọn lên website Góc Dân Sinh (các bài luồng nhanh đang chờ phê duyệt sẽ được phê duyệt & công bố trong cùng bước). Những bài chưa đủ điều kiện sẽ bị bỏ qua và báo rõ lý do.`
        : `Hệ thống sẽ kiểm tra và công bố ${targets.length} tài liệu đã chọn lên website Góc Dân Sinh. Những bài chưa đủ điều kiện sẽ bị bỏ qua và báo rõ lý do.`,
      fields: [
        { name: 'verifiedLegal', kind: 'checkbox', label: 'Đã kiểm lại căn cứ pháp lý và ngày hiệu lực', required: true },
        { name: 'verifiedEvidence', kind: 'checkbox', label: 'Đã kiểm lại nguồn chính thức và ý kiến xác minh', required: true },
        { name: 'reason', kind: 'textarea', label: 'Ghi chú / căn cứ công bố', minLength: 30, value: 'Đã xác nhận kiểm lại căn cứ pháp lý, ngày hiệu lực, nguồn và đủ điều kiện công bố hàng loạt trên website.' },
        { name: 'publishConfirm', kind: 'text', label: 'Gõ chính xác CONG_BO để xác nhận', exact: 'CONG_BO', placeholder: 'CONG_BO' },
      ],
      okText: `Công bố ${targets.length} tài liệu`,
    });
    if (!f) return;

    const btnSel = byId('wfBatchPublishSelected');
    const btnAll = byId('wfBatchPublishAll');
    const resBox = byId('wfBatchResults');
    if (btnSel) btnSel.disabled = true;
    if (btnAll) btnAll.disabled = true;
    if (resBox) {
      resBox.hidden = false;
      resBox.replaceChildren(el('p', `Đang công bố 0/${targets.length} tài liệu...`));
    }

    let okCount = 0;
    const failures = [];
    try {
      for (let i = 0; i < targets.length; i += 1) {
        const row = targets[i];
        if (resBox) resBox.replaceChildren(el('p', `Đang công bố ${i + 1}/${targets.length}: ${row.businessCode} (#${row.versionId})...`));
        try {
          await api(`/api/admin/content/${row.versionId}/publish`, {
            method: 'POST',
            body: JSON.stringify({
              publishConfirm: f.publishConfirm,
              verifiedLegal: f.verifiedLegal,
              verifiedEvidence: f.verifiedEvidence,
              reason: f.reason,
            }),
          });
          okCount += 1;
        } catch (err) {
          failures.push({
            versionId: row.versionId,
            businessCode: row.businessCode || `#${row.versionId}`,
            error: err?.message || String(err),
          });
        }
      }
      if (state.detailData && targets.some((t) => Number(t.versionId) === Number(state.detailData.versionId))) {
        clearAndCloseDetailPanel();
      }
      selectedWfIds.clear();
      await loadWorkflowQueue();
      void loadKnowledge();
      void refreshPublisherTabCounts();
      void refreshNavCounts();

      if (resBox) {
        resBox.replaceChildren();
        const head = el('div', undefined, 'section-head');
        head.style.marginBottom = '8px';
        head.append(el('strong', `Kết quả công bố hàng loạt: ${okCount}/${targets.length} thành công`));
        const btnClose = el('button', 'Đóng', 'btn-compact');
        btnClose.type = 'button';
        btnClose.onclick = () => { resBox.hidden = true; resBox.replaceChildren(); };
        head.append(btnClose);
        resBox.append(head);
        if (!failures.length) {
          resBox.append(el('div', `Đã công bố thành công ${okCount} tài liệu lên website.`, 'notice ok'));
        } else {
          resBox.append(el('div', `Thành công: ${okCount}. Bị chặn/lỗi: ${failures.length}.`, 'notice warn'));
          const ul = el('ul');
          for (const fail of failures) {
            ul.append(el('li', `${fail.businessCode} (#${fail.versionId}): ${fail.error}`));
          }
          resBox.append(ul);
        }
        resBox.hidden = false;
      }
      showViewportToast(
        `Đã công bố ${okCount}/${targets.length} tài liệu.`,
        failures.length ? `${failures.length} mục bị chặn — xem danh sách chi tiết bên trên.` : 'Tất cả đã hiển thị công khai trên website.',
        6500,
      );
    } finally {
      refreshWfBatchBar();
    }
  }

  function canQuickSubmitVersion(v) {
    return Boolean(v && hasAnyRole('editor', 'admin') && (v.editorialStatus === 'draft' || v.editorialStatus === 'rejected' || v.editorialStatus === 'withdrawn'));
  }

  function findDraftVersionForRow(r) {
    if (!r) return null;
    if (canQuickSubmitVersion(r.workingVersion)) return r.workingVersion;
    const versions = Array.isArray(r.versions) ? r.versions : [];
    const found = versions.find((v) => canQuickSubmitVersion(v));
    if (found) return found;
    return canQuickSubmitVersion(r) ? r : null;
  }

  function syncDetailHeaderSubmitBtn(d) {
    const btn = byId('btnDetailSubmitReview');
    if (!btn) return;
    btn.hidden = !canQuickSubmitVersion(d);
    btn.disabled = false;
  }

  async function handleQuickSubmitReview(versionObj, triggerBtn) {
    if (!versionObj || !versionObj.versionId || !canQuickSubmitVersion(versionObj)) return;
    const ok = await askConfirm({
      title: 'Xác nhận gửi kiểm duyệt',
      message: 'Bạn có chắc chắn muốn gửi tài liệu này để kiểm duyệt không?',
    });
    if (!ok) return;
    if (triggerBtn) triggerBtn.disabled = true;
    const wasRejected = versionObj.editorialStatus === 'rejected';
    try {
      const res = await api(`/api/admin/content/${versionObj.versionId}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          reason: 'Gửi kiểm duyệt từ giao diện quản lý tài liệu',
          skipAutoCheck: true,
        }),
      });
      if (state.detailData && String(state.detailData.versionId) === String(versionObj.versionId)) {
        if (wasRejected) {
          clearAndCloseDetailPanel();
        } else {
          state.detailData.editorialStatus = 'review';
          const metaBadges = byId('detailMetaBadges');
          if (metaBadges) {
            metaBadges.replaceChildren(
              el('span', state.detailData.domainCode, 'badge ' + state.detailData.domainCode),
              el('span', docStatusLabel('review', state.detailData.withdrawnAt), 'badge ' + docStatusClass('review', state.detailData.withdrawnAt)),
              el('span', `v${state.detailData.versionNo}`, 'badge badge-info'),
            );
          }
          renderWorkflow(state.detailData);
          syncDetailHeaderSubmitBtn(state.detailData);
        }
      }
      if (state.section === 'knowledge') await loadKnowledge();
      else if (state.section === 'workflow') await loadWorkflowQueue();
      void refreshNavCounts();
      if (res?.undoToken) showSubmitUndoViewportToast(versionObj.versionId, res);
      else showViewportToast('Đã gửi kiểm duyệt thành công.', '', 5000);
    } catch (err) {
      if (triggerBtn) triggerBtn.disabled = false;
      showViewportToast('Không thể gửi kiểm duyệt.', err.message || String(err), 7000);
    }
  }

  function refreshBatchBar() {
    const bar = byId('kmBatchBar');
    if (!bar) return;
    bar.hidden = selectedKmIds.size === 0;
    byId('kmBatchCount').textContent = `Đã chọn ${selectedKmIds.size} mục`;
    const btnSubmitBatch = byId('kmBatchSubmitDrafts');
    if (btnSubmitBatch) {
      btnSubmitBatch.hidden = !hasAnyRole('editor', 'admin');
    }
  }

  async function handleTrashItem(r) {
    const live = r.publishedVersion ? ' Bài ĐANG CÔNG BỐ sẽ biến khỏi web và trợ lý ngay.' : '';
    const form = await askForm({
      title: `Xóa bài ${r.businessCode}`,
      message: `"${r.title || ''}" sẽ được đưa vào Thùng rác (mọi phiên bản).${live} Khôi phục được trong 7 ngày; sau đó bài bị XÓA VĨNH VIỄN, không lấy lại được.`,
      fields: [{ name: 'reason', label: 'Lý do xóa', kind: 'textarea', minLength: 10 }],
      okText: 'Xóa bài',
    });
    if (!form) return;
    try {
      await api(`/api/admin/trash/${r.versionId}`, { method: 'POST', body: JSON.stringify({ reason: form.reason }) });
      if (byId('detailPanel')) byId('detailPanel').hidden = true;
      await loadKnowledge();
      showAlert(`Đã đưa ${r.businessCode} vào Thùng rác. Sau 7 ngày sẽ bị xóa vĩnh viễn.`, 'ok');
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  async function loadTrash() {
    const tbody = byId('trashItems');
    const row = (text) => {
      const tr = el('tr');
      const td = el('td', text);
      td.colSpan = 5;
      tr.append(td);
      tbody.replaceChildren(tr);
    };
    row('Đang tải...');
    try {
      const { items = [] } = await api('/api/admin/trash');
      if (!items.length) { row('Thùng rác đang trống.'); return; }
      tbody.replaceChildren(...items.map((x) => {
        const tr = el('tr');
        const tdDom = el('td');
        tdDom.append(el('span', x.domainCode, 'badge ' + x.domainCode));
        const tdTitle = el('td');
        tdTitle.append(el('strong', x.businessCode), el('div', x.title || '', 'doc-title-clamp'));
        const left = Math.ceil(7 - (Date.now() - new Date(x.deletedAt).getTime()) / 86400000);
        const btn = el('button', 'Khôi phục', 'primary btn-compact');
        btn.type = 'button';
        btn.onclick = async () => {
          btn.disabled = true;
          try {
            await api(`/api/admin/trash/${x.versionId}/restore`, { method: 'POST', body: '{}' });
            await loadTrash();
            void refreshNavCounts();
            showAlert(`Đã khôi phục ${x.businessCode}.`, 'ok');
          } catch (err) {
            btn.disabled = false;
            showAlert(err.message, 'error');
          }
        };
        const tdAct = el('td');
        tdAct.append(btn);
        tr.append(tdDom, tdTitle, el('td', fmtVnDateTime(x.deletedAt), 'cell-nowrap'),
          el('td', left > 0 ? `${left} ngày` : 'Chờ xóa', 'cell-nowrap'), tdAct);
        return tr;
      }));
    } catch (err) {
      row(err.message);
    }
  }

  async function loadKnowledge() {
    const tbody = byId('items');
    const totalBox = byId('total');
    void refreshNavCounts();
    tbody.replaceChildren();
    selectedKmIds.clear();
    refreshBatchBar();
    const selAll = byId('kmSelectAll');
    if (selAll) selAll.checked = false;

    const form = byId('filters');
    const fd = new FormData(form);
    const qs = new URLSearchParams({
      domain: state.kmDomain,
      status: String(fd.get('status') || ''),
      reviewTrack: String(fd.get('reviewTrack') || ''),
      sort: String(fd.get('sort') || ''),
      q: String(fd.get('q') || ''),
      page: String(state.kmPage),
      grouped: '1',
    });

    try {
      const data = await api('/api/admin/content?' + qs.toString());
      const rows = data.items || [];
      state.kmCurrentRows = rows;
      totalBox.hidden = false;
      totalBox.textContent = `Tìm thấy ${data.total ?? rows.length} tài liệu gốc (Trang ${state.kmPage}).`;
      byId('pageInfo').textContent = `Trang ${state.kmPage}`;
      byId('previous').disabled = state.kmPage <= 1;
      byId('next').disabled = rows.length < 20;

      if (!rows.length) {
        const tr = el('tr');
        const td = el('td', 'Không có nội dung phù hợp bộ lọc.');
        td.colSpan = 8;
        tr.append(td);
        tbody.append(tr);
        return;
      }

      for (const r of rows) {
        const tr = el('tr');
        const tdCb = el('td');
        const cb = el('input');
        cb.type = 'checkbox';
        cb.dataset.vid = String(r.versionId);
        const rowDraftVer = findDraftVersionForRow(r);
        if (rowDraftVer) cb.dataset.draftVid = String(rowDraftVer.versionId);
        cb.setAttribute('aria-label', `Chọn tài liệu ${r.businessCode}`);
        cb.onchange = () => {
          if (cb.checked) selectedKmIds.add(r.versionId);
          else selectedKmIds.delete(r.versionId);
          refreshBatchBar();
        };
        tdCb.append(cb);

        const domBadge = el('span', r.domainCode, 'badge ' + r.domainCode);
        const tdTitle = el('td');
        const titleDiv = el('div', r.title || '', 'doc-title-clamp');
        if (r.title) titleDiv.setAttribute('title', r.title);
        tdTitle.append(el('strong', r.businessCode), titleDiv);

        const tdSt = el('td', undefined, 'cell-nowrap');
        const stStack = el('div', undefined, 'ver-stack-badges');
        if (r.publishedVersion) {
          stStack.append(el('span', `Đã công bố (v${r.publishedVersion.versionNo})`, 'badge published'));
        }
        if (r.workingVersion) {
          stStack.append(
            el(
              'span',
              `${docStatusLabel(r.workingVersion.editorialStatus, r.workingVersion.withdrawnAt, r.workingVersion.reviewTrack)} (v${r.workingVersion.versionNo})`,
              'badge ' + docStatusClass(r.workingVersion.editorialStatus, r.workingVersion.withdrawnAt),
            ),
          );
        }
        if (!r.publishedVersion && !r.workingVersion) {
          stStack.append(el('span', docStatusLabel(r.editorialStatus, r.withdrawnAt, r.reviewTrack), 'badge ' + docStatusClass(r.editorialStatus, r.withdrawnAt)));
        }
        tdSt.append(stStack);

        const tdTrack = el('td', `${trackLabel(r.reviewTrack)} · ${t('Rủi ro', 'Risk')}: ${riskLabel(r.riskLevel)}`, 'cell-nowrap');

        const tdVer = el('td', undefined, 'cell-nowrap');
        const versions = Array.isArray(r.versions) ? r.versions : [];
        let subRow = null;
        if (versions.length > 1) {
          const btnExpand = el('button', `▸ ${versions.length} pb`, 'ver-toggle-btn');
          btnExpand.type = 'button';
          btnExpand.onclick = () => {
            if (!subRow) return;
            subRow.hidden = !subRow.hidden;
            btnExpand.textContent = `${subRow.hidden ? '▸' : '▾'} ${versions.length} pb`;
          };
          tdVer.append(btnExpand);
        } else {
          tdVer.textContent = `#${r.versionId} (v${r.versionNo})`;
        }

        const tdAct = el('td', undefined, 'cell-nowrap');
        const btnView = el('button', t('Xem', 'View'), 'primary btn-compact');
        btnView.type = 'button';
        btnView.onclick = () => void openDetail(r.versionId, 'overview');
        tdAct.append(btnView);
        if (state.user?.canManageUsers === true) {
          const btnTrash = el('button', '🗑 Xóa bài', 'danger btn-compact');
          btnTrash.type = 'button';
          btnTrash.onclick = () => void handleTrashItem(r);
          // Xếp dưới nút Xem: đặt cạnh nhau thì bị đẩy khỏi mép bảng trên màn hình hẹp.
          btnTrash.style.cssText = 'display:block;margin-top:6px';
          tdAct.append(btnTrash);
        }

        const tdDom = el('td');
        tdDom.append(domBadge);

        const tdEdited = el('td', fmtVnDateTime(r.lastEditedAt), 'cell-nowrap');
        tdEdited.setAttribute('data-edited-item', String(r.itemId || ''));
        tdEdited.style.fontVariantNumeric = 'tabular-nums';

        tr.append(tdCb, tdVer, tdDom, tdTitle, tdSt, tdTrack, tdEdited, tdAct);
        tbody.append(tr);

        if (versions.length > 1) {
          subRow = el('tr', undefined, 'ver-subrow');
          subRow.hidden = true;
          const subTd = el('td');
          subTd.colSpan = 8;
          const subList = el('div', undefined, 'ver-sublist');
          for (const v of versions) {
            const vItem = el('div', undefined, 'ver-subitem');
            const left = el('div', undefined, 'ver-subitem-left');
            left.append(
              el('strong', `v${v.versionNo} (#${v.versionId})`),
              el('span', docStatusLabel(v.editorialStatus, v.withdrawnAt, v.reviewTrack), 'badge ' + docStatusClass(v.editorialStatus, v.withdrawnAt)),
              el('span', v.title || '', 'muted'),
              el('span', `Sửa: ${fmtVnDateTime(v.lastEditedAt)}`, 'muted'),
            );
            const right = el('div', undefined, 'inline-actions');
            const bView = el('button', 'Xem', 'btn-compact');
            bView.type = 'button';
            bView.onclick = () => void openDetail(v.versionId, 'overview');
            if (canQuickSubmitVersion(v)) {
              const bSubmit = el('button', 'Gửi kiểm duyệt', 'btn-compact btn-submit-review');
              bSubmit.type = 'button';
              bSubmit.onclick = () => void handleQuickSubmitReview(v, bSubmit);
              right.append(bView, bSubmit);
            } else {
              const bEdit = el('button', 'Chỉnh sửa', 'btn-compact');
              bEdit.type = 'button';
              bEdit.onclick = async () => {
                await openDetail(v.versionId, 'overview');
                void handleStartEdit(state.detailData);
              };
              right.append(bView, bEdit);
            }
            if ((v.editorialStatus === 'draft' || v.editorialStatus === 'rejected') && !v.publishedAt) {
              const bDel = el('button', '🗑 Xóa bản nháp', 'btn-compact btn-delete-draft');
              bDel.type = 'button';
              bDel.onclick = async () => {
                await handleDeleteDraft(v.versionId, r.businessCode, r.publishedVersion?.versionId || null);
              };
              right.append(bDel);
            }
            vItem.append(left, right);
            subList.append(vItem);
          }
          subTd.append(subList);
          subRow.append(subTd);
          tbody.append(subRow);
        }
      }
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  // 3. TIẾP NHẬN & NGUỒN
  function updateIntakeDomainFields() {
    const dom = byId('intakeDomain').value;
    for (const node of document.querySelectorAll('#intakeForm [data-for]')) {
      const allowed = node.getAttribute('data-for').split(/\s+/);
      const show = allowed.includes(dom);
      node.hidden = !show;
      for (const inp of node.querySelectorAll('input, select, textarea')) {
        if (!show) inp.removeAttribute('required');
      }
    }
    if (state.intakeOptions) {
      const catSel = byId('intakeCategory');
      catSel.replaceChildren();
      const cats = (state.intakeOptions.categories || []).filter((c) => c.domainCode === dom);
      for (const c of cats) {
        const opt = el('option', c.name);
        opt.value = c.id;
        catSel.append(opt);
      }
    }
    renderIntakeStructure();
  }

  async function ensureIntakeOptions() {
    if (!state.intakeOptions) {
      try {
        state.intakeOptions = await api('/api/admin/intake-options');
      } catch (err) {
        showAlert(err.message, 'error');
      }
    }
    return state.intakeOptions;
  }

  // Nút thêm cơ quan còn thiếu, đặt cạnh ô chọn để không phải rời form đang nhập. Chỉ Quản trị cao nhất thấy.
  function orgAddButton(select, receiving) {
    if (!canManageUsers()) return null;
    const btn = el('button', '+ Thêm cơ quan còn thiếu');
    btn.type = 'button';
    btn.onclick = async () => {
      const fields = [
        { name: 'name', label: 'Tên đầy đủ của cơ quan', minLength: 5 },
        { name: 'organizationType', kind: 'select', label: 'Loại', options: [
          { value: 'government_agency', label: 'Cơ quan nhà nước' },
          { value: 'local_government', label: 'Cơ quan chính quyền địa phương' },
          { value: 'ministry', label: 'Bộ, cơ quan ngang bộ' },
          { value: 'service_provider', label: 'Đơn vị dịch vụ' },
        ] },
      ];
      if (!receiving) fields.push({ name: 'receiving', kind: 'checkbox', label: 'Người dân có thể nộp hồ sơ tại đây' });
      const v = await askForm({ title: 'Thêm cơ quan', message: 'Chép đúng tên theo văn bản chính thức. Thêm xong là lưu vào danh mục chung.', fields, okText: 'Thêm' });
      if (!v) return;
      try {
        const org = await api('/api/admin/organizations', { method: 'POST', body: JSON.stringify({ ...v, receiving: receiving || v.receiving === true }) });
        state.intakeOptions?.organizations?.push(org);
        for (const target of new Set([select, byId('intakeOrg'), ...document.querySelectorAll('datalist[id^="gdsOrg"]')])) {
          if (!target) continue;
          const opt = el('option', org.name);
          opt.value = target.tagName === 'DATALIST' ? org.name : org.id;
          target.append(opt);
        }
        select.value = String(org.id);
        select.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (err) {
        showAlert(err.message, 'error');
      }
    };
    return btn;
  }

  // Ô nhập dữ liệu có cấu trúc mà CSDL bắt buộc trước khi duyệt. Dùng cho cả form tiếp nhận và trang sửa.
  function appendStructureFields(container, domainCode, values) {
    const opts = state.intakeOptions || {};
    const box = el('fieldset', undefined, 'span-full form-grid structure-box');
    box.append(el('legend', 'Thông tin bắt buộc để duyệt'));
    const mkSel = (label, name, items, selected) => {
      const lb = el('label', label);
      const sel = document.createElement('select');
      sel.name = name;
      sel.setAttribute('data-field', name);
      for (const it of items) {
        const o = el('option', it.label);
        o.value = String(it.value);
        if (String(it.value) === String(selected ?? '')) o.selected = true;
        if (window.gdsAppendOption) window.gdsAppendOption(sel, o, it.group);
        else sel.append(o);
      }
      lb.append(sel);
      return { lb, sel };
    };
    const mkText = (label, name, val, rows, ph) => {
      const lb = el('label', label, rows ? 'span-full' : '');
      const inp = document.createElement(rows ? 'textarea' : 'input');
      if (rows) inp.rows = rows;
      inp.name = name;
      inp.value = val ?? '';
      if (ph) inp.placeholder = ph;
      inp.setAttribute('data-field', name);
      lb.append(inp);
      return lb;
    };
    const scope = mkSel('Phạm vi áp dụng *', 'scopeKind', [
      { value: 'nationwide', label: 'Toàn quốc' },
      { value: 'unit', label: 'Một địa phương' },
    ], values.scopeKind || 'nationwide');
    const units = [{ value: '', label: '-- Chọn tỉnh/thành --' }].concat(
      (opts.adminUnits || []).map((u) => ({ value: u.id, label: u.name })),
    );
    const unit = mkSel('Địa phương (nếu chọn "Một địa phương")', 'adminUnitId', units, values.adminUnitId);
    const syncUnit = () => { unit.lb.hidden = scope.sel.value !== 'unit'; };
    scope.sel.addEventListener('change', syncUnit);
    syncUnit();
    box.append(scope.lb, unit.lb);

    if (domainCode === 'ADMIN') {
      box.append(mkText('Các bước thực hiện * (mỗi dòng một bước; có thể viết "Tên bước: hướng dẫn")', 'steps', values.steps, 4,
        'Chuẩn bị hồ sơ: ...\nNộp hồ sơ: ...\nNhận kết quả: ...'));
      const orgs = [{ value: '', label: '-- Chọn cơ quan tiếp nhận --' }].concat(
        window.gdsReceivingOrgs(opts.organizations || [], values.officeOrganizationId)
          .map((o) => ({ value: o.id, label: o.name, group: o.group })),
      );
      const receiving = mkSel('Cơ quan tiếp nhận hồ sơ', 'officeOrganizationId', orgs, values.officeOrganizationId).lb;
      const addOrg = orgAddButton(receiving.querySelector('select'), true);
      if (addOrg) receiving.append(addOrg);
      box.append(
        receiving,
        mkSel('Cách nộp', 'submissionChannel', [
          { value: 'truc_tiep', label: 'Trực tiếp' },
          { value: 'online', label: 'Trực tuyến' },
          { value: 'buu_chinh', label: 'Bưu chính' },
          { value: 'nhieu_cach', label: 'Nhiều cách' },
        ], values.submissionChannel || 'truc_tiep').lb,
        mkText('Hướng dẫn nộp', 'officeInstructions', values.officeInstructions, 0, 'VD: Nộp tại bộ phận Một cửa UBND cấp xã'),
        mkText('Giấy tờ cần chuẩn bị (mỗi dòng một giấy tờ: Tên giấy tờ | số bản chính | số bản sao | trường hợp áp dụng; ghi "(nếu có)" nếu không bắt buộc)',
          'requirements', values.requirements, 4,
          'Tờ khai thay đổi thông tin cư trú (mẫu CT01) | 1 | 0 | Mọi trường hợp\nGiấy tờ chứng minh chỗ ở hợp pháp | 0 | 1 | Chỗ ở thuộc sở hữu của mình\nVăn bản đồng ý của chủ hộ | 1 | 0 | Đăng ký vào nhà người khác'),
        mkText('Lệ phí (mỗi dòng một mức: Mô tả | số tiền đồng; không thu thì ghi "Miễn lệ phí")', 'fees', values.fees, 2,
          'Nộp hồ sơ trực tiếp | 20.000\nNộp trực tuyến | 10.000'),
        el('p', 'Chép nguyên văn từ Cổng Dịch vụ công. Hai ô này không bắt buộc để duyệt, nhưng thiếu thì trợ lý không trả lời được câu hỏi "cần giấy tờ gì", "phí bao nhiêu".', 'span-full muted'),
      );
    } else if (domainCode === 'LEGAL') {
      box.append(mkText('Điều kiện hưởng * (mỗi dòng một điều kiện)', 'conditions', values.conditions, 3,
        'Đã đóng bảo hiểm thất nghiệp đủ 12 tháng trong 24 tháng\nĐã nộp hồ sơ trong 03 tháng kể từ ngày nghỉ việc'));
    } else if (domainCode === 'SCAM') {
      box.append(mkText('Dấu hiệu nhận biết * (mỗi dòng một dấu hiệu)', 'indicators', values.indicators, 3,
        'Gọi điện xưng công an, yêu cầu cài ứng dụng\nĐòi mã OTP hoặc chuyển tiền "xác minh"'));
    }
    container.append(box);
    return box;
  }

  // Đọc ngược condition_note do máy chủ ghi (src/admin/procedure-docs.ts) thành một dòng của ô "Giấy tờ cần chuẩn bị".
  function requirementLine(x) {
    const note = String(x.conditionNote || '');
    const m = note.match(/^(?:Áp dụng: ([\s\S]*?)\. )?Bản chính: (\d+); bản sao: (\d+)\.$/);
    const parts = m ? [x.documentName, m[2], m[3], m[1] || ''] : [x.documentName, String(x.quantity || 1), '0', note];
    while (parts.length > 1 && !parts[parts.length - 1]) parts.pop();
    return parts.join(' | ');
  }

  function renderIntakeStructure() {
    const holder = byId('intakeStructure');
    if (!holder) return;
    holder.replaceChildren();
    appendStructureFields(holder, byId('intakeDomain').value, { scopeKind: 'nationwide' });
  }

  async function initIntake() {
    await ensureIntakeOptions();
    const opts = state.intakeOptions;
    const orgSel = byId('intakeOrg');
    if (opts && !orgSel.options.length) {
      for (const o of opts.organizations || []) {
        const opt = el('option', o.name);
        opt.value = o.id;
        orgSel.append(opt);
      }
      const addOrg = orgAddButton(orgSel, false);
      if (addOrg) orgSel.parentElement.append(addOrg);
      const docSel = byId('intakeTargetDoc');
      docSel.replaceChildren(el('option', '-- Chọn văn bản bị ảnh hưởng --'));
      for (const d of opts.documents || []) {
        const opt = el('option', `${d.documentNumber} — ${d.title}`);
        opt.value = d.id;
        docSel.append(opt);
      }
    }
    updateIntakeDomainFields();
  }

  async function loadRssEntries() {
    const sum = byId('rssSummary');
    const tbody = byId('rssBody');
    sum.replaceChildren();
    tbody.replaceChildren();
    try {
      const [ov, ent] = await Promise.all([
        api('/api/admin/official-feed/overview'),
        api('/api/admin/official-feed/entries?size=30'),
      ]);
      for (const s of ov.sources || []) {
        const card = el('div', undefined, 'stat-card');
        card.append(el('div', s.sourceName || s.sourceKey, 'label'), el('div', s.entryCount ?? 0, 'value'), el('div', 'Bản ghi đã đồng bộ', 'sub'));
        sum.append(card);
      }
      for (const e of ent.items || []) {
        const tr = el('tr');
        const link = el('a', e.title);
        link.href = e.url || '#';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const tdTitle = el('td');
        tdTitle.append(link);
        tr.append(el('td', e.sourceKey || e.sourceName), tdTitle, el('td', fmtShortDate(e.publishedAt)), el('td', e.reviewStatus || 'pending'));
        tbody.append(tr);
      }
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  // 4. KIỂM DUYỆT & CÔNG BỐ
  let wfReqSeq = 0;

  const DOMAIN_LABEL_VI = {
    LEGAL: 'Văn bản pháp luật',
    ADMIN: 'Thủ tục hành chính',
    SCAM: 'Cảnh báo lừa đảo',
  };
  const domainLabelVi = (code) => DOMAIN_LABEL_VI[String(code || '').toUpperCase()] || String(code || '—');

  const HISTORY_ACTION_LABEL = {
    approve: 'Đã phê duyệt / xác minh đạt',
    publish: 'Đã công bố',
    reject: 'Đã trả lại chỉnh sửa',
    classify: 'Chuyển luồng / yêu cầu xác minh',
    withdraw: 'Đã gỡ công bố',
    revise: 'Hoàn tác / điều chỉnh',
  };

  function isPurePublisher() {
    return hasAnyRole('publisher') && !hasAnyRole('reviewer', 'editor', 'admin');
  }

  function getVisibleWfTabs() {
    const isPub = hasAnyRole('publisher');
    const isRev = hasAnyRole('reviewer');
    const isEd = hasAnyRole('editor');
    const isAdm = hasAnyRole('admin');
    if (isPub && !isRev && !isEd && !isAdm) {
      return ['cho_phe_duyet', 'da_phe_duyet', 'published', 'de_xuat_go', 'lich_su'];
    }
    if (isRev && !isPub && !isEd && !isAdm) {
      return ['cho_xac_minh', 'published', 'rejected', 'de_xuat_go'];
    }
    if (isEd && !isPub && !isRev && !isAdm) {
      return ['draft', 'dang_xu_ly', 'rejected', 'published', 'withdrawn'];
    }
    return ['cho_xac_minh', 'cho_phe_duyet', 'da_phe_duyet', 'draft', 'dang_xu_ly', 'rejected', 'published', 'withdrawn', 'de_xuat_go'];
  }

  function renderPublisherQueueStats() {
    // Đã tinh giản giao diện Người phê duyệt: ẩn hoàn toàn 3 ô thống kê phía trên thanh tab.
    const box = byId('wfStats');
    if (!box) return;
    box.hidden = true;
    box.replaceChildren();
  }

  async function refreshNavCounts() {
    try {
      const c = await api('/api/admin/content/nav-counts');
      if (!c) return;
      const setNavLabel = (sec, label, count) => {
        const btn = document.querySelector(`#sidebarNav .nav-item[data-section="${sec}"]`);
        const lb = btn?.querySelector('.nav-label');
        if (lb && typeof count === 'number') lb.textContent = `${label} (${count})`;
      };
      const isRev = hasAnyRole('reviewer');
      const isPub = hasAnyRole('publisher');
      const isAdm = hasAnyRole('admin');
      // Cấp 1: Sidebar Tri thức & Nghiệp vụ (định dạng Tên (n), thay badge vàng; Tiếp nhận không hiện số lượng)
      setNavLabel('knowledge', t('Quản lý kho tri thức', 'Knowledge Management'), c.knowledge?.total ?? 0);
      const intakeBtn = document.querySelector('#sidebarNav .nav-item[data-section="intake"] .nav-label');
      if (intakeBtn) intakeBtn.textContent = t('Tiếp nhận & nguồn tài liệu', 'Intake & Sources');
      const wfCount = (isRev && !isPub && !isAdm)
        ? (c.review?.choKiemDuyet ?? 0)
        : (isPub && !isRev && !isAdm)
          ? (c.publisher?.sidebarPending ?? 0)
          : (c.adminWorkflowPending ?? 0);
      setNavLabel('workflow', workflowMenuLabel(), wfCount);
      setNavLabel('validity', t('Hậu kiểm & Quản lý vòng đời', 'Post-Review & Lifecycle'), c.validityPending ?? 0);
      const bw = byId('badgeWorkflow');
      if (bw) bw.hidden = true;
      const bv = byId('badgeValidity');
      if (bv) bv.hidden = true;

      // Cấp 2: Tab trong Quản lý kho tri thức
      const setKmTab = (domain, label, count) => {
        const b = document.querySelector(`#kmDomainTabs .tab-btn[data-domain="${domain}"]`);
        if (b && typeof count === 'number') b.textContent = `${label} (${count})`;
      };
      setKmTab('', t('Tất cả nội dung', 'All Content'), c.knowledge?.total ?? 0);
      setKmTab('LEGAL', t('Pháp luật & quyền lợi', 'Law & Benefits'), c.knowledge?.LEGAL ?? 0);
      setKmTab('ADMIN', t('Thủ tục hành chính', 'Procedures'), c.knowledge?.ADMIN ?? 0);
      setKmTab('SCAM', t('Cảnh báo lừa đảo', 'Scam Alerts'), c.knowledge?.SCAM ?? 0);

      // Cấp 2: Tab trong Kiểm duyệt / Phê duyệt & công bố / Biên tập / Admin
      const setWfTab = (wfCode, label, count) => {
        const b = document.querySelector(`#wfStatusTabs .tab-btn[data-wf="${wfCode}"]`);
        if (b && typeof count === 'number') b.textContent = `${label} (${count})`;
      };
      setWfTab('cho_xac_minh', t('Chờ kiểm duyệt', 'Awaiting review'), c.review?.choKiemDuyet ?? 0);
      setWfTab('cho_phe_duyet', t('Chờ phê duyệt', 'Awaiting approval'), c.publisher?.choPheDuyet ?? 0);
      setWfTab('da_phe_duyet', t('Đã phê duyệt', 'Approved'), c.publisher?.daPheDuyet ?? 0);
      setWfTab('draft', t('Bản nháp', 'Draft'), c.statuses?.draft ?? 0);
      setWfTab('dang_xu_ly', t('Đang xử lý', 'In Progress'), c.statuses?.dangXuLy ?? 0);
      setWfTab('rejected', t('Cần chỉnh sửa', 'Needs Revision'), c.statuses?.rejected ?? 0);
      setWfTab('published', t('Đã công bố', 'Published'), c.publisher?.daCongBo ?? 0);
      setWfTab('withdrawn', t('Đã gỡ công bố', 'Withdrawn'), c.statuses?.daGoCongBo ?? 0);
      setWfTab('de_xuat_go', t('Đề xuất gỡ công bố', 'Withdrawal proposals'), c.publisher?.deXuatGo ?? 0);
      const histBtn = byId('wfTabHistory');
      if (histBtn) histBtn.textContent = t('Lịch sử xử lý', 'Processing History');
    } catch (err) {
      console.warn('Không tải được số lượng nav-counts:', err);
      // Nếu lỗi tải số liệu, giữ nguyên nhãn cơ bản (không báo sai thành (0)).
    }
  }

  async function refreshPublisherTabCounts() {
    await refreshNavCounts();
  }

  async function loadPublisherHistory(seq, tbody) {
    const form = byId('wfHistoryFilter');
    const fd = form ? new FormData(form) : new FormData();
    const qs = new URLSearchParams();
    for (const k of ['q', 'action', 'from', 'to']) {
      const v = String(fd.get(k) || '').trim();
      if (v) qs.set(k, v);
    }
    const theadRow = tbody.parentElement?.querySelector('thead tr');
    if (theadRow) {
      theadRow.replaceChildren(
        el('th', 'Phiên bản'),
        el('th', 'Loại tài liệu'),
        el('th', 'Mã / Tên tài liệu'),
        el('th', 'Kết quả xử lý / Lý do'),
        el('th', 'Người thực hiện / Thời gian'),
        el('th', 'Trạng thái hiện tại'),
        el('th', 'Thao tác'),
      );
    }
    const data = await api('/api/admin/content/publisher-history?' + qs.toString());
    if (seq !== wfReqSeq) return;
    tbody.replaceChildren();
    const rows = data.items || [];
    if (!rows.length) {
      const tr = el('tr');
      const td = el('td', 'Chưa có lịch sử xử lý phù hợp.');
      td.colSpan = 7;
      tr.append(td);
      tbody.append(tr);
      return;
    }
    for (const r of rows) {
      const tr = el('tr');
      const tdTitle = el('td');
      const ts = el('div', `${r.businessCode} — ${r.title}`, 'doc-title-clamp');
      ts.title = `${r.businessCode} — ${r.title}`;
      tdTitle.append(ts);
      const tdRes = el('td');
      tdRes.append(el('strong', HISTORY_ACTION_LABEL[r.action] || r.action));
      if (r.reasonNote) tdRes.append(el('div', r.reasonNote, 'sub doc-title-clamp'));
      const tdActor = el('td');
      tdActor.append(el('div', r.actorName || (r.actorId ? `ID ${r.actorId}` : '—')), el('div', fmtVnDateTime(r.occurredAt), 'sub'));
      const curSt = r.currentWithdrawnAt ? 'Đã gỡ công bố' : statusLabel(r.currentStatus);
      const btn = el('button', 'Xem chi tiết', 'btn-compact');
      btn.type = 'button';
      btn.onclick = () => void openDetail(r.versionId, 'overview');
      const tdAct = el('td', undefined, 'cell-nowrap');
      tdAct.append(btn);
      tr.append(
        el('td', `#${r.versionId} (v${r.versionNo})`, 'cell-nowrap'),
        el('td', domainLabelVi(r.domainCode), 'cell-nowrap'),
        tdTitle,
        tdRes,
        tdActor,
        el('td', curSt, 'cell-nowrap'),
        tdAct,
      );
      tbody.append(tr);
    }
  }

  async function loadWorkflowQueue() {
    const seq = ++wfReqSeq;
    const tbody = byId('wfBody');
    tbody.replaceChildren();
    renderPublisherQueueStats();
    const isPub = hasAnyRole('publisher');
    const isRev = hasAnyRole('reviewer');
    const isEd = hasAnyRole('editor');
    const allowedTabs = getVisibleWfTabs();
    const heading = byId('wfHeading');
    if (heading) {
      heading.textContent = isPub && !isRev ? 'Phê duyệt & công bố'
        : isRev && !isPub ? 'Kiểm duyệt & xác minh'
        : isEd && !isPub && !isRev ? 'Biên tập & theo dõi quy trình'
        : 'Phê duyệt & công bố (Giám sát quy trình 5 bước)';
    }
    if (!state.wfStatus || !allowedTabs.includes(state.wfStatus)) {
      state.wfStatus = isPub ? 'cho_phe_duyet' : isRev ? 'cho_xac_minh' : 'draft';
    }
    const canDecideWithdraw = hasAnyRole('publisher', 'admin', 'reviewer');
    const wpTab = byId('wfTabWithdrawProposals');
    if (wpTab) wpTab.hidden = !canDecideWithdraw || !allowedTabs.includes('de_xuat_go');
    for (const b of document.querySelectorAll('#wfStatusTabs .tab-btn')) {
      const code = b.dataset.wf;
      b.hidden = !allowedTabs.includes(code);
      b.classList.toggle('active', code === state.wfStatus);
    }
    // Chỉ hiển thị bộ lọc luồng tại tab "Chờ phê duyệt"; bộ lọc lịch sử chỉ hiện tại "Lịch sử xử lý".
    const trackFilter = byId('wfTrackFilter');
    if (trackFilter) {
      const showTrack = isPurePublisher()
        ? state.wfStatus === 'cho_phe_duyet'
        : state.wfStatus !== 'de_xuat_go' && state.wfStatus !== 'lich_su';
      trackFilter.hidden = !showTrack;
      if (!showTrack) {
        state.wfTrack = '';
        for (const tb of trackFilter.querySelectorAll('.tab-btn')) {
          tb.classList.toggle('active', !tb.dataset.track);
        }
      }
    }
    const histFilter = byId('wfHistoryFilter');
    if (histFilter) histFilter.hidden = state.wfStatus !== 'lich_su';
    void refreshPublisherTabCounts();
    if (state.wfStatus === 'lich_su') {
      try {
        await loadPublisherHistory(seq, tbody);
      } catch (err) {
        if (seq !== wfReqSeq) return;
        showAlert(err.message, 'error');
      }
      return;
    }
    const showWfBulk = canBulkPublishCurrentTab();
    selectedWfIds.clear();
    wfCurrentRows = [];
    refreshWfBatchBar();
    const theadRow = tbody.parentElement?.querySelector('thead tr');
    if (theadRow) {
      const cols = [];
      if (showWfBulk) {
        const thChk = el('th');
        const selAllCb = document.createElement('input');
        selAllCb.type = 'checkbox';
        selAllCb.id = 'wfSelectAll';
        selAllCb.setAttribute('aria-label', 'Chọn tất cả tài liệu');
        selAllCb.onchange = () => {
          selectedWfIds.clear();
          if (selAllCb.checked) {
            for (const row of wfCurrentRows) selectedWfIds.add(Number(row.versionId));
          }
          for (const cb of tbody.querySelectorAll('input[data-wf-vid]')) {
            cb.checked = selAllCb.checked;
          }
          refreshWfBatchBar();
        };
        thChk.append(selAllCb);
        cols.push(thChk);
      }
      cols.push(
        el('th', 'Phiên bản'),
        el('th', 'Loại tài liệu'),
        el('th', 'Mã / Tên tài liệu'),
        el('th', 'Luồng & Mức độ rủi ro', 'col-track'),
        el('th', 'Chỉnh sửa lần cuối'),
        el('th', 'Trạng thái'),
        el('th', 'Thao tác'),
      );
      theadRow.replaceChildren(...cols);
    }
    if (state.wfStatus === 'de_xuat_go') {
      await loadWithdrawProposals(seq, tbody);
      return;
    }
    try {
      const qs = new URLSearchParams({ status: state.wfStatus });
      if (state.wfTrack) qs.set('reviewTrack', state.wfTrack);
      const data = await api('/api/admin/content?' + qs.toString());
      if (seq !== wfReqSeq) return;
      tbody.replaceChildren();
      const rows = data.items || [];
      wfCurrentRows = showWfBulk ? rows : [];
      refreshWfBatchBar();
      const hasUnroutedReview = state.wfStatus === 'cho_xac_minh'
        && rows.some((r) => !r.reviewTrack || !r.riskLevel);
      if (hasUnroutedReview && !state.autoSyncUnroutedDone) {
        state.autoSyncUnroutedDone = true;
        try {
          const syncRes = await api('/api/admin/content/sync-unrouted', { method: 'POST' });
          if (syncRes && syncRes.updated > 0) {
            showViewportToast(
              `Đã đồng bộ phân luồng ${syncRes.updated} tài liệu cũ.`,
              `Luồng nhanh: ${syncRes.fastTrack} · Cần xác minh: ${syncRes.verifyTrack}.`,
              6000,
            );
            void refreshNavCounts();
            await loadWorkflowQueue();
            return;
          }
        } catch (syncErr) {
          console.warn('Không thể tự đồng bộ phân luồng:', syncErr);
        }
      }
      if (!rows.length) {
        const tr = el('tr');
        const emptyMsg = state.wfStatus === 'rejected'
          ? 'Không có tài liệu cần chỉnh sửa.'
          : t('Không có tài liệu nào trong mục này.', 'No items in this queue.');
        const td = el('td', emptyMsg);
        td.colSpan = showWfBulk ? 8 : 7;
        tr.append(td);
        tbody.append(tr);
        return;
      }
      for (const r of rows) {
        const tr = el('tr');
        const isPendingPub = state.wfStatus === 'cho_phe_duyet';
        const isPendingRev = state.wfStatus === 'cho_xac_minh';
        const btnText = isPendingPub && isPub ? 'Mở phê duyệt'
          : isPendingRev && isRev ? 'Mở kiểm duyệt'
          : 'Xem chi tiết';
        const btn = el('button', btnText, (isPendingPub || isPendingRev) ? 'primary btn-compact' : 'btn-compact');
        btn.type = 'button';
        btn.onclick = () => void openDetail(r.versionId, 'overview');
        const tdAct = el('td', undefined, 'cell-nowrap');
        tdAct.append(btn);
        const effectiveTrack = r.reviewTrack || (r.editorialStatus === 'review' ? 'xac_minh' : '');
        const effectiveRiskText = r.riskLevel
          ? riskLabel(r.riskLevel)
          : (r.editorialStatus === 'review' ? 'Chưa xác định' : '');
        const trackBadge = el(
          'span',
          effectiveTrack ? trackLabel(effectiveTrack) : 'Chưa phân luồng',
          'badge ' + (effectiveTrack === 'nhanh' ? 'badge-info' : effectiveTrack === 'xac_minh' ? 'badge-warn' : ''),
        );
        const tdTrack = el('td', undefined, 'col-track');
        tdTrack.append(trackBadge);
        if (effectiveTrack) {
          tdTrack.append(el('span', ` · ${t('Rủi ro', 'Risk')}: ${effectiveRiskText}`, 'sub'));
        }
        const tdTitle = el('td');
        const titleSpan = el('div', `${r.businessCode} — ${r.title}`, 'doc-title-clamp');
        titleSpan.title = `${r.businessCode} — ${r.title}`;
        tdTitle.append(titleSpan);
        const stText = r.withdrawnAt ? 'Đã gỡ công bố'
          : r.editorialStatus === 'approved' && r.publisherApprovedAt ? 'Đã phê duyệt'
          : statusLabel(r.editorialStatus);
        if (showWfBulk) {
          const tdChk = el('td');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.dataset.wfVid = String(r.versionId);
          cb.setAttribute('aria-label', `Chọn ${r.businessCode}`);
          cb.checked = selectedWfIds.has(Number(r.versionId));
          cb.onchange = () => {
            if (cb.checked) selectedWfIds.add(Number(r.versionId));
            else selectedWfIds.delete(Number(r.versionId));
            refreshWfBatchBar();
          };
          tdChk.append(cb);
          tr.append(tdChk);
        }
        tr.append(
          el('td', `#${r.versionId} (v${r.versionNo})`, 'cell-nowrap'),
          el('td', domainLabelVi(r.domainCode), 'cell-nowrap'),
          tdTitle,
          tdTrack,
          el('td', fmtVnDateTime(r.lastEditedAt || r.createdAt), 'cell-nowrap'),
          el('td', stText, 'cell-nowrap'),
          tdAct,
        );
        tbody.append(tr);
      }
    } catch (err) {
      if (seq !== wfReqSeq) return;
      showAlert(err.message, 'error');
    }
  }

  const WITHDRAW_REASON_LABEL = {
    sai_noi_dung: 'Nội dung sai',
    het_hieu_luc: 'Văn bản hết hiệu lực',
    nguon_hong: 'Link nguồn hỏng',
    trung_lap: 'Trùng với bài khác',
    khac: 'Lý do khác',
  };

  // Hàng chờ đề xuất gỡ công bố của Người phê duyệt.
  async function loadWithdrawProposals(seq, tbody) {
    try {
      const data = await api('/api/admin/withdraw-proposals');
      if (seq !== wfReqSeq) return;
      tbody.replaceChildren();
      const rows = data.items || [];
      const hasUnroutedReview = state.wfStatus === 'cho_xac_minh'
        && rows.some((r) => !r.reviewTrack || !r.riskLevel);
      if (hasUnroutedReview && !state.autoSyncUnroutedDone) {
        state.autoSyncUnroutedDone = true;
        try {
          const syncRes = await api('/api/admin/content/sync-unrouted', { method: 'POST' });
          if (syncRes && syncRes.updated > 0) {
            showViewportToast(
              `Đã đồng bộ phân luồng ${syncRes.updated} tài liệu cũ.`,
              `Luồng nhanh: ${syncRes.fastTrack} · Cần xác minh: ${syncRes.verifyTrack}.`,
              6000,
            );
            void refreshNavCounts();
            await loadWorkflowQueue();
            return;
          }
        } catch (syncErr) {
          console.warn('Không thể tự đồng bộ phân luồng:', syncErr);
        }
      }
      if (!rows.length) {
        const tr = el('tr');
        const td = el('td', 'Không có đề xuất gỡ công bố nào đang chờ.');
        td.colSpan = 5;
        tr.append(td);
        tbody.append(tr);
        return;
      }
      for (const r of rows) {
        const tr = el('tr');
        const btn = el('button', 'Mở bài', 'primary btn-compact');
        btn.type = 'button';
        btn.onclick = () => void openDetail(r.versionId, 'overview');
        const tdAct = el('td', undefined, 'cell-nowrap');
        tdAct.append(btn);
        const tdWhy = el('td');
        tdWhy.append(
          el('span', WITHDRAW_REASON_LABEL[r.reasonKind] || r.reasonKind, 'badge badge-warn'),
          el('div', `${r.proposedByName || 'Không rõ'}: ${r.reasonNote}`, 'sub'),
        );
        tr.append(
          el('td', `#${r.versionId}`, 'cell-nowrap'),
          el('td', fmtDate(r.createdAt), 'cell-nowrap'),
          el('td', `${r.businessCode} — ${r.title}`),
          tdWhy,
          tdAct,
        );
        tbody.append(tr);
      }
    } catch (err) {
      if (seq !== wfReqSeq) return;
      showAlert(err.message, 'error');
    }
  }

  let undoTimerId = null;

  function stopUndoBanner() {
    if (undoTimerId) {
      clearInterval(undoTimerId);
      undoTimerId = null;
    }
    const slot = byId('detailUndoSlot');
    if (slot) {
      slot.hidden = true;
      slot.classList.remove('ok', 'err');
      slot.replaceChildren();
    }
    const banner = byId('undoBanner');
    if (banner) {
      banner.hidden = true;
      banner.replaceChildren();
    }
  }

  function showContextualUndoMessage(titleText, subText, kind = 'ok', actionBtn = null, autoHideMs = 7000) {
    stopUndoBanner();
    const slot = byId('detailUndoSlot');
    if (!slot) {
      showAlert(`${titleText} ${subText || ''}`.trim(), kind === 'err' ? 'error' : 'ok');
      return;
    }
    slot.classList.add(kind === 'err' ? 'err' : 'ok');
    const copy = el('div', undefined, 'undo-copy');
    copy.append(el('strong', titleText));
    if (subText) copy.append(el('span', subText));
    const actions = el('div', undefined, 'undo-actions');
    if (actionBtn) actions.append(actionBtn);
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = () => stopUndoBanner();
    actions.append(btnClose);
    slot.replaceChildren(copy, actions);
    slot.hidden = false;
    if (autoHideMs > 0) {
      const myTimer = setTimeout(() => {
        if (slot.classList.contains(kind === 'err' ? 'err' : 'ok')) {
          slot.hidden = true;
          slot.classList.remove('ok', 'err');
          slot.replaceChildren();
        }
      }, autoHideMs);
      undoTimerId = myTimer;
    }
  }

  function startUndoCountdown(versionId, label, withdrawRes) {
    stopUndoBanner();
    const slot = byId('detailUndoSlot');
    if (!slot || !withdrawRes?.undoToken) {
      showContextualUndoMessage(
        'Đã gỡ công bố tài liệu thành công.',
        'Tài liệu đã tạm ngừng hiển thị trên giao diện người dân.',
        'ok',
      );
      return;
    }
    const expiresMs = new Date(withdrawRes.undoExpiresAt).getTime();
    const copy = el('div', undefined, 'undo-copy');
    copy.append(
      el('strong', 'Đã gỡ công bố tài liệu thành công.'),
      el('span', 'Bạn có thể hoàn tác thao tác này trong vòng 30 giây.'),
    );
    const countBadge = el('span', '30s', 'undo-countdown');
    const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
    btnUndo.type = 'button';
    btnUndo.onclick = async () => {
      btnUndo.disabled = true;
      try {
        const res = await api(`/api/admin/content/${versionId}/undo-withdraw`, {
          method: 'POST',
          body: JSON.stringify({ undoToken: withdrawRes.undoToken }),
        });
        stopUndoBanner();
        if (state.selectedVersionId === versionId) {
          await openDetail(versionId, state.detailTab || 'overview', { preserveScroll: true });
        }
        void loadKnowledge();
        if (res?.preservedDraftVersionId) {
          const btnDraft = el('button', `Mở bản nháp #${res.preservedDraftVersionId}`, 'undo-btn');
          btnDraft.type = 'button';
          btnDraft.onclick = () => {
            stopUndoBanner();
            void openDetail(res.preservedDraftVersionId, 'content');
          };
          showContextualUndoMessage(
            'Đã hoàn tác gỡ công bố thành công.',
            `Phiên bản gốc #${versionId} (${label || ''}) đã được khôi phục. Nội dung bạn đã chỉnh sửa được bảo toàn dưới dạng bản nháp #${res.preservedDraftVersionId} (v${res.preservedDraftVersionNo}).`,
            'ok',
            btnDraft,
            12000,
          );
        } else {
          showContextualUndoMessage(
            'Đã hoàn tác gỡ công bố thành công.',
            `Tài liệu #${versionId} (${label || ''}) đã được khôi phục về trạng thái Đã công bố.`,
            'ok',
            null,
            6000,
          );
        }
      } catch (err) {
        stopUndoBanner();
        showContextualUndoMessage('Không thể hoàn tác', err.message, 'err', null, 8000);
      }
    };
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = () => stopUndoBanner();
    const actions = el('div', undefined, 'undo-actions');
    actions.append(countBadge, btnUndo, btnClose);
    slot.replaceChildren(copy, actions);
    slot.hidden = false;

    const tick = () => {
      const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      countBadge.textContent = `${rem}s`;
      if (rem <= 0) {
        stopUndoBanner();
      }
    };
    tick();
    undoTimerId = setInterval(tick, 500);
  }

  // Hộp thoại lựa chọn 2 phương án khi Admin nhấn Chỉnh sửa đối với tài liệu Đã công bố.
  function askPublishedEditChoice(d) {
    return new Promise((resolve) => {
      const back = el('div', undefined, 'modal-backdrop');
      back.setAttribute('role', 'dialog');
      back.setAttribute('aria-modal', 'true');
      const card = el('div', undefined, 'modal-card');
      card.append(
        el('h3', 'Chỉnh sửa tài liệu đã công bố'),
        el('p', `Tài liệu #${d.versionId} (${d.businessCode}) hiện đang hiển thị công khai trên giao diện người dân. Vui lòng chọn phương thức chỉnh sửa:`),
      );

      const list = el('div', undefined, 'edit-choice-list');

      const opt1 = el('button', undefined, 'edit-choice-card danger-opt');
      opt1.type = 'button';
      opt1.append(
        el('strong', 'Gỡ công bố và chỉnh sửa'),
        el('span', 'Tạm ngừng hiển thị tài liệu trên giao diện người dân để thực hiện chỉnh sửa trực tiếp.', 'desc'),
      );

      const opt2 = el('button', undefined, 'edit-choice-card');
      opt2.type = 'button';
      opt2.append(
        el('strong', 'Tạo bản nháp chỉnh sửa'),
        el('span', 'Tạo một bản nháp từ phiên bản đang công bố để chỉnh sửa mà không ảnh hưởng đến tài liệu người dân đang tra cứu.', 'desc'),
      );
      if (d.openDraftVersionId) {
        opt2.append(
          el('span', `Đã có bản nháp chỉnh sửa #${d.openDraftVersionId} (v${d.openDraftVersionNo}) — nhấn để tiếp tục chỉnh sửa bản nháp hiện có.`, 'existing-draft-note'),
        );
      }

      list.append(opt1, opt2);
      const actions = el('div', undefined, 'modal-actions');
      const cancel = el('button', 'Hủy');
      cancel.type = 'button';
      actions.append(cancel);
      card.append(list, actions);
      back.append(card);
      document.body.append(back);

      const close = (val) => { back.remove(); resolve(val); };
      cancel.onclick = () => close(null);
      opt1.onclick = () => close('withdraw_and_edit');
      opt2.onclick = () => close('create_draft');
      opt2.focus();
    });
  }

  // Hộp thoại xác nhận gỡ công bố và chỉnh sửa trực tiếp (Phương án 1).
  function askWithdrawAndEdit(d) {
    return new Promise((resolve) => {
      const back = el('div', undefined, 'modal-backdrop');
      back.setAttribute('role', 'dialog');
      back.setAttribute('aria-modal', 'true');
      const card = el('div', undefined, 'modal-card modal-form');
      card.append(el('h3', 'Gỡ công bố và chỉnh sửa'));

      const warn = el('div', undefined, 'modal-warning-box');
      warn.append(
        el('strong', 'Cảnh báo: '),
        document.createTextNode('Tài liệu sẽ tạm thời không còn hiển thị trên giao diện tra cứu của người dân cho đến khi được công bố lại hoặc hoàn tác.'),
      );
      card.append(warn);

      const lb = el('label', 'Lý do gỡ công bố * (ít nhất 15 ký tự)');
      const ta = document.createElement('textarea');
      ta.rows = 3;
      ta.maxLength = 980;
      ta.placeholder = 'Nhập lý do gỡ công bố tài liệu (bắt buộc)...';
      lb.append(ta);
      card.append(lb);

      const err = el('div', '', 'notice error');
      err.hidden = true;
      card.append(err);

      const actions = el('div', undefined, 'modal-actions');
      const cancel = el('button', 'Hủy');
      cancel.type = 'button';
      const ok = el('button', 'Xác nhận gỡ công bố', 'modal-btn-danger');
      ok.type = 'button';
      actions.append(cancel, ok);
      card.append(actions);
      back.append(card);
      document.body.append(back);
      ta.focus();

      const close = (val) => { back.remove(); resolve(val); };
      cancel.onclick = () => close(null);
      ok.onclick = () => {
        const reason = ta.value.trim();
        if (!reason) {
          err.textContent = 'Vui lòng nhập lý do gỡ công bố (trường bắt buộc).';
          err.hidden = false;
          ta.focus();
          return;
        }
        if (reason.length < 15) {
          err.textContent = `Lý do gỡ công bố cần ít nhất 15 ký tự (đang có ${reason.length}).`;
          err.hidden = false;
          ta.focus();
          return;
        }
        close(reason);
      };
    });
  }

  // Hộp thoại thu hồi tài liệu khỏi quy trình kiểm duyệt / chờ phê duyệt / đã phê duyệt để chỉnh sửa.
  function askRecallToDraft(d, mode) {
    return new Promise((resolve) => {
      const back = el('div', undefined, 'modal-backdrop');
      back.setAttribute('role', 'dialog');
      back.setAttribute('aria-modal', 'true');
      const card = el('div', undefined, 'modal-card modal-form');

      let titleText = 'Tài liệu đang chờ kiểm duyệt';
      let msgText = 'Bạn cần thu hồi yêu cầu kiểm duyệt trước khi thực hiện chỉnh sửa tài liệu.';
      let labelText = 'Lý do thu hồi * (ít nhất 10 ký tự)';
      let okText = 'Thu hồi để chỉnh sửa';
      let danger = false;

      if (mode === 'waiting_approval') {
        titleText = 'Tài liệu đang chờ phê duyệt';
        msgText = 'Bạn cần thu hồi tài liệu khỏi quy trình phê duyệt trước khi chỉnh sửa. Kết quả kiểm duyệt trước đó không dùng để phê duyệt bản mới nhưng vẫn được lưu trong lịch sử.';
      } else if (mode === 'approved_revoke') {
        titleText = 'Tài liệu đã được phê duyệt';
        msgText = 'Việc chỉnh sửa tài liệu sẽ làm mất hiệu lực phê duyệt của phiên bản hiện tại. Tài liệu cần thực hiện lại quy trình kiểm duyệt và phê duyệt trước khi công bố.';
        labelText = 'Lý do thu hồi phê duyệt * (ít nhất 10 ký tự)';
        okText = 'Thu hồi phê duyệt để chỉnh sửa';
        danger = true;
      } else if (mode === 'approved_request') {
        titleText = 'Tài liệu đã được phê duyệt';
        msgText = 'Bạn không có quyền thu hồi kết quả phê duyệt trực tiếp. Vui lòng gửi yêu cầu thu hồi đến người có thẩm quyền trước khi chỉnh sửa.';
        labelText = 'Lý do yêu cầu thu hồi * (ít nhất 10 ký tự)';
        okText = 'Gửi yêu cầu thu hồi';
      }

      card.append(el('h3', titleText));
      const warn = el('div', msgText, mode === 'approved_revoke' ? 'modal-warning-box' : 'notice');
      card.append(warn);

      const lb = el('label', labelText);
      const ta = document.createElement('textarea');
      ta.rows = 3;
      ta.maxLength = 980;
      ta.placeholder = 'Nhập lý do thu hồi (bắt buộc)...';
      lb.append(ta);
      card.append(lb);

      const err = el('div', '', 'notice error');
      err.hidden = true;
      card.append(err);

      const actions = el('div', undefined, 'modal-actions');
      const cancel = el('button', 'Hủy');
      cancel.type = 'button';
      const ok = el('button', okText, danger ? 'modal-btn-danger' : 'primary');
      ok.type = 'button';
      actions.append(cancel, ok);
      card.append(actions);
      back.append(card);
      document.body.append(back);
      ta.focus();

      const close = (val) => { back.remove(); resolve(val); };
      cancel.onclick = () => close(null);
      ok.onclick = () => {
        const reason = ta.value.trim();
        if (!reason) {
          err.textContent = 'Vui lòng nhập lý do thu hồi (trường bắt buộc).';
          err.hidden = false;
          ta.focus();
          return;
        }
        if (reason.length < 10) {
          err.textContent = `Lý do thu hồi cần ít nhất 10 ký tự (đang có ${reason.length}).`;
          err.hidden = false;
          ta.focus();
          return;
        }
        close(reason);
      };
    });
  }

  function askConfirmDeleteDraft() {
    return new Promise((resolve) => {
      const back = el('div', undefined, 'modal-backdrop');
      back.setAttribute('role', 'dialog');
      back.setAttribute('aria-modal', 'true');
      const card = el('div', undefined, 'modal-card');
      card.append(
        el('h3', 'Bạn có chắc chắn muốn xóa bản nháp này không?'),
        el('p', 'Nội dung chỉnh sửa trong bản nháp sẽ bị loại bỏ. Phiên bản đang công bố không bị ảnh hưởng.'),
      );
      const actions = el('div', undefined, 'modal-actions');
      const cancel = el('button', 'Hủy');
      cancel.type = 'button';
      const ok = el('button', 'Xác nhận xóa', 'modal-btn-danger');
      ok.type = 'button';
      actions.append(cancel, ok);
      card.append(actions);
      back.append(card);
      document.body.append(back);
      cancel.focus();
      const close = (val) => { back.remove(); resolve(val); };
      cancel.onclick = () => close(false);
      ok.onclick = () => close(true);
    });
  }

  function startDeleteDraftUndoCountdown(versionId, label, delRes, fallbackPublishedVersionId = null) {
    stopUndoBanner();
    const slot = byId('detailUndoSlot');
    if (!slot || !delRes?.undoToken) {
      showContextualUndoMessage('Đã xóa bản nháp thành công.', 'Phiên bản đang công bố không bị ảnh hưởng.', 'ok');
      return;
    }
    const expiresMs = new Date(delRes.undoExpiresAt).getTime();
    const copy = el('div', undefined, 'undo-copy');
    copy.append(
      el('strong', 'Đã xóa bản nháp thành công.'),
      el('span', 'Bạn có thể hoàn tác thao tác này trong vòng 30 giây.'),
    );
    const countBadge = el('span', '30s', 'undo-countdown');
    const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
    btnUndo.type = 'button';
    btnUndo.onclick = async () => {
      btnUndo.disabled = true;
      try {
        await api(`/api/admin/content/${versionId}/undo-delete-draft`, {
          method: 'POST',
          body: JSON.stringify({ undoToken: delRes.undoToken }),
        });
        stopUndoBanner();
        void loadKnowledge();
        void loadWorkflowQueue();
        await openDetail(versionId, 'content', { preserveScroll: true });
        showContextualUndoMessage(
          'Đã khôi phục bản nháp thành công.',
          `Bản nháp #${versionId} (${label || ''}) và toàn bộ nội dung đã lưu đã được khôi phục.`,
          'ok',
          null,
          6000,
        );
      } catch (err) {
        stopUndoBanner();
        showContextualUndoMessage('Không thể hoàn tác xóa bản nháp.', err.message, 'err', null, 8000);
      }
    };
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = () => stopUndoBanner();
    const actions = el('div', undefined, 'undo-actions');
    actions.append(countBadge, btnUndo, btnClose);
    slot.replaceChildren(copy, actions);
    slot.hidden = false;

    if (fallbackPublishedVersionId && state.detailPanelOpen !== false) {
      byId('detailPanel').hidden = false;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      countBadge.textContent = `${rem}s`;
      if (rem <= 0) stopUndoBanner();
    };
    tick();
    undoTimerId = setInterval(tick, 500);
  }

  async function handleDeleteDraft(versionId, businessCode, fallbackPublishedVersionId = null) {
    const ok = await askConfirmDeleteDraft();
    if (!ok) return false;
    try {
      const res = await api(`/api/admin/content/${versionId}/delete-draft`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Xóa bản nháp chỉnh sửa' }),
      });
      setDetailDirty(false);
      void loadKnowledge();
      void loadWorkflowQueue();
      if (fallbackPublishedVersionId) {
        await openDetail(fallbackPublishedVersionId, 'overview', { preserveScroll: true });
      } else if (state.selectedVersionId === versionId) {
        byId('detailPanel').hidden = true;
      }
      startDeleteDraftUndoCountdown(versionId, businessCode, res, fallbackPublishedVersionId);
      return true;
    } catch (err) {
      showAlert(err.message, 'error');
      return false;
    }
  }

  function startApproveUndoCountdown(versionId, approveRes) {
    stopUndoBanner();
    const slot = byId('detailUndoSlot');
    if (!slot || !approveRes?.undoToken) {
      showContextualUndoMessage(
        'Đã thông qua kiểm duyệt thành công.',
        'Tài liệu đã được chuyển đến Người phê duyệt.',
        'ok',
      );
      return;
    }
    const expiresMs = new Date(approveRes.undoExpiresAt).getTime();
    slot.className = 'detail-undo-toast ok';
    const copy = el('div', undefined, 'undo-copy');
    copy.append(
      el('strong', 'Đã thông qua kiểm duyệt thành công.'),
      el('span', 'Tài liệu đã được chuyển đến Người phê duyệt. Bạn có thể hoàn tác trong vòng 30 giây.'),
    );
    const countBadge = el('span', '30s', 'undo-countdown');
    const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
    btnUndo.type = 'button';
    btnUndo.onclick = async () => {
      btnUndo.disabled = true;
      try {
        await api(`/api/admin/content/${versionId}/undo-approve`, {
          method: 'POST',
          body: JSON.stringify({ undoToken: approveRes.undoToken }),
        });
        stopUndoBanner();
        await openDetail(versionId, 'overview', { preserveScroll: true });
        void loadKnowledge();
        void loadWorkflowQueue();
        showContextualUndoMessage(
          'Đã hoàn tác thông qua kiểm duyệt.',
          `Tài liệu #${versionId} đã quay về trạng thái Chờ kiểm duyệt; giữ nguyên kết quả xác minh và nhận xét.`,
          'ok',
          null,
          6000,
        );
      } catch (err) {
        stopUndoBanner();
        showContextualUndoMessage('Không thể hoàn tác thông qua kiểm duyệt', err.message, 'err', null, 8000);
      }
    };
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = () => stopUndoBanner();
    const actions = el('div', undefined, 'undo-actions');
    actions.append(countBadge, btnUndo, btnClose);
    slot.replaceChildren(copy, actions);
    slot.hidden = false;

    const tick = () => {
      const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      countBadge.textContent = `${rem}s`;
      if (rem <= 0) stopUndoBanner();
    };
    tick();
    undoTimerId = setInterval(tick, 500);
  }

  function startReturnUndoCountdown(versionId, returnRes, isApprover) {
    stopUndoBanner();
    const slot = byId('detailUndoSlot');
    const prevLabel = returnRes?.previousStatus === 'approved' ? 'Chờ phê duyệt' : 'Chờ kiểm duyệt';
    const undoPath = isApprover ? 'undo-return' : 'undo-reject';
    if (!slot || !returnRes?.undoToken) {
      showContextualUndoMessage(
        'Đã trả lại tài liệu thành công.',
        'Tài liệu đã chuyển về trạng thái Cần chỉnh sửa.',
        'ok',
      );
      return;
    }
    const expiresMs = new Date(returnRes.undoExpiresAt).getTime();
    const copy = el('div', undefined, 'undo-copy');
    copy.append(
      el('strong', 'Đã trả lại tài liệu thành công.'),
      el('span', `Bạn có thể hoàn tác thao tác này trong vòng 30 giây (về trạng thái "${prevLabel}").`),
    );
    const countBadge = el('span', '30s', 'undo-countdown');
    const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
    btnUndo.type = 'button';
    btnUndo.onclick = async () => {
      btnUndo.disabled = true;
      try {
        await api(`/api/admin/content/${versionId}/${undoPath}`, {
          method: 'POST',
          body: JSON.stringify({ undoToken: returnRes.undoToken }),
        });
        stopUndoBanner();
        await openDetail(versionId, 'overview', { preserveScroll: true });
        void loadKnowledge();
        void loadWorkflowQueue();
        showContextualUndoMessage(
          'Đã hoàn tác thao tác trả lại tài liệu.',
          `Tài liệu #${versionId} đã được khôi phục về trạng thái ${prevLabel}.`,
          'ok',
          null,
          6000,
        );
      } catch (err) {
        stopUndoBanner();
        showContextualUndoMessage('Không thể hoàn tác thao tác trả lại', err.message, 'err', null, 8000);
      }
    };
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = () => stopUndoBanner();
    const actions = el('div', undefined, 'undo-actions');
    actions.append(countBadge, btnUndo, btnClose);
    slot.replaceChildren(copy, actions);
    slot.hidden = false;

    const tick = () => {
      const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      countBadge.textContent = `${rem}s`;
      if (rem <= 0) stopUndoBanner();
    };
    tick();
    undoTimerId = setInterval(tick, 500);
  }

  function startRecallUndoCountdown(versionId, label, recallRes) {
    stopUndoBanner();
    const slot = byId('detailUndoSlot');
    const prevLabel = recallRes.previousStatus === 'approved' ? 'Đã phê duyệt' : 'Chờ kiểm duyệt';
    if (!slot || !recallRes?.undoToken) {
      showContextualUndoMessage(
        'Đã thu hồi tài liệu về Bản nháp.',
        'Bạn có thể chỉnh sửa và gửi kiểm duyệt lại.',
        'ok',
      );
      return;
    }
    const expiresMs = new Date(recallRes.undoExpiresAt).getTime();
    const copy = el('div', undefined, 'undo-copy');
    copy.append(
      el('strong', 'Đã thu hồi tài liệu về Bản nháp.'),
      el('span', `Bạn có thể hoàn tác về trạng thái "${prevLabel}" trong vòng 30 giây nếu chưa chỉnh sửa nội dung.`),
    );
    const countBadge = el('span', '30s', 'undo-countdown');
    const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
    btnUndo.type = 'button';
    btnUndo.onclick = async () => {
      btnUndo.disabled = true;
      try {
        await api(`/api/admin/content/${versionId}/undo-recall`, {
          method: 'POST',
          body: JSON.stringify({ undoToken: recallRes.undoToken }),
        });
        stopUndoBanner();
        await openDetail(versionId, 'overview', { preserveScroll: true });
        void loadKnowledge();
        void loadWorkflowQueue();
        showContextualUndoMessage(
          'Đã hoàn tác thu hồi thành công.',
          `Tài liệu #${versionId} (${label || ''}) đã khôi phục về trạng thái ${prevLabel}.`,
          'ok',
          null,
          6000,
        );
      } catch (err) {
        stopUndoBanner();
        showContextualUndoMessage('Không thể hoàn tác thu hồi', err.message, 'err', null, 8000);
      }
    };
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = () => stopUndoBanner();
    const actions = el('div', undefined, 'undo-actions');
    actions.append(countBadge, btnUndo, btnClose);
    slot.replaceChildren(copy, actions);
    slot.hidden = false;

    const tick = () => {
      const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      countBadge.textContent = `${rem}s`;
      if (rem <= 0) stopUndoBanner();
    };
    tick();
    undoTimerId = setInterval(tick, 500);
  }

  // Đổi lĩnh vực của bản nháp (Quản trị, Biên tập viên). Đổi xong các ô nhập đổi theo lĩnh vực mới.
  async function changeDocDomain(d, domainCode) {
    const cats = (state.intakeOptions?.categories || []).filter((c) => c.domainCode === domainCode);
    const f = await askForm({
      title: 'Đổi lĩnh vực',
      message: `Đổi từ ${d.domainCode} sang ${domainCode}. Các ô riêng của lĩnh vực cũ (ví dụ các bước, giấy tờ, lệ phí) sẽ bị xóa, nội dung chưa lưu cũng mất.`,
      fields: [{ name: 'categoryId', kind: 'select', label: 'Danh mục ở lĩnh vực mới', options: cats.map((c) => ({ value: c.id, label: c.name })) }],
      okText: 'Đổi lĩnh vực',
    });
    if (!f) return;
    try {
      await api(`/api/admin/content/${d.versionId}/change-domain`, { method: 'POST', body: JSON.stringify({ domainCode, categoryId: f.categoryId }) });
      setDetailDirty(false);
      await openDetail(d.versionId, 'content', { preserveScroll: true });
      void loadKnowledge();
      showViewportToast('Đã đổi lĩnh vực.', 'Hãy điền các ô của lĩnh vực mới rồi chạy kiểm tra tự động.', 6000);
    } catch (err) {
      showViewportToast('Không đổi được lĩnh vực.', err.message || String(err), 8000);
    }
  }

  async function handleStartEdit(d) {
    if (!d) return;
    // 1 & 2. Tài liệu đang chờ kiểm duyệt / chờ phê duyệt (review)
    if (d.editorialStatus === 'review') {
      const mode = d.reviewTrack === 'nhanh' ? 'waiting_approval' : 'waiting_review';
      const reason = await askRecallToDraft(d, mode);
      if (!reason) return;
      try {
        const res = await api(`/api/admin/content/${d.versionId}/recall-to-draft`, {
          method: 'POST',
          body: JSON.stringify({ reason }),
        });
        await openDetail(d.versionId, 'content', { preserveScroll: true });
        void loadKnowledge();
        void loadWorkflowQueue();
        startRecallUndoCountdown(d.versionId, d.businessCode, res);
      } catch (err) {
        showAlert(err.message, 'error');
      }
      return;
    }
    // 3. Tài liệu đã phê duyệt nhưng chưa công bố (approved)
    if (d.editorialStatus === 'approved') {
      const canRevoke = hasAnyRole('admin', 'publisher');
      const reason = await askRecallToDraft(d, canRevoke ? 'approved_revoke' : 'approved_request');
      if (!reason) return;
      if (!canRevoke) {
        try {
          await api(`/api/admin/content/${d.versionId}/request-recall`, {
            method: 'POST',
            body: JSON.stringify({ reason }),
          });
          showContextualUndoMessage(
            'Đã gửi yêu cầu thu hồi phê duyệt.',
            'Người có thẩm quyền sẽ xem xét và thu hồi trước khi bạn chỉnh sửa.',
            'ok',
            null,
            7000,
          );
          await openDetail(d.versionId, 'overview', { preserveScroll: true });
        } catch (err) {
          showAlert(err.message, 'error');
        }
        return;
      }
      try {
        const res = await api(`/api/admin/content/${d.versionId}/recall-to-draft`, {
          method: 'POST',
          body: JSON.stringify({ reason }),
        });
        await openDetail(d.versionId, 'content', { preserveScroll: true });
        void loadKnowledge();
        void loadWorkflowQueue();
        startRecallUndoCountdown(d.versionId, d.businessCode, res);
      } catch (err) {
        showAlert(err.message, 'error');
      }
      return;
    }
    // 4. Chỉ hiển thị hộp thoại 2 phương án khi tài liệu đang ở trạng thái Đã công bố (chưa bị gỡ).
    if (d.editorialStatus === 'published' && !d.withdrawnAt) {
      // Kiểm tra đã có phiên bản chỉnh sửa đang xử lý hay chưa để KHÔNG tạo trùng lặp.
      if (d.openDraftVersionId) {
        const os = String(d.openDraftStatus || '').toLowerCase();
        if (os === 'draft' || os === 'rejected') {
          await openDetail(d.openDraftVersionId, 'content', { preserveScroll: true });
          showContextualUndoMessage(
            'Đã mở bản nháp chỉnh sửa hiện có.',
            `Tiếp tục chỉnh sửa phiên bản #${d.openDraftVersionId} (v${d.openDraftVersionNo}) thay vì tạo bản nháp trùng lặp.`,
            'ok',
            null,
            6000,
          );
          return;
        }
        if (os === 'review' || os === 'approved') {
          await openDetail(d.openDraftVersionId, 'overview', { preserveScroll: true });
          showContextualUndoMessage(
            os === 'approved'
              ? `Phiên bản #${d.openDraftVersionId} (v${d.openDraftVersionNo}) đã được phê duyệt.`
              : `Phiên bản #${d.openDraftVersionId} (v${d.openDraftVersionNo}) đang chờ kiểm duyệt/phê duyệt.`,
            'Vui lòng xem hoặc thực hiện thu hồi phiên bản này nếu muốn chỉnh sửa tiếp.',
            'ok',
            null,
            7000,
          );
          return;
        }
      }
      const choice = await askPublishedEditChoice(d);
      if (!choice) return;
      if (choice === 'withdraw_and_edit') {
        const canWithdraw = hasAnyRole('publisher', 'admin');
        if (!canWithdraw) {
          showAlert('Tài khoản hiện tại không có quyền gỡ công bố tài liệu.', 'error');
          return;
        }
        const reason = await askWithdrawAndEdit(d);
        if (!reason) return;
        const emergencyOnly = !hasAnyRole('publisher') && hasAnyRole('admin');
        try {
          const wdRes = await api(`/api/admin/content/${d.versionId}/withdraw`, {
            method: 'POST',
            body: JSON.stringify({
              reason,
              emergency: emergencyOnly ? true : undefined,
            }),
          });
          await openDetail(d.versionId, 'content', { preserveScroll: true });
          void loadKnowledge();
          startUndoCountdown(d.versionId, d.businessCode, wdRes);
        } catch (err) {
          showAlert(err.message, 'error');
        }
        return;
      }
      if (choice === 'create_draft') {
        try {
          const res = await api(`/api/admin/content/${d.versionId}/edit-draft`, { method: 'POST' });
          await openDetail(res.versionId, 'content', { preserveScroll: true });
          void loadKnowledge();
          if (res.reusedExistingDraft) {
            showContextualUndoMessage(
              'Đã mở bản nháp hiện có.',
              `Tiếp tục chỉnh sửa bản nháp #${res.versionId} thay vì tạo trùng lặp. Phiên bản đang công bố #${d.versionId} giữ nguyên.`,
              'ok',
              null,
              7000,
            );
          } else {
            showContextualUndoMessage(
              'Đã tạo bản nháp chỉnh sửa.',
              `Bản nháp #${res.versionId} được sao chép từ phiên bản #${d.versionId}. Tài liệu người dân đang tra cứu không bị ảnh hưởng.`,
              'ok',
              null,
              7000,
            );
          }
        } catch (err) {
          showAlert(err.message, 'error');
        }
        return;
      }
    }
    renderDetailTab('content');
  }

  function setDetailDirty(dirty) {
    state.detailDirty = Boolean(dirty);
    if (!state.detailDirty) {
      // Giữ activeSaveFn khi đang trong tab content để tiện dùng lại.
    }
  }

  function highlightField(fieldKey) {
    const target = document.querySelector(`#detailTabBody [data-field="${fieldKey}"], #detailTabBody [name="${fieldKey}"]`);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.add('issue-highlight');
    if (typeof target.focus === 'function') target.focus();
    setTimeout(() => target.classList.remove('issue-highlight'), 2400);
  }

  function renderDetailTab(tabName) {
    const d = state.detailData;
    if (!d) return;
    if (tabName === 'validity' && d.domainCode === 'SCAM') tabName = 'overview';
    state.detailTab = tabName;
    syncRoute();
    for (const b of document.querySelectorAll('#detailTabs .tab-btn')) {
      b.hidden = (b.dataset.dtab === 'validity' && d.domainCode === 'SCAM');
      b.classList.toggle('active', b.dataset.dtab === tabName);
    }
    const body = byId('detailTabBody');
    const mediaPanel = byId('detailMediaPanel');
    const legacyDetails = byId('details');
    if (legacyDetails) legacyDetails.hidden = true;
    body.replaceChildren();

    if (mediaPanel) {
      mediaPanel.hidden = tabName !== 'media';
    }
    if (tabName === 'media') {
      void loadDetailMedia(d.versionId, d);
      return;
    }

    if (tabName === 'overview') {
      if (d.openDraftVersionId) {
        const draftNotice = el('div', undefined, 'notice warn');
        draftNotice.style.display = 'flex';
        draftNotice.style.justifyContent = 'space-between';
        draftNotice.style.alignItems = 'center';
        draftNotice.style.gap = '10px';
        const btnOpenDraft = el('button', `Mở bản #${d.openDraftVersionId} (v${d.openDraftVersionNo}) để sửa / xử lý tiếp →`, 'primary btn-compact');
        btnOpenDraft.type = 'button';
        btnOpenDraft.onclick = () => void openDetail(d.openDraftVersionId, 'content');
        draftNotice.append(
          el('span', `Tài liệu này đang có phiên bản cập nhật #${d.openDraftVersionId} (v${d.openDraftVersionNo} · ${statusLabel(d.openDraftStatus)}). Bản #${d.versionId} đang công bố giữ nguyên cho tới khi bản mới được duyệt công bố.`),
          btnOpenDraft,
        );
        body.append(draftNotice);
      }
      const grid = el('div', undefined, 'detail-grid');
      const boxes = [
        [t('Mã nghiệp vụ', 'Business Code'), d.businessCode],
        [t('Lĩnh vực / Danh mục', 'Domain / Category'), `${d.domainCode} · ${d.categoryName || t('Chưa phân loại', 'Uncategorized')}`],
        [t('Trạng thái công bố trên web', 'Publication Status'), docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack)],
        [t('Luồng / Rủi ro', 'Track / Risk'), `${trackLabel(d.reviewTrack)} / ${riskLabel(d.riskLevel)}`],
        ...(d.domainCode === 'SCAM' ? [] : [[t('Thời gian hiệu lực pháp lý', 'Legal Validity Period'), `${fmtShortDate(d.effectiveFrom)} → ${fmtShortDate(d.effectiveTo)}`]]),
        [t('Người tạo / Kiểm duyệt / Phê duyệt', 'Author / Reviewer / Publisher'), `${d.createdByName || d.createdBy || '—'} / ${d.approvedByName || (d.approvedBy ? `ID ${d.approvedBy}` : '—')} / ${d.publisherApprovedByName || (d.publisherApprovedBy ? `ID ${d.publisherApprovedBy}` : '—')}`],
      ];
      for (const [k, v] of boxes) {
        const b = el('div', undefined, 'detail-box');
        b.append(el('div', k, 'k'), el('div', v, 'v'));
        grid.append(b);
      }
      body.append(grid);

      const summaryBox = el('div', undefined, 'detail-box');
      summaryBox.style.marginTop = '10px';
      summaryBox.append(el('div', 'Tiêu đề & Tóm tắt', 'k'), el('div', `${d.title}\n\n${d.summary || ''}`, 'v'));
      body.append(summaryBox);

      const bodyBox = el('div', undefined, 'detail-box');
      bodyBox.style.marginTop = '10px';
      bodyBox.append(el('div', 'Nội dung chi tiết', 'k'), el('div', d.bodyMarkdown || '', 'v'));
      body.append(bodyBox);
      return;
    }

    if (tabName === 'content') {
      const isReadOnlyStaff = !hasAnyRole('editor', 'admin');
      if (isReadOnlyStaff && window.GdsReviewerPanel) {
        body.append(window.GdsReviewerPanel.renderReadOnlyContent({ d, el }));
        return;
      }
      const isWithdrawn = d.editorialStatus === 'published' && Boolean(d.withdrawnAt);
      const isActivePublished = d.editorialStatus === 'published' && !d.withdrawnAt;
      const canEdit = isWithdrawn
        ? hasAnyRole('admin', 'editor')
        : hasAnyRole('editor', 'admin');
      if (!canEdit) {
        const msg = hasAnyRole('admin')
          ? 'Tài khoản đang chỉ có vai trò Quản trị (admin). Để sửa nội dung, hãy vào Tài khoản & phân quyền cấp thêm vai trò Biên tập viên (editor).'
          : 'Tài khoản hiện tại chỉ có quyền xem, không có quyền chỉnh sửa.';
        body.append(el('div', msg, 'notice warn'));
        return;
      }
      if (isActivePublished) {
        const lockBox = el('div', undefined, 'notice warn');
        lockBox.style.display = 'flex';
        lockBox.style.justifyContent = 'space-between';
        lockBox.style.alignItems = 'center';
        lockBox.style.gap = '12px';
        lockBox.style.flexWrap = 'wrap';
        const btnChoose = el('button', 'Chọn phương thức chỉnh sửa', 'primary btn-compact');
        btnChoose.type = 'button';
        btnChoose.onclick = () => void handleStartEdit(d);
        lockBox.append(
          el('span', 'Không được phép chỉnh sửa trực tiếp nội dung của tài liệu đang công bố. Hãy chọn "Gỡ công bố và chỉnh sửa" hoặc "Tạo bản nháp chỉnh sửa".'),
          btnChoose,
        );
        body.append(lockBox);
        return;
      }
      if (d.editorialStatus === 'review' || d.editorialStatus === 'approved') {
        const lockBox = el('div', undefined, 'notice warn');
        lockBox.style.display = 'flex';
        lockBox.style.justifyContent = 'space-between';
        lockBox.style.alignItems = 'center';
        lockBox.style.gap = '12px';
        lockBox.style.flexWrap = 'wrap';
        const msg = d.editorialStatus === 'approved'
          ? 'Tài liệu đã được phê duyệt. Bạn cần thu hồi phê duyệt về Bản nháp trước khi chỉnh sửa và lưu thay đổi.'
          : (d.reviewTrack === 'nhanh'
            ? 'Tài liệu đang chờ phê duyệt. Bạn cần thu hồi về Bản nháp trước khi chỉnh sửa và lưu thay đổi.'
            : 'Tài liệu đang chờ kiểm duyệt. Bạn cần thu hồi yêu cầu kiểm duyệt về Bản nháp trước khi chỉnh sửa và lưu thay đổi.');
        const btnRecall = el('button', d.editorialStatus === 'approved' ? 'Thu hồi phê duyệt để chỉnh sửa' : 'Thu hồi để chỉnh sửa', 'primary btn-compact');
        btnRecall.type = 'button';
        btnRecall.onclick = () => void handleStartEdit(d);
        lockBox.append(el('span', msg), btnRecall);
        body.append(lockBox);
        return;
      }
      if (isWithdrawn) {
        body.append(
          el(
            'div',
            'Tài liệu đang ở trạng thái Đã gỡ công bố và tạm ngừng hiển thị trên giao diện người dân. Mọi thay đổi được lưu trực tiếp vào cơ sở dữ liệu.',
            'notice warn',
          ),
        );
      }
      if (d.openDraftVersionId) {
        const draftNotice = el('div', undefined, 'notice warn');
        draftNotice.style.display = 'flex';
        draftNotice.style.justifyContent = 'space-between';
        draftNotice.style.alignItems = 'center';
        draftNotice.style.gap = '10px';
        const btnOpenDraft = el('button', `Chuyển sang bản nháp #${d.openDraftVersionId} (v${d.openDraftVersionNo}) →`, 'primary btn-compact');
        btnOpenDraft.type = 'button';
        btnOpenDraft.onclick = () => void openDetail(d.openDraftVersionId, 'content');
        draftNotice.append(
          el('span', `Đã có bản chỉnh sửa #${d.openDraftVersionId} (v${d.openDraftVersionNo} · ${statusLabel(d.openDraftStatus)}). Bấm mở để tiếp tục chỉnh sửa trên bản nháp đó.`),
          btnOpenDraft,
        );
        body.append(draftNotice);
      }
      if (d.editorialStatus === 'approved') {
        body.append(
          el(
            'div',
            'Tài liệu đã duyệt: khi bấm Lưu bản nháp, hệ thống sẽ tạo hoặc mở bản nháp cập nhật mới, giữ nguyên bản đã duyệt.',
            'notice',
          ),
        );
      }

      const split = el('div', undefined, 'editor-split');
      const form = el('form', undefined, 'editor-pane panel');
      form.noValidate = true;

      // Đối với Thủ tục hành chính (ADMIN): dùng trình biên tập 6 nhóm chuyên biệt.
      if (d.domainCode === 'ADMIN' && window.GdsProcedureEditor) {
        const procEd = window.GdsProcedureEditor.build({
          d,
          opts: state.intakeOptions || {},
          el,
          fmtVnDateTime,
          docStatusLabel,
          orgAddButton,
          onChangeDomain: hasAnyRole('editor', 'admin') ? (code) => changeDocDomain(d, code) : null,
          onDirty: () => {
            setDetailDirty(true);
            syncProcSubmitState();
          },
        });
        form.append(procEd.root);

        let procToastTimer = null;
        const pToastAnchor = el('div', undefined, 'editor-action-anchor');
        const pLocalToast = el('div', undefined, 'editor-local-toast');
        pLocalToast.hidden = true;
        pLocalToast.setAttribute('aria-live', 'polite');
        pLocalToast.setAttribute('role', 'status');
        pToastAnchor.append(pLocalToast);

        const hideProcToast = () => {
          if (procToastTimer) {
            clearInterval(procToastTimer);
            clearTimeout(procToastTimer);
            procToastTimer = null;
          }
          pLocalToast.hidden = true;
          pLocalToast.classList.remove('warn', 'err');
          pLocalToast.replaceChildren();
        };
        const showProcToast = (titleText, subText = '', kind = 'ok', autoHideMs = 4500) => {
          hideProcToast();
          if (kind === 'warn') pLocalToast.classList.add('warn');
          else if (kind === 'err') pLocalToast.classList.add('err');
          const copy = el('div', undefined, 'toast-copy');
          copy.append(el('strong', titleText));
          if (subText) copy.append(el('span', subText));
          const acts = el('div', undefined, 'toast-actions');
          const bX = el('button', '✕', 'btn-compact');
          bX.type = 'button'; bX.onclick = hideProcToast;
          acts.append(bX);
          pLocalToast.replaceChildren(copy, acts);
          pLocalToast.hidden = false;
          if (autoHideMs > 0) procToastTimer = setTimeout(hideProcToast, autoHideMs);
        };
        const startProcSubmitUndo = (versionId, submitRes) => {
          hideProcToast();
          const expiresMs = new Date(submitRes.undoExpiresAt).getTime();
          const trackDesc = submitRes.reviewTrack === 'nhanh'
            ? 'Luồng nhanh (rủi ro thấp — chuyển Người phê duyệt).'
            : 'Luồng cần xác minh (rủi ro cao — chuyển Kiểm duyệt viên).';
          const copy = el('div', undefined, 'toast-copy');
          copy.append(
            el('strong', 'Đã gửi kiểm duyệt thành công.'),
            el('span', `${trackDesc} Hoàn tác trong vòng 30 giây.`),
          );
          const countBadge = el('span', '30s', 'undo-countdown');
          const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
          btnUndo.type = 'button';
          btnUndo.onclick = async () => {
            btnUndo.disabled = true;
            try {
              const undoRes = await api(`/api/admin/content/${versionId}/undo-submit`, {
                method: 'POST',
                body: JSON.stringify({ undoToken: submitRes.undoToken }),
              });
              hideProcToast();
              const restored = undoRes?.status || submitRes.previousStatus || 'draft';
              d.editorialStatus = restored;
              if (state.detailData) state.detailData.editorialStatus = restored;
              const mb = byId('detailMetaBadges');
              if (mb) mb.replaceChildren(el('span', d.domainCode, 'badge ' + d.domainCode), el('span', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack), 'badge ' + docStatusClass(d.editorialStatus, d.withdrawnAt)), el('span', `v${d.versionNo}`, 'badge badge-info'));
              renderWorkflow(d);
              syncProcSubmitState();
              if (state.section === 'knowledge') void loadKnowledge();
              else if (state.section === 'workflow') void loadWorkflowQueue();
              showProcToast('Đã hoàn tác gửi kiểm duyệt.', 'Nội dung đã lưu được giữ nguyên.', 'ok', 5000);
            } catch (err) {
              showProcToast('Không thể hoàn tác gửi kiểm duyệt.', err.message, 'err', 7000);
            }
          };
          const bX = el('button', '✕', 'btn-compact'); bX.type = 'button'; bX.onclick = hideProcToast;
          const acts = el('div', undefined, 'toast-actions'); acts.append(countBadge, btnUndo, bX);
          pLocalToast.replaceChildren(copy, acts);
          pLocalToast.hidden = false;
          const tick = () => {
            const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
            countBadge.textContent = `${rem}s`;
            if (rem <= 0) hideProcToast();
          };
          tick();
          procToastTimer = setInterval(tick, 500);
        };

        const pBar = el('div', undefined, 'sticky-action-bar');
        const pCanSubmit = () => d.editorialStatus === 'draft' || (d.editorialStatus === 'published' && Boolean(d.withdrawnAt));
        const pBtnSubmit = el('button', 'Gửi kiểm duyệt', 'btn-submit-review');
        pBtnSubmit.type = 'button';
        let pAutosave = null;
        const pHint = el('span', 'Đang chờ lưu tự động trước khi gửi kiểm duyệt.', 'save-dirty-hint');
        const syncProcSubmitState = () => {
          const ok = pCanSubmit();
          const busy = pAutosave ? pAutosave.isBusy() : state.detailDirty;
          pBtnSubmit.hidden = !ok;
          pBtnSubmit.disabled = !ok || state.detailDirty || busy;
          pHint.hidden = !ok || (!state.detailDirty && !busy);
        };
        syncProcSubmitState();

        const pCanDel = (d.editorialStatus === 'draft' || d.editorialStatus === 'rejected') && !d.publishedAt;
        const pBtnDel = el('button', '🗑 Xóa bản nháp', 'btn-delete-draft');
        pBtnDel.type = 'button'; pBtnDel.hidden = !pCanDel;
        pBtnDel.onclick = async () => {
          if (pAutosave) pAutosave.cancel();
          await handleDeleteDraft(d.versionId, d.businessCode, d.supersedesVersionId || null);
        };
        const pBtnCancel = el('button', 'Đóng chỉnh sửa');
        pBtnCancel.type = 'button';
        pBtnCancel.onclick = async () => {
          if (pAutosave && (state.detailDirty || pAutosave.getState() === 'saving')) {
            await pAutosave.flush();
          }
          clearAndCloseDetailPanel();
        };

        const doProcSave = async (saveOpts = {}) => {
          const silent = Boolean(saveOpts && saveOpts.silent);
          const payload = procEd.collect();
          payload.autoCreateDraft = !(d.editorialStatus === 'published' && d.withdrawnAt);
          if (d.contentSha256) payload.expectedSha256 = d.contentSha256;
          const tVal = String(payload.title || '').trim();
          const sVal = String(payload.summary || '').trim();
          if (tVal.length < 3 || tVal.length > 2000 || sVal.length < 10) {
            const msg = 'Tên thủ tục hành chính phải từ 3–2.000 ký tự và Tóm tắt tối thiểu 10 ký tự.';
            if (saveOpts) saveOpts.error = msg;
            if (!silent) showProcToast('Không thể lưu thay đổi.', msg, 'err', 6000);
            return false;
          }
          try {
            const res = await api(`/api/admin/content/${d.versionId}/save-draft`, {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            setDetailDirty(false);
            if (res.contentSha256) { d.contentSha256 = res.contentSha256; if (state.detailData) state.detailData.contentSha256 = res.contentSha256; }
            if (res.lastEditedAt) {
              d.lastEditedAt = res.lastEditedAt;
              if (state.detailData) state.detailData.lastEditedAt = res.lastEditedAt;
              if (d.itemId) {
                const cell = document.querySelector(`td[data-edited-item="${d.itemId}"]`);
                if (cell) cell.textContent = fmtVnDateTime(res.lastEditedAt);
              }
            }
            const prevStatusProc = d.editorialStatus;
            if (!res.editedWhileWithdrawn) {
              d.editorialStatus = 'draft';
              if (state.detailData) state.detailData.editorialStatus = 'draft';
            }
            const statusChangedProc = prevStatusProc !== d.editorialStatus;
            if (!silent || statusChangedProc) {
              const mb = byId('detailMetaBadges');
              if (mb) mb.replaceChildren(el('span', d.domainCode, 'badge ' + d.domainCode), el('span', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack), 'badge ' + docStatusClass(d.editorialStatus, d.withdrawnAt)), el('span', `v${d.versionNo}`, 'badge badge-info'));
              renderWorkflow(d);
            }
            syncProcSubmitState();
            if (!silent) {
              if (state.section === 'knowledge') void loadKnowledge();
              else if (state.section === 'workflow') void loadWorkflowQueue();
              showProcToast('Đã lưu thay đổi thành công', '', 'ok', 4500);
            }
            if (typeof window.__gdsRefreshBatchResults === 'function') void window.__gdsRefreshBatchResults(d.versionId);
            return true;
          } catch (err) {
            setDetailDirty(true);
            syncProcSubmitState();
            if (saveOpts) saveOpts.error = err?.message || String(err);
            if (!silent) showProcToast('Không thể lưu thay đổi.', err.message, 'err', 7000);
            return false;
          }
        };
        pAutosave = createAutosaveUI(el, d.versionId, () => procEd.collect(), doProcSave, () => syncProcSubmitState());
        const origFormInput = form.oninput;
        form.addEventListener('input', () => { setDetailDirty(true); syncProcSubmitState(); pAutosave.schedule(); });
        form.addEventListener('change', () => { setDetailDirty(true); syncProcSubmitState(); pAutosave.schedule(); });
        void origFormInput;
        state.activeSaveFn = () => pAutosave.flush();

        pBtnSubmit.onclick = async () => {
          if (state.detailDirty || !pCanSubmit()) return;
          const ok = await askConfirm({
            title: 'Xác nhận gửi kiểm duyệt',
            message: 'Bạn có chắc chắn muốn gửi tài liệu này để kiểm duyệt không?',
          });
          if (!ok) return;
          pBtnSubmit.disabled = true;
          const wasRejectedProc = d.editorialStatus === 'rejected';
          try {
            const res = await api(`/api/admin/content/${d.versionId}/submit`, {
              method: 'POST',
              body: JSON.stringify({ reason: 'Gửi kiểm duyệt từ biểu mẫu 6 nhóm Thủ tục hành chính', skipAutoCheck: true }),
            });
            if (wasRejectedProc) {
              const submittedVersionId = d.versionId;
              clearAndCloseDetailPanel();
              if (state.section === 'knowledge') await loadKnowledge();
              else if (state.section === 'workflow') await loadWorkflowQueue();
              void refreshNavCounts();
              if (res?.undoToken) showSubmitUndoViewportToast(submittedVersionId, res);
              else showViewportToast('Đã gửi kiểm duyệt thành công.', '', 5000);
              return;
            }
            d.editorialStatus = 'review';
            if (res.reviewTrack) d.reviewTrack = res.reviewTrack;
            if (res.riskLevel) d.riskLevel = res.riskLevel;
            if (state.detailData) {
              state.detailData.editorialStatus = 'review';
              if (res.reviewTrack) state.detailData.reviewTrack = res.reviewTrack;
              if (res.riskLevel) state.detailData.riskLevel = res.riskLevel;
            }
            const mb = byId('detailMetaBadges');
            if (mb) mb.replaceChildren(el('span', d.domainCode, 'badge ' + d.domainCode), el('span', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack), 'badge ' + docStatusClass(d.editorialStatus, d.withdrawnAt)), el('span', `v${d.versionNo}`, 'badge badge-info'));
            renderWorkflow(d);
            syncProcSubmitState();
            if (state.section === 'knowledge') void loadKnowledge();
            else if (state.section === 'workflow') void loadWorkflowQueue();
            if (res?.undoToken) startProcSubmitUndo(d.versionId, res);
            else showProcToast('Đã gửi kiểm duyệt thành công.', '', 'ok', 4500);
          } catch (err) {
            pBtnSubmit.disabled = state.detailDirty;
            showProcToast('Không thể gửi kiểm duyệt.', err.message, 'err', 6000);
          }
        };
        form.onsubmit = async (e) => { e.preventDefault(); await pAutosave.flush(); };
        pBar.append(pToastAnchor, pAutosave.el, pBtnSubmit, pBtnDel, pBtnCancel, pHint);
        form.append(pBar);
        body.append(form);
        return;
      }

      const preview = el('div', undefined, 'preview-pane');
      preview.append(el('h3', 'Đối chiếu & Xem trước công khai'));
      const prevTitle = el('h4', d.title || '');
      const prevSum = el('p', d.summary || '', 'muted');
      const prevBody = el('div', d.bodyMarkdown || '', 'v');
      const diffBox = el('div', 'Chưa có trường nào thay đổi.', 'notice');
      diffBox.style.marginTop = '10px';
      preview.append(prevTitle, prevSum, prevBody, diffBox);

      const cats = (state.intakeOptions?.categories || []).filter((c) => c.domainCode === d.domainCode);
      const mkInput = (labelText, name, val, type = 'text') => {
        const lb = el('label', labelText);
        const inp = document.createElement('input');
        inp.type = type;
        inp.name = name;
        inp.value = val ?? '';
        inp.setAttribute('data-field', name);
        lb.append(inp);
        return { lb, inp };
      };
      const mkArea = (labelText, name, val, rows = 3) => {
        const lb = el('label', labelText);
        const ta = document.createElement('textarea');
        ta.name = name;
        ta.rows = rows;
        ta.value = val ?? '';
        ta.setAttribute('data-field', name);
        lb.append(ta);
        return { lb, ta };
      };

      const fTitle = mkArea('Tiêu đề * (3–2.000 ký tự)', 'title', d.title, 2);
      fTitle.ta.maxLength = 2000;
      fTitle.inp = fTitle.ta;
      const fSum = mkArea('Tóm tắt *', 'summary', d.summary, 3);
      const fBody = mkArea('Nội dung chi tiết (Markdown) *', 'bodyMarkdown', d.bodyMarkdown, 8);
      const isScam = d.domainCode === 'SCAM';
      const fEffFrom = isScam ? null : mkInput('Ngày hiệu lực *', 'effectiveFrom', d.effectiveFrom ? String(d.effectiveFrom).slice(0, 10) : '', 'date');
      const fEffTo = isScam ? null : mkInput('Ngày hết hiệu lực', 'effectiveTo', d.effectiveTo ? String(d.effectiveTo).slice(0, 10) : '', 'date');

      const catLb = el('label', 'Danh mục chủ đề');
      const catSel = el('select');
      catSel.name = 'categoryId';
      catSel.setAttribute('data-field', 'categoryId');
      const emptyOpt = el('option', '-- Chọn danh mục --');
      emptyOpt.value = '';
      catSel.append(emptyOpt);
      for (const c of cats) {
        const opt = el('option', c.name);
        opt.value = String(c.id);
        if (Number(c.id) === Number(d.categoryId)) opt.selected = true;
        catSel.append(opt);
      }
      catLb.append(catSel);

      const domLb = el('label', 'Lĩnh vực');
      const domSel = el('select');
      for (const [value, label] of [['LEGAL', 'Pháp luật & Quyền lợi (LEGAL)'], ['ADMIN', 'Thủ tục hành chính (ADMIN)'], ['SCAM', 'Cảnh báo lừa đảo (SCAM)']]) {
        const opt = el('option', label);
        opt.value = value;
        opt.selected = value === d.domainCode;
        domSel.append(opt);
      }
      domSel.disabled = !hasAnyRole('editor', 'admin');
      domSel.onchange = (e) => {
        e.stopPropagation();
        const next = domSel.value;
        domSel.value = d.domainCode;
        void changeDocDomain(d, next);
      };
      domLb.append(domSel);

      form.append(fTitle.lb, domLb, catLb, fSum.lb, fBody.lb);
      if (fEffFrom) form.append(fEffFrom.lb);
      if (fEffTo) form.append(fEffTo.lb);

      if (d.domainCode === 'LEGAL' || d.domainCode === 'ADMIN') {
        const basisBox = el('fieldset', undefined, 'detail-box');
        basisBox.append(el('legend', 'Văn bản pháp lý làm căn cứ *'));
        const docs = state.intakeOptions?.documents || [];
        const basisWrap = el('div');
        basisWrap.id = 'basisListWrap';

        const addBasisRow = (init = {}) => {
          const row = el('div', undefined, 'detail-box basis-row-item');
          row.style.marginBottom = '8px';
          const topRow = el('div', undefined, 'inline-actions');
          topRow.style.justifyContent = 'space-between';

          const bSel = el('select');
          bSel.name = 'basisDocumentId';
          bSel.setAttribute('data-basis-select', '1');
          bSel.setAttribute('data-field', 'legalBases');
          const bEmpty = el('option', '-- Chọn văn bản căn cứ có sẵn (hoặc nhập mới bên dưới) --');
          bEmpty.value = '';
          bSel.append(bEmpty);
          for (const doc of docs) {
            const opt = el('option', `${doc.documentNumber || '—'} — ${doc.title}`);
            opt.value = String(doc.id);
            if (init.legalDocumentId && String(doc.id) === String(init.legalDocumentId)) opt.selected = true;
            bSel.append(opt);
          }

          const roleSel = el('select');
          roleSel.setAttribute('data-basis-role', '1');
          roleSel.style.width = 'auto';
          for (const [rv, rl] of [['primary', 'Căn cứ chính'], ['supporting', 'Căn cứ liên quan']]) {
            const o = el('option', rl);
            o.value = rv;
            if ((init.basisRole || 'primary') === rv) o.selected = true;
            roleSel.append(o);
          }

          const btnDel = el('button', '✕', 'btn-compact');
          btnDel.type = 'button';
          btnDel.title = 'Xóa dòng văn bản này';
          btnDel.onclick = () => {
            if (basisWrap.querySelectorAll('.basis-row-item').length > 1) {
              row.remove();
            } else {
              bSel.value = '';
              fNewNum.inp.value = '';
              fNewTitle.inp.value = '';
            }
            markMissingFields();
            setDetailDirty(true);
          };

          topRow.append(roleSel, btnDel);
          const bLb = el('label', 'Chọn văn bản có sẵn');
          bLb.append(bSel);
          const fNewNum = mkInput('Hoặc nhập số hiệu văn bản mới (nếu chưa có trong danh sách)', 'newBasisNumber', '');
          fNewNum.inp.setAttribute('data-basis-num', '1');
          fNewNum.inp.placeholder = 'VD: 123/2025/NĐ-CP hoặc Luật Hôn nhân và gia đình 2014';
          const fNewTitle = mkInput('Tên văn bản mới (tùy chọn)', 'newBasisTitle', '');
          fNewTitle.inp.setAttribute('data-basis-title', '1');
          fNewTitle.inp.placeholder = 'Tên đầy đủ của văn bản căn cứ';

          row.append(topRow, bLb, fNewNum.lb, fNewTitle.lb);
          basisWrap.append(row);
        };

        const existingBases = Array.isArray(d.legalBases) && d.legalBases.length ? d.legalBases : [{}];
        for (const b of existingBases) addBasisRow(b);

        const btnAddBasis = el('button', '+ Thêm văn bản căn cứ', 'btn-compact');
        btnAddBasis.type = 'button';
        btnAddBasis.onclick = () => { addBasisRow({ basisRole: 'supporting' }); markMissingFields(); };

        basisBox.append(basisWrap, btnAddBasis);
        form.append(basisBox);
      }

      // Domain-specific fields
      if (d.domainCode === 'LEGAL') {
        const ben = d.benefit || {};
        form.append(
          mkInput('Đối tượng thụ hưởng', 'beneficiaryGroup', ben.beneficiaryGroup || '').lb,
          mkArea('Quyền lợi & điều kiện áp dụng', 'entitlementText', ben.entitlementText || '', 3).lb,
          mkArea('Hướng dẫn thực hiện', 'claimGuidance', ben.claimGuidance || '', 3).lb,
        );
      } else if (d.domainCode === 'ADMIN') {
        const proc = d.procedure || {};
        form.append(
          mkInput('Mã thủ tục hành chính', 'procedureCode', proc.procedureCode || '').lb,
          mkArea('Điều kiện thực hiện', 'eligibilityNote', proc.eligibilityNote || '', 2).lb,
          mkInput('Thời hạn giải quyết', 'processingTime', proc.processingTime || '').lb,
          mkArea('Kết quả giải quyết', 'resultDescription', proc.resultDescription || '', 2).lb,
        );
      } else if (d.domainCode === 'SCAM') {
        const scam = d.scam || {};
        const sevLb = el('label', 'Mức độ nguy hiểm');
        const sevSel = el('select');
        sevSel.name = 'severity';
        sevSel.setAttribute('data-field', 'severity');
        const sevNames = { low: 'Thấp', medium: 'Trung bình', high: 'Cao', critical: 'Rất nghiêm trọng' };
        for (const s of ['low', 'medium', 'high', 'critical']) {
          const opt = el('option', sevNames[s] || s);
          opt.value = s;
          if (s === (scam.severity || 'high')) opt.selected = true;
          sevSel.append(opt);
        }
        sevLb.append(sevSel);
        form.append(
          sevLb,
          mkArea('Thủ đoạn lừa đảo', 'mechanism', scam.mechanism || '', 2).lb,
          mkArea('Hướng dẫn xử lý khẩn cấp', 'immediateActions', scam.immediateActions || '', 3).lb,
          mkArea('Hướng dẫn phòng tránh & báo cáo', 'reportingGuidance', scam.reportingGuidance || '', 2).lb,
        );
      }

      // Dữ liệu có cấu trúc bắt buộc trước khi duyệt (phạm vi; bước + nơi nộp; điều kiện; dấu hiệu).
      appendStructureFields(form, d.domainCode, {
        scopeKind: d.scopeKind || 'nationwide',
        adminUnitId: d.scopeAdminUnitId || '',
        steps: (d.steps || []).map((x) => (x.title && x.instruction && x.title !== x.instruction ? `${x.title}: ${x.instruction}` : x.instruction || x.title)).join('\n'),
        officeOrganizationId: d.offices?.[0]?.organizationId || '',
        submissionChannel: d.offices?.[0]?.submissionChannel || 'truc_tiep',
        officeInstructions: d.offices?.[0]?.instructions || '',
        requirements: (d.requirements || []).map(requirementLine).join('\n'),
        fees: (d.fees || []).map((x) => (x.amount !== null && x.amount !== undefined && x.amount !== '' ? `${x.pricingRule || x.feeKind} | ${Number(x.amount)}` : (x.pricingRule || x.feeKind))).join('\n'),
        conditions: (d.conditions || []).map((x) => x.conditionText).join('\n'),
        indicators: (d.indicators || []).map((x) => x.description).join('\n') || (d.scam?.warningSigns || ''),
      });

      const origSnapshot = {
        title: d.title || '',
        summary: d.summary || '',
        bodyMarkdown: d.bodyMarkdown || '',
        effectiveFrom: d.effectiveFrom ? String(d.effectiveFrom).slice(0, 10) : '',
        effectiveTo: d.effectiveTo ? String(d.effectiveTo).slice(0, 10) : '',
      };

      const onEditChange = () => {
        setDetailDirty(true);
        prevTitle.textContent = fTitle.inp.value;
        prevSum.textContent = fSum.ta.value;
        prevBody.textContent = fBody.ta.value;
        const changed = [];
        if (fTitle.inp.value !== origSnapshot.title) changed.push('Tiêu đề');
        if (fSum.ta.value !== origSnapshot.summary) changed.push('Tóm tắt');
        if (fBody.ta.value !== origSnapshot.bodyMarkdown) changed.push('Nội dung');
        if (fEffFrom && fEffFrom.inp.value !== origSnapshot.effectiveFrom) changed.push('Ngày hiệu lực');
        if (fEffTo && fEffTo.inp.value !== origSnapshot.effectiveTo) changed.push('Ngày hết hiệu lực');
        diffBox.textContent = changed.length ? `Đã thay đổi: ${changed.join(', ')}` : 'Chưa có trường chính nào thay đổi.';
      };
      const markMissingFields = () => {
        for (const h of form.querySelectorAll('.field-missing-hint')) h.remove();
        for (const inp of form.querySelectorAll('.field-missing')) inp.classList.remove('field-missing');

        const reqFields = isScam ? ['title', 'summary', 'bodyMarkdown'] : ['title', 'summary', 'bodyMarkdown', 'effectiveFrom'];
        if (d.domainCode === 'ADMIN') {
          reqFields.push('procedureCode', 'processingTime', 'resultDescription', 'steps');
        } else if (d.domainCode === 'LEGAL') {
          reqFields.push('beneficiaryGroup', 'entitlementText', 'conditions');
        } else if (d.domainCode === 'SCAM') {
          reqFields.push('mechanism', 'immediateActions', 'reportingGuidance', 'indicators');
        }
        if (d.domainCode === 'LEGAL' || d.domainCode === 'ADMIN') {
          const hasAnyBasis = Array.from(form.querySelectorAll('.basis-row-item')).some((row) => {
            const selVal = row.querySelector('[data-basis-select]')?.value?.trim();
            const numVal = row.querySelector('[data-basis-num]')?.value?.trim();
            return Boolean(selVal || numVal);
          });
          if (!hasAnyBasis) reqFields.push('basisDocumentId');
        }

        let missingCount = 0;
        for (const name of reqFields) {
          const field = form.querySelector(`[name="${name}"]`);
          if (!field) continue;
          if (!String(field.value || '').trim()) {
            missingCount++;
            field.classList.add('field-missing');
            const hint = el('div', '* Cần điền thông tin bắt buộc này', 'field-missing-hint');
            field.parentElement?.append(hint);
          }
        }
        return missingCount;
      };
      markMissingFields();

      form.addEventListener('input', () => { onEditChange(); markMissingFields(); });
      form.addEventListener('change', () => { onEditChange(); markMissingFields(); });

      let editorToastTimer = null;
      const toastAnchor = el('div', undefined, 'editor-action-anchor');
      const localToast = el('div', undefined, 'editor-local-toast');
      localToast.hidden = true;
      localToast.setAttribute('aria-live', 'polite');
      localToast.setAttribute('role', 'status');
      toastAnchor.append(localToast);

      const hideLocalToast = () => {
        if (editorToastTimer) {
          clearInterval(editorToastTimer);
          clearTimeout(editorToastTimer);
          editorToastTimer = null;
        }
        localToast.hidden = true;
        localToast.classList.remove('warn', 'err');
        localToast.replaceChildren();
      };

      const showLocalToast = (titleText, subText = '', kind = 'ok', autoHideMs = 4000, actionEl = null) => {
        hideLocalToast();
        if (kind === 'warn') localToast.classList.add('warn');
        else if (kind === 'err') localToast.classList.add('err');
        const copy = el('div', undefined, 'toast-copy');
        copy.append(el('strong', titleText));
        if (subText) copy.append(el('span', subText));
        const acts = el('div', undefined, 'toast-actions');
        if (actionEl) acts.append(actionEl);
        const btnX = el('button', '✕', 'btn-compact');
        btnX.type = 'button';
        btnX.setAttribute('aria-label', 'Đóng thông báo');
        btnX.onclick = hideLocalToast;
        acts.append(btnX);
        localToast.replaceChildren(copy, acts);
        localToast.hidden = false;
        if (autoHideMs > 0) {
          editorToastTimer = setTimeout(hideLocalToast, autoHideMs);
        }
      };

      const startSubmitUndoToast = (versionId, submitRes, btnSubmitRef) => {
        hideLocalToast();
        const expiresMs = new Date(submitRes.undoExpiresAt).getTime();
        const trackDesc = submitRes.reviewTrack === 'nhanh'
          ? 'Luồng nhanh (rủi ro thấp — chuyển Người phê duyệt).'
          : 'Luồng cần xác minh (rủi ro cao — chuyển Kiểm duyệt viên).';
        const copy = el('div', undefined, 'toast-copy');
        copy.append(
          el('strong', 'Đã gửi kiểm duyệt thành công.'),
          el('span', `${trackDesc} Hoàn tác trong vòng 30 giây.`),
        );
        const countBadge = el('span', '30s', 'undo-countdown');
        const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
        btnUndo.type = 'button';
        btnUndo.onclick = async () => {
          btnUndo.disabled = true;
          try {
            const undoRes = await api(`/api/admin/content/${versionId}/undo-submit`, {
              method: 'POST',
              body: JSON.stringify({ undoToken: submitRes.undoToken }),
            });
            hideLocalToast();
            const restoredStatus = undoRes?.status || submitRes.previousStatus || 'draft';
            d.editorialStatus = restoredStatus;
            if (state.detailData) state.detailData.editorialStatus = restoredStatus;
            const isReadOnlyForEditBtn = !hasAnyRole('editor', 'admin');
      const btnStartEditHeader = byId('btnStartEdit');
      if (btnStartEditHeader) btnStartEditHeader.hidden = isReadOnlyForEditBtn;
      syncDetailHeaderSubmitBtn(d);
      const metaBadges = byId('detailMetaBadges');
            if (metaBadges) {
              metaBadges.replaceChildren(
                el('span', d.domainCode, 'badge ' + d.domainCode),
                el('span', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack), 'badge ' + docStatusClass(d.editorialStatus, d.withdrawnAt)),
                el('span', `v${d.versionNo}`, 'badge badge-info'),
              );
            }
            renderWorkflow(d);
            if (btnSubmitRef) {
              btnSubmitRef.hidden = false;
              btnSubmitRef.disabled = state.detailDirty;
            }
            if (state.section === 'knowledge') void loadKnowledge();
            else if (state.section === 'workflow') void loadWorkflowQueue();
            const restoredLabel = restoredStatus === 'published' && d.withdrawnAt ? 'Đã gỡ công bố' : 'Bản nháp';
            showLocalToast('Đã hoàn tác gửi kiểm duyệt.', `Tài liệu đã quay về trạng thái ${restoredLabel} và giữ nguyên nội dung đã lưu.`, 'ok', 5000);
          } catch (err) {
            showLocalToast('Không thể hoàn tác gửi kiểm duyệt.', err.message, 'err', 7000);
          }
        };
        const btnX = el('button', '✕', 'btn-compact');
        btnX.type = 'button';
        btnX.setAttribute('aria-label', 'Đóng thông báo');
        btnX.onclick = hideLocalToast;
        const acts = el('div', undefined, 'toast-actions');
        acts.append(countBadge, btnUndo, btnX);
        localToast.replaceChildren(copy, acts);
        localToast.hidden = false;

        const tick = () => {
          const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
          countBadge.textContent = `${rem}s`;
          if (rem <= 0) {
            hideLocalToast();
          }
        };
        tick();
        editorToastTimer = setInterval(tick, 500);
      };

      const bar = el('div', undefined, 'sticky-action-bar');
      const btnSave = el('button', t('Lưu thay đổi', 'Save Changes'), 'primary');
      btnSave.type = 'submit';

      const canSubmitStatus = () => d.editorialStatus === 'draft' || (d.editorialStatus === 'published' && Boolean(d.withdrawnAt));

      const btnSubmitReview = el('button', 'Gửi kiểm duyệt', 'btn-submit-review');
      btnSubmitReview.type = 'button';
      btnSubmitReview.hidden = !canSubmitStatus();
      btnSubmitReview.disabled = state.detailDirty;

      const dirtyHint = el('span', 'Lưu thay đổi mới trước khi gửi kiểm duyệt.', 'save-dirty-hint');
      dirtyHint.hidden = true;

      const syncSubmitBtnState = () => {
        const eligible = canSubmitStatus();
        btnSubmitReview.hidden = !eligible;
        btnSubmitReview.disabled = !eligible || state.detailDirty;
        dirtyHint.hidden = !eligible || !state.detailDirty;
      };

      const btnCancel = el('button', 'Đóng chỉnh sửa');
      btnCancel.type = 'button';

      btnCancel.onclick = () => {
        setDetailDirty(false);
        renderDetailTab('content');
      };

      const canDeleteDraft = (d.editorialStatus === 'draft' || d.editorialStatus === 'rejected') && !d.publishedAt;
      const btnDeleteDraft = el('button', '🗑 Xóa bản nháp', 'btn-delete-draft');
      btnDeleteDraft.type = 'button';
      btnDeleteDraft.hidden = !canDeleteDraft;
      btnDeleteDraft.onclick = async () => {
        await handleDeleteDraft(d.versionId, d.businessCode, d.supersedesVersionId || null);
      };

      form.addEventListener('input', syncSubmitBtnState);
      form.addEventListener('change', syncSubmitBtnState);

      const collectPayload = () => {
        const fd = new FormData(form);
        const payload = Object.fromEntries(fd.entries());
        payload.autoCreateDraft = !(d.editorialStatus === 'published' && d.withdrawnAt);
        if (isScam && !payload.effectiveFrom) {
          payload.effectiveFrom = d.effectiveFrom ? String(d.effectiveFrom).slice(0, 10) : new Date().toISOString().slice(0, 10);
        }
        if (d.contentSha256) payload.expectedSha256 = d.contentSha256;
        if (d.domainCode === 'LEGAL' || d.domainCode === 'ADMIN') {
          payload.basisItems = Array.from(form.querySelectorAll('.basis-row-item')).map((row) => ({
            legalDocumentId: row.querySelector('[data-basis-select]')?.value?.trim() || '',
            newBasisNumber: row.querySelector('[data-basis-num]')?.value?.trim() || '',
            newBasisTitle: row.querySelector('[data-basis-title]')?.value?.trim() || '',
            basisRole: row.querySelector('[data-basis-role]')?.value || 'supporting',
          })).filter((x) => x.legalDocumentId || x.newBasisNumber);
        }
        return payload;
      };

      let stdAutosave = null;
      const doSave = async (saveOpts = {}) => {
        const silent = Boolean(saveOpts && saveOpts.silent);
        const missing = markMissingFields();
        const tVal = String(fTitle.inp.value || '').trim();
        const sVal = String(fSum.ta.value || '').trim();
        const bVal = String(fBody.ta.value || '').trim();
        if (tVal.length < 3 || tVal.length > 2000 || sVal.length < 10 || bVal.length < 10) {
          const msg = 'Tiêu đề phải từ 3 đến 2.000 ký tự, Tóm tắt tối thiểu 10 ký tự và Nội dung tối thiểu 10 ký tự.';
          if (saveOpts) saveOpts.error = msg;
          if (!silent) showLocalToast(
            'Không thể lưu thay đổi.',
            msg,
            'err',
            6000,
          );
          return false;
        }
        try {
          const payload = collectPayload();
          const res = await api(`/api/admin/content/${d.versionId}/save-draft`, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          setDetailDirty(false);
          origSnapshot.title = fTitle.inp.value;
          origSnapshot.summary = fSum.ta.value;
          origSnapshot.bodyMarkdown = fBody.ta.value;
          origSnapshot.effectiveFrom = fEffFrom ? fEffFrom.inp.value : origSnapshot.effectiveFrom;
          origSnapshot.effectiveTo = fEffTo ? fEffTo.inp.value : origSnapshot.effectiveTo;
          d.title = fTitle.inp.value;
          d.summary = fSum.ta.value;
          d.bodyMarkdown = fBody.ta.value;
          if (fEffFrom && fEffFrom.inp.value) d.effectiveFrom = fEffFrom.inp.value;
          if (fEffTo && fEffTo.inp.value) d.effectiveTo = fEffTo.inp.value;
          if (res.contentSha256) {
            d.contentSha256 = res.contentSha256;
            if (state.detailData) state.detailData.contentSha256 = res.contentSha256;
          }
          if (res.lastEditedAt) {
            d.lastEditedAt = res.lastEditedAt;
            if (state.detailData) state.detailData.lastEditedAt = res.lastEditedAt;
            if (d.itemId) {
              const editedCell = document.querySelector(`td[data-edited-item="${d.itemId}"]`);
              if (editedCell) editedCell.textContent = fmtVnDateTime(res.lastEditedAt);
            }
          }
          diffBox.textContent = 'Chưa có trường chính nào thay đổi.';
          if (res.versionId && Number(res.versionId) !== Number(d.versionId)) {
            d.versionId = Number(res.versionId);
            if (state.detailData) state.detailData.versionId = Number(res.versionId);
            byId('detailId').textContent = `#${res.versionId}`;
          }
          const prevStatusStd = d.editorialStatus;
          if (!res.editedWhileWithdrawn) {
            d.editorialStatus = 'draft';
            if (state.detailData) state.detailData.editorialStatus = 'draft';
          }
          const statusChangedStd = prevStatusStd !== d.editorialStatus;
          if (state.detailData) {
            state.detailData.title = d.title;
            state.detailData.summary = d.summary;
            state.detailData.bodyMarkdown = d.bodyMarkdown;
            state.detailData.effectiveFrom = d.effectiveFrom;
            state.detailData.effectiveTo = d.effectiveTo;
          }
          if (!silent || statusChangedStd) {
            const isReadOnlyForEditBtn = !hasAnyRole('editor', 'admin');
            const btnStartEditHeader = byId('btnStartEdit');
            if (btnStartEditHeader) btnStartEditHeader.hidden = isReadOnlyForEditBtn;
            const metaBadges = byId('detailMetaBadges');
            if (metaBadges) {
              metaBadges.replaceChildren(
                el('span', d.domainCode, 'badge ' + d.domainCode),
                el('span', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack), 'badge ' + docStatusClass(d.editorialStatus, d.withdrawnAt)),
                el('span', `v${d.versionNo}`, 'badge badge-info'),
              );
            }
            renderWorkflow(d);
          }
          syncSubmitBtnState();
          if (!silent) {
            if (state.section === 'knowledge') void loadKnowledge();
            else if (state.section === 'workflow') void loadWorkflowQueue();
          }
          if (!silent) {
            if (res.editedWhileWithdrawn) {
              showLocalToast('Đã lưu thay đổi thành công', `Tài liệu #${res.versionId} (Đã gỡ công bố) đã được cập nhật vào cơ sở dữ liệu.`, 'ok', 4500);
            } else if (missing > 0) {
              showLocalToast('Đã lưu thay đổi thành công', `Còn ${missing} trường khuyến nghị cần bổ sung trước khi gửi kiểm duyệt.`, 'warn', 5000);
            } else {
              showLocalToast('Đã lưu thay đổi thành công', '', 'ok', 4000);
            }
          }
          if (typeof window.__gdsRefreshBatchResults === 'function') void window.__gdsRefreshBatchResults(d.versionId);
          return true;
        } catch (err) {
          setDetailDirty(true);
          syncSubmitBtnState();
          if (saveOpts) saveOpts.error = err?.message || String(err);
          if (!silent) showLocalToast('Không thể lưu thay đổi.', err.message, 'err', 7000);
          return false;
        }
      };

      stdAutosave = createAutosaveUI(el, d.versionId, () => collectPayload(), doSave, () => syncSubmitBtnState());
      form.addEventListener('input', () => { setDetailDirty(true); syncSubmitBtnState(); stdAutosave.schedule(); });
      form.addEventListener('change', () => { setDetailDirty(true); syncSubmitBtnState(); stdAutosave.schedule(); });
      state.activeSaveFn = () => stdAutosave.flush();

      btnSubmitReview.onclick = async () => {
        if (state.detailDirty || !canSubmitStatus()) return;
        const ok = await askConfirm({
          title: 'Xác nhận gửi kiểm duyệt',
          message: 'Bạn có chắc chắn muốn gửi tài liệu này để kiểm duyệt không?',
        });
        if (!ok) return;
        btnSubmitReview.disabled = true;
        const wasRejectedStd = d.editorialStatus === 'rejected';
        try {
          const res = await api(`/api/admin/content/${d.versionId}/submit`, {
            method: 'POST',
            body: JSON.stringify({
              reason: 'Gửi kiểm duyệt từ biểu mẫu chỉnh sửa tài liệu',
              skipAutoCheck: true,
            }),
          });
          if (wasRejectedStd) {
            const submittedVersionId = d.versionId;
            clearAndCloseDetailPanel();
            if (state.section === 'knowledge') await loadKnowledge();
            else if (state.section === 'workflow') await loadWorkflowQueue();
            void refreshNavCounts();
            if (res?.undoToken) showSubmitUndoViewportToast(submittedVersionId, res);
            else showViewportToast('Đã gửi kiểm duyệt thành công.', '', 5000);
            return;
          }
          d.editorialStatus = 'review';
          if (state.detailData) state.detailData.editorialStatus = 'review';
          const isReadOnlyForEditBtn = !hasAnyRole('editor', 'admin');
      const btnStartEditHeader = byId('btnStartEdit');
      if (btnStartEditHeader) btnStartEditHeader.hidden = isReadOnlyForEditBtn;
      syncDetailHeaderSubmitBtn(d);
      const metaBadges = byId('detailMetaBadges');
          if (metaBadges) {
            metaBadges.replaceChildren(
              el('span', d.domainCode, 'badge ' + d.domainCode),
              el('span', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack), 'badge ' + docStatusClass(d.editorialStatus, d.withdrawnAt)),
              el('span', `v${d.versionNo}`, 'badge badge-info'),
            );
          }
          renderWorkflow(d);
          syncSubmitBtnState();
          if (state.section === 'knowledge') void loadKnowledge();
          else if (state.section === 'workflow') void loadWorkflowQueue();
          if (res?.undoToken) {
            startSubmitUndoToast(d.versionId, res, btnSubmitReview);
          } else {
            showLocalToast('Đã gửi kiểm duyệt thành công.', '', 'ok', 4500);
          }
        } catch (err) {
          btnSubmitReview.disabled = state.detailDirty;
          showLocalToast('Không thể gửi kiểm duyệt.', err.message, 'err', 6000);
        }
      };

      form.onsubmit = async (e) => {
        e.preventDefault();
        await stdAutosave.flush();
      };

      bar.append(toastAnchor, stdAutosave.el, btnSubmitReview, btnDeleteDraft, btnCancel, dirtyHint);
      form.append(bar);
      split.append(form, preview);
      body.append(split);
      return;
    }

    if (tabName === 'validity') {
      const box = el('div', undefined, 'detail-box');
      box.append(
        el('div', 'Thông tin hiệu lực phiên bản', 'k'),
        el('div', `Từ ngày: ${fmtShortDate(d.effectiveFrom)} · Đến ngày: ${fmtShortDate(d.effectiveTo)} · Hậu kiểm kế tiếp: ${fmtShortDate(d.nextReviewAt)}`, 'v'),
      );
      body.append(box);

      const bases = d.legalBases || [];
      const bWrap = el('div', undefined, 'panel');
      bWrap.style.marginTop = '12px';
      bWrap.append(el('h3', `Văn bản pháp lý làm căn cứ (${bases.length})`));
      if (!bases.length) {
        bWrap.append(el('p', 'Chưa liên kết văn bản pháp lý làm căn cứ.', 'muted'));
      } else {
        for (const lb of bases) {
          bWrap.append(el('div', `${lb.documentNumber || '—'} — ${lb.title} (${lb.basisRole || 'căn cứ'}) · ${lb.statusNote || ''}`, 'detail-box'));
        }
      }
      const btnGoVal = el('button', 'Mở lập phiếu rà soát hiệu lực →', 'primary');
      btnGoVal.type = 'button';
      btnGoVal.style.marginTop = '10px';
      btnGoVal.onclick = () => {
        switchSection('validity');
        const sel = byId('validityVersionSelect');
        if (sel) sel.value = String(d.versionId);
      };
      bWrap.append(btnGoVal);
      body.append(bWrap);
      return;
    }

    if (tabName === 'links') {
      const red = '#b91c1c';
      const amber = '#b45309';
      const LINK_CHECK_LABELS = {
        OK: ['✔ Đúng bài', '#15803d'],
        PARTIAL: ['Cần đọc đối chiếu', amber],
        MISMATCH: ['✖ Không thấy khớp bài', red],
        UNREADABLE: ['Chưa đọc được, xem tay', amber],
        HOMEPAGE: ['✖ Chỉ là trang chủ', red],
        WRONG_PAGE: ['✖ Bị đẩy về trang chủ', red],
        SOFT_404: ['✖ Link hỏng', red],
        BROKEN_404: ['✖ Link hỏng', red],
        DNS_ERROR: ['✖ Sai tên miền', red],
        INVALID_URL: ['✖ Địa chỉ sai', red],
        NON_HTTPS: ['Đúng bài, chưa có HTTPS', amber],
        RESTRICTED_403: ['Bị chặn, xem tay', amber],
      };
      body.append(el('div', 'Đang tải danh sách đường dẫn & minh chứng...', 'notice'));
      void (async () => {
        try {
          const linkData = await api(`/api/admin/content/${d.versionId}/links`);
          body.replaceChildren();
          const topBar = el('div', undefined, 'section-head');
          topBar.append(el('h3', 'Đường dẫn nguồn & minh chứng'));
          const linkLocalMsg = el('div', undefined, 'notice err');
          linkLocalMsg.hidden = true;
          linkLocalMsg.style.margin = '0 0 10px';
          const showLinkMsg = (msg, kind = 'err') => {
            linkLocalMsg.className = `notice ${kind}`;
            linkLocalMsg.textContent = msg;
            linkLocalMsg.hidden = false;
          };

          const btnCheckAll = el('button', 'Kiểm tra tất cả link', 'primary');
          btnCheckAll.type = 'button';
          btnCheckAll.onclick = async () => {
            btnCheckAll.disabled = true;
            btnCheckAll.textContent = 'Đang kiểm tra link...';
            linkLocalMsg.hidden = true;
            try {
              const r = await api(`/api/admin/content/${d.versionId}/links/check`, { method: 'POST', body: '{}' });
              renderDetailTab('links');
              showViewportToast(`Đã kiểm tra ${r.checkedCount} đường dẫn.`, '', 4000);
            } catch (err) {
              btnCheckAll.disabled = false;
              btnCheckAll.textContent = 'Kiểm tra tất cả link';
              showLinkMsg(err.message || 'Không thể kiểm tra đường dẫn (kiểm tra quyền của tài khoản).', 'err');
            }
          };
          topBar.append(btnCheckAll);
          body.append(topBar, linkLocalMsg);
          const checkNote = el('p', 'Kiểm tra link mở trang và so tiêu đề, số hiệu với tài liệu này. Kết quả chỉ để gợi ý: vẫn phải bấm mở link để đối chiếu nội dung trước khi xác minh.', 'sub');
          checkNote.style.margin = '0 0 10px';
          body.append(checkNote);

          const wrap = el('div', undefined, 'tablewrap');
          const tbl = el('table');
          const thead = el('thead');
          const htr = el('tr');
          for (const h of ['Nguồn & Vai trò', 'URL hiện tại', 'Kiểm tra link', 'Xác minh', 'Thao tác']) {
            htr.append(el('th', h));
          }
          thead.append(htr);
          const tb = el('tbody');
          for (const l of linkData.links || []) {
            const tr = el('tr');
            const tdSrc = el('td');
            tdSrc.append(el('strong', l.sourceTitle || 'Nguồn'), el('div', `${l.evidenceRole} · ${l.trustTier || ''}`, 'sub'));
            const tdUrl = el('td');
            const a = document.createElement('a');
            a.href = l.url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = l.url;
            tdUrl.append(a);
            const lc = l.lastCheck;
            const tdChk = el('td', lc ? '' : 'Chưa kiểm tra');
            if (lc) {
              const [label, color] = LINK_CHECK_LABELS[lc.status] || ['Chưa rõ, xem tay', '#b45309'];
              const head = el('strong', label);
              head.style.color = color;
              tdChk.append(head, el('div', lc.message, 'sub'));
            }
            if (l.manualCheck) {
              const done = el('div', `✓ Đã kiểm tra thủ công: ${l.manualCheck.by}, ${new Date(l.manualCheck.at).toLocaleString('vi-VN')}`, 'sub');
              done.style.color = '#15803d';
              done.style.fontWeight = '600';
              tdChk.append(done);
            }
            tdChk.style.maxWidth = '320px';
            tdChk.style.whiteSpace = 'normal';
            const tdVer = el('td', l.verificationDecision || 'needs_review', 'cell-nowrap');
            const tdAct = el('td', undefined, 'cell-nowrap');
            const acts = el('div', undefined, 'inline-actions');
            const rowErr = el('div', '', 'sub');
            rowErr.style.color = '#dc2626';
            rowErr.style.marginTop = '4px';
            rowErr.style.whiteSpace = 'normal';
            rowErr.style.maxWidth = '240px';
            rowErr.hidden = true;
            const btnChk = el('button', 'Kiểm tra link', 'btn-compact');
            btnChk.type = 'button';
            btnChk.onclick = async () => {
              btnChk.disabled = true;
              rowErr.hidden = true;
              try {
                await api(`/api/admin/content/${d.versionId}/links/check`, {
                  method: 'POST',
                  body: JSON.stringify({ url: l.url }),
                });
                renderDetailTab('links');
              } catch (err) {
                btnChk.disabled = false;
                rowErr.textContent = err.message || 'Tài khoản không có quyền kiểm tra link.';
                rowErr.hidden = false;
                showLinkMsg(err.message || 'Tài khoản không có quyền kiểm tra link.', 'err');
              }
            };
            const btnRep = el('button', 'Thay thế URL', 'btn-compact primary');
            btnRep.type = 'button';
            btnRep.onclick = async () => {
              const newUrl = await askConfirm({
                title: 'Thay thế đường dẫn nguồn',
                message: `Nhập URL mới thay thế cho ${l.url}:`,
                requireText: '',
                placeholder: 'https://...',
              });
              if (!newUrl) return;
              try {
                const res = await api(`/api/admin/content/${d.versionId}/links/update`, {
                  method: 'POST',
                  body: JSON.stringify({
                    action: 'replace',
                    snapshotId: l.snapshotId,
                    url: newUrl,
                    sourceTitle: l.sourceTitle,
                    evidenceRole: l.evidenceRole,
                    reason: 'Cập nhật đường dẫn mới từ Admin',
                  }),
                });
                showAlert(`Đã lưu đường dẫn mới (trạng thái cần xác minh: ${res.verificationDecision}).`, 'ok');
                await openDetail(res.versionId, 'links');
              } catch (err) {
                showAlert(err.message, 'error');
              }
            };
            acts.append(btnChk);
            const btnSeen = el('button', 'Tôi đã mở và kiểm tra', 'btn-compact');
            btnSeen.type = 'button';
            btnSeen.title = 'Ghi nhận bạn đã tự mở link này và thấy đúng. Không thay cho bước đối chiếu nguồn của người duyệt.';
            btnSeen.onclick = async () => {
              btnSeen.disabled = true;
              rowErr.hidden = true;
              try {
                await api(`/api/admin/content/${d.versionId}/links/manual-check`, { method: 'POST', body: JSON.stringify({ url: l.url }) });
                renderDetailTab('links');
              } catch (err) {
                btnSeen.disabled = false;
                rowErr.textContent = err.message || 'Không ghi nhận được.';
                rowErr.hidden = false;
              }
            };
            if (hasAnyRole('editor', 'reviewer', 'admin')) acts.append(btnSeen);
            const btnDel = el('button', 'Xóa link', 'danger btn-compact');
            btnDel.type = 'button';
            btnDel.onclick = async () => {
              const f = await askForm({
                title: 'Xóa link nguồn',
                message: `Gỡ link này khỏi tài liệu: ${l.url}` + (d.editorialStatus === 'published' ? ' Bài đã công bố nên việc xóa được ghi vào một bản nháp mới, bản đang hiển thị chưa đổi.' : ''),
                fields: [{ name: 'reason', kind: 'textarea', label: 'Lý do xóa', minLength: 5 }],
                okText: 'Xóa link',
              });
              if (!f) return;
              btnDel.disabled = true;
              try {
                const res = await api(`/api/admin/content/${d.versionId}/links/update`, {
                  method: 'POST',
                  body: JSON.stringify({ action: 'remove', snapshotId: l.snapshotId, reason: f.reason }),
                });
                showViewportToast('Đã xóa link nguồn.', '', 4000);
                await openDetail(res.versionId, 'links');
              } catch (err) {
                btnDel.disabled = false;
                showLinkMsg(err.message || 'Không xóa được link.', 'err');
              }
            };
            if (hasAnyRole('editor', 'admin')) acts.append(btnRep, btnDel);
            tdAct.append(acts, rowErr);
            tr.append(tdSrc, tdUrl, tdChk, tdVer, tdAct);
            tb.append(tr);
          }
          if (!(linkData.links || []).length) {
            const tr = el('tr');
            const td = el('td', 'Chưa có đường dẫn nguồn nào.');
            td.colSpan = 5;
            tr.append(td);
            tb.append(tr);
          }
          tbl.append(thead, tb);
          wrap.append(tbl);
          body.append(wrap);

          // Form thêm nguồn mới (chỉ hiện với Biên tập viên / Quản trị viên)
          if (!hasAnyRole('editor', 'admin')) {
            body.append(el('div', 'Chế độ chỉ đọc: nếu phát hiện nguồn sai hoặc thiếu, hãy dùng thao tác "Trả lại chỉnh sửa" hoặc "Yêu cầu xác minh bổ sung".', 'notice'));
            return;
          }
          const addForm = el('form', undefined, 'panel form-grid');
          addForm.style.marginTop = '12px';
          addForm.append(el('h3', 'Thêm đường dẫn nguồn bổ sung', 'span-full'));
          const inpUrl = document.createElement('input');
          inpUrl.type = 'url';
          inpUrl.required = true;
          inpUrl.placeholder = 'https://...';
          const lbU = el('label', 'URL nguồn mới *', 'span-full');
          lbU.append(inpUrl);
          const inpTit = document.createElement('input');
          inpTit.placeholder = 'VD: Cổng Dịch vụ công Quốc gia';
          const lbT = el('label', 'Tên nguồn');
          lbT.append(inpTit);
          const inpReason = document.createElement('input');
          inpReason.required = true;
          inpReason.minLength = 5;
          inpReason.placeholder = 'VD: Bổ sung văn bản hướng dẫn mới nhất';
          const lbR = el('label', 'Lý do thêm nguồn *');
          lbR.append(inpReason);
          const btnAdd = el('button', 'Thêm nguồn (cần xác minh)', 'primary');
          btnAdd.type = 'submit';
          addForm.append(lbU, lbT, lbR, btnAdd);
          addForm.onsubmit = async (e) => {
            e.preventDefault();
            try {
              const res = await api(`/api/admin/content/${d.versionId}/links/update`, {
                method: 'POST',
                body: JSON.stringify({
                  action: 'add',
                  url: inpUrl.value.trim(),
                  sourceTitle: inpTit.value.trim(),
                  reason: inpReason.value.trim(),
                }),
              });
              showAlert('Đã thêm đường dẫn nguồn mới và đánh dấu cần xác minh.', 'ok');
              await openDetail(res.versionId, 'links');
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          body.append(addForm);
        } catch (err) {
          body.replaceChildren(el('div', err.message, 'notice error'));
        }
      })();
      return;
    }

    if (tabName === 'issues') {
      const issData = state.detailIssues;
      if (hasAnyRole('reviewer') && d.editorialStatus === 'review' && d.reviewTrack !== 'nhanh' && window.GdsReviewerPanel) {
        const uidNow = Number(state.user?.id || 0);
        const selfBlocked = !canManageUsers() && (uidNow === Number(d.createdBy) || uidNow === Number(d.submittedBy) || uidNow === Number(d.contentCheckedBy));
        const slot = el('div');
        body.prepend(slot);
        void window.GdsReviewerPanel.renderChecklistPanel({
          d,
          el,
          api,
          askForm,
          askConfirm,
          canAct: !selfBlocked,
          onStatusChanged: async () => {
            await openDetail(d.versionId, 'overview', { preserveScroll: true });
            void loadKnowledge();
            void loadWorkflowQueue();
          },
        }).then((panelEl) => slot.replaceChildren(panelEl));
      }
      if (!issData) {
        body.append(el('div', 'Đang phân tích sai sót & gợi ý...', 'notice'));
        return;
      }
      const sum = el(
        'div',
        `Phát hiện ${issData.activeCount} vấn đề đang mở (${issData.criticalCount} nghiêm trọng, ${issData.highCount} cao) trên tổng ${issData.totalCount} mục kiểm tra.`,
        issData.activeCount > 0 ? 'notice warn' : 'notice ok',
      );
      body.append(sum);
      for (const iss of issData.issues || []) {
        const card = el('div', undefined, `issue-card sev-${iss.severity}${iss.dismissed ? ' dismissed' : ''}`);
        card.append(
          el('strong', `[${iss.severity.toUpperCase()}] ${iss.title}`),
          el('div', `Hiện tại: ${iss.currentValue} · Nguyên nhân: ${iss.cause}`, 'sub'),
          el('div', `Ảnh hưởng: ${iss.impact}`),
          el('div', `Gợi ý sửa: ${iss.suggestion} (${iss.reference})`),
        );
        const acts = el('div', undefined, 'inline-actions');
        acts.style.marginTop = '8px';
        const btnJump = el('button', 'Đi đến vị trí lỗi →', 'btn-compact');
        btnJump.type = 'button';
        btnJump.onclick = () => {
          renderDetailTab(iss.tab || 'content');
          setTimeout(() => highlightField(iss.fieldKey), 80);
        };
        acts.append(btnJump);

        if (iss.suggestedPatch && !iss.dismissed) {
          const btnApply = el('button', 'Áp dụng gợi ý', 'btn-compact primary');
          btnApply.type = 'button';
          btnApply.onclick = async () => {
            try {
              const res = await api(`/api/admin/content/${d.versionId}/issues/apply`, {
                method: 'POST',
                body: JSON.stringify({ issueCode: iss.code }),
              });
              showAlert(`Đã áp dụng gợi ý cho [${iss.code}].`, 'ok');
              await openDetail(res.versionId, 'issues');
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          acts.append(btnApply);
        }
        if (!iss.dismissed) {
          const btnDis = el('button', 'Bỏ qua cảnh báo', 'btn-compact');
          btnDis.type = 'button';
          btnDis.onclick = async () => {
            const reason = await askConfirm({
              title: 'Bỏ qua cảnh báo',
              message: `Nhập lý do bỏ qua cảnh báo "${iss.title}":`,
              requireText: '',
              placeholder: 'Lý do (tối thiểu 5 ký tự)...',
            });
            if (!reason) return;
            try {
              await api(`/api/admin/content/${d.versionId}/issues/dismiss`, {
                method: 'POST',
                body: JSON.stringify({ issueCode: iss.code, reason }),
              });
              await openDetail(d.versionId, 'issues');
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          acts.append(btnDis);
        } else {
          acts.append(el('span', `Đã bỏ qua: ${iss.dismissReason || ''}`, 'sub'));
        }
        card.append(acts);
        body.append(card);
      }
      return;
    }

    if (tabName === 'history') {
      body.append(el('div', 'Đang tải toàn bộ lịch sử phiên bản & thao tác...', 'notice'));
      void (async () => {
        try {
          const histData = await api(`/api/admin/content/${d.versionId}/history`);
          body.replaceChildren();
          const versions = histData.versions || [];
          const events = histData.events || [];

          const vPanel = el('div', undefined, 'panel');
          vPanel.append(el('h3', `Tất cả phiên bản của tài liệu (${versions.length})`));
          for (const v of versions) {
            const row = el('div', undefined, 'detail-box');
            row.style.marginBottom = '8px';
            row.style.display = 'flex';
            row.style.justifyContent = 'space-between';
            row.style.alignItems = 'center';
            row.style.gap = '10px';
            const left = el('div');
            left.append(
              el('strong', `#${v.versionId} (v${v.versionNo}) — ${docStatusLabel(v.editorialStatus, null, v.reviewTrack)}${Number(v.versionId) === Number(d.versionId) ? ' [Đang mở]' : ''}`),
              el('div', `${v.title || ''} · Tạo bởi: ${v.createdByName || '—'} lúc ${fmtDate(v.createdAt)}${v.approvedByName ? ' · Duyệt bởi: ' + v.approvedByName : ''}`, 'sub'),
            );
            row.append(left);
            if (Number(v.versionId) !== Number(d.versionId)) {
              const isDraftLike = v.editorialStatus === 'draft' || v.editorialStatus === 'rejected';
              const btnOpen = el('button', isDraftLike ? 'Sửa tiếp →' : 'Mở xem →', isDraftLike ? 'primary btn-compact' : 'btn-compact');
              btnOpen.type = 'button';
              btnOpen.onclick = () => void openDetail(v.versionId, isDraftLike ? 'content' : 'overview');
              row.append(btnOpen);
            }
            vPanel.append(row);
          }
          body.append(vPanel);

          const ePanel = el('div', undefined, 'panel');
          ePanel.style.marginTop = '12px';
          ePanel.append(el('h3', `Nhật ký thao tác qua các phiên bản (${events.length})`));
          if (!events.length) {
            ePanel.append(el('p', 'Chưa có thao tác nào được ghi nhận.', 'muted'));
          } else {
            for (const h of events) {
              const box = el('div', undefined, 'detail-box');
              box.style.marginBottom = '8px';
              box.append(
                el('strong', `[v${h.versionNo || '?'}] ${fmtDate(h.occurredAt)} · ${h.actorName || t('Hệ thống', 'System')} · ${actionLabel(h.action)}`),
                el('div', `${statusLabel(h.fromStatus)} → ${statusLabel(h.toStatus)}${h.reasonNote ? ' · ' + h.reasonNote : ''}`, 'v'),
              );
              ePanel.append(box);
            }
          }
          body.append(ePanel);
        } catch (err) {
          body.replaceChildren(el('div', err.message, 'notice error'));
        }
      })();
    }
  }

  // Chi tiết phiên bản & renderWorkflow(d)
  let detailReqSeq = 0;

  function showSubmitUndoViewportToast(versionId, submitRes) {
    let host = byId('gdsViewportToast');
    if (!host) {
      host = el('div', undefined, 'editor-local-toast ok');
      host.id = 'gdsViewportToast';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      host.style.position = 'fixed';
      host.style.bottom = '24px';
      host.style.right = '24px';
      host.style.zIndex = '9999';
      document.body.append(host);
    }
    if (host._timer) { clearTimeout(host._timer); host._timer = null; }
    if (host._interval) { clearInterval(host._interval); host._interval = null; }
    const expiresMs = new Date(submitRes.undoExpiresAt).getTime();
    const copy = el('div', undefined, 'toast-copy');
    const routeText = submitRes.reviewTrack === 'nhanh' ? 'Luồng nhanh → Chờ phê duyệt' : 'Luồng cần xác minh → Chờ kiểm duyệt';
    copy.append(
      el('strong', 'Đã gửi kiểm duyệt thành công.'),
      el('span', `${routeText}. Bạn có thể hoàn tác trong vòng 30 giây.`),
    );
    const badge = el('span', '30s', 'undo-countdown');
    const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
    btnUndo.type = 'button';
    const closeHost = () => {
      if (host._interval) { clearInterval(host._interval); host._interval = null; }
      if (host._timer) { clearTimeout(host._timer); host._timer = null; }
      host.hidden = true;
      host.replaceChildren();
    };
    btnUndo.onclick = async () => {
      btnUndo.disabled = true;
      try {
        await api(`/api/admin/content/${versionId}/undo-submit`, {
          method: 'POST',
          body: JSON.stringify({ undoToken: submitRes.undoToken }),
        });
        closeHost();
        if (state.section === 'knowledge') await loadKnowledge();
        else if (state.section === 'workflow') await loadWorkflowQueue();
        void refreshNavCounts();
        showViewportToast(
          'Đã hoàn tác gửi kiểm duyệt.',
          'Tài liệu đã quay về tab Cần chỉnh sửa và giữ nguyên nội dung đã lưu.',
          5000,
        );
      } catch (err) {
        closeHost();
        showViewportToast('Không thể hoàn tác gửi kiểm duyệt.', err.message, 7000);
      }
    };
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = closeHost;
    const actions = el('div', undefined, 'toast-actions');
    actions.append(badge, btnUndo, btnClose);
    host.className = 'editor-local-toast ok';
    host.replaceChildren(copy, actions);
    host.hidden = false;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      badge.textContent = `${rem}s`;
      if (rem <= 0) closeHost();
    };
    tick();
    host._interval = setInterval(tick, 500);
  }

  function fmtVnClock(val) {
    const dt = val ? new Date(val) : new Date();
    if (Number.isNaN(dt.getTime())) return '';
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).format(dt);
  }

  const autosaveMemoryCache = new Map();

  function createAutosaveUI(el, versionId, getPayload, saveFn, onSettled) {
    const box = el('div', undefined, 'autosave-status idle');
    const main = el('span', 'Chưa có thay đổi mới.', 'as-main');
    const timeEl = el('span', '', 'as-time');
    timeEl.hidden = true;
    const retryBtn = el('button', 'Thử lại', 'autosave-retry');
    retryBtn.type = 'button';
    retryBtn.hidden = true;
    box.append(main, timeEl);
    const storageKey = () => `gds_autosave_u${Number(state.user?.id || 0)}_v${versionId}`;
    let timer = null;
    let inFlight = false;
    let pendingAgain = false;
    let cancelled = false;
    let currentState = 'idle';

    const setStatus = (kind, text, sub = '') => {
      currentState = kind;
      box.className = `autosave-status ${kind}`;
      main.textContent = text;
      retryBtn.hidden = kind !== 'error';
      if (kind === 'error' && !main.contains(retryBtn)) {
        main.append(document.createTextNode(' – '), retryBtn);
      }
      if (sub) {
        timeEl.textContent = sub;
        timeEl.hidden = false;
      } else {
        timeEl.hidden = true;
      }
    };

    const writeLocalBackup = () => {
      try {
        const p = typeof getPayload === 'function' ? getPayload() : null;
        if (p) autosaveMemoryCache.set(storageKey(), { savedAt: Date.now(), payload: p });
      } catch { /* ignore */ }
    };
    const clearLocalBackup = () => {
      autosaveMemoryCache.delete(storageKey());
    };

    const flush = async () => {
      if (cancelled) return true;
      if (timer) { clearTimeout(timer); timer = null; }
      if (inFlight) { pendingAgain = true; return false; }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        writeLocalBackup();
        setStatus('offline', 'Mất kết nối – Đã lưu tạm trên thiết bị.');
        return false;
      }
      inFlight = true;
      pendingAgain = false;
      setStatus('saving', 'Đang tự động lưu...');
      const saveOpts = { silent: true, error: '' };
      let ok = false;
      try {
        ok = await saveFn(saveOpts);
      } catch (err) {
        saveOpts.error = err?.message || String(err);
        ok = false;
      } finally {
        inFlight = false;
      }
      if (cancelled) return false;
      if (ok) {
        clearLocalBackup();
        setStatus('saved', '✓ Đã lưu thay đổi', fmtVnClock(Date.now()));
        if (pendingAgain) {
          pendingAgain = false;
          schedule();
        }
        if (typeof onSettled === 'function') onSettled();
        return true;
      }
      writeLocalBackup();
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setStatus('offline', 'Mất kết nối – Đã lưu tạm trên thiết bị.');
      } else {
        setStatus('error', 'Không thể lưu thay đổi', saveOpts.error || 'Vui lòng thử lại hoặc kiểm tra Console (F12).');
      }
      if (typeof onSettled === 'function') onSettled();
      return false;
    };

    const schedule = () => {
      if (cancelled) return;
      writeLocalBackup();
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { void flush(); }, 3000);
    };

    const cancel = () => {
      cancelled = true;
      if (timer) { clearTimeout(timer); timer = null; }
      pendingAgain = false;
      clearLocalBackup();
    };

    retryBtn.onclick = () => { void flush(); };
    const onOnline = () => {
      if (!cancelled && (currentState === 'offline' || currentState === 'error')) {
        void flush();
      }
    };
    window.addEventListener('online', onOnline);

    return {
      el: box,
      schedule,
      flush,
      cancel,
      setStatus,
      isBusy: () => inFlight || Boolean(timer) || currentState === 'saving' || currentState === 'offline' || currentState === 'error',
      getState: () => currentState,
      cleanup: () => {
        cancel();
        window.removeEventListener('online', onOnline);
      },
    };
  }

  function showViewportToast(titleText, subText = '', autoHideMs = 5000) {
    let host = byId('gdsViewportToast');
    if (!host) {
      host = el('div', undefined, 'editor-local-toast ok');
      host.id = 'gdsViewportToast';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      host.style.position = 'fixed';
      host.style.bottom = '24px';
      host.style.right = '24px';
      host.style.zIndex = '9999';
      document.body.append(host);
    }
    const copy = el('div', undefined, 'toast-copy');
    copy.append(el('strong', titleText));
    if (subText) copy.append(el('span', subText));
    const btnClose = el('button', '✕', 'btn-compact');
    btnClose.type = 'button';
    btnClose.setAttribute('aria-label', 'Đóng thông báo');
    btnClose.onclick = () => { host.hidden = true; host.replaceChildren(); };
    const actions = el('div', undefined, 'toast-actions');
    actions.append(btnClose);
    host.className = 'editor-local-toast ok';
    host.replaceChildren(copy, actions);
    host.hidden = false;
    if (host._interval) { clearInterval(host._interval); host._interval = null; }
    if (host._timer) { clearTimeout(host._timer); host._timer = null; }
    if (autoHideMs > 0) {
      host._timer = setTimeout(() => {
        host.hidden = true;
        host.replaceChildren();
      }, autoHideMs);
    }
  }

  function clearAndCloseDetailPanel() {
    detailReqSeq += 1;
    state.selectedVersionId = null;
    state.detailData = null;
    state.detailIssues = null;
    state.activeSaveFn = null;
    setDetailDirty(false);
    const panel = byId('detailPanel');
    if (panel) panel.hidden = true;
    const idEl = byId('detailId');
    if (idEl) idEl.textContent = '';
    const badges = byId('detailMetaBadges');
    if (badges) badges.replaceChildren();
    const tabBody = byId('detailTabBody');
    if (tabBody) tabBody.replaceChildren();
    const wfBox = byId('workflowActions');
    if (wfBox) wfBox.replaceChildren();
    const issPill = byId('detailIssuesCount');
    if (issPill) {
      issPill.textContent = '0';
      issPill.hidden = true;
    }
    syncRoute();
  }

  async function openDetail(versionId, initialTab = 'overview', opts = {}) {
    const preserveScroll = Boolean(opts && opts.preserveScroll);
    const savedScrollY = preserveScroll ? window.scrollY : 0;
    if (state.detailDirty && state.selectedVersionId && state.selectedVersionId !== versionId) {
      const ok = await guardUnsavedChanges(async () => {});
      if (!ok) return;
    }
    const reqSeq = ++detailReqSeq;
    setDetailDirty(false);
    await ensureIntakeOptions();
    if (reqSeq !== detailReqSeq) return;
    state.selectedVersionId = versionId;
    const panel = byId('detailPanel');
    const tabBody = byId('detailTabBody');
    const wfBox = byId('workflowActions');
    panel.hidden = false;
    byId('detailId').textContent = `#${versionId}`;
    if (!preserveScroll) {
      if (wfBox) wfBox.replaceChildren();
      tabBody.replaceChildren(el('p', 'Đang tải chi tiết...'));
      panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    try {
      const [d, issuesData] = await Promise.all([
        api('/api/admin/content/' + encodeURIComponent(versionId)),
        api('/api/admin/content/' + encodeURIComponent(versionId) + '/issues').catch(() => null),
      ]);
      if (reqSeq !== detailReqSeq) return;
      state.detailData = d;
      state.detailIssues = issuesData;
      const btnTrashHeader = byId('btnTrashDetail');
      if (btnTrashHeader) btnTrashHeader.hidden = state.user?.canManageUsers !== true;
      const isReadOnlyForEditBtn = !hasAnyRole('editor', 'admin');
      const btnStartEditHeader = byId('btnStartEdit');
      if (btnStartEditHeader) btnStartEditHeader.hidden = isReadOnlyForEditBtn;
      syncDetailHeaderSubmitBtn(d);
      const metaBadges = byId('detailMetaBadges');
      if (metaBadges) {
        metaBadges.replaceChildren(
          el('span', d.domainCode, 'badge ' + d.domainCode),
          el('span', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack), 'badge ' + docStatusClass(d.editorialStatus, d.withdrawnAt)),
          el('span', `v${d.versionNo}`, 'badge badge-info'),
        );
      }
      const issPill = byId('detailIssuesCount');
      if (issPill) {
        const cnt = issuesData?.activeCount ?? 0;
        issPill.textContent = String(cnt);
        issPill.hidden = cnt <= 0;
      }
      renderWorkflow(d);
      renderDetailTab(initialTab);
      if (preserveScroll) {
        window.scrollTo({ top: savedScrollY, behavior: 'auto' });
      }
    } catch (err) {
      if (reqSeq !== detailReqSeq) return;
      if (!preserveScroll) tabBody.replaceChildren();
      showAlert(err.message, 'error');
    }
  }

  function renderWorkflow(d) {
    const box = byId('workflowActions');
    box.replaceChildren();
    const uid = Number(state.user?.id || 0);
    const st = d.editorialStatus;
    const isWriter = hasAnyRole('editor');
    const isReviewer = hasAnyRole('reviewer');
    const isPublisher = hasAnyRole('publisher');

    const info = el('div', undefined, 'wf-head');
    info.append(
      el('strong', t('Thao tác kiểm duyệt & công bố', 'Review & Publishing Actions')),
      el('span', ` — ${t('Trạng thái công bố trên web', 'Publication status')}: ${docStatusLabel(st, d.withdrawnAt, d.reviewTrack)}`),
    );
    box.append(info);

    const row = el('div', undefined, 'wf-row');

    if ((st === 'draft' || st === 'rejected') && isWriter) {
      const btnSubmit = el('button', 'Gửi kiểm duyệt', 'primary');
      btnSubmit.type = 'button';
      btnSubmit.onclick = async () => {
        const f = await askForm({
          title: 'Gửi kiểm duyệt',
          message: d.reviewTrack === 'nhanh'
            ? `Rủi ro thấp: phiên bản #${d.versionId} đi thẳng tới Người phê duyệt.`
            : `Rủi ro cao: phiên bản #${d.versionId} chuyển tới Kiểm duyệt viên xác minh.`,
          fields: [{ name: 'reason', kind: 'textarea', label: 'Ghi chú gửi duyệt: đã đối chiếu những gì, cần người duyệt chú ý gì', minLength: 15 }],
          okText: 'Gửi duyệt',
        });
        if (!f) return;
        try {
          await api(`/api/admin/content/${d.versionId}/submit`, { method: 'POST', body: JSON.stringify({ reason: f.reason }) });
          showAlert('Đã gửi kiểm duyệt thành công.', 'ok');
          await openDetail(d.versionId);
        } catch (err) {
          showAlert(err.message, 'error');
        }
      };
      row.append(btnSubmit);
    }

    const fastTrack = d.reviewTrack === 'nhanh';
    const notIndependent = !canManageUsers() && (uid === Number(d.createdBy) || uid === Number(d.submittedBy) || uid === Number(d.contentCheckedBy));

    // Đối chiếu từng nguồn với bản gốc: Kiểm duyệt viên (rủi ro cao) hoặc Người phê duyệt (rủi ro thấp).
    // Chưa đối chiếu hết thì CSDL không cho phê duyệt. Trả về số nguồn chưa đối chiếu.
    const renderEvidence = () => {
      const evid = d.evidence || [];
      const pending = evid.filter((e) => !e.isVerified);
      const evBox = el('div', undefined, 'detail-box');
      evBox.append(el('div', `Nguồn chứng cứ: ${evid.length - pending.length}/${evid.length} đã đối chiếu`, 'k'));
      for (const e of evid) {
        const line = el('div', undefined, 'wf-row');
        const a = document.createElement('a');
        a.href = e.sourceUrl || '#';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = e.sourceTitle || e.sourceUrl || `Nguồn #${e.snapshotId}`;
        line.append(a, el('span', e.isVerified ? ' · Đã đối chiếu' : ` · ${e.verificationDecision === 'rejected' ? 'Không khớp' : 'Chưa đối chiếu'}`, e.isVerified ? 'badge published' : 'badge rejected'));
        if (!e.isVerified) {
          const bv = el('button', '1. Đối chiếu nguồn này', 'btn-compact primary');
          bv.type = 'button';
          bv.onclick = async () => {
            const f = await askForm({
              title: 'Đối chiếu nguồn với bản gốc',
              message: `Mở đường dẫn ${e.sourceUrl || ''} và so với nội dung bài. Ghi lại kết quả.`,
              fields: [
                { name: 'decision', kind: 'select', label: 'Kết quả', options: [{ value: 'accepted', label: 'Khớp bản gốc' }, { value: 'rejected', label: 'Không khớp / không mở được' }] },
                { name: 'checkedOriginal', kind: 'checkbox', label: 'Tôi đã mở đường dẫn và đối chiếu nội dung với bản gốc' },
                { name: 'reason', kind: 'textarea', label: 'Ghi chú đối chiếu (điều, khoản, mục đã kiểm)', minLength: 20 },
              ],
              okText: 'Lưu kết quả đối chiếu',
            });
            if (!f) return;
            try {
              await api(`/api/admin/content/${d.versionId}/evidence-verify-link`, {
                method: 'POST',
                body: JSON.stringify({ snapshotId: e.snapshotId, decision: f.decision, checkedOriginal: f.checkedOriginal, reason: f.reason }),
              });
              showAlert('Đã lưu kết quả đối chiếu nguồn.', 'ok');
              await openDetail(d.versionId);
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          line.append(bv);
        }
        evBox.append(line);
      }
      // Đã tự mở và kiểm tra hết thì xác nhận một lần, máy chủ vẫn kiểm quyền và ghi riêng từng nguồn.
      const unchecked = pending.filter((e) => e.verificationDecision !== 'rejected');
      if (unchecked.length > 1) {
        const all = el('button', `Tôi đã kiểm tra cả ${unchecked.length} nguồn`, 'btn-compact primary');
        all.type = 'button';
        all.onclick = async () => {
          const f = await askForm({
            title: 'Xác nhận đã đối chiếu các nguồn',
            message: unchecked.map((e) => e.sourceUrl || e.sourceTitle).join('\n'),
            fields: [
              { name: 'checkedOriginal', kind: 'checkbox', label: 'Tôi đã mở từng đường dẫn và đối chiếu nội dung với bản gốc', required: true },
              { name: 'reason', kind: 'textarea', label: 'Ghi chú đối chiếu', minLength: 20 },
            ],
            okText: 'Xác nhận tất cả',
          });
          if (!f) return;
          all.disabled = true;
          try {
            for (const e of unchecked) {
              await api(`/api/admin/content/${d.versionId}/evidence-verify-link`, {
                method: 'POST',
                body: JSON.stringify({ snapshotId: e.snapshotId, decision: 'accepted', checkedOriginal: f.checkedOriginal, reason: f.reason }),
              });
            }
            showAlert('Đã lưu kết quả đối chiếu các nguồn.', 'ok');
          } catch (err) {
            showAlert(err.message, 'error');
          }
          await openDetail(d.versionId);
        };
        evBox.append(all);
      }
      if (!evid.length) evBox.append(el('div', 'Bài chưa có nguồn chứng cứ nào: trả lại để Biên tập viên bổ sung.', 'v'));
      box.append(evBox);
      return evid.length ? pending.length : 1;
    };

    // Người phê duyệt trả lại chỉnh sửa (bước 4).
    const btnApproverReturn = () => {
      const b = el('button', 'Trả lại chỉnh sửa', 'danger');
      b.type = 'button';
      b.onclick = async () => {
        const f = await askForm({
          title: 'Trả lại chỉnh sửa',
          message: 'Tài liệu sẽ chuyển về trạng thái Cần chỉnh sửa (bước 1) kèm lý do.',
          fields: [{ name: 'reason', kind: 'textarea', label: 'Lý do trả lại và nội dung cần chỉnh sửa', minLength: 20 }],
          okText: 'Xác nhận trả lại',
        });
        if (!f) return;
          let res;
          try {
            res = await api(`/api/admin/content/${d.versionId}/return`, { method: 'POST', body: JSON.stringify({ reason: f.reason }) });
          } catch (err) {
            showContextualUndoMessage('Không thể trả lại tài liệu', err.message, 'err', null, 7000);
            return;
          }
          try {
            await openDetail(d.versionId, 'overview', { preserveScroll: true });
            void loadKnowledge();
            void loadWorkflowQueue();
            startReturnUndoCountdown(d.versionId, res, true);
          } catch (uiErr) {
            console.error('Return UI update error:', uiErr);
            showContextualUndoMessage('Đã trả lại tài liệu thành công.', 'Vui lòng tải lại danh sách để cập nhật hiển thị.', 'ok', null, 6000);
          }
      };
      return b;
    };

    const btnPublish = (isFast) => {
      const b = el('button', isFast ? 'Phê duyệt công bố' : 'Công bố chính thức', 'primary');
      b.type = 'button';
      b.onclick = async () => {
        const f = await askForm({
          title: isFast ? 'Phê duyệt công bố (luồng nhanh)' : 'Xác nhận công bố công khai',
          message: isFast
            ? 'Tài liệu rủi ro thấp không qua Kiểm duyệt viên: đây là lần duy nhất có người khác kiểm tra. Sau khi công bố, bài hiện trên website và trợ lý AI dùng được ngay.'
            : 'Sau khi công bố, bài hiện trên website và trợ lý AI dùng được ngay.',
          fields: [
            { name: 'verifiedLegal', kind: 'checkbox', label: 'Đã kiểm lại căn cứ pháp lý và ngày hiệu lực', required: true },
            { name: 'verifiedEvidence', kind: 'checkbox', label: isFast ? 'Đã mở nguồn gốc và đối chiếu nội dung' : 'Đã kiểm lại nguồn và ý kiến xác minh của Kiểm duyệt viên', required: true },
            { name: 'reason', kind: 'textarea', label: 'Lý do phê duyệt công bố', minLength: 30 },
            { name: 'publishConfirm', kind: 'text', label: 'Gõ CONG_BO để xác nhận', exact: 'CONG_BO', placeholder: 'CONG_BO' },
          ],
          okText: 'Công bố',
        });
        if (!f) return;
        try {
          await api(`/api/admin/content/${d.versionId}/publish`, {
            method: 'POST',
            body: JSON.stringify({ publishConfirm: f.publishConfirm, verifiedLegal: f.verifiedLegal, verifiedEvidence: f.verifiedEvidence, reason: f.reason }),
          });
          showAlert('Đã công bố nội dung thành công.', 'ok');
          await openDetail(d.versionId);
        } catch (err) {
          showAlert(err.message, 'error');
        }
      };
      return b;
    };

    if (st === 'review' && !fastTrack && isReviewer) {
      if (notIndependent) {
        row.append(el('span', 'Bị chặn tự kiểm duyệt: bạn là người tạo/gửi duyệt bài này nên phải có Kiểm duyệt viên khác xác minh.', 'badge rejected'));
      } else {
        const pendingCount = renderEvidence();

        const btnApprove = el('button', '2. Thông qua kiểm duyệt', 'primary');
        btnApprove.type = 'button';
        btnApprove.disabled = pendingCount > 0;
        if (btnApprove.disabled) {
          btnApprove.title = 'Cần bấm "1. Đối chiếu nguồn này" ở trên trước khi xác nhận';
          box.append(el('div', 'Hướng dẫn: Bấm nút "1. Đối chiếu nguồn này" ở trên để xác nhận nguồn khớp bản gốc, sau đó nút "2. Xác nhận đã kiểm duyệt" sẽ mở khóa.', 'notice warn'));
        }
        btnApprove.onclick = async () => {
          const f = await askForm({
            title: 'Xác minh đạt',
            message: 'Tài liệu chuyển sang Người phê duyệt (bước 4). Ý kiến xác minh lưu vào lịch sử, không sửa được.',
            fields: [
              { name: 'verifiedLegal', kind: 'checkbox', label: 'Đã đối chiếu căn cứ pháp lý (số hiệu, điều khoản, ngày hiệu lực, văn bản liên quan)', required: true },
              { name: 'verifiedEvidence', kind: 'checkbox', label: 'Đã đối chiếu từng ý với nguồn gốc', required: true },
              { name: 'reason', kind: 'textarea', label: 'Ý kiến xác minh', minLength: 30 },
            ],
            okText: 'Xác minh đạt',
          });
          if (!f) return;
          let res;
          try {
            res = await api(`/api/admin/content/${d.versionId}/approve`, {
              method: 'POST',
              body: JSON.stringify({ verifiedLegal: f.verifiedLegal, verifiedEvidence: f.verifiedEvidence, reason: f.reason }),
            });
          } catch (err) {
            showContextualUndoMessage('Không thể thông qua kiểm duyệt', err.message, 'err', null, 7000);
            return;
          }
          try {
            await openDetail(d.versionId, 'overview', { preserveScroll: true });
            void loadKnowledge();
            void loadWorkflowQueue();
            startApproveUndoCountdown(d.versionId, res);
          } catch (uiErr) {
            console.error('Approve UI update error:', uiErr);
            showContextualUndoMessage('Đã thông qua kiểm duyệt thành công.', 'Tài liệu đã được chuyển đến Người phê duyệt.', 'ok', null, 6000);
          }
        };
        const btnReject = el('button', 'Trả lại chỉnh sửa', 'danger');
        btnReject.type = 'button';
        btnReject.onclick = async () => {
          const f = await askForm({
            title: 'Trả lại chỉnh sửa',
            message: 'Tài liệu sẽ chuyển về trạng thái Cần chỉnh sửa kèm lý do gửi lại cho Biên tập viên.',
            fields: [{ name: 'reason', kind: 'textarea', label: 'Lý do trả lại và nội dung cần chỉnh sửa', minLength: 20, placeholder: 'VD: Thiếu trích dẫn điều khoản hoặc chưa khớp bản gốc...' }],
            okText: 'Xác nhận trả lại',
          });
          if (!f) return;
          let res;
          try {
            res = await api(`/api/admin/content/${d.versionId}/reject`, { method: 'POST', body: JSON.stringify({ reason: f.reason }) });
          } catch (err) {
            showContextualUndoMessage('Không thể trả lại tài liệu', err.message, 'err', null, 7000);
            return;
          }
          try {
            await openDetail(d.versionId, 'overview', { preserveScroll: true });
            void loadKnowledge();
            void loadWorkflowQueue();
            startReturnUndoCountdown(d.versionId, res, false);
          } catch (uiErr) {
            console.error('Reject UI update error:', uiErr);
            showContextualUndoMessage('Đã trả lại tài liệu thành công.', 'Vui lòng tải lại danh sách để cập nhật hiển thị.', 'ok', null, 6000);
          }
        };
        row.append(btnApprove, btnReject);
      }
    } else if (st === 'review' && !fastTrack) {
      box.append(el('div', 'Tài liệu đang ở trạng thái Chờ kiểm duyệt.', 'notice'));
    }

    if (st === 'review' && fastTrack) {
      if (!isPublisher) {
        box.append(el('div', 'Tài liệu thuộc luồng nhanh và đang ở trạng thái Chờ phê duyệt.', 'notice'));
      } else {
        const pendingCount = notIndependent ? 0 : renderEvidence();
        if (window.GdsPublisherPanel) {
          box.append(window.GdsPublisherPanel.renderPublisherActionBar({
            d, el, api, askForm, askConfirm,
            isFast: true,
            pubBlocked: notIndependent,
            hasPublisherApproved: false,
            pendingEvidenceCount: pendingCount,
            onCountsRefresh: () => void refreshPublisherTabCounts(),
            onPublished: async (info) => {
              clearAndCloseDetailPanel();
              state.wfStatus = 'published';
              state.wfTrack = '';
              await loadWorkflowQueue();
              void loadKnowledge();
              void refreshPublisherTabCounts();
              showViewportToast(
                'Đã công bố tài liệu thành công.',
                info?.businessCode ? `Tài liệu ${info.businessCode} đã chuyển sang tab Đã công bố.` : 'Tài liệu đã hiển thị công khai trên website.',
                5500,
              );
            },
            onBack: () => {
              clearAndCloseDetailPanel();
              state.wfStatus = 'cho_phe_duyet';
              void loadWorkflowQueue();
            },
            onStatusChanged: async () => {
              await openDetail(d.versionId, 'overview', { preserveScroll: true });
              void loadKnowledge();
              void loadWorkflowQueue();
            },
          }));
        } else {
          row.append(btnPublish(true), btnApproverReturn());
        }
      }
    }

    if (st === 'approved' && isPublisher) {
      const pubBlocked = notIndependent || (!canManageUsers() && uid === Number(d.approvedBy));
      const hasPubApproved = Boolean(d.publisherApprovedAt);
      if (window.GdsPublisherPanel) {
        box.append(window.GdsPublisherPanel.renderPublisherActionBar({
          d, el, api, askForm, askConfirm,
          isFast: false,
          pubBlocked: pubBlocked && !hasPubApproved,
          hasPublisherApproved: hasPubApproved,
          pendingEvidenceCount: 0,
          onCountsRefresh: () => void refreshPublisherTabCounts(),
          onPublished: async (info) => {
            clearAndCloseDetailPanel();
            state.wfStatus = 'published';
            state.wfTrack = '';
            await loadWorkflowQueue();
            void loadKnowledge();
            void refreshPublisherTabCounts();
            showViewportToast(
              'Đã công bố tài liệu thành công.',
              info?.businessCode ? `Tài liệu ${info.businessCode} đã chuyển sang tab Đã công bố.` : 'Tài liệu đã hiển thị công khai trên website.',
              5500,
            );
          },
          onBack: () => {
            clearAndCloseDetailPanel();
            state.wfStatus = hasPubApproved ? 'da_phe_duyet' : 'cho_phe_duyet';
            void loadWorkflowQueue();
          },
          onStatusChanged: async () => {
            await openDetail(d.versionId, 'overview', { preserveScroll: true });
            void loadKnowledge();
            void loadWorkflowQueue();
          },
        }));
      } else if (pubBlocked) {
        row.append(el('span', 'Bị chặn: Người phê duyệt phải khác người nhập, gửi duyệt và Kiểm duyệt viên đã xác minh.', 'badge rejected'));
      } else {
        row.append(btnPublish(false), btnApproverReturn());
      }
    } else if (st === 'approved') {
      const approveEvents = Array.isArray(d.history)
        ? d.history.filter((ev) => ev && ev.action === 'approve')
        : [];
      const latestApprove = approveEvents.length ? approveEvents[0] : null;
      const summary = el('div', undefined, 'panel');
      summary.style.marginTop = '8px';
      summary.append(
        el('div', 'Kết quả kiểm duyệt: Đạt — Trạng thái: Chờ phê duyệt', 'badge published'),
      );
      const grid = el('div', undefined, 'kv-grid');
      grid.style.marginTop = '8px';
      const addKv = (k, v) => {
        const cell = el('div', undefined, 'kv-item');
        cell.append(el('div', k, 'k'), el('div', v || '—', 'v'));
        grid.append(cell);
      };
      addKv('Người kiểm duyệt', d.approvedByName || latestApprove?.actorName || (d.approvedBy ? `ID ${d.approvedBy}` : '—'));
      addKv('Thời gian hoàn thành', fmtVnDateTime(d.approvedAt || latestApprove?.occurredAt));
      addKv('Nhận xét kiểm duyệt', latestApprove?.reasonNote || '—');
      summary.append(grid);
      box.append(summary);
    }

    if (st === 'published') {
      if (isWriter) {
        const btnNew = el('button', 'Tạo phiên bản cập nhật (v+)');
        btnNew.type = 'button';
        btnNew.onclick = async () => {
          const ok = await askConfirm({ title: 'Tạo phiên bản mới', message: 'Tạo bản nháp mới kế thừa nội dung này để cập nhật?' });
          if (!ok) return;
          try {
            const res = await api(`/api/admin/content/${d.versionId}/new-version`, { method: 'POST' });
            showAlert(`Đã tạo phiên bản mới #${res.versionId}`, 'ok');
            await openDetail(res.versionId);
          } catch (err) {
            showAlert(err.message, 'error');
          }
        };
        row.append(btnNew);
      }
      const prop = d.withdrawProposal;
      if (prop && !d.withdrawnAt) {
        box.append(el('div',
          `Có đề xuất gỡ công bố đang chờ Người phê duyệt: ${WITHDRAW_REASON_LABEL[prop.reasonKind] || prop.reasonKind}. `
          + `${prop.proposedByName || 'Không rõ'} ghi: "${prop.reasonNote}". Bài vẫn hiển thị cho tới khi có quyết định.`,
          'notice warn'));
      }
      if (!isPublisher && hasAnyRole('editor', 'reviewer') && !d.withdrawnAt && !prop) {
        const btnProp = el('button', 'Đề xuất gỡ công bố', 'danger');
        btnProp.type = 'button';
        btnProp.onclick = async () => {
          const f = await askForm({
            title: 'Đề xuất gỡ công bố',
            message: 'Người phê duyệt sẽ xem và quyết định gỡ hay không. Bài vẫn hiển thị trong lúc chờ.',
            fields: [
              { name: 'reasonKind', kind: 'select', label: 'Lý do', options: Object.entries(WITHDRAW_REASON_LABEL).map(([value, label]) => ({ value, label })) },
              { name: 'reason', kind: 'textarea', label: 'Mô tả vấn đề (sai chỗ nào, văn bản nào thay thế...)', minLength: 15 },
            ],
            okText: 'Gửi đề xuất',
          });
          if (!f) return;
          try {
            await api(`/api/admin/content/${d.versionId}/propose-withdraw`, { method: 'POST', body: JSON.stringify({ reasonKind: f.reasonKind, reason: f.reason }) });
            showAlert('Đã gửi đề xuất gỡ công bố cho Người phê duyệt.', 'ok');
            await openDetail(d.versionId, state.detailTab || 'overview');
          } catch (err) {
            showAlert(err.message, 'error');
          }
        };
        row.append(btnProp);
      }
      if (isPublisher && prop && !d.withdrawnAt) {
        const btnDecline = el('button', 'Không gỡ');
        btnDecline.type = 'button';
        btnDecline.onclick = async () => {
          const f = await askForm({
            title: 'Không gỡ bài này',
            message: 'Đề xuất sẽ đóng lại; người đề xuất xem được lý do trong lịch sử bài.',
            fields: [{ name: 'reason', kind: 'textarea', label: 'Lý do không gỡ', minLength: 15 }],
            okText: 'Xác nhận không gỡ',
          });
          if (!f) return;
          try {
            await api(`/api/admin/withdraw-proposals/${prop.id}/decline`, { method: 'POST', body: JSON.stringify({ reason: f.reason }) });
            showAlert('Đã ghi quyết định không gỡ.', 'ok');
            await openDetail(d.versionId, state.detailTab || 'overview');
          } catch (err) {
            showAlert(err.message, 'error');
          }
        };
        row.append(btnDecline);
      }
      const emergencyOnly = !isPublisher && hasAnyRole('admin');
      if (!d.withdrawnAt && (isPublisher || emergencyOnly)) {
        const btnWd = el('button', emergencyOnly ? 'Gỡ công bố khẩn cấp' : 'Gỡ công bố', 'danger');
        btnWd.type = 'button';
        btnWd.onclick = async () => {
          const fields = [{ name: 'reason', kind: 'textarea', label: 'Lý do gỡ công bố (hết hiệu lực / sai sót)', minLength: 15,
            value: prop ? `Theo đề xuất (${WITHDRAW_REASON_LABEL[prop.reasonKind] || prop.reasonKind}): ${prop.reasonNote}` : '' }];
          if (emergencyOnly) fields.push({ name: 'emergency', kind: 'checkbox', label: 'Đây là trường hợp khẩn cấp, không chờ được Người phê duyệt', required: true });
          const f = await askForm({
            title: emergencyOnly ? 'Gỡ công bố khẩn cấp (Quản trị)' : 'Gỡ công bố nội dung',
            message: emergencyOnly ? 'Người phê duyệt là người quyết định gỡ công bố; Quản trị chỉ gỡ khi khẩn cấp.' : undefined,
            fields,
            okText: 'Gỡ công bố',
          });
          if (!f) return;
          const reason = f.reason;
          try {
            const res = await api(`/api/admin/content/${d.versionId}/withdraw`, { method: 'POST', body: JSON.stringify({ reason, emergency: emergencyOnly ? f.emergency === true : undefined }) });
            await openDetail(d.versionId, state.detailTab || 'overview', { preserveScroll: true });
            void loadKnowledge();
            startUndoCountdown(d.versionId, d.businessCode, res);
          } catch (err) {
            showAlert(err.message, 'error');
          }
        };
        row.append(btnWd);
      }
    }

    box.append(row);
  }

  let validitySelectOptions = [];

  function renderValiditySelect(filterText = '') {
    const sel = byId('validityVersionSelect');
    if (!sel) return;
    const prev = sel.value;
    sel.replaceChildren();
    const q = filterText.trim().toLowerCase();
    const filtered = validitySelectOptions.filter(
      (o) => !q || o.label.toLowerCase().includes(q) || String(o.versionId).includes(q),
    );
    if (!filtered.length) {
      const opt = el('option', '-- Không tìm thấy tài liệu phù hợp --');
      opt.value = '';
      sel.append(opt);
      return;
    }
    for (const o of filtered) {
      const opt = el('option', o.label);
      opt.value = String(o.versionId);
      if (String(o.versionId) === prev) opt.selected = true;
      sel.append(opt);
    }
  }

  // 5. HIỆU LỰC & HẬU KIỂM
  async function loadValidity() {
    const stats = byId('validityStats');
    const tbody = byId('validityBody');
    const postList = byId('postReviewList');
    stats.replaceChildren();
    tbody.replaceChildren();
    postList.replaceChildren();
    try {
      const [valData, postData] = await Promise.all([
        api('/api/admin/validity-review'),
        api('/api/admin/post-review-report'),
      ]);
      const sum = valData.summary || {};
      for (const [label, val] of [
        ['Tổng đã công bố', sum.total ?? 0],
        ['Còn hiệu lực', sum.active ?? 0],
        ['Sửa đổi một phần', sum.partial ?? 0],
        ['Hết / Ngừng hiệu lực', sum.expired ?? 0],
      ]) {
        const card = el('div', undefined, 'stat-card');
        card.append(el('div', label, 'label'), el('div', val, 'value'));
        stats.append(card);
      }

      const optMap = new Map();
      for (const r of valData.items || []) {
        if (r.versionId && !optMap.has(r.versionId)) {
          optMap.set(r.versionId, {
            versionId: r.versionId,
            label: `#${r.versionId} · ${r.businessCode} — ${r.title}`,
          });
        }
        const tr = el('tr');
        const tdAct = el('td', undefined, 'cell-nowrap');
        const acts = el('div', undefined, 'inline-actions');
        const btnFill = el('button', 'Chọn rà soát', 'btn-compact primary');
        btnFill.type = 'button';
        btnFill.onclick = () => {
          const sel = byId('validityVersionSelect');
          if (sel) sel.value = String(r.versionId);
          sel?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
        const btnOpen = el('button', 'Mở chi tiết', 'btn-compact');
        btnOpen.type = 'button';
        btnOpen.onclick = () => void openDetail(r.versionId, 'validity');
        acts.append(btnFill, btnOpen);
        tdAct.append(acts);
        tr.append(
          el('td', r.businessCode),
          el('td', r.title),
          el('td', r.documentNumber || '—'),
          el('td', `${fmtShortDate(r.effectiveFrom)} → ${fmtShortDate(r.effectiveTo)}`),
          el('td', r.conclusion),
          tdAct,
        );
        tbody.append(tr);
      }

      const due = postData.dueItems || [];
      const reps = postData.pendingReports || [];
      for (const d of due) {
        if (d.versionId && !optMap.has(d.versionId)) {
          optMap.set(d.versionId, {
            versionId: d.versionId,
            label: `#${d.versionId} · ${d.targetTitle}`,
          });
        }
      }
      validitySelectOptions = Array.from(optMap.values());
      renderValiditySelect(byId('validityDocSearch')?.value || '');

      if (!due.length && !reps.length) {
        postList.append(el('p', 'Không có văn bản đến hạn hậu kiểm hoặc báo cáo sai sót tồn đọng.'));
      }
      for (const d of due) {
        const box = el('div', undefined, 'detail-box');
        box.style.marginBottom = '8px';
        box.append(el('strong', d.targetTitle), el('div', `Hạn: ${fmtShortDate(d.dueOn)} · Thông báo mở: ${d.openNotices}`, 'sub'));
        if (d.versionId) {
          const acts = el('div', undefined, 'inline-actions');
          acts.style.marginTop = '6px';
          const btnReview = el('button', 'Chọn lập phiếu', 'btn-compact primary');
          btnReview.type = 'button';
          btnReview.onclick = () => {
            const sel = byId('validityVersionSelect');
            if (sel) sel.value = String(d.versionId);
          };
          const btnView = el('button', 'Mở tài liệu', 'btn-compact');
          btnView.type = 'button';
          btnView.onclick = () => void openDetail(d.versionId, 'issues');
          acts.append(btnReview, btnView);
          box.append(acts);
        }
        postList.append(box);
      }
      for (const rep of reps) {
        const box = el('div', undefined, 'detail-box');
        box.style.marginBottom = '8px';
        box.append(el('strong', `Báo cáo #${rep.id} (${rep.reasonKind})`), el('div', rep.reportText));
        if (hasAnyRole('reviewer', 'publisher', 'admin')) {
          const btnClose = el('button', 'Đóng công việc hậu kiểm');
          btnClose.type = 'button';
          btnClose.onclick = async () => {
            try {
              await api(`/api/admin/post-review-report/${rep.id}/resolve`, { method: 'POST', body: JSON.stringify({ status: 'resolved' }) });
              showAlert(`Đã đóng báo cáo hậu kiểm #${rep.id}`, 'ok');
              await loadValidity();
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          box.append(btnClose);
        }
        postList.append(box);
      }
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  // 6. QUẢN LÝ RAG
  async function loadRagOverview() {
    const stats = byId('ragStats');
    const tbody = byId('ragDocsBody');
    const evalOut = byId('ragEvalOutput');
    stats.replaceChildren();
    tbody.replaceChildren();
    evalOut.replaceChildren();
    try {
      const data = await api('/api/admin/rag/overview');
      const idx = data.indexStats || {};
      const intentM = data.intentModelMetrics;
      const cards = [
        ['Chỉ mục công khai hợp lệ', idx.eligiblePublicIndex ?? 0, 'Published & còn hiệu lực'],
        ['Phiên bản đã công bố', idx.publishedVersions ?? 0, 'Tổng bản published'],
        ['Loại khỏi RAG công khai', idx.nonPublicVersions ?? 0, 'Draft / Review / Rejected / Approved'],
        ['Tệp law_rag đã xử lý', (data.lawRagFiles || []).length, 'Thư mục data/law_rag/processed'],
      ];
      for (const [l, v, s] of cards) {
        const card = el('div', undefined, 'stat-card');
        card.append(el('div', l, 'label'), el('div', v, 'value'), el('div', s, 'sub'));
        stats.append(card);
      }
      for (const doc of data.documents || []) {
        const tr = el('tr');
        tr.append(
          el('td', `#${doc.versionId}`),
          el('td', `${doc.businessCode} — ${doc.title}`),
          el('td', doc.domainCode),
          el('td', statusLabel(doc.editorialStatus)),
          el('td', `${fmtShortDate(doc.effectiveFrom)} → ${fmtShortDate(doc.effectiveTo)}`),
        );
        tbody.append(tr);
      }

      // Eval report
      if (intentM) {
        const p = el('div', undefined, 'panel');
        p.append(el('h3', `Mô hình phân loại ý định (${intentM.version})`), el('p', `Từ vựng: ${intentM.vocabSize} · Tập huấn luyện: ${intentM.trainDocs} mẫu`));
        if (intentM.metrics) {
          const m = intentM.metrics;
          p.append(el('p', `Train: ${m.train?.accuracy}% · Validation: ${m.validation?.accuracy}% · Test Core: ${m.testCore?.accuracy}% · Test Adversarial: ${m.testAdversarial3Class?.accuracy}%`));
          if (m.testMuLan2) p.append(el('p', `Câu hỏi đời thường: bộ độc lập ${m.testDocLap?.accuracy}% · bộ mù ${m.testMuLan2.accuracy}%`));
        }
        evalOut.append(p);
      }
      if (data.evalSummary) {
        const p = el('div', undefined, 'panel');
        p.append(el('h3', 'Kết quả thực nghiệm RAG (experiment_eval_summary.json)'));
        const pre = el('pre', JSON.stringify(data.evalSummary, null, 2));
        pre.style.overflowX = 'auto';
        p.append(pre);
        evalOut.append(p);
      }
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  // 7. PHẢN HỒI NGƯỜI DÙNG
  async function loadFeedbackAll() {
    await Promise.all([loadPublicFeedback(), loadAiFeedback(), loadInsights()]);
  }

  async function loadPublicFeedback() {
    const list = byId('pubFeedbackList');
    list.replaceChildren(el('div', 'Đang tải danh sách phản hồi người dùng...', 'notice'));
    const qs = new URLSearchParams();
    const st = byId('pubFilterStatus').value;
    const kd = byId('pubFilterKind').value;
    if (st) qs.set('status', st);
    if (kd) qs.set('kind', kd);
    try {
      const data = await api('/api/admin/feedback/public?' + qs.toString());
      const items = data.items || [];
      list.replaceChildren();
      if (!items.length) {
        list.append(el('div', 'Chưa có ý kiến phản ánh nào từ người dùng khớp bộ lọc hiện tại.', 'notice'));
        return;
      }
      for (const item of items) {
        const card = el('div', undefined, 'panel');
        card.append(
          el('strong', `${item.trackingCode} · ${item.kind} · [${item.status}]`),
          el('p', `Tiêu đề: ${item.subject}`),
          el('p', item.message),
          el('p', `Gửi lúc ${fmtDate(item.createdAt)}${item.relatedCode ? ' · Bài: ' + item.relatedCode : ''}`, 'sub'),
        );
        if (item.relatedCode) {
          const jumpRow = el('div', undefined, 'inline-actions');
          const btnJump = el('button', `Tìm tài liệu ${item.relatedCode} trong kho →`, 'btn-compact');
          btnJump.type = 'button';
          btnJump.onclick = () => {
            const qInp = byId('filters').querySelector('[name="q"]');
            if (qInp) qInp.value = item.relatedCode;
            state.kmPage = 1;
            switchSection('knowledge');
          };
          jumpRow.append(btnJump);
          card.append(jumpRow);
        }
        if (hasAnyRole('reviewer', 'admin')) {
          const sel = el('select');
          for (const [k, lb] of [['received', 'Đã tiếp nhận'], ['in_review', 'Đang xem xét'], ['resolved', 'Đã xử lý'], ['rejected', 'Không thể thực hiện']]) {
            const opt = el('option', lb);
            opt.value = k;
            if (k === item.status) opt.selected = true;
            sel.append(opt);
          }
          const txt = el('textarea');
          txt.rows = 2;
          txt.value = item.reply || '';
          txt.placeholder = 'Nhập phản hồi chính thức để người dân tra cứu bằng mã...';
          const btn = el('button', 'Lưu phản hồi', 'primary');
          btn.type = 'button';
          btn.onclick = async () => {
            try {
              await api(`/api/admin/feedback/public/${item.id}/reply`, {
                method: 'POST',
                body: JSON.stringify({ status: sel.value, reply: txt.value }),
              });
              showAlert(`Đã lưu phản hồi cho ${item.trackingCode}`, 'ok');
              await loadPublicFeedback();
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          const box = el('div', undefined, 'wf-row');
          box.style.marginTop = '8px';
          box.append(sel, txt, btn);
          card.append(box);
        }
        list.append(card);
      }
    } catch (err) {
      list.replaceChildren(el('div', `Không tải được danh sách phản hồi: ${err.message}`, 'notice error'));
    }
  }

  async function loadAiFeedback() {
    const stats = byId('aiFeedbackStats');
    const list = byId('aiFeedbackList');
    stats.replaceChildren();
    list.replaceChildren();
    try {
      const data = await api('/api/admin/feedback');
      for (const s of data.stats || []) {
        const card = el('div', undefined, 'stat-card');
        card.append(el('div', `${s.vote === 'helpful' ? 'Hữu ích' : 'Chưa hữu ích'} · ${s.reason}`, 'label'), el('div', s.total, 'value'));
        stats.append(card);
      }
      for (const item of data.items || []) {
        const card = el('div', undefined, 'panel');
        card.append(
          el('strong', `#${item.id} · ${item.vote === 'helpful' ? 'Hữu ích' : 'Chưa hữu ích'} · ${item.reason}`),
          el('p', `${item.scope} · ${item.intent} · ${item.answerStatus} · ${item.sourceCount} nguồn · ${item.reviewStatus}`),
        );
        if (item.reviewStatus === 'pending' && hasAnyRole('reviewer', 'admin')) {
          const btn = el('button', 'Đánh dấu đã xem xét');
          btn.type = 'button';
          btn.onclick = async () => {
            await api(`/api/admin/feedback/${item.id}/review`, { method: 'POST', body: '{}' });
            await loadAiFeedback();
          };
          card.append(btn);
        }
        list.append(card);
      }
    } catch (err) {
      list.replaceChildren(el('div', `Không tải được danh sách phản hồi: ${err.message}`, 'notice error'));
    }
  }

  async function loadInsights() {
    const box = byId('insightsContent');
    box.replaceChildren();
    try {
      const data = await api('/api/admin/assistant/insights');
      const p = el('div', undefined, 'panel');
      p.append(el('h3', 'Câu hỏi chưa trả lời được & Gợi ý FAQ'));
      const unans = data.unansweredQuestions || [];
      if (!unans.length) p.append(el('p', 'Chưa có câu hỏi tồn đọng chưa trả lời được.'));
      for (const q of unans.slice(0, 15)) {
        p.append(el('p', `• ${q.question || q.topic || JSON.stringify(q)}`));
      }
      const faqs = data.faqSuggestions || [];
      if (faqs.length) {
        p.append(el('h3', 'Chủ đề thường gặp (FAQ)'));
        for (const f of faqs.slice(0, 10)) p.append(el('p', `• ${f.question || f.topic || JSON.stringify(f)}`));
      }
      box.append(p);
    } catch (err) {
      box.append(el('p', err.message));
    }
  }

  // 8. TÀI KHOẢN & PHÂN QUYỀN (Chuẩn hóa 5 vai trò)
  const ROLE_DESCRIPTIONS = {
    user: 'Người dân: tra cứu tài liệu công khai, tải mẫu đơn, dùng chatbot và gửi phản hồi/báo cáo sai sót.',
    editor: 'Biên tập viên (Editor): tiếp nhận, tạo mới, chỉnh sửa, lưu/xóa bản nháp, quản lý tệp/phiên bản, đối chiếu sơ bộ nguồn và gửi kiểm duyệt. Không có quyền kiểm duyệt, phê duyệt hoặc công bố.',
    reviewer: 'Người kiểm duyệt (Reviewer): xử lý tài liệu rủi ro cao, xác minh nguồn, kiểm tra chất lượng, so sánh phiên bản, lưu tiến độ, trả lại chỉnh sửa, thông qua kiểm duyệt và hậu kiểm. Không trực tiếp chỉnh sửa, phê duyệt hoặc công bố.',
    publisher: 'Người phê duyệt (Publisher): phê duyệt và công bố tài liệu, đối chiếu nguồn luồng nhanh, chuyển luồng cần xác minh, trả lại chỉnh sửa và quyết định gỡ công bố. Không trực tiếp chỉnh sửa nội dung.',
    admin: 'Quản trị viên (Admin): quản lý tài khoản, phân quyền, danh mục, cấu hình, quy tắc tự động, nhật ký hoạt động và gỡ công bố khẩn cấp (bắt buộc ghi lý do). Không mặc định kế thừa quyền nhập liệu, kiểm duyệt hoặc phê duyệt.',
  };

  function getRoleConflictWarnings(roles) {
    const set = new Set(roles);
    const warns = [];
    if (set.has('editor') && set.has('reviewer')) {
      warns.push('Kết hợp Biên tập viên + Người kiểm duyệt: tài khoản vẫn bị chặn tự kiểm duyệt tài liệu mình tạo, đối chiếu sơ bộ hoặc gửi duyệt.');
    }
    if (set.has('editor') && set.has('publisher')) {
      warns.push('Kết hợp Biên tập viên + Người phê duyệt: cần tách biệt người nhập và người phê duyệt theo nguyên tắc 4 mắt.');
    }
    if (set.has('reviewer') && set.has('publisher')) {
      warns.push('Kết hợp Người kiểm duyệt + Người phê duyệt: người kiểm duyệt không được tự phê duyệt tài liệu mình đã kiểm duyệt.');
    }
    if (set.has('admin') && (set.has('editor') || set.has('reviewer') || set.has('publisher'))) {
      warns.push('Kết hợp Quản trị viên với vai trò nghiệp vụ: đặc quyền Admin không được bỏ qua quy trình kiểm duyệt độc lập.');
    }
    return warns;
  }

  function openUserRoleModal(u) {
    const modal = byId('userRoleModal');
    const target = byId('userRoleTarget');
    const box = byId('userRoleCheckboxes');
    if (!modal || !box) return;
    target.textContent = `Tài khoản: ${u.displayName || '—'} (${u.email})`;
    box.replaceChildren();
    const checks = [];
    const isSelf = Number(u.id) === Number(state.user?.id);
    const hadAdmin = (u.roles || []).includes('admin');
    for (const rc of ['user', 'editor', 'reviewer', 'publisher', 'admin']) {
      // Không cấp Admin cho người khác; chỉ hiện ô Admin (khóa) cho chính mình hoặc để gỡ Admin thừa của người khác.
      if (rc === 'admin' && !isSelf && !hadAdmin) continue;
      const lb = el('label', undefined, 'role-option');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = rc;
      cb.checked = (u.roles || []).includes(rc) || (rc === 'user' && !(u.roles || []).length);
      if (rc === 'admin' && isSelf) cb.disabled = true;
      checks.push(cb);
      const ROLE_TITLES = {
        user: 'Người dân (user)',
        editor: 'Biên tập viên (editor)',
        reviewer: 'Người kiểm duyệt (reviewer)',
        publisher: 'Người phê duyệt (publisher)',
        admin: 'Quản trị viên (admin)',
      };
      const txtWrap = el('div');
      txtWrap.append(el('strong', ROLE_TITLES[rc] || rc), el('div', ROLE_DESCRIPTIONS[rc] || '', 'sub'));
      lb.append(cb, txtWrap);
      box.append(lb);
    }
    const conflictBox = el('div', undefined, 'alert alert-warn');
    conflictBox.hidden = true;
    conflictBox.style.marginTop = '10px';
    const updateConflictWarning = () => {
      const chosen = checks.filter((c) => c.checked).map((c) => c.value);
      const warns = getRoleConflictWarnings(chosen);
      if (!warns.length) {
        conflictBox.hidden = true;
        conflictBox.textContent = '';
      } else {
        conflictBox.hidden = false;
        conflictBox.textContent = 'Cảnh báo xung đột phân quyền: ' + warns.join(' | ');
      }
    };
    checks.forEach((cb) => cb.addEventListener('change', updateConflictWarning));
    updateConflictWarning();
    box.append(conflictBox);
    const reasonLb = el('label', 'Lý do đổi quyền (bắt buộc, ít nhất 10 ký tự)', 'role-reason');
    const reasonInp = document.createElement('textarea');
    reasonInp.rows = 2;
    reasonInp.maxLength = 500;
    reasonInp.placeholder = 'Ví dụ: Phân công TV-B làm Kiểm duyệt viên theo quy trình 5 bước';
    reasonLb.append(reasonInp);
    box.append(reasonLb);
    modal.hidden = false;
    const close = () => { modal.hidden = true; };
    byId('userRoleClose').onclick = close;
    byId('userRoleCancel').onclick = close;
    byId('userRoleSave').onclick = async () => {
      const chosen = checks.filter((c) => c.checked).map((c) => c.value);
      const reason = reasonInp.value.trim();
      if (reason.length < 10) {
        showAlert('Cần ghi lý do đổi quyền (ít nhất 10 ký tự).', 'error');
        reasonInp.focus();
        return;
      }
      const ok = await askConfirm({
        title: 'Xác nhận phân quyền',
        message: `Cập nhật vai trò cho ${u.email}: ${chosen.join(', ') || 'không có'}?`,
      });
      if (!ok) return;
      try {
        const r = await api(`/api/admin/users/${u.id}/roles`, { method: 'POST', body: JSON.stringify({ roles: chosen, reason }) });
        close();
        const notes = [`Đã cập nhật quyền cho ${u.email}.`];
        if (r && r.warning) notes.push(r.warning);
        if (r && r.logged === false) notes.push('Chưa ghi được nhật ký đổi quyền: cần chạy tệp nâng cấp CSDL (account_admin_log).');
        showAlert(notes.join(' '), r && (r.warning || r.logged === false) ? 'warn' : 'ok');
        await loadUsers();
      } catch (err) {
        showAlert(err.message, 'error');
      }
    };
  }

  function openCreateUserModal() {
    if (!canManageUsers()) {
      showAlert('Chỉ Quản trị viên cao nhất mới được thêm tài khoản mới.', 'error');
      return;
    }
    const modal = byId('createUserModal');
    const form = byId('createUserForm');
    const roleBox = byId('cuRoleCheckboxes');
    const conflictBox = byId('cuConflictBox');
    const errBox = byId('cuErrorBox');
    if (!modal || !form || !roleBox) return;

    form.reset();
    errBox.hidden = true;
    errBox.textContent = '';
    conflictBox.hidden = true;
    conflictBox.textContent = '';
    byId('cuPassword').type = 'password';
    byId('cuPwToggle').textContent = 'Hiện';

    roleBox.replaceChildren();
    const ROLE_TITLES = {
      user: 'Người dân (user)',
      editor: 'Biên tập viên (editor)',
      reviewer: 'Người kiểm duyệt (reviewer)',
      publisher: 'Người phê duyệt (publisher)',
    };
    const checks = [];
    for (const rc of ['user', 'editor', 'reviewer', 'publisher']) {
      const lb = el('label', undefined, 'role-option');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = rc;
      cb.checked = rc === 'editor';
      checks.push(cb);
      const txtWrap = el('div');
      txtWrap.append(el('strong', ROLE_TITLES[rc] || rc), el('div', ROLE_DESCRIPTIONS[rc] || '', 'sub'));
      lb.append(cb, txtWrap);
      roleBox.append(lb);
    }

    const updateConflict = () => {
      const chosen = checks.filter((c) => c.checked).map((c) => c.value);
      const warns = getRoleConflictWarnings(chosen);
      conflictBox.hidden = !warns.length;
      conflictBox.textContent = warns.length ? 'Cảnh báo xung đột phân quyền: ' + warns.join(' | ') : '';
    };
    checks.forEach((cb) => cb.addEventListener('change', updateConflict));
    updateConflict();

    const close = () => { modal.hidden = true; };
    byId('createUserClose').onclick = close;
    byId('createUserCancel').onclick = close;
    byId('cuPwToggle').onclick = () => {
      const pw = byId('cuPassword');
      const show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      byId('cuPwToggle').textContent = show ? 'Ẩn' : 'Hiện';
    };
    byId('cuPwDefault').onclick = () => {
      const pw = byId('cuPassword');
      pw.value = '123456';
      pw.type = 'text';
      byId('cuPwToggle').textContent = 'Ẩn';
    };

    form.onsubmit = async (e) => {
      e.preventDefault();
      errBox.hidden = true;
      const chosen = checks.filter((c) => c.checked).map((c) => c.value);
      if (!chosen.length) {
        errBox.textContent = 'Vui lòng chọn ít nhất một vai trò.';
        errBox.hidden = false;
        return;
      }
      const submitBtn = byId('createUserSubmit');
      submitBtn.disabled = true;
      try {
        const displayName = byId('cuName').value.trim();
        const email = byId('cuEmail').value.trim().toLowerCase();
        const password = byId('cuPassword').value;
        const accountStatus = byId('cuStatus').value;
        const reason = byId('cuReason').value.trim();
        const res = await api('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({ displayName, email, password, accountStatus, roles: chosen, reason }),
        });
        close();
        const notes = [`Đã tạo tài khoản ${res.email} (vai trò: ${(res.roles || chosen).join(', ')}, mật khẩu ban đầu: ${password}). Người dùng có thể đăng nhập ngay.`];
        if (res.warning) notes.push(res.warning);
        if (res.logged === false) notes.push('Chưa ghi được nhật ký tạo tài khoản (account_admin_log).');
        showAlert(notes.join(' '), res.warning || res.logged === false ? 'warn' : 'ok');
        await loadUsers();
      } catch (err) {
        errBox.textContent = err.message || 'Không thể tạo tài khoản mới.';
        errBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
      }
    };

    modal.hidden = false;
    byId('cuName').focus();
  }

  async function loadUsers() {
    const tbody = byId('usersBody');
    tbody.replaceChildren();
    const createBtn = byId('btnOpenCreateUser');
    if (createBtn) createBtn.hidden = !canManageUsers();
    const fd = new FormData(byId('userFilters'));
    const qs = new URLSearchParams({
      q: String(fd.get('q') || ''),
      role: String(fd.get('role') || ''),
      status: String(fd.get('status') || ''),
    });
    const isAdmin = canManageUsers();
    try {
      const data = await api('/api/admin/users?' + qs.toString());
      const items = data.items || [];
      if (!items.length) {
        const tr = el('tr');
        const td = el('td', t('Không tìm thấy tài khoản phù hợp bộ lọc.', 'No accounts match the selected filter.'));
        td.colSpan = 5;
        tr.append(td);
        tbody.append(tr);
        return;
      }
      for (const u of items) {
        const tr = el('tr');
        const tdUser = el('td');
        tdUser.append(el('strong', u.displayName || '—'), el('div', u.email));
        const stBadge = el('span', u.accountStatus, 'badge ' + u.accountStatus);
        const tdSt = el('td', undefined, 'cell-nowrap');
        tdSt.append(stBadge);
        const tdRoles = el('td', (u.roles || []).join(', ') || 'user');
        const tdAct = el('td', undefined, 'cell-nowrap');

        if (isAdmin) {
          const wrap = el('div', undefined, 'inline-actions');
          const btnRoles = el('button', 'Phân quyền', 'btn-compact primary');
          btnRoles.type = 'button';
          btnRoles.onclick = () => openUserRoleModal(u);
          const nextSt = u.accountStatus === 'active' ? 'locked' : 'active';
          const btnLock = el('button', nextSt === 'locked' ? 'Khóa' : 'Mở khóa', 'btn-compact ' + (nextSt === 'locked' ? 'danger' : ''));
          btnLock.type = 'button';
          btnLock.onclick = async () => {
            const reason = await askConfirm({
              title: 'Đổi trạng thái tài khoản',
              message: `${nextSt === 'locked' ? 'Khóa' : 'Mở khóa'} tài khoản ${u.email}? Ghi lý do (không bắt buộc) rồi bấm xác nhận.`,
              requireText: '',
              placeholder: 'Lý do',
            });
            if (reason === null) return;
            try {
              await api(`/api/admin/users/${u.id}/status`, { method: 'POST', body: JSON.stringify({ status: nextSt, reason }) });
              showAlert(`Đã cập nhật trạng thái ${u.email}`, 'ok');
              await loadUsers();
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          const btnRevoke = el('button', 'Thu hồi phiên', 'btn-compact');
          btnRevoke.type = 'button';
          btnRevoke.onclick = async () => {
            try {
              await api(`/api/admin/users/${u.id}/revoke-sessions`, { method: 'POST', body: '{}' });
              showAlert(`Đã thu hồi toàn bộ phiên của ${u.email}`, 'ok');
            } catch (err) {
              showAlert(err.message, 'error');
            }
          };
          wrap.append(btnRoles, btnLock, btnRevoke);
          tdAct.append(wrap);
        } else {
          tdAct.append(el('span', 'Chỉ Quản trị viên cao nhất được phân quyền'));
        }
        tr.append(el('td', u.id), tdUser, tdSt, tdRoles, tdAct);
        tbody.append(tr);
      }
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  // 9. QUẢN LÝ HỆ THỐNG
  async function loadSystem() {
    const stats = byId('sysHealthStats');
    const logsBody = byId('sysLogsBody');
    const catsBody = byId('sysCatsBody');
    const unitsList = byId('sysUnitsList');
    const orgsList = byId('sysOrgsList');
    stats.replaceChildren();
    logsBody.replaceChildren();
    catsBody.replaceChildren();
    unitsList.replaceChildren();
    orgsList.replaceChildren();

    try {
      const data = await api('/api/admin/system/overview');
      for (const [l, v] of [
        ['Database Engine', data.database?.engine || '—'],
        ['Trạng thái DB', data.database?.connected ? 'Đã kết nối' : 'Lỗi'],
        ['Dịch vụ AI', data.aiConfigured ? data.aiProvider : 'Chưa cấu hình (Grounded-only)'],
        ['Số danh mục', (data.categories || []).length],
      ]) {
        const card = el('div', undefined, 'stat-card');
        card.append(el('div', l, 'label'), el('div', v, 'value'));
        stats.append(card);
      }
      const accBody = byId('sysAccountLogsBody');
      if (accBody) {
        accBody.replaceChildren();
        const ACC_LABEL = { roles: 'Đổi vai trò', status: 'Đổi trạng thái', revoke_sessions: 'Thu hồi phiên' };
        if (data.accountLogReady === false) {
          const tr = el('tr');
          const td = el('td', 'Chưa có bảng nhật ký tài khoản: cần chạy tệp nâng cấp CSDL.');
          td.colSpan = 6;
          tr.append(td);
          accBody.append(tr);
        }
        for (const log of data.accountLogs || []) {
          const tr = el('tr');
          tr.append(
            el('td', fmtDate(log.occurredAt)),
            el('td', log.actorName || '—'),
            el('td', log.targetEmail || '—'),
            el('td', ACC_LABEL[log.action] || log.action),
            el('td', `${log.beforeValue || '—'} → ${log.afterValue || '—'}`),
            el('td', log.reasonNote || ''),
          );
          accBody.append(tr);
        }
      }
      for (const log of data.logs || []) {
        const tr = el('tr');
        tr.append(
          el('td', fmtDate(log.occurredAt)),
          el('td', log.actorName || t('Hệ thống', 'System')),
          el('td', log.businessCode || `#${log.versionId}`),
          el('td', actionLabel(log.action)),
          el('td', `${statusLabel(log.fromStatus)} → ${statusLabel(log.toStatus)}`),
          el('td', log.reasonNote || ''),
        );
        logsBody.append(tr);
      }
      for (const c of data.categories || []) {
        const tr = el('tr');
        const tdAct = el('td');
        if (canManageUsers()) {
          const btn = el('button', c.isActive ? 'Tắt' : 'Bật');
          btn.type = 'button';
          btn.onclick = async () => {
            await api(`/api/admin/system/categories/${c.id}/toggle`, {
              method: 'POST',
              body: JSON.stringify({ isActive: !c.isActive }),
            });
            await loadSystem();
          };
          tdAct.append(btn);
        }
        tr.append(el('td', c.id), el('td', c.domainCode), el('td', c.code), el('td', c.name), el('td', c.isActive ? 'Hoạt động' : 'Tạm tắt'), tdAct);
        catsBody.append(tr);
      }
      for (const u of data.adminUnits || []) {
        unitsList.append(el('div', `${u.officialCode || ''} · ${u.name} (${u.unitLevel || ''})`));
      }
      for (const o of data.organizations || []) {
        orgsList.append(el('div', `#${o.id} · ${o.name} (${o.orgKind || ''})`));
      }
    } catch (err) {
      showAlert(err.message, 'error');
    }
  }

  // Event bindings
  function bindEvents() {
    byId('toggleSidebar').onclick = () => {
      const sb = byId('sidebar');
      if (window.innerWidth <= 960) sb.classList.toggle('open');
      else sb.classList.toggle('collapsed');
    };

    for (const btn of document.querySelectorAll('#sidebarNav .nav-item')) {
      btn.onclick = () => switchSection(btn.dataset.section);
    }

    const langSel = byId('adminLang');
    if (langSel) {
      langSel.value = state.lang;
      langSel.onchange = () => {
        state.lang = langSel.value === 'en' ? 'en' : 'vi';
        const u = new URL(window.location.href);
        if (state.lang === 'en') u.searchParams.set('lang', 'en');
        else u.searchParams.delete('lang');
        window.history.replaceState({}, '', u.toString());
        applyAdminLang();
        switchSection(state.section);
      };
    }

    byId('refreshOverview').onclick = () => void loadOverview();
    byId('btnGoIntake').onclick = () => switchSection('intake');
    const btnTrashDetail = byId('btnTrashDetail');
    if (btnTrashDetail) {
      btnTrashDetail.onclick = () => {
        const d = state.detailData;
        if (d) void handleTrashItem({ ...d, publishedVersion: d.editorialStatus === 'published' && !d.withdrawnAt });
      };
    }
    byId('closeDetail').onclick = () => {
      void guardUnsavedChanges(() => {
        clearAndCloseDetailPanel();
      });
    };
    const btnStartEdit = byId('btnStartEdit');
    if (btnStartEdit) btnStartEdit.onclick = () => void handleStartEdit(state.detailData);
    const btnDetailSubmitReview = byId('btnDetailSubmitReview');
    if (btnDetailSubmitReview) btnDetailSubmitReview.onclick = () => void handleQuickSubmitReview(state.detailData, btnDetailSubmitReview);
    for (const btn of document.querySelectorAll('#detailTabs .tab-btn')) {
      btn.onclick = () => {
        const nextTab = btn.dataset.dtab || 'overview';
        if (nextTab === state.detailTab) return;
        if (state.detailTab === 'content' && state.detailDirty) {
          void guardUnsavedChanges(() => renderDetailTab(nextTab));
          return;
        }
        renderDetailTab(nextTab);
      };
    }
    window.addEventListener('beforeunload', (e) => {
      if (state.detailDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    const kmSelAll = byId('kmSelectAll');
    if (kmSelAll) {
      kmSelAll.onchange = () => {
        for (const cb of document.querySelectorAll('#items input[type="checkbox"]')) {
          cb.checked = kmSelAll.checked;
          cb.dispatchEvent(new Event('change'));
        }
      };
    }
    const btnSelectAllDrafts = byId('btnSelectAllDrafts');
    if (btnSelectAllDrafts) {
      btnSelectAllDrafts.onclick = () => {
        selectedKmIds.clear();
        let count = 0;
        for (const cb of document.querySelectorAll('#items input[type="checkbox"]')) {
          const isDraftRow = Boolean(cb.dataset.draftVid);
          cb.checked = isDraftRow;
          if (isDraftRow) {
            selectedKmIds.add(Number(cb.dataset.vid));
            count += 1;
          }
        }
        if (kmSelAll) kmSelAll.checked = false;
        refreshBatchBar();
        if (!count) {
          showViewportToast('Trang hiện tại không có bản nháp nào đủ điều kiện gửi kiểm duyệt.', '', 4000);
        }
      };
    }
    const kmBatchSubmitDrafts = byId('kmBatchSubmitDrafts');
    if (kmBatchSubmitDrafts) {
      kmBatchSubmitDrafts.onclick = async () => {
        const rows = Array.isArray(state.kmCurrentRows) ? state.kmCurrentRows : [];
        const draftTargets = [];
        for (const id of selectedKmIds) {
          const row = rows.find((r) => String(r.versionId) === String(id));
          const targetVer = findDraftVersionForRow(row);
          if (targetVer) {
            draftTargets.push({
              versionId: targetVer.versionId,
              businessCode: row?.businessCode || `#${targetVer.versionId}`,
              title: targetVer.title || row?.title || '',
            });
          }
        }
        if (!draftTargets.length) {
          showViewportToast('Không có bản nháp hợp lệ nào trong các mục đã chọn.', '', 4000);
          return;
        }
        const ok = await askConfirm({
          title: 'Xác nhận gửi kiểm duyệt hàng loạt',
          message: `Bạn có chắc chắn muốn gửi ${draftTargets.length} bản nháp đã chọn để kiểm duyệt không?`,
        });
        if (!ok) return;
        kmBatchSubmitDrafts.disabled = true;
        const resBox = byId('kmBatchResults');
        if (resBox) {
          resBox.hidden = false;
          resBox.replaceChildren(el('p', `Đang gửi kiểm duyệt ${draftTargets.length} bản nháp...`));
        }
        let okCount = 0;
        const failures = [];
        try {
          for (const t of draftTargets) {
            try {
              await api(`/api/admin/content/${t.versionId}/submit`, {
                method: 'POST',
                body: JSON.stringify({
                  reason: 'Gửi kiểm duyệt hàng loạt từ Quản lý kho tri thức',
                  skipAutoCheck: true,
                }),
              });
              okCount += 1;
            } catch (err) {
              failures.push({ ...t, error: err?.message || String(err) });
            }
          }
          if (state.detailData && draftTargets.some((t) => String(t.versionId) === String(state.detailData.versionId))) {
            clearAndCloseDetailPanel();
          }
          await loadKnowledge();
          void refreshNavCounts();
          if (resBox) {
            resBox.replaceChildren();
            const head = el('div', undefined, 'section-head');
            head.style.marginBottom = '8px';
            head.append(el('strong', `Kết quả gửi kiểm duyệt hàng loạt: ${okCount}/${draftTargets.length} thành công`));
            const btnClose = el('button', 'Đóng', 'btn-compact');
            btnClose.type = 'button';
            btnClose.onclick = () => { resBox.hidden = true; resBox.replaceChildren(); };
            head.append(btnClose);
            resBox.append(head);
            if (!failures.length) {
              resBox.append(el('div', `Đã gửi kiểm duyệt thành công ${okCount} bản nháp.`, 'notice ok'));
            } else {
              resBox.append(el('div', `Thành công: ${okCount}. Bị chặn/lỗi: ${failures.length}.`, 'notice warn'));
              const ul = el('ul');
              for (const f of failures) {
                ul.append(el('li', `${f.businessCode} (#${f.versionId}): ${f.error}`));
              }
              resBox.append(ul);
            }
            resBox.hidden = false;
          }
          showViewportToast(`Đã gửi kiểm duyệt ${okCount}/${draftTargets.length} bản nháp.`, failures.length ? `${failures.length} mục bị chặn.` : '', 6000);
        } finally {
          kmBatchSubmitDrafts.disabled = false;
        }
      };
    }
    const kmBatchClear = byId('kmBatchClear');
    if (kmBatchClear) {
      kmBatchClear.onclick = () => {
        selectedKmIds.clear();
        for (const cb of document.querySelectorAll('#items input[type="checkbox"]')) cb.checked = false;
        if (kmSelAll) kmSelAll.checked = false;
        const resBox = byId('kmBatchResults');
        if (resBox) { resBox.hidden = true; resBox.replaceChildren(); }
        refreshBatchBar();
      };
    }
    const renderBatchResultsBox = (ids, flagged, issueTotal) => {
      const resBox = byId('kmBatchResults');
      if (!resBox) return;
      resBox.replaceChildren();
      const head = el('div', undefined, 'section-head');
      head.style.marginBottom = '8px';
      head.append(el('strong', `Kết quả kiểm tra (${ids.length} tài liệu · ${issueTotal} vấn đề)`));
      const btnClose = el('button', 'Đóng danh sách', 'btn-compact');
      btnClose.type = 'button';
      btnClose.onclick = () => {
        state.lastBatchCheckData = null;
        resBox.hidden = true;
        resBox.replaceChildren();
      };
      head.append(btnClose);
      resBox.append(head);
      if (!flagged.length) {
        resBox.append(el('div', 'Tất cả tài liệu đã chọn đều không còn vấn đề cần rà soát.', 'notice ok'));
      } else {
        const tblWrap = el('div', undefined, 'tablewrap');
        const tbl = el('table');
        const thead = el('thead');
        const htr = el('tr');
        htr.append(el('th', 'Phiên bản'), el('th', 'Mã / Tiêu đề'), el('th', 'Số vấn đề'), el('th', 'Thao tác'));
        thead.append(htr);
        const tb = el('tbody');
        for (const f of flagged) {
          const tr = el('tr');
          const tdDoc = el('td');
          tdDoc.append(el('strong', f.codeText));
          if (f.titleText) tdDoc.append(el('div', f.titleText, 'sub doc-title-clamp'));
          if (f.items.length) tdDoc.append(el('div', f.items.join(' · '), 'sub'));
          const tdCnt = el('td', undefined, 'cell-nowrap');
          tdCnt.append(el('span', `${f.cnt} vấn đề`, 'badge badge-warn'));
          const tdAct = el('td', undefined, 'cell-nowrap');
          const btnOpen = el('button', 'Mở kiểm tra →', 'primary btn-compact');
          btnOpen.type = 'button';
          btnOpen.onclick = () => void openDetail(f.vid, 'issues');
          tdAct.append(btnOpen);
          tr.append(el('td', `#${f.vid}`, 'cell-nowrap'), tdDoc, tdCnt, tdAct);
          tb.append(tr);
        }
        tbl.append(thead, tb);
        tblWrap.append(tbl);
        resBox.append(tblWrap);
      }
      resBox.hidden = false;
    };

    window.__gdsRefreshBatchResults = async (savedVersionId) => {
      const data = state.lastBatchCheckData;
      const resBox = byId('kmBatchResults');
      if (!data || !resBox || resBox.hidden) return;
      const vidStr = String(savedVersionId);
      if (!data.ids.map(String).includes(vidStr)) return;
      const res = await api(`/api/admin/content/${vidStr}/issues`).catch(() => null);
      if (!res) return;
      const newCnt = Number(res.activeCount ?? 0);
      const newItems = Array.isArray(res.issues)
        ? res.issues.filter((it) => it && it.status !== 'resolved').slice(0, 3).map((it) => it.title || it.message || it.code || '').filter(Boolean)
        : [];
      const idx = data.flagged.findIndex((f) => String(f.vid) === vidStr);
      if (newCnt <= 0) {
        if (idx >= 0) data.flagged.splice(idx, 1);
      } else if (idx >= 0) {
        data.flagged[idx].cnt = newCnt;
        data.flagged[idx].items = newItems;
      } else {
        data.flagged.push({ vid: savedVersionId, cnt: newCnt, codeText: `#${savedVersionId}`, titleText: state.detailData?.title || '', items: newItems });
      }
      data.flagged.sort((a, b) => b.cnt - a.cnt);
      const total = data.flagged.reduce((acc, f) => acc + f.cnt, 0);
      renderBatchResultsBox(data.ids, data.flagged, total);
      const issPill = byId('detailIssuesCount');
      if (issPill && String(state.selectedVersionId) === vidStr) {
        issPill.textContent = String(newCnt);
        issPill.hidden = newCnt <= 0;
      }
    };

    const kmBatchCheck = byId('kmBatchCheck');
    if (kmBatchCheck) {
      kmBatchCheck.onclick = async () => {
        const ids = Array.from(selectedKmIds);
        if (!ids.length) return;
        kmBatchCheck.disabled = true;
        const resBox = byId('kmBatchResults');
        if (resBox) {
          resBox.hidden = false;
          resBox.replaceChildren(el('p', `Đang kiểm tra ${ids.length} tài liệu...`));
        }
        try {
          let issueTotal = 0;
          const flagged = [];
          for (const vid of ids) {
            const res = await api(`/api/admin/content/${vid}/issues`).catch(() => null);
            const cnt = Number(res?.activeCount ?? 0);
            issueTotal += cnt;
            if (cnt > 0) {
              const rowCb = document.querySelector(`#items input[type="checkbox"][data-vid="${vid}"]`);
              const rowEl = rowCb?.closest('tr');
              const labelCell = rowEl?.children?.[3];
              const codeText = labelCell?.querySelector('strong')?.textContent?.trim() || `#${vid}`;
              const titleText = labelCell?.querySelector('.doc-title-clamp, .sub')?.textContent?.trim() || '';
              const items = Array.isArray(res?.issues)
                ? res.issues.filter((it) => it && it.status !== 'resolved').slice(0, 3).map((it) => it.title || it.message || it.code || '')
                : [];
              flagged.push({ vid, cnt, codeText, titleText, items: items.filter(Boolean) });
            }
          }
          flagged.sort((a, b) => b.cnt - a.cnt);
          state.lastBatchCheckData = { ids, flagged };
          showAlert(`Đã kiểm tra ${ids.length} tài liệu: tổng cộng ${issueTotal} vấn đề cần rà soát (${flagged.length} tài liệu có vấn đề).`, 'info');
          renderBatchResultsBox(ids, flagged, issueTotal);
        } finally {
          kmBatchCheck.disabled = false;
        }
      };
    }

    for (const btn of document.querySelectorAll('#kmDomainTabs .tab-btn')) {
      btn.onclick = () => {
        for (const b of document.querySelectorAll('#kmDomainTabs .tab-btn')) b.classList.remove('active');
        btn.classList.add('active');
        state.kmDomain = btn.dataset.domain || '';
        state.kmPage = 1;
        void loadKnowledge();
      };
    }
    byId('filters').onsubmit = (e) => { e.preventDefault(); state.kmPage = 1; void loadKnowledge(); };
    byId('previous').onclick = () => { if (state.kmPage > 1) { state.kmPage--; void loadKnowledge(); } };
    byId('next').onclick = () => { state.kmPage++; void loadKnowledge(); };

    // Intake tabs & form
    for (const btn of document.querySelectorAll('#intakeTabs .tab-btn')) {
      btn.onclick = () => {
        for (const b of document.querySelectorAll('#intakeTabs .tab-btn')) b.classList.remove('active');
        btn.classList.add('active');
        const sub = btn.dataset.sub;
        byId('intakeSubForm').hidden = sub !== 'form';
        byId('intakeSubRss').hidden = sub !== 'rss';
        if (sub === 'rss') void loadRssEntries();
      };
    }
    byId('refreshRss').onclick = () => void loadRssEntries();
    byId('intakeDomain').onchange = () => updateIntakeDomainFields();
    byId('intakeRelKind').onchange = () => {
      byId('intakeTargetDoc').disabled = !byId('intakeRelKind').value;
    };

    byId('runAutoCheckBtn').onclick = async () => {
      const fd = new FormData(byId('intakeForm'));
      const payload = Object.fromEntries(fd.entries());
      // Mã SHA-256 của nội dung (cùng cách máy chủ tính khi lưu) để phát hiện bài trùng.
      try {
        const text = `${(payload.title || '').trim()}\n${(payload.summary || '').trim()}\n${(payload.bodyMarkdown || '').trim()}`.slice(0, 4000);
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        payload.sha256 = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch {
        // Trình duyệt không hỗ trợ: máy chủ báo thiếu SHA-256, không chặn việc lưu bản nháp.
      }
      const box = byId('intakeStatus');
      box.replaceChildren(el('div', 'Đang kiểm tra tự động...', 'notice'));
      try {
        const [chk, risk] = await Promise.all([
          api('/api/admin/content/auto-check', { method: 'POST', body: JSON.stringify(payload) }),
          api('/api/admin/content/classify-risk', { method: 'POST', body: JSON.stringify(payload) }),
        ]);
        box.replaceChildren(el('div', `Kiểm tra: ${chk.passed ? 'Đạt' : 'Cảnh báo'} · Mức rủi ro: ${risk.riskLevel} · Luồng đề xuất: ${risk.reviewTrack} (${risk.nextStep || ''})`, chk.passed ? 'notice ok' : 'notice warn'));
      } catch (err) {
        box.replaceChildren(el('div', err.message, 'notice error'));
      }
    };

    byId('intakeForm').onsubmit = async (e) => {
      e.preventDefault();
      const form = byId('intakeForm');
      const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries());
      payload.crossChecked = byId('intakeCrossChecked').checked;
      const box = byId('intakeStatus');
      try {
        const res = await api('/api/admin/content/intake', { method: 'POST', body: JSON.stringify(payload) });
        const thumbUrl = byId('intakeThumbUrl')?.value || '';
        const thumbAssetId = byId('intakeThumbAssetId')?.value || '';
        if (res.versionId && (thumbUrl || thumbAssetId)) {
          try {
            await api('/api/admin/content/' + encodeURIComponent(res.versionId) + '/media', {
              method: 'PUT',
              body: JSON.stringify({
                thumbnail: {
                  fileAssetId: thumbAssetId ? Number(thumbAssetId) : null,
                  externalUrl: thumbAssetId ? null : thumbUrl,
                  altText: (byId('intakeThumbAlt')?.value || payload.title || 'Ảnh minh họa').trim(),
                  caption: (byId('intakeThumbCaption')?.value || '').trim(),
                  sourceCredit: (byId('intakeThumbCredit')?.value || '').trim(),
                },
                inlineImages: [],
              }),
            });
          } catch (mediaErr) {
            console.warn('Lưu ảnh minh họa sau intake thất bại:', mediaErr);
          }
        }
        box.replaceChildren(el('div', `Đã tiếp nhận & lưu bản nháp #${res.versionId}. Bước tiếp: mở bài trong "Kiểm duyệt & công bố" › Bản nháp, bấm "Kiểm tra tự động" rồi "Gửi kiểm duyệt".`, 'notice ok'));
        form.reset();
        resetIntakeMediaPreview();
        updateIntakeDomainFields();
      } catch (err) {
        box.replaceChildren(el('div', err.message, 'notice error'));
      }
    };

    bindMediaManagerEvents();

    // Workflow tabs — luôn đóng và xóa sạch chi tiết phiên bản cũ khi chuyển tab (giữ nguyên thông báo hoàn tác còn hiệu lực).
    for (const btn of document.querySelectorAll('#wfStatusTabs .tab-btn')) {
      btn.onclick = () => {
        const nextStatus = btn.dataset.wf || 'cho_xac_minh';
        if (nextStatus === state.wfStatus && byId('detailPanel')?.hidden) return;
        const applyTab = () => {
          clearAndCloseDetailPanel();
          for (const b of document.querySelectorAll('#wfStatusTabs .tab-btn')) b.classList.remove('active');
          btn.classList.add('active');
          state.wfStatus = nextStatus;
          void loadWorkflowQueue();
        };
        if (state.detailDirty && state.selectedVersionId) {
          void guardUnsavedChanges(applyTab);
        } else {
          applyTab();
        }
      };
    }
    for (const btn of document.querySelectorAll('#wfTrackFilter .tab-btn')) {
      btn.onclick = () => {
        const nextTrack = btn.dataset.track || '';
        const applyTrack = () => {
          clearAndCloseDetailPanel();
          for (const b of document.querySelectorAll('#wfTrackFilter .tab-btn')) b.classList.remove('active');
          btn.classList.add('active');
          state.wfTrack = nextTrack;
          void loadWorkflowQueue();
        };
        if (state.detailDirty && state.selectedVersionId) {
          void guardUnsavedChanges(applyTrack);
        } else {
          applyTrack();
        }
      };
    }
    const histForm = byId('wfHistoryFilter');
    if (histForm) {
      histForm.onsubmit = (e) => {
        e.preventDefault();
        clearAndCloseDetailPanel();
        void loadWorkflowQueue();
      };
    }
    byId('refreshWorkflow').onclick = () => void loadWorkflowQueue();

    // Validity
    const valSearch = byId('validityDocSearch');
    if (valSearch) valSearch.oninput = () => renderValiditySelect(valSearch.value);
    byId('refreshValidity').onclick = () => void loadValidity();
    byId('validityForm').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(byId('validityForm'));
      const payload = Object.fromEntries(fd.entries());
      const st = byId('validityFormStatus');
      try {
        const res = await api('/api/admin/validity-review', { method: 'POST', body: JSON.stringify(payload) });
        const extra = (res.updatedLegalDocument ? ' Đã cập nhật ngày của văn bản căn cứ và tính lại hiệu lực.' : '')
          + (res.needsWithdraw ? ' Văn bản đã hết hiệu lực: Người phê duyệt cần bấm "Gỡ công bố" hoặc tạo phiên bản cập nhật.' : '');
        st.replaceChildren(el('div', `Đã lưu phiếu rà soát cho #${res.versionId} (${res.conclusion}).${extra}`, 'notice ok'));
        await loadValidity();
      } catch (err) {
        st.replaceChildren(el('div', err.message, 'notice error'));
      }
    };

    // RAG tabs & test
    for (const btn of document.querySelectorAll('#ragTabs .tab-btn')) {
      btn.onclick = () => {
        for (const b of document.querySelectorAll('#ragTabs .tab-btn')) b.classList.remove('active');
        btn.classList.add('active');
        const sub = btn.dataset.rag;
        byId('ragSubIndex').hidden = sub !== 'index';
        byId('ragSubTest').hidden = sub !== 'test';
        byId('ragSubEval').hidden = sub !== 'eval';
      };
    }
    byId('refreshRag').onclick = () => void loadRagOverview();
    const btnResync = byId('btnRagResync');
    if (btnResync) {
      btnResync.onclick = async () => {
        btnResync.disabled = true;
        try {
          const r = await api('/api/admin/rag/resync', { method: 'POST', body: '{}' });
          const stBox = byId('ragSyncStatus');
          if (stBox) {
            stBox.hidden = false;
            stBox.className = 'notice ok';
            stBox.textContent = `Đã đồng bộ chỉ mục RAG lúc ${fmtDate(r.syncedAt)}: ${r.activeEligibleCount} tài liệu hợp lệ (${r.totalChunks} chunks), ${r.excludedCount} tài liệu bị loại do gỡ công bố/hết hiệu lực.`;
          }
          await loadRagOverview();
        } catch (err) {
          showAlert(err.message, 'error');
        } finally {
          btnResync.disabled = false;
        }
      };
    }
    byId('ragTestForm').onsubmit = async (e) => {
      e.preventDefault();
      const q = byId('ragQuestion').value.trim();
      const mode = byId('ragMode').value;
      const dom = byId('ragDomain').value;
      const out = byId('ragTestOutput');
      out.replaceChildren(el('div', 'Đang chạy truy xuất & kiểm thử RAG...', 'notice'));
      try {
        const searchUrl = (mode === 'staff' ? '/api/admin/search' : '/api/search') + '?q=' + encodeURIComponent(q) + (dom !== 'ALL' ? '&domain=' + encodeURIComponent(dom) : '');
        const askUrl = mode === 'staff' ? '/api/admin/assistant/ask' : '/api/assistant/ask';
        const [sr, ar] = await Promise.all([
          api(searchUrl),
          api(askUrl, { method: 'POST', body: JSON.stringify({ question: q, domain: dom }) }),
        ]);
        out.replaceChildren();
        const box = el('div', undefined, 'panel');
        box.append(
          el('h3', `Kết quả kiểm thử (${mode === 'staff' ? 'Nội bộ' : 'Công khai'})`),
          el('p', `Intent: ${ar.intent || '—'} · Status: ${ar.status || '—'} · Model Active: ${ar.modelActive ? 'Có' : 'Không'} · Nguồn trích dẫn: ${(ar.evidence || []).length}`),
          el('div', ar.answer?.summary || ar.notice || '(Không có tóm tắt)', 'detail-box'),
        );
        const hits = sr.results || [];
        box.append(el('h3', `Tài liệu truy xuất (${hits.length} kết quả)`));
        for (const h of hits) {
          box.append(el('div', `[${h.domainCode}] ${h.businessCode} — ${h.title} (score: ${h.score ?? '—'})`, 'detail-box'));
        }
        out.append(box);
      } catch (err) {
        out.replaceChildren(el('div', err.message, 'notice error'));
      }
    };

    // Feedback tabs
    for (const btn of document.querySelectorAll('#fbTabs .tab-btn')) {
      btn.onclick = () => {
        for (const b of document.querySelectorAll('#fbTabs .tab-btn')) b.classList.remove('active');
        btn.classList.add('active');
        const sub = btn.dataset.fb;
        byId('fbSubPublic').hidden = sub !== 'public';
        byId('fbSubAssistant').hidden = sub !== 'assistant';
        byId('fbSubInsights').hidden = sub !== 'insights';
      };
    }
    byId('refreshFeedbackAll').onclick = () => void loadFeedbackAll();
    byId('pubFilterStatus').onchange = () => void loadPublicFeedback();
    byId('pubFilterKind').onchange = () => void loadPublicFeedback();

    const wfBatchPubSel = byId('wfBatchPublishSelected');
    if (wfBatchPubSel) {
      wfBatchPubSel.onclick = () => {
        const targets = wfCurrentRows.filter((r) => selectedWfIds.has(Number(r.versionId)));
        void runBulkPublish(targets);
      };
    }
    const wfBatchPubAll = byId('wfBatchPublishAll');
    if (wfBatchPubAll) {
      wfBatchPubAll.onclick = () => {
        void runBulkPublish([...wfCurrentRows]);
      };
    }
    const wfBatchClear = byId('wfBatchClear');
    if (wfBatchClear) {
      wfBatchClear.onclick = () => {
        selectedWfIds.clear();
        for (const cb of document.querySelectorAll('#wfBody input[data-wf-vid]')) cb.checked = false;
        refreshWfBatchBar();
      };
    }
    // Users
    const btnCreateUser = byId('btnOpenCreateUser');
    if (btnCreateUser) btnCreateUser.onclick = () => openCreateUserModal();
    byId('refreshUsers').onclick = () => void loadUsers();
    byId('userFilters').onsubmit = (e) => { e.preventDefault(); void loadUsers(); };

    // System tabs
    for (const btn of document.querySelectorAll('#sysTabs .tab-btn')) {
      btn.onclick = () => {
        for (const b of document.querySelectorAll('#sysTabs .tab-btn')) b.classList.remove('active');
        btn.classList.add('active');
        const sub = btn.dataset.sys;
        byId('sysSubStatus').hidden = sub !== 'status';
        byId('sysSubCategories').hidden = sub !== 'categories';
        byId('sysSubUnits').hidden = sub !== 'units';
      };
    }
    byId('refreshSystem').onclick = () => void loadSystem();
    byId('refreshTrash').onclick = () => void loadTrash();

    // Logout
    byId('logout').onclick = async () => {
      await api('/api/auth/logout', { method: 'POST', body: '{}' }).catch(() => {});
      window.location.href = './login.html';
    };
  }

  // --- Quản lý hình ảnh minh họa (tách biệt minh chứng PDF / RAG) ---
  const MAX_MEDIA_BYTES = 3 * 1024 * 1024;
  const ALLOWED_MEDIA_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
  let mediaPickerCallback = null;
  let mediaLibraryCache = null;

  function resetIntakeMediaPreview() {
    const prev = byId('intakeThumbPreview');
    const badge = byId('intakeThumbBadge');
    if (prev) prev.src = window.GDSMedia ? window.GDSMedia.PLACEHOLDER : './assets/media/placeholder-default.jpg';
    if (badge) badge.textContent = 'Tự động';
    if (byId('intakeThumbUrl')) byId('intakeThumbUrl').value = '';
    if (byId('intakeThumbAssetId')) byId('intakeThumbAssetId').value = '';
    if (byId('intakeMediaStatus')) byId('intakeMediaStatus').textContent = '';
  }

  function applyIntakeMediaSelection(asset) {
    const prev = byId('intakeThumbPreview');
    const badge = byId('intakeThumbBadge');
    if (prev) prev.src = asset.src;
    if (badge) badge.textContent = 'Đã chọn';
    if (byId('intakeThumbUrl')) byId('intakeThumbUrl').value = asset.fileAssetId ? '' : asset.src;
    if (byId('intakeThumbAssetId')) byId('intakeThumbAssetId').value = asset.fileAssetId ? String(asset.fileAssetId) : '';
    if (byId('intakeThumbAlt') && !byId('intakeThumbAlt').value.trim()) {
      byId('intakeThumbAlt').value = asset.alt || asset.title || '';
    }
    if (byId('intakeThumbCredit') && !byId('intakeThumbCredit').value.trim()) {
      byId('intakeThumbCredit').value = asset.credit || '';
    }
  }

  async function fetchMediaLibraryItems() {
    if (mediaLibraryCache) return mediaLibraryCache;
    let uploaded = [];
    try {
      const res = await api('/api/media/library');
      uploaded = Array.isArray(res?.uploaded) ? res.uploaded : [];
    } catch {
      uploaded = [];
    }
    const curated = window.GDSMedia ? window.GDSMedia.PICKER_ASSETS : [];
    mediaLibraryCache = [
      ...uploaded.map((u) => ({
        fileAssetId: u.id,
        src: u.src,
        domain: 'ALL',
        category: u.category || 'Ảnh tải lên',
        title: u.alt || 'Ảnh tải lên #' + u.id,
        alt: u.alt || '',
        credit: u.credit || '',
      })),
      ...curated,
    ];
    return mediaLibraryCache;
  }

  function renderMediaPickerGrid(items, filterDomain) {
    const grid = byId('mediaPickerGrid');
    if (!grid) return;
    grid.replaceChildren();
    const list = items.filter((a) => filterDomain === 'ALL' || a.domain === filterDomain || a.domain === 'ALL');
    if (!list.length) {
      grid.append(el('p', 'Chưa có ảnh trong nhóm này.', 'muted'));
      return;
    }
    for (const asset of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gds-media-picker-item';
      const fig = document.createElement('figure');
      fig.className = 'gds-media-frame';
      const img = document.createElement('img');
      img.className = 'gds-media-img';
      img.src = asset.src;
      img.alt = asset.alt || asset.category || 'Ảnh minh họa';
      img.loading = 'lazy';
      fig.append(img);
      const label = el('span', asset.category || asset.title || asset.id);
      btn.append(fig, label);
      btn.onclick = () => {
        byId('mediaPickerModal').hidden = true;
        if (typeof mediaPickerCallback === 'function') mediaPickerCallback(asset);
      };
      grid.append(btn);
    }
  }

  async function openMediaPicker(onSelect) {
    mediaPickerCallback = onSelect;
    const modal = byId('mediaPickerModal');
    if (!modal) return;
    modal.hidden = false;
    const items = await fetchMediaLibraryItems();
    renderMediaPickerGrid(items, 'ALL');
    for (const b of document.querySelectorAll('#mediaPickerFilter .tab-btn')) {
      b.classList.toggle('active', b.dataset.mpFilter === 'ALL');
      b.onclick = () => {
        for (const x of document.querySelectorAll('#mediaPickerFilter .tab-btn')) x.classList.remove('active');
        b.classList.add('active');
        renderMediaPickerGrid(items, b.dataset.mpFilter || 'ALL');
      };
    }
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Không đọc được tệp ảnh'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadMediaFile(file, meta, statusEl) {
    if (!ALLOWED_MEDIA_MIMES.has(file.type)) {
      throw new Error('Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc AVIF.');
    }
    if (file.size <= 0 || file.size > MAX_MEDIA_BYTES) {
      throw new Error('Dung lượng ảnh tối đa là 3 MB.');
    }
    if (statusEl) statusEl.textContent = 'Đang tải ảnh lên máy chủ...';
    const dataBase64 = await readFileAsBase64(file);
    const res = await api('/api/admin/media/upload', {
      method: 'POST',
      body: JSON.stringify({
        mimeType: file.type,
        dataBase64,
        assetKind: meta.assetKind || 'media_thumbnail',
        altText: (meta.altText || file.name.replace(/\.[^.]+$/, '') || 'Ảnh minh họa').slice(0, 300),
        caption: meta.caption || '',
        sourceCredit: meta.sourceCredit || '',
        licenseInfo: meta.licenseInfo || '',
      }),
    });
    mediaLibraryCache = null;
    if (statusEl) statusEl.textContent = `Đã tải ảnh lên thành công (#${res.id}).`;
    return res;
  }

  function bindMediaManagerEvents() {
    const closeBtn = byId('mediaPickerClose');
    if (closeBtn) closeBtn.onclick = () => { byId('mediaPickerModal').hidden = true; };

    const pickBtn = byId('intakePickMediaBtn');
    if (pickBtn) pickBtn.onclick = () => void openMediaPicker(applyIntakeMediaSelection);

    const clearBtn = byId('intakeClearMediaBtn');
    if (clearBtn) clearBtn.onclick = () => resetIntakeMediaPreview();

    const uploadInput = byId('intakeUploadMedia');
    if (uploadInput) {
      uploadInput.onchange = async () => {
        const file = uploadInput.files?.[0];
        if (!file) return;
        const st = byId('intakeMediaStatus');
        try {
          const uploaded = await uploadMediaFile(file, {
            assetKind: 'media_thumbnail',
            altText: byId('intakeThumbAlt')?.value || '',
            caption: byId('intakeThumbCaption')?.value || '',
            sourceCredit: byId('intakeThumbCredit')?.value || '',
          }, st);
          applyIntakeMediaSelection({
            fileAssetId: uploaded.id,
            src: uploaded.src,
            alt: uploaded.altText,
            credit: uploaded.sourceCredit,
          });
        } catch (err) {
          if (st) st.textContent = 'Lỗi tải ảnh: ' + err.message;
        } finally {
          uploadInput.value = '';
        }
      };
    }
  }

  async function loadDetailMedia(versionId, detailData) {
    const panel = byId('detailMediaPanel');
    const mount = byId('detailMediaContent');
    if (!panel || !mount) return;
    panel.hidden = false;
    mount.replaceChildren(el('p', 'Đang tải thông tin hình ảnh...', 'muted'));

    let current = { thumbnail: null, inlineImages: [] };
    try {
      current = await api('/api/admin/content/' + encodeURIComponent(versionId) + '/media');
    } catch {
      current = { thumbnail: null, inlineImages: [] };
    }

    const fallback = window.GDSMedia
      ? window.GDSMedia.resolve({
        domain: detailData?.domainCode || detailData?.domain,
        title: detailData?.title,
        summary: detailData?.summary,
      })
      : { src: './assets/media/placeholder-default.jpg', alt: 'Ảnh minh họa mặc định' };

    let thumbState = current.thumbnail ? {
      fileAssetId: current.thumbnail.fileAssetId || null,
      externalUrl: current.thumbnail.fileAssetId ? null : current.thumbnail.src,
      src: current.thumbnail.src,
      altText: current.thumbnail.altText || '',
      caption: current.thumbnail.caption || '',
      sourceCredit: current.thumbnail.sourceCredit || '',
      licenseInfo: current.thumbnail.licenseInfo || '',
    } : null;

    let inlineState = Array.isArray(current.inlineImages)
      ? current.inlineImages.map((x) => ({
        fileAssetId: x.fileAssetId || null,
        externalUrl: x.fileAssetId ? null : x.src,
        src: x.src,
        altText: x.altText || 'Ảnh minh họa trong nội dung',
        caption: x.caption || '',
        sourceCredit: x.sourceCredit || '',
        licenseInfo: x.licenseInfo || '',
      }))
      : [];

    function renderEditor() {
      mount.replaceChildren();
      const row = el('div', undefined, 'gds-admin-media-preview-row');
      const fig = document.createElement('figure');
      fig.className = 'gds-media-frame gds-admin-media-preview';
      const img = document.createElement('img');
      img.className = 'gds-media-img';
      img.src = thumbState ? thumbState.src : fallback.src;
      img.alt = thumbState ? thumbState.altText : fallback.alt;
      const badge = el('span', thumbState ? 'Ảnh riêng' : 'Tự động fallback', 'gds-media-badge');
      fig.append(img, badge);

      const fields = el('div', undefined, 'gds-admin-media-fields');
      const actions = el('div', undefined, 'wf-row');
      const pickBtn = el('button', 'Chọn từ thư viện', '');
      pickBtn.type = 'button';
      pickBtn.onclick = () => void openMediaPicker((asset) => {
        thumbState = {
          fileAssetId: asset.fileAssetId || null,
          externalUrl: asset.fileAssetId ? null : asset.src,
          src: asset.src,
          altText: thumbState?.altText || asset.alt || asset.title || detailData?.title || '',
          caption: thumbState?.caption || '',
          sourceCredit: thumbState?.sourceCredit || asset.credit || '',
          licenseInfo: thumbState?.licenseInfo || '',
        };
        renderEditor();
      });

      const uploadLabel = document.createElement('label');
      uploadLabel.className = 'gds-upload-btn';
      uploadLabel.textContent = 'Tải ảnh đại diện mới';
      const uploadInput = document.createElement('input');
      uploadInput.type = 'file';
      uploadInput.accept = 'image/jpeg,image/png,image/webp,image/avif';
      uploadInput.hidden = true;
      uploadLabel.append(uploadInput);

      const clearBtn = el('button', 'Gỡ ảnh (dùng tự động)');
      clearBtn.type = 'button';
      clearBtn.onclick = () => { thumbState = null; renderEditor(); };

      actions.append(pickBtn, uploadLabel, clearBtn);

      const status = el('div', '', 'muted');
      const altWrap = el('label', 'Văn bản thay thế (Alt text)');
      const altIn = document.createElement('input');
      altIn.maxLength = 300;
      altIn.value = thumbState?.altText || '';
      altIn.oninput = () => { if (thumbState) thumbState.altText = altIn.value; };
      altWrap.append(altIn);

      const capWrap = el('label', 'Chú thích hình ảnh');
      const capIn = document.createElement('input');
      capIn.maxLength = 500;
      capIn.value = thumbState?.caption || '';
      capIn.oninput = () => { if (thumbState) thumbState.caption = capIn.value; };
      capWrap.append(capIn);

      const creditWrap = el('label', 'Nguồn ảnh & quyền sử dụng');
      const creditIn = document.createElement('input');
      creditIn.maxLength = 300;
      creditIn.value = thumbState?.sourceCredit || '';
      creditIn.oninput = () => { if (thumbState) thumbState.sourceCredit = creditIn.value; };
      creditWrap.append(creditIn);

      uploadInput.onchange = async () => {
        const f = uploadInput.files?.[0];
        if (!f) return;
        try {
          const up = await uploadMediaFile(f, {
            assetKind: 'media_thumbnail',
            altText: altIn.value || detailData?.title || 'Ảnh minh họa',
            caption: capIn.value || '',
            sourceCredit: creditIn.value || '',
          }, status);
          thumbState = {
            fileAssetId: up.id,
            externalUrl: null,
            src: up.src,
            altText: up.altText,
            caption: up.caption || '',
            sourceCredit: up.sourceCredit || '',
            licenseInfo: up.licenseInfo || '',
          };
          renderEditor();
        } catch (err) {
          status.textContent = 'Lỗi tải ảnh: ' + err.message;
        }
      };

      const inlineHeader = el('div', undefined, 'wf-row');
      inlineHeader.style.marginTop = '8px';
      const addInlineBtn = el('button', '+ Thêm ảnh minh họa trong nội dung');
      addInlineBtn.type = 'button';
      addInlineBtn.onclick = () => void openMediaPicker((asset) => {
        inlineState.push({
          fileAssetId: asset.fileAssetId || null,
          externalUrl: asset.fileAssetId ? null : asset.src,
          src: asset.src,
          altText: asset.alt || asset.title || 'Ảnh minh họa nội dung',
          caption: '',
          sourceCredit: asset.credit || '',
          licenseInfo: '',
        });
        renderEditor();
      });

      const saveBtn = el('button', 'Lưu cấu hình hình ảnh', 'primary');
      saveBtn.type = 'button';
      if (!hasAnyRole('editor', 'admin')) {
        addInlineBtn.hidden = true;
        saveBtn.hidden = true;
      }
      saveBtn.onclick = async () => {
        status.textContent = 'Đang lưu...';
        try {
          await api('/api/admin/content/' + encodeURIComponent(versionId) + '/media', {
            method: 'PUT',
            body: JSON.stringify({
              thumbnail: thumbState ? {
                fileAssetId: thumbState.fileAssetId,
                externalUrl: thumbState.externalUrl,
                altText: (altIn.value || thumbState.altText || detailData?.title || 'Ảnh minh họa').trim(),
                caption: (capIn.value || thumbState.caption || '').trim(),
                sourceCredit: (creditIn.value || thumbState.sourceCredit || '').trim(),
                licenseInfo: (thumbState.licenseInfo || '').trim(),
              } : null,
              inlineImages: inlineState,
            }),
          });
          status.textContent = 'Đã lưu cấu hình hình ảnh minh họa thành công.';
        } catch (err) {
          status.textContent = 'Không lưu được ảnh: ' + err.message;
        }
      };
      inlineHeader.append(addInlineBtn, saveBtn);

      fields.append(actions, altWrap, capWrap, creditWrap, inlineHeader, status);
      row.append(fig, fields);
      mount.append(row);

      if (inlineState.length) {
        const listEl = el('div', undefined, 'gds-inline-media-list');
        inlineState.forEach((entry, idx) => {
          const card = el('div', undefined, 'gds-inline-media-card');
          const f = document.createElement('figure');
          f.className = 'gds-media-frame';
          const im = document.createElement('img');
          im.className = 'gds-media-img';
          im.src = entry.src;
          im.alt = entry.altText || 'Ảnh minh họa nội dung';
          f.append(im);
          const lbl = el('span', entry.altText || 'Ảnh #' + (idx + 1), 'muted');
          const rm = el('button', 'Gỡ ảnh này');
          rm.type = 'button';
          rm.onclick = () => { inlineState.splice(idx, 1); renderEditor(); };
          card.append(f, lbl, rm);
          listEl.append(card);
        });
        mount.append(listEl);
      }
    }

    renderEditor();
  }

  async function boot() {
    bindEvents();
    const gate = byId('gate');
    try {
      const me = await api('/api/auth/me');
      const user = me.user || me;
      state.user = user;
      const roles = user.roles || [];
      if (!roles.some((r) => ['editor', 'reviewer', 'publisher', 'admin'].includes(r))) {
        gate.className = 'panel notice error';
        gate.textContent = 'Tài khoản của bạn chưa được cấp quyền nhân sự / quản trị.';
        return;
      }
      gate.hidden = true;
      byId('workspace').hidden = false;
      byId('logout').hidden = false;
      byId('whoami').textContent = user.displayName || user.email;
      applyMenuPermissions();
      applyAdminLang();
      void refreshNavCounts();
      await restoreRoute();
    } catch (err) {
      gate.className = 'panel notice warn';
      const link = el('a', 'Đăng nhập tại đây →');
      link.href = './login.html';
      gate.replaceChildren(el('span', (err.message || 'Cần đăng nhập tài khoản quản trị.') + ' '), link);
    }
  }

  void boot();
})();
