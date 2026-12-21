"""Offline unit tests for tools/law_rag search, RRF, verified filtering, and Hit@5.

Uses synthetic in-memory/temp fixtures only; requires no ML model or network.
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from unittest import mock
from pathlib import Path

_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from bm25_search import BM25Index, load_chunks, tokenize
from embedding_models import MODELS, encode_documents, encode_query, get_spec, load_model
from eval_hit5 import compute_hit_at_k, compute_hit_rank, evaluate, parse_gold_ids
from hybrid_search import DenseChromaRetriever, RetrievalError, rrf_fuse
from search import count_filtered_corpus, format_empty_info, run_semantic_search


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
    r.spec = get_spec("minilm")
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


class _FakeGetCollection:
    """Fake Chroma collection supporting get(where=..., include=...) with domain/topic/$and."""

    def __init__(self, items=None, exc=None):
        self._items = items or []  # list of (id, metadata_dict)
        self._exc = exc
        self.get_calls = 0
        self.last_where = None

    @staticmethod
    def _matches(meta: dict, where: dict | None) -> bool:
        if not where:
            return True
        if "$and" in where:
            return all(_FakeGetCollection._matches(meta, clause) for clause in where["$and"])
        return all(meta.get(k) == v for k, v in where.items())

    def get(self, where=None, include=None):
        self.get_calls += 1
        self.last_where = where
        if self._exc is not None:
            raise self._exc
        ids, metas = [], []
        for cid, meta in self._items:
            if self._matches(meta, where):
                ids.append(cid)
                metas.append(meta)
        return {"ids": ids, "metadatas": metas}

    def query(self, **kwargs):
        return {"ids": [[]], "metadatas": [[]], "documents": [[]], "distances": [[]]}


class TestF2CountFilteredCorpus(unittest.TestCase):
    def test_F2a_all_five_unverified(self) -> None:
        col = _FakeGetCollection([(f"c{i}", {"domain": "LEGAL", "topic": "T1", "verified": False}) for i in range(5)])
        self.assertEqual(count_filtered_corpus(col), (5, 5))

    def test_F2b_mixed_verified_and_missing_key(self) -> None:
        col = _FakeGetCollection(
            [
                ("c1", {"domain": "LEGAL", "verified": True}),
                ("c2", {"domain": "LEGAL", "verified": True}),
                ("c3", {"domain": "LEGAL", "verified": False}),
                ("c4", {"domain": "LEGAL", "verified": False}),
                ("c5", {"domain": "LEGAL"}),  # missing verified key
            ]
        )
        self.assertEqual(count_filtered_corpus(col), (5, 3))

    def test_F2c_filter_by_domain_legal(self) -> None:
        col = _FakeGetCollection(
            [
                ("l1", {"domain": "LEGAL", "topic": "A", "verified": True}),
                ("l2", {"domain": "LEGAL", "topic": "B", "verified": False}),
                ("a1", {"domain": "ADMIN", "topic": "A", "verified": False}),
                ("s1", {"domain": "SCAM", "topic": "C", "verified": False}),
            ]
        )
        self.assertEqual(count_filtered_corpus(col, domain="LEGAL"), (2, 1))
        self.assertEqual(col.last_where, {"domain": "LEGAL"})

    def test_F2d_filter_by_topic(self) -> None:
        col = _FakeGetCollection(
            [
                ("c1", {"domain": "LEGAL", "topic": "Việc làm", "verified": False}),
                ("c2", {"domain": "ADMIN", "topic": "Việc làm", "verified": True}),
                ("c3", {"domain": "LEGAL", "topic": "Thuế", "verified": False}),
            ]
        )
        self.assertEqual(count_filtered_corpus(col, topic="Việc làm"), (2, 1))
        self.assertEqual(col.last_where, {"topic": "Việc làm"})

    def test_F2e_filter_by_domain_and_topic_uses_and(self) -> None:
        col = _FakeGetCollection(
            [
                ("c1", {"domain": "LEGAL", "topic": "Việc làm", "verified": False}),
                ("c2", {"domain": "LEGAL", "topic": "Việc làm", "verified": True}),
                ("c3", {"domain": "ADMIN", "topic": "Việc làm", "verified": False}),
                ("c4", {"domain": "LEGAL", "topic": "Thuế", "verified": False}),
            ]
        )
        self.assertEqual(count_filtered_corpus(col, domain="LEGAL", topic="Việc làm"), (2, 1))
        self.assertEqual(col.last_where, {"$and": [{"domain": "LEGAL"}, {"topic": "Việc làm"}]})

    def test_F2f_nonempty_collection_zero_matches_on_filter(self) -> None:
        col = _FakeGetCollection([("c1", {"domain": "LEGAL", "topic": "Thuế", "verified": False})])
        n, m = count_filtered_corpus(col, domain="ADMIN", topic="Hộ chiếu")
        self.assertEqual((n, m), (0, 0))
        info = format_empty_info(n, m, only_verified=True)
        self.assertEqual(info, "INFO: 0 kết quả; corpus=0 đoạn, loại vì chưa duyệt=0")

    def test_F2g_format_empty_info_only_verified_false(self) -> None:
        info = format_empty_info(10, 7, only_verified=False)
        self.assertEqual(info, "INFO: 0 kết quả; corpus=10 đoạn, loại vì chưa duyệt=0")

    def test_F2h_duplicate_ids_deduplicated(self) -> None:
        col = _FakeGetCollection(
            [
                ("dup1", {"domain": "LEGAL", "verified": False}),
                ("dup1", {"domain": "LEGAL", "verified": False}),
                ("u2", {"domain": "LEGAL", "verified": True}),
            ]
        )
        self.assertEqual(count_filtered_corpus(col), (2, 1))

    def test_F2i_get_runtime_error_raises_retrieval_error_with_cause(self) -> None:
        root_exc = RuntimeError("sqlite read error")
        col = _FakeGetCollection(exc=root_exc)
        with self.assertRaises(RetrievalError) as cm:
            count_filtered_corpus(col, domain="LEGAL")
        self.assertIs(cm.exception.__cause__, root_exc)

    def test_F2k_unavailable_empty_collection_raises_without_calling_get(self) -> None:
        col = _FakeGetCollection(items=[])
        empty_dense = _make_fake_dense(
            collection=col,
            available=False,
            count=0,
            status_note="Collection 'gds_legal_v1' is empty (0 chunks)",
        )
        with self.assertRaises(RetrievalError):
            run_semantic_search("trợ cấp", retriever=empty_dense, only_verified=True)
        self.assertEqual(col.get_calls, 0)


class _RecordingModel:
    def __init__(self):
        self.calls = []
        self.max_seq_length = None

    def encode(self, value, **kwargs):
        self.calls.append((value, kwargs))

        class _Vec:
            def tolist(self_inner):
                return [0.0]

        return _Vec()


class TestEmbeddingModels(unittest.TestCase):
    def test_collections_are_separate_and_default_unchanged(self) -> None:
        self.assertEqual(get_spec("minilm").collection, "gds_legal_v1")
        self.assertEqual(len({s.collection for s in MODELS.values()}), len(MODELS))
        with self.assertRaises(ValueError):
            get_spec("unknown")

    def test_nemotron_uses_query_and_passage_prompts(self) -> None:
        model = _RecordingModel()
        spec = get_spec("nemotron")
        encode_query(model, spec, "câu hỏi")
        encode_documents(model, spec, ["đoạn"])
        self.assertEqual([kw["prompt"] for _, kw in model.calls], ["query: ", "passage: "])

    def test_minilm_sends_no_prompt(self) -> None:
        model = _RecordingModel()
        encode_query(model, get_spec("minilm"), "câu hỏi")
        self.assertNotIn("prompt", model.calls[0][1])

    def test_nemotron_downloads_only_when_allowed(self) -> None:
        calls = []
        loaded = _RecordingModel()

        def fake(name, **kwargs):
            calls.append(kwargs)
            if kwargs.get("local_files_only"):
                raise OSError("not cached")
            return loaded

        module = mock.Mock(SentenceTransformer=fake)
        spec = get_spec("nemotron")
        with mock.patch.dict(sys.modules, {"sentence_transformers": module}):
            with self.assertRaises(RuntimeError):
                load_model(spec)
            self.assertEqual(len(calls), 1)
            self.assertIs(load_model(spec, allow_download=True), loaded)
        self.assertEqual(calls[-1]["revision"], spec.revision)
        self.assertEqual(loaded.max_seq_length, spec.max_seq_length)

    def test_missing_model_is_reported_as_retrieval_error(self) -> None:
        dense = _make_fake_dense(collection=_FakeCollection())
        dense._model = None
        with mock.patch("hybrid_search.load_model", side_effect=RuntimeError("chưa tải")):
            with self.assertRaises(RetrievalError):
                dense.search("trợ cấp")


if __name__ == "__main__":
    unittest.main()
