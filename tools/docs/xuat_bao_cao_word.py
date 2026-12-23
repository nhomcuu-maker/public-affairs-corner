"""Xuất báo cáo đồ án từ docs/BAO_CAO_DO_AN.md sang Word theo quy cách Phụ lục 8 của Khoa.

Cách dùng (trong thư mục dự án):
    .venv/Scripts/python.exe tools/docs/xuat_bao_cao_word.py
Kết quả: docs/BAO_CAO_DO_AN.docx. Trên Windows có Word, công cụ tự cập nhật mục lục, số trang và in ra số trang.
Thêm --pdf <tệp.pdf> để xuất kèm PDF; thêm --ra <tệp.docx> để ghi ra chỗ khác; --khong-word để bỏ qua Word.

LƯU Ý: mỗi lần chạy sẽ ghi đè tệp .docx. Họ tên, MSSV, tên GVHD chỉ điền trong bản Word nộp, lưu bằng TÊN KHÁC
và để ngoài kho mã (kho công khai).
Cần: pip install python-docx
"""
import argparse, os, re, sys
from pathlib import Path
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH as CAN, WD_LINE_SPACING
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

GOC = Path(__file__).resolve().parents[2]
NGUON = GOC / 'docs' / 'BAO_CAO_DO_AN.md'
M = 'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"'
FONT = 'Times New Roman'


# ---------- Công thức: một phần nhỏ của LaTeX sang công thức Word ----------
def cong_thuc(tex):
    vt = 0
    KY = {r'\in': '∈', r'\cdot': '·', r'\pm': '±', r'\kappa': 'κ', r'\sum': '∑'}

    def chu(s):
        s = s.replace('&', '&amp;').replace('<', '&lt;')
        return f'<m:r><m:rPr/><w:rPr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/><w:sz w:val="34"/></w:rPr><m:t xml:space="preserve">{s}</m:t></m:r>'

    def nhom():
        nonlocal vt
        while tex[vt] == ' ':
            vt += 1
        if tex[vt] == '{':
            vt += 1
            ra = day('}')
            vt += 1
            return ra
        return mot()

    def mot():
        nonlocal vt
        if tex[vt] == '\\':
            ten = re.match(r'\\[a-z]+', tex[vt:])[0]
            vt += len(ten)
            if ten == r'\frac':
                a = nhom(); b = nhom()
                return f'<m:f><m:num>{a}</m:num><m:den>{b}</m:den></m:f>'
            if ten == r'\sqrt':
                return f'<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>{nhom()}</m:e></m:rad>'
            return chu(KY[ten])
        t = re.match(r'[A-Za-z]+|[\d,.]+|.', tex[vt:])[0]
        vt += len(t)
        return chu(t)

    def day(dung):
        nonlocal vt
        ra = ''
        while vt < len(tex) and tex[vt] != dung:
            if tex[vt] == ' ':
                vt += 1
                continue
            goc = mot()
            sub = sup = None
            while vt < len(tex) and tex[vt] in '_^':
                k = tex[vt]; vt += 1
                if k == '_': sub = nhom()
                else: sup = nhom()
            if sub and sup: goc = f'<m:sSubSup><m:e>{goc}</m:e><m:sub>{sub}</m:sub><m:sup>{sup}</m:sup></m:sSubSup>'
            elif sub and '∑' in goc: goc = f'<m:limLow><m:e>{goc}</m:e><m:lim>{sub}</m:lim></m:limLow>'
            elif sub: goc = f'<m:sSub><m:e>{goc}</m:e><m:sub>{sub}</m:sub></m:sSub>'
            elif sup: goc = f'<m:sSup><m:e>{goc}</m:e><m:sup>{sup}</m:sup></m:sSup>'
            ra += goc
        return ra
    return parse_xml(f'<m:oMath {M}>{day(chr(0))}</m:oMath>')


