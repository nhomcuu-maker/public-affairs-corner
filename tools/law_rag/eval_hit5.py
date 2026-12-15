"""Evaluate Hit@K (default Hit@5) and MRR@K on a CSV with `question` and
`gold_chunk_ids` columns, comparing BM25 (whitespace vs underthesea),
Dense ChromaDB, and Hybrid RRF (k=60).

Strictly read-only with respect to data/.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
from pathlib import Path
from typing import Any

_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from bm25_search import BM25Index, CHUNKS_PATH, load_chunks
from hybrid_search import CHROMA_PATH, DenseChromaRetriever, rrf_fuse

ALL_METHODS = [
    "bm25_whitespace",
    "bm25_underthesea",
    "dense",
    "hybrid_whitespace",
    "hybrid_underthesea",
]


def parse_gold_ids(raw: str) -> set[str]:
    text = str(raw or "").strip()
    if not text:
        return set()
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                return {str(x).strip() for x in parsed if str(x).strip()}
        except json.JSONDecodeError:
            pass
    parts = re.split(r"[,;|\s]+", text)
    return {p.strip() for p in parts if p.strip()}


def load_eval_csv(csv_path: Path | str) -> list[dict[str, Any]]:
    path = Path(csv_path)
    if not path.is_file():
        raise FileNotFoundError(f"Evaluation CSV not found: {path}")

    rows: list[dict[str, Any]] = []
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        reader = csv.DictReader(fh)
        if not reader.fieldnames or not {"question", "gold_chunk_ids"} <= set(reader.fieldnames):
            raise ValueError(
                f"CSV must contain 'question' and 'gold_chunk_ids' columns; got {reader.fieldnames}"
            )
        for idx, row in enumerate(reader, start=1):
            question = (row.get("question") or "").strip()
            gold_ids = parse_gold_ids(row.get("gold_chunk_ids") or "")
            if not question:
                continue
            rows.append({"row": idx, "question": question, "gold_chunk_ids": gold_ids})
    return rows


def evaluate(
    eval_rows: list[dict[str, Any]],
    methods: list[str],
    k: int = 5,
    rrf_k: int = 60,
    candidate_k: int = 20,
    chunks_path: Path | str = CHUNKS_PATH,
    chroma_path: Path | str = CHROMA_PATH,
    verbose: bool = False,
) -> dict[str, Any]:
    chunks = load_chunks(chunks_path)
    chunk_lookup = {c["id"]: c for c in chunks}

    need_ws = any(m in methods for m in ("bm25_whitespace", "hybrid_whitespace"))
    need_uts = any(m in methods for m in ("bm25_underthesea", "hybrid_underthesea"))
    need_dense = any(m in methods for m in ("dense", "hybrid_whitespace", "hybrid_underthesea"))

    ws_index = BM25Index(chunks, tokenizer="whitespace") if need_ws else None
    uts_index = BM25Index(chunks, tokenizer="underthesea") if need_uts else None
    dense = DenseChromaRetriever(chroma_path=chroma_path) if need_dense else None

    pool_k = max(k, candidate_k)
    metrics: dict[str, dict[str, Any]] = {}
    per_question: dict[str, list[dict[str, Any]]] = {m: [] for m in methods}

    for method in methods:
        hits = 0
        rr_sum = 0.0
        total_ms = 0.0
        evaluated = 0

        for item in eval_rows:
            question = item["question"]
            gold = item["gold_chunk_ids"]
            if not gold:
                continue
            evaluated += 1
            t0 = time.perf_counter()

            if method == "bm25_whitespace":
                assert ws_index is not None
                results = ws_index.search(question, limit=k)
            elif method == "bm25_underthesea":
                assert uts_index is not None
                results = uts_index.search(question, limit=k)
            elif method == "dense":
                assert dense is not None
                results = dense.search(question, limit=k)
            elif method == "hybrid_whitespace":
                assert ws_index is not None and dense is not None
                b_res = ws_index.search(question, limit=pool_k)
                d_res = dense.search(question, limit=pool_k)
                results = rrf_fuse(b_res, d_res, k=rrf_k, limit=k, chunk_lookup=chunk_lookup)
            elif method == "hybrid_underthesea":
                assert uts_index is not None and dense is not None
                b_res = uts_index.search(question, limit=pool_k)
                d_res = dense.search(question, limit=pool_k)
                results = rrf_fuse(b_res, d_res, k=rrf_k, limit=k, chunk_lookup=chunk_lookup)
            else:
                raise ValueError(f"Unknown method: {method}")

            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            total_ms += elapsed_ms

            top_ids = [r["id"] for r in results[:k]]
            hit_rank = next((rank for rank, cid in enumerate(top_ids, start=1) if cid in gold), None)
            is_hit = hit_rank is not None
            if is_hit:
                hits += 1
                rr_sum += 1.0 / hit_rank

            if verbose or not is_hit:
                per_question[method].append(
                    {
                        "row": item["row"],
                        "question": question,
                        "gold_chunk_ids": sorted(gold),
                        "top_ids": top_ids,
                        "hit": is_hit,
                        "hit_rank": hit_rank,
                        "latency_ms": round(elapsed_ms, 2),
                    }
                )

        hit_rate = (hits / evaluated) if evaluated else 0.0
        mrr = (rr_sum / evaluated) if evaluated else 0.0
        avg_ms = (total_ms / evaluated) if evaluated else 0.0
        metrics[method] = {
            f"hit@{k}": round(hit_rate, 4),
            "hits": hits,
            "total": evaluated,
            f"mrr@{k}": round(mrr, 4),
            "avg_latency_ms": round(avg_ms, 2),
        }

    return {
        "k": k,
        "rrf_k": rrf_k,
        "candidate_k": pool_k,
        "chunks_count": len(chunks),
        "chroma_available": bool(dense and dense.available),
        "chroma_count": dense.count if dense else 0,
        "chroma_status": dense.status_note if dense else "not_loaded",
        "metrics": metrics,
        "details": per_question if verbose else {m: [x for x in v if not x["hit"]] for m, v in per_question.items()},
    }


def print_table(report: dict[str, Any]) -> None:
    k = report["k"]
    print(f"Chunks: {report['chunks_count']} | Chroma: {report['chroma_status']} | RRF k={report['rrf_k']}")
    print(f"{'Method':<22} {'Hit@' + str(k):>8} {'Hits/N':>10} {'MRR@' + str(k):>8} {'Avg ms':>10}")
    print("-" * 62)
    for method, m in report["metrics"].items():
        print(
            f"{method:<22} {m[f'hit@{k}']:>8.4f} "
            f"{str(m['hits']) + '/' + str(m['total']):>10} "
            f"{m[f'mrr@{k}']:>8.4f} {m['avg_latency_ms']:>10.2f}"
        )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Measure Hit@5 on a CSV with question and gold_chunk_ids columns"
    )
    parser.add_argument("csv_path", help="Path to CSV containing question,gold_chunk_ids")
    parser.add_argument(
        "--methods",
        default=",".join(ALL_METHODS),
        help="Comma-separated methods: " + ",".join(ALL_METHODS),
    )
    parser.add_argument("--k", type=int, default=5, help="Top-K cutoff for Hit@K (default: 5)")
    parser.add_argument("--rrf-k", type=int, default=60, help="RRF constant k (default: 60)")
    parser.add_argument("--candidate-k", type=int, default=20)
    parser.add_argument("--chunks", default=str(CHUNKS_PATH))
    parser.add_argument("--chroma", default=str(CHROMA_PATH))
    parser.add_argument("--verbose", action="store_true")
    parser.add_argument("--out", help="Optional path to save JSON evaluation report")
    args = parser.parse_args()

    methods = [m.strip() for m in args.methods.split(",") if m.strip()]
    eval_rows = load_eval_csv(args.csv_path)
    report = evaluate(
        eval_rows=eval_rows,
        methods=methods,
        k=args.k,
        rrf_k=args.rrf_k,
        candidate_k=args.candidate_k,
        chunks_path=args.chunks,
        chroma_path=args.chroma,
        verbose=args.verbose,
    )
    print_table(report)
    if args.out:
        out_path = Path(args.out)
        out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print("Saved report to:", out_path)


if __name__ == "__main__":
    main()
