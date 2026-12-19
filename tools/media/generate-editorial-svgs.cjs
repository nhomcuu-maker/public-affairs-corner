'use strict';
/**
 * Generate crisp, cohesive, multi-layered 16:9 editorial SVG illustrations for
 * Goc Dan Sinh's shared media library, plus manifest.json combining real
 * AI-generated photographs and curated SVG illustrations.
 *
 * Rules:
 * - Zero readable text, zero fake IDs/passports/official stamps/seals.
 * - Cohesive brand palette aligned with Goc Dan Sinh civic portal.
 * - Lightweight (< 6 KB per SVG), responsive 16:9 viewBox="0 0 960 540".
 */
const fs = require('node:fs');
const path = require('node:path');

const OUT_DIR = path.resolve(__dirname, '../../public/assets/media');
fs.mkdirSync(OUT_DIR, { recursive: true });

function wrap(bg1, bg2, accent, extraDefs, body, title) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540" role="img" aria-label="${title}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="72%" cy="30%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <filter id="softShadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#0f172a" flood-opacity="0.16"/>
    </filter>
    ${extraDefs || ''}
  </defs>
  <rect width="960" height="540" fill="url(#bg)"/>
  <rect width="960" height="540" fill="url(#glow)"/>
  <circle cx="88" cy="480" r="170" fill="#ffffff" fill-opacity="0.18"/>
  <circle cx="910" cy="70" r="130" fill="${accent}" fill-opacity="0.10"/>
  ${body}