# ---------- Trợ giúp Word ----------
def truong(p, ma, hien='', an=False):
    """Chèn một trường Word (mục lục, số trang, SEQ)."""
    for loai in ('begin', None, 'separate', 'chu', 'end'):
        r = p.add_run()
        if loai in ('begin', 'separate', 'end'):
            e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), loai); r._r.append(e)
        elif loai is None:
            e = OxmlElement('w:instrText'); e.set(qn('xml:space'), 'preserve'); e.text = ma; r._r.append(e)
        else:
            r.text = hien
        yield r


def them_truong(p, ma, hien=''):
    return list(truong(p, ma, hien))


def dat_font(style, co, dam=False, nghieng=False):
    f = style.font
    f.name, f.size, f.bold, f.italic = FONT, Pt(co), dam, nghieng
    f.color.rgb = RGBColor(0, 0, 0)
    rf = style.element.get_or_add_rPr().get_or_add_rFonts()
    for k in ('w:ascii', 'w:hAnsi', 'w:eastAsia', 'w:cs'): rf.set(qn(k), FONT)
    for k in ('w:asciiTheme', 'w:hAnsiTheme', 'w:eastAsiaTheme', 'w:cstheme'):
        if rf.get(qn(k)) is not None: del rf.attrib[qn(k)]


def dat_doan(style, can=CAN.JUSTIFY, truoc=6, sau=0, dong=1.25, thut=None, giu=False):
    d = style.paragraph_format
    d.alignment, d.space_before, d.space_after = can, Pt(truoc), Pt(sau)
    d.line_spacing_rule, d.line_spacing = WD_LINE_SPACING.MULTIPLE, dong
    d.first_line_indent = Cm(thut) if thut else Cm(0)
    d.keep_with_next = giu
    d.widow_control = True


def chu_dinh_dang(p, s, co=None):
    """**đậm**, *nghiêng*, `mã`, <liên kết>, [chữ](liên kết). Chỗ `[...]` nhóm cần điền được tô vàng."""
    for t in re.split(r'(\*\*.+?\*\*|`[^`]+`|\*[^*\s][^*]*\*|<https?://[^>]+>|\[[^\]]+\]\([^)]+\))', s):
        if not t: continue
        if t.startswith('**'):
            truoc = len(p.runs); chu_dinh_dang(p, t[2:-2], co)
            for r in p.runs[truoc:]: r.bold = True
            continue
        if t[0] == '`':
            r = p.add_run(t[1:-1])
            if t[1] == '[' and not re.fullmatch(r'\[[A-Z_]+\]', t[1:-1]): r.font.highlight_color = 7
        elif t[0] == '*' and len(t) > 2: r = p.add_run(t[1:-1]); r.italic = True
        elif t[0] == '<' and t.startswith('<http'): r = p.add_run(t[1:-1])
        elif t[0] == '[' and '](' in t: r = p.add_run(re.match(r'\[([^\]]+)\]', t)[1])
        else: r = p.add_run(t)
        if co: r.font.size = Pt(co)


