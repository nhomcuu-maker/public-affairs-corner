(() => {
  'use strict';
  const el = (id) => document.getElementById(id);
  const txt = (v) => (v === null || v === undefined ? '' : String(v));
  function cell(tr, text) {
    const td = document.createElement('td');
    td.textContent = txt(text);
    tr.append(td);
  }
  async function init() {
    const gate = el('gate');
    const params = new URLSearchParams(location.search);
    const versionId = params.get('versionId') || '';
    if (!/^[1-9]\d{0,14}$/.test(versionId)) {
      gate.textContent = 'Thiếu tham số versionId hợp lệ trên URL (?versionId=...).';
      return;
    }
    try {
      const me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then((r) => {
        if (!r.ok) throw new Error('Vui lòng đăng nhập tài khoản nhân sự để xem lịch sử.');
        return r.json();
      });
      el('whoami').textContent = me.user.displayName + ' · ' + me.user.roles.join(', ');
      const res = await fetch('/api/admin/content/' + encodeURIComponent(versionId) + '/history', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'HTTP ' + res.status);

      el('docTitle').textContent = data.item.canonicalTitle;
      el('docMeta').textContent = `Mã nghiệp vụ: ${data.item.businessCode} · Nhóm: ${data.item.domainCode} · Item #${data.item.itemId}`;
      el('verCount').textContent = data.versions.length + ' phiên bản';
      el('evtCount').textContent = data.events.length + ' sự kiện';

      const vb = el('versionsBody');
      vb.replaceChildren();
      for (const v of data.versions) {
        const tr = document.createElement('tr');
        cell(tr, `#${v.versionId} (v${v.versionNo})`);
        cell(tr, v.title);
        cell(tr, v.editorialStatus);
        cell(tr, v.supersedesVersionId ? `Thay thế #${v.supersedesVersionId}` : 'Bản gốc');
        cell(tr, [v.createdByName, v.approvedByName].filter(Boolean).join(' / '));
        cell(tr, [v.createdAt, v.publishedAt, v.withdrawnAt].filter(Boolean).map((x) => String(x).slice(0, 19)).join(' · '));
        vb.append(tr);
      }

      const eb = el('eventsBody');
      eb.replaceChildren();
      for (const e of data.events) {
        const tr = document.createElement('tr');
        cell(tr, String(e.occurredAt || '').slice(0, 19));
        cell(tr, `#${e.versionId} (v${e.versionNo})`);
        cell(tr, e.action);
        cell(tr, `${e.fromStatus} → ${e.toStatus}`);
        cell(tr, e.actorName || '-');
        cell(tr, e.reasonNote || '');
        eb.append(tr);
      }

      gate.hidden = true;
      el('content').hidden = false;
    } catch (err) {
      gate.textContent = err.message || String(err);
    }
  }
  init();
})();
