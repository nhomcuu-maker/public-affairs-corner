(() => {
  'use strict';
  const ids = (n) => document.getElementById(n);
  const create = (root, tag, txt, css) => {
    const el = document.createElement(tag);
    if (txt !== undefined) el.textContent = String(txt);
    if (css) el.className = css;
    root.append(el);
    return el;
  };
  const displayDate = (x) => {
    if (!x) return '';
    const d = new Date(x);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN');
  };

  const KIND_LABELS = {
    content_error: 'Nội dung sai / hết hiệu lực',
    suggestion: 'Góp ý, đề xuất',
    question: 'Câu hỏi',
    scam_tip: 'Thủ đoạn lừa đảo mới',
    other: 'Khác',
  };
  const STATUS_LABELS = {
    received: 'Đã tiếp nhận',
    in_review: 'Đang xem xét',
    resolved: 'Đã xử lý',
    rejected: 'Không thể thực hiện',
  };

  async function loadPublicFeedback() {
    const pubList = ids('pub-list');
    const statusEl = ids('fb-status');
    if (!pubList) return;
    pubList.replaceChildren();
    const st = ids('pub-filter-status')?.value || '';
    const kd = ids('pub-filter-kind')?.value || '';
    const qs = new URLSearchParams();
    if (st) qs.set('status', st);
    if (kd) qs.set('kind', kd);
    const url = '/api/admin/feedback/public' + (qs.toString() ? '?' + qs.toString() : '');
    try {
      const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw Error(
          response.status === 401
            ? 'Cần đăng nhập tài khoản nội bộ (Admin/Reviewer).'
            : response.status === 403
              ? 'Tài khoản chưa được cấp quyền Admin/Reviewer.'
              : body.message || 'HTTP ' + response.status,
        );
      }
      const items = body.items || [];
      if (!items.length) {
        create(pubList, 'p', 'Chưa có ý kiến phản ánh nào từ người dùng.');
        return;
      }
      for (const item of items) {
        const card = create(pubList, 'div', undefined, 'source');
        create(
          card,
          'strong',
          `${item.trackingCode} · ${KIND_LABELS[item.kind] || item.kind} · [${STATUS_LABELS[item.status] || item.status}]`,
        );
        create(card, 'p', `Tiêu đề: ${item.subject}`);
        create(card, 'p', item.message);
        const metaParts = [`Gửi lúc ${displayDate(item.createdAt)}`];
        if (item.relatedCode) metaParts.push(`Bài liên quan: ${item.relatedCode}`);
        if (item.email) metaParts.push(`Email: ${item.email}`);
        create(card, 'p', metaParts.join(' · '), 'sub');

        const form = create(card, 'div');
        form.style.marginTop = '8px';
        form.style.display = 'flex';
        form.style.flexDirection = 'column';
        form.style.gap = '6px';

        const sel = create(form, 'select');
        for (const [k, label] of Object.entries(STATUS_LABELS)) {
          const opt = create(sel, 'option', label);
          opt.value = k;
          if (k === item.status) opt.selected = true;
        }
        const txt = create(form, 'textarea');
        txt.rows = 2;
        txt.maxLength = 2000;
        txt.placeholder = 'Nhập phản hồi chính thức cho người dùng (hiển thị khi tra cứu mã)...';
        txt.value = item.reply || '';

        const btn = create(form, 'button', 'Lưu phản hồi & cập nhật trạng thái');
        btn.type = 'button';
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            const res = await fetch('/api/admin/feedback/public/' + encodeURIComponent(item.id) + '/reply', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: sel.value, reply: txt.value }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw Error(data.message || 'HTTP ' + res.status);
            statusEl.className = '';
            statusEl.textContent = `Đã cập nhật phản hồi cho ${item.trackingCode}.`;
            await loadPublicFeedback();
          } catch (e) {
            btn.disabled = false;
            statusEl.className = 'error';
            statusEl.textContent = e.message || String(e);
          }
        });
      }
    } catch (err) {
      statusEl.className = 'error';
      statusEl.textContent = err.message || String(err);
    }
  }

  async function loadAssistantFeedback() {
    const stats = ids('fb-stats');
    const list = ids('fb-list');
    const status = ids('fb-status');
    stats.replaceChildren();
    list.replaceChildren();
    try {
      const response = await fetch('/api/admin/feedback', { credentials: 'same-origin', cache: 'no-store' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw Error(
          response.status === 401
            ? 'Cần đăng nhập tài khoản nội bộ.'
            : response.status === 403
              ? 'Tài khoản chưa được cấp quyền.'
              : body.message || 'HTTP ' + response.status,
        );
      }
      status.className = '';
      status.textContent = 'Đã tải dữ liệu phản hồi người dùng và ' + (body.items?.length || 0) + ' đánh giá trợ lý.';
      for (const r of body.stats || []) {
        create(stats, 'p', `${r.vote === 'helpful' ? 'Hữu ích' : 'Chưa hữu ích'} · ${r.reason}: ${r.total}`);
      }
      if (!body.stats?.length) create(stats, 'p', 'Chưa có đánh giá trợ lý nào.');
      for (const item of body.items || []) {
        const card = create(list, 'div', undefined, 'source');
        create(card, 'strong', `#${item.id} · ${item.vote === 'helpful' ? 'Hữu ích' : 'Chưa hữu ích'} · ${item.reason}`);
        create(card, 'p', `Chế độ ${item.scope} · ${item.intent} · ${item.answerStatus} · ${item.sourceCount} nguồn`, 'sub');
        create(card, 'p', `Gửi lúc ${displayDate(item.createdAt)} · ${item.reviewStatus}`, 'sub');
        if (item.reviewStatus === 'pending') {
          const button = create(card, 'button', 'Đánh dấu đã xem xét');
          button.type = 'button';
          button.addEventListener('click', async () => {
            button.disabled = true;
            try {
              const res = await fetch('/api/admin/feedback/' + encodeURIComponent(item.id) + '/review', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: '{}',
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) throw Error(data.message || 'HTTP ' + res.status);
              await loadAssistantFeedback();
            } catch (e) {
              button.disabled = false;
              status.textContent = e.message || String(e);
            }
          });
        }
      }
      if (!body.items?.length) create(list, 'p', 'Chưa có đánh giá trợ lý nào.');
    } catch (err) {
      status.className = 'error';
      status.textContent = err.message || String(err);
    }
  }

  ids('pub-filter-status')?.addEventListener('change', () => void loadPublicFeedback());
  ids('pub-filter-kind')?.addEventListener('change', () => void loadPublicFeedback());
  ids('pub-refresh')?.addEventListener('click', () => {
    void loadPublicFeedback();
    void loadAssistantFeedback();
  });

  void loadPublicFeedback();
  void loadAssistantFeedback();
})();
