"""Offline unit tests for tools/law_rag search, RRF, verified filtering, and Hit@5.

Uses synthetic in-memory/temp fixtures only; requires no ML model or network.
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from bm25_search import BM25Index, load_chunks, tokenize
from eval_hit5 import compute_hit_at_k, compute_hit_rank, evaluate, parse_gold_ids
from hybrid_search import DenseChromaRetriever, RetrievalError, rrf_fuse


SAMPLE_CHUNKS = [
    {
        "id": "doc1-0",
        "document_id": "doc1",
        "title": "Thông tư số 117/2026/TT-BTC về miễn giảm phí",
        "domain": "LEGAL",
        "topic": "Tài chính",
        "url": "https://congbao.chinhphu.vn/117",
        "verified": True,
        "text": "Quy định tại Thông tư 117/2026/TT-BTC về mức thu, miễn giảm phí và lệ phí.",
    },
    {
        "id": "doc1-1",
        "document_id": "doc1",
        "title": "Thông tư số 117/2026/TT-BTC bản nháp chưa duyệt",
        "domain": "LEGAL",
        "topic": "Tài chính",
        "url": "https://congbao.chinhphu.vn/117-draft",
        "verified": False,
        "text": "Bản nháp chưa xác minh về Thông tư 117/2026/TT-BTC miễn giảm phí lệ phí.",
    },
    {
        "id": "doc2-0",
        "document_id": "doc2",
        "title": "Thủ tục hưởng trợ cấp thất nghiệp năm 2026",
        "domain": "ADMIN",
        "topic": "Việc làm",
        "url": "https://dichvucong.gov.vn/tctn",
        "verified": True,
        "text": "Người lao động nộp hồ sơ đề nghị hưởng trợ cấp thất nghiệp trong thời hạn 03 tháng.",
    },
    {
        "id": "doc3-0",
        "document_id": "doc3",
        "title": "Nghị định 374/2025/NĐ-CP chi tiết Luật Việc làm",
        "domain": "LEGAL",
        "topic": "Việc làm",
        "url": "",
        "verified": False,
        "text": "Hướng dẫn bảo lưu thời gian đóng bảo hiểm thất nghiệp theo Nghị định 374/2025/NĐ-CP.",
    },
    {
        "id": "doc4-0",
        "document_id": "doc4",
        "title": "Thủ tục cấp hộ chiếu phổ thông không gắn chip",
        "domain": "ADMIN",
        "topic": "Cư trú",
        "url": "https://dichvucong.gov.vn/ho-chieu",
        "verified": True,
        "text": "Công dân Việt Nam nộp tờ khai đề nghị cấp hộ chiếu phổ thông trực tuyến.",
    },
]


class TestTokenize(unittest.TestCase):
    def test_legal_code_not_split_whitespace(self) -> None:
        tokens = tokenize("Xem Thông tư 117/2026/TT-BTC và Nghị định 374/2025/NĐ-CP.", method="whitespace")
        self.assertIn("117/2026/tt-btc", tokens)
        self.assertIn("374/2025/nđ-cp", tokens)

    def test_strips_surrounding_punctuation(self) -> None:
        tokens = tokenize("  (117/2026/TT-BTC), --phí--! ", method="whitespace")
        self.assertEqual(tokens, ["117/2026/tt-btc", "phí"])

    def test_unsupported_tokenizer_raises(self) -> None:
        with self.assertRaises(ValueError):
            tokenize("xin chào", method="invalid")


class TestVerifiedFilter(unittest.TestCase):
    def test_bm25_only_verified_excludes_unverified_and_preserves_flag(self) -> None:
        index = BM25Index(SAMPLE_CHUNKS, tokenizer="whitespace")
        verified_res = index.search("117/2026/TT-BTC miễn giảm phí", limit=5, only_verified=True)
        self.assertEqual([r["id"] for r in verified_res], ["doc1-0"])
        self.assertTrue(verified_res[0]["verified"])

        all_res = index.search("117/2026/TT-BTC miễn giảm phí", limit=5, only_verified=False)
        ids = [r["id"] for r in all_res]
        self.assertIn("doc1-0", ids)
        self.assertIn("doc1-1", ids)
        by_id = {r["id"]: r for r in all_res}
        self.assertTrue(by_id["doc1-0"]["verified"])
        self.assertFalse(by_id["doc1-1"]["verified"])

    def test_load_chunks_only_verified(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "chunks.jsonl"
            p.write_text(
                "\n".join(json.dumps(c, ensure_ascii=False) for c in SAMPLE_CHUNKS) + "\n",
                encoding="utf-8",
            )
            only_v = load_chunks(p, only_verified=True)
            self.assertEqual([c["id"] for c in only_v], ["doc1-0", "doc2-0", "doc4-0"])
            all_c = load_chunks(p, only_verified=False)
            self.assertEqual(len(all_c), 5)


class TestRRFFuse(unittest.TestCase):
    def test_rrf_hand_calculated_k60(self) -> None:
        # BM25 ranks: A=1, B=2
        # Dense ranks: B=1, C=2
        # Expected RRF (k=60):
        #   B: 1/62 + 1/61 = 0.0161290323 + 0.0163934426 = 0.03252247
        #   A: 1/61        = 0.01639344
        #   C: 1/62        = 0.01612903
        bm25 = [
            {"id": "A", "title": "Doc A", "score": 9.0, "verified": True},
            {"id": "B", "title": "Doc B", "score": 5.0, "verified": True},
        ]
        dense = [
            {"id": "B", "title": "Doc B", "score_distance": 0.1, "verified": True},
            {"id": "C", "title": "Doc C", "score_distance": 0.2, "verified": False},
        ]
        fused = rrf_fuse(bm25, dense, k=60, limit=5, only_verified=False)
        self.assertEqual([x["id"] for x in fused], ["B", "A", "C"])
        self.assertAlmostEqual(fused[0]["rrf_score"], 1 / 62 + 1 / 61, places=7)
        self.assertAlmostEqual(fused[1]["rrf_score"], 1 / 61, places=7)
        self.assertAlmostEqual(fused[2]["rrf_score"], 1 / 62, places=7)
        self.assertTrue(fused[0]["verified"])
        self.assertFalse(fused[2]["verified"])

    def test_rrf_only_verified_filters_unverified(self) -> None:
        bm25 = [
            {"id": "unv", "title": "Draft", "score": 10.0, "verified": False},
            {"id": "ver", "title": "Published", "score": 6.0, "verified": True},
        ]
        dense = [{"id": "unv", "title": "Draft", "score_distance": 0.05, "verified": False}]
        fused = rrf_fuse(bm25, dense, k=60, limit=5, only_verified=True)
        self.assertEqual([x["id"] for x in fused], ["ver"])
        self.assertTrue(fused[0]["verified"])
        # Because 'unv' was skipped, 'ver' takes rank 1 in BM25 -> 1/61
        self.assertAlmostEqual(fused[0]["rrf_score"], 1 / 61, places=7)


class TestParseGoldIdsAndHitAt5(unittest.TestCase):
    def test_parse_gold_ids_formats(self) -> None:
        self.assertEqual(parse_gold_ids("a-1, b-2"), {"a-1", "b-2"})
        self.assertEqual(parse_gold_ids("a-1;b-2|c-3"), {"a-1", "b-2", "c-3"})
        self.assertEqual(parse_gold_ids('["x-0", "y-1"]'), {"x-0", "y-1"})
        self.assertEqual(parse_gold_ids("   "), set())

    def test_compute_hit_and_mrr(self) -> None:
        self.assertEqual(compute_hit_rank(["a", "b", "c"], {"c"}, k=5), 3)
        self.assertIsNone(compute_hit_rank(["a", "b", "c", "d", "e", "f"], {"f"}, k=5))
        hit5, hits, total, mrr5 = compute_hit_at_k(
            [["doc1-0", "doc2-0"], ["doc3-0", "doc1-0"], ["doc3-0"]],
            [{"doc1-0"}, {"doc1-0"}, {"doc2-0"}],
            k=5,
        )
        self.assertEqual((hits, total), (2, 3))
        self.assertAlmostEqual(hit5, 2 / 3, places=6)
        self.assertAlmostEqual(mrr5, (1.0 + 0.5 + 0.0) / 3, places=6)

    def test_evaluate_synthetic_bm25_and_verified_filter(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            chunks_file = Path(tmp) / "chunks.jsonl"
            chunks_file.write_text(
                "\n".join(json.dumps(c, ensure_ascii=False) for c in SAMPLE_CHUNKS) + "\n",
                encoding="utf-8",
            )
            eval_rows = [
                {"row": 1, "question": "Thông tư 117/2026/TT-BTC miễn giảm phí", "gold_chunk_ids": {"doc1-0"}},
                {"row": 2, "question": "Nộp hồ sơ hưởng trợ cấp thất nghiệp", "gold_chunk_ids": {"doc2-0"}},
                {"row": 3, "question": "Nghị định 374/2025/NĐ-CP bảo lưu", "gold_chunk_ids": {"doc3-0"}},
            ]
            rep_all = evaluate(
                eval_rows=eval_rows,
                methods=["bm25_whitespace"],
                k=5,
                chunks_path=chunks_file,
                only_verified=False,
            )
            self.assertEqual(rep_all["metrics"]["bm25_whitespace"]["hits"], 3)
            self.assertEqual(rep_all["metrics"]["bm25_whitespace"]["hit@5"], 1.0)

            rep_ver = evaluate(
                eval_rows=eval_rows,
                methods=["bm25_whitespace"],
                k=5,
                chunks_path=chunks_file,
                only_verified=True,
            )
            # doc3-0 has verified=False, so only 2/3 hit when only_verified=True
            self.assertEqual(rep_ver["metrics"]["bm25_whitespace"]["hits"], 2)
            self.assertEqual(rep_ver["chunks_count"], 3)


class _FakeModel:
    def encode(self, query, normalize_embeddings=True):
        class _Vec:
            def tolist(self_inner):
                return [0.1, 0.2, 0.3]

        return _Vec()


class _FakeCollection:
    def __init__(self, response=None, exc=None):
        self._response = response or {"ids": [[]], "metadatas": [[]], "documents": [[]], "distances": [[]]}
        self._exc = exc

    def query(self, **kwargs):
        if self._exc is not None:
            raise self._exc
        return self._response


def _make_fake_dense(collection=None, available=True, count=2, status_note="Fake ready"):
    r = DenseChromaRetriever.__new__(DenseChromaRetriever)
    r.chroma_path = Path("fake-chroma")
    r.collection_name = "gds_legal_v1"
    r.model_name = "fake-model"
    r._collection = collection
    r._model = _FakeModel()
    r.available = available
    r.count = count
    r.status_note = status_note
    return r


class TestG1RetrievalErrors(unittest.TestCase):
    def test_G1a_fake_collection_returns_two_verified_results(self) -> None:
        col = _FakeCollection(
            response={
                "ids": [["doc1-0", "doc2-0"]],
                "metadatas": [
                    [
                        {"title": "Doc 1", "domain": "LEGAL", "topic": "T1", "url": "", "verified": True},
                        {"title": "Doc 2", "domain": "ADMIN", "topic": "T2", "url": "", "verified": True},
                    ]
                ],
                "documents": [["Noi dung 1", "Noi dung 2"]],
                "distances": [[0.11, 0.22]],
            }
        )
        dense = _make_fake_dense(collection=col, available=True, count=2)
        res = dense.search("trợ cấp", limit=5, only_verified=True)
        self.assertEqual(len(res), 2)
        self.assertEqual([x["id"] for x in res], ["doc1-0", "doc2-0"])
        self.assertTrue(all(x["verified"] for x in res))

    def test_G1b_fake_collection_returns_empty_list_no_error(self) -> None:
        col = _FakeCollection(response={"ids": [[]], "metadatas": [[]], "documents": [[]], "distances": [[]]})
        dense = _make_fake_dense(collection=col, available=True, count=2)
        res = dense.search("khong khop", limit=5, only_verified=True)
        self.assertEqual(res, [])

    def test_G1c_unverified_only_returns_empty_when_only_verified(self) -> None:
        col = _FakeCollection(
            response={
                "ids": [["doc1-1"]],
                "metadatas": [[{"title": "Draft", "domain": "LEGAL", "topic": "T1", "url": "", "verified": False}]],
                "documents": [["Ban nhap"]],
                "distances": [[0.1]],
            }
        )
        dense = _make_fake_dense(collection=col, available=True, count=1)
        res = dense.search("nhap", limit=5, only_verified=True)
        self.assertEqual(res, [])

    def test_G1d_collection_query_runtime_error_raises_retrieval_error_with_cause(self) -> None:
        root_exc = RuntimeError("corrupt HNSW index")
        col = _FakeCollection(exc=root_exc)
        dense = _make_fake_dense(collection=col, available=True, count=2)
        with self.assertRaises(RetrievalError) as cm:
            dense.search("trợ cấp", limit=5, only_verified=True)
        self.assertIs(cm.exception.__cause__, root_exc)

    def test_G1e_unavailable_retriever_raises_retrieval_error(self) -> None:
        dense = _make_fake_dense(collection=None, available=False, count=0, status_note="Collection missing")
        with self.assertRaises(RetrievalError) as cm:
            dense.search("trợ cấp", limit=5, only_verified=True)
        self.assertIn("Collection missing", str(cm.exception))

    def test_G1f_evaluate_with_failing_dense_does_not_report_zero_hit5(self) -> None:
        col = _FakeCollection(exc=RuntimeError("chroma crashed"))
        failing_dense = _make_fake_dense(collection=col, available=True, count=2)
        with tempfile.TemporaryDirectory() as tmp:
            chunks_file = Path(tmp) / "chunks.jsonl"
            chunks_file.write_text(
                "\n".join(json.dumps(c, ensure_ascii=False) for c in SAMPLE_CHUNKS) + "\n",
                encoding="utf-8",
            )
            eval_rows = [{"row": 1, "question": "Thông tư 117/2026/TT-BTC", "gold_chunk_ids": {"doc1-0"}}]
            rep = evaluate(
                eval_rows=eval_rows,
                methods=["dense", "hybrid_whitespace"],
                k=5,
                chunks_path=chunks_file,
                dense_retriever=failing_dense,
                only_verified=False,
            )
            self.assertIn("dense", rep["errors"])
            self.assertIn("hybrid_whitespace", rep["errors"])
            self.assertNotIn("hit@5", rep["metrics"]["dense"])
            self.assertNotIn("hit@5", rep["metrics"]["hybrid_whitespace"])
            self.assertIn("error", rep["metrics"]["dense"])

    def test_G1g_evaluate_bm25_whitespace_unchanged(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            chunks_file = Path(tmp) / "chunks.jsonl"
            chunks_file.write_text(
                "\n".join(json.dumps(c, ensure_ascii=False) for c in SAMPLE_CHUNKS) + "\n",
                encoding="utf-8",
            )
            eval_rows = [
                {"row": 1, "question": "Thông tư 117/2026/TT-BTC miễn giảm phí", "gold_chunk_ids": {"doc1-0"}},
                {"row": 2, "question": "cấp hộ chiếu phổ thông trực tuyến", "gold_chunk_ids": {"doc4-0"}},
            ]
            rep = evaluate(
                eval_rows=eval_rows,
                methods=["bm25_whitespace"],
                k=5,
                chunks_path=chunks_file,
                only_verified=True,
            )
            self.assertEqual(rep["errors"], {})
            self.assertEqual(rep["metrics"]["bm25_whitespace"]["hit@5"], 1.0)

    def test_G1h_cli_search_and_hybrid_exit_2_on_retrieval_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            missing_chroma = Path(tmp) / "nonexistent_chroma_dir"
            chunks_file = Path(tmp) / "chunks.jsonl"
            chunks_file.write_text(
                "\n".join(json.dumps(c, ensure_ascii=False) for c in SAMPLE_CHUNKS) + "\n",
                encoding="utf-8",
            )
            cp_hybrid = subprocess.run(
                [
                    sys.executable,
                    str(_THIS_DIR / "hybrid_search.py"),
                    "trợ cấp",
                    "--tokenizer",
                    "whitespace",
                    "--chunks",
                    str(chunks_file),
                    "--chroma",
                    str(missing_chroma),
                ],
                capture_output=True,
                text=True,
                encoding="utf-8",
            )
            self.assertEqual(cp_hybrid.returncode, 2, cp_hybrid.stderr)
            self.assertIn("RETRIEVAL_ERROR", cp_hybrid.stderr)

            cp_search = subprocess.run(
                [
                    sys.executable,
                    str(_THIS_DIR / "search.py"),
                    "trợ cấp",
                    "--chroma",
                    str(missing_chroma),
                ],
                capture_output=True,
                text=True,
                encoding="utf-8",
            )
            self.assertEqual(cp_search.returncode, 2, cp_search.stderr)
            self.assertIn("RETRIEVAL_ERROR", cp_search.stderr)


if __name__ == "__main__":
    unittest.main()
