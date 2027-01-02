/* ============================================================================
   Góc Dân Sinh - Trình biên tập 6 nhóm cho Thủ tục hành chính (ADMIN)
   - Chỉ áp dụng cho lĩnh vực ADMIN; giữ nguyên LEGAL và SCAM.
   - Đọc/đồng bộ trực tiếp với cấu trúc hiện có (procedure_detail, step,
     requirement, fee, office, scope, legalBases) và structured_meta JSONB.
   ============================================================================ */
(function () {
  'use strict';

  const AUDIENCES = [
    'Công dân Việt Nam',
    'Người Việt Nam định cư ở nước ngoài',
    'Người nước ngoài',
    'Doanh nghiệp',
    'Tổ chức (không bao gồm doanh nghiệp, HTX)',
    'Hợp tác xã',
    'Hộ gia đình / Hộ kinh doanh',
    'Cán bộ, công chức, viên chức',
    'Khác',
  ];

  // Danh mục cơ quan theo cấp. Mã khớp db/postgres/02 và sql/14; tên lấy từ CSDL, không viết ở đây.
  // Mã không có tiền tố GDS_ORG_ là các dòng nạp từ đầu dự án.
  const orgCodes = (codes) => codes.split(' ').map((c) => (/^(BCA|BTC|BHXH|CHINH_PHU)$/.test(c) ? c : 'GDS_ORG_' + c));
  const byLevel = (rows) => rows.flatMap(([group, codes]) => orgCodes(codes).map((code) => ({ group, code })));
  const SO = 'SO_NV SO_TP SO_TC SO_XD SO_NNMT SO_CT SO_KHCN SO_VHTTDL SO_GDDT SO_YT SO_DTTG SO_NGOAI_VU SO_DU_LICH SO_QHKT';

  // Nơi người dân nộp hồ sơ. Quốc hội, Chính phủ không nằm trong danh sách này; bộ được thêm 02/01/2027.
  const NOI_TIEP_NHAN = byLevel([
    ['Cấp xã', 'UBND_XA MOT_CUA_XA CA_XA CHQS_XA TRAM_Y_TE'],
    ['Cấp tỉnh', `UBND_TINH TTPVHCC CA_TINH ${SO} CSGT XNC QLHC PHONG_HSNV PHONG_ANM PHONG_PCCC BHXH_TINH THUE_TINH SO_ATTP BQL_KCN TTTGPL TOA_TINH VKS_TINH CHQS_TINH`],
    ['Cơ sở, khu vực', 'BHXH_HUYEN THUE_CO_SO TOA_KV VKS_KV THADS VP_DKDD CN_VPDKDD HAI_QUAN_KV KHO_BAC_KV BIEN_PHONG'],
    ['Đơn vị dịch vụ', 'DVVL CONG_CHUNG LUAT_SU KCB DANG_KIEM DIEN_LUC CAP_NUOC VIEN_THONG BUU_DIEN NGAN_HANG NHCSXH CO_SO_GD CSGD'],
    ['Bộ, cơ quan ngang bộ', 'BQP BCA BNG BNV BTP BTC BCT BNNMT BXD BVHTTDL BKHCN BGDDT BYT BDTTG NHNN TTCP VPCP'],
    ['Trung ương (cục tiếp nhận trực tiếp)', 'CUC_XNC CUC_LANH_SU CUC_HO_SO_NV CUC_SHTT CUC_LDNN CUC_DKGDBD'],
    ['Ở nước ngoài', 'CQ_DAI_DIEN'],
  ]);

  // Cơ quan có thẩm quyền: cơ quan nhà nước được quyết định, không gồm nơi chỉ tiếp nhận hay đơn vị dịch vụ.
  const THAM_QUYEN = byLevel([
    ['Trung ương', 'CHU_TICH_NUOC CHINH_PHU TANDTC VKSNDTC BQP BCA BNG BNV BTP BTC BCT BNNMT BXD BVHTTDL BKHCN BGDDT BYT BDTTG NHNN TTCP VPCP BHXH BHXH_VN'],
    ['Cục thuộc bộ', 'CUC_XNC CUC_QLHC CUC_CSGT CUC_LANH_SU CUC_HCTP CUC_THUE CUC_VIEC_LAM CUC_HO_SO_NV CUC_ANM CUC_PCCC CUC_HAI_QUAN KHO_BAC CUC_LDNN CUC_NCC CUC_SHTT CUC_DKGDBD CUC_THADS'],
    ['Cấp tỉnh', `UBND_TINH CHU_TICH_TINH HDND_TINH VP_UBND_TINH CA_TINH THANH_TRA_TINH ${SO} CSGT XNC QLHC BHXH_TINH THUE_TINH PHONG_HSNV PHONG_ANM PHONG_PCCC SO_ATTP BQL_KCN TOA_TINH VKS_TINH CHQS_TINH`],
    ['Cấp xã', 'UBND_XA CHU_TICH_XA HDND_XA CA_XA CHQS_XA'],
    ['Khu vực', 'BHXH_HUYEN THUE_CO_SO TOA_KV VKS_KV THADS HAI_QUAN_KV KHO_BAC_KV BIEN_PHONG'],
    ['Ở nước ngoài', 'CQ_DAI_DIEN'],
  ]);

  // Thực hiện, được ủy quyền, phối hợp: thêm phòng chuyên môn cấp xã và đơn vị phục vụ, dịch vụ.
  const THUC_HIEN = THAM_QUYEN.concat(byLevel([
    ['Phòng chuyên môn cấp xã', 'VP_HDND_UBND_XA PHONG_KINH_TE PHONG_KTHTDT PHONG_VHXH'],
    ['Đơn vị phục vụ, dịch vụ', 'TTPVHCC MOT_CUA_XA VP_DKDD CN_VPDKDD TTTGPL TRAM_Y_TE DVVL CONG_CHUNG LUAT_SU KCB DANG_KIEM DIEN_LUC CAP_NUOC VIEN_THONG BUU_DIEN NGAN_HANG NHCSXH CO_SO_GD CSGD'],
  ]));

  const pickOrgs = (list, entries) => entries.flatMap(({ group, code }) => list.filter((o) => o.code === code).map((o) => ({ ...o, group })));

  // Quốc hội, Chính phủ không bao giờ là nơi nộp hồ sơ (dữ liệu mẫu từng ghi nhầm), nên không chọn sẵn lại.
  const NEVER_RECEIVING = /^(CHINH_PHU|QUOC_HOI)$/;

  // Giữ lại cơ quan khác bài đang chọn dù ngoài danh sách, để lưu lại không làm mất dữ liệu.
  // Cơ quan Quản trị thêm trên trang quản trị: tiền tố N là nơi nhận hồ sơ.
  const addedOrgs = (list, prefix) => list.filter((o) => String(o.code || '').startsWith(prefix)).map((o) => ({ ...o, group: 'Tự thêm' }));

  window.gdsReceivingOrgs = (list, selectedId) => {
    const known = pickOrgs(list, NOI_TIEP_NHAN).concat(addedOrgs(list, 'GDS_ORG_THEM_N_'));
    if (!known.length) return list;
    const old = list.find((o) => String(o.id) === String(selectedId) && !known.some((k) => k.id === o.id) && !NEVER_RECEIVING.test(o.code));
    return old ? [...known, { ...old, group: 'Đang chọn' }] : known;
  };

  // Thêm một lựa chọn vào <select>, gom theo cấp nếu có.
  window.gdsAppendOption = (sel, opt, group) => {
    if (!group) { sel.append(opt); return; }
    let box = sel.lastElementChild;
    if (!box || box.tagName !== 'OPTGROUP' || box.label !== group) {
      box = document.createElement('optgroup');
      box.label = group;
      sel.append(box);
    }
    box.append(opt);
  };

  const LEVELS = [
    'Trung ương / Bộ, ngành',
    'Cấp tỉnh / thành phố',
    'Cấp huyện / quận / thị xã',
    'Cấp xã / phường / thị trấn',
    'Cơ quan Bảo hiểm xã hội',
    'Khác',
  ];

  const CHANNELS = [
    { value: 'truc_tiep', label: 'Trực tiếp' },
    { value: 'truc_tuyen', label: 'Trực tuyến' },
    { value: 'buu_chinh', label: 'Dịch vụ bưu chính' },
  ];

  const FEE_STATES = [
    { value: 'unknown', label: 'Chưa có thông tin' },
    { value: 'free', label: 'Miễn phí / Miễn lệ phí' },
    { value: 'fixed', label: 'Mức cố định' },
    { value: 'tiered', label: 'Nhiều mức theo trường hợp' },
  ];

  function parseMeta(raw) {
    if (!raw) return {};
    if (typeof raw === 'object') return { ...raw };
    try {
      const p = JSON.parse(String(raw));
      return p && typeof p === 'object' ? p : {};
    } catch {
      return {};
    }
  }

  function makeField(el, labelText, control, required = false, full = false) {
    const wrap = el('div', undefined, 'proc-field' + (full ? ' full' : ''));
    const lb = el('label');
    lb.append(document.createTextNode(labelText));
    if (required) lb.append(el('span', ' *', 'req-star'));
    wrap.append(lb, control);
    return wrap;
  }

  function mkInput(type, val = '', placeholder = '', maxLength = 0) {
    const inp = document.createElement('input');
    inp.type = type;
    inp.value = val ?? '';
    if (placeholder) inp.placeholder = placeholder;
    if (maxLength > 0) inp.maxLength = maxLength;
    return inp;
  }

  function mkArea(val = '', rows = 3, placeholder = '', maxLength = 0) {
    const ta = document.createElement('textarea');
    ta.rows = rows;
    ta.value = val ?? '';
    if (placeholder) ta.placeholder = placeholder;
    if (maxLength > 0) ta.maxLength = maxLength;
    return ta;
  }

  function mkSelect(options, selectedValue = '') {
    const sel = document.createElement('select');
    for (const o of options) {
      const opt = document.createElement('option');
      opt.value = String(o.value);
      opt.textContent = o.label;
      if (String(o.value) === String(selectedValue)) opt.selected = true;
      window.gdsAppendOption(sel, opt, o.group);
    }
    return sel;
  }

  function openLegalBasisPickerModal({ el, docs, existingIds, onSelect }) {
    const back = el('div', undefined, 'modal-backdrop');
    back.setAttribute('role', 'dialog');
    back.setAttribute('aria-modal', 'true');
    const card = el('div', undefined, 'modal-card');
    card.style.maxWidth = '680px';
    card.append(el('h3', 'Thêm văn bản pháp lý làm căn cứ'));

    const searchInp = mkInput('text', '', 'Tìm theo số hiệu hoặc tên văn bản...');
    searchInp.style.width = '100%';
    searchInp.style.marginBottom = '10px';
    const listBox = el('div');
    listBox.style.maxHeight = '210px';
    listBox.style.overflowY = 'auto';
    listBox.style.border = '1px solid #cbd5e1';
    listBox.style.borderRadius = '8px';
    listBox.style.marginBottom = '12px';

    const roleSel = mkSelect([
      { value: 'primary', label: 'Căn cứ chính' },
      { value: 'supporting', label: 'Căn cứ liên quan' },
    ], existingIds.size === 0 ? 'primary' : 'supporting');
    const clauseInp = mkInput('text', '', 'VD: Điều 5, khoản 2, điểm a');
    const errBox = el('div', '', 'notice error');
    errBox.hidden = true;

    const renderList = (q = '') => {
      listBox.replaceChildren();
      const needle = q.trim().toLowerCase();
      const matches = (docs || []).filter((doc) => {
        if (!needle) return true;
        return String(doc.documentNumber || '').toLowerCase().includes(needle)
          || String(doc.title || '').toLowerCase().includes(needle);
      }).slice(0, 40);
      if (!matches.length) {
        listBox.append(el('div', 'Không tìm thấy văn bản phù hợp. Bạn có thể nhập thủ công bên dưới.', 'proc-inline-note'));
        return;
      }
      for (const doc of matches) {
        const row = el('div');
        row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid #e2e8f0;';
        const info = el('div');
        info.append(
          el('strong', doc.documentNumber || '—'),
          el('div', doc.title || '', 'muted'),
        );
        const btn = el('button', existingIds.has(String(doc.id)) ? 'Đã thêm' : 'Chọn', 'btn-compact primary');
        btn.type = 'button';
        btn.disabled = existingIds.has(String(doc.id));
        btn.onclick = () => {
          onSelect({
            legalDocumentId: String(doc.id),
            documentNumber: doc.documentNumber || '',
            title: doc.title || '',
            basisRole: roleSel.value,
            clause: clauseInp.value.trim(),
            sourceUrl: '',
            isManual: false,
          });
          back.remove();
        };
        row.append(info, btn);
        listBox.append(row);
      }
    };
    searchInp.oninput = () => renderList(searchInp.value);
    renderList('');

    const manualBox = el('div', undefined, 'proc-grid-2');
    manualBox.style.cssText = 'padding-top:10px;border-top:1px solid #e2e8f0;margin-top:6px;';
    manualBox.append(el('div', 'Hoặc nhập thủ công văn bản mới (sẽ không tự động công bố)', 'proc-inline-note full'));
    const mNum = mkInput('text', '', 'VD: 45/2025/NĐ-CP', 100);
    const mTitle = mkInput('text', '', 'Tên đầy đủ văn bản pháp lý', 2000);
    const mUrl = mkInput('url', '', 'https://congbao.chinhphu.vn/...', 1000);
    manualBox.append(
      makeField(el, 'Số hiệu văn bản', mNum, false),
      makeField(el, 'Tên văn bản', mTitle, false, true),
      makeField(el, 'Đường dẫn nguồn chính thức', mUrl, false, true),
    );

    const actions = el('div', undefined, 'modal-actions');
    const cancel = el('button', 'Hủy');
    cancel.type = 'button';
    const addManual = el('button', 'Thêm văn bản nhập tay', 'primary');
    addManual.type = 'button';
    addManual.onclick = () => {
      if (!mNum.value.trim() || !mTitle.value.trim()) {
        errBox.textContent = 'Vui lòng nhập đầy đủ số hiệu và tên văn bản (hoặc chọn từ danh sách ở trên).';
        errBox.hidden = false;
        return;
      }
      onSelect({
        legalDocumentId: '',
        documentNumber: mNum.value.trim(),
        title: mTitle.value.trim(),
        basisRole: roleSel.value,
        clause: clauseInp.value.trim(),
        sourceUrl: mUrl.value.trim(),
        isManual: true,
      });
      back.remove();
    };
    cancel.onclick = () => back.remove();
    actions.append(cancel, addManual);
    card.append(searchInp, listBox, manualBox, errBox, actions);
    back.append(card);
    document.body.append(back);
    searchInp.focus();
  }

  function build({ d, opts, el, fmtVnDateTime, docStatusLabel, onDirty, onChangeDomain, orgAddButton }) {
    const meta = parseMeta(d.procedure?.structuredMeta);
    const markDirty = () => { if (typeof onDirty === 'function') onDirty(); };
    const root = el('div', undefined, 'proc-editor-root');

    const groupEls = [];
    const nav = el('div', undefined, 'proc-quick-nav');
    const navButtons = [];

    const makeGroup = (index, title, initiallyOpen = true) => {
      const grp = el('section', undefined, 'proc-group' + (initiallyOpen ? '' : ' collapsed'));
      grp.id = `proc-grp-${index}`;
      const head = el('button', undefined, 'proc-group-head');
      head.type = 'button';
      const arrow = el('span', initiallyOpen ? '▾' : '▸');
      head.append(el('span', `${index}. ${title}`), arrow);
      const body = el('div', undefined, 'proc-group-body');
      head.onclick = () => {
        grp.classList.toggle('collapsed');
        arrow.textContent = grp.classList.contains('collapsed') ? '▸' : '▾';
      };
      grp.append(head, body);
      groupEls.push(grp);

      const nBtn = el('button', `${index}. ${title}`);
      nBtn.type = 'button';
      nBtn.onclick = () => {
        grp.classList.remove('collapsed');
        arrow.textContent = '▾';
        for (const b of navButtons) b.classList.remove('active');
        nBtn.classList.add('active');
        grp.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
      navButtons.push(nBtn);
      nav.append(nBtn);
      return { grp, body };
    };

    root.append(nav);

    // =========================================================================
    // NHÓM 1. THÔNG TIN CHUNG
    // =========================================================================
    const g1 = makeGroup(1, 'Thông tin chung', true);
    const g1Grid = el('div', undefined, 'proc-grid-2');

    const fTitle = mkArea(d.title || '', 2, 'Nhập nguyên văn tên thủ tục hành chính (3–2.000 ký tự)', 2000);
    fTitle.name = 'title';
    const fProcCode = mkInput('text', d.procedure?.procedureCode || '', 'VD: 1.001742', 80);
    const fDecision = mkInput('text', meta.decisionNumber || '', 'VD: 1234/QĐ-BHXH', 120);
    const cats = (opts?.categories || []).filter((c) => c.domainCode === 'ADMIN');
    const fCat = mkSelect(
      [{ value: '', label: '-- Chọn danh mục chủ đề --' }, ...cats.map((c) => ({ value: c.id, label: c.name }))],
      d.categoryId || '',
    );
    const fDomain = mkSelect([
      { value: 'ADMIN', label: 'Thủ tục hành chính (ADMIN)' },
      { value: 'LEGAL', label: 'Pháp luật & Quyền lợi (LEGAL)' },
      { value: 'SCAM', label: 'Cảnh báo lừa đảo (SCAM)' },
    ], 'ADMIN');
    fDomain.disabled = !onChangeDomain;
    fDomain.onchange = (e) => {
      e.stopPropagation();
      const next = fDomain.value;
      fDomain.value = 'ADMIN';
      void onChangeDomain(next);
    };
    const fProcType = mkSelect([
      { value: '', label: '-- Chọn loại thủ tục --' },
      // Thêm mã mới thì thêm nhãn ở PROCEDURE_TYPES trong src/search/search.service.ts.
      { value: 'thong_thuong', label: 'Thủ tục hành chính thông thường', group: 'Theo tính chất thủ tục' },
      { value: 'luat_giao', label: 'TTHC được luật giao quy định chi tiết', group: 'Theo tính chất thủ tục' },
      { value: 'khong_luat_giao', label: 'TTHC không được luật giao cho địa phương quy định chi tiết', group: 'Theo tính chất thủ tục' },
      { value: 'dac_thu', label: 'Thủ tục đặc thù của địa phương', group: 'Theo tính chất thủ tục' },
      { value: 'lien_thong', label: 'Thủ tục liên thông', group: 'Theo tính chất thủ tục' },
      { value: 'noi_bo', label: 'Thủ tục hành chính nội bộ', group: 'Theo tính chất thủ tục' },
      { value: 'dich_vu_cong', label: 'Dịch vụ công trực tuyến', group: 'Theo tính chất thủ tục' },
      { value: 'y_te', label: 'Y tế', group: 'Theo lĩnh vực' },
      { value: 'bao_hiem_y_te', label: 'Bảo hiểm y tế', group: 'Theo lĩnh vực' },
      { value: 'bao_hiem_xa_hoi', label: 'Bảo hiểm xã hội', group: 'Theo lĩnh vực' },
      { value: 'ho_tich', label: 'Hộ tịch', group: 'Theo lĩnh vực' },
      { value: 'cu_tru_giay_to', label: 'Cư trú và giấy tờ tùy thân', group: 'Theo lĩnh vực' },
      { value: 'xuat_nhap_canh', label: 'Hộ chiếu, xuất nhập cảnh', group: 'Theo lĩnh vực' },
      { value: 'hon_nhan_gia_dinh', label: 'Hôn nhân và gia đình', group: 'Theo lĩnh vực' },
      { value: 'giao_duc', label: 'Giáo dục và đào tạo', group: 'Theo lĩnh vực' },
      { value: 'lao_dong_viec_lam', label: 'Lao động và việc làm', group: 'Theo lĩnh vực' },
      { value: 'nguoi_co_cong', label: 'Người có công và trợ giúp xã hội', group: 'Theo lĩnh vực' },
      { value: 'dat_dai_nha_o', label: 'Đất đai, nhà ở và xây dựng', group: 'Theo lĩnh vực' },
      { value: 'giao_thong', label: 'Giao thông và phương tiện', group: 'Theo lĩnh vực' },
      { value: 'sat_hach_gplx', label: 'Sát hạch, cấp giấy phép lái xe', group: 'Theo lĩnh vực' },
      { value: 'tu_phap', label: 'Tư pháp, chứng thực và lý lịch tư pháp', group: 'Theo lĩnh vực' },
      { value: 'kinh_doanh', label: 'Kinh doanh, doanh nghiệp và hộ kinh doanh', group: 'Theo lĩnh vực' },
      { value: 'thue_phi', label: 'Thuế, phí và lệ phí', group: 'Theo lĩnh vực' },
      { value: 'an_ninh_trat_tu', label: 'An ninh, trật tự và phòng cháy chữa cháy', group: 'Theo lĩnh vực' },
      { value: 'quan_su', label: 'Nghĩa vụ quân sự', group: 'Theo lĩnh vực' },
      { value: 'khieu_nai', label: 'Khiếu nại, tố cáo và khiếu kiện', group: 'Theo lĩnh vực' },
      { value: 'nong_nghiep_mt', label: 'Nông nghiệp và môi trường', group: 'Theo lĩnh vực' },
      { value: 'van_hoa_du_lich', label: 'Văn hóa, thể thao và du lịch', group: 'Theo lĩnh vực' },
      { value: 'dien_nuoc', label: 'Điện, nước và dịch vụ thiết yếu', group: 'Theo lĩnh vực' },
      { value: 'van_bang_chung_chi', label: 'Văn bằng, chứng chỉ', group: 'Theo lĩnh vực' },
      { value: 'quoc_tich_con_nuoi', label: 'Quốc tịch và nuôi con nuôi', group: 'Theo lĩnh vực' },
      { value: 'nguoi_nuoc_ngoai', label: 'Xuất nhập cảnh và người nước ngoài', group: 'Theo lĩnh vực' },
      { value: 'lao_dong_nuoc_ngoai', label: 'Đi làm việc ở nước ngoài', group: 'Theo lĩnh vực' },
      { value: 'tre_em_binh_dang_gioi', label: 'Trẻ em và bình đẳng giới', group: 'Theo lĩnh vực' },
      { value: 'dan_toc_ton_giao', label: 'Dân tộc, tín ngưỡng và tôn giáo', group: 'Theo lĩnh vực' },
      { value: 'an_toan_thuc_pham', label: 'An toàn thực phẩm', group: 'Theo lĩnh vực' },
      { value: 'duoc_hanh_nghe_y', label: 'Dược, mỹ phẩm và hành nghề y, dược', group: 'Theo lĩnh vực' },
      { value: 'can_bo_cong_chuc', label: 'Cán bộ, công chức, viên chức', group: 'Theo lĩnh vực' },
      { value: 'thi_dua_khen_thuong', label: 'Thi đua, khen thưởng', group: 'Theo lĩnh vực' },
      { value: 'hoi_quy', label: 'Hội, quỹ và tổ chức phi chính phủ', group: 'Theo lĩnh vực' },
      { value: 'van_thu_luu_tru', label: 'Văn thư, lưu trữ', group: 'Theo lĩnh vực' },
      { value: 'khcn_shtt', label: 'Khoa học, công nghệ và sở hữu trí tuệ', group: 'Theo lĩnh vực' },
      { value: 'thong_tin_truyen_thong', label: 'Thông tin, truyền thông, viễn thông và bưu chính', group: 'Theo lĩnh vực' },
      { value: 'cong_thuong', label: 'Công thương và thương mại', group: 'Theo lĩnh vực' },
      { value: 'ngan_hang_bao_hiem', label: 'Ngân hàng, tín dụng và bảo hiểm thương mại', group: 'Theo lĩnh vực' },
      { value: 'toa_an_thi_hanh_an', label: 'Tòa án và thi hành án dân sự', group: 'Theo lĩnh vực' },
      { value: 'tro_giup_phap_ly', label: 'Trợ giúp pháp lý và bồi thường nhà nước', group: 'Theo lĩnh vực' },
      { value: 'khac', label: 'Khác', group: 'Khác' },
    ], meta.procedureType || '');
    const fSummary = mkArea(d.summary || '', 3, 'Tóm tắt ngắn gọn mục đích, kết quả thủ tục', 1600);
    const fBody = mkArea(d.bodyMarkdown || '', 4, 'Ghi chú, lưu ý bổ sung (không bắt buộc — tránh lặp lại các trường có cấu trúc)', 50000);
    const fEffFrom = mkInput('date', d.effectiveFrom ? String(d.effectiveFrom).slice(0, 10) : '');
    const fEffTo = mkInput('date', d.effectiveTo ? String(d.effectiveTo).slice(0, 10) : '');
    const fKeywords = mkInput('text', meta.keywords || '', 'VD: lương hưu, BHXH, đổi nơi nhận trợ cấp', 500);

    g1Grid.append(
      makeField(el, 'Tên thủ tục hành chính', fTitle, true, true),
      makeField(el, 'Mã thủ tục hành chính', fProcCode, true),
      makeField(el, 'Số quyết định công bố thủ tục', fDecision, false),
      makeField(el, 'Danh mục chủ đề', fCat, true),
      makeField(el, 'Lĩnh vực', fDomain, false),
      makeField(el, 'Loại thủ tục', fProcType, false),
      makeField(el, 'Từ khóa', fKeywords, false),
      makeField(el, 'Tóm tắt', fSummary, true, true),
      makeField(el, 'Nội dung bổ sung (Markdown — không bắt buộc)', fBody, false, true),
      makeField(el, 'Ngày hiệu lực (không bắt buộc)', fEffFrom, false),
      makeField(el, 'Ngày hết hiệu lực (không bắt buộc)', fEffTo, false),
    );
    g1.body.append(g1Grid);
    root.append(g1.grp);

    // =========================================================================
    // NHÓM 2. ĐỐI TƯỢNG VÀ CƠ QUAN THỰC HIỆN
    // =========================================================================
    const g2 = makeGroup(2, 'Đối tượng và cơ quan thực hiện', true);
    const g2Grid = el('div', undefined, 'proc-grid-2');

    const selectedAudiences = new Set(Array.isArray(meta.targetAudiences) ? meta.targetAudiences : []);
    const audBox = el('div', undefined, 'proc-chips');
    const fOtherAudience = mkInput('text', meta.otherTargetAudience || '', 'Nhập đối tượng thực hiện khác...', 500);
    fOtherAudience.style.marginTop = '8px';
    fOtherAudience.style.width = '100%';
    const syncOtherAudience = () => { fOtherAudience.hidden = !selectedAudiences.has('Khác'); };
    for (const a of AUDIENCES) {
      const lb = el('label', undefined, 'proc-chip');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedAudiences.has(a);
      cb.onchange = () => {
        if (cb.checked) selectedAudiences.add(a); else selectedAudiences.delete(a);
        if (a === 'Khác') syncOtherAudience();
        markDirty();
      };
      lb.append(cb, document.createTextNode(a));
      audBox.append(lb);
    }
    syncOtherAudience();
    audBox.append(fOtherAudience);

    const selectedLevels = new Set(Array.isArray(meta.implementationLevels) ? meta.implementationLevels : []);
    const lvlBox = el('div', undefined, 'proc-chips');
    const fOtherLevel = mkInput('text', meta.otherImplementationLevel || '', 'Nhập cấp thực hiện khác...', 500);
    fOtherLevel.style.marginTop = '8px';
    fOtherLevel.style.width = '100%';
    const syncOtherLevel = () => { fOtherLevel.hidden = !selectedLevels.has('Khác'); };
    for (const lv of LEVELS) {
      const lb = el('label', undefined, 'proc-chip');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedLevels.has(lv);
      cb.onchange = () => {
        if (cb.checked) selectedLevels.add(lv); else selectedLevels.delete(lv);
        if (lv === 'Khác') syncOtherLevel();
        markDirty();
      };
      lb.append(cb, document.createTextNode(lv));
      lvlBox.append(lb);
    }
    syncOtherLevel();
    lvlBox.append(fOtherLevel);

    const fScope = mkSelect([
      { value: 'nationwide', label: 'Toàn quốc' },
      { value: 'unit', label: 'Địa phương' },
    ], d.scopeKind || 'nationwide');
    const unitOpts = [{ value: '', label: '-- Chọn địa phương --' }, ...(opts?.adminUnits || []).map((u) => ({ value: u.id, label: u.name }))];
    const fUnit = mkSelect(unitOpts, d.scopeAdminUnitId || '');
    const unitField = makeField(el, 'Địa phương áp dụng', fUnit, false);
    const syncUnitVis = () => { unitField.hidden = fScope.value !== 'unit'; };
    fScope.onchange = () => { syncUnitVis(); markDirty(); };
    syncUnitVis();

    const orgList = window.gdsReceivingOrgs(opts?.organizations || [], d.offices?.[0]?.organizationId);
    const orgOpts = [{ value: '', label: '-- Chọn cơ quan --' }, ...orgList.map((o) => ({ value: o.id, label: o.name, group: o.group }))];
    const fReceivingOrg = mkSelect(orgOpts, d.offices?.[0]?.organizationId || '');
    const fExecutingOrg = mkInput('text', meta.executingOrgName || '', 'VD: Cơ quan BHXH nơi đang chi trả', 300);
    const fCompetentOrg = mkInput('text', meta.competentOrgName || '', 'VD: Bảo hiểm xã hội Việt Nam / UBND cấp xã', 300);
    const fReceivingAddr = mkInput('text', meta.receivingAddress || '', 'Địa chỉ tiếp nhận hồ sơ (không bắt buộc)', 500);
    const fDelegatedOrg = mkInput('text', meta.delegatedOrgName || '', 'Cơ quan được ủy quyền (nếu có)', 300);
    const fCoordinatingOrg = mkInput('text', meta.coordinatingOrgName || '', 'Cơ quan phối hợp (nếu có)', 300);

    // 4 ô cơ quan: mỗi ô có danh sách gợi ý riêng lấy từ CSDL, vẫn gõ được tên khác.
    for (const [inp, id, entries] of [
      [fCompetentOrg, 'gdsOrgThamQuyen', THAM_QUYEN],
      [fExecutingOrg, 'gdsOrgThucHien', THUC_HIEN],
      [fDelegatedOrg, 'gdsOrgUyQuyen', THUC_HIEN],
      [fCoordinatingOrg, 'gdsOrgPhoiHop', THUC_HIEN],
    ]) {
      const suggest = el('datalist');
      suggest.id = id;
      for (const o of pickOrgs(opts?.organizations || [], entries).concat(addedOrgs(opts?.organizations || [], 'GDS_ORG_THEM_'))) {
        const opt = document.createElement('option');
        opt.value = o.name;
        opt.label = o.group;
        suggest.append(opt);
      }
      inp.setAttribute('list', id);
      g2Grid.append(suggest);
    }

    const receivingField = makeField(el, 'Cơ quan tiếp nhận hồ sơ', fReceivingOrg, false);
    const wrong = (opts?.organizations || []).find((o) => String(o.id) === String(d.offices?.[0]?.organizationId) && NEVER_RECEIVING.test(o.code));
    if (wrong) {
      receivingField.append(el('p', `Bài đang ghi "${wrong.name}", không phải nơi nộp hồ sơ. Hãy chọn lại; nếu để trống, lưu bài sẽ xóa giá trị sai này.`, 'muted'));
    }
    const addOrg = orgAddButton?.(fReceivingOrg, true);
    if (addOrg) receivingField.append(addOrg);

    g2Grid.append(
      makeField(el, 'Đối tượng thực hiện (chọn nhiều)', audBox, true, true),
      makeField(el, 'Cấp thực hiện (chọn nhiều)', lvlBox, false, true),
      makeField(el, 'Phạm vi áp dụng', fScope, true),
      unitField,
      receivingField,
      makeField(el, 'Cơ quan thực hiện', fExecutingOrg, false),
      makeField(el, 'Cơ quan có thẩm quyền', fCompetentOrg, false),
      makeField(el, 'Địa chỉ tiếp nhận hồ sơ', fReceivingAddr, false),
      makeField(el, 'Cơ quan được ủy quyền', fDelegatedOrg, false),
      makeField(el, 'Cơ quan phối hợp', fCoordinatingOrg, false),
    );
    g2.body.append(g2Grid);
    root.append(g2.grp);

    // =========================================================================
    // NHÓM 3. YÊU CẦU, ĐIỀU KIỆN VÀ THÀNH PHẦN HỒ SƠ
    // =========================================================================
    const g3 = makeGroup(3, 'Yêu cầu, điều kiện và thành phần hồ sơ', true);
    const fEligStatus = mkSelect([
      { value: 'has_requirements', label: 'Có yêu cầu, điều kiện' },
      { value: 'none', label: 'Không có yêu cầu, điều kiện' },
      { value: 'unknown', label: 'Chưa có thông tin' },
    ], meta.eligibilityStatus || (d.procedure?.eligibilityNote ? 'has_requirements' : 'unknown'));
    const fEligNote = mkArea(d.procedure?.eligibilityNote || '', 4, 'Nhập chi tiết yêu cầu, điều kiện thực hiện thủ tục (không giới hạn độ dài)...', 0);
    const fGroup3Notes = mkArea(meta.group3Notes || '', 4, 'Nhập những điều cần lưu ý cho người dân khi chuẩn bị hồ sơ, đáp ứng điều kiện...', 0);
    const group3NotesField = makeField(el, 'Lưu ý cho người dân', fGroup3Notes, false, true);
    group3NotesField.style.marginTop = '12px';
    const syncEligVis = () => { fEligNote.hidden = fEligStatus.value !== 'has_requirements'; };
    fEligStatus.onchange = () => { syncEligVis(); markDirty(); };
    syncEligVis();

    const g3Top = el('div', undefined, 'proc-grid-2');
    g3Top.append(
      makeField(el, 'Trạng thái yêu cầu, điều kiện', fEligStatus, false),
      makeField(el, 'Nội dung yêu cầu, điều kiện thực hiện', fEligNote, false, true),
    );

    const noDocsWrap = el('label', undefined, 'proc-chip');
    noDocsWrap.style.margin = '10px 0';
    const cbNoDocs = document.createElement('input');
    cbNoDocs.type = 'checkbox';
    cbNoDocs.checked = Boolean(meta.noDocumentsRequired);
    noDocsWrap.append(cbNoDocs, document.createTextNode('Xác nhận thủ tục không yêu cầu thành phần hồ sơ'));

    const formatBytes = (n) => {
      const b = Number(n || 0);
      if (b < 1024) return `${b} B`;
      if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
      return `${(b / (1024 * 1024)).toFixed(2)} MB`;
    };

    const uploadSingleTemplate = (file, versionId, onProgress) => new Promise((resolve, reject) => {
      const maxBytes = 10 * 1024 * 1024;
      const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
      if (!['pdf', 'doc', 'docx', 'xls', 'xlsx'].includes(ext)) {
        reject(new Error('Chỉ hỗ trợ PDF, DOC, DOCX, XLS, XLSX.'));
        return;
      }
      if (file.size === 0 || file.size > maxBytes) {
        reject(new Error('Dung lượng tệp phải từ 1 byte đến tối đa 10 MB.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không thể đọc tệp từ thiết bị.'));
      reader.onload = () => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `/api/admin/content/${encodeURIComponent(versionId)}/form-templates`);
        xhr.withCredentials = true;
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable && typeof onProgress === 'function') {
            onProgress(Math.min(99, Math.round((ev.loaded / ev.total) * 100)));
          }
        };
        xhr.onerror = () => reject(new Error('Lỗi kết nối khi tải tệp lên.'));
        xhr.onload = () => {
          let data = {};
          try { data = JSON.parse(xhr.responseText || '{}'); } catch { /* ignore */ }
          if (xhr.status >= 200 && xhr.status < 300 && data.file) {
            if (typeof onProgress === 'function') onProgress(100);
            resolve(data.file);
          } else {
            reject(new Error(data.message || `Tải tệp thất bại (HTTP ${xhr.status}).`));
          }
        };
        xhr.send(JSON.stringify({ fileName: file.name, dataBase64: String(reader.result || '') }));
      };
      reader.readAsDataURL(file);
    });

    // Chuyển đổi dữ liệu cũ từ procedure_requirement sang bảng động (không yêu cầu cú pháp |).
    let docsState = Array.isArray(meta.documentsMeta) && meta.documentsMeta.length
      ? meta.documentsMeta.map((x) => ({ ...x, files: Array.isArray(x.files) ? x.files.map((f) => ({ ...f })) : [] }))
      : (d.requirements || []).map((r) => ({
          name: r.documentName || '',
          originals: r.quantity || 1,
          copies: 0,
          isRequired: r.isRequired !== false,
          conditionNote: r.conditionNote || '',
          templateUrl: '',
          files: [],
        }));

    const docTableWrap = el('div', undefined, 'proc-dyn-table-wrap');
    const docTable = el('div', undefined, 'proc-doc-groups');
    const docBody = docTable;
    docTableWrap.append(docTable);

    // Nhóm các giấy tờ theo cùng "Trường hợp áp dụng" (giữ nguyên mảng phẳng docsState nên tương thích 100% backend & AI).
    const renderDocRows = () => {
      docBody.replaceChildren();
      if (!docsState.length) {
        const empty = el('div', 'Chưa có giấy tờ nào. Nhấn "+ Thêm trường hợp áp dụng" hoặc "+ Thêm giấy tờ" để bổ sung.', 'muted');
        empty.style.cssText = 'padding:12px;border:1px dashed #cbd5e1;border-radius:8px;background:#f8fafc;';
        docBody.append(empty);
        return;
      }

      // Xây dựng các nhóm theo thứ tự xuất hiện đầu tiên trong docsState.
      const groups = [];
      const groupMap = new Map();
      docsState.forEach((doc, idx) => {
        const key = String(doc.conditionNote || '').trim();
        let grp = groupMap.get(key);
        if (!grp) {
          grp = { key, label: String(doc.conditionNote || ''), indices: [] };
          groupMap.set(key, grp);
          groups.push(grp);
        }
        grp.indices.push(idx);
      });

      groups.forEach((grp, gIdx) => {
        const card = el('div', undefined, 'proc-doc-group');
        card.style.cssText = 'border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;margin-bottom:12px;overflow:hidden;';

        // Header của từng Trường hợp áp dụng
        const head = el('div', undefined, 'proc-doc-group-head');
        head.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;background:#f1f5f9;border-bottom:1px solid #e2e8f0;';
        const badge = el('span', `Trường hợp ${gIdx + 1}`, 'badge');
        badge.style.cssText = 'background:#dbeafe;color:#1e40af;font-weight:600;white-space:nowrap;';
        const iGroupCond = mkInput('text', grp.label, 'Nhập trường hợp áp dụng chung (để trống nếu áp dụng cho mọi trường hợp)...');
        iGroupCond.style.cssText = 'flex:1;min-width:240px;background:#fff;';
        iGroupCond.oninput = () => {
          const val = iGroupCond.value;
          for (const docIdx of grp.indices) {
            if (docsState[docIdx]) docsState[docIdx].conditionNote = val;
          }
          grp.label = val;
          markDirty();
        };
        const btnAddInGroup = el('button', '+ Thêm hồ sơ', 'btn-compact');
        btnAddInGroup.type = 'button';
        btnAddInGroup.style.whiteSpace = 'nowrap';
        btnAddInGroup.onclick = () => {
          const insertAt = grp.indices[grp.indices.length - 1] + 1;
          docsState.splice(insertAt, 0, {
            name: '',
            originals: 1,
            copies: 0,
            isRequired: true,
            conditionNote: grp.label || '',
            templateUrl: '',
            files: [],
          });
          renderDocRows();
          markDirty();
        };
        const btnDelGroup = el('button', 'Xóa nhóm', 'btn-compact danger');
        btnDelGroup.type = 'button';
        btnDelGroup.style.whiteSpace = 'nowrap';
        btnDelGroup.title = 'Xóa toàn bộ giấy tờ thuộc trường hợp áp dụng này';
        btnDelGroup.onclick = () => {
          const toRemove = new Set(grp.indices);
          docsState = docsState.filter((_, i) => !toRemove.has(i));
          renderDocRows();
          markDirty();
        };
        head.append(badge, iGroupCond, btnAddInGroup);
        if (groups.length > 1) head.append(btnDelGroup);

        const tbl = el('table', undefined, 'proc-dyn-table');
        tbl.style.margin = '0';
        const thead = el('thead');
        const hRow = el('tr');
        for (const h of ['Tên giấy tờ', 'Bản chính', 'Bản sao', 'Bắt buộc', 'Mẫu đơn, tờ khai (Tải tệp / URL)', 'Thao tác']) {
          hRow.append(el('th', h));
        }
        thead.append(hRow);
        const tb = el('tbody');
        tbl.append(thead, tb);

        for (const idx of grp.indices) {
          const doc = docsState[idx];
          const tr = el('tr');
          const iName = mkInput('text', doc.name || '', 'Tên giấy tờ / tờ khai');
          iName.style.minWidth = '180px';
          iName.oninput = () => { doc.name = iName.value; markDirty(); };
          const iOrig = mkInput('number', doc.originals ?? 1);
          iOrig.min = '0'; iOrig.style.width = '64px';
          iOrig.oninput = () => { doc.originals = Number(iOrig.value || 0); markDirty(); };
          const iCopy = mkInput('number', doc.copies ?? 0);
          iCopy.min = '0'; iCopy.style.width = '64px';
          iCopy.oninput = () => { doc.copies = Number(iCopy.value || 0); markDirty(); };
          const cbReq = document.createElement('input');
          cbReq.type = 'checkbox';
          cbReq.checked = doc.isRequired !== false;
          cbReq.title = 'Giấy tờ bắt buộc';
          cbReq.onchange = () => { doc.isRequired = cbReq.checked; markDirty(); };
          const reqTd = el('td');
          reqTd.style.whiteSpace = 'nowrap';
          const reqLb = el('label');
          reqLb.style.cssText = 'display:inline-flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap;';
          reqLb.append(cbReq, document.createTextNode('Bắt buộc'));
          reqTd.append(reqLb);

          const tplTd = el('td');
          tplTd.style.minWidth = '230px';
          if (!Array.isArray(doc.files)) doc.files = [];

          const statusLine = el('div', '', 'proc-tpl-status');
          statusLine.hidden = true;
          const progWrap = el('div', undefined, 'proc-tpl-progress');
          progWrap.hidden = true;
          const progBar = el('div');
          progWrap.append(progBar);

          const doUploadFiles = async (fileList, replaceIdx = -1) => {
            const arr = Array.from(fileList || []);
            if (!arr.length) return;
            for (const file of arr) {
              statusLine.hidden = false;
              statusLine.className = 'proc-tpl-status';
              statusLine.textContent = `Đang tải lên: ${file.name}...`;
              progWrap.hidden = false;
              progBar.style.width = '10%';
              try {
                const uploaded = await uploadSingleTemplate(file, d.versionId, (pct) => {
                  progBar.style.width = `${pct}%`;
                });
                if (replaceIdx >= 0 && replaceIdx < doc.files.length) {
                  doc.files[replaceIdx] = uploaded;
                } else {
                  doc.files.push(uploaded);
                }
                markDirty();
                statusLine.className = 'proc-tpl-status ok';
                statusLine.textContent = `Đã tải lên "${uploaded.name}" thành công.`;
                renderDocRows();
              } catch (err) {
                statusLine.className = 'proc-tpl-status err';
                statusLine.textContent = err.message || 'Tải tệp thất bại.';
                progWrap.hidden = true;
              }
            }
          };

          const fileInput = document.createElement('input');
          fileInput.type = 'file';
          fileInput.multiple = true;
          fileInput.accept = '.pdf,.doc,.docx,.xls,.xlsx';
          fileInput.hidden = true;
          fileInput.onchange = () => {
            void doUploadFiles(fileInput.files);
            fileInput.value = '';
          };

          const dropzone = el('div', 'Tải tệp lên hoặc kéo thả (PDF/DOC/DOCX/XLS/XLSX ≤ 10MB)', 'proc-tpl-dropzone');
          dropzone.onclick = () => fileInput.click();
          dropzone.ondragover = (e) => { e.preventDefault(); dropzone.classList.add('dragover'); };
          dropzone.ondragleave = () => dropzone.classList.remove('dragover');
          dropzone.ondrop = (e) => {
            e.preventDefault();
            dropzone.classList.remove('dragover');
            if (e.dataTransfer?.files?.length) void doUploadFiles(e.dataTransfer.files);
          };

          const filesListEl = el('div', undefined, 'proc-tpl-list');
          doc.files.forEach((f, fIdx) => {
            const item = el('div', undefined, 'proc-tpl-item');
            const fMeta = el('div', undefined, 'proc-tpl-meta');
            fMeta.append(
              el('span', f.name || 'tep-mau-don', 'proc-tpl-name'),
              el('span', `${String(f.ext || '').toUpperCase()} · ${formatBytes(f.sizeBytes)}`, 'proc-tpl-size'),
            );
            const fActs = el('div', undefined, 'proc-tpl-actions');
            const aView = document.createElement('a');
            aView.href = f.url || `/api/form-templates/${f.id}`;
            aView.target = '_blank';
            aView.rel = 'noopener noreferrer';
            aView.textContent = 'Xem / Tải xuống';
            aView.className = 'btn-compact';
            const bRep = el('button', 'Thay thế', 'btn-compact');
            bRep.type = 'button';
            bRep.onclick = () => {
              const repInp = document.createElement('input');
              repInp.type = 'file';
              repInp.accept = '.pdf,.doc,.docx,.xls,.xlsx';
              repInp.onchange = () => { if (repInp.files?.length) void doUploadFiles(repInp.files, fIdx); };
              repInp.click();
            };
            const bRm = el('button', 'Xóa tệp', 'btn-compact danger');
            bRm.type = 'button';
            bRm.onclick = () => {
              doc.files.splice(fIdx, 1);
              markDirty();
              renderDocRows();
            };
            fActs.append(aView, bRep, bRm);
            item.append(fMeta, fActs);
            filesListEl.append(item);
          });

          const iTpl = mkInput('url', doc.templateUrl || '', 'Hoặc dán URL mẫu đơn bên ngoài (https://...)');
          iTpl.style.marginTop = '4px';
          iTpl.oninput = () => { doc.templateUrl = iTpl.value; markDirty(); };
          tplTd.append(fileInput, dropzone, progWrap, statusLine, filesListEl, iTpl);

          const bDel = el('button', '✕', 'btn-compact danger');
          bDel.type = 'button';
          bDel.title = 'Xóa giấy tờ này';
          bDel.onclick = () => { docsState.splice(idx, 1); renderDocRows(); markDirty(); };
          tr.append(
            (() => { const td = el('td'); td.append(iName); return td; })(),
            (() => { const td = el('td'); td.append(iOrig); return td; })(),
            (() => { const td = el('td'); td.append(iCopy); return td; })(),
            reqTd,
            tplTd,
            (() => { const td = el('td'); td.append(bDel); return td; })(),
          );
          tb.append(tr);
        }

        card.append(head, tbl);
        docBody.append(card);
      });
    };
    const btnAddDoc = el('button', '+ Thêm trường hợp áp dụng', 'btn-compact');
    btnAddDoc.type = 'button';
    btnAddDoc.style.marginTop = '8px';
    btnAddDoc.onclick = () => {
      const nextNo = new Set(docsState.map((x) => String(x.conditionNote || '').trim())).size + 1;
      docsState.push({
        name: '',
        originals: 1,
        copies: 0,
        isRequired: true,
        conditionNote: `Trường hợp ${nextNo}: `,
        templateUrl: '',
        files: [],
      });
      renderDocRows();
      markDirty();
    };
    const syncNoDocs = () => {
      docTableWrap.hidden = cbNoDocs.checked;
      btnAddDoc.hidden = cbNoDocs.checked;
    };
    cbNoDocs.onchange = () => { syncNoDocs(); markDirty(); };
    renderDocRows();
    syncNoDocs();

    // Giấy tờ phải xuất trình (lưu trong structuredMeta.presentDocuments, không thay đổi schema DB)
    const presentDocsState = Array.isArray(meta.presentDocuments)
      ? meta.presentDocuments.map((x) => ({
          name: x.name || '',
          originals: x.originals !== undefined && x.originals !== null ? Number(x.originals) : 1,
          copies: x.copies !== undefined && x.copies !== null ? Number(x.copies) : 0,
          isRequired: x.isRequired !== false,
          note: x.note || '',
        }))
      : [];
    const presentTableWrap = el('div', undefined, 'proc-dyn-table-wrap');
    const presentTable = el('table', undefined, 'proc-dyn-table');
    const presentHead = el('thead');
    const phtr = el('tr');
    phtr.append(el('th', 'Tên giấy tờ phải xuất trình'), el('th', 'Bản chính'), el('th', 'Bản sao'), el('th', 'Bắt buộc'), el('th', 'Trường hợp áp dụng / Ghi chú'), el('th', 'Thao tác'));
    presentHead.append(phtr);
    const presentBody = el('tbody');
    presentTable.append(presentHead, presentBody);
    presentTableWrap.append(presentTable);

    const renderPresentDocs = () => {
      presentBody.replaceChildren();
      if (!presentDocsState.length) {
        const tr = el('tr');
        const td = el('td', 'Chưa có giấy tờ phải xuất trình (nếu có, bấm "+ Thêm giấy tờ phải xuất trình").', 'sub');
        td.colSpan = 6;
        tr.append(td);
        presentBody.append(tr);
        return;
      }
      presentDocsState.forEach((doc, idx) => {
        const tr = el('tr');
        const inpName = mkInput('text', doc.name, 'VD: Thẻ CCCD/CMND bản gốc để đối chiếu', 500);
        inpName.oninput = () => { doc.name = inpName.value; markDirty(); };
        const inpOrig = mkInput('number', doc.originals ?? 1, '0');
        inpOrig.min = '0'; inpOrig.style.width = '68px';
        inpOrig.oninput = () => { doc.originals = Math.max(0, Number(inpOrig.value || 0)); markDirty(); };
        const inpCopy = mkInput('number', doc.copies ?? 0, '0');
        inpCopy.min = '0'; inpCopy.style.width = '68px';
        inpCopy.oninput = () => { doc.copies = Math.max(0, Number(inpCopy.value || 0)); markDirty(); };
        const selReq = mkSelect([
          { value: '1', label: 'Bắt buộc' },
          { value: '0', label: 'Có điều kiện' },
        ], doc.isRequired === false ? '0' : '1');
        selReq.onchange = () => { doc.isRequired = selReq.value === '1'; markDirty(); };
        const inpNote = mkInput('text', doc.note, 'VD: Xuất trình khi nộp trực tiếp', 500);
        inpNote.oninput = () => { doc.note = inpNote.value; markDirty(); };
        const btnDel = el('button', 'Xóa', 'btn-compact danger');
        btnDel.type = 'button';
        btnDel.onclick = () => { presentDocsState.splice(idx, 1); renderPresentDocs(); markDirty(); };
        const tdN = el('td'); tdN.append(inpName);
        const tdO = el('td'); tdO.append(inpOrig);
        const tdC = el('td'); tdC.append(inpCopy);
        const tdR = el('td'); tdR.append(selReq);
        const tdG = el('td'); tdG.append(inpNote);
        const tdA = el('td'); tdA.append(btnDel);
        tr.append(tdN, tdO, tdC, tdR, tdG, tdA);
        presentBody.append(tr);
      });
    };
    renderPresentDocs();

    const btnAddPresentDoc = el('button', '+ Thêm giấy tờ phải xuất trình', 'btn-compact');
    btnAddPresentDoc.type = 'button';
    btnAddPresentDoc.style.marginTop = '8px';
    btnAddPresentDoc.onclick = () => {
      presentDocsState.push({ name: '', originals: 1, copies: 0, isRequired: true, note: '' });
      renderPresentDocs();
      markDirty();
    };

    const fPresentNotes = mkArea(meta.presentNotes || '', 4, 'Nhập những điều cần lưu ý khi xuất trình giấy tờ...', 0);
    const presentNotesField = makeField(el, 'Lưu ý về giấy tờ phải xuất trình', fPresentNotes, false, true);
    presentNotesField.style.marginTop = '12px';

    g3.body.append(
      g3Top,
      el('div', 'Thành phần hồ sơ — Giấy tờ phải nộp *', 'proc-section-subtitle'),
      noDocsWrap,
      docTableWrap,
      btnAddDoc,
      group3NotesField,
      el('div', 'Giấy tờ phải xuất trình (nếu có)', 'proc-section-subtitle'),
      presentTableWrap,
      btnAddPresentDoc,
      presentNotesField,
    );
    root.append(g3.grp);

    // =========================================================================
    // NHÓM 4. TRÌNH TỰ VÀ CÁCH THỨC THỰC HIỆN
    // =========================================================================
    const g4 = makeGroup(4, 'Trình tự và cách thức thực hiện', true);

    let stepsState = Array.isArray(meta.stepsMeta) && meta.stepsMeta.length
      ? meta.stepsMeta.map((s) => ({
          content: typeof s.content === 'string'
            ? s.content
            : (s.title && s.instruction && s.title !== s.instruction ? `${s.title}\n${s.instruction}` : (s.instruction || s.title || '')),
        }))
      : (d.steps || []).map((s) => ({
          content: s.title && s.instruction && s.title !== s.instruction
            ? `${s.title}\n${s.instruction}`
            : (s.instruction || s.title || ''),
        }));
    const stepsWrap = el('div');
    const renderSteps = () => {
      stepsWrap.replaceChildren();
      if (!stepsState.length) {
        stepsWrap.append(el('div', 'Chưa có bước thực hiện nào. Nhấn "+ Thêm bước thực hiện".', 'proc-inline-note'));
        return;
      }
      stepsState.forEach((st, idx) => {
        const card = el('div', undefined, 'proc-step-card');
        const head = el('div', undefined, 'proc-step-head');
        const acts = el('div', undefined, 'inline-actions');
        const bUp = el('button', '▲', 'btn-compact');
        bUp.type = 'button'; bUp.disabled = idx === 0;
        bUp.onclick = () => { [stepsState[idx - 1], stepsState[idx]] = [stepsState[idx], stepsState[idx - 1]]; renderSteps(); markDirty(); };
        const bDn = el('button', '▼', 'btn-compact');
        bDn.type = 'button'; bDn.disabled = idx === stepsState.length - 1;
        bDn.onclick = () => { [stepsState[idx + 1], stepsState[idx]] = [stepsState[idx], stepsState[idx + 1]]; renderSteps(); markDirty(); };
        const bDel = el('button', 'Xóa', 'btn-compact danger');
        bDel.type = 'button';
        bDel.onclick = () => { stepsState.splice(idx, 1); renderSteps(); markDirty(); };
        acts.append(bUp, bDn, bDel);
        head.append(el('span', `Bước ${idx + 1}`, 'proc-step-num'), acts);
        const iContent = mkArea(st.content || '', 3, 'Nhập toàn bộ nội dung của bước này (giữ nguyên khi xuống dòng)...', 0);
        iContent.oninput = () => { st.content = iContent.value; markDirty(); };
        card.append(head, iContent);
        stepsWrap.append(card);
      });
    };
    const btnAddStep = el('button', '+ Thêm bước thực hiện', 'btn-compact');
    btnAddStep.type = 'button';
    btnAddStep.onclick = () => { stepsState.push({ content: '' }); renderSteps(); markDirty(); };
    renderSteps();

    // Cách thức thực hiện (chọn nhiều: Trực tiếp / Trực tuyến / Bưu chính — KHÔNG có "Nhiều cách")
    const legacyChannel = d.offices?.[0]?.submissionChannel || 'truc_tiep';
    let methodsState = Array.isArray(meta.submissionMethods) && meta.submissionMethods.length
      ? meta.submissionMethods.map((m) => ({ ...m }))
      : [{
          channel: ['truc_tiep', 'truc_tuyen', 'buu_chinh'].includes(legacyChannel) ? legacyChannel : 'truc_tiep',
          processingTime: d.procedure?.processingTime || '',
          feeStatus: 'unknown',
          feeAmount: '',
          levyStatus: 'unknown',
          levyAmount: '',
          onlineUrl: '',
          instructions: d.offices?.[0]?.instructions || '',
        }];
    const methodBody = el('tbody');
    const methodTableWrap = el('div', undefined, 'proc-dyn-table-wrap');
    const methodTable = el('table', undefined, 'proc-dyn-table');
    const mhRow = el('tr');
    for (const h of ['Hình thức nộp', 'Thời hạn giải quyết', 'Phí, lệ phí', 'Hướng dẫn / Đường dẫn trực tuyến', 'Thao tác']) {
      mhRow.append(el('th', h));
    }
    const mh = el('thead'); mh.append(mhRow);
    methodTable.append(mh, methodBody);
    methodTableWrap.append(methodTable);

    const renderMethods = () => {
      methodBody.replaceChildren();
      methodsState.forEach((m, idx) => {
        const tr = el('tr');
        const selCh = mkSelect(CHANNELS, m.channel || 'truc_tiep');
        selCh.onchange = () => { m.channel = selCh.value; renderMethods(); markDirty(); };
        const iTime = mkInput('text', m.processingTime || '', 'VD: 07 ngày làm việc');
        iTime.oninput = () => { m.processingTime = iTime.value; markDirty(); };

        const feeSel = mkSelect(FEE_STATES, m.feeStatus && m.feeStatus !== 'unknown' ? m.feeStatus : (m.levyStatus || 'unknown'));
        const feeAmt = mkInput('text', m.feeAmount || m.levyAmount || '', 'Số tiền / ghi chú');
        feeSel.onchange = () => { m.feeStatus = feeSel.value; m.levyStatus = feeSel.value; markDirty(); };
        feeAmt.oninput = () => { m.feeAmount = feeAmt.value; m.levyAmount = feeAmt.value; markDirty(); };

        const feeLevyTd = el('td');
        feeLevyTd.style.minWidth = '190px';
        feeLevyTd.append(feeSel, feeAmt);

        const instTd = el('td');
        const iInst = mkArea(m.instructions || '', 2, 'Hướng dẫn nộp và nhận kết quả...');
        iInst.oninput = () => { m.instructions = iInst.value; markDirty(); };
        instTd.append(iInst);
        if (m.channel === 'truc_tuyen') {
          const iUrl = mkInput('url', m.onlineUrl || '', 'https://dichvucong.gov.vn/...');
          iUrl.style.marginTop = '4px';
          iUrl.oninput = () => { m.onlineUrl = iUrl.value; markDirty(); };
          instTd.append(iUrl);
        }

        const bDel = el('button', '✕', 'btn-compact danger');
        bDel.type = 'button';
        bDel.disabled = methodsState.length <= 1;
        bDel.onclick = () => { methodsState.splice(idx, 1); renderMethods(); markDirty(); };

        tr.append(
          (() => { const td = el('td'); td.append(selCh); return td; })(),
          (() => { const td = el('td'); td.append(iTime); return td; })(),
          feeLevyTd, instTd,
          (() => { const td = el('td'); td.append(bDel); return td; })(),
        );
        methodBody.append(tr);
      });
    };
    const btnAddMethod = el('button', '+ Thêm hình thức nộp', 'btn-compact');
    btnAddMethod.type = 'button';
    btnAddMethod.style.marginTop = '8px';
    btnAddMethod.onclick = () => {
      methodsState.push({ channel: 'truc_tuyen', processingTime: '', feeStatus: 'unknown', feeAmount: '', levyStatus: 'unknown', levyAmount: '', onlineUrl: '', instructions: '' });
      renderMethods();
      markDirty();
    };
    renderMethods();

    g4.body.append(
      el('div', 'Trình tự thực hiện *', 'proc-section-subtitle'),
      stepsWrap, btnAddStep,
      el('div', 'Cách thức thực hiện *', 'proc-section-subtitle'),
      methodTableWrap, btnAddMethod,
    );
    root.append(g4.grp);

    // =========================================================================
    // NHÓM 5. KẾT QUẢ GIẢI QUYẾT VÀ CĂN CỨ PHÁP LÝ
    // =========================================================================
    const g5 = makeGroup(5, 'Kết quả giải quyết và căn cứ pháp lý', true);
    let resultsState = Array.isArray(meta.results) && meta.results.length
      ? meta.results.map((r) => ({ ...r }))
      : (d.procedure?.resultDescription ? [{ name: d.procedure.resultDescription, code: '', templateUrl: '' }] : [{ name: '', code: '', templateUrl: '' }]);
    const resWrap = el('div');
    const renderResults = () => {
      resWrap.replaceChildren();
      resultsState.forEach((r, idx) => {
        const row = el('div', undefined, 'proc-grid-2');
        row.style.cssText = 'margin-bottom:8px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;';
        const iName = mkInput('text', r.name || '', 'Tên kết quả giải quyết');
        iName.oninput = () => { r.name = iName.value; markDirty(); };
        const iCode = mkInput('text', r.code || '', 'Mã kết quả (nếu có)');
        iCode.oninput = () => { r.code = iCode.value; markDirty(); };
        const iUrl = mkInput('url', r.templateUrl || '', 'URL mẫu kết quả / tệp đính kèm (nếu có)');
        iUrl.oninput = () => { r.templateUrl = iUrl.value; markDirty(); };
        const bDel = el('button', 'Xóa kết quả', 'btn-compact danger');
        bDel.type = 'button';
        bDel.disabled = resultsState.length <= 1;
        bDel.onclick = () => { resultsState.splice(idx, 1); renderResults(); markDirty(); };
        row.append(
          makeField(el, 'Tên kết quả giải quyết', iName, false),
          makeField(el, 'Mã kết quả', iCode, false),
          makeField(el, 'Mẫu kết quả (URL)', iUrl, false),
          (() => { const d0 = el('div'); d0.style.alignSelf = 'end'; d0.append(bDel); return d0; })(),
        );
        resWrap.append(row);
      });
    };
    const btnAddResult = el('button', '+ Thêm kết quả giải quyết', 'btn-compact');
    btnAddResult.type = 'button';
    btnAddResult.onclick = () => { resultsState.push({ name: '', code: '', templateUrl: '' }); renderResults(); markDirty(); };
    renderResults();

    const sortBasisByNumber = (arr) => {
      arr.sort((a, b) => {
        const na = String(a.documentNumber || '').trim();
        const nb = String(b.documentNumber || '').trim();
        if (!na && !nb) return 0;
        if (!na) return 1;
        if (!nb) return -1;
        return na.localeCompare(nb, 'vi', { numeric: true, sensitivity: 'base' });
      });
      return arr;
    };

    // Bảng Văn bản pháp lý làm căn cứ — ưu tiên khôi phục nguyên văn từ basisItemsMeta và sắp xếp A→Z theo số hiệu
    const basisArticles = (meta.basisArticles && typeof meta.basisArticles === 'object') ? { ...meta.basisArticles } : {};
    let basisState = Array.isArray(meta.basisItemsMeta) && meta.basisItemsMeta.length
      ? sortBasisByNumber(meta.basisItemsMeta.map((b) => ({
          legalDocumentId: b.legalDocumentId ? String(b.legalDocumentId) : '',
          documentNumber: String(b.documentNumber || ''),
          title: String(b.title || ''),
          basisRole: b.basisRole === 'supporting' ? 'supporting' : 'primary',
          clause: String(b.clause || ''),
          sourceUrl: String(b.sourceUrl || ''),
          isManual: Boolean(b.isManual),
        })))
      : sortBasisByNumber((d.legalBases || []).map((b) => ({
          legalDocumentId: b.legalDocumentId ? String(b.legalDocumentId) : '',
          documentNumber: b.documentNumber || '',
          title: b.title || '',
          basisRole: b.basisRole === 'supporting' ? 'supporting' : 'primary',
          clause: basisArticles[String(b.legalDocumentId)] || '',
          sourceUrl: '',
          isManual: false,
        })));
    const basisWrap = el('div', undefined, 'proc-dyn-table-wrap');
    const basisTbl = el('table', undefined, 'proc-dyn-table');
    const bhRow = el('tr');
    for (const h of ['Số hiệu văn bản', 'Tên văn bản', 'Thao tác']) bhRow.append(el('th', h));
    const bh = el('thead'); bh.append(bhRow);
    const basisBody = el('tbody');
    basisTbl.append(bh, basisBody);
    basisWrap.append(basisTbl);

    const catalogDocs = Array.isArray(opts?.documents) ? opts.documents : [];
    const numListId = `gdsBasisNums_${d.versionId || 'new'}`;
    const titleListId = `gdsBasisTitles_${d.versionId || 'new'}`;
    const dlNums = document.createElement('datalist');
    dlNums.id = numListId;
    const dlTitles = document.createElement('datalist');
    dlTitles.id = titleListId;
    for (const cd of catalogDocs) {
      if (cd.documentNumber) {
        const o1 = document.createElement('option');
        o1.value = cd.documentNumber;
        if (cd.title) o1.label = cd.title;
        dlNums.append(o1);
      }
      if (cd.title) {
        const o2 = document.createElement('option');
        o2.value = cd.title;
        if (cd.documentNumber) o2.label = cd.documentNumber;
        dlTitles.append(o2);
      }
    }
    const normKey = (s) => String(s || '').trim().toLowerCase();

    const renderBases = () => {
      basisBody.replaceChildren();
      if (!basisState.length) {
        const tr = el('tr');
        const td = el('td', 'Chưa liên kết văn bản pháp lý làm căn cứ. Bấm "+ Thêm văn bản căn cứ" để thêm dòng.', 'muted');
        td.colSpan = 3;
        tr.append(td);
        basisBody.append(tr);
        return;
      }
      basisState.forEach((b, idx) => {
        const tr = el('tr');

        const iNum = mkInput('text', b.documentNumber || '', 'Tìm/nhập số hiệu...');
        iNum.setAttribute('list', numListId);
        iNum.setAttribute('autocomplete', 'off');
        if (b.documentNumber) iNum.title = b.documentNumber;

        const iTitle = mkInput('text', b.title || '', 'Tìm/nhập tên văn bản...');
        iTitle.setAttribute('list', titleListId);
        iTitle.setAttribute('autocomplete', 'off');
        if (b.title) iTitle.title = b.title;

        const matchByNumber = (val) => {
          const k = normKey(val);
          if (!k) return null;
          return catalogDocs.find((cd) => normKey(cd.documentNumber) === k) || null;
        };
        const matchByTitle = (val) => {
          const k = normKey(val);
          if (!k) return null;
          return catalogDocs.find((cd) => normKey(cd.title) === k) || null;
        };

        const applyMatchedDoc = (matched) => {
          const dup = basisState.some((other, j) => j !== idx && other.legalDocumentId && String(other.legalDocumentId) === String(matched.id));
          if (dup) {
            iNum.setCustomValidity('Văn bản căn cứ này đã được thêm.');
            iNum.reportValidity();
            return;
          }
          iNum.setCustomValidity('');
          b.legalDocumentId = String(matched.id);
          b.documentNumber = matched.documentNumber || b.documentNumber;
          b.title = matched.title || b.title;
          b.sourceUrl = matched.sourceUrl || '';
          b.isManual = false;
          iNum.value = b.documentNumber;
          iNum.title = b.documentNumber;
          iTitle.value = b.title;
          iTitle.title = b.title;
        };

        iNum.oninput = () => {
          iNum.setCustomValidity('');
          b.documentNumber = iNum.value;
          iNum.title = iNum.value;
          const matched = matchByNumber(iNum.value);
          if (matched) {
            applyMatchedDoc(matched);
          } else {
            b.legalDocumentId = '';
            b.isManual = true;
          }
          markDirty();
        };

        iTitle.oninput = () => {
          iTitle.setCustomValidity('');
          b.title = iTitle.value;
          iTitle.title = iTitle.value;
          const matched = matchByTitle(iTitle.value);
          if (matched) {
            applyMatchedDoc(matched);
          } else {
            b.legalDocumentId = '';
            b.isManual = true;
          }
          markDirty();
        };

        const bDel = el('button', 'Xóa', 'btn-compact danger');
        bDel.type = 'button';
        bDel.onclick = () => { basisState.splice(idx, 1); renderBases(); markDirty(); };

        const tdNum = el('td'); tdNum.append(iNum);
        const tdTitle = el('td'); tdTitle.append(iTitle);
        const tdDel = el('td'); tdDel.append(bDel);
        tr.append(tdNum, tdTitle, tdDel);
        basisBody.append(tr);
      });
    };
    const btnAddBasis = el('button', '+ Thêm văn bản căn cứ', 'btn-compact primary');
    btnAddBasis.type = 'button';
    btnAddBasis.style.marginTop = '8px';
    btnAddBasis.onclick = () => {
      basisState.push({
        legalDocumentId: '',
        documentNumber: '',
        title: '',
        basisRole: basisState.length === 0 ? 'primary' : 'supporting',
        clause: '',
        sourceUrl: '',
        isManual: true,
      });
      renderBases();
      markDirty();
      const rows = basisBody.querySelectorAll('tr');
      const lastInput = rows[rows.length - 1]?.querySelector('input');
      if (lastInput) lastInput.focus();
    };
    basisWrap.append(dlNums, dlTitles);
    renderBases();

    // Thủ tục hành chính liên quan
    let relatedState = Array.isArray(meta.relatedProcedures) ? meta.relatedProcedures.map((x) => ({ ...x })) : [];
    const relSelOpts = [{ value: '', label: '-- Chọn thủ tục liên quan để thêm --' }, ...(opts?.procedures || [])
      .filter((p) => Number(p.itemId) !== Number(d.itemId))
      .map((p) => ({ value: p.businessCode, label: `${p.businessCode} — ${p.title}` }))];
    const relSel = mkSelect(relSelOpts, '');
    const relChips = el('div', undefined, 'proc-chips');
    const renderRelated = () => {
      relChips.replaceChildren();
      relatedState.forEach((rp, idx) => {
        const chip = el('span', undefined, 'proc-chip');
        chip.append(document.createTextNode(`${rp.businessCode} — ${rp.title || ''}`.slice(0, 65)));
        const x = el('button', '✕', 'btn-compact');
        x.type = 'button';
        x.onclick = () => { relatedState.splice(idx, 1); renderRelated(); markDirty(); };
        chip.append(x);
        relChips.append(chip);
      });
    };
    const btnAddRel = el('button', '+ Thêm thủ tục liên quan', 'btn-compact');
    btnAddRel.type = 'button';
    btnAddRel.onclick = () => {
      const code = relSel.value;
      if (!code || relatedState.some((x) => x.businessCode === code)) return;
      const found = (opts?.procedures || []).find((p) => p.businessCode === code);
      if (found && Number(found.itemId) !== Number(d.itemId)) {
        relatedState.push({ itemId: found.itemId, businessCode: found.businessCode, title: found.title });
        renderRelated();
        markDirty();
      }
    };
    renderRelated();

    g5.body.append(
      el('div', 'Kết quả giải quyết', 'proc-section-subtitle'),
      resWrap, btnAddResult,
      el('div', 'Văn bản pháp lý làm căn cứ *', 'proc-section-subtitle'),
      basisWrap, btnAddBasis,
      el('div', 'Thủ tục hành chính liên quan', 'proc-section-subtitle'),
      relSel, btnAddRel, relChips,
    );
    root.append(g5.grp);

    // =========================================================================
    // NHÓM 6. NGUỒN THÔNG TIN VÀ QUẢN LÝ TÀI LIỆU
    // =========================================================================
    const g6 = makeGroup(6, 'Nguồn thông tin và quản lý tài liệu', true);
    const ev0 = d.evidence?.[0] || {};
    const fSrcTitle = mkInput('text', ev0.sourceTitle || meta.sourceTitle || '', 'Tên nguồn thông tin chính thức', 300);
    const fSrcUrl = mkInput('url', ev0.sourceUrl || meta.sourceUrl || '', 'https://dichvucong.gov.vn/...', 1000);
    const fSrcDate = mkInput('date', meta.sourceVerifiedAt || (ev0.verifiedAt ? String(ev0.verifiedAt).slice(0, 10) : ''));

    const g6Grid = el('div', undefined, 'proc-grid-2');
    g6Grid.append(
      makeField(el, 'Tên nguồn thông tin', fSrcTitle, true),
      makeField(el, 'Đường dẫn nguồn chính thức', fSrcUrl, true),
      makeField(el, 'Ngày đối chiếu nguồn thực tế', fSrcDate, false),
    );

    const roGrid = el('div', undefined, 'proc-readonly-grid');
    const roItems = [
      ['Ngày tạo tài liệu', fmtVnDateTime(d.createdAt)],
      ['Người tạo tài liệu', d.createdByName || d.createdBy || '—'],
      ['Chỉnh sửa lần cuối', fmtVnDateTime(d.lastEditedAt)],
      ['Người chỉnh sửa lần cuối', d.lastEditedByName || '—'],
      ['Phiên bản tài liệu', `v${d.versionNo} (#${d.versionId})`],
      ['Trạng thái công bố', docStatusLabel(d.editorialStatus, d.withdrawnAt, d.reviewTrack)],
    ];
    for (const [k, v] of roItems) {
      const b = el('div', undefined, 'proc-readonly-box');
      b.append(el('div', k, 'k'), el('div', v, 'v'));
      roGrid.append(b);
    }

    g6.body.append(g6Grid, el('div', 'Thông tin quản trị (hệ thống tự động ghi nhận, chỉ đọc)', 'proc-section-subtitle'), roGrid);
    root.append(g6.grp);

    // Gắn sự kiện đánh dấu thay đổi cho tất cả input
    root.addEventListener('input', markDirty);
    root.addEventListener('change', markDirty);

    const collect = () => {
      const nextBasisArticles = {};
      const basisItems = basisState.map((b) => {
        if (b.legalDocumentId && b.clause) nextBasisArticles[b.legalDocumentId] = b.clause;
        return {
          legalDocumentId: b.legalDocumentId || '',
          newBasisNumber: b.isManual ? (b.documentNumber || '') : '',
          newBasisTitle: b.isManual ? (b.title || '') : '',
          basisRole: b.basisRole === 'supporting' ? 'supporting' : 'primary',
        };
      }).filter((x) => x.legalDocumentId || x.newBasisNumber);

      const requirementsText = docsState
        .filter((x) => (x.name || '').trim())
        .map((x) => {
          const nm = x.isRequired === false && !/\(nếu có\)/i.test(x.name) ? `${x.name.trim()} (nếu có)` : x.name.trim();
          return `${nm} | ${Number(x.originals || 0)} | ${Number(x.copies || 0)}${x.conditionNote ? ' | ' + x.conditionNote.trim() : ''}`;
        }).join('\n');

    const cleanStepsMeta = stepsState
      .map((s) => ({ content: String(s.content || '').trim() }))
      .filter((s) => s.content);
    const stepsText = cleanStepsMeta
      .map((s) => s.content.replace(/\s*\r?\n\s*/g, ' ; ').slice(0, 990))
      .join('\n');

      const feesLines = [];
      for (const m of methodsState) {
        const chLabel = CHANNELS.find((c) => c.value === m.channel)?.label || m.channel;
        if (m.feeStatus === 'free') feesLines.push(`Phí (${chLabel}): miễn phí`);
        else if (m.feeAmount && m.feeStatus !== 'unknown') feesLines.push(`Phí (${chLabel}) | ${m.feeAmount}`);
        if (m.levyStatus === 'free') feesLines.push(`Lệ phí (${chLabel}): miễn lệ phí`);
        else if (m.levyAmount && m.levyStatus !== 'unknown') feesLines.push(`Lệ phí (${chLabel}) | ${m.levyAmount}`);
      }

      const firstMethod = methodsState[0] || {};
      const structuredMeta = {
        decisionNumber: fDecision.value.trim(),
        procedureType: fProcType.value,
        keywords: fKeywords.value.trim(),
        targetAudiences: Array.from(selectedAudiences),
        otherTargetAudience: selectedAudiences.has('Khác') ? fOtherAudience.value.trim() : '',
        implementationLevels: Array.from(selectedLevels),
        otherImplementationLevel: selectedLevels.has('Khác') ? fOtherLevel.value.trim() : '',
        executingOrgName: fExecutingOrg.value.trim(),
        competentOrgName: fCompetentOrg.value.trim(),
        receivingAddress: fReceivingAddr.value.trim(),
        delegatedOrgName: fDelegatedOrg.value.trim(),
        coordinatingOrgName: fCoordinatingOrg.value.trim(),
        eligibilityStatus: fEligStatus.value,
        group3Notes: fGroup3Notes.value.trim(),
        presentNotes: fPresentNotes.value.trim(),
        noDocumentsRequired: cbNoDocs.checked,
        documentsMeta: docsState.filter((x) => (x.name || '').trim()),
        presentDocuments: presentDocsState.filter((x) => (x.name || '').trim()),
        stepsMeta: cleanStepsMeta,
        submissionMethods: methodsState,
        results: resultsState.filter((x) => (x.name || '').trim()),
        basisArticles: nextBasisArticles,
        basisItemsMeta: sortBasisByNumber(
          basisState
            .filter((b) => String(b.documentNumber || '').trim() || String(b.title || '').trim())
            .map((b) => ({
              legalDocumentId: b.legalDocumentId ? String(b.legalDocumentId) : '',
              documentNumber: String(b.documentNumber || '').trim(),
              title: String(b.title || '').trim(),
              basisRole: b.basisRole === 'supporting' ? 'supporting' : 'primary',
              clause: String(b.clause || '').trim(),
              sourceUrl: String(b.sourceUrl || '').trim(),
              isManual: Boolean(b.isManual),
            })),
        ),
        relatedProcedures: relatedState,
        sourceTitle: fSrcTitle.value.trim(),
        sourceUrl: fSrcUrl.value.trim(),
        sourceVerifiedAt: fSrcDate.value || '',
      };

      return {
        domainCode: 'ADMIN',
        title: fTitle.value,
        categoryId: fCat.value,
        summary: fSummary.value,
        bodyMarkdown: fBody.value,
        effectiveFrom: fEffFrom.value,
        effectiveTo: fEffTo.value,
        procedureCode: fProcCode.value.trim(),
        processingTime: firstMethod.processingTime || d.procedure?.processingTime || '',
        eligibilityNote: fEligStatus.value === 'has_requirements' ? fEligNote.value.trim() : (fEligStatus.value === 'none' ? 'Không có yêu cầu, điều kiện' : 'Chưa có thông tin'),
        resultDescription: resultsState.map((r) => r.name.trim()).filter(Boolean).join('; '),
        scopeKind: fScope.value,
        adminUnitId: fScope.value === 'unit' ? fUnit.value : '',
        officeOrganizationId: fReceivingOrg.value,
        submissionChannel: firstMethod.channel || 'truc_tiep',
        officeInstructions: firstMethod.instructions || '',
        steps: stepsText,
        requirements: cbNoDocs.checked ? '' : requirementsText,
        fees: feesLines.join('\n'),
        basisItems,
        structuredMeta,
      };
    };

    const getRefs = () => ({ fTitle, fSummary, fBody, fEffFrom, fEffTo });

    return { root, collect, getRefs };
  }

  window.GdsProcedureEditor = { build };
})();
