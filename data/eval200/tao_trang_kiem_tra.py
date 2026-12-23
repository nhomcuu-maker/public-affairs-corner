"""Tạo trang kiểm tra tài liệu cho bộ 200 câu hỏi.

Chạy:  python data/eval200/tao_trang_kiem_tra.py
Kết quả: .agent-workspace/eval200/trang_kiem_tra.html (không đưa lên GitHub).

Trang lấy nội dung tài liệu đang công bố trên web thật (chỉ đọc API công khai), đặt cạnh từng câu hỏi.
Người kiểm tra đọc, chọn "Có đáp án / Một phần / Không có", dán đoạn căn cứ, rồi bấm "Tải kết quả".
Gộp kết quả vào cau_hoi_200.csv bằng:  python data/eval200/kiem_tra_bo_cau_hoi.py --gop <tệp kết quả>
"""
import csv, json, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

GOC = 'https://goc-dan-sinh.onrender.com'
THU_MUC = Path(__file__).resolve().parent
RA = THU_MUC.parent.parent / '.agent-workspace' / 'eval200' / 'trang_kiem_tra.html'


def lay(duong_dan):
    for lan in range(3):  # web gói miễn phí hay báo lỗi tạm thời, nên gọi lại
        try:
            with urllib.request.urlopen(GOC + duong_dan, timeout=60) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code < 500 and e.code != 429:
                return None
        except Exception:
            pass
        if lan < 2:
            time.sleep(3 * (lan + 1))
    return None


def tai_lieu(ma):
    c = lay('/api/content/' + ma) or {}
    p = lay('/api/procedures/' + ma) if c.get('kind') in (None, 'procedure') else None
    p = p if isinstance(p, dict) and p.get('businessCode') else {}
    g = {**c, **{k: v for k, v in p.items() if v}}
    if not g.get('title'):
        return {'ma': ma, 'loi': 'Không đọc được tài liệu này trên web (có thể đã gỡ công bố).'}
    phan = []
    for nhan, k in [('Tóm tắt', 'summary'), ('Nội dung', 'bodyMarkdown'), ('Đối tượng, điều kiện', 'eligibilityNote'),
                    ('Thời hạn giải quyết', 'processingTime'), ('Kết quả', 'resultDescription')]:
        if g.get(k):
            phan.append([nhan, g[k]])
    for s in g.get('steps') or []:
        phan.append([f"Bước {s.get('stepNo')}: {s.get('title') or ''}", s.get('instruction') or ''])
    for nhan, k in [('Giấy tờ', 'requirements'), ('Lệ phí', 'fees'), ('Nơi nộp', 'offices')]:
        for x in g.get(k) or []:
            phan.append([nhan, json.dumps(x, ensure_ascii=False)])
    return {'ma': ma, 'ten': g['title'], 'phan': phan,
            'nguon': [[s.get('title'), s.get('url')] for s in g.get('sources') or []],
            'hieu_luc': (g.get('validity') or {}).get('label')}


def main():
    sys.stdout.reconfigure(encoding='utf-8')  # tránh lỗi chữ tiếng Việt trên Windows
    with open(THU_MUC / 'cau_hoi_200.csv', encoding='utf-8-sig', newline='') as f:
        dong = [d for d in csv.DictReader(f) if d['tai_lieu_dung'] and d['nhom'] != 'BIEN_THE']
    ma = sorted({x for d in dong for x in d['tai_lieu_dung'].split(';')})
    print(f'Đang đọc {len(ma)} tài liệu từ web thật...')
    lay('/api/health')  # đánh thức web nếu đang ngủ
    with ThreadPoolExecutor(4) as nhom:  # chỉ 4 lượt cùng lúc để không làm quá tải web
        tl = dict(zip(ma, nhom.map(tai_lieu, ma)))
    loi = [m for m, v in tl.items() if v.get('loi')]
    cau = [{k: d[k] for k in ['id', 'nhom', 'linh_vuc', 'cau_hoi', 'hanh_vi_mong_doi', 'tai_lieu_dung', 'doan_can_cu', 'da_xac_nhan_tai_lieu']}
           for d in dong]
    du_lieu = json.dumps({'cau': cau, 'tl': tl}, ensure_ascii=False).replace('</', '<\\/')
    mau = (THU_MUC / 'trang_kiem_tra_mau.html').read_text(encoding='utf-8')
    RA.parent.mkdir(parents=True, exist_ok=True)
    RA.write_text(mau.replace('/*DU_LIEU*/null', du_lieu), encoding='utf-8')
    print(f'Đã tạo {RA} ({len(cau)} câu cần kiểm tra).')
    if loi:
        print('Không đọc được:', ', '.join(loi))


if __name__ == '__main__':
    main()