</svg>
`;
}

// Reusable architectural / botanical / geometric subtle motifs
const waveBottom = (color, opacity = 0.25) =>
  `<path d="M0 445 C180 395, 360 495, 580 438 C760 390, 860 430, 960 410 L960 540 L0 540 Z" fill="${color}" fill-opacity="${opacity}"/>`;
const leafPair = (cx, cy, color) =>
  `<g transform="translate(${cx},${cy})"><path d="M0 0 C-18 -26, -10 -58, 0 -72 C10 -58, 18 -26, 0 0 Z" fill="${color}" opacity="0.85"/><path d="M0 -8 C22 -24, 48 -18, 58 -4 C42 8, 18 6, 0 -8 Z" fill="${color}" opacity="0.65"/></g>`;

const SVGS = [
  // ================= LEGAL (7) =================
  {
    file: 'legal-bhxh.svg',
    domain: 'LEGAL',
    category: 'Bảo hiểm xã hội',
    title: 'Minh họa an sinh và bảo hiểm xã hội',
    alt: 'Minh họa chế độ bảo hiểm xã hội và an sinh dài hạn',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['bhxh', 'bao hiem xa hoi', 'huu tri', 'luong huu', 'tuat', 'thai san', 'an sinh'],
    svg: () => wrap('#e8f2fc', '#d5e6f8', '#2563eb', '', `
      ${waveBottom('#93c5fd', 0.35)}
      ${waveBottom('#2563eb', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="260" y="130" width="440" height="270" rx="28" fill="#ffffff"/>
        <rect x="295" y="165" width="370" height="10" rx="5" fill="#e2e8f0"/>
      </g>
      <g transform="translate(480,268)">
        <path d="M0 -98 L82 -62 V-2 C82 54 46 95 0 112 C-46 95 -82 54 -82 -2 V-62 Z" fill="#1d4ed8"/>
        <path d="M0 -82 L66 -52 V-2 C66 44 37 78 0 92 C-37 78 -66 44 -66 -2 V-52 Z" fill="#3b82f6"/>
        <circle cx="0" cy="-22" r="20" fill="#ffffff"/>
        <path d="M-36 38 C-34 8 -20 -2 0 -2 C20 -2 34 8 36 38 Z" fill="#ffffff"/>
        <path d="M-54 18 A58 58 0 0 1 -22 -42" stroke="#bfdbfe" stroke-width="6" fill="none" stroke-linecap="round"/>
      </g>
      <g transform="translate(210,335)" filter="url(#softShadow)">
        <circle cx="0" cy="0" r="46" fill="#0ea5e9"/>
        <path d="M-18 2 L-5 15 L20 -12" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
      <g transform="translate(755,215)" filter="url(#softShadow)">
        <circle cx="0" cy="0" r="42" fill="#f59e0b"/>
        <circle cx="0" cy="0" r="22" fill="none" stroke="#fff" stroke-width="6"/>
        <path d="M0 -12 V0 L8 7" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>
      </g>
      ${leafPair(140, 445, '#3b82f6')}
      ${leafPair(820, 445, '#1d4ed8')}
    `, 'Minh họa bảo hiểm xã hội'),
  },
  {
    file: 'legal-bhtn.svg',
    domain: 'LEGAL',
    category: 'Bảo hiểm thất nghiệp',
    title: 'Minh họa bảo hiểm thất nghiệp và chuyển đổi nghề nghiệp',
    alt: 'Minh họa trợ cấp thất nghiệp và hỗ trợ tìm việc làm mới',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['bhtn', 'that nghiep', 'tro cap that nghiep', 'nghi viec', 'chuyen viec', 'tu van viec lam'],
    svg: () => wrap('#e6f4f8', '#cfe6f2', '#0284c7', '', `
      ${waveBottom('#7dd3fc', 0.35)}
      ${waveBottom('#0369a1', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="200" y="135" width="380" height="255" rx="22" fill="#ffffff"/>
        <rect x="236" y="180" width="140" height="16" rx="8" fill="#0284c7" opacity="0.85"/>
        <rect x="236" y="214" width="290" height="12" rx="6" fill="#cbd5e1"/>
        <rect x="236" y="242" width="250" height="12" rx="6" fill="#cbd5e1"/>
        <rect x="236" y="280" width="160" height="44" rx="12" fill="#e0f2fe"/>
        <path d="M262 302 L274 314 L298 290" stroke="#0284c7" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="312" y="297" width="60" height="10" rx="5" fill="#7dd3fc"/>
      </g>
      <g transform="translate(650,255)" filter="url(#softShadow)">
        <rect x="-105" y="-68" width="210" height="148" rx="22" fill="#1e3a8a"/>
        <path d="M-38 -68 V-90 C-38 -102 -28 -110 -16 -110 H16 C28 -110 38 -102 38 -90 V-68" fill="none" stroke="#1e3a8a" stroke-width="14"/>
        <rect x="-105" y="-22" width="210" height="18" fill="#3b82f6"/>
        <rect x="-22" y="-30" width="44" height="34" rx="8" fill="#fbbf24"/>
      </g>
      <g transform="translate(740,390)">
        <path d="M-90 12 L-25 -32 L25 -8 L85 -56" stroke="#10b981" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <polygon points="92,-62 62,-54 78,-34" fill="#10b981"/>
      </g>
      ${leafPair(125, 445, '#0284c7')}
    `, 'Minh họa bảo hiểm thất nghiệp'),
  },
  {
    file: 'legal-bhyt.svg',
    domain: 'LEGAL',
    category: 'Bảo hiểm y tế',
    title: 'Minh họa bảo hiểm y tế và chăm sóc sức khỏe',
    alt: 'Minh họa quyền lợi khám chữa bệnh và bảo hiểm y tế',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['bhyt', 'bao hiem y te', 'y te', 'kham chua benh', 'suc khoe', 'benh vien'],
    svg: () => wrap('#e8f7f3', '#d0ede7', '#0d9488', '', `
      ${waveBottom('#5eead4', 0.30)}
      ${waveBottom('#0f766e', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="290" y="105" width="380" height="310" rx="30" fill="#ffffff"/>
        <circle cx="480" cy="235" r="88" fill="#ccfbf1"/>
        <rect x="454" y="177" width="52" height="116" rx="14" fill="#0d9488"/>
        <rect x="422" y="209" width="116" height="52" rx="14" fill="#0d9488"/>
        <path d="M360 356 H415 L438 326 L468 380 L495 340 L516 356 H600" stroke="#14b8a6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
      <g transform="translate(210,275)" filter="url(#softShadow)">
        <path d="M0 -42 C-20 -66 -62 -52 -62 -16 C-62 24 0 58 0 58 C0 58 62 24 62 -16 C62 -52 20 -66 0 -42 Z" fill="#f43f5e"/>
        <path d="M-24 -8 H24 M0 -30 V14" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity="0.9"/>
      </g>
      <g transform="translate(755,210)" filter="url(#softShadow)">
        <rect x="-52" y="-34" width="104" height="68" rx="14" fill="#0f766e"/>
        <circle cx="-22" cy="-2" r="14" fill="#99f6e4"/>
        <rect x="2" y="-12" width="34" height="8" rx="4" fill="#ffffff"/>
        <rect x="2" y="4" width="24" height="8" rx="4" fill="#5eead4"/>
      </g>
      ${leafPair(820, 445, '#0d9488')}
    `, 'Minh họa bảo hiểm y tế'),
  },
  {
    file: 'legal-lao-dong.svg',
    domain: 'LEGAL',
    category: 'Lao động và việc làm',
    title: 'Minh họa quyền lợi lao động và việc làm',
    alt: 'Minh họa quan hệ lao động, hợp đồng và quyền lợi người lao động',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['lao dong', 'viec lam', 'hop dong lao dong', 'tien luong', 'nhan su', 'bo luat lao dong', 'nghi phep', 'lam them'],
    svg: () => wrap('#eaf0fb', '#d5e2f7', '#2563eb', '', `
      ${waveBottom('#93c5fd', 0.34)}
      ${waveBottom('#1e40af', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="170" y="130" width="620" height="290" rx="26" fill="#ffffff"/>
      </g>
      <g transform="translate(310,275)">
        <circle cx="0" cy="-58" r="34" fill="#f1c7a5"/>
        <path d="M-34 -62 C-34 -96 34 -96 34 -62 C26 -72 -26 -72 -34 -62 Z" fill="#1e293b"/>
        <path d="M-64 82 C-60 12 -32 -12 0 -12 C32 -12 60 12 64 82 Z" fill="#1d4ed8"/>
        <polygon points="0,-12 -14,16 0,58 14,16" fill="#ffffff"/>
      </g>
      <g transform="translate(495,255)">
        <circle cx="0" cy="-52" r="30" fill="#f3cbb0"/>
        <path d="M-30 -50 C-30 -84 30 -84 30 -50 C14 -64 -14 -64 -30 -50 Z" fill="#334155"/>
        <path d="M-56 76 C-52 10 -26 -10 0 -10 C26 -10 52 10 56 76 Z" fill="#0ea5e9"/>
      </g>
      <g transform="translate(650,248)">
        <rect x="-80" y="-76" width="160" height="156" rx="18" fill="#eff6ff" stroke="#bfdbfe" stroke-width="3"/>
        <rect x="-52" y="-44" width="84" height="12" rx="6" fill="#2563eb"/>
        <rect x="-52" y="-18" width="104" height="10" rx="5" fill="#93c5fd"/>
        <rect x="-52" y="6" width="90" height="10" rx="5" fill="#bfdbfe"/>
        <circle cx="28" cy="48" r="20" fill="#10b981"/>
        <path d="M18 48 L25 55 L39 40" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
      <rect x="210" y="340" width="335" height="18" rx="9" fill="#e2e8f0"/>
    `, 'Minh họa lao động và việc làm'),
  },
  {
    file: 'legal-dat-dai.svg',
    domain: 'LEGAL',
    category: 'Đất đai và nhà ở',
    title: 'Minh họa đất đai, nhà ở và quy hoạch đô thị',
    alt: 'Minh họa quyền sử dụng đất, nhà ở và không gian sống đô thị',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['dat dai', 'nha o', 'bat dong san', 'xay dung', 'chung cu', 'quy hoach', 'gcn', 'thu hoi dat', 'den bu'],
    svg: () => wrap('#eef6ed', '#d4ebd1', '#16a34a', '', `
      ${waveBottom('#86efac', 0.35)}
      ${waveBottom('#15803d', 0.14)}
      <circle cx="770" cy="118" r="46" fill="#fde68a"/>
      <g filter="url(#softShadow)">
        <rect x="170" y="210" width="150" height="220" rx="14" fill="#cbd5e1"/>
        <rect x="194" y="236" width="32" height="28" rx="4" fill="#ffffff"/>
        <rect x="242" y="236" width="32" height="28" rx="4" fill="#ffffff"/>
        <rect x="194" y="282" width="32" height="28" rx="4" fill="#ffffff"/>
        <rect x="242" y="282" width="32" height="28" rx="4" fill="#ffffff"/>
        <rect x="194" y="328" width="32" height="28" rx="4" fill="#ffffff"/>
        <rect x="242" y="328" width="32" height="28" rx="4" fill="#ffffff"/>
      </g>
      <g filter="url(#softShadow)">
        <polygon points="480,128 310,256 650,256" fill="#1e3a8a"/>
        <rect x="344" y="250" width="272" height="184" rx="10" fill="#ffffff"/>
        <rect x="444" y="336" width="72" height="98" rx="8" fill="#16a34a"/>
        <rect x="372" y="286" width="52" height="44" rx="6" fill="#bae6fd"/>
        <rect x="536" y="286" width="52" height="44" rx="6" fill="#bae6fd"/>
        <rect x="454" y="278" width="52" height="36" rx="6" fill="#fef3c7"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(715,310)">
        <rect x="-56" y="-82" width="112" height="164" rx="14" fill="#e2e8f0"/>
        <rect x="-34" y="-58" width="26" height="24" rx="4" fill="#0ea5e9" opacity="0.5"/>
        <rect x="8" y="-58" width="26" height="24" rx="4" fill="#0ea5e9" opacity="0.5"/>
        <rect x="-34" y="-18" width="26" height="24" rx="4" fill="#0ea5e9" opacity="0.5"/>
        <rect x="8" y="-18" width="26" height="24" rx="4" fill="#0ea5e9" opacity="0.5"/>
        <rect x="-34" y="22" width="26" height="24" rx="4" fill="#0ea5e9" opacity="0.5"/>
        <rect x="8" y="22" width="26" height="24" rx="4" fill="#0ea5e9" opacity="0.5"/>
      </g>
      <g transform="translate(690,425)"><rect x="-7" y="-26" width="14" height="36" fill="#78350f"/><circle cx="0" cy="-54" r="34" fill="#16a34a"/></g>
      <g transform="translate(275,425)"><rect x="-6" y="-22" width="12" height="32" fill="#78350f"/><circle cx="0" cy="-46" r="28" fill="#22c55e"/></g>
    `, 'Minh họa đất đai và nhà ở'),
  },
  {
    file: 'legal-thue-phi.svg',
    domain: 'LEGAL',
    category: 'Thuế, phí và lệ phí',
    title: 'Minh họa tài chính, thuế, phí và lệ phí',
    alt: 'Minh họa quản lý thuế, phí, lệ phí và kế toán minh bạch',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['thue', 'phi', 'le phi', 'tai chinh', 'ke toan', 'mien giam', 'ngan sach', 'hoa don', 'tt-btc'],
    svg: () => wrap('#f5f1e6', '#e8dfc9', '#d97706', '', `
      ${waveBottom('#fcd34d', 0.25)}
      ${waveBottom('#1e3a8a', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="200" y="105" width="330" height="335" rx="20" fill="#ffffff"/>
        <rect x="234" y="142" width="140" height="18" rx="9" fill="#1e3a8a"/>
        <rect x="234" y="184" width="260" height="12" rx="6" fill="#cbd5e1"/>
        <rect x="234" y="212" width="220" height="12" rx="6" fill="#e2e8f0"/>
        <rect x="234" y="240" width="250" height="12" rx="6" fill="#e2e8f0"/>
        <rect x="234" y="286" width="262" height="2" fill="#e2e8f0"/>
        <rect x="234" y="316" width="110" height="20" rx="8" fill="#fef3c7"/>
        <rect x="380" y="316" width="116" height="20" rx="8" fill="#d1fae5"/>
        <rect x="234" y="366" width="262" height="34" rx="10" fill="#1e3a8a" opacity="0.1"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(650,248)">
        <rect x="-105" y="-128" width="210" height="256" rx="24" fill="#1e293b"/>
        <rect x="-80" y="-98" width="160" height="58" rx="12" fill="#d1fae5"/>
        <rect x="-78" y="-18" width="44" height="34" rx="8" fill="#475569"/>
        <rect x="-22" y="-18" width="44" height="34" rx="8" fill="#475569"/>
        <rect x="34" y="-18" width="44" height="34" rx="8" fill="#f59e0b"/>
        <rect x="-78" y="28" width="44" height="34" rx="8" fill="#475569"/>
        <rect x="-22" y="28" width="44" height="34" rx="8" fill="#475569"/>
        <rect x="34" y="28" width="44" height="80" rx="8" fill="#2563eb"/>
        <rect x="-78" y="74" width="100" height="34" rx="8" fill="#475569"/>
      </g>
      <g transform="translate(155,375)" filter="url(#softShadow)">
        <ellipse cx="0" cy="18" rx="46" ry="18" fill="#d97706"/>
        <rect x="-46" y="0" width="92" height="18" fill="#f59e0b"/>
        <ellipse cx="0" cy="0" rx="46" ry="18" fill="#fcd34d"/>
        <rect x="-46" y="-22" width="92" height="18" fill="#f59e0b"/>
        <ellipse cx="0" cy="-22" rx="46" ry="18" fill="#fde68a"/>
      </g>
    `, 'Minh họa thuế, phí và lệ phí'),
  },
  {
    file: 'legal-hon-nhan.svg',
    domain: 'LEGAL',
    category: 'Hôn nhân và gia đình',
    title: 'Minh họa hôn nhân và gia đình',
    alt: 'Minh họa quyền và nghĩa vụ trong hôn nhân và gia đình Việt Nam',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['hon nhan', 'gia dinh', 'ly hon', 'quyen nuoi con', 'tai san chung', 'vo chong', 'cap duong'],
    svg: () => wrap('#fdf1f2', '#f8dce0', '#e11d48', '', `
      ${waveBottom('#fda4af', 0.25)}
      ${waveBottom('#2563eb', 0.12)}
      <g filter="url(#softShadow)">
        <rect x="210" y="120" width="540" height="305" rx="34" fill="#ffffff"/>
      </g>
      <path d="M480 185 C460 158 415 170 415 204 C415 240 480 270 480 270 C480 270 545 240 545 204 C545 170 500 158 480 185 Z" fill="#fda4af" opacity="0.5"/>
      <g transform="translate(360,295)">
        <circle cx="0" cy="-46" r="32" fill="#f1c7a5"/>
        <path d="M-32 -52 C-30 -84 30 -84 32 -52 Z" fill="#1e293b"/>
        <path d="M-56 76 C-52 12 -28 -8 0 -8 C28 -8 52 12 56 76 Z" fill="#2563eb"/>
      </g>
      <g transform="translate(600,298)">
        <circle cx="0" cy="-44" r="30" fill="#f4cdb4"/>
        <path d="M-32 -36 C-34 -80 34 -80 32 -36 C36 -16 32 4 24 14 L-24 14 C-32 4 -36 -16 -32 -36 Z" fill="#334155"/>
        <path d="M-54 73 C-48 12 -26 -6 0 -6 C26 -6 48 12 54 73 Z" fill="#f43f5e"/>
      </g>
      <g transform="translate(480,322)">
        <circle cx="0" cy="-26" r="24" fill="#f6d5be"/>
        <path d="M-24 -30 C-22 -52 22 -52 24 -30 Z" fill="#1e293b"/>
        <path d="M-40 49 C-38 10 -20 -4 0 -4 C20 -4 38 10 40 49 Z" fill="#f59e0b"/>
      </g>
      <g transform="translate(480,224)">
        <path d="M0 -24 C-11 -38 -34 -30 -34 -10 C-34 12 0 30 0 30 C0 30 34 12 34 -10 C34 -30 11 -38 0 -24 Z" fill="#e11d48"/>
      </g>
    `, 'Minh họa hôn nhân và gia đình'),
  },

  // ================= ADMIN (7 + giáo dục = 8) =================
  {
    file: 'admin-cccd-vneid.svg',
    domain: 'ADMIN',
    category: 'Căn cước và định danh điện tử',
    title: 'Minh họa căn cước và định danh điện tử',
    alt: 'Minh họa công dân số và định danh điện tử an toàn',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['can cuoc', 'cccd', 'vneid', 'dinh danh dien tu', 'cong dan so', 'giay to tuy than', 'so dinh danh', 'chip'],
    svg: () => wrap('#e8f2fc', '#d1e4fa', '#0284c7', '', `
      ${waveBottom('#7dd3fc', 0.30)}
      ${waveBottom('#1e3a8a', 0.16)}
      <g filter="url(#softShadow)" transform="translate(480,270)">
        <rect x="-112" y="-190" width="224" height="380" rx="34" fill="#0f172a"/>
        <rect x="-98" y="-170" width="196" height="340" rx="22" fill="#f8fafc"/>
        <rect x="-42" y="-160" width="84" height="12" rx="6" fill="#cbd5e1"/>
        <circle cx="0" cy="-76" r="44" fill="#dbeafe"/>
        <circle cx="0" cy="-86" r="18" fill="#1d4ed8"/>
        <path d="M-28 -50 C-26 -68 -12 -72 0 -72 C12 -72 26 -68 28 -50 Z" fill="#1d4ed8"/>
        <rect x="-72" y="-14" width="144" height="14" rx="7" fill="#1e3a8a"/>
        <rect x="-56" y="14" width="112" height="10" rx="5" fill="#94a3b8"/>
        <rect x="-64" y="42" width="128" height="62" rx="14" fill="#e0f2fe"/>
        <circle cx="-30" cy="73" r="16" fill="#10b981"/>
        <path d="M-38 73 L-32 79 L-22 67" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <rect x="-4" y="61" width="54" height="9" rx="4.5" fill="#0284c7"/>
        <rect x="-4" y="77" width="38" height="9" rx="4.5" fill="#7dd3fc"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(245,250)">
        <rect x="-96" y="-58" width="192" height="116" rx="16" fill="#ffffff"/>
        <rect x="-74" y="-32" width="46" height="62" rx="10" fill="#dbeafe"/>
        <rect x="-14" y="-26" width="84" height="12" rx="6" fill="#2563eb"/>
        <rect x="-14" y="-2" width="66" height="10" rx="5" fill="#cbd5e1"/>
        <rect x="-14" y="18" width="50" height="10" rx="5" fill="#cbd5e1"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(720,230)">
        <circle cx="0" cy="0" r="54" fill="#0284c7"/>
        <path d="M-20 0 A20 20 0 1 1 20 0 A20 20 0 1 1 -20 0" stroke="#fff" stroke-width="4" fill="none" stroke-dasharray="6 6"/>
        <path d="M-12 -2 L-3 7 L14 -12" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
    `, 'Minh họa căn cước và định danh điện tử'),
  },
  {
    file: 'admin-ho-chieu.svg',
    domain: 'ADMIN',
    category: 'Hộ chiếu và xuất nhập cảnh',
    title: 'Minh họa hộ chiếu và xuất nhập cảnh',
    alt: 'Minh họa thủ tục hộ chiếu và đi lại quốc tế',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['ho chieu', 'passport', 'xuat canh', 'nhap canh', 'xuat nhap canh', 'thi thuc', 'visa', 'giay thong hanh'],
    svg: () => wrap('#e6f2fa', '#cde2f3', '#0369a1', '', `
      ${waveBottom('#7dd3fc', 0.30)}
      ${waveBottom('#1e3a8a', 0.14)}
      <circle cx="725" cy="145" r="76" fill="#ffffff" opacity="0.55"/>
      <path d="M120 295 C320 120, 620 90, 840 165" stroke="#0284c7" stroke-width="4" stroke-dasharray="10 10" fill="none"/>
      <g transform="translate(690,126) rotate(-14)">
        <path d="M-42 0 L42 -6 L16 8 L32 22 L10 12 L-14 24 L-4 8 L-34 10 Z" fill="#0369a1"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(360,295) rotate(-8)">
        <rect x="-102" y="-140" width="204" height="280" rx="18" fill="#1e3a5f"/>
        <rect x="-86" y="-124" width="172" height="248" rx="10" fill="none" stroke="#60a5fa" stroke-width="2" opacity="0.5"/>
        <circle cx="0" cy="-16" r="46" fill="none" stroke="#93c5fd" stroke-width="4"/>
        <ellipse cx="0" cy="-16" rx="22" ry="46" fill="none" stroke="#93c5fd" stroke-width="3"/>
        <line x1="-46" y1="-16" x2="46" y2="-16" stroke="#93c5fd" stroke-width="3"/>
        <line x1="-40" y1="-38" x2="40" y2="-38" stroke="#93c5fd" stroke-width="2"/>
        <line x1="-40" y1="6" x2="40" y2="6" stroke="#93c5fd" stroke-width="2"/>
        <rect x="-46" y="64" width="92" height="10" rx="5" fill="#93c5fd" opacity="0.7"/>
        <rect x="-24" y="88" width="48" height="24" rx="5" fill="none" stroke="#93c5fd" stroke-width="3"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(615,325)">
        <rect x="-78" y="-92" width="156" height="184" rx="22" fill="#0ea5e9"/>
        <rect x="-32" y="-124" width="64" height="34" rx="10" fill="none" stroke="#0369a1" stroke-width="10"/>
        <rect x="-56" y="-66" width="112" height="132" rx="12" fill="#38bdf8"/>
        <circle cx="-44" cy="104" r="14" fill="#0f172a"/>
        <circle cx="44" cy="104" r="14" fill="#0f172a"/>
      </g>
    `, 'Minh họa hộ chiếu và xuất nhập cảnh'),
  },
  {
    file: 'admin-khai-sinh.svg',
    domain: 'ADMIN',
    category: 'Đăng ký khai sinh',
    title: 'Minh họa đăng ký khai sinh và chăm sóc trẻ nhỏ',
    alt: 'Minh họa thủ tục đăng ký khai sinh và có con nhỏ',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['khai sinh', 'co con nho', 'tre em', 'so sinh', 'ho tich', 'the bhyt tre em'],
    svg: () => wrap('#fff5ec', '#fae3cf', '#f97316', '', `
      ${waveBottom('#fed7aa', 0.45)}
      ${waveBottom('#0ea5e9', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="240" y="110" width="480" height="320" rx="34" fill="#ffffff"/>
      </g>
      <g transform="translate(480,260)">
        <circle cx="0" cy="0" r="96" fill="#e0f2fe"/>
        <circle cx="0" cy="-16" r="44" fill="#f7d5bc"/>
        <path d="M-12 -58 C-4 -72 10 -68 16 -52" stroke="#92400e" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="-15" cy="-22" r="5" fill="#1e293b"/>
        <circle cx="15" cy="-22" r="5" fill="#1e293b"/>
        <path d="M-12 -4 Q0 8 12 -4" stroke="#b45309" stroke-width="4" fill="none" stroke-linecap="round"/>
        <ellipse cx="0" cy="48" rx="54" ry="38" fill="#fb923c"/>
        <circle cx="-20" cy="42" r="8" fill="#fed7aa"/>
        <circle cx="18" cy="54" r="7" fill="#fed7aa"/>
      </g>
      <g transform="translate(220,210)" filter="url(#softShadow)">
        <circle cx="0" cy="0" r="38" fill="#0ea5e9"/>
        <polygon points="0,-18 6,-5 20,-4 9,5 12,19 0,11 -12,19 -9,5 -20,-4 -6,-5" fill="#fef08a"/>
      </g>
      <g transform="translate(740,320)" filter="url(#softShadow)">
        <circle cx="0" cy="0" r="42" fill="#22c55e"/>
        <path d="M-16 2 L-4 14 L18 -12" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
    `, 'Minh họa đăng ký khai sinh'),
  },
  {
    file: 'admin-ket-hon.svg',
    domain: 'ADMIN',
    category: 'Đăng ký kết hôn',
    title: 'Minh họa thủ tục đăng ký kết hôn',
    alt: 'Minh họa thủ tục đăng ký kết hôn văn minh',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['ket hon', 'dang ky ket hon', 'hon nhan', 'giay xac nhan doc than'],
    svg: () => wrap('#fff0f3', '#fae0e6', '#e11d48', '', `
      ${waveBottom('#fecdd3', 0.45)}
      ${waveBottom('#2563eb', 0.12)}
      <g filter="url(#softShadow)">
        <rect x="230" y="120" width="500" height="300" rx="34" fill="#ffffff"/>
      </g>
      <g transform="translate(480,255)">
        <circle cx="-58" cy="0" r="74" fill="none" stroke="#f59e0b" stroke-width="18"/>
        <circle cx="58" cy="0" r="74" fill="none" stroke="#fbbf24" stroke-width="18"/>
        <path d="M-18 -72 C0 -92 18 -92 0 -72" stroke="none"/>
        <polygon points="58,-96 76,-76 58,-58 40,-76" fill="#38bdf8"/>
      </g>
      <g transform="translate(480,148)">
        <path d="M0 -18 C-10 -32 -32 -24 -32 -4 C-32 16 0 32 0 32 C0 32 32 16 32 -4 C32 -24 10 -32 0 -18 Z" fill="#e11d48"/>
      </g>
      ${leafPair(170, 445, '#f43f5e')}
      ${leafPair(790, 445, '#fb7185')}
    `, 'Minh họa đăng ký kết hôn'),
  },
  {
    file: 'admin-cu-tru.svg',
    domain: 'ADMIN',
    category: 'Đăng ký cư trú',
    title: 'Minh họa đăng ký cư trú và tạm trú',
    alt: 'Minh họa thủ tục đăng ký thường trú, tạm trú và lưu trú',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['cu tru', 'tam tru', 'thuong tru', 'luu tru', 'tam vang', 'dia chi', 'nha tro'],
    svg: () => wrap('#e8f4fa', '#cfe6f2', '#0284c7', '', `
      ${waveBottom('#93c5fd', 0.30)}
      ${waveBottom('#0f766e', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="200" y="135" width="560" height="295" rx="28" fill="#ffffff"/>
        <path d="M235 340 Q360 270 490 330 T725 275" stroke="#38bdf8" stroke-width="10" fill="none" stroke-linecap="round"/>
        <circle cx="295" cy="306" r="14" fill="#0ea5e9"/>
        <circle cx="520" cy="328" r="14" fill="#10b981"/>
        <circle cx="675" cy="285" r="14" fill="#2563eb"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(480,235)">
        <path d="M0 -84 C-44 -84 -78 -50 -78 -8 C-78 44 0 112 0 112 C0 112 78 44 78 -8 C78 -50 44 -84 0 -84 Z" fill="#1d4ed8"/>
        <circle cx="0" cy="-10" r="46" fill="#ffffff"/>
        <polygon points="0,-38 -28,-12 28,-12" fill="#0ea5e9"/>
        <rect x="-19" y="-12" width="38" height="28" rx="3" fill="#0ea5e9"/>
        <rect x="-6" y="-2" width="12" height="18" fill="#ffffff"/>
      </g>
    `, 'Minh họa đăng ký cư trú'),
  },
  {
    file: 'admin-bao-hiem.svg',
    domain: 'ADMIN',
    category: 'Thủ tục bảo hiểm',
    title: 'Minh họa giải quyết thủ tục bảo hiểm',
    alt: 'Minh họa hồ sơ và dịch vụ giải quyết chế độ bảo hiểm',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['thu tuc bao hiem', 'ho so bao hiem', 'giai quyet che do', 'so bhxh', 'tro cap'],
    svg: () => wrap('#eaf6f8', '#cfe8ee', '#0891b2', '', `
      ${waveBottom('#67e8f9', 0.30)}
      ${waveBottom('#0e7490', 0.14)}
      <g filter="url(#softShadow)" transform="translate(360,275)">
        <rect x="-140" y="-135" width="280" height="270" rx="22" fill="#ffffff"/>
        <rect x="-106" y="-92" width="130" height="16" rx="8" fill="#0891b2"/>
        <rect x="-106" y="-58" width="210" height="12" rx="6" fill="#cbd5e1"/>
        <rect x="-106" y="-32" width="180" height="12" rx="6" fill="#e2e8f0"/>
        <rect x="-106" y="-6" width="196" height="12" rx="6" fill="#e2e8f0"/>
        <rect x="-106" y="34" width="210" height="58" rx="14" fill="#ecfeff"/>
        <circle cx="-68" cy="63" r="18" fill="#10b981"/>
        <path d="M-76 63 L-70 69 L-59 57" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <rect x="-36" y="53" width="112" height="10" rx="5" fill="#0891b2"/>
        <rect x="-36" y="70" width="76" height="8" rx="4" fill="#67e8f9"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(655,270)">
        <path d="M0 -98 L88 -60 V8 C88 64 48 106 0 124 C-48 106 -88 64 -88 8 V-60 Z" fill="#0e7490"/>
        <path d="M0 -78 L68 -48 V8 C68 50 38 82 0 98 C-38 82 -68 50 -68 8 V-48 Z" fill="#06b6d4"/>
        <path d="M-26 6 L-6 26 L30 -16" stroke="#ffffff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
    `, 'Minh họa thủ tục bảo hiểm'),
  },
  {
    file: 'admin-dich-vu-cong.svg',
    domain: 'ADMIN',
    category: 'Dịch vụ công trực tuyến',
    title: 'Minh họa dịch vụ công trực tuyến',
    alt: 'Minh họa nộp hồ sơ hành chính trực tuyến trên cổng dịch vụ công',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['dich vu cong', 'truc tuyen', 'online', 'nop ho so', 'dvc', 'khieu kien', 'tu vong', 'dien luc', 'qua trinh'],
    svg: () => wrap('#e8effc', '#d0ddf7', '#1d4ed8', '', `
      ${waveBottom('#93c5fd', 0.35)}
      ${waveBottom('#1e3a8a', 0.14)}
      <g filter="url(#softShadow)" transform="translate(480,260)">
        <rect x="-235" y="-140" width="470" height="285" rx="22" fill="#0f172a"/>
        <rect x="-217" y="-122" width="434" height="249" rx="12" fill="#f8fafc"/>
        <rect x="-217" y="-122" width="434" height="44" rx="12" fill="#1d4ed8"/>
        <circle cx="-186" cy="-100" r="8" fill="#93c5fd"/>
        <circle cx="-162" cy="-100" r="8" fill="#bfdbfe"/>
        <rect x="-186" y="-54" width="130" height="90" rx="12" fill="#dbeafe"/>
        <rect x="-38" y="-54" width="130" height="90" rx="12" fill="#dcfce7"/>
        <rect x="110" y="-54" width="82" height="90" rx="12" fill="#fef3c7"/>
        <rect x="-186" y="56" width="378" height="48" rx="12" fill="#eff6ff"/>
        <circle cx="-154" cy="80" r="14" fill="#10b981"/>
        <path d="M-161 80 L-156 85 L-147 75" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
        <rect x="-126" y="72" width="190" height="10" rx="5" fill="#1d4ed8"/>
        <rect x="108" y="66" width="72" height="28" rx="8" fill="#1d4ed8"/>
        <path d="M-295 148 H295 L268 176 H-268 Z" fill="#cbd5e1"/>
      </g>
    `, 'Minh họa dịch vụ công trực tuyến'),
  },
  {
    file: 'admin-giao-duc.svg',
    domain: 'ADMIN',
    category: 'Giáo dục và đào tạo',
    title: 'Minh họa giáo dục và đào tạo',
    alt: 'Minh họa hồ sơ học tập, văn bằng và đào tạo',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['hoc tap', 'giao duc', 'dao tao', 'van bang', 'chung chi', 'tuyen sinh', 'truong hoc', 'sinh vien'],
    svg: () => wrap('#eef4fc', '#d5e4f8', '#2563eb', '', `
      ${waveBottom('#93c5fd', 0.30)}
      ${waveBottom('#1d4ed8', 0.14)}
      <g filter="url(#softShadow)">
        <rect x="210" y="250" width="540" height="145" rx="20" fill="#ffffff"/>
        <rect x="245" y="278" width="215" height="90" rx="12" fill="#eff6ff"/>
        <rect x="500" y="278" width="215" height="90" rx="12" fill="#eff6ff"/>
        <rect x="476" y="250" width="8" height="145" fill="#cbd5e1"/>
        <rect x="275" y="302" width="145" height="10" rx="5" fill="#93c5fd"/>
        <rect x="275" y="326" width="120" height="10" rx="5" fill="#bfdbfe"/>
        <rect x="530" y="302" width="145" height="10" rx="5" fill="#93c5fd"/>
        <rect x="530" y="326" width="120" height="10" rx="5" fill="#bfdbfe"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(480,175)">
        <polygon points="0,-64 165,0 0,64 -165,0" fill="#1e3a8a"/>
        <polygon points="-78,34 0,64 78,34 78,76 0,104 -78,76" fill="#2563eb"/>
        <line x1="128" y1="14" x2="128" y2="96" stroke="#f59e0b" stroke-width="8" stroke-linecap="round"/>
        <circle cx="128" cy="100" r="12" fill="#fbbf24"/>
      </g>
    `, 'Minh họa giáo dục và đào tạo'),
  },

  // ================= SCAM (7) =================
  {
    file: 'scam-gia-danh.svg',
    domain: 'SCAM',
    category: 'Giả danh cơ quan chức năng',
    title: 'Minh họa cảnh báo giả danh cơ quan chức năng',
    alt: 'Minh họa tuyên truyền cảnh giác với cuộc gọi giả danh cơ quan chức năng',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['gia danh', 'mao danh', 'co quan', 'cong an', 'vien kiem sat', 'toa an', 'bhxh gia', 'impersonation'],
    svg: () => wrap('#16233a', '#1e2f4d', '#f59e0b', '', `
      ${waveBottom('#ef4444', 0.14)}
      <g filter="url(#softShadow)" transform="translate(330,275)">
        <circle cx="0" cy="-20" r="112" fill="#24385c"/>
        <circle cx="0" cy="-42" r="46" fill="#475569"/>
        <path d="M-74 72 C-66 14 -34 -6 0 -6 C34 -6 66 14 74 72 Z" fill="#475569"/>
        <rect x="-46" y="-62" width="92" height="28" rx="14" fill="#0f172a"/>
        <circle cx="-18" cy="-48" r="6" fill="#f87171"/>
        <circle cx="18" cy="-48" r="6" fill="#f87171"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(650,260)">
        <polygon points="0,-106 106,82 -106,82" fill="#f59e0b"/>
        <polygon points="0,-78 78,64 -78,64" fill="#fef3c7"/>
        <rect x="-10" y="-34" width="20" height="58" rx="10" fill="#b45309"/>
        <circle cx="0" cy="42" r="11" fill="#b45309"/>
      </g>
      <g transform="translate(490,265)">
        <circle cx="0" cy="0" r="32" fill="#10b981"/>
        <path d="M-12 0 L-3 9 L14 -10" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      </g>
    `, 'Minh họa cảnh báo giả danh cơ quan chức năng'),
  },
  {
    file: 'scam-chuyen-khoan.svg',
    domain: 'SCAM',
    category: 'Lừa đảo chuyển khoản',
    title: 'Minh họa cảnh báo lừa đảo chuyển khoản',
    alt: 'Minh họa cảnh giác trước yêu cầu chuyển tiền đáng ngờ',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['chuyen khoan', 'chuyen tien', 'ngan hang', 'vi dien tu', 'dau tu', 'banking', 'investments', 'qr'],
    svg: () => wrap('#17253d', '#233452', '#ef4444', '', `
      ${waveBottom('#f59e0b', 0.14)}
      <g filter="url(#softShadow)" transform="translate(360,275)">
        <rect x="-150" y="-92" width="300" height="184" rx="22" fill="#1e3a8a"/>
        <rect x="-150" y="-44" width="300" height="32" fill="#0f172a"/>
        <rect x="-118" y="20" width="90" height="14" rx="7" fill="#60a5fa"/>
        <rect x="-118" y="48" width="142" height="12" rx="6" fill="#93c5fd" opacity="0.6"/>
        <circle cx="96" cy="40" r="24" fill="#fbbf24" opacity="0.85"/>
        <circle cx="72" cy="40" r="24" fill="#ef4444" opacity="0.75"/>
      </g>
      <g transform="translate(555,270)">
        <path d="M-28 0 H80" stroke="#f87171" stroke-width="10" stroke-linecap="round"/>
        <polygon points="88,0 56,-22 56,22" fill="#f87171"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(725,270)">
        <circle cx="0" cy="0" r="88" fill="#fef2f2"/>
        <circle cx="0" cy="0" r="70" fill="none" stroke="#ef4444" stroke-width="12"/>
        <line x1="-48" y1="-48" x2="48" y2="48" stroke="#ef4444" stroke-width="12" stroke-linecap="round"/>
        <path d="M-18 -14 H18 M-18 2 H18 M0 -28 V28" stroke="#991b1b" stroke-width="8" stroke-linecap="round"/>
      </g>
    `, 'Minh họa cảnh báo lừa đảo chuyển khoản'),
  },
  {
    file: 'scam-otp.svg',
    domain: 'SCAM',
    category: 'Đánh cắp mã OTP',
    title: 'Minh họa bảo vệ mã OTP',
    alt: 'Minh họa an ninh mạng và bảo vệ mã xác thực OTP',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['otp', 'ma xac thuc', 'mat khau', 'chiem quyen', 'bao mat', 'malware', 'ung dung doc hai'],
    svg: () => wrap('#13233b', '#1b3556', '#38bdf8', '', `
      ${waveBottom('#38bdf8', 0.14)}
      <g filter="url(#softShadow)" transform="translate(480,270)">
        <rect x="-250" y="-135" width="500" height="270" rx="28" fill="#ffffff"/>
        <rect x="-210" y="-44" width="60" height="74" rx="14" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/>
        <rect x="-136" y="-44" width="60" height="74" rx="14" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/>
        <rect x="-62" y="-44" width="60" height="74" rx="14" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/>
        <rect x="12" y="-44" width="60" height="74" rx="14" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/>
        <rect x="86" y="-44" width="60" height="74" rx="14" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/>
        <rect x="160" y="-44" width="60" height="74" rx="14" fill="#eff6ff" stroke="#3b82f6" stroke-width="3"/>
        <circle cx="-180" cy="-7" r="10" fill="#1e3a8a"/>
        <circle cx="-106" cy="-7" r="10" fill="#1e3a8a"/>
        <circle cx="-32" cy="-7" r="10" fill="#1e3a8a"/>
        <circle cx="42" cy="-7" r="10" fill="#1e3a8a"/>
        <circle cx="116" cy="-7" r="10" fill="#1e3a8a"/>
        <circle cx="190" cy="-7" r="10" fill="#1e3a8a"/>
        <rect x="-150" y="64" width="300" height="16" rx="8" fill="#fee2e2"/>
        <rect x="-110" y="68" width="220" height="8" rx="4" fill="#ef4444"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(480,148)">
        <path d="M-32 0 V-26 A32 32 0 0 1 32 -26 V0" fill="none" stroke="#10b981" stroke-width="14"/>
        <rect x="-46" y="-4" width="92" height="70" rx="16" fill="#0f766e"/>
        <circle cx="0" cy="26" r="10" fill="#ffffff"/>
        <rect x="-4" y="30" width="8" height="18" rx="4" fill="#ffffff"/>
      </g>
    `, 'Minh họa bảo vệ mã OTP'),
  },
  {
    file: 'scam-dien-thoai.svg',
    domain: 'SCAM',
    category: 'Lừa đảo qua điện thoại',
    title: 'Minh họa cảnh báo lừa đảo qua điện thoại',
    alt: 'Minh họa cảnh giác với cuộc gọi lừa đảo từ số điện thoại lạ',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['dien thoai', 'cuoc goi', 'so la', 'voip', 'de doa', 'shipper', 'giao hang', 'parcel'],
    svg: () => wrap('#18243a', '#26334d', '#f97316', '', `
      ${waveBottom('#f97316', 0.14)}
      <g transform="translate(480,270)">
        <circle cx="0" cy="0" r="185" fill="none" stroke="#f97316" stroke-opacity="0.22" stroke-width="8"/>
        <circle cx="0" cy="0" r="142" fill="none" stroke="#f97316" stroke-opacity="0.34" stroke-width="8"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(480,270)">
        <rect x="-98" y="-168" width="196" height="336" rx="30" fill="#0f172a"/>
        <rect x="-82" y="-146" width="164" height="292" rx="18" fill="#1e293b"/>
        <circle cx="0" cy="-42" r="46" fill="#334155"/>
        <path d="M-24 -22 C-22 -42 22 -42 24 -22 Z" fill="#94a3b8"/>
        <circle cx="0" cy="-54" r="16" fill="#94a3b8"/>
        <circle cx="32" cy="-76" r="18" fill="#f59e0b"/>
        <rect x="-3" y="-86" width="6" height="14" rx="3" fill="#0f172a"/>
        <circle cx="32" cy="-68" r="3" fill="#0f172a"/>
        <circle cx="-38" cy="84" r="26" fill="#ef4444"/>
        <path d="M-50 86 Q-38 72 -26 86" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
        <circle cx="38" cy="84" r="26" fill="#22c55e" opacity="0.45"/>
        <rect x="-46" y="22" width="92" height="12" rx="6" fill="#64748b"/>
      </g>
    `, 'Minh họa cảnh báo lừa đảo qua điện thoại'),
  },
  {
    file: 'scam-link-gia.svg',
    domain: 'SCAM',
    category: 'Tin nhắn chứa đường dẫn giả mạo',
    title: 'Minh họa cảnh báo đường dẫn giả mạo phishing',
    alt: 'Minh họa nhận diện tin nhắn chứa đường dẫn giả mạo',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['phishing', 'link gia', 'duong dan', 'website gia', 'tin nhan', 'sms', 'phat nguoi', 'dich vu cong gia'],
    svg: () => wrap('#162338', '#22324f', '#ef4444', '', `
      ${waveBottom('#ef4444', 0.14)}
      <g filter="url(#softShadow)" transform="translate(480,260)">
        <rect x="-280" y="-120" width="560" height="240" rx="28" fill="#ffffff"/>
        <rect x="-235" y="-66" width="320" height="24" rx="12" fill="#e2e8f0"/>
        <rect x="-235" y="-22" width="420" height="18" rx="9" fill="#cbd5e1"/>
        <rect x="-235" y="18" width="470" height="58" rx="16" fill="#fef2f2" stroke="#fca5a5" stroke-width="3"/>
        <g transform="translate(-180,47)">
          <path d="M-16 8 L-4 -4 A10 10 0 0 1 10 10 L4 16" stroke="#ef4444" stroke-width="6" fill="none" stroke-linecap="round"/>
          <path d="M16 -8 L4 4 A10 10 0 0 1 -10 -10 L-4 -16" stroke="#ef4444" stroke-width="6" fill="none" stroke-linecap="round"/>
        </g>
        <rect x="-132" y="40" width="290" height="14" rx="7" fill="#fca5a5"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(715,155)">
        <polygon points="0,-54 56,44 -56,44" fill="#ef4444"/>
        <rect x="-6" y="-20" width="12" height="32" rx="6" fill="#ffffff"/>
        <circle cx="0" cy="26" r="6" fill="#ffffff"/>
      </g>
    `, 'Minh họa cảnh báo đường dẫn giả mạo'),
  },
  {
    file: 'scam-tuyen-dung.svg',
    domain: 'SCAM',
    category: 'Lừa đảo tuyển dụng',
    title: 'Minh họa cảnh báo lừa đảo tuyển dụng',
    alt: 'Minh họa kiểm chứng lời mời việc làm trực tuyến đáng ngờ',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['tuyen dung', 'viec nhe luong cao', 'cong tac vien', 'lam nhiem vu', 'jobs', 'shopping', 'don hang gia'],
    svg: () => wrap('#18243c', '#243554', '#f59e0b', '', `
      ${waveBottom('#f59e0b', 0.14)}
      <g filter="url(#softShadow)" transform="translate(425,270)">
        <rect x="-220" y="-135" width="440" height="270" rx="24" fill="#ffffff"/>
        <rect x="-185" y="-92" width="180" height="20" rx="10" fill="#1e3a8a"/>
        <rect x="-185" y="-52" width="320" height="12" rx="6" fill="#cbd5e1"/>
        <rect x="-185" y="-26" width="280" height="12" rx="6" fill="#e2e8f0"/>
        <rect x="-185" y="16" width="170" height="58" rx="14" fill="#fef3c7"/>
        <circle cx="-146" cy="45" r="16" fill="#f59e0b"/>
        <rect x="-118" y="39" width="84" height="12" rx="6" fill="#d97706"/>
        <rect x="6" y="16" width="170" height="58" rx="14" fill="#fee2e2"/>
        <rect x="34" y="39" width="114" height="12" rx="6" fill="#ef4444"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(650,285)">
        <circle cx="0" cy="-16" r="76" fill="#e0f2fe" fill-opacity="0.88" stroke="#f59e0b" stroke-width="14"/>
        <line x1="56" y1="40" x2="112" y2="96" stroke="#f59e0b" stroke-width="18" stroke-linecap="round"/>
        <polygon points="0,-54 34,8 -34,8" fill="#ef4444"/>
        <rect x="-4" y="-30" width="8" height="20" rx="4" fill="#fff"/>
        <circle cx="0" cy="-2" r="4" fill="#fff"/>
      </g>
    `, 'Minh họa cảnh báo lừa đảo tuyển dụng'),
  },
  {
    file: 'scam-mang-xa-hoi.svg',
    domain: 'SCAM',
    category: 'Lừa đảo trên mạng xã hội',
    title: 'Minh họa cảnh báo lừa đảo trên mạng xã hội',
    alt: 'Minh họa cảnh giác với tài khoản giả mạo trên mạng xã hội',
    credit: 'Thư viện minh họa Góc Dân Sinh',
    keywords: ['mang xa hoi', 'facebook', 'zalo', 'telegram', 'social', 'tinh cam', 'romance', 'trung thuong', 'prizes'],
    svg: () => wrap('#17223a', '#242f4f', '#fb7185', '', `
      ${waveBottom('#fb7185', 0.14)}
      <g filter="url(#softShadow)" transform="translate(320,255)">
        <rect x="-135" y="-120" width="270" height="240" rx="24" fill="#ffffff"/>
        <circle cx="0" cy="-42" r="42" fill="#e2e8f0"/>
        <path d="M-24 -24 C-22 -44 22 -44 24 -24 Z" fill="#64748b"/>
        <circle cx="0" cy="-54" r="14" fill="#64748b"/>
        <rect x="-78" y="20" width="156" height="14" rx="7" fill="#cbd5e1"/>
        <rect x="-54" y="48" width="108" height="12" rx="6" fill="#e2e8f0"/>
        <circle cx="88" cy="-86" r="24" fill="#ef4444"/>
        <line x1="79" y1="-95" x2="97" y2="-77" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <line x1="97" y1="-95" x2="79" y2="-77" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
      </g>
      <g filter="url(#softShadow)" transform="translate(650,285)">
        <rect x="-145" y="-105" width="290" height="210" rx="24" fill="#1e293b"/>
        <rect x="-112" y="-66" width="180" height="44" rx="22" fill="#334155"/>
        <rect x="-64" y="-8" width="180" height="44" rx="22" fill="#ef4444" opacity="0.88"/>
        <rect x="-112" y="50" width="140" height="32" rx="16" fill="#334155"/>
        <circle cx="84" cy="-70" r="20" fill="#f59e0b"/>
        <rect x="81" y="-80" width="6" height="13" rx="3" fill="#0f172a"/>
        <circle cx="84" cy="-62" r="3" fill="#0f172a"/>
      </g>
    `, 'Minh họa cảnh báo lừa đảo mạng xã hội'),
  },
];

for (const item of SVGS) {
  fs.writeFileSync(path.join(OUT_DIR, item.file), item.svg(), 'utf8');
}

// Build unified manifest combining the 6 high-resolution AI photographs + 22 editorial SVGs
const manifest = {
  version: '1.0.0',
  generatedAt: new Date().toISOString(),
  notice:
    'Tài nguyên ảnh minh họa dùng chung cho giao diện Góc Dân Sinh. Không dùng ảnh minh họa làm bằng chứng pháp lý, không thay thế tài liệu gốc hoặc PDF kiểm duyệt.',
  defaults: {
    placeholder: './assets/media/placeholder-default.jpg',
    domains: {
      LEGAL: './assets/media/domain-legal.jpg',
      ADMIN: './assets/media/domain-admin.jpg',
      SCAM: './assets/media/domain-scam.jpg',
    },
  },
  assets: [
    // Real high-resolution photographs generated with Nano Banana
    {
      id: 'domain-legal',
      src: './assets/media/domain-legal.jpg',
      kind: 'photo',
      domain: 'LEGAL',
      category: 'Pháp luật & quyền lợi',
      title: 'Tư vấn pháp luật và quyền lợi công dân',
      alt: 'Chuyên viên pháp luật tư vấn cho người dân tại văn phòng sáng sủa ở Việt Nam',
      credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
      license: 'Tài sản nội bộ dự án (AI editorial)',
      keywords: ['phap luat', 'quyen loi', 'tu van', 'luat', 'nghi dinh', 'thong tu', 'to tung'],
    },
    {
      id: 'domain-admin',
      src: './assets/media/domain-admin.jpg',
      kind: 'photo',
      domain: 'ADMIN',
      category: 'Thủ tục hành chính',
      title: 'Trung tâm phục vụ hành chính công',
      alt: 'Cán bộ hướng dẫn người dân làm thủ tục tại bộ phận một cửa hiện đại ở Việt Nam',
      credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
      license: 'Tài sản nội bộ dự án (AI editorial)',
      keywords: ['thu tuc hanh chinh', 'mot cua', 'ho so', 'hanh chinh', 'co quan nha nuoc'],
    },
    {
      id: 'domain-scam',
      src: './assets/media/domain-scam.jpg',
      kind: 'photo',
      domain: 'SCAM',
      category: 'Cảnh báo lừa đảo',
      title: 'Bảo mật an ninh mạng và cảnh báo lừa đảo',
      alt: 'Minh họa khiên bảo vệ trên điện thoại trước các cảnh báo đường dẫn giả mạo',
      credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
      license: 'Tài sản nội bộ dự án (AI editorial)',
      keywords: ['canh bao lua dao', 'an ninh mang', 'bao mat', 'general', 'lua dao'],
    },
    {
      id: 'legal-an-ninh',
      src: './assets/media/legal-an-ninh.jpg',
      kind: 'photo',
      domain: 'LEGAL',
      category: 'An ninh và trật tự',
      title: 'An ninh và trật tự đô thị Việt Nam',
      alt: 'Tuyến phố Việt Nam văn minh, an toàn và trật tự ban ngày',
      credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
      license: 'Tài sản nội bộ dự án (AI editorial)',
      keywords: ['an ninh', 'trat tu', '118/2025', 'cong an', 'bao ve', 'cu dan', 'an toan xa hoi'],
    },
    {
      id: 'admin-giao-thong',
      src: './assets/media/admin-giao-thong.jpg',
      kind: 'photo',
      domain: 'ADMIN',
      category: 'Giao thông và phương tiện',
      title: 'Giao thông đô thị và người lái xe an toàn',
      alt: 'Đường phố đô thị Việt Nam hiện đại với các làn xe di chuyển trật tự',
      credit: 'Ảnh minh họa biên tập — Góc Dân Sinh',
      license: 'Tài sản nội bộ dự án (AI editorial)',
      keywords: ['giao thong', 'phuong tien', 'nguoi lai', 'hang hai', 'cang bien', 'thuyen vien', 'duong bo', 'xe may', 'o to', 'bang lai'],
    },
    {
      id: 'placeholder-default',
      src: './assets/media/placeholder-default.jpg',
      kind: 'illustration',
      domain: 'ALL',
      category: 'Mặc định hệ thống',
      title: 'Ảnh mặc định Góc Dân Sinh',
      alt: 'Minh họa cổng thông tin dân sinh cộng đồng Góc Dân Sinh',
      credit: 'Tài sản thương hiệu Góc Dân Sinh',
      license: 'Tài sản nội bộ dự án (AI editorial)',
      keywords: [],
    },
    ...SVGS.map((s) => ({
      id: s.file.replace(/\.svg$/, ''),
      src: './assets/media/' + s.file,
      kind: 'svg',
      domain: s.domain,
      category: s.category,
      title: s.title,
      alt: s.alt,
      credit: s.credit,
      license: 'Tài sản vector nội bộ dự án (SVG)',
      keywords: s.keywords,
    })),
  ],
};

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(`Generated ${SVGS.length} SVG illustrations and manifest.json (${manifest.assets.length} total assets).`);
