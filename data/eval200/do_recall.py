"""Đo Context Recall@3 và @5 của phần tìm kiếm trên bộ 200 câu (data/eval200/cau_hoi_200.csv).

Chỉ gọi /api/search (tìm kiếm công khai, chỉ đọc). Không gọi trợ lý, không tốn lượt AI.

Chạy:
  python data/eval200/do_recall.py                     (tập dev, chỉ câu đã xác nhận tài liệu, web thật)
  python data/eval200/do_recall.py --ca-chua-xac-nhan  (tính cả câu chưa xác nhận: kết quả SƠ BỘ)
  python data/eval200/do_recall.py --tap test          (tập test: chỉ chạy khi đo chính thức, không dùng để sửa hệ thống)
  python data/eval200/do_recall.py --tap tat_ca
  python data/eval200/do_recall.py --may http://localhost:3000
  python data/eval200/do_recall.py --linh-vuc theo-cau (gửi kèm lĩnh vực của câu; mặc định ALL như người dùng chưa chọn)
  python data/eval200/do_recall.py --tu-kiem           (kiểm tra cách tính, không cần mạng)

Cách tính:
  - Thứ tự kết quả: danh sách chính (results) rồi tới tài liệu liên quan (related), như trợ lý đọc.
  - Câu một nguồn: trúng @k nếu có ít nhất một mã đúng trong k kết quả đầu.
  - Câu nhiều nguồn (NHIEU_NGUON): trúng @k khi có đủ các mã đúng; báo thêm tỉ lệ mã đúng tìm được.
  - Bỏ qua câu không có tai_lieu_dung (kho thiếu, ngoài phạm vi, ...).
  - Câu gọi lỗi (sau 3 lần gọi lại) không tính vào tỉ lệ, báo riêng số câu lỗi.

Kết quả ghi vào .agent-workspace/eval200/ (thư mục không đưa lên GitHub).
"""
import argparse, collections, csv, datetime, json, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

TEP = Path(__file__).with_name('cau_hoi_200.csv')
GOC_KHO = Path(__file__).resolve().parents[2]
THU_MUC_RA = GOC_KHO / '.agent-workspace' / 'eval200'
MAY_MAC_DINH = 'https://goc-dan-sinh.onrender.com'
SO_KET_QUA = 10  # lấy dư để còn xem thứ hạng khi trượt @5


