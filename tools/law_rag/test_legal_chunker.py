import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from legal_chunker import chunk_legal_document, detect_form_marker


SAMPLE_DOC = """Chương I
QUY ĐỊNH CHUNG

Điều 1. Phạm vi điều chỉnh
Văn bản này quy định về thủ tục cư trú và biểu mẫu kèm theo.

Chương II
THỦ TỤC ĐĂNG KÝ CƯ TRÚ

Mục 1
ĐĂNG KÝ THƯỜNG TRÚ

Điều 5. Điều kiện đăng ký thường trú
1. Công dân có chỗ ở hợp pháp thuộc quyền sở hữu của mình được đăng ký thường trú.
2. Trường hợp chỗ ở hợp pháp do thuê, mượn, ở nhờ phải đáp ứng:
a) Được chủ sở hữu đồng ý bằng văn bản;
b) Bảo đảm điều kiện diện tích nhà ở tối thiểu theo quy định;
đ) Có xác nhận thông tin cư trú hợp lệ.

Mẫu CT01
TỜ KHAI THAY ĐỔI THÔNG TIN CƯ TRÚ
Kính gửi: Công an xã/phường/thị trấn.
Họ và tên công dân kê khai theo mẫu.

Phụ lục II
DANH MỤC GIẤY TỜ CHỨNG MINH CHỖ Ở HỢP PHÁP
1. Giấy chứng nhận quyền sử dụng đất.
"""


class LegalChunkerTests(unittest.TestCase):
    def test_01_empty_input_returns_empty(self):
        self.assertEqual(chunk_legal_document(""), [])

    def test_02_detects_roman_chapter(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        self.assertTrue(any(c["chapter"] == "Chương I" for c in chunks))
        self.assertTrue(any(c["chapter"] == "Chương II" for c in chunks))

    def test_03_detects_numeric_chapter(self):
        chunks = chunk_legal_document("Chương 3\nĐiều 10. Hiệu lực thi hành\nCó hiệu lực ngay.")
        self.assertEqual(chunks[0]["chapter"], "Chương 3")

    def test_04_detects_section_muc(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        self.assertTrue(any(c["section"] == "Mục 1" for c in chunks))

    def test_05_resets_section_when_new_chapter_starts(self):
        doc = "Chương I\nMục 2\nĐiều 1. A\nNội dung 1.\nChương II\nĐiều 2. B\nNội dung 2."
        chunks = chunk_legal_document(doc)
        d2 = [c for c in chunks if c["article"] == "Điều 2"][0]
        self.assertEqual(d2["chapter"], "Chương II")
        self.assertEqual(d2["section"], "")

    def test_06_detects_articles_dieu(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        articles = {c["article"] for c in chunks if c["article"]}
        self.assertIn("Điều 1", articles)
        self.assertIn("Điều 5", articles)

    def test_07_detects_clauses_khoan(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        clauses = {c["clause"] for c in chunks if c["clause"]}
        self.assertIn("Khoản 1", clauses)
        self.assertIn("Khoản 2", clauses)

    def test_08_detects_points_diem_including_vietnamese_d(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        points = {c["point"] for c in chunks if c["point"]}
        self.assertIn("Điểm a", points)
        self.assertIn("Điểm b", points)
        self.assertIn("Điểm đ", points)

    def test_09_builds_full_structure_path(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        pt_a = [c for c in chunks if c["point"] == "Điểm a"][0]
        self.assertEqual(pt_a["structure_path"], "Chương II > Mục 1 > Điều 5 > Khoản 2 > Điểm a")

    def test_10_marks_mau_form_chunk(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        forms = [c for c in chunks if c["is_form"]]
        self.assertTrue(any(c["form_code"] == "Mẫu CT01" for c in forms))

    def test_11_marks_phu_luc_form_chunk(self):
        chunks = chunk_legal_document(SAMPLE_DOC)
        forms = [c for c in chunks if c["is_form"]]
        self.assertTrue(any(c["form_code"] == "Phụ lục II" for c in forms))

    def test_12_marks_bieu_mau_so(self):
        is_form, code = detect_form_marker("Biểu mẫu số 03-BHXH\nDanh sách tham gia")
        self.assertTrue(is_form)
        self.assertEqual(code, "Biểu mẫu số 03-BHXH")

    def test_13_marks_to_khai(self):
        is_form, code = detect_form_marker("Tờ khai tham gia bảo hiểm y tế\nHọ tên:")
        self.assertTrue(is_form)
        self.assertIn("Tờ khai", code)

    def test_14_marks_don_de_nghi(self):
        is_form, code = detect_form_marker("Đơn đề nghị cấp lại thẻ căn cước\nKính gửi:")
        self.assertTrue(is_form)
        self.assertIn("Đơn đề nghị", code)

    def test_15_non_form_provision_has_is_form_false(self):
        chunks = chunk_legal_document("Điều 1. Quy định chung\nNội dung quy định bình thường.")
        self.assertFalse(chunks[0]["is_form"])
        self.assertEqual(chunks[0]["chunk_kind"], "provision")
        self.assertEqual(chunks[0]["form_code"], "")

    def test_16_form_chunk_has_chunk_kind_form(self):
        chunks = chunk_legal_document("Mẫu số 01/TT-BCA\nPhiếu tiếp nhận hồ sơ")
        self.assertTrue(chunks[0]["is_form"])
        self.assertEqual(chunks[0]["chunk_kind"], "form")

    def test_17_respects_maxlen_for_long_clause(self):
        long_clause = "Điều 9. Quy định dài\n1. " + ("Đây là câu dài minh họa. " * 100)
        chunks = chunk_legal_document(long_clause, maxlen=300)
        self.assertGreater(len(chunks), 3)
        self.assertTrue(all(len(c["text"]) <= 300 for c in chunks))

    def test_18_clause_reset_on_new_article(self):
        doc = "Điều 1. Một\n1. Khoản một.\nĐiều 2. Hai\nNội dung chung điều hai."
        chunks = chunk_legal_document(doc)
        d2 = [c for c in chunks if c["article"] == "Điều 2"][0]
        self.assertEqual(d2["clause"], "")
        self.assertEqual(d2["point"], "")


if __name__ == "__main__":
    unittest.main()
