'use strict';
(function () {
  const province = document.getElementById('gdsProvince');
  const results = document.getElementById('gdsProcedureResults');
  const status = document.getElementById('gdsProvinceStatus');
  if (!province || !results || !status) return;
  const params = new URLSearchParams(location.search);
  let provinces = [];
  let requestId = 0;
  const text = (node, value) => { node.textContent = value; };
  const label = (code) => provinces.find(p => p.code === code)?.name || 'Toàn quốc';
  const api = async (url) => {
    const r = await fetch(url, {headers: {'Accept': 'application/json'}, credentials: 'same-origin'});
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };
  // Nhóm chỉ dùng để chọn biểu tượng và màu cho thẻ, đoán theo tên thủ tục.
  const TOPICS = [
    [/quyền sử dụng đất|đất đai|nhà ở|xây dựng/, 'Đất đai, nhà ở', 'fa-house-chimney', 'land'],
    [/hộ chiếu|xuất cảnh|nhập cảnh|lãnh sự/, 'Xuất nhập cảnh', 'fa-passport', 'travel'],
    [/lái xe|giao thông|đăng ký xe|phương tiện/, 'Giao thông', 'fa-car-side', 'traffic'],
    [/khai sinh|kết hôn|khai tử|hộ tịch|con nuôi|giám hộ/, 'Hộ tịch', 'fa-people-roof', 'family'],
    [/lương hưu|trợ cấp|bảo hiểm|bhyt|bhxh|người có công|người cao tuổi|bảo trợ/, 'Bảo hiểm, trợ cấp', 'fa-hand-holding-heart', 'welfare'],
    [/cư trú|thường trú|tạm trú|tạm vắng|căn cước|định danh/, 'Cư trú, căn cước', 'fa-id-card', 'identity'],
    [/văn bằng|chứng chỉ|giáo dục|tuyển sinh|học sinh|sinh viên/, 'Giáo dục', 'fa-graduation-cap', 'education'],
    [/y tế|khám bệnh|chữa bệnh|hành nghề dược/, 'Y tế', 'fa-heart-pulse', 'health'],
    [/hộ kinh doanh|doanh nghiệp|thuế/, 'Kinh doanh, thuế', 'fa-briefcase', 'business'],
    [/chứng thực|công chứng/, 'Chứng thực', 'fa-stamp', 'legal'],
    [/khiếu nại|tố cáo/, 'Khiếu nại, tố cáo', 'fa-scale-balanced', 'legal']
  ];
  const element = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) text(node, value);
    return node;
  };
  const icon = (name) => {
    const node = element('i', 'fa-solid ' + name);
    node.setAttribute('aria-hidden', 'true');
    return node;
  };
  const sameText = (a, b) => {
    const clean = v => String(v || '').toLocaleLowerCase('vi').replace(/[\s.]+/g, ' ').trim();
    return clean(a) === clean(b);
  };
  function card(row) {
    const title = row.title || row.businessCode;
    const lower = String(title).toLocaleLowerCase('vi');
    const [, topic, iconName, tone] = TOPICS.find(t => t[0].test(lower)) || [null, 'Thủ tục khác', 'fa-file-lines', 'other'];
    const item = element('article', 'gds-result-item gds-tone-' + tone);
    const badge = element('span', 'gds-card-icon');
    badge.appendChild(icon(iconName));
    const body = element('div', 'gds-card-body');
    const tags = element('div', 'gds-card-tags');
    tags.appendChild(element('span', 'gds-card-topic', topic));
    if (row.procedureCode) tags.appendChild(element('span', 'gds-card-code', 'Mã ' + row.procedureCode));
    const heading = element('h4', 'gds-card-title');
    const anchor = element('a', '', title);
    anchor.href = '/api/procedures/' + encodeURIComponent(row.businessCode);
    anchor.addEventListener('click', e => { e.preventDefault(); showDetail(row.businessCode); });
    heading.appendChild(anchor);
    body.append(tags, heading);
    // Nhiều bài có tóm tắt trùng hệt tên: không in lại lần nữa.
    if (row.summary && !sameText(row.summary, title)) body.appendChild(element('p', 'gds-card-summary', row.summary));
    const more = element('span', 'gds-card-more', 'Xem chi tiết ');
    more.setAttribute('aria-hidden', 'true');
    more.appendChild(icon('fa-arrow-right'));
    body.appendChild(more);
    item.append(badge, body);
    return item;
  }
  // Danh sách gập lại: rê chuột vào tiêu đề thì mở, bấm tiêu đề thì giữ mở (điện thoại, bàn phím).
  let pinned = false;
  let openTimer = 0;
  let closeTimer = 0;
  function setOpen(open) {
    results.classList.toggle('gds-open', open);
    results.querySelector('.gds-list-toggle')?.setAttribute('aria-expanded', String(open));
  }
  function toggleHeading(title, count) {
    const heading = element('h3', 'gds-list-title');
    const button = element('button', 'gds-list-toggle');
    button.type = 'button';
    const hint = element('span', 'gds-list-hint', 'Rê chuột để xem · bấm để giữ mở');
    const arrow = icon('fa-chevron-down');
    arrow.classList.add('gds-list-arrow');
    button.append(icon('fa-folder-open'), element('span', 'gds-list-name', title),
      element('span', 'gds-list-count', count + ' thủ tục'), hint, arrow);
    button.addEventListener('mouseenter', () => { openTimer = setTimeout(() => setOpen(true), 120); });
    button.addEventListener('mouseleave', () => clearTimeout(openTimer));
    button.addEventListener('click', () => { clearTimeout(openTimer); pinned = !pinned; setOpen(pinned); });
    heading.appendChild(button);
    return heading;
  }
  results.addEventListener('mouseenter', () => clearTimeout(closeTimer));
  results.addEventListener('mouseleave', () => {
    clearTimeout(openTimer);
    closeTimer = setTimeout(() => {
      // Đang duyệt các thẻ bằng bàn phím thì không đóng.
      if (!pinned && !results.querySelector('.gds-list-body :focus')) setOpen(false);
    }, 350);
  });
  async function search(query) {
    const current = ++requestId;
    const code = province.value;
    const phrase = String(query ?? document.getElementById('procedureSearch')?.value ?? '').trim().toLocaleLowerCase('vi');
    results.hidden = false;
    results.classList.remove('gds-collapsible', 'gds-open');
    results.replaceChildren();
    const heading = document.createElement('h3');
    text(heading, 'Thủ tục đã được công bố · ' + label(code));
    results.appendChild(heading);
    const info = document.createElement('p');
    info.className = 'gds-empty';
    text(info, 'Đang kiểm tra nội dung đã công bố và nguồn chứng cứ…');
    results.appendChild(info);
    try {
      const filter = new URLSearchParams();
      if (code) filter.set('provinceCode', code);
      const rows = await api('/api/procedures' + (filter.toString() ? '?' + filter : ''));
      if (current !== requestId) return;
      if (!Array.isArray(rows)) throw new Error('Định dạng API không hợp lệ');
      const normalize = str => String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi');
      const found = rows.filter(row => !phrase || normalize([row.title,row.summary,row.procedureCode].join(' ')).includes(normalize(phrase)));
      info.remove();
      if (!found.length) {
        const p = document.createElement('p');
        p.className = 'gds-empty';
        text(p, 'Chưa có thủ tục phù hợp đã được kiểm duyệt và công bố. Việc chọn địa phương không có nghĩa đã xác minh nơi tiếp nhận. Hãy tra cứu trên Cổng Dịch vụ công Quốc gia hoặc cơ quan địa phương.');
        results.appendChild(p);
        const ref = document.createElement('a');
        ref.href = 'https://dichvucong.gov.vn/';
        ref.target = '_blank'; ref.rel = 'noopener noreferrer';
        ref.textContent = 'Tra cứu thủ tục tại Cổng Dịch vụ công Quốc gia ↗';
        results.appendChild(ref);
      } else {
        const note = element('p', 'gds-list-note');
        text(note, 'Nội dung dùng chung có thể áp dụng toàn quốc; địa chỉ tiếp nhận địa phương chỉ hiển thị sau xác minh riêng.');
        const list = element('div', 'gds-card-grid');
        list.append(...found.map(card));
        const body = element('div', 'gds-list-body');
        body.append(note, list);
        heading.replaceWith(toggleHeading('Thủ tục đã được công bố · ' + label(code), found.length));
        results.appendChild(body);
        results.classList.add('gds-collapsible');
        setOpen(pinned);
      }
    } catch (err) {
      if (current !== requestId) return;
      text(info, 'Không tải được dữ liệu đã công bố (' + err.message + '). Vui lòng thử lại; không sử dụng thông tin chưa kiểm chứng.');
    }
  }
  async function showDetail(code) {
    const current = ++requestId;
    results.hidden = false;
    results.classList.remove('gds-collapsible', 'gds-open');
    results.replaceChildren();
    const heading = document.createElement('h3');
    text(heading, 'Đang mở thủ tục đã được công bố…');
    results.appendChild(heading);
    try {
      const q = new URLSearchParams();
      if (province.value) q.set('provinceCode', province.value);
      const url = '/api/procedures/' + encodeURIComponent(code) + (q.toString() ? '?' + q : '');
      const item = await api(url);
      if (current !== requestId) return;
      const meta = (item.structuredMeta && typeof item.structuredMeta === 'object') ? item.structuredMeta : {};
      const chName = { truc_tiep: 'Trực tiếp', truc_tuyen: 'Trực tuyến', buu_chinh: 'Dịch vụ bưu chính' };
      const feeText = (st, amt) => {
        if (st === 'free') return 'Miễn phí / Miễn lệ phí';
        if (amt && st !== 'unknown') return amt;
        return 'Chưa có thông tin';
      };

      // 1. Tên thủ tục hành chính
      text(heading, item.title || 'Chi tiết thủ tục');
      const create = (tag, value) => { const node = document.createElement(tag); text(node, value); results.appendChild(node); return node; };

      // 2. Mã thủ tục, lĩnh vực và số quyết định công bố
      const line2 = ['Mã thủ tục: ' + (item.procedureCode || 'Chưa có thông tin'), 'Lĩnh vực: Thủ tục hành chính'];
      if (meta.decisionNumber) line2.push('Số quyết định: ' + meta.decisionNumber);
      create('p', line2.join(' · '));

      // 3. Tóm tắt thủ tục
      if (item.summary) create('p', item.summary);

      // 4. Thông tin tổng quan
      create('h4', 'Thông tin tổng quan');
      const auds = Array.isArray(meta.targetAudiences) && meta.targetAudiences.length ? meta.targetAudiences.join(', ') : 'Chưa có thông tin';
      create('p', 'Đối tượng thực hiện: ' + auds);
      create('p', 'Thời hạn giải quyết: ' + (item.processingTime || 'Chưa có thông tin'));
      if (meta.executingOrgName) create('p', 'Cơ quan thực hiện: ' + meta.executingOrgName);
      if (meta.competentOrgName) create('p', 'Cơ quan có thẩm quyền: ' + meta.competentOrgName);
      const firstMethod = Array.isArray(meta.submissionMethods) && meta.submissionMethods[0] ? meta.submissionMethods[0] : null;
      if (firstMethod) {
        create('p', 'Phí: ' + feeText(firstMethod.feeStatus, firstMethod.feeAmount) + ' · Lệ phí: ' + feeText(firstMethod.levyStatus, firstMethod.levyAmount));
      } else {
        create('p', 'Phí, lệ phí: Chưa có thông tin');
      }

      // 5. Yêu cầu, điều kiện thực hiện
      if (meta.eligibilityStatus === 'none') {
        create('h4', 'Yêu cầu, điều kiện thực hiện');
        create('p', 'Không có yêu cầu, điều kiện');
      } else if (item.eligibilityNote || meta.eligibilityStatus === 'has_requirements') {
        create('h4', 'Yêu cầu, điều kiện thực hiện');
        create('p', item.eligibilityNote || 'Chưa có thông tin');
      }

      // 6. Thành phần hồ sơ và mẫu đơn tải xuống
      create('h4', 'Thành phần hồ sơ');
      const docList = Array.isArray(meta.documentsMeta) && meta.documentsMeta.length ? meta.documentsMeta : null;
      if (meta.noDocumentsRequired) {
        create('p', 'Không có yêu cầu thành phần hồ sơ');
      } else if (docList) {
        for (const doc of docList) {
          const p = create('p', '• ' + doc.name + ' (Bản chính: ' + (doc.originals ?? 0) + ', bản sao: ' + (doc.copies ?? 0) + ')' + (doc.conditionNote ? ' — ' + doc.conditionNote : ''));
          if (Array.isArray(doc.files)) {
            for (const f of doc.files) {
              const a = document.createElement('a');
              a.href = f.url || ('/api/form-templates/' + encodeURIComponent(f.id));
              a.target = '_blank'; a.rel = 'noopener noreferrer';
              text(a, ' [Tải xuống: ' + (f.name || 'mẫu đơn') + ']');
              p.appendChild(a);
            }
          }
          if (doc.templateUrl && /^https?:\/\//i.test(doc.templateUrl)) {
            const a = document.createElement('a');
            a.href = doc.templateUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
            text(a, ' [Tải mẫu đơn]');
            p.appendChild(a);
          }
        }
      } else if (Array.isArray(item.requirements) && item.requirements.length) {
        for (const req of item.requirements) create('p', '• ' + req.documentName + (req.conditionNote ? ': ' + req.conditionNote : ''));
      } else {
        create('p', 'Chưa có thông tin');
      }

      if (meta.group3Notes && String(meta.group3Notes).trim()) {
        create('h4', 'Lưu ý');
        const np = create('p', String(meta.group3Notes).trim());
        np.style.whiteSpace = 'pre-wrap';
      }

      if (Array.isArray(meta.presentDocuments) && meta.presentDocuments.length) {
        create('h4', 'Giấy tờ phải xuất trình');
        for (const pd of meta.presentDocuments) {
          const reqLabel = pd.isRequired === false ? ' (Có điều kiện)' : ' (Bắt buộc)';
          const qtyLabel = (pd.originals !== undefined || pd.copies !== undefined)
            ? ' (Bản chính: ' + (pd.originals ?? 0) + ', bản sao: ' + (pd.copies ?? 0) + ')'
            : '';
          create('p', '• ' + pd.name + qtyLabel + reqLabel + (pd.note ? ' — ' + pd.note : ''));
        }
      }

      if (meta.presentNotes && String(meta.presentNotes).trim()) {
        create('h4', 'Lưu ý về giấy tờ phải xuất trình');
        const pnp = create('p', String(meta.presentNotes).trim());
        pnp.style.whiteSpace = 'pre-wrap';
      }

      // 7. Trình tự thực hiện theo từng bước
      create('h4', 'Trình tự thực hiện');
      if (Array.isArray(meta.stepsMeta) && meta.stepsMeta.length) {
        meta.stepsMeta.forEach((step, idx) => {
          const p = create('p', 'Bước ' + String(idx + 1) + ': ' + String(step.content || step.instruction || step.title || ''));
          p.style.whiteSpace = 'pre-wrap';
        });
      } else if (Array.isArray(item.steps) && item.steps.length) {
        for (const step of item.steps) create('p', String(step.stepNo) + '. ' + step.title + (step.instruction && step.instruction !== step.title ? ': ' + step.instruction : ''));
      } else {
        create('p', 'Chưa có thông tin');
      }

      // 8. Hình thức và địa điểm nộp hồ sơ
      create('h4', 'Hình thức và địa điểm nộp hồ sơ');
      if (Array.isArray(meta.submissionMethods) && meta.submissionMethods.length) {
        for (const m of meta.submissionMethods) {
          const p = create('p', '• ' + (chName[m.channel] || m.channel) + (m.processingTime ? ' — ' + m.processingTime : '') + (m.instructions ? ': ' + m.instructions : ''));
          if (m.channel === 'truc_tuyen' && m.onlineUrl && /^https?:\/\//i.test(m.onlineUrl)) {
            const a = document.createElement('a');
            a.href = m.onlineUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
            text(a, ' [Mở Cổng dịch vụ công]');
            p.appendChild(a);
          }
        }
      } else {
        create('p', 'Chưa có thông tin');
      }
      if (meta.receivingAddress) create('p', 'Địa chỉ tiếp nhận: ' + meta.receivingAddress);

      // 9. Kết quả giải quyết
      create('h4', 'Kết quả giải quyết');
      if (Array.isArray(meta.results) && meta.results.length) {
        for (const r of meta.results) create('p', '• ' + r.name + (r.code ? ' (Mã: ' + r.code + ')' : ''));
      } else {
        create('p', item.resultDescription || 'Chưa có thông tin');
      }

      // 10. Căn cứ pháp lý
      const basisDisplayList = (Array.isArray(meta.basisItemsMeta) && meta.basisItemsMeta.length
        ? meta.basisItemsMeta.slice()
        : (Array.isArray(item.legalBases) ? item.legalBases.slice() : [])
      ).sort((a, b) => {
        const na = String(a.documentNumber || '').trim();
        const nb = String(b.documentNumber || '').trim();
        if (!na && !nb) return 0;
        if (!na) return 1;
        if (!nb) return -1;
        return na.localeCompare(nb, 'vi', { numeric: true, sensitivity: 'base' });
      });
      if (basisDisplayList.length) {
        create('h4', 'Căn cứ pháp lý');
        for (const b of basisDisplayList) create('p', '• ' + (b.documentNumber ? b.documentNumber + ' — ' : '') + (b.title || ''));
      }

      // 11. Thủ tục hành chính liên quan
      if (Array.isArray(meta.relatedProcedures) && meta.relatedProcedures.length) {
        create('h4', 'Thủ tục hành chính liên quan');
        for (const rp of meta.relatedProcedures) {
          const p = create('p', '• ');
          const btn = document.createElement('a');
          btn.href = '#';
          text(btn, (rp.businessCode ? rp.businessCode + ' — ' : '') + (rp.title || ''));
          btn.addEventListener('click', (e) => { e.preventDefault(); showDetail(rp.businessCode); });
          p.appendChild(btn);
        }
      }

      // 12. Nội dung bổ sung (nếu có)
      if (item.bodyMarkdown && item.bodyMarkdown.trim()) {
        create('h4', 'Nội dung bổ sung');
        create('p', item.bodyMarkdown);
      }

      // 13. Nguồn thông tin chính thức
      if (meta.sourceUrl && /^https?:\/\//i.test(meta.sourceUrl)) {
        create('h4', 'Nguồn thông tin chính thức');
        const p = create('p', '');
        const a = document.createElement('a');
        a.href = meta.sourceUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
        text(a, meta.sourceTitle || meta.sourceUrl);
        p.appendChild(a);
      }

      const back = document.createElement('button');
      back.type = 'button'; text(back, 'Quay lại danh sách');
      back.addEventListener('click', () => { pinned = true; search(); });
      results.appendChild(back);
    } catch (err) {
      text(heading, 'Không thể mở thủ tục (' + err.message + '). Vui lòng tra cứu lại.');
    }
  }
  window.gdsSearchProcedures = () => { pinned = true; return search(); };
  window.gdsSearchCategory = name => {
    pinned = true;
    const input = document.getElementById('procedureSearch');
    if (input) input.value = name;
    return search(name);
  };
  province.addEventListener('change', () => {
    const url = new URL(location.href);
    if (province.value) url.searchParams.set('provinceCode', province.value);
    else url.searchParams.delete('provinceCode');
    history.replaceState(null, '', url.pathname + url.search);
    text(status, 'Đang chọn ' + label(province.value) + '. Địa chỉ tiếp nhận cần được đối chiếu riêng.');
    search();
  });
  api('/api/locations/provinces').then(data => {
    if (!Array.isArray(data.provinces) || data.provinces.length !== 34) throw new Error('Danh mục địa phương chưa hợp lệ');
    provinces = data.provinces;
    for (const record of provinces) {
      const o = document.createElement('option');
      o.value = record.code;
      text(o, record.name);
      province.appendChild(o);
    }
    const requested = params.get('provinceCode');
    if (requested && provinces.some(p => p.code === requested)) province.value = requested;
    text(status, 'Danh mục 34 tỉnh/thành theo Quyết định 19/2025/QĐ-TTg. Dữ liệu thủ tục chưa công bố sẽ không được hiển thị.');
    search();
  }).catch(err => {
    province.disabled = true;
    text(status, 'Không thể tải danh mục địa phương (' + err.message + '). Vui lòng kiểm tra backend.');
  });
})();