class BaoCao:
    def __init__(self):
        self.d = Document()
        self.dem = {'Bang': 0, 'Hinh': 0}
        s = self.d.styles
        dat_font(s['Normal'], 13); dat_doan(s['Normal'], thut=1)
        dat_font(s['Heading 1'], 14, True); dat_doan(s['Heading 1'], CAN.CENTER, 0, 12, 1.25, giu=True)
        for n, truoc in ((2, 12), (3, 9), (4, 6)):
            dat_font(s[f'Heading {n}'], 13, True); dat_doan(s[f'Heading {n}'], truoc=truoc, sau=0, giu=True)
        for ten, co, dam, ng, can, truoc, sau, giu in (
                ('Ten bang', 13, True, False, CAN.CENTER, 10, 4, True), ('Ten hinh', 13, True, False, CAN.CENTER, 4, 8, False),
                ('Trong bang', 11, False, False, CAN.LEFT, 2, 2, False), ('Hinh', 13, False, False, CAN.CENTER, 8, 0, True),
                ('Bia', 14, True, False, CAN.CENTER, 6, 0, False), ('Tham khao', 13, False, False, CAN.JUSTIFY, 4, 0, False),
                ('Dau trang khong muc luc', 14, True, False, CAN.CENTER, 0, 12, True), ('Danh sach', 13, False, False, CAN.JUSTIFY, 4, 0, False)):
            k = s.add_style(ten, 1); k.base_style = s['Normal']
            dat_font(k, co, dam, ng); dat_doan(k, can, truoc, sau, 1.25 if ten == 'Danh sach' else 1.0, giu=giu)
        s['Tham khao'].paragraph_format.left_indent = Cm(1); s['Tham khao'].paragraph_format.first_line_indent = Cm(-1)
        s['Danh sach'].paragraph_format.left_indent = Cm(1.2); s['Danh sach'].paragraph_format.first_line_indent = Cm(-0.6)
        for i in (1, 2, 3):
            k = s.add_style(f'TOC {i}', 1) if f'TOC {i}' not in [x.name for x in s] else s[f'TOC {i}']
            k.base_style = s['Normal']; dat_font(k, 13, i == 1); dat_doan(k, CAN.LEFT, 3, 0, 1.0)
            k.paragraph_format.left_indent = Cm(.6 * (i - 1)); k.paragraph_format.right_indent = Cm(.8)
            k.paragraph_format.tab_stops.add_tab_stop(Cm(16), 2, 1)
        k = s.add_style('Table of Figures', 1); k.base_style = s['Normal']; dat_font(k, 13); dat_doan(k, CAN.LEFT, 3, 0, 1.0)
        k.paragraph_format.right_indent = Cm(.8); k.paragraph_format.tab_stops.add_tab_stop(Cm(16), 2, 1)
        self.kho(self.d.sections[0])
        lang = OxmlElement('w:lang'); lang.set(qn('w:val'), 'vi-VN'); s['Normal'].element.get_or_add_rPr().append(lang)

    def kho(self, sec):
        sec.page_width, sec.page_height = Cm(21), Cm(29.7)
        sec.top_margin = sec.bottom_margin = sec.right_margin = Cm(2); sec.left_margin = Cm(3)
        sec.header_distance = sec.footer_distance = Cm(1)

    def phan(self, kieu, dau=None):
        """Phần mới có cách đánh số trang riêng: 'lowerRoman', 'decimal' hoặc None (không đánh số)."""
        sec = self.d.add_section(WD_SECTION.NEW_PAGE); self.kho(sec)
        sec.footer.is_linked_to_previous = False
        p = sec.footer.paragraphs[0]; p.alignment = CAN.CENTER; p.paragraph_format.first_line_indent = Cm(0)
        for x in list(p.runs): x._r.getparent().remove(x._r)
        cu = sec._sectPr.find(qn('w:pgNumType'))
        if cu is not None: sec._sectPr.remove(cu)
        if kieu:
            them_truong(p, 'PAGE', '1')
            e = OxmlElement('w:pgNumType'); e.set(qn('w:fmt'), kieu)
            if dau: e.set(qn('w:start'), str(dau))
            sec._sectPr.append(e)

    def doan(self, s, style=None, co=None):
        p = self.d.add_paragraph(style=style); chu_dinh_dang(p, s, co); return p

    def muc_luc(self, ma, ten=None, style='Dau trang khong muc luc'):
        if ten: self.d.add_paragraph(ten, style=style)
        p = self.d.add_paragraph(); p.paragraph_format.first_line_indent = Cm(0)
        them_truong(p, ma, 'Mở bằng Word, bấm Ctrl+A rồi F9 để cập nhật.')

    def ten(self, loai, s):
        """Chú thích bảng, hình; trường SEQ ẩn số để Word lập được danh mục."""
        p = self.d.add_paragraph(style='Ten bang' if loai == 'Bang' else 'Ten hinh')
        m = re.match(r'(Bảng|Hình) ([A-Z\d]+)\.(\d+)\.\s*(.+)', s)
        p.add_run(f'{m[1]} {m[2]}.')
        them_truong(p, f'SEQ {loai} \\* ARABIC \\r {m[3]}', m[3])
        p.add_run('. '); chu_dinh_dang(p, m[4])

    def bang(self, dong):
        o = [[x.strip() for x in re.split(r'(?<!\\)\|', h.strip().strip('|'))] for h in dong]
        o = [o[0]] + o[2:]
        n = len(o[0]); t = self.d.add_table(len(o), n); t.style = 'Table Grid'; t.alignment = WD_TABLE_ALIGNMENT.CENTER
        t.autofit = False
        sach = lambda x: re.sub(r'[*`]', '', x)
        # Chia bề rộng theo độ dài chữ, nhưng từ dài nhất trong cột phải nằm gọn trên một dòng.
        toi_thieu = [min(6.2, max(max((len(w) * (.27 if w.isupper() else .205) for w in sach(h[i]).split()), default=1) for h in o) + .5) for i in range(n)]
        nang = [max(4, sum(min(len(sach(h[i])), 160) for h in o) / len(o)) ** .75 for i in range(n)]
        rong = [16 * x / sum(nang) for x in nang]
        for _ in range(20):
            thieu = [i for i in range(n) if rong[i] < toi_thieu[i] - 1e-6]
            if not thieu: break
            du = [i for i in range(n) if i not in thieu and rong[i] > toi_thieu[i]]
            can = sum(toi_thieu[i] - rong[i] for i in thieu)
            for i in thieu: rong[i] = toi_thieu[i]
            tong = sum(rong[i] - toi_thieu[i] for i in du) or 1
            for i in du: rong[i] -= can * (rong[i] - toi_thieu[i]) / tong
        he = 16 / sum(rong); rong = [r * he for r in rong]
        for g, r in zip(t._tbl.tblGrid.findall(qn('w:gridCol')), rong): g.set(qn('w:w'), str(int(r * 567)))
        for i, h in enumerate(o):
            tr = t.rows[i]._tr.get_or_add_trPr()
            tr.append(OxmlElement('w:cantSplit'))
            if i == 0: tr.append(OxmlElement('w:tblHeader'))
            for j in range(n):
                c = t.cell(i, j); c.width = Cm(rong[j]); p = c.paragraphs[0]; p.style = 'Trong bang'
                chu_dinh_dang(p, h[j] if j < len(h) else '')
                if i == 0:
                    p.alignment = CAN.CENTER
                    for r in p.runs: r.bold = True
                    e = OxmlElement('w:shd'); e.set(qn('w:val'), 'clear'); e.set(qn('w:fill'), 'E8EDF4'); c._tc.get_or_add_tcPr().append(e)
                if i < min(3, len(o) - 1): p.paragraph_format.keep_with_next = True
        sau = self.d.add_paragraph(); sau.paragraph_format.space_before = Pt(0); sau.paragraph_format.line_spacing = .5

    def hinh(self, duong, ten):
        from docx.image.image import Image
        im = Image.from_file(str(duong)); ty = im.px_height / im.px_width
        rong = 9 if 'di-dong' in duong.name else 16
        cao = 9.8 if duong.name.startswith(('trang', 'thu', 'lua', 'tro', 'di')) else 15.5
        if rong * ty > cao: rong = cao / ty
        p = self.d.add_paragraph(style='Hinh'); p.add_run().add_picture(str(duong), width=Cm(rong))
        p._p.xpath('.//wp:docPr')[0].set('descr', ten)
        self.ten('Hinh', ten)


