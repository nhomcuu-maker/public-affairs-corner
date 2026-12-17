(() => {
  'use strict';
  const el = (id) => document.getElementById(id);
  const txt = (v) => (v === null || v === undefined ? '' : String(v));
  let allItems = [];

  function cell(tr, value) {
    const td = document.createElement('td');
    td.textContent = txt(value);
    tr.append(td);
  }
  function renderRows() {
    const dom = el('fDomain').value;
    const st = el('fStatus').value;
    const list = allItems.filter((x) => (!dom || x.domainCode === dom) && (!st || x.effectiveStatus === st));
    el('rowCount').textContent = `${list.length} / ${allItems.length} tài liệu`;
    const body = el('rowsBody');
    body.replaceChildren();
    list.forEach((item, idx) => {
      const tr = document.createElement('tr');
      cell(tr, idx + 1);
      cell(tr, item.businessCode);
      cell(tr, item.domainCode);
      cell(tr, item.documentNumber || '-');
      cell(tr, item.title);
      cell(tr, item.effectiveFrom ? String(item.effectiveFrom).slice(0, 10) : '-');
      cell(tr, item.effectiveTo ? String(item.effectiveTo).slice(0, 10) : 'Chưa ấn định');
      cell(tr, item.effectiveStatus);
      cell(tr, item.scopeKind);
      cell(tr, item.incomingRelation || 'Không có');
      cell(tr, item.conclusion || 'Đạt');
      body.append(tr);
    });
  }
  async function init() {
    const gate = el('gate');
    try {
      const me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then((r) => {
        if (!r.ok) throw new Error('Vui lòng đăng nhập tài khoản nhân sự để xem phiếu rà soát.');
        return r.json();
      });
      el('whoami').textContent = me.user.displayName + ' · ' + me.user.roles.join(', ');
      const res = await fetch('/api/admin/validity-review', { credentials: 'same-origin', cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'HTTP ' + res.status);

      allItems = data.items || [];
      el('metaLine').textContent = `Cập nhật lúc ${String(data.generatedAt).slice(0, 19)} · Tổng ${data.summary.total} tài liệu đang công bố`;
      const cards = el('summaryCards');
      cards.replaceChildren();
      for (const [label, val] of [
        ['Tổng công bố', data.summary.total],
        ['Còn hiệu lực', data.summary.active],
        ['Hết hiệu lực', data.summary.expired],
        ['Sửa đổi một phần', data.summary.partial],
      ]) {
        const div = document.createElement('div');
        div.className = 'metric';
        const l = document.createElement('div');
        l.textContent = label;
        const s = document.createElement('strong');
        s.textContent = String(val);
        div.append(l, s);
        cards.append(div);
      }

      el('fDomain').addEventListener('change', renderRows);
      el('fStatus').addEventListener('change', renderRows);
      el('printBtn').addEventListener('click', () => window.print());
      renderRows();
      gate.hidden = true;
      el('content').hidden = false;
    } catch (err) {
      gate.textContent = err.message || String(err);
    }
  }
  init();
})();