def doc():
    with open(TEP, encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def ma_dung(dong):
    return [m.strip() for m in (dong.get('tai_lieu_dung') or '').split(';') if m.strip()]


def danh_sach_ma(phan_hoi):
    """Mã tài liệu theo thứ tự trợ lý đọc: kết quả chính rồi liên quan, bỏ trùng."""
    ra = []
    for muc in list(phan_hoi.get('results') or []) + list(phan_hoi.get('related') or []):
        ma = muc.get('businessCode')
        if ma and ma not in ra:
            ra.append(ma)
    return ra


def cham(tim_duoc, dung, k, nhieu_nguon):
    """Trả (trúng hay không, tỉ lệ mã đúng nằm trong k kết quả đầu)."""
    dau = set(tim_duoc[:k])
    so_trung = sum(1 for m in dung if m in dau)
    ti_le = so_trung / len(dung) if dung else 0.0
    trung = (so_trung == len(dung)) if nhieu_nguon else so_trung > 0
    return trung, ti_le


def thu_hang(tim_duoc, dung):
    """Thứ hạng (từ 1) của mã đúng đứng cao nhất; 0 nếu không thấy."""
    for i, m in enumerate(tim_duoc, 1):
        if m in dung:
            return i
    return 0


def tim(may, cau_hoi, linh_vuc, cho_lai=(5, 15, 30)):
    """Gọi /api/search; lỗi mạng hoặc 5xx (web gói miễn phí hay báo 502 khi bận) thì chờ rồi gọi lại."""
    for i, cho in enumerate((0,) + tuple(cho_lai)):
        time.sleep(cho)
        try:
            return _tim_mot_lan(may, cau_hoi, linh_vuc)
        except urllib.error.HTTPError as e:
            if e.code < 500 or i == len(cho_lai):
                raise
        except (urllib.error.URLError, TimeoutError):
            if i == len(cho_lai):
                raise


def _tim_mot_lan(may, cau_hoi, linh_vuc):
    tham_so = urllib.parse.urlencode({'q': cau_hoi, 'domain': linh_vuc, 'limit': str(SO_KET_QUA)})
    yeu_cau = urllib.request.Request(f'{may.rstrip("/")}/api/search?{tham_so}', headers={'User-Agent': 'gds-eval200-recall'})
    with urllib.request.urlopen(yeu_cau, timeout=90) as r:
        return json.loads(r.read().decode('utf-8'))


def tong_hop(ket_qua):
    def mot_nhom(tat_ca):
        loi = sum(1 for d in tat_ca if d['loi'])
        ds = [d for d in tat_ca if not d['loi']]  # câu gọi lỗi không tính vào tỉ lệ, báo riêng
        n = len(ds)
        if not n:
            return {'so_cau': 0, 'recall_at_3': 0.0, 'recall_at_5': 0.0, 'ti_le_ma_dung_at_5': 0.0, 'mrr': 0.0, 'loi_goi': loi}
        return {
            'so_cau': n,
            'recall_at_3': round(sum(d['trung_3'] for d in ds) / n, 4),
            'recall_at_5': round(sum(d['trung_5'] for d in ds) / n, 4),
            'ti_le_ma_dung_at_5': round(sum(d['ti_le_5'] for d in ds) / n, 4),
            'mrr': round(sum((1 / d['thu_hang']) if d['thu_hang'] else 0 for d in ds) / n, 4),
            'loi_goi': loi,
        }
    theo_nhom = collections.defaultdict(list)
    theo_linh_vuc = collections.defaultdict(list)
    for d in ket_qua:
        theo_nhom[d['nhom']].append(d)
        theo_linh_vuc[d['linh_vuc']].append(d)
    return {
        'chung': mot_nhom(ket_qua),
        'theo_nhom': {k: mot_nhom(v) for k, v in sorted(theo_nhom.items())},
        'theo_linh_vuc': {k: mot_nhom(v) for k, v in sorted(theo_linh_vuc.items())},
    }


def tu_kiem():
    assert danh_sach_ma({'results': [{'businessCode': 'A'}, {'businessCode': 'B'}], 'related': [{'businessCode': 'A'}, {'businessCode': 'C'}]}) == ['A', 'B', 'C']
    assert cham(['X', 'A', 'Y'], ['A'], 3, False) == (True, 1.0)
    assert cham(['X', 'Y', 'Z', 'A'], ['A'], 3, False) == (False, 0.0)
    assert cham(['A', 'X', 'B'], ['A', 'B'], 3, True) == (True, 1.0)
    assert cham(['A', 'X', 'Y', 'B'], ['A', 'B'], 3, True) == (False, 0.5)
    assert cham(['B', 'X'], ['A', 'B'], 5, False) == (True, 0.5)
    assert thu_hang(['X', 'Y', 'A'], ['A', 'B']) == 3 and thu_hang(['X'], ['A']) == 0
    d = lambda t3, t5, h, nhom='TRA_CUU_1_NGUON': {'nhom': nhom, 'linh_vuc': 'ADMIN', 'trung_3': t3, 'trung_5': t5, 'ti_le_5': 1.0 if t5 else 0.0, 'thu_hang': h, 'loi': ''}
    loi = dict(d(False, False, 0), loi='HTTPError 502')
    th = tong_hop([d(True, True, 1), d(False, True, 4), d(False, False, 0), loi])['chung']
    assert th['so_cau'] == 3 and th['loi_goi'] == 1
    assert th['recall_at_3'] == round(1 / 3, 4) and th['recall_at_5'] == round(2 / 3, 4) and th['mrr'] == round((1 + 0.25) / 3, 4)
    dong = doc()
    assert len(dong) == 200 and all('tai_lieu_dung' in x for x in dong)
    print('PASS do_recall tu kiem: 10 kiem tra cach tinh + doc duoc 200 cau.')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--tap', choices=['dev', 'test', 'tat_ca'], default='dev')
    p.add_argument('--may', default=MAY_MAC_DINH, help='Địa chỉ máy chủ (mặc định: web thật)')
    p.add_argument('--linh-vuc', choices=['ALL', 'theo-cau'], default='ALL')
    p.add_argument('--ca-chua-xac-nhan', action='store_true', help='Tính cả câu chưa xác nhận tài liệu (kết quả sơ bộ)')
    p.add_argument('--nghi', type=float, default=1.5, help='Số giây nghỉ giữa hai lần gọi (tránh dồn tải lên web thật)')
    p.add_argument('--tu-kiem', action='store_true')
    a = p.parse_args()
    if a.tu_kiem:
        return tu_kiem()

    tat_ca = doc()
    chon = [d for d in tat_ca if ma_dung(d) and (a.tap == 'tat_ca' or d['tap'] == a.tap)]
    chua_xn = [d for d in chon if not (d.get('da_xac_nhan_tai_lieu') or '').strip()]
    if not a.ca_chua_xac_nhan:
        chon = [d for d in chon if (d.get('da_xac_nhan_tai_lieu') or '').strip()]
    if not chon:
        print(f'Không có câu nào để đo trong tập "{a.tap}": {len(chua_xn)} câu có tài liệu dự kiến nhưng chưa ai xác nhận.')
        print('Xác nhận trên trang kiểm tra rồi gộp (README mục 6), hoặc thêm --ca-chua-xac-nhan để đo sơ bộ.')
        return 1
    so_bo = any(not (d.get('da_xac_nhan_tai_lieu') or '').strip() for d in chon)

    print(f'Đo {len(chon)} câu, tập {a.tap}, máy {a.may}, lĩnh vực {a.linh_vuc}' + (' (SƠ BỘ: có câu chưa xác nhận tài liệu)' if so_bo else ''))
    ket_qua = []
    for i, d in enumerate(chon, 1):
        dung = ma_dung(d)
        nhieu = d['nhom'] == 'NHIEU_NGUON'
        loi, tim_duoc = '', []
        try:
            tim_duoc = danh_sach_ma(tim(a.may, d['cau_hoi'], d['linh_vuc'] if a.linh_vuc == 'theo-cau' else 'ALL'))
        except Exception as e:  # ghi lỗi, tính là trượt, không dừng cả lượt đo
            loi = f'{type(e).__name__}: {e}'[:200]
        t3, _ = cham(tim_duoc, dung, 3, nhieu)
        t5, ti_le_5 = cham(tim_duoc, dung, 5, nhieu)
        ket_qua.append({
            'id': d['id'], 'nhom': d['nhom'], 'linh_vuc': d['linh_vuc'], 'tap': d['tap'],
            'da_xac_nhan': bool((d.get('da_xac_nhan_tai_lieu') or '').strip()),
            'tai_lieu_dung': ';'.join(dung), 'top5': ';'.join(tim_duoc[:5]),
            'trung_3': t3, 'trung_5': t5, 'ti_le_5': round(ti_le_5, 4), 'thu_hang': thu_hang(tim_duoc, dung), 'loi': loi,
        })
        print(f'  [{i}/{len(chon)}] {d["id"]}: @3 {"đạt" if t3 else "-"}  @5 {"đạt" if t5 else "-"}' + (f'  LỖI {loi}' if loi else ''))
        time.sleep(a.nghi)

    th = tong_hop(ket_qua)
    c = th['chung']
    print(f'\nRecall@3 = {c["recall_at_3"]:.1%}   Recall@5 = {c["recall_at_5"]:.1%}   MRR = {c["mrr"]:.3f}   ({c["so_cau"]} câu tính được; {c["loi_goi"]} câu gọi lỗi, không tính)')
    if c['loi_goi']:
        print('  Có câu gọi lỗi: chạy lại sau ít phút hoặc tăng --nghi.')
    for ten, nhom in (('Theo nhóm', th['theo_nhom']), ('Theo lĩnh vực', th['theo_linh_vuc'])):
        print(ten + ':')
        for k, v in nhom.items():
            print(f'  {k:18} {v["so_cau"]:4} câu   @3 {v["recall_at_3"]:.1%}   @5 {v["recall_at_5"]:.1%}')

    THU_MUC_RA.mkdir(parents=True, exist_ok=True)
    nhan = datetime.datetime.now().strftime('%Y%m%d_%H%M')
    duoi = f'{a.tap}_{"sobo_" if so_bo else ""}{nhan}'
    with open(THU_MUC_RA / f'recall_{duoi}.csv', 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, list(ket_qua[0].keys()))
        w.writeheader()
        w.writerows(ket_qua)
    with open(THU_MUC_RA / f'recall_{duoi}.json', 'w', encoding='utf-8') as f:
        json.dump({'thoi_diem': nhan, 'may': a.may, 'tap': a.tap, 'linh_vuc': a.linh_vuc, 'so_bo': so_bo,
                   'ghi_chu': 'Chỉ đo phần tìm kiếm (/api/search), không có AI.', **th}, f, ensure_ascii=False, indent=2)
    print(f'\nĐã ghi: {THU_MUC_RA / ("recall_" + duoi + ".csv")} và tệp .json cùng tên.')
    return 0


if __name__ == '__main__':
    sys.exit(main() or 0)
