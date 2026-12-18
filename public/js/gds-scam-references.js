(()=>{ 'use strict';
const mount=document.getElementById('scam-official-references');if(!mount)return;
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
const h=(tag,txt)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};
const catNames={impersonation:'Giả danh cơ quan',banking:'Ngân hàng / Ví điện tử',phishing:'Link giả mạo / OTP',jobs:'Tuyển dụng lừa đảo',investments:'Đầu tư / Tài chính',social:'Mạng xã hội',shopping:'Mua bán trực tuyến',parcel:'Giao hàng / Bưu kiện',romance:'Tình cảm',prizes:'Trúng thưởng',malware:'Ứng dụng độc hại',general:'Cảnh báo chung'};
let items=[];
const heading=h('h2','Cảnh báo mới từ cơ quan chức năng');
const note=h('p','Các cảnh báo lừa đảo từ cơ quan chức năng (lọc theo dạng lừa đảo, kèm đường dẫn bài gốc). Các bài đã kiểm duyệt trong CSDL hiển thị ở mục Cảnh báo đã được công bố.');
const list=h('div');mount.append(heading,note,list);
function render(q='',cat='',shouldScroll=false){
  list.replaceChildren();
  const words=norm(q).trim().split(/\s+/).filter(Boolean);
  const result=items.filter(x=>(!cat||x.category===cat||x.category==='general')&&words.every(w=>norm([x.title,x.searchText,catNames[x.category]].join(' ')).includes(w)));
  const count=h('p',`Tìm thấy ${result.length} cảnh báo từ cơ quan chức năng.`);list.append(count);
  for(const x of result){
    const article=h('article');article.style.cssText='border:1px solid #dbe3f0;border-radius:10px;background:white;padding:14px;margin:10px 0';
    const badge=h('span',catNames[x.category]||'Cảnh báo chung');
    badge.style.cssText='display:inline-block;margin-bottom:6px;padding:2px 8px;border-radius:999px;background:#e0f2fe;color:#0369a1;font-size:12px;font-weight:700';
    article.append(badge,h('strong',' '+x.title));
    const p=h('p');const a=h('a','Đọc bài gốc ↗');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';p.append(a);article.append(p);list.append(article);
  }
  if(!result.length)list.append(h('p','Không tìm thấy cảnh báo phù hợp từ cơ quan chức năng.'));
  if(shouldScroll)mount.scrollIntoView({behavior:'smooth',block:'nearest'});
}
fetch('./scam-official-references.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(d=>{items=Array.isArray(d.items)?d.items:[];render('', '', false);}).catch(err=>{console.warn('scam-official-references:',err);list.textContent='Không tải được nguồn cảnh báo tham khảo.';});
const search=document.getElementById('scamSearch');if(search){window.handleSearch=()=>render(search.value,'',true);search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();render(search.value,'',true);}},true);}
document.querySelectorAll('[data-scam-category]').forEach(b=>b.addEventListener('click',()=>render('',b.dataset.scamCategory,true)));
})();