def tao(ra):
    chu = NGUON.read_text(encoding='utf-8')
    chu = re.sub(r'<!-- MUC_LUC -->.*?<!-- HET_MUC_LUC -->', '<!-- MUC_LUC -->', chu, flags=re.S)
    bia = re.search(r'<!-- BIA -->(.*?)<!-- HET_BIA -->', chu, re.S)[1]
    than = chu.split('<!-- HET_BIA -->', 1)[1]
    b = BaoCao(); d = b.d
    d.core_properties.title = 'Báo cáo đồ án tốt nghiệp Góc Dân Sinh'; d.core_properties.author = ''

    def trang_bia(lot):
        ds = [x.strip() for x in bia.split('\n\n') if x.strip()]
        for i, x in enumerate(ds):
            p = b.doan(x, 'Bia')
            if not x.startswith('**'):
                p.alignment = CAN.CENTER if x.startswith('Thành phố') else CAN.LEFT
                for r in p.runs: r.bold = x.startswith('Thành phố'); r.font.size = Pt(13)
                if not x.startswith('Thành phố'): p.paragraph_format.left_indent = Cm(3)
            if x.startswith('**ĐỒ ÁN'): p.paragraph_format.space_before = Pt(90); [setattr(r.font, 'size', Pt(18)) for r in p.runs]
            if x.startswith('**XÂY'): p.paragraph_format.space_before = Pt(24); p.paragraph_format.line_spacing = 1.25; [setattr(r.font, 'size', Pt(16)) for r in p.runs]
            if x.startswith('Giảng viên'): p.paragraph_format.space_before = Pt(48)
            if x.startswith('Thành phố'):
                if lot:
                    t = d.add_table(1, 2); t.alignment = WD_TABLE_ALIGNMENT.CENTER
                    for c, s in zip(t.rows[0].cells, ('Xác nhận của đơn vị thực tập (nếu có)\n(Ký, ghi rõ họ tên)', 'Xác nhận của GVHDĐA\n(Ký, ghi rõ họ tên)')):
                        c.paragraphs[0].style = 'Trong bang'; c.paragraphs[0].alignment = CAN.CENTER; c.paragraphs[0].paragraph_format.space_before = Pt(18); c.paragraphs[0].add_run(s).font.size = Pt(13)
                    p._p.getparent().remove(p._p); d.element.body.insert(len(d.element.body) - 1, p._p)
                p.paragraph_format.space_before = Pt(70)
    trang_bia(False)
    sec = d.add_section(WD_SECTION.NEW_PAGE); b.kho(sec); trang_bia(True)
    b.phan('lowerRoman', 3)

    dong = than.split('\n'); i = 0; dau = True; che_do = 'dau'
    while i < len(dong):
        x = dong[i].rstrip(); i += 1
        if not x or x == '---': continue
        if x == '<!-- MUC_LUC -->':
            b.muc_luc(r'TOC \o "1-3" \h \z \u', 'MỤC LỤC'); dau = False; continue
        if x == '<!-- DANH_MUC_BANG_HINH -->':
            p = d.add_heading('DANH MỤC BẢNG', 1); p.paragraph_format.page_break_before = True
            b.muc_luc(r'TOC \h \z \c "Bang"')
            p = d.add_heading('DANH MỤC HÌNH', 1); p.paragraph_format.space_before = Pt(24)
            b.muc_luc(r'TOC \h \z \c "Hinh"'); continue
        if x.startswith('<!--'): continue
        m = re.match(r'(#{1,4}) (.+)', x)
        if m:
            cap = len(m[1])
            if cap == 1 and m[2].startswith('PHẦN GIỚI THIỆU'): b.phan('decimal', 1); che_do = 'than'; dau = True
            elif cap == 1 and m[2].startswith('PHỤ LỤC'): b.phan(None); che_do = 'phu'; dau = True
            elif cap == 1 and m[2].startswith('TÀI LIỆU'): che_do = 'tham'; dau = False
            p = d.add_heading(level=cap); chu_dinh_dang(p, m[2])
            if cap == 1: p.paragraph_format.page_break_before = not dau; dau = False
            continue
        m = re.match(r'!\[(.+?)\]\((.+?)\)', x)
        if m: b.hinh(NGUON.parent / m[2], m[1]); continue
        m = re.match(r'\*\*(Bảng [\w.]+ .+)\*\*$', x)
        if m: b.ten('Bang', m[1]); continue
        if x.startswith('|'):
            h = [x]
            while i < len(dong) and dong[i].startswith('|'): h.append(dong[i]); i += 1
            b.bang(h); continue
        if x.startswith('$$'):
            m = re.match(r'\$\$ (.+?) \\quad (\([\d.]+\)) \$\$', x)
            p = d.add_paragraph(style='Hinh'); p.paragraph_format.keep_with_next = False; p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.tab_stops.add_tab_stop(Cm(8), 1); p.paragraph_format.tab_stops.add_tab_stop(Cm(16), 2); p.alignment = CAN.LEFT
            p.add_run('\t'); p._p.append(cong_thuc(m[1])); p.add_run('\t' + m[2]); continue
        m = re.match(r'(\d+)\. (.+)', x)
        if m and che_do == 'tham': b.doan(f'[{m[1]}]\t{m[2]}', 'Tham khao').alignment = CAN.LEFT; continue
        if m: b.doan(f'{m[1]}.\t{m[2]}', 'Danh sach'); continue
        if x.startswith('- '): b.doan('–\t' + x[2:], 'Danh sach'); continue
        p = b.doan(x)
        if re.fullmatch(r'\*[^*].*\*|\*\*Đại diện.*\*\*', x): p.alignment = CAN.RIGHT
    d.save(ra)


