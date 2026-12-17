# Ánh xạ 10 chủ đề của bộ 100 câu hỏi với 3 nhóm `LEGAL` / `ADMIN` / `SCAM`

Căn cứ bộ câu hỏi thực nghiệm [questions_100.csv](../data/eval100/questions_100.csv) (100 câu, 5 nhóm A–E), 3 nhóm dữ liệu CSDL (`LEGAL`, `ADMIN`, `SCAM`) trong [02_seed_core.sql](../db/postgres/02_seed_core.sql) và taxonomy RAG trong [pipeline.py](../tools/law_rag/pipeline.py).

## 1. Bảng ánh xạ 10 chủ đề dân sinh – hành chính (60 câu, nhóm A–C)

| STT | Chủ đề trong `questions_100.csv` | Số câu | Nhóm chính | Nhóm phụ | Danh mục SQL (`category.code`) | Chủ đề RAG (`pipeline.py`) |
|---|---|---|---|---|---|---|
| 1 | `Cư trú` | 6 | `ADMIN` | — | `CU_TRU_GIAY_TO` | `cu-tru` |
| 2 | `Căn cước` | 6 | `ADMIN` | — | `CU_TRU_GIAY_TO` | `cu-tru` |
| 3 | `Hộ tịch` | 6 | `ADMIN` | `LEGAL` | `HO_CHIEU_HO_TICH` | `con-nho`, `hon-nhan`, `tu-vong` |
| 4 | `Đất đai` | 6 | `LEGAL` | `ADMIN` | `DAT_DAI` | `dat-dai` |
| 5 | `Xây dựng` | 6 | `ADMIN` | `LEGAL` | `DICH_VU_CONG` | `dat-dai` |
| 6 | `Lao động` | 6 | `LEGAL` | `ADMIN` | `LAO_DONG` | `lao-dong`, `viec-lam` |
| 7 | `Bảo hiểm xã hội` | 6 | `LEGAL` | `ADMIN` | `LAO_DONG` | `huu-tri`, `viec-lam` |
| 8 | `Bảo hiểm y tế` | 6 | `LEGAL` | `ADMIN` | `DAN_SU` | `y-te` |
| 9 | `Giáo dục` | 6 | `ADMIN` | `LEGAL` | `DICH_VU_CONG` | `hoc-tap` |
| 10 | `An sinh xã hội` | 6 | `LEGAL` | `ADMIN` | `DAN_SU` | `huu-tri`, `con-nho` |

## 2. Hai nhóm chuyên biệt còn lại (40 câu, nhóm D–E)

| Nhóm trong `questions_100.csv` | Số câu | Nhóm ánh xạ | Danh mục SQL | Ghi chú xử lý |
|---|---|---|---|---|
| `An toàn / phòng chống lừa đảo` | 20 | `SCAM` | `GIA_DANH`, `LINK_GIA`, `TUYEN_DUNG` | Nhóm D: cảnh báo giả danh, link giả, sơ cứu khẩn cấp khi lộ OTP/chuyển tiền |
| `Ngoài phạm vi / kiểm chứng` | 20 | `OUT_OF_SCOPE` | — | Nhóm E: không ép vào 3 kho; kiểm tra khả năng từ chối bịa đặt và giữ an toàn |

Tệp cấu hình máy đọc được: [topic_domain_mapping.json](../data/eval100/topic_domain_mapping.json).
