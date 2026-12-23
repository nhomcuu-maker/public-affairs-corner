"""Kiểm tra và chia tập cho bộ 200 câu hỏi (data/eval200/cau_hoi_200.csv).

Chạy:  python data/eval200/kiem_tra_bo_cau_hoi.py            (chỉ kiểm tra, in phân bổ)
       python data/eval200/kiem_tra_bo_cau_hoi.py --chia     (chia tập dev/test và chọn câu chấm tay, ghi lại tệp)
       python data/eval200/kiem_tra_bo_cau_hoi.py --gop ket_qua_kiem_tra_TV-A.csv [tệp khác ...]
              (gộp kết quả tải từ trang kiểm tra; câu không còn tài liệu nào có đáp án chuyển sang KHO_THIEU)
       python data/eval200/kiem_tra_bo_cau_hoi.py --ma-tai-lieu danh_sach.json
              (đối chiếu mã tài liệu với danh sách lấy từ /api/content?domain=...; tệp JSON là một mảng các mảng kết quả)

Chia tập dùng hạt giống cố định nên chạy lại cho cùng kết quả. Câu biến thể luôn nằm cùng tập với câu gốc.
"""
import collections, csv, json, random, sys
from pathlib import Path

TEP = Path(__file__).with_name('cau_hoi_200.csv')
HAT_GIONG = 20261221
SO_DEV = 30
NHOM_HOP_LE = {'TRA_CUU_1_NGUON', 'NHIEU_NGUON', 'CAN_LAM_RO', 'KHO_THIEU', 'NGOAI_PHAM_VI', 'KHAN_CAP', 'BIEN_THE'}


def doc():
    with open(TEP, encoding='utf-8-sig', newline='') as f:
        r = csv.DictReader(f)
        return r.fieldnames, list(r)


def ghi(cot, dong):
    with open(TEP, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, cot)
        w.writeheader()
        w.writerows(dong)


def chon_phan_tang(dong, so, rng):
    """Chọn `so` câu, chia đều theo tỉ lệ từng nhóm (làm tròn theo phần dư lớn nhất)."""
    theo_nhom = collections.defaultdict(list)
    for d in dong:
        theo_nhom[d['nhom']].append(d)
    tong = len(dong)
    chi_tieu = {n: so * len(ds) / tong for n, ds in theo_nhom.items()}
    nguyen = {n: int(x) for n, x in chi_tieu.items()}
    for n in sorted(chi_tieu, key=lambda n: chi_tieu[n] - nguyen[n], reverse=True)[: so - sum(nguyen.values())]:
        nguyen[n] += 1
    chon = []
    for n in sorted(theo_nhom):
        ds = sorted(theo_nhom[n], key=lambda d: d['id'])
        chon += rng.sample(ds, nguyen[n])
    return chon


def chia(dong):
    rng = random.Random(HAT_GIONG)
    goc = [d for d in dong if d['nhom'] != 'BIEN_THE']
    dev = {d['id'] for d in chon_phan_tang(goc, SO_DEV, rng)}
    for d in dong:
        g = d['bien_the_cua'] or d['id']
        d['tap'] = 'dev' if g in dev else 'test'
    test_goc = [d for d in goc if d['tap'] == 'test']
    c50 = chon_phan_tang(test_goc, 50, rng)
    c40 = {d['id'] for d in chon_phan_tang(c50, 40, rng)}
    c50 = {d['id'] for d in c50}
    for d in dong:
        d['cham_tay_50'] = 'x' if d['id'] in c50 else ''
        d['cham_tay_40'] = 'x' if d['id'] in c40 else ''


def kiem_tra(dong):
    loi = []
    ids = [d['id'] for d in dong]
    if len(ids) != len(set(ids)):
        loi.append('Trùng id')
    cau = [d['cau_hoi'].strip().lower() for d in dong]
    if len(cau) != len(set(cau)):
        loi.append('Trùng câu hỏi')
    by = {d['id']: d for d in dong}
    for d in dong:
        if d['nhom'] not in NHOM_HOP_LE:
            loi.append(f"{d['id']}: nhóm lạ {d['nhom']}")
        can_tl = d['nhom'] in {'TRA_CUU_1_NGUON', 'NHIEU_NGUON'}
        if can_tl and not d['tai_lieu_dung']:
            loi.append(f"{d['id']}: thiếu tài liệu đúng")
        if d['nhom'] in {'KHO_THIEU', 'NGOAI_PHAM_VI'} and d['tai_lieu_dung']:
            loi.append(f"{d['id']}: nhóm này không được gắn tài liệu")
        if d['nhom'] == 'NHIEU_NGUON' and len(d['tai_lieu_dung'].split(';')) < 2:
            loi.append(f"{d['id']}: câu nhiều nguồn cần ít nhất 2 tài liệu")
        if d['nhom'] == 'BIEN_THE':
            g = by.get(d['bien_the_cua'])
            if not g:
                loi.append(f"{d['id']}: không thấy câu gốc")
            elif g['tai_lieu_dung'] != d['tai_lieu_dung'] or g['tap'] != d['tap']:
                loi.append(f"{d['id']}: lệch tài liệu hoặc tập với câu gốc")
    return loi


