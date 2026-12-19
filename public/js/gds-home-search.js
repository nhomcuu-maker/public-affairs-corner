(() => {
  'use strict';

  const searchInput = document.getElementById('searchInput');
  const main = document.querySelector('.main-container');

  if (!searchInput || !main) return;

  const normalize = value => String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase();

  const create = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  let catalogPromise;

  function loadCatalog() {
    if (!catalogPromise) {
      catalogPromise = Promise.all([
        fetch('./library-catalog.json', { cache: 'no-store' })
          .then(r => r.ok ? r.json() : null),
        fetch('./curated-official-catalog.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null),
        fetch('./official-reference-catalog.json', { cache: 'no-store' })
          .then(r => r.ok ? r.json() : null)
      ]).then(([local, curated, official]) => [
        ...(local?.items || []),
        ...(curated?.items || []),
        ...(official?.items || [])
      ]);
    }
    return catalogPromise;
  }

  const ABBREV = [
    ['bhyt', 'bao hiem y te'],
    ['bhxh', 'bao hiem xa hoi'],
    ['bhtn', 'bao hiem that nghiep'],
    ['cccd', 'can cuoc cong dan'],
    ['cmnd', 'chung minh nhan dan'],
    ['vneid', 'dinh danh dien tu'],
  ];

  function expandQuery(raw) {
    let q = normalize(raw);
    for (const [shortForm, fullForm] of ABBREV) {
      if (q === shortForm || q.split(/\s+/).includes(shortForm)) {
        q = q + ' ' + fullForm;
      } else if (q.includes(fullForm)) {
        q = q + ' ' + shortForm;
      }
    }
    return q.trim();
  }

  async function loadDbSearch(query) {
    try {
      const res = await fetch('/api/search?q=' + encodeURIComponent(query) + '&limit=8', { cache: 'no-store' });
      if (!res.ok) return [];
      const data = await res.json().catch(() => null);
      const list = [...(data?.results || []), ...(data?.related || [])];
      return list.map(r => {
        const page = r.domainCode === 'SCAM'
          ? './canh-bao-lua-dao.html?bai=' + encodeURIComponent(r.businessCode || '')
          : r.domainCode === 'ADMIN'
            ? './thu-tuc-hanh-chinh.html?q=' + encodeURIComponent(r.businessCode || r.title || '')
            : './phap-luat-quyen-loi.html?q=' + encodeURIComponent(r.businessCode || r.title || '');
        return {
          title: r.title,
          topic: r.domainCode === 'SCAM' ? 'Cảnh báo lừa đảo' : r.domainCode === 'ADMIN' ? 'Thủ tục hành chính' : 'Pháp luật & quyền lợi',
          description: r.summary || '',
          documentCode: r.businessCode || '',
          url: page,
          origin: 'published_db',
          domainCode: r.domainCode,
          _score: 500,
        };
      });
    } catch {
      return [];
    }
  }

  function safeUrl(value) {
    const url = String(value || '');

    if (/^\.\/(?:phap-luat-quyen-loi|thu-tuc-hanh-chinh|canh-bao-lua-dao)\.html\?/.test(url)) {
      return url;
    }

    if (/^\/library-files\/[A-Za-z0-9_-]+\.pdf$/.test(url)) {
      return url;
    }

    try {
      const parsed = new URL(url);
      if (
        parsed.protocol === 'https:' &&
        ['congbao.chinhphu.vn', 'chinhphu.vn'].includes(parsed.hostname) &&
        !parsed.port &&
        !parsed.username &&
        !parsed.password
      ) {
        return parsed.href;
      }
    } catch {}

    return null;
  }

  const section = create('section', 'gds-live');
  section.id = 'gds-home-official-results';
  section.hidden = true;

  const heading = create('h2', '', 'Văn bản pháp luật và nguồn tham khảo');
  const status = create('p', 'gds-status');
  const list = create('div', 'gds-list');
  const more = create('a', 'gds-dev-link', 'Xem toàn bộ kết quả trong thư viện ↗');

  section.append(
    heading,
    create(
      'p',
      'gds-muted',
      'Nguồn Công báo và PDF tham khảo. Chưa xác minh hiệu lực; cần đối chiếu bản gốc trước khi áp dụng.'
    ),
    status,
    list,
    more
  );

  main.prepend(section);

  let serial = 0;

  async function search() {
    const query = searchInput.value.trim();
    if (!query || query.length > 80) return;

    const current = ++serial;

    section.hidden = false;
    status.textContent = 'Đang tìm văn bản trong thư viện...';
    list.replaceChildren();

    more.href = '/thu-vien.html?q=' + encodeURIComponent(query);

    try {
      const [dbMatches, items] = await Promise.all([loadDbSearch(query), loadCatalog()]);
      if (current !== serial) return;

      const phrase = normalize(query);
      const expanded = expandQuery(query);
      const words = expanded.split(/\s+/).filter(Boolean);
      const unique = new Set();

      const catalogMatches = items
        .map(item => {
          const url = safeUrl(item.url);
          if (!url) return null;

          const title = normalize(item.title);
          const topic = normalize(item.topic);
          const description = normalize(item.description || item.excerpt || item.searchText);
          const code = normalize(item.documentCode);

          let score = 0;

          if (title.includes(phrase)) score += 100;
          if (title.includes('bo luat lao dong') && phrase === 'luat lao dong') score += 100;
          if (words.length && words.every(w => title.includes(w))) score += 60;
          if (topic.includes(phrase)) score += 30;
          if (description.includes(phrase)) score += 20;
          if (words.length && words.every(w => (title + ' ' + description).includes(w))) score += 15;
          if (code.includes(phrase)) score += 80;

          if (score === 0) return null;

          return { ...item, _score: score };
        })
        .filter(Boolean)
        .sort((a, b) => b._score - a._score);

      const matches = [...dbMatches, ...catalogMatches]
        .filter(item => {
          const key = item.documentCode
            ? normalize(item.documentCode)
            : safeUrl(item.url);

          if (unique.has(key)) return false;
          unique.add(key);
          return true;
        });
      status.textContent = `Tìm thấy ${matches.length} tài liệu & nội dung phù hợp.`;

      if (!matches.length) {
        list.append(create('p', 'gds-muted',
          'Không có văn bản phù hợp. Hãy thử từ khóa khác hoặc mở thư viện đầy đủ.'));
      }

      const usedMedia = new Set();
      matches.slice(0, 5).forEach(item => {
        const card = create('article', 'gds-item');

        const title = create('strong', '', item.title || 'Văn bản chưa có tên');
        card.append(title);
        if (window.GDSMedia) {
          card.append(window.GDSMedia.createMediaFigure(window.GDSMedia.resolve(item, { usedSet: usedMedia })));
        }
        const meta = create(
          'span',
          '',
          (item.topic || 'Chưa phân loại') +
          ' · ' +
          (item.origin === 'published_db'
            ? 'Nội dung đã công bố'
            : item.origin === 'official_rss'
              ? 'Nguồn Công báo'
              : 'Tài liệu tham khảo')
        );

        const link = create(
          'a',
          'gds-dev-link',
          item.origin === 'published_db'
            ? 'Xem bài viết đã công bố →'
            : item.origin === 'official_rss'
              ? 'Xem nguồn Công báo ↗'
              : 'Xem tài liệu ↗'
        );

        link.href = safeUrl(item.url);
        if (item.origin !== 'published_db') {
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.referrerPolicy = 'no-referrer';
        }

        card.append(meta, link);
        list.append(card);
      });

      section.scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (error) {
      if (current !== serial) return;
      status.textContent = 'Không tải được thư viện văn bản. Vui lòng thử lại.';
      console.warn('Library search failed:', error);
    }
  }

  // Lắng nghe thao tác tìm kiếm mà không thay đổi gds-live.js.
  const searchButton = searchInput.closest('.search-box')?.querySelector('button');

  window.handleSearch = search;

  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); search(); }
  });

})();

