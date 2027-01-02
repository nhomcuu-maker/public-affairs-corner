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
  // Tách các ý nhỏ a), b), c), d), đ), e) xuống dòng rõ ràng mà KHÔNG tạo bước mới.
  function renderStepContent(parent, rawText) {
    const src = String(rawText || '').trim();
    if (!src) return;
    // Chỉ tách khi ký hiệu a) .. đ) đứng sau khoảng trắng/dấu câu và không nằm giữa từ.
    const parts = src.split(/(?=(?:^|\s)(?:[a-e]|đ)\)\s)/giu);
    if (parts.length <= 1) {
      parent.appendChild(element('div', 'gds-pd-step-text', src));
      return;
    }
    const wrap = element('div', 'gds-pd-step-text');
    parts.forEach((part, idx) => {
      const cleaned = part.trim();
      if (!cleaned) return;
      if (idx > 0 && /^(?:[a-e]|đ)\)\s/iu.test(cleaned)) {
        wrap.appendChild(element('span', 'gds-pd-subline', cleaned));
      } else {
        if (wrap.childNodes.length) wrap.appendChild(document.createTextNode('\n'));
        wrap.appendChild(document.createTextNode(cleaned));
      }
    });
    parent.appendChild(wrap);
  }

  function safeHttpUrl(url) {
    if (typeof url !== 'string') return null;
    try {
      const parsed = new URL(url.trim());
      return (parsed.protocol === 'https:' || parsed.protocol === 'http:') ? parsed.href : null;
    } catch {
      return null;
    }
  }

  function makeSection(id, iconName, titleText) {
    const sec = element('section', 'gds-pd-section');
    sec.id = id;
    const h = element('h4', 'gds-pd-section-title');
    h.append(icon(iconName), document.createTextNode(titleText));
    sec.appendChild(h);
    return sec;
  }

  function makeBackBtn(labelText) {
    const btn = element('button', 'gds-pd-back');
    btn.type = 'button';
    btn.append(icon('fa-arrow-left'), document.createTextNode(labelText || 'Quay lại danh sách'));
    btn.addEventListener('click', () => { pinned = true; search(); });
    return btn;
  }

  function makeDownloadLink(href, labelText) {
    const a = element('a', 'gds-pd-dl-btn');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.append(icon('fa-download'), document.createTextNode(labelText));
    return a;
  }

  async function showDetail(code) {
    const current = ++requestId;
    results.hidden = false;
    results.classList.remove('gds-collapsible', 'gds-open');
    results.replaceChildren();
    const loading = element('p', 'gds-empty', 'Đang mở thủ tục đã được công bố…');
    results.appendChild(loading);
    try {
      const q = new URLSearchParams();
      if (province.value) q.set('provinceCode', province.value);
      const url = '/api/procedures/' + encodeURIComponent(code) + (q.toString() ? '?' + q : '');
      const item = await api(url);
      if (current !== requestId) return;
      results.replaceChildren();

      const meta = (item.structuredMeta && typeof item.structuredMeta === 'object') ? item.structuredMeta : {};
      const chName = { truc_tiep: 'Trực tiếp', truc_tuyen: 'Trực tuyến', buu_chinh: 'Dịch vụ bưu chính' };
      const feeText = (st, amt) => {
        if (st === 'free') return 'Miễn phí / Miễn lệ phí';
        if (amt && st !== 'unknown') return String(amt);
        return 'Chưa có thông tin';
      };
      const methods = Array.isArray(meta.submissionMethods) ? meta.submissionMethods : [];
      const firstMethod = methods[0] || null;
      const formatMethodFee = (m) => {
        if (!m) return 'Chưa có thông tin';
        const fTxt = feeText(m.feeStatus, m.feeAmount);
        const lTxt = feeText(m.levyStatus, m.levyAmount);
        const fKnown = fTxt !== 'Chưa có thông tin';
        const lKnown = lTxt !== 'Chưa có thông tin';
        if (!fKnown && !lKnown) return 'Chưa có thông tin';
        if (m.feeStatus === 'free' && m.levyStatus === 'free') return 'Miễn phí / Miễn lệ phí';
        if (fKnown && !lKnown) return fTxt;
        if (!fKnown && lKnown) return lTxt;
        if (sameText(fTxt, lTxt)) return fTxt;
        return 'Phí: ' + fTxt + ' · Lệ phí: ' + lTxt;
      };

      const root = element('article', 'gds-pd');

      // 1. Thanh điều hướng đầu trang + Tiêu đề nổi bật (không lặp lại tên thủ tục)
      const topBar = element('div', 'gds-pd-topbar');
      topBar.appendChild(makeBackBtn('Quay lại danh sách'));
      root.appendChild(topBar);

      const hero = element('header', 'gds-pd-hero');
      const titleText = String(item.title || 'Chi tiết thủ tục').trim();
      hero.appendChild(element('h3', 'gds-pd-title', titleText));
      const metaRow = element('div', 'gds-pd-meta');
      const codeBadge = element('span', 'gds-pd-badge is-primary');
      codeBadge.append(icon('fa-hashtag'), document.createTextNode('Mã thủ tục: ' + (item.procedureCode || 'Chưa có thông tin')));
      metaRow.appendChild(codeBadge);
      const domainBadge = element('span', 'gds-pd-badge');
      domainBadge.append(icon('fa-landmark'), document.createTextNode('Thủ tục hành chính'));
      metaRow.appendChild(domainBadge);
      if (meta.decisionNumber) {
        const decBadge = element('span', 'gds-pd-badge');
        decBadge.append(icon('fa-file-signature'), document.createTextNode('Số QĐ: ' + meta.decisionNumber));
        metaRow.appendChild(decBadge);
      }
      hero.appendChild(metaRow);
      if (item.summary && !sameText(item.summary, titleText)) {
        hero.appendChild(element('p', 'gds-pd-summary', String(item.summary).trim()));
      }
      root.appendChild(hero);

      // 2. Thẻ thông tin tổng quan có icon
      const overview = element('div', 'gds-pd-overview');
      const addStat = (iconName, labelText, valueText) => {
        const card = element('div', 'gds-pd-stat');
        const ic = element('span', 'gds-pd-stat-icon');
        ic.appendChild(icon(iconName));
        const body = element('div', 'gds-pd-stat-body');
        body.append(element('div', 'gds-pd-stat-label', labelText), element('div', 'gds-pd-stat-value', valueText));
        card.append(ic, body);
        overview.appendChild(card);
      };
      const audList = Array.isArray(meta.targetAudiences) ? meta.targetAudiences.slice() : [];
      if (meta.otherTargetAudience) audList.push(String(meta.otherTargetAudience).trim());
      addStat('fa-users', 'Đối tượng thực hiện', audList.filter(Boolean).join(', ') || 'Chưa có thông tin');
      addStat('fa-clock', 'Thời hạn giải quyết', item.processingTime || firstMethod?.processingTime || 'Chưa có thông tin');
      const orgVal = [meta.executingOrgName, meta.competentOrgName && meta.competentOrgName !== meta.executingOrgName ? 'Thẩm quyền: ' + meta.competentOrgName : ''].filter(Boolean).join(' · ');
      addStat('fa-building-columns', 'Cơ quan thực hiện', orgVal || 'Chưa có thông tin');
      addStat('fa-coins', 'Phí, lệ phí', formatMethodFee(firstMethod));
      const methodLabels = [...new Set(methods.map(m => chName[m.channel] || m.channel).filter(Boolean))];
      addStat('fa-laptop-file', 'Hình thức thực hiện', methodLabels.length ? methodLabels.join(', ') : 'Chưa có thông tin');
      root.appendChild(overview);

      // Chuẩn bị danh sách các mục nội dung để tự tạo mục lục nhanh nếu đủ dài
      const sections = [];
      const registerSection = (sec, tocLabel, tocIcon) => {
        sections.push({ id: sec.id, label: tocLabel, icon: tocIcon, node: sec });
      };

      // 3. Yêu cầu, điều kiện thực hiện
      if (meta.eligibilityStatus === 'none' || item.eligibilityNote || meta.eligibilityStatus === 'has_requirements') {
        const sec = makeSection('gds-pd-sec-elig', 'fa-circle-check', 'Yêu cầu, điều kiện thực hiện');
        const val = meta.eligibilityStatus === 'none' ? 'Không có yêu cầu, điều kiện.' : (item.eligibilityNote || 'Chưa có thông tin');
        sec.appendChild(element('p', 'gds-pd-text', val));
        registerSection(sec, 'Yêu cầu, điều kiện', 'fa-circle-check');
      }

      // 4. Thành phần hồ sơ (bảng nhóm theo trường hợp áp dụng + phân biệt phải nộp / xuất trình)
      const docSec = makeSection('gds-pd-sec-docs', 'fa-folder-open', 'Thành phần hồ sơ');
      const docList = Array.isArray(meta.documentsMeta) && meta.documentsMeta.length ? meta.documentsMeta : null;
      const presentDocs = Array.isArray(meta.presentDocuments) && meta.presentDocuments.length ? meta.presentDocuments : [];

      if (meta.noDocumentsRequired) {
        docSec.appendChild(element('p', 'gds-pd-text', 'Không có yêu cầu thành phần hồ sơ.'));
      } else if (docList) {
        const subTitle = element('h5', 'gds-pd-subheading');
        subTitle.append(icon('fa-file-arrow-up'), document.createTextNode('Giấy tờ phải nộp'));
        docSec.appendChild(subTitle);

        // Nhóm giấy tờ theo từng Trường hợp áp dụng (giữ nguyên số lượng và thứ tự)
        const groups = [];
        const groupMap = new Map();
        for (const doc of docList) {
          const key = String(doc.conditionNote || '').trim();
          let grp = groupMap.get(key);
          if (!grp) {
            grp = { key, docs: [] };
            groupMap.set(key, grp);
            groups.push(grp);
          }
          grp.docs.push(doc);
        }
        groups.forEach((grp, gIdx) => {
          const gWrap = element('div', 'gds-pd-doc-group');
          if (groups.length > 1 || grp.key) {
            const gHead = element('div', 'gds-pd-doc-group-head');
            gHead.append(
              element('span', 'gds-pd-case-pill', 'Trường hợp ' + String(gIdx + 1)),
              document.createTextNode(grp.key || 'Áp dụng chung'),
            );
            gWrap.appendChild(gHead);
          }
          const tWrap = element('div', 'gds-pd-table-wrap');
          const tbl = element('table', 'gds-pd-table');
          const thead = document.createElement('thead');
          const hr = document.createElement('tr');
          for (const col of ['Tên giấy tờ', 'Bản chính', 'Bản sao', 'Trường hợp áp dụng / Ghi chú', 'Biểu mẫu']) {
            hr.appendChild(element('th', '', col));
          }
          thead.appendChild(hr);
          const tbody = document.createElement('tbody');
          for (const doc of grp.docs) {
            const tr = document.createElement('tr');
            const tdName = element('td');
            tdName.appendChild(document.createTextNode(doc.name || '—'));
            if (doc.isRequired === false) tdName.appendChild(element('span', 'gds-pd-req-tag opt', 'Nếu có'));
            else tdName.appendChild(element('span', 'gds-pd-req-tag req', 'Bắt buộc'));
            const tdOrig = element('td', 'num', String(doc.originals ?? 0));
            const tdCopy = element('td', 'num', String(doc.copies ?? 0));
            const tdNote = element('td', '', String(doc.conditionNote || doc.note || '—'));
            const tdForm = element('td');
            const dlList = element('div', 'gds-pd-dl-list');
            if (Array.isArray(doc.files)) {
              for (const f of doc.files) {
                const href = safeHttpUrl(f.url) || ('/api/form-templates/' + encodeURIComponent(f.id));
                dlList.appendChild(makeDownloadLink(href, f.name || 'Tải mẫu đơn'));
              }
            }
            const extFormUrl = safeHttpUrl(doc.templateUrl);
            if (extFormUrl) dlList.appendChild(makeDownloadLink(extFormUrl, 'Tải mẫu đơn'));
            if (dlList.childNodes.length) tdForm.appendChild(dlList);
            else tdForm.appendChild(element('span', 'gds-pd-basis-clause', '—'));
            tr.append(tdName, tdOrig, tdCopy, tdNote, tdForm);
            tbody.appendChild(tr);
          }
          tbl.append(thead, tbody);
          tWrap.appendChild(tbl);
          gWrap.appendChild(tWrap);
          docSec.appendChild(gWrap);
        });
      } else if (Array.isArray(item.requirements) && item.requirements.length) {
        const tWrap = element('div', 'gds-pd-table-wrap');
        const tbl = element('table', 'gds-pd-table');
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        for (const col of ['Tên giấy tờ', 'Bản chính', 'Bản sao', 'Trường hợp áp dụng / Ghi chú', 'Biểu mẫu']) hr.appendChild(element('th', '', col));
        thead.appendChild(hr);
        const tbody = document.createElement('tbody');
        for (const req of item.requirements) {
          const tr = document.createElement('tr');
          tr.append(
            element('td', '', req.documentName || '—'),
            element('td', 'num', String(req.quantity ?? 1)),
            element('td', 'num', '0'),
            element('td', '', req.conditionNote || '—'),
            element('td', '', '—'),
          );
          tbody.appendChild(tr);
        }
        tbl.append(thead, tbody);
        tWrap.appendChild(tbl);
        docSec.appendChild(tWrap);
      } else {
        docSec.appendChild(element('p', 'gds-pd-text', 'Chưa có thông tin.'));
      }

      if (meta.group3Notes && String(meta.group3Notes).trim()) {
        const nb = element('div', 'gds-pd-note-box');
        const nt = element('strong');
        nt.append(icon('fa-circle-info'), document.createTextNode('Lưu ý về giấy tờ phải nộp'));
        nb.append(nt, document.createTextNode(String(meta.group3Notes).trim()));
        docSec.appendChild(nb);
      }

      if (presentDocs.length) {
        const subPresent = element('h5', 'gds-pd-subheading');
        subPresent.append(icon('fa-id-card'), document.createTextNode('Giấy tờ phải xuất trình'));
        docSec.appendChild(subPresent);
        const tWrap = element('div', 'gds-pd-table-wrap');
        const tbl = element('table', 'gds-pd-table');
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        for (const col of ['Tên giấy tờ', 'Bản chính', 'Bản sao', 'Trường hợp áp dụng / Ghi chú', 'Biểu mẫu']) hr.appendChild(element('th', '', col));
        thead.appendChild(hr);
        const tbody = document.createElement('tbody');
        for (const pd of presentDocs) {
          const tr = document.createElement('tr');
          const tdName = element('td');
          tdName.appendChild(document.createTextNode(pd.name || '—'));
          tdName.appendChild(element('span', pd.isRequired === false ? 'gds-pd-req-tag opt' : 'gds-pd-req-tag req', pd.isRequired === false ? 'Có điều kiện' : 'Bắt buộc'));
          tr.append(
            tdName,
            element('td', 'num', String(pd.originals ?? 0)),
            element('td', 'num', String(pd.copies ?? 0)),
            element('td', '', String(pd.note || '—')),
            element('td', '', '—'),
          );
          tbody.appendChild(tr);
        }
        tbl.append(thead, tbody);
        tWrap.appendChild(tbl);
        docSec.appendChild(tWrap);
      }

      if (meta.presentNotes && String(meta.presentNotes).trim()) {
        const pnb = element('div', 'gds-pd-note-box');
        const pnt = element('strong');
        pnt.append(icon('fa-circle-info'), document.createTextNode('Lưu ý về giấy tờ phải xuất trình'));
        pnb.append(pnt, document.createTextNode(String(meta.presentNotes).trim()));
        docSec.appendChild(pnb);
      }
      registerSection(docSec, 'Thành phần hồ sơ', 'fa-folder-open');

      // 5. Trình tự thực hiện dạng timeline/thẻ bước
      const stepSec = makeSection('gds-pd-sec-steps', 'fa-list-ol', 'Trình tự thực hiện');
      const stepsMeta = Array.isArray(meta.stepsMeta) && meta.stepsMeta.length ? meta.stepsMeta : null;
      const stepsDb = Array.isArray(item.steps) && item.steps.length ? item.steps : null;
      if (stepsMeta || stepsDb) {
        const listEl = element('div', 'gds-pd-steps');
        const sourceSteps = stepsMeta
          ? stepsMeta.map((s, idx) => ({ no: idx + 1, text: String(s.content || s.instruction || s.title || '') }))
          : stepsDb.map(s => ({ no: s.stepNo, text: [s.title, s.instruction && s.instruction !== s.title ? s.instruction : ''].filter(Boolean).join(': ') }));
        for (const st of sourceSteps) {
          const card = element('div', 'gds-pd-step');
          card.appendChild(element('span', 'gds-pd-step-num', String(st.no)));
          const body = element('div', 'gds-pd-step-body');
          body.appendChild(element('div', 'gds-pd-step-label', 'Bước ' + String(st.no)));
          renderStepContent(body, st.text);
          card.appendChild(body);
          listEl.appendChild(card);
        }
        stepSec.appendChild(listEl);
      } else {
        stepSec.appendChild(element('p', 'gds-pd-text', 'Chưa có thông tin.'));
      }
      registerSection(stepSec, 'Trình tự thực hiện', 'fa-list-ol');

      // 6. Hình thức và địa điểm nộp hồ sơ (dạng bảng)
      const methodSec = makeSection('gds-pd-sec-methods', 'fa-paper-plane', 'Hình thức và địa điểm nộp hồ sơ');
      if (methods.length) {
        const tWrap = element('div', 'gds-pd-table-wrap');
        const tbl = element('table', 'gds-pd-table');
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        for (const col of ['Hình thức nộp', 'Thời hạn giải quyết', 'Phí, lệ phí', 'Địa điểm / Ghi chú']) hr.appendChild(element('th', '', col));
        thead.appendChild(hr);
        const tbody = document.createElement('tbody');
        for (const m of methods) {
          const tr = document.createElement('tr');
          const tdCh = element('td', '', chName[m.channel] || m.channel || '—');
          tdCh.style.fontWeight = '700';
          const tdTime = element('td', '', m.processingTime || 'Chưa có thông tin');
          const tdFee = element('td', '', formatMethodFee(m));
          const tdNote = element('td');
          if (m.instructions) tdNote.appendChild(element('div', 'gds-pd-text', String(m.instructions)));
          const onlineHref = m.channel === 'truc_tuyen' ? safeHttpUrl(m.onlineUrl) : null;
          if (onlineHref) {
            const btn = makeDownloadLink(onlineHref, 'Mở Cổng dịch vụ công ↗');
            btn.style.marginTop = m.instructions ? '6px' : '0';
            tdNote.appendChild(btn);
          }
          if (!tdNote.childNodes.length) tdNote.textContent = '—';
          tr.append(tdCh, tdTime, tdFee, tdNote);
          tbody.appendChild(tr);
        }
        tbl.append(thead, tbody);
        tWrap.appendChild(tbl);
        methodSec.appendChild(tWrap);
      } else {
        methodSec.appendChild(element('p', 'gds-pd-text', 'Chưa có thông tin.'));
      }
      if (meta.receivingAddress && String(meta.receivingAddress).trim()) {
        const addr = element('div', 'gds-pd-note-box');
        const at = element('strong');
        at.append(icon('fa-location-dot'), document.createTextNode('Địa chỉ tiếp nhận hồ sơ'));
        addr.append(at, document.createTextNode(String(meta.receivingAddress).trim()));
        methodSec.appendChild(addr);
      }
      registerSection(methodSec, 'Hình thức & địa điểm', 'fa-paper-plane');

      // 7. Kết quả giải quyết
      const hasResults = (Array.isArray(meta.results) && meta.results.length) || (item.resultDescription && String(item.resultDescription).trim());
      if (hasResults) {
        const resSec = makeSection('gds-pd-sec-result', 'fa-award', 'Kết quả giải quyết');
        if (Array.isArray(meta.results) && meta.results.length) {
          const ul = element('ul', 'gds-pd-list');
          for (const r of meta.results) {
            ul.appendChild(element('li', '', (r.name || '') + (r.code ? ' (Mã: ' + r.code + ')' : '')));
          }
          resSec.appendChild(ul);
        } else {
          resSec.appendChild(element('p', 'gds-pd-text', String(item.resultDescription).trim()));
        }
        registerSection(resSec, 'Kết quả giải quyết', 'fa-award');
      }

      // 8. Căn cứ pháp lý (dạng thẻ riêng từng văn bản)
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
        const basisSec = makeSection('gds-pd-sec-basis', 'fa-scale-balanced', 'Căn cứ pháp lý');
        const grid = element('div', 'gds-pd-basis-grid');
        for (const b of basisDisplayList) {
          const bCard = element('div', 'gds-pd-basis-card');
          if (b.documentNumber) bCard.appendChild(element('span', 'gds-pd-basis-num', String(b.documentNumber).trim()));
          if (b.title) bCard.appendChild(element('div', 'gds-pd-basis-title', String(b.title).trim()));
          if (b.clause) bCard.appendChild(element('div', 'gds-pd-basis-clause', 'Điều khoản: ' + String(b.clause).trim()));
          const bUrl = safeHttpUrl(b.sourceUrl);
          if (bUrl) {
            const a = element('a', 'gds-pd-basis-link');
            a.href = bUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
            a.append(icon('fa-arrow-up-right-from-square'), document.createTextNode('Đối chiếu văn bản'));
            bCard.appendChild(a);
          }
          grid.appendChild(bCard);
        }
        basisSec.appendChild(grid);
        registerSection(basisSec, 'Căn cứ pháp lý', 'fa-scale-balanced');
      }

      // 9. Thủ tục hành chính liên quan
      if (Array.isArray(meta.relatedProcedures) && meta.relatedProcedures.length) {
        const relSec = makeSection('gds-pd-sec-related', 'fa-link', 'Thủ tục hành chính liên quan');
        const ul = element('ul', 'gds-pd-list');
        for (const rp of meta.relatedProcedures) {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = '#';
          text(a, (rp.businessCode ? rp.businessCode + ' — ' : '') + (rp.title || ''));
          a.addEventListener('click', (e) => { e.preventDefault(); showDetail(rp.businessCode); });
          li.appendChild(a);
          ul.appendChild(li);
        }
        relSec.appendChild(ul);
        registerSection(relSec, 'Thủ tục liên quan', 'fa-link');
      }

      // 10. Nội dung bổ sung (chỉ hiển thị khi có nội dung)
      if (item.bodyMarkdown && item.bodyMarkdown.trim()) {
        const extraSec = makeSection('gds-pd-sec-extra', 'fa-circle-info', 'Nội dung bổ sung');
        extraSec.appendChild(element('p', 'gds-pd-text', String(item.bodyMarkdown).trim()));
        registerSection(extraSec, 'Nội dung bổ sung', 'fa-circle-info');
      }

      // 11. Nguồn thông tin chính thức
      const srcHref = safeHttpUrl(meta.sourceUrl);
      if (srcHref) {
        const srcSec = makeSection('gds-pd-sec-source', 'fa-shield-halved', 'Nguồn thông tin chính thức');
        const box = element('div', 'gds-pd-source-box');
        box.appendChild(icon('fa-circle-check'));
        const a = document.createElement('a');
        a.href = srcHref; a.target = '_blank'; a.rel = 'noopener noreferrer';
        text(a, meta.sourceTitle || srcHref);
        box.appendChild(a);
        srcSec.appendChild(box);
        registerSection(srcSec, 'Nguồn chính thức', 'fa-shield-halved');
      }

      // Chèn mục lục điều hướng nhanh khi có từ 4 mục trở lên
      if (sections.length >= 4) {
        const toc = element('nav', 'gds-pd-toc');
        toc.setAttribute('aria-label', 'Mục lục nội dung thủ tục');
        const tTitle = element('div', 'gds-pd-toc-title');
        tTitle.append(icon('fa-compass'), document.createTextNode('Mục lục nhanh'));
        const links = element('div', 'gds-pd-toc-links');
        for (const s of sections) {
          const a = element('a', 'gds-pd-toc-link');
          a.href = '#' + s.id;
          a.append(icon(s.icon), document.createTextNode(s.label));
          a.addEventListener('click', (e) => {
            e.preventDefault();
            s.node.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
          links.appendChild(a);
        }
        toc.append(tTitle, links);
        root.appendChild(toc);
      }

      for (const s of sections) root.appendChild(s.node);

      const foot = element('div', 'gds-pd-footer-actions');
      foot.appendChild(makeBackBtn('Quay lại danh sách'));
      root.appendChild(foot);

      results.appendChild(root);
      results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      results.replaceChildren(element('p', 'gds-empty', 'Không thể mở thủ tục (' + err.message + '). Vui lòng tra cứu lại.'));
      results.appendChild(makeBackBtn('Quay lại danh sách'));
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
