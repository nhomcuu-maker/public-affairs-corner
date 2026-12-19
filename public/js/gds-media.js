/* Goc Dan Sinh — Shared media library & smart image resolver (DOM-safe, XSS-safe). */
(() => {
  'use strict';

  const PLACEHOLDER = './assets/media/placeholder-default.jpg';

  const DOMAIN_DEFAULTS = Object.freeze({
    LEGAL: {
      src: './assets/media/domain-legal.jpg',
      alt: 'Minh họa chuyên mục Pháp luật và quyền lợi',
      label: 'Pháp luật & quyền lợi',
    },
    ADMIN: {
      src: './assets/media/domain-admin.jpg',
      alt: 'Minh họa chuyên mục Thủ tục hành chính',
      label: 'Thủ tục hành chính',
    },
    SCAM: {
      src: './assets/media/domain-scam.jpg',
      alt: 'Minh họa chuyên mục Cảnh báo lừa đảo',
      label: 'Cảnh báo lừa đảo',
    },
  });

  // Curated local assets (matches public/assets/media/manifest.json).
  // Order matters only when keyword scores tie.
  const LIBRARY = [
    // SCAM topics
    {
      id: 'scam-gia-danh',
      src: './assets/media/scam-gia-danh.svg',
      domain: 'SCAM',
      category: 'impersonation',
      alt: 'Minh họa cảnh báo giả danh cơ quan chức năng',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['gia danh', 'mao danh', 'co quan', 'cong an', 'vien kiem sat', 'toa an', 'impersonation', 'bhxh gia', 'public-services'],
    },
    {
      id: 'scam-otp',
      src: './assets/media/scam-otp.svg',
      domain: 'SCAM',
      category: 'otp',
      alt: 'Minh họa bảo vệ mã OTP và tài khoản cá nhân',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['danh cap ma otp', 'ma otp', 'otp', 'ma xac thuc', 'mat khau', 'chiem quyen', 'ung dung doc hai', 'malware', 'ao hoa', 'kiem soat tu xa'],
    },
    {
      id: 'scam-chuyen-khoan',
      src: './assets/media/scam-chuyen-khoan.svg',
      domain: 'SCAM',
      category: 'banking',
      alt: 'Minh họa cảnh báo lừa đảo chuyển khoản và tài chính',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['chuyen khoan', 'chuyen tien', 'ngan hang', 'vi dien tu', 'banking', 'dau tu', 'chung khoan', 'investments', 'vay tien', 'ma qr'],
    },
    {
      id: 'scam-dien-thoai',
      src: './assets/media/scam-dien-thoai.svg',
      domain: 'SCAM',
      category: 'phone',
      alt: 'Minh họa cảnh báo lừa đảo qua cuộc gọi điện thoại',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['cuoc goi', 'dien thoai', 'so la', 'voip', 'de doa', 'shipper', 'giao hang', 'buu kien', 'parcel'],
    },
    {
      id: 'scam-link-gia',
      src: './assets/media/scam-link-gia.svg',
      domain: 'SCAM',
      category: 'phishing',
      alt: 'Minh họa nhận diện tin nhắn chứa đường dẫn giả mạo',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['phishing', 'link gia', 'duong dan', 'lien ket gia', 'website gia', 'tin nhan', 'sms', 'phat nguoi', 'gia mao dich vu cong'],
    },
    {
      id: 'scam-tuyen-dung',
      src: './assets/media/scam-tuyen-dung.svg',
      domain: 'SCAM',
      category: 'jobs',
      alt: 'Minh họa cảnh báo lừa đảo tuyển dụng và việc làm online',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['tuyen dung', 'viec nhe luong cao', 'cong tac vien', 'lam nhiem vu', 'jobs', 'tuyen sinh', 'mua ban', 'don hang gia', 'shopping'],
    },
    {
      id: 'scam-mang-xa-hoi',
      src: './assets/media/scam-mang-xa-hoi.svg',
      domain: 'SCAM',
      category: 'social',
      alt: 'Minh họa cảnh báo tài khoản giả mạo trên mạng xã hội',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['mang xa hoi', 'facebook', 'zalo', 'telegram', 'social', 'tinh cam', 'ket ban', 'romance', 'trung thuong', 'qua tang', 'prizes'],
    },

    // ADMIN topics
    {
      id: 'admin-ho-chieu',
      src: './assets/media/admin-ho-chieu.svg',
      domain: 'ADMIN',
      category: 'passport',
      alt: 'Minh họa thủ tục hộ chiếu và xuất nhập cảnh',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['ho chieu', 'passport', 'xuat canh', 'nhap canh', 'xuat nhap canh', 'thi thuc', 'visa', 'giay thong hanh', '23/2023', '49/2019'],
    },
    {
      id: 'admin-cccd-vneid',
      src: './assets/media/admin-cccd-vneid.svg',
      domain: 'ADMIN',
      category: 'digital-id',
      alt: 'Minh họa căn cước, định danh điện tử và công dân số',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['can cuoc', 'cccd', 'vneid', 'dinh danh dien tu', 'cong dan so', '66.22/2026', 'dinh danh va cong dan so', 'giay to tuy than', 'so dinh danh'],
    },
    {
      id: 'admin-khai-sinh',
      src: './assets/media/admin-khai-sinh.svg',
      domain: 'ADMIN',
      category: 'birth',
      alt: 'Minh họa thủ tục đăng ký khai sinh và chăm sóc trẻ nhỏ',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['khai sinh', 'co con nho', 'tre em duoi 6 tuoi', 'tre em', 'so sinh'],
    },
    {
      id: 'admin-ket-hon',
      src: './assets/media/admin-ket-hon.svg',
      domain: 'ADMIN',
      category: 'marriage',
      alt: 'Minh họa thủ tục đăng ký kết hôn',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['dang ky ket hon', 'ket hon', 'xac nhan tinh trang hon nhan', 'doc than'],
    },
    {
      id: 'admin-cu-tru',
      src: './assets/media/admin-cu-tru.svg',
      domain: 'ADMIN',
      category: 'residence',
      alt: 'Minh họa thủ tục đăng ký cư trú, thường trú và tạm trú',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['cu tru', 'tam tru', 'thuong tru', 'luu tru', 'tam vang', 'nha tro', 'ho khau', 'cu tru va giay to'],
    },
    {
      id: 'admin-bao-hiem',
      src: './assets/media/admin-bao-hiem.svg',
      domain: 'ADMIN',
      category: 'insurance-proc',
      alt: 'Minh họa giải quyết thủ tục và hồ sơ bảo hiểm',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['thu tuc bao hiem', 'giai quyet huong', 'ho so bao hiem', 'so bhxh', 'the bhyt', 'che do bao hiem', 'huu tri'],
    },
    {
      id: 'admin-giao-thong',
      src: './assets/media/admin-giao-thong.jpg',
      domain: 'ADMIN',
      category: 'traffic',
      alt: 'Minh họa giao thông đô thị, phương tiện và người lái xe',
      credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
      keywords: ['giao thong', 'phuong tien', 'nguoi lai', 'bang lai', 'giay phep lai xe', 'hang hai', 'cang bien', 'thuyen vien', 'duong bo', 'duong thuy'],
    },
    {
      id: 'admin-giao-duc',
      src: './assets/media/admin-giao-duc.svg',
      domain: 'ADMIN',
      category: 'education',
      alt: 'Minh họa giáo dục, đào tạo và hồ sơ học tập',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['hoc tap', 'giao duc', 'dao tao', 'van bang', 'chung chi', 'truong hoc', 'sinh vien'],
    },
    {
      id: 'admin-dich-vu-cong',
      src: './assets/media/admin-dich-vu-cong.svg',
      domain: 'ADMIN',
      category: 'online-services',
      alt: 'Minh họa dịch vụ công trực tuyến và nộp hồ sơ online',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['dich vu cong', 'truc tuyen', 'nop ho so', 'dvc', 'khieu kien', 'qua doi', 'tu vong', 'khai tu', 'dien luc', 'cong thong tin'],
    },

    // LEGAL topics
    {
      id: 'legal-bhtn',
      src: './assets/media/legal-bhtn.svg',
      domain: 'LEGAL',
      category: 'bhtn',
      alt: 'Minh họa bảo hiểm thất nghiệp và hỗ trợ tìm việc làm',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['bhtn', 'bao hiem that nghiep', 'tro cap that nghiep', 'that nghiep', 'nghi viec', 'viec lam so 74', 'luat viec lam', '74/2025'],
    },
    {
      id: 'legal-bhxh',
      src: './assets/media/legal-bhxh.svg',
      domain: 'LEGAL',
      category: 'bhxh',
      alt: 'Minh họa bảo hiểm xã hội và an sinh dài hạn',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['bhxh', 'bao hiem xa hoi', 'luong huu', 'thai san', 'tuat', 'om dau', 'an sinh'],
    },
    {
      id: 'legal-bhyt',
      src: './assets/media/legal-bhyt.svg',
      domain: 'LEGAL',
      category: 'bhyt',
      alt: 'Minh họa bảo hiểm y tế và chăm sóc sức khỏe',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['bhyt', 'bao hiem y te', 'y te', 'suc khoe', 'kham chua benh', 'benh vien'],
    },
    {
      id: 'legal-lao-dong',
      src: './assets/media/legal-lao-dong.svg',
      domain: 'LEGAL',
      category: 'labor',
      alt: 'Minh họa quyền lợi lao động, hợp đồng và việc làm',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['bo luat lao dong', 'lao dong', 'viec lam', 'hop dong lao dong', 'tien luong', 'lam them', 'nghi phep', 'vien chuc', 'tieu chuan chuc danh', 'xep luong'],
    },
    {
      id: 'legal-dat-dai',
      src: './assets/media/legal-dat-dai.svg',
      domain: 'LEGAL',
      category: 'land',
      alt: 'Minh họa pháp luật đất đai, nhà ở và bất động sản',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['dat dai', 'nha o', 'bat dong san', 'xay dung', 'chung cu', 'quy hoach', 'quyen su dung dat', 'thu hoi dat', 'den bu', '102/2024', '31/2024'],
    },
    {
      id: 'legal-thue-phi',
      src: './assets/media/legal-thue-phi.svg',
      domain: 'LEGAL',
      category: 'tax-fee',
      alt: 'Minh họa tài chính, thuế, phí và lệ phí',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['thue', 'phi', 'le phi', 'mien giam', 'tai chinh', 'ke toan', 'tt-btc', '117/2026', 'ngan sach', 'hoa don'],
    },
    {
      id: 'legal-hon-nhan',
      src: './assets/media/legal-hon-nhan.svg',
      domain: 'LEGAL',
      category: 'family',
      alt: 'Minh họa luật hôn nhân và gia đình',
      credit: 'Thư viện minh họa Góc Dân Sinh',
      keywords: ['hon nhan', 'gia dinh', 'ly hon', 'quyen nuoi con', 'cap duong', 'tai san chung', 'vo chong'],
    },
    {
      id: 'legal-an-ninh',
      src: './assets/media/legal-an-ninh.jpg',
      domain: 'LEGAL',
      category: 'security',
      alt: 'Minh họa an ninh, trật tự và đời sống cộng đồng an toàn tại Việt Nam',
      credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
      keywords: ['an ninh', 'trat tu', '118/2025', 'to tung hinh su', 'hinh su', 'phong chay', 'quoc phong'],
    },
  ];

  // Include core domain photos in the browsable admin picker too.
  const PICKER_ASSETS = [
    { id: 'domain-legal', src: DOMAIN_DEFAULTS.LEGAL.src, domain: 'LEGAL', category: 'Pháp luật & quyền lợi', alt: DOMAIN_DEFAULTS.LEGAL.alt, credit: 'Ảnh minh họa biên tập — Góc Dân Sinh', kind: 'photo' },
    { id: 'domain-admin', src: DOMAIN_DEFAULTS.ADMIN.src, domain: 'ADMIN', category: 'Thủ tục hành chính', alt: DOMAIN_DEFAULTS.ADMIN.alt, credit: 'Ảnh minh họa biên tập — Góc Dân Sinh', kind: 'photo' },
    { id: 'domain-scam', src: DOMAIN_DEFAULTS.SCAM.src, domain: 'SCAM', category: 'Cảnh báo lừa đảo', alt: DOMAIN_DEFAULTS.SCAM.alt, credit: 'Ảnh minh họa biên tập — Góc Dân Sinh', kind: 'photo' },
    ...LIBRARY.map((a) => ({
      id: a.id,
      src: a.src,
      domain: a.domain,
      category: a.category,
      alt: a.alt,
      credit: a.credit,
      kind: a.src.endsWith('.jpg') ? 'photo' : 'svg',
    })),
    { id: 'placeholder-default', src: PLACEHOLDER, domain: 'ALL', category: 'Mặc định hệ thống', alt: 'Ảnh mặc định Góc Dân Sinh', credit: 'Tài sản thương hiệu Góc Dân Sinh', kind: 'illustration' },
  ];

  const CATEGORY_DEFAULTS = Object.freeze({
    // Scam categories (scam-official-references.json & public UI)
    impersonation: 'scam-gia-danh',
    banking: 'scam-chuyen-khoan',
    phishing: 'scam-link-gia',
    'public-services': 'scam-link-gia',
    jobs: 'scam-tuyen-dung',
    investments: 'scam-chuyen-khoan',
    social: 'scam-mang-xa-hoi',
    shopping: 'scam-tuyen-dung',
    parcel: 'scam-dien-thoai',
    romance: 'scam-mang-xa-hoi',
    prizes: 'scam-mang-xa-hoi',
    malware: 'scam-otp',
    // Admin topic strings
    'co con nho': 'admin-khai-sinh',
    'hoc tap': 'admin-giao-duc',
    'viec lam': 'legal-lao-dong',
    'cu tru va giay to tuy than': 'admin-cu-tru',
    'hon nhan va gia dinh': 'admin-ket-hon',
    'dien luc, nha o, dat dai': 'legal-dat-dai',
    'suc khoe va y te': 'legal-bhyt',
    'phuong tien va nguoi lai': 'admin-giao-thong',
    'huu tri': 'legal-bhxh',
    'nguoi than qua doi': 'admin-dich-vu-cong',
    'giai quyet khieu kien': 'admin-dich-vu-cong',
    // Legal topic strings
    'an ninh va trat tu': 'legal-an-ninh',
    'cu tru, ho tich va giay to': 'admin-ho-chieu',
    'viec lam va tro cap that nghiep': 'legal-bhtn',
    'dinh danh va cong dan so': 'admin-cccd-vneid',
    'tai chinh, thue va phi': 'legal-thue-phi',
    'lao dong, viec lam va an sinh': 'legal-lao-dong',
    'nha o, dat dai va xay dung': 'legal-dat-dai',
    'giao duc va dao tao': 'admin-giao-duc',
    'giao thong va phuong tien': 'admin-giao-thong',
  });

  function norm(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isSafeImageUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return false;
    if (/^\.\/assets\/media\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|avif|svg)$/i.test(raw)) return true;
    if (/^\/assets\/media\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|avif|svg)$/i.test(raw)) return true;
    if (/^\/api\/media\/file\/[1-9]\d{0,14}$/.test(raw)) return true;
    if (/^\/media\/[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp|avif)$/i.test(raw)) return true;
    try {
      const parsed = new URL(raw, location.origin);
      return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }

  function byId(id) {
    return LIBRARY.find((x) => x.id === id) || null;
  }

  function detectDomain(item) {
    const d = String(item?.domain || item?.domainCode || '').trim().toUpperCase();
    if (d === 'LEGAL' || d === 'ADMIN' || d === 'SCAM') return d;
    const text = norm([item?.topic, item?.category, item?.title].join(' '));
    if (/lua dao|phishing|otp|gia danh|mao danh|scam/.test(text)) return 'SCAM';
    if (/thu tuc|dang ky|cap doi|cap lai|dich vu cong|ho chieu|vneid/.test(text)) return 'ADMIN';
    if (/luat|nghi dinh|thong tu|quyen loi|bao hiem|thue/.test(text)) return 'LEGAL';
    return '';
  }

  function rankCandidates(item, usedSet) {
    const domain = detectDomain(item);
    const titleNorm = norm(item?.title || '');
    const codeNorm = norm(item?.documentCode || item?.businessCode || '');
    const topicNorm = norm(item?.topic || item?.category || item?.primaryCategoryName || item?.primaryCategoryCode || '');
    const descNorm = norm(item?.summary || item?.description || '');
    const combined = [titleNorm, codeNorm, topicNorm, descNorm].filter(Boolean).join(' ');

    const scored = [];
    for (const asset of LIBRARY) {
      let score = 0;
      for (const kw of asset.keywords) {
        const k = norm(kw);
        if (!k) continue;
        if (codeNorm && codeNorm.includes(k)) score += 90;
        if (titleNorm.includes(k)) score += 45 + Math.min(k.length, 20);
        if (topicNorm && topicNorm.includes(k)) score += 28;
        if (descNorm && descNorm.includes(k)) score += 8;
        if (!score && combined.includes(k)) score += 6;
      }
      if (domain && asset.domain === domain && score > 0) {
        score += 12;
      }
      if (score > 0) {
        // Penalize already-used images on the same grid so siblings stay visually distinct.
        const adjusted = usedSet && usedSet.has(asset.src) ? score - 60 : score;
        scored.push({ asset, score, adjusted });
      }
    }

    scored.sort((a, b) => b.adjusted - a.adjusted || b.score - a.score);
    return scored;
  }

  /**
   * 5-tier image resolution:
   * 1) Admin-assigned image on the item (thumbnailUrl / coverImageUrl / media.thumbnailUrl)
   * 2) Best keyword/topic match (prefers unused image within the same section)
   * 3) Sub-category default mapping
   * 4) Domain default (LEGAL / ADMIN / SCAM)
   * 5) System placeholder
   */
  function resolve(item, opts = {}) {
    const used = opts.usedSet || null;
    const itemTitle = String(item?.title || item?.documentCode || 'Tài liệu Góc Dân Sinh').trim();

    // Tier 1: Explicit admin-assigned thumbnail
    const adminUrl = String(
      item?.thumbnailUrl ||
      item?.coverImageUrl ||
      item?.media?.thumbnailUrl ||
      ''
    ).trim();
    if (adminUrl && isSafeImageUrl(adminUrl)) {
      const resolved = {
        src: adminUrl,
        alt: String(item?.thumbnailAlt || item?.media?.altText || itemTitle),
        caption: String(item?.thumbnailCaption || item?.media?.caption || ''),
        credit: String(item?.thumbnailCredit || item?.media?.sourceCredit || 'Ảnh quản trị viên thiết lập'),
        isIllustration: item?.media?.isCoverDocument !== true,
        tier: 'admin',
        domain: detectDomain(item) || 'ALL',
      };
      if (used) used.add(resolved.src);
      return resolved;
    }

    // Tier 2: Keyword / title / documentCode match
    const ranked = rankCandidates(item, used);
    if (ranked.length > 0 && ranked[0].score >= 18) {
      const pick = ranked[0].asset;
      // Avoid repeating if another strong alternative exists
      const chosen = (used && used.has(pick.src) && ranked.find((r) => r.score >= 14 && !used.has(r.asset.src))?.asset) || pick;
      if (used) used.add(chosen.src);
      return {
        src: chosen.src,
        alt: chosen.alt || ('Minh họa: ' + itemTitle),
        caption: '',
        credit: chosen.credit,
        isIllustration: true,
        tier: 'keyword',
        domain: chosen.domain,
      };
    }

    // Tier 3: Sub-category default
    const catKey = norm(item?.category || item?.primaryCategoryCode || item?.topic || '');
    if (catKey && Object.prototype.hasOwnProperty.call(CATEGORY_DEFAULTS, catKey)) {
      const asset = byId(CATEGORY_DEFAULTS[catKey]);
      if (asset && (!used || !used.has(asset.src))) {
        if (used) used.add(asset.src);
        return {
          src: asset.src,
          alt: asset.alt,
          caption: '',
          credit: asset.credit,
          isIllustration: true,
          tier: 'category',
          domain: asset.domain,
        };
      }
    }

    // Tier 4: Domain default (LEGAL / ADMIN / SCAM)
    const domain = detectDomain(item);
    if (domain && DOMAIN_DEFAULTS[domain]) {
      const def = DOMAIN_DEFAULTS[domain];
      if (!used || !used.has(def.src)) {
        if (used) used.add(def.src);
        return {
          src: def.src,
          alt: def.alt,
          caption: '',
          credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
          isIllustration: true,
          tier: 'domain',
          domain,
        };
      }
      // If domain default already used in same grid, pick an unused illustration in same domain
      const altDomainAsset = LIBRARY.find((a) => a.domain === domain && !used.has(a.src));
      if (altDomainAsset) {
        used.add(altDomainAsset.src);
        return {
          src: altDomainAsset.src,
          alt: altDomainAsset.alt,
          caption: '',
          credit: altDomainAsset.credit,
          isIllustration: true,
          tier: 'domain-varied',
          domain,
        };
      }
      return {
        src: def.src,
        alt: def.alt,
        caption: '',
        credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
        isIllustration: true,
        tier: 'domain',
        domain,
      };
    }

    // Tier 5: System placeholder
    if (used) used.add(PLACEHOLDER);
    return {
      src: PLACEHOLDER,
      alt: 'Minh họa mặc định của cổng thông tin Góc Dân Sinh',
      caption: '',
      credit: 'Tài sản thương hiệu Góc Dân Sinh',
      isIllustration: true,
      tier: 'placeholder',
      domain: 'ALL',
    };
  }

  function createMediaFigure(media, opts = {}) {
    const figure = document.createElement('figure');
    figure.className = 'gds-media-frame' + (opts.className ? ' ' + opts.className : '');

    const img = document.createElement('img');
    img.className = 'gds-media-img';
    img.src = media?.src || PLACEHOLDER;
    img.alt = media?.alt || 'Hình ảnh minh họa Góc Dân Sinh';
    img.width = 960;
    img.height = 540;
    img.decoding = 'async';
    img.loading = opts.eager ? 'eager' : 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      if (img.dataset.fallbackApplied === '1') return;
      img.dataset.fallbackApplied = '1';
      img.src = PLACEHOLDER;
      img.alt = 'Ảnh minh họa mặc định Góc Dân Sinh';
    });

    figure.appendChild(img);

    if (typeof opts.badgeText === 'string' && opts.badgeText) {
      const badge = document.createElement('span');
      badge.className = 'gds-media-badge' + (media?.isIllustration === false ? ' is-original' : '');
      badge.textContent = opts.badgeText;
      figure.appendChild(badge);
    } else if (opts.badgeText !== false && media?.isIllustration === false) {
      const badge = document.createElement('span');
      badge.className = 'gds-media-badge is-original';
      badge.textContent = 'Ảnh tài liệu';
      figure.appendChild(badge);
    }

    return figure;
  }

  function enhanceStaticCards() {
    // Decorate topic cards on phap-luat-quyen-loi.html, thu-tuc-hanh-chinh.html, canh-bao-lua-dao.html
    // without breaking existing click/keyboard handlers.
    const legalStrip = document.getElementById('legalTopicGallery');
    if (legalStrip && !legalStrip.dataset.hydrated) {
      legalStrip.dataset.hydrated = '1';
      const topics = [
        { title: 'Bảo hiểm xã hội', query: 'bảo hiểm xã hội', src: './assets/media/legal-bhxh.svg', alt: 'Minh họa bảo hiểm xã hội', desc: 'Hưu trí, thai sản, ốm đau và quyền lợi đóng hưởng.' },
        { title: 'Bảo hiểm thất nghiệp', query: 'thất nghiệp', src: './assets/media/legal-bhtn.svg', alt: 'Minh họa bảo hiểm thất nghiệp', desc: 'Điều kiện hưởng trợ cấp, thời hạn nộp hồ sơ.' },
        { title: 'Bảo hiểm y tế', query: 'bảo hiểm y tế', src: './assets/media/legal-bhyt.svg', alt: 'Minh họa bảo hiểm y tế', desc: 'Mức hưởng khám chữa bệnh và thẻ BHYT.' },
        { title: 'Lao động & việc làm', query: 'lao động', src: './assets/media/legal-lao-dong.svg', alt: 'Minh họa lao động và việc làm', desc: 'Hợp đồng lao động, tiền lương và giờ làm.' },
        { title: 'Đất đai & nhà ở', query: 'đất đai', src: './assets/media/legal-dat-dai.svg', alt: 'Minh họa đất đai và nhà ở', desc: 'Quyền sử dụng đất, nhà ở và bồi thường.' },
        { title: 'Thuế, phí & lệ phí', query: 'phí và lệ phí', src: './assets/media/legal-thue-phi.svg', alt: 'Minh họa thuế, phí và lệ phí', desc: 'Chính sách miễn giảm phí, lệ phí công dân số.' },
        { title: 'Hôn nhân & gia đình', query: 'hôn nhân', src: './assets/media/legal-hon-nhan.svg', alt: 'Minh họa hôn nhân và gia đình', desc: 'Quyền vợ chồng, con cái và tài sản chung.' },
      ];
      renderTopicStrip(legalStrip, topics, (t) => {
        const input = document.getElementById('legalSearch');
        const libInput = document.getElementById('gds-lib-search');
        if (input) input.value = t.query;
        if (libInput) {
          libInput.value = t.query;
          libInput.dispatchEvent(new Event('input', { bubbles: true }));
          libInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (typeof window.handleLegalSearch === 'function') {
          window.handleLegalSearch();
        }
      });
    }

    const adminStrip = document.getElementById('adminTopicGallery');
    if (adminStrip && !adminStrip.dataset.hydrated) {
      adminStrip.dataset.hydrated = '1';
      const topics = [
        { title: 'Căn cước & định danh điện tử', query: 'căn cước', src: './assets/media/admin-cccd-vneid.svg', alt: 'Minh họa căn cước và định danh điện tử', desc: 'Cấp, đổi thẻ căn cước và tài khoản VNeID.' },
        { title: 'Hộ chiếu & xuất nhập cảnh', query: 'hộ chiếu', src: './assets/media/admin-ho-chieu.svg', alt: 'Minh họa hộ chiếu và xuất nhập cảnh', desc: 'Cấp hộ chiếu phổ thông, giấy thông hành.' },
        { title: 'Đăng ký khai sinh', query: 'khai sinh', src: './assets/media/admin-khai-sinh.svg', alt: 'Minh họa đăng ký khai sinh', desc: 'Liên thông khai sinh, thường trú, BHYT trẻ nhỏ.' },
        { title: 'Đăng ký kết hôn', query: 'kết hôn', src: './assets/media/admin-ket-hon.svg', alt: 'Minh họa đăng ký kết hôn', desc: 'Hồ sơ và trình tự đăng ký kết hôn.' },
        { title: 'Đăng ký cư trú', query: 'cư trú', src: './assets/media/admin-cu-tru.svg', alt: 'Minh họa đăng ký cư trú', desc: 'Thường trú, tạm trú, khai báo tạm vắng.' },
        { title: 'Thủ tục bảo hiểm', query: 'thất nghiệp', src: './assets/media/admin-bao-hiem.svg', alt: 'Minh họa thủ tục bảo hiểm', desc: 'Hồ sơ trợ cấp, chế độ bảo hiểm xã hội.' },
        { title: 'Dịch vụ công trực tuyến', query: 'dịch vụ công', src: './assets/media/admin-dich-vu-cong.svg', alt: 'Minh họa dịch vụ công trực tuyến', desc: 'Nộp hồ sơ trực tuyến và theo dõi kết quả.' },
      ];
      renderTopicStrip(adminStrip, topics, (t) => {
        const input = document.getElementById('procedureSearch');
        const libInput = document.getElementById('gds-lib-search');
        if (input) input.value = t.query;
        if (libInput) {
          libInput.value = t.query;
          libInput.dispatchEvent(new Event('input', { bubbles: true }));
          libInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (typeof window.handleProcedureSearch === 'function') {
          window.handleProcedureSearch();
        }
      });
    }

    const scamStrip = document.getElementById('scamTopicGallery');
    if (scamStrip && !scamStrip.dataset.hydrated) {
      scamStrip.dataset.hydrated = '1';
      const topics = [
        { title: 'Giả danh cơ quan chức năng', category: 'impersonation', src: './assets/media/scam-gia-danh.svg', alt: 'Minh họa cảnh báo giả danh cơ quan chức năng', desc: 'Không tin danh tính chỉ qua cuộc gọi tự xưng.' },
        { title: 'Lừa đảo chuyển khoản', category: 'banking', src: './assets/media/scam-chuyen-khoan.svg', alt: 'Minh họa cảnh báo lừa đảo chuyển khoản', desc: 'Dừng lại, xác minh kênh chính thức trước khi chuyển.' },
        { title: 'Đánh cắp mã OTP', category: 'malware', src: './assets/media/scam-otp.svg', alt: 'Minh họa bảo vệ mã OTP', desc: 'Tuyệt đối không cung cấp mã OTP cho người lạ.' },
        { title: 'Lừa đảo qua điện thoại', category: 'parcel', src: './assets/media/scam-dien-thoai.svg', alt: 'Minh họa cảnh báo lừa đảo qua điện thoại', desc: 'Cảnh giác cuộc gọi đe dọa hoặc giả giao hàng.' },
        { title: 'Tin nhắn đường dẫn giả mạo', category: 'phishing', src: './assets/media/scam-link-gia.svg', alt: 'Minh họa cảnh báo đường dẫn giả mạo', desc: 'Không bấm vào link lạ gửi qua SMS hoặc ứng dụng.' },
        { title: 'Lừa đảo tuyển dụng', category: 'jobs', src: './assets/media/scam-tuyen-dung.svg', alt: 'Minh họa cảnh báo lừa đảo tuyển dụng', desc: 'Không nộp tiền giữ chỗ hay làm nhiệm vụ online.' },
        { title: 'Lừa đảo trên mạng xã hội', category: 'social', src: './assets/media/scam-mang-xa-hoi.svg', alt: 'Minh họa cảnh báo lừa đảo mạng xã hội', desc: 'Xác thực qua số điện thoại cũ trước khi giúp đỡ.' },
      ];
      renderTopicStrip(scamStrip, topics, (t) => {
        const btn = document.querySelector(`[data-scam-category="${t.category}"]`);
        if (btn) {
          if (btn.hidden) {
            const toggle = document.getElementById('scamCategoryToggle');
            if (toggle) toggle.click();
          }
          btn.click();
        }
      });
    }
  }

  function renderTopicStrip(container, topics, onSelect) {
    container.replaceChildren();
    container.classList.add('gds-topic-media-grid');
    topics.forEach((topic) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'gds-topic-media-card';
      card.setAttribute('aria-label', topic.title + ' — ' + topic.desc);

      const frame = createMediaFigure(
        { src: topic.src, alt: topic.alt, isIllustration: true },
        { badgeText: false }
      );

      const body = document.createElement('div');
      body.className = 'gds-topic-media-body';

      const heading = document.createElement('strong');
      heading.textContent = topic.title;

      const desc = document.createElement('span');
      desc.textContent = topic.desc;

      body.append(heading, desc);
      card.append(frame, body);
      card.addEventListener('click', () => onSelect(topic));
      container.appendChild(card);
    });
  }

  window.GDSMedia = {
    PLACEHOLDER,
    DOMAIN_DEFAULTS,
    LIBRARY,
    PICKER_ASSETS,
    isSafeImageUrl,
    detectDomain,
    resolve,
    createMediaFigure,
    enhanceStaticCards,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceStaticCards);
  } else {
    enhanceStaticCards();
  }
})();
