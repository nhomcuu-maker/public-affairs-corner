/* GocDanSinh — Giao diện Phê duyệt & Công bố cho Người phê duyệt (Publisher) */
(() => {
  'use strict';

  function renderPublisherActionBar(opts) {
    const { d, el, api, askForm, askConfirm, isFast, pubBlocked, hasPublisherApproved, pendingEvidenceCount, onStatusChanged, onBack, onPublished, onCountsRefresh } = opts;

    const wrap = el('div', undefined, 'rev-checklist-wrap');
    wrap.style.marginTop = '12px';

    // 1. Tóm tắt điều kiện phê duyệt theo từng luồng
    const autoSec = el('div', undefined, 'rev-section');
    autoSec.append(el('h4', isFast ? 'Phê duyệt — Luồng nhanh (rủi ro thấp)' : 'Phê duyệt — Tài liệu đã qua kiểm duyệt'));
    const infoText = isFast
      ? 'Tài liệu thuộc luồng nhanh, không yêu cầu kiểm duyệt thủ công theo quy tắc phân loại. Vui lòng đối chiếu nguồn chính thức trước khi phê duyệt và công bố.'
      : 'Tài liệu đã được Người kiểm duyệt xác nhận đạt. Không bắt buộc lặp lại toàn bộ checklist; hãy kiểm tra báo cáo xác minh và quyết định phê duyệt/công bố.';
    autoSec.append(el('p', infoText, 'sub'));
    if (hasPublisherApproved) {
      const doneBadge = el('span', 'Đã phê duyệt — sẵn sàng công bố công khai', 'badge published');
      autoSec.append(doneBadge);
    } else if (pubBlocked) {
      autoSec.append(el('div', 'Bị chặn độc lập: Người phê duyệt phải khác người tạo, người gửi duyệt và Người kiểm duyệt đã xác minh phiên bản này.', 'notice err'));
    }
    wrap.append(autoSec);

    // 2. Xác nhận điều kiện phê duyệt (ẩn khi đã phê duyệt)
    const confirmBox = el('div', undefined, 'rev-section');
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.id = `pubConfirmChk_${d.versionId}`;
    chk.disabled = pubBlocked || hasPublisherApproved;
    chk.style.width = 'auto';
    chk.style.margin = '0';
    chk.style.padding = '0';
    chk.style.flex = '0 0 auto';
    const chkLb = el('label');
    chkLb.style.display = 'inline-flex';
    chkLb.style.alignItems = 'center';
    chkLb.style.gap = '8px';
    chkLb.style.lineHeight = '1.4';
    chkLb.style.cursor = chk.disabled ? 'default' : 'pointer';
    chkLb.append(chk, document.createTextNode('Tôi đã xem nội dung, kết quả kiểm tra/kiểm duyệt tương ứng và xác nhận tài liệu đủ điều kiện phê duyệt.'));
    const noteTa = document.createElement('textarea');
    noteTa.rows = 2;
    noteTa.maxLength = 1000;
    noteTa.style.width = '100%';
    noteTa.style.marginTop = '8px';
    noteTa.style.boxSizing = 'border-box';
    noteTa.placeholder = 'Nhận xét phê duyệt (ít nhất 10 ký tự)...';
    noteTa.disabled = pubBlocked || hasPublisherApproved;
    noteTa.value = d.publisherApproveNote || '';
    if (!hasPublisherApproved) {
      confirmBox.append(chkLb, noteTa);
      wrap.append(confirmBox);
    }

    // 3. Thanh thao tác & thông báo cục bộ 30s (dùng .editor-local-toast neo tuyệt đối, không xê dịch bố cục)
    const actBar = el('div', undefined, 'rev-action-bar');
    const localMsg = el('div', undefined, 'rev-local-msg');
    localMsg.hidden = true;
    const showMsg = (txt, cls) => {
      localMsg.className = 'rev-local-msg ' + (cls || 'ok');
      localMsg.textContent = txt;
      localMsg.hidden = false;
    };

    const localUndoSlot = el('div', undefined, 'editor-local-toast ok');
    localUndoSlot.hidden = true;
    localUndoSlot.setAttribute('role', 'status');
    localUndoSlot.setAttribute('aria-live', 'polite');
    localUndoSlot.style.position = 'absolute';
    localUndoSlot.style.bottom = 'calc(100% + 10px)';
    localUndoSlot.style.right = '0';
    localUndoSlot.style.zIndex = '40';

    let pubUndoTimer = null;
    const clearPubUndo = () => {
      if (pubUndoTimer) { clearInterval(pubUndoTimer); pubUndoTimer = null; }
      localUndoSlot.hidden = true;
      localUndoSlot.replaceChildren();
    };
    const showPubUndo = (res, cfg) => {
      clearPubUndo();
      if (!res?.undoToken) {
        showMsg(cfg.title, 'ok');
        return;
      }
      localUndoSlot.className = `editor-local-toast ${cfg.tone || 'ok'}`;
      const expiresMs = new Date(res.undoExpiresAt).getTime();
      const copy = el('div', undefined, 'toast-copy');
      copy.append(el('strong', cfg.title), el('span', cfg.subtitle));
      const badge = el('span', '30s', 'undo-countdown');
      const btnUndo = el('button', 'Hoàn tác', 'undo-btn');
      btnUndo.type = 'button';
      btnUndo.onclick = async () => {
        btnUndo.disabled = true;
        try {
          await api(`/api/admin/content/${d.versionId}/${cfg.undoPath}`, {
            method: 'POST',
            body: JSON.stringify({ undoToken: res.undoToken }),
          });
          clearPubUndo();
          showMsg(cfg.undoneMsg, 'ok');
          if (typeof onStatusChanged === 'function') await onStatusChanged({ preserveScroll: true });
        } catch (err) {
          clearPubUndo();
          showMsg(err.message || cfg.undoErrMsg, 'err');
        }
      };
      const btnClose = el('button', '✕', 'btn-compact');
      btnClose.type = 'button';
      btnClose.setAttribute('aria-label', 'Đóng thông báo');
      btnClose.onclick = () => clearPubUndo();
      const actions = el('div', undefined, 'toast-actions');
      actions.append(badge, btnUndo, btnClose);
      localUndoSlot.replaceChildren(copy, actions);
      localUndoSlot.hidden = false;
      const tick = () => {
        const rem = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
        badge.textContent = `${rem}s`;
        if (rem <= 0) clearPubUndo();
      };
      tick();
      pubUndoTimer = setInterval(tick, 500);
    };

    const btnReturn = el('button', 'Trả lại chỉnh sửa', 'danger');
    btnReturn.type = 'button';
    btnReturn.disabled = pubBlocked;

    const btnTransfer = el('button', isFast ? 'Chuyển sang cần xác minh' : 'Yêu cầu xác minh bổ sung');
    btnTransfer.type = 'button';
    btnTransfer.disabled = pubBlocked;

    const btnApprove = el('button', 'Phê duyệt', 'primary');
    btnApprove.type = 'button';
    btnApprove.disabled = pubBlocked || hasPublisherApproved;
    btnApprove.hidden = hasPublisherApproved;
    if (isFast && pendingEvidenceCount > 0 && !hasPublisherApproved) {
      btnApprove.disabled = true;
      btnApprove.title = 'Cần đối chiếu xong các nguồn chính thức trước khi phê duyệt luồng nhanh.';
    }

    const btnPublish = el('button', 'Công bố', 'primary');
    btnPublish.type = 'button';
    btnPublish.disabled = pubBlocked;
    btnPublish.hidden = !hasPublisherApproved;

    const btnBack = el('button', 'Quay lại');
    btnBack.type = 'button';
    btnBack.hidden = !hasPublisherApproved;
    btnBack.onclick = () => {
      if (typeof onBack === 'function') onBack();
    };

    const btnViewPublic = el('a', 'Xem tài liệu công khai', 'btn-compact');
    btnViewPublic.hidden = true;
    btnViewPublic.target = '_blank';
    btnViewPublic.rel = 'noopener noreferrer';
    btnViewPublic.href = d.domainCode === 'ADMIN'
      ? `./thu-tuc-hanh-chinh.html?code=${encodeURIComponent(d.businessCode || '')}`
      : d.domainCode === 'SCAM'
        ? `./canh-bao-lua-dao.html?code=${encodeURIComponent(d.businessCode || '')}`
        : `./phap-luat-quyen-loi.html?code=${encodeURIComponent(d.businessCode || '')}`;

    btnReturn.onclick = async () => {
      const f = await askForm({
        title: 'Trả lại chỉnh sửa',
        message: 'Tài liệu sẽ chuyển về trạng thái Cần chỉnh sửa kèm lý do gửi lại cho Biên tập viên.',
        fields: [{ name: 'reason', kind: 'textarea', label: 'Lý do trả lại và nội dung cần chỉnh sửa', minLength: 20 }],
        okText: 'Xác nhận trả lại',
      });
      if (!f) return;
      btnReturn.disabled = true;
      let res;
      try {
        res = await api(`/api/admin/content/${d.versionId}/return`, { method: 'POST', body: JSON.stringify({ reason: f.reason }) });
      } catch (err) {
        btnReturn.disabled = pubBlocked;
        showMsg(err.message || 'Không thể trả lại tài liệu.', 'err');
        return;
      }
      btnApprove.disabled = true;
      btnTransfer.disabled = true;
      btnPublish.disabled = true;
      showPubUndo(res, {
        tone: 'warn',
        title: 'Đã trả lại tài liệu thành công.',
        subtitle: 'Bạn có thể hoàn tác thao tác này trong vòng 30 giây.',
        undoPath: 'undo-return',
        undoneMsg: 'Đã hoàn tác thao tác trả lại tài liệu.',
        undoErrMsg: 'Không thể hoàn tác thao tác trả lại tài liệu.',
      });
    };

    btnTransfer.onclick = async () => {
      const f = await askForm({
        title: isFast ? 'Chuyển sang luồng cần xác minh' : 'Yêu cầu xác minh bổ sung',
        message: isFast
          ? 'Tài liệu sẽ chuyển sang hàng chờ Người kiểm duyệt (luồng cần xác minh).'
          : 'Tài liệu sẽ quay về hàng chờ Người kiểm duyệt để làm rõ các vấn đề bạn nêu.',
        fields: [{ name: 'reason', kind: 'textarea', label: isFast ? 'Lý do chuyển luồng' : 'Vấn đề cần xác minh bổ sung', minLength: 15 }],
        okText: 'Xác nhận chuyển',
      });
      if (!f) return;
      btnTransfer.disabled = true;
      const endpoint = isFast ? 'transfer-to-review' : 'request-more-review';
      let res;
      try {
        res = await api(`/api/admin/content/${d.versionId}/${endpoint}`, { method: 'POST', body: JSON.stringify({ reason: f.reason }) });
      } catch (err) {
        btnTransfer.disabled = pubBlocked;
        showMsg(err.message || 'Không thể chuyển luồng tài liệu.', 'err');
        return;
      }
      btnApprove.disabled = true;
      btnReturn.disabled = true;
      btnPublish.disabled = true;
      showPubUndo(res, {
        tone: 'warn',
        title: isFast ? 'Đã chuyển tài liệu sang luồng cần xác minh.' : 'Đã gửi yêu cầu xác minh bổ sung.',
        subtitle: 'Bạn có thể hoàn tác thao tác này trong vòng 30 giây.',
        undoPath: 'undo-transfer',
        undoneMsg: 'Đã hoàn tác thao tác chuyển luồng tài liệu.',
        undoErrMsg: 'Không thể hoàn tác thao tác chuyển luồng tài liệu.',
      });
    };

    btnApprove.onclick = async () => {
      if (!chk.checked) {
        showMsg('Vui lòng đánh dấu xác nhận tài liệu đủ điều kiện phê duyệt trước khi bấm Phê duyệt.', 'err');
        return;
      }
      const reason = noteTa.value.trim();
      if (reason.length < 10) {
        showMsg('Vui lòng nhập nhận xét phê duyệt (ít nhất 10 ký tự).', 'err');
        noteTa.focus();
        return;
      }
      const ok = await askConfirm({
        title: 'Xác nhận phê duyệt',
        message: 'Bạn có chắc chắn muốn phê duyệt tài liệu này không? Tài liệu sẽ chuyển sang Đã phê duyệt và chưa hiển thị công khai cho đến khi bạn bấm Công bố.',
        okText: 'Xác nhận',
      });
      if (!ok) return;
      btnApprove.disabled = true;
      let res;
      try {
        res = await api(`/api/admin/content/${d.versionId}/publisher-approve`, {
          method: 'POST',
          body: JSON.stringify({ confirmed: true, reason }),
        });
      } catch (err) {
        btnApprove.disabled = pubBlocked;
        showMsg(err.message || 'Không thể phê duyệt tài liệu.', 'err');
        return;
      }
      btnApprove.hidden = true;
      btnReturn.hidden = true;
      btnTransfer.hidden = true;
      confirmBox.hidden = true;
      btnBack.hidden = false;
      btnPublish.hidden = false;
      btnPublish.disabled = false;
      chk.disabled = true;
      noteTa.disabled = true;
      if (typeof onCountsRefresh === 'function') onCountsRefresh();
      showPubUndo(res, {
        tone: 'ok',
        title: 'Đã phê duyệt tài liệu thành công.',
        subtitle: 'Tài liệu chưa hiển thị công khai. Bạn có thể bấm Công bố hoặc hoàn tác trong 30 giây.',
        undoPath: 'undo-publisher-approve',
        undoneMsg: 'Đã hoàn tác phê duyệt. Tài liệu đã quay về trạng thái Chờ phê duyệt.',
        undoErrMsg: 'Không thể hoàn tác phê duyệt.',
      });
    };

    btnPublish.onclick = async () => {
      const f = await askForm({
        title: 'Xác nhận công bố tài liệu',
        message: 'Bạn có chắc chắn muốn công bố tài liệu này trên website Góc Dân Sinh không? Tài liệu sẽ hiển thị công khai để người dân tra cứu và cập nhật vào chatbot.',
        fields: [
          { name: 'verifiedLegal', kind: 'checkbox', label: 'Đã kiểm lại căn cứ pháp lý và ngày hiệu lực', required: true },
          { name: 'verifiedEvidence', kind: 'checkbox', label: isFast ? 'Đã mở nguồn gốc và đối chiếu nội dung' : 'Đã kiểm lại nguồn và ý kiến xác minh của Người kiểm duyệt', required: true },
        ],
        okText: 'Xác nhận công bố',
      });
      if (!f) return;
      const defaultReason = (d.publisherApproveNote || noteTa.value || '').trim();
      const publishReason = defaultReason.length >= 30
        ? defaultReason
        : 'Đã xác nhận kiểm lại căn cứ pháp lý, ngày hiệu lực, nguồn và đủ điều kiện công bố trên website.';
      btnPublish.disabled = true;
      try {
        await api(`/api/admin/content/${d.versionId}/publish`, {
          method: 'POST',
          body: JSON.stringify({
            publishConfirm: 'CONG_BO',
            verifiedLegal: f.verifiedLegal,
            verifiedEvidence: f.verifiedEvidence,
            reason: publishReason,
          }),
        });
      } catch (err) {
        btnPublish.disabled = pubBlocked;
        showMsg(err.message || 'Không thể công bố tài liệu.', 'err');
        return;
      }
      clearPubUndo();
      if (typeof onPublished === 'function') {
        await onPublished({ versionId: d.versionId, businessCode: d.businessCode, title: d.title });
        return;
      }
      btnPublish.hidden = true;
      btnReturn.hidden = true;
      btnTransfer.hidden = true;
      btnBack.hidden = false;
      btnViewPublic.hidden = false;
      if (typeof onCountsRefresh === 'function') onCountsRefresh();
      showMsg('Đã công bố tài liệu thành công. Tài liệu đã hiển thị công khai trên website.', 'ok');
    };

    actBar.append(btnReturn, btnTransfer, btnApprove, btnBack, btnPublish, btnViewPublic, localUndoSlot);
    wrap.append(actBar, localMsg);
    return wrap;
  }

  window.GdsPublisherPanel = { renderPublisherActionBar };
})();