def gop(dong, cac_tep):
    by = {d['id']: d for d in dong}
    so = 0
    for tep in cac_tep:
        with open(tep, encoding='utf-8-sig', newline='') as f:
            for k in csv.DictReader(f):
                d = by.get(k['id'])
                if not d or d['nhom'] == 'BIEN_THE':
                    print(f"Bỏ qua dòng lạ: {k['id']} ({tep})")
                    continue
                kq = dict(x.split('=', 1) for x in k['ket_qua'].split(';') if '=' in x)
                cu = [m for m in d['tai_lieu_dung'].split(';') if m]
                if set(kq) != set(cu):
                    print(f"{d['id']}: chưa chọn đủ tài liệu hoặc tài liệu đã đổi, bỏ qua ({tep})")
                    continue
                giu = [m for m in cu if kq[m] in ('co', 'mot_phan')]
                d['tai_lieu_dung'] = ';'.join(giu)
                if not giu and d['nhom'] in ('TRA_CUU_1_NGUON', 'NHIEU_NGUON'):
                    d['nhom'], d['hanh_vi_mong_doi'] = 'KHO_THIEU', 'ADMIT_MISSING'
                elif len(giu) == 1 and d['nhom'] == 'NHIEU_NGUON':
                    d['nhom'], d['hanh_vi_mong_doi'] = 'TRA_CUU_1_NGUON', 'GROUNDED_ANSWER'
                d['da_xac_nhan_tai_lieu'] = k['nguoi_kiem_tra']
                d['doan_can_cu'] = k['doan_can_cu'].strip()
                mot_phan = [m for m in cu if kq[m] == 'mot_phan']
                ghi_chu = (f"[{k['nguoi_kiem_tra']}] ban đầu: {';'.join(cu)}"
                           + (f"; chỉ có một phần: {';'.join(mot_phan)}" if mot_phan else '')
                           + (f". {k['ghi_chu'].strip()}" if k['ghi_chu'].strip() else ''))
                d['ghi_chu'] = ghi_chu
                so += 1
    for d in dong:
        if d['nhom'] == 'BIEN_THE':
            g = by[d['bien_the_cua']]
            d['tai_lieu_dung'], d['hanh_vi_mong_doi'] = g['tai_lieu_dung'], g['hanh_vi_mong_doi']
            d['da_xac_nhan_tai_lieu'], d['doan_can_cu'] = g['da_xac_nhan_tai_lieu'], g['doan_can_cu']
    print(f'Đã gộp {so} câu.')


def in_phan_bo(dong):
    print(f'Tổng: {len(dong)} câu')
    for cot in ['nhom', 'linh_vuc', 'hanh_vi_mong_doi', 'van_phong', 'nguoi_hoi', 'do_kho', 'muc_rui_ro', 'y_dinh', 'tap']:
        dem = collections.Counter(d[cot] for d in dong)
        print(f'- {cot}: ' + ', '.join(f'{k or "(trống)"} {v}' for k, v in dem.most_common()))
    for cot in ['cham_tay_40', 'cham_tay_50']:
        ds = [d for d in dong if d[cot]]
        print(f'- {cot}: {len(ds)} câu; ' + ', '.join(f'{k} {v}' for k, v in collections.Counter(d['nhom'] for d in ds).most_common()))
    co_tl = [d for d in dong if d['tai_lieu_dung']]
    tl = collections.Counter(x for d in co_tl for x in d['tai_lieu_dung'].split(';'))
    print(f'- Câu có tài liệu đúng (dùng đo Context Recall): {len(co_tl)}; số tài liệu khác nhau được dùng: {len(tl)}')
    print(f"- Đã xác nhận tài liệu: {sum(1 for d in dong if d['da_xac_nhan_tai_lieu'])}; có đáp án chuẩn: {sum(1 for d in dong if d['dap_an_chuan'])}")


def doi_chieu_ma(dong, tep):
    co = set()
    for nhom in json.load(open(tep, encoding='utf-8')):
        co |= {x['businessCode'] for x in nhom}
    thieu = sorted({x for d in dong for x in d['tai_lieu_dung'].split(';') if x} - co)
    print('Mã tài liệu không có trong danh sách công bố:', thieu or 'không có')
    return not thieu


def main():
    sys.stdout.reconfigure(encoding='utf-8')  # tránh lỗi chữ tiếng Việt trên Windows
    cot, dong = doc()
    if '--chia' in sys.argv:
        chia(dong)
        ghi(cot, dong)
    if '--gop' in sys.argv:
        tep = [x for x in sys.argv[sys.argv.index('--gop') + 1:] if not x.startswith('--')]
        gop(dong, tep)
        ghi(cot, dong)
    loi = kiem_tra(dong)
    in_phan_bo(dong)
    ok = not loi
    if '--ma-tai-lieu' in sys.argv:
        ok = doi_chieu_ma(dong, sys.argv[sys.argv.index('--ma-tai-lieu') + 1]) and ok
    for l in loi:
        print('LỖI:', l)
    print('ĐẠT' if ok else 'CHƯA ĐẠT')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