def qua_word(ra, pdf):
    """Dùng Word cập nhật mục lục, danh mục, số trang."""
    import subprocess
    lenh = f"""$ErrorActionPreference='Stop'; $w=New-Object -ComObject Word.Application; $w.Visible=$false; $w.DisplayAlerts=0
try {{ $d=$w.Documents.Open('{ra}'); foreach($t in $d.TablesOfContents){{$t.Update()}}; foreach($t in $d.TablesOfFigures){{$t.Update()}}
$d.Repaginate(); foreach($t in $d.TablesOfContents){{$t.UpdatePageNumbers()}}; foreach($t in $d.TablesOfFigures){{$t.UpdatePageNumbers()}}
"Tong so trang: " + $d.ComputeStatistics(2)
$n=0; foreach($s in $d.Sections){{$n++; $r=$s.Range; $c=$r.Information(3); $r.Collapse(1); "Phan $n : trang " + $r.Information(3) + " den $c"}}
$d.Save(); {f"$d.ExportAsFixedFormat('{pdf}',17);" if pdf else ''} $d.Close(0) }} finally {{ $w.Quit() }}; exit 0"""
    r = subprocess.run(['powershell', '-NoProfile', '-Command', lenh], capture_output=True, text=True, errors='replace', timeout=150)
    print(r.stdout.strip(), r.stderr.strip())
    if r.returncode: print('Word chưa cập nhật được mục lục. Mở tệp, bấm Ctrl+A rồi F9.')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(); a.add_argument('--ra', default=str(GOC / 'docs' / 'BAO_CAO_DO_AN.docx')); a.add_argument('--pdf'); a.add_argument('--khong-word', action='store_true')
    a = a.parse_args(); ra = str(Path(a.ra).resolve())
    try: tao(ra)
    except PermissionError: sys.exit('Tệp Word đang mở. Đóng Word rồi chạy lại.')
    print('Đã ghi', ra)
    if os.name == 'nt' and not a.khong_word: qua_word(ra, str(Path(a.pdf).resolve()) if a.pdf else None)
