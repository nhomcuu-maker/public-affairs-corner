/* ============================================================================
   Góc Dân Sinh - Bộ tiêu chí kiểm duyệt & hiển thị chỉ đọc cho Người kiểm duyệt
   - Không cho phép Người kiểm duyệt chỉnh sửa, phê duyệt hay công bố trực tiếp.
   - Đọc đầy đủ cấu trúc 6 nhóm Thủ tục hành chính (ADMIN), LEGAL và SCAM.
   - Bộ tiêu chí gồm 6 chiều: độ tin cậy, tính chính xác, tính đầy đủ,
     tính cập nhật, tính nhất quán, tính toàn vẹn.
   ============================================================================ */
(function () {
  'use strict';

  const CRITERIA_BY_DOMAIN = {
    ADMIN: [
      { key: 'trust', cat: 'Độ tin cậy', text: 'Nguồn công bố và đường dẫn chính thức đáng tin cậy (.gov.vn / chinhphu.vn / cơ quan có thẩm quyền).' },
      { key: 'accuracy', cat: 'Tính chính xác', text: 'Tên, mã thủ tục, thời hạn giải quyết, phí và lệ phí khớp với văn bản gốc.' },
      { key: 'completeness', cat: 'Tính đầy đủ', text: 'Đủ đối tượng, cơ quan tiếp nhận, thành phần hồ sơ, mẫu đơn và các bước thực hiện.' },
      { key: 'currency', cat: 'Tính cập nhật', text: 'Văn bản căn cứ và thủ tục còn hiệu lực áp dụng tại thời điểm kiểm duyệt.' },
      { key: 'consistency', cat: 'Tính nhất quán', text: 'Thông tin giữa tóm tắt, điều kiện, hồ sơ, phí/lệ phí và trình tự không mâu thuẫn.' },
      { key: 'integrity', cat: 'Tính toàn vẹn', text: 'Tệp mẫu đơn đính kèm và đường dẫn trực tuyến mở/tải được, đúng thủ tục.' },
    ],
    LEGAL: [
      { key: 'trust', cat: 'Độ tin cậy', text: 'Nguồn văn bản pháp luật chính thống, xác minh được số hiệu và cơ quan ban hành.' },
      { key: 'accuracy', cat: 'Tính chính xác', text: 'Đối tượng hưởng, mức hưởng và điều khoản viện dẫn đúng nguyên văn bản gốc.' },
      { key: 'completeness', cat: 'Tính đầy đủ', text: 'Đầy đủ tóm tắt, điều kiện hưởng, hướng dẫn thực hiện và văn bản căn cứ.' },
      { key: 'currency', cat: 'Tính cập nhật', text: 'Ngày ban hành, hiệu lực, hết hiệu lực và quan hệ thay thế/sửa đổi chính xác.' },
      { key: 'consistency', cat: 'Tính nhất quán', text: 'Nội dung chính, tóm tắt và điều kiện hưởng không mâu thuẫn lẫn nhau.' },
      { key: 'integrity', cat: 'Tính toàn vẹn', text: 'Không cắt mất nội dung quan trọng; các liên kết văn bản gốc hoạt động đúng.' },
    ],
    SCAM: [
      { key: 'trust', cat: 'Độ tin cậy', text: 'Nguồn cảnh báo từ cơ quan chức năng (Bộ Công an, ngân hàng, cổng chính thức).' },
      { key: 'accuracy', cat: 'Tính chính xác', text: 'Mô tả thủ đoạn và hướng dẫn xử lý đúng khuyến cáo chính thức, không suy diễn.' },
      { key: 'completeness', cat: 'Tính đầy đủ', text: 'Có đủ dấu hiệu nhận biết, bước xử lý khẩn cấp và kênh trình báo.' },
      { key: 'currency', cat: 'Tính cập nhật', text: 'Cảnh báo còn phù hợp và chưa bị thay thế/lỗi thời.' },
      { key: 'consistency', cat: 'Tính nhất quán', text: 'Mức độ nguy hiểm phù hợp với nội dung cảnh báo và khuyến cáo.' },
      { key: 'integrity', cat: 'Tính toàn vẹn', text: 'Không chứa liên kết giả mạo hoặc hướng dẫn gây hiểu nhầm cho người dân.' },
    ],
  };

  function parseMeta(raw) {
    if (!raw) return {};
    if (typeof raw === 'object') return raw;
    try { const p = JSON.parse(String(raw)); return p && typeof p === 'object' ? p : {}; } catch { return {}; }
  }

  function kvBox(el, k, v) {
    const b = el('div', undefined, 'rev-ro-kv');
    b.append(el('div', k, 'k'), el('div', v || 'Chưa có thông tin', 'v'));
    return b;
  }

  function renderReadOnlyContent({ d, el }) {
    const wrap = el('div');
    if (d.domainCode === 'ADMIN') {
      const meta = parseMeta(d.procedure?.structuredMeta);
      const sec1 = el('div', undefined, 'rev-ro-section');
      sec1.append(el('h4', '1. Thông tin chung'));
      const g1 = el('div', undefined, 'rev-ro-grid');
      g1.append(
        kvBox(el, 'Tên thủ tục hành chính', d.title),
        kvBox(el, 'Mã thủ tục hành chính', d.procedure?.procedureCode),
        kvBox(el, 'Số quyết định công bố', meta.decisionNumber),
        kvBox(el, 'Danh mục / Lĩnh vực', `${d.categoryName || '—'} · ADMIN`),
        kvBox(el, 'Tóm tắt', d.summary),
        kvBox(el, 'Từ khóa', meta.keywords),
      );
      sec1.append(g1);
      wrap.append(sec1);

      const sec2 = el('div', undefined, 'rev-ro-section');
      sec2.append(el('h4', '2. Đối tượng & cơ quan thực hiện'));
      const g2 = el('div', undefined, 'rev-ro-grid');
      g2.append(
        kvBox(el, 'Đối tượng thực hiện', Array.isArray(meta.targetAudiences) ? meta.targetAudiences.join(', ') : ''),
        kvBox(el, 'Cấp thực hiện', Array.isArray(meta.implementationLevels) ? meta.implementationLevels.join(', ') : ''),
        kvBox(el, 'Phạm vi áp dụng', d.scopeKind === 'unit' ? 'Địa phương' : 'Toàn quốc'),
        kvBox(el, 'Cơ quan tiếp nhận', d.offices?.[0]?.organizationName),
        kvBox(el, 'Cơ quan thực hiện', meta.executingOrgName),
        kvBox(el, 'Cơ quan có thẩm quyền', meta.competentOrgName),
        kvBox(el, 'Địa chỉ tiếp nhận', meta.receivingAddress),
        kvBox(el, 'Cơ quan phối hợp / ủy quyền', [meta.coordinatingOrgName, meta.delegatedOrgName].filter(Boolean).join(' · ')),
      );
      sec2.append(g2);
      wrap.append(sec2);

      const sec3 = el('div', undefined, 'rev-ro-section');
      sec3.append(el('h4', '3. Yêu cầu, điều kiện & thành phần hồ sơ'));
      sec3.append(kvBox(el, 'Yêu cầu, điều kiện', d.procedure?.eligibilityNote || (meta.eligibilityStatus === 'none' ? 'Không có yêu cầu, điều kiện' : 'Chưa có thông tin')));
      const docs = Array.isArray(meta.documentsMeta) && meta.documentsMeta.length ? meta.documentsMeta : (d.requirements || []);
      if (meta.noDocumentsRequired) {
        sec3.append(el('p', 'Thủ tục không yêu cầu thành phần hồ sơ.', 'muted'));
      } else if (docs.length) {
        for (const doc of docs) {
          const line = el('div', undefined, 'rev-ro-kv');
          line.style.marginTop = '6px';
          const name = doc.name || doc.documentName || '—';
          const orig = doc.originals ?? doc.quantity ?? 1;
          const copy = doc.copies ?? 0;
          line.append(el('div', `${name} (Bản chính: ${orig}, bản sao: ${copy})`, 'v'));
          if (doc.conditionNote) line.append(el('div', doc.conditionNote, 'k'));
          if (Array.isArray(doc.files)) {
            for (const f of doc.files) {
              const a = document.createElement('a');
              a.href = f.url || `/api/form-templates/${f.id}`;
              a.target = '_blank'; a.rel = 'noopener noreferrer';
              a.textContent = `📎 Xem / Tải xuống: ${f.name}`;
              a.style.cssText = 'display:inline-block;margin-right:10px;font-size:12.5px;margin-top:3px;';
              line.append(a);
            }
          }
          if (doc.templateUrl) {
            const a = document.createElement('a');
            a.href = doc.templateUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
            a.textContent = '🔗 Đường dẫn mẫu đơn bên ngoài';
            a.style.cssText = 'display:inline-block;font-size:12.5px;margin-top:3px;';
            line.append(a);
          }
          sec3.append(line);
        }
      } else {
        sec3.append(el('p', 'Chưa có thông tin thành phần hồ sơ.', 'muted'));
      }
      wrap.append(sec3);

      const sec4 = el('div', undefined, 'rev-ro-section');
      sec4.append(el('h4', '4. Trình tự, cách thức, thời hạn, phí & lệ phí'));
      const steps = d.steps || [];
      if (steps.length) {
        for (const s of steps) {
          sec4.append(kvBox(el, `Bước ${s.stepNo}: ${s.title}`, s.instruction));
        }
      } else {
        sec4.append(el('p', 'Chưa có thông tin trình tự thực hiện.', 'muted'));
      }
      const chMap = { truc_tiep: 'Trực tiếp', truc_tuyen: 'Trực tuyến', buu_chinh: 'Dịch vụ bưu chính' };
      const methods = Array.isArray(meta.submissionMethods) ? meta.submissionMethods : [];
      if (methods.length) {
        for (const m of methods) {
          const feeLabel = m.feeStatus === 'free' ? 'Miễn phí' : (m.feeAmount || 'Chưa có thông tin');
          const levyLabel = m.levyStatus === 'free' ? 'Miễn lệ phí' : (m.levyAmount || 'Chưa có thông tin');
          const mb = kvBox(el, `Hình thức: ${chMap[m.channel] || m.channel}`, `Thời hạn: ${m.processingTime || 'Chưa có thông tin'} | Phí: ${feeLabel} | Lệ phí: ${levyLabel}${m.instructions ? '\n' + m.instructions : ''}`);
          if (m.onlineUrl) {
            const a = document.createElement('a');
            a.href = m.onlineUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
            a.textContent = '🔗 Mở cổng dịch vụ công';
            a.style.cssText = 'display:inline-block;margin-top:4px;font-size:12.5px;';
            mb.append(a);
          }
          sec4.append(mb);
        }
      } else {
        sec4.append(kvBox(el, 'Thời hạn giải quyết', d.procedure?.processingTime));
      }
      wrap.append(sec4);

      const sec5 = el('div', undefined, 'rev-ro-section');
      sec5.append(el('h4', '5. Kết quả giải quyết & nội dung bổ sung'));
      const results = Array.isArray(meta.results) && meta.results.length
        ? meta.results.map((r) => `${r.name}${r.code ? ' (' + r.code + ')' : ''}`).join('; ')
        : (d.procedure?.resultDescription || 'Chưa có thông tin');
      sec5.append(kvBox(el, 'Kết quả giải quyết', results));
      if (d.bodyMarkdown) sec5.append(kvBox(el, 'Nội dung bổ sung (Markdown)', d.bodyMarkdown));
      wrap.append(sec5);
      return wrap;
    }

    // LEGAL / SCAM read-only
    const sec = el('div', undefined, 'rev-ro-section');
    sec.append(el('h4', 'Nội dung chi tiết (chế độ chỉ đọc)'));
    sec.append(kvBox(el, 'Tiêu đề', d.title));
    sec.append(kvBox(el, 'Tóm tắt', d.summary));
    sec.append(kvBox(el, 'Nội dung chi tiết', d.bodyMarkdown));
    if (d.domainCode === 'LEGAL' && d.benefit) {
      sec.append(kvBox(el, 'Đối tượng thụ hưởng', d.benefit.beneficiaryGroup));
      sec.append(kvBox(el, 'Quyền lợi', d.benefit.entitlementText));
      sec.append(kvBox(el, 'Hướng dẫn thực hiện', d.benefit.claimGuidance));
    }
    if (d.domainCode === 'SCAM' && d.scam) {
      sec.append(kvBox(el, 'Mức độ nguy hiểm', d.scam.severity));
      sec.append(kvBox(el, 'Thủ đoạn', d.scam.mechanism));
      sec.append(kvBox(el, 'Dấu hiệu nhận biết', d.scam.warningSigns));
      sec.append(kvBox(el, 'Xử lý khẩn cấp', d.scam.immediateActions));
      sec.append(kvBox(el, 'Phòng tránh & báo cáo', d.scam.reportingGuidance));
    }
    wrap.append(sec);
    return wrap;
  }

  async function renderChecklistPanel({ d, el, api, askForm, askConfirm, onStatusChanged, canAct }) {
    const wrap = el('div');
    const criteria = CRITERIA_BY_DOMAIN[d.domainCode] || CRITERIA_BY_DOMAIN.LEGAL;

    // 1. Auto-check & risk routing summary
    const acSec = el('div', undefined, 'rev-ro-section');
    acSec.append(el('h4', 'Kết quả kiểm tra tự động & phân luồng'));
    const trackText = d.reviewTrack === 'nhanh'
      ? 'Luồng nhanh (rủi ro thấp)'
      : d.reviewTrack === 'xac_minh'
        ? 'Luồng cần xác minh (rủi ro cao)'
        : 'Chưa phân loại — không mặc định là rủi ro thấp';
    const g = el('div', undefined, 'rev-ro-grid');
    g.append(
      kvBox(el, 'Kết quả kiểm tra tự động', d.autoCheckResult || 'Chưa có kết quả'),
      kvBox(el, 'Mức độ rủi ro / Luồng xử lý', `${d.riskLevel || '—'} · ${trackText}`),
    );
    acSec.append(g);
    if (d.autoCheckNote) acSec.append(kvBox(el, 'Ghi chú / Lý do phân loại', d.autoCheckNote));
    wrap.append(acSec);

    // Load saved progress from backend
    let saved = { criteria: {}, overallNote: '' };
    try {
      saved = await api(`/api/admin/content/${encodeURIComponent(d.versionId)}/review-progress`);
    } catch { /* ignore if table not ready yet */ }
    const evalState = {};
    for (const c of criteria) {
      const prev = saved?.criteria?.[c.key] || {};
      evalState[c.key] = { value: prev.value || '', note: prev.note || '' };
    }

    // 2. Criteria evaluation form
    const cSec = el('div', undefined, 'rev-ro-section');
    cSec.append(el('h4', `Bộ tiêu chí kiểm duyệt (${d.domainCode})`));
    const overallTa = document.createElement('textarea');
    overallTa.rows = 3;
    overallTa.className = 'rev-crit-note';
    overallTa.placeholder = 'Nhận xét tổng hợp gửi cho Người phê duyệt hoặc yêu cầu chỉnh sửa...';
    overallTa.value = saved?.overallNote || '';

    const localMsg = el('div', '', 'rev-local-msg');
    localMsg.hidden = true;
    const showMsg = (txt, kind = 'ok') => {
      localMsg.className = `rev-local-msg ${kind}`;
      localMsg.textContent = txt;
      localMsg.hidden = false;
    };

    const btnApprove = el('button', 'Thông qua kiểm duyệt', 'primary');
    btnApprove.type = 'button';

    const syncApproveEligibility = () => {
      let allRated = true;
      let hasFail = false;
      let missingReason = false;
      for (const c of criteria) {
        const s = evalState[c.key];
        if (!s.value) allRated = false;
        if (s.value === 'khong_dat') hasFail = true;
        if ((s.value === 'khong_dat' || s.value === 'khong_ap_dung') && s.note.trim().length < 5) missingReason = true;
      }
      btnApprove.disabled = !canAct || !allRated || hasFail || missingReason;
    };

    for (const c of criteria) {
      const card = el('div', undefined, 'rev-crit-card');
      const head = el('div', undefined, 'rev-crit-head');
      const titleWrap = el('div');
      titleWrap.append(el('span', c.cat, 'rev-crit-cat'), document.createTextNode(c.text));

      const radios = el('div', undefined, 'rev-crit-radios');
      const noteInp = document.createElement('input');
      noteInp.type = 'text';
      noteInp.className = 'rev-crit-note';
      noteInp.placeholder = 'Ghi chú (bắt buộc nếu chọn Không đạt hoặc Không áp dụng)...';
      noteInp.value = evalState[c.key].note;
      noteInp.disabled = !canAct;
      noteInp.oninput = () => { evalState[c.key].note = noteInp.value; syncApproveEligibility(); };

      for (const [val, lbl] of [['dat', 'Đạt'], ['khong_dat', 'Không đạt'], ['khong_ap_dung', 'Không áp dụng']]) {
        const lb = el('label');
        const r = document.createElement('input');
        r.type = 'radio';
        r.name = `rev_crit_${d.versionId}_${c.key}`;
        r.value = val;
        r.checked = evalState[c.key].value === val;
        r.disabled = !canAct;
        r.onchange = () => { evalState[c.key].value = val; syncApproveEligibility(); };
        lb.append(r, document.createTextNode(lbl));
        radios.append(lb);
      }
      head.append(titleWrap, radios);
      card.append(head, noteInp);
      cSec.append(card);
    }
    overallTa.disabled = !canAct;
    cSec.append(el('div', 'Nhận xét tổng hợp', 'k'), overallTa);
    wrap.append(cSec);

    // 3. Decision action bar at the BOTTOM of Kiểm tra & Kiểm duyệt
    const actBar = el('div', undefined, 'rev-action-bar');
    const btnSaveProg = el('button', 'Lưu tiến độ');
    btnSaveProg.type = 'button';
    btnSaveProg.disabled = !canAct;
    btnSaveProg.onclick = async () => {
      btnSaveProg.disabled = true;
      try {
        await api(`/api/admin/content/${d.versionId}/review-progress`, {
          method: 'POST',
          body: JSON.stringify({ criteria: evalState, overallNote: overallTa.value }),
        });
        showMsg('Đã lưu tiến độ kiểm duyệt thành công. Trạng thái tài liệu giữ nguyên Chờ kiểm duyệt.', 'ok');
      } catch (err) {
        showMsg(err.message || 'Không thể lưu tiến độ kiểm duyệt.', 'err');
      } finally {
        btnSaveProg.disabled = !canAct;
      }
    };

    const localUndoSlot = el('div', undefined, 'editor-local-toast warn');
    localUndoSlot.hidden = true;
    localUndoSlot.setAttribute('role', 'status');
    localUndoSlot.setAttribute('aria-live', 'polite');
    localUndoSlot.style.position = 'absolute';
    localUndoSlot.style.bottom = 'calc(100% + 10px)';
    localUndoSlot.style.right = '0';
    localUndoSlot.style.zIndex = '40';
    let localUndoTimer = null;
    const clearLocalUndo = () => {
      if (localUndoTimer) { clearInterval(localUndoTimer); localUndoTimer = null; }
      localUndoSlot.hidden = true;
      localUndoSlot.replaceChildren();
    };
    const showLocalUndoBanner = (res, opts) => {
      clearLocalUndo();
      if (!res?.undoToken) {
        showMsg(opts.title, 'ok');
        return;
      }
      localUndoSlot.className = `editor-local-toast ${opts.tone || 'ok'}`;
      const expiresMs = new Date(res.undoExpiresAt).getTime();
      const copy = el('div', undefined, 'toast-copy');
      copy.append(
        el('strong', opts.title),
        el('span', opts.subtitle),
      );
      const badge = el('span', '30s', 'undo-countdown');
      const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
      btnUndo.type = 'button';
      btnUndo.onclick = async () => {
        btnUndo.disabled = true;
        try {
          await api(`/api/admin/content/${d.versionId}/${opts.undoPath}`, {
            method: 'POST',
            body: JSON.stringify({ undoToken: res.undoToken }),
          });
          clearLocalUndo();
          showMsg(opts.undoneMessage, 'ok');
          if (typeof onStatusChanged === 'function') await onStatusChanged({ preserveScroll: true, versionId: d.versionId });
        } catch (err) {
          clearLocalUndo();
          showMsg(err.message || opts.undoFailMessage, 'err');
        }
      };
      const btnClose = el('button', '✕', 'btn-compact');
      btnClose.type = 'button';
      btnClose.setAttribute('aria-label', 'Đóng thông báo');
      btnClose.onclick = () => clearLocalUndo();
      const actions = el('div', undefined, 'toast-actions');
      actions.append(badge, btnUndo, btnClose);
      localUndoSlot.replaceChildren(copy, actions);
      localUndoSlot.hidden = false;
      const tick = () => {
        const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
        badge.textContent = `${rem}s`;
        if (rem <= 0) clearLocalUndo();
      };
      tick();
      localUndoTimer = setInterval(tick, 250);
    };

    const btnReturn = el('button', 'Trả lại chỉnh sửa', 'danger');
    btnReturn.type = 'button';
    btnReturn.disabled = !canAct;
    btnReturn.onclick = async () => {
      const f = await askForm({
        title: 'Trả lại chỉnh sửa',
        message: 'Tài liệu sẽ chuyển về trạng thái Cần chỉnh sửa kèm lý do gửi lại cho Biên tập viên.',
        fields: [{ name: 'reason', kind: 'textarea', label: 'Lý do và nội dung cần chỉnh sửa', minLength: 20, value: overallTa.value.trim() }],
        okText: 'Xác nhận trả lại',
      });
      if (!f) return;
      btnReturn.disabled = true;
      try {
        const res = await api(`/api/admin/content/${d.versionId}/reject`, {
          method: 'POST',
          body: JSON.stringify({ reason: f.reason }),
        });
        btnApprove.disabled = true;
        btnSaveProg.disabled = true;
        showLocalUndoBanner(res, {
          tone: 'warn',
          title: 'Đã trả lại tài liệu thành công.',
          subtitle: 'Bạn có thể hoàn tác thao tác này trong vòng 30 giây.',
          undoPath: 'undo-reject',
          undoneMessage: 'Đã hoàn tác thao tác trả lại tài liệu.',
          undoFailMessage: 'Không thể hoàn tác thao tác trả lại tài liệu.',
        });
      } catch (err) {
        btnReturn.disabled = !canAct;
        showMsg(err.message || 'Không thể trả lại tài liệu.', 'err');
      }
    };

    btnApprove.onclick = async () => {
      const ok = await askConfirm({
        title: 'Xác nhận thông qua kiểm duyệt',
        message: 'Tài liệu sẽ chuyển sang trạng thái Chờ phê duyệt (không công bố trực tiếp). Bạn có chắc chắn muốn thông qua kiểm duyệt không?',
      });
      if (!ok) return;
      const summary = overallTa.value.trim().length >= 30
        ? overallTa.value.trim()
        : 'Đã kiểm duyệt đầy đủ bộ tiêu chí (độ tin cậy, chính xác, đầy đủ, cập nhật, nhất quán, toàn vẹn) và xác nhận đạt.';
      btnApprove.disabled = true;
      try {
        await api(`/api/admin/content/${d.versionId}/review-progress`, {
          method: 'POST',
          body: JSON.stringify({ criteria: evalState, overallNote: overallTa.value }),
        }).catch(() => {});
        const res = await api(`/api/admin/content/${d.versionId}/approve`, {
          method: 'POST',
          body: JSON.stringify({ reason: summary, verifiedLegal: true, verifiedEvidence: true }),
        });
        btnApprove.disabled = true;
        btnReturn.disabled = true;
        btnSaveProg.disabled = true;
        btnApprove.hidden = true;
        btnReturn.hidden = true;
        showLocalUndoBanner(res, {
          tone: 'ok',
          title: 'Đã thông qua kiểm duyệt thành công.',
          subtitle: 'Tài liệu đã được chuyển đến Người phê duyệt.',
          undoPath: 'undo-approve',
          undoneMessage: 'Đã hoàn tác thông qua kiểm duyệt. Tài liệu đã quay về trạng thái Chờ kiểm duyệt.',
          undoFailMessage: 'Không thể hoàn tác thông qua kiểm duyệt.',
        });
      } catch (err) {
        syncApproveEligibility();
        showMsg(err.message || 'Không thể thông qua kiểm duyệt.', 'err');
      }
    };

    syncApproveEligibility();
    actBar.append(btnSaveProg, btnReturn, btnApprove, localUndoSlot);
    wrap.append(actBar, localMsg);
    return wrap;
  }

  window.GdsReviewerPanel = { renderReadOnlyContent, renderChecklistPanel };
})();
