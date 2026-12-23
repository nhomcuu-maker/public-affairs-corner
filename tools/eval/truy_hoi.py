"""Xếp hạng tài liệu cho cấu hình C1 (BM25) và C2 (BM25 + vector, trộn RRF k=60).

Đọc JSON từ stdin: {"tai_lieu": [{"ma","ten","noi_dung"}], "cau_hoi": [{"id","cau"}], "can_vector": true}
In JSON: {"BM25": {id: [mã...]}, "HYBRID": {id: [mã...]}, "mo_hinh_nhung": "..."}
Dùng lại hàm của tools/law_rag, không ghi tệp nào. tools/eval/chay_that.mjs gọi tệp này.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "law_rag"))
from bm25_search import BM25Index  # noqa: E402
from hybrid_search import rrf_fuse  # noqa: E402

SO_UNG_VIEN = 20
SO_LAY = 5


def main() -> None:
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    vao = json.load(sys.stdin)
    docs = [{"id": d["ma"], "title": d["ten"], "text": d["noi_dung"]} for d in vao["tai_lieu"]]
    bm25 = BM25Index(docs, tokenizer="underthesea")
    ra = {"BM25": {}, "HYBRID": {}, "mo_hinh_nhung": None}
    vec = model = spec = None
    if vao.get("can_vector"):
        import numpy as np
        from embedding_models import DEFAULT_EMBEDDING, encode_documents, encode_query, get_spec, load_model

        spec = get_spec(DEFAULT_EMBEDDING)
        model = load_model(spec)
        vec = np.array(encode_documents(model, spec, [f"{d['title']}\n{d['text']}" for d in docs]), dtype=float)
        vec /= np.linalg.norm(vec, axis=1, keepdims=True)
        ra["mo_hinh_nhung"] = spec.model_name
    for c in vao["cau_hoi"]:
        b = bm25.search(c["cau"], limit=SO_UNG_VIEN, only_verified=False)
        ra["BM25"][c["id"]] = [x["id"] for x in b[:SO_LAY]]
        if vec is not None:
            qv = np.array(encode_query(model, spec, c["cau"]), dtype=float)
            diem = vec @ (qv / np.linalg.norm(qv))
            top = sorted(range(len(docs)), key=lambda i: (-diem[i], i))[:SO_UNG_VIEN]
            d = [{"id": docs[i]["id"], "score_distance": float(1 - diem[i])} for i in top]
            ra["HYBRID"][c["id"]] = [x["id"] for x in rrf_fuse(b, d, k=60, limit=SO_LAY)]
    json.dump(ra, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
