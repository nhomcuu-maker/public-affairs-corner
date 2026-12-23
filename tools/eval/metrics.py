"""Evaluation metrics calculator for GocDanSinh (Python standard library only).

Computes Accuracy, Groundedness, Citation Accuracy, Abstention, Hit@5 (reusing
tools/law_rag/eval_hit5.py logic), 95% Wilson confidence intervals, and Cohen's
kappa from grading_template.csv files.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any, Sequence

ROOT = Path(__file__).resolve().parents[2]
_LAW_RAG_DIR = ROOT / "tools" / "law_rag"
if str(_LAW_RAG_DIR) not in sys.path:
    sys.path.insert(0, str(_LAW_RAG_DIR))

try:
    from eval_hit5 import compute_hit_at_k, compute_hit_rank, parse_gold_ids
except ImportError:
    # Stdlib-only fallback mirroring tools/law_rag/eval_hit5.py when optional
    # rank_bm25 dependency is not installed in the active Python environment.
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
        return {p.strip() for p in re.split(r"[,;|\s]+", text) if p.strip()}

    def compute_hit_rank(top_ids: list[str], gold_ids: set[str], k: int = 5) -> int | None:
        if not gold_ids or k <= 0:
            return None
        return next((rank for rank, cid in enumerate(top_ids[:k], start=1) if cid in gold_ids), None)

    def compute_hit_at_k(
        ranked_lists: list[list[str]],
        gold_sets: list[set[str]],
        k: int = 5,
    ) -> tuple[float, int, int, float]:
        hits = 0
        rr_sum = 0.0
        total = 0
        for top_ids, gold in zip(ranked_lists, gold_sets):
            if not gold:
                continue
            total += 1
            rank = compute_hit_rank(top_ids, gold, k=k)
            if rank is not None:
                hits += 1
                rr_sum += 1.0 / rank
        return ((hits / total) if total else 0.0, hits, total, (rr_sum / total) if total else 0.0)


Z_95 = 1.959963984540054


def wilson_ci(successes: int, total: int, z: float = Z_95) -> tuple[float, float]:
    """Return 95% Wilson score confidence interval (lower, upper) in [0, 1]."""
    if total < 0 or successes < 0 or successes > total:
        raise ValueError(f"Invalid counts for Wilson CI: successes={successes}, total={total}")
    if total == 0:
        return (0.0, 0.0)
    p = successes / total
    z2 = z * z
    denom = 1.0 + z2 / total
    center = (p + z2 / (2.0 * total)) / denom
    half = (z * math.sqrt((p * (1.0 - p) / total) + (z2 / (4.0 * total * total)))) / denom
    return (max(0.0, center - half), min(1.0, center + half))


def cohen_kappa(rater_a: Sequence[Any], rater_b: Sequence[Any]) -> float:
    """Compute unweighted Cohen's kappa between two equal-length rating sequences."""
    if len(rater_a) != len(rater_b):
        raise ValueError("Rater sequences must have the same length")
    n = len(rater_a)
    if n == 0:
        raise ValueError("Rater sequences must be non-empty")

    agree = sum(1 for a, b in zip(rater_a, rater_b) if a == b)
    p_o = agree / n
    counts_a = Counter(rater_a)
    counts_b = Counter(rater_b)
    categories = set(counts_a.keys()) | set(counts_b.keys())
    p_e = sum((counts_a[c] / n) * (counts_b[c] / n) for c in categories)
    if math.isclose(1.0 - p_e, 0.0, abs_tol=1e-12):
        return 1.0 if math.isclose(p_o, 1.0, abs_tol=1e-12) else 0.0
    return (p_o - p_e) / (1.0 - p_e)


def _parse_int(value: Any) -> int | None:
    text = str(value if value is not None else "").strip()
    if not text:
        return None
    return int(text)


def _parse_bool(value: Any) -> bool | None:
    text = str(value if value is not None else "").strip().lower()
    if not text:
        return None
    if text in {"1", "true", "yes", "y", "co", "có"}:
        return True
    if text in {"0", "false", "no", "n", "khong", "không"}:
        return False
    return None


def _parse_ranked_list(raw: str) -> list[str]:
    text = str(raw or "").strip()
    if not text:
        return []
    if text.startswith("["):
        try:
            parsed = json.loads(text)
            if isinstance(parsed, list):
                return [str(x).strip() for x in parsed if str(x).strip()]
        except json.JSONDecodeError:
            pass
    return [p.strip() for p in re.split(r"[,;|\s]+", text) if p.strip()]


def _normalize_label(raw: str) -> str:
    return re.sub(r"[\s\-]+", "_", str(raw or "").strip().lower()).strip("_")


def _rate_block(successes: int, total: int) -> dict[str, Any]:
    rate = (successes / total) if total else 0.0
    lo, hi = wilson_ci(successes, total)
    return {
        "rate": round(rate, 4),
        "successes": successes,
        "total": total,
        "wilson_95_ci": [round(lo, 4), round(hi, 4)],
    }


def compute_grading_metrics(
    rows: list[dict[str, Any]],
    gold_by_id: dict[str, set[str]] | None = None,
    k: int = 5,
) -> dict[str, Any]:
    """Compute Accuracy, Groundedness, Citation Accuracy, Abstention, and Hit@K."""
    acc_scores: list[int] = []
    ground_scores: list[int] = []
    cit_supported_sum = 0
    cit_total_sum = 0
    cit_req_total = 0
    cit_req_present = 0
    abstention_labels: Counter[str] = Counter()

    ranked_lists: list[list[str]] = []
    gold_sets: list[set[str]] = []

    for row in rows:
        acc = _parse_int(row.get("accuracy_0_2"))
        if acc is not None:
            if acc not in (0, 1, 2):
                raise ValueError(f"accuracy_0_2 must be 0, 1, or 2; got {acc}")
            acc_scores.append(acc)

        fid = _parse_int(row.get("context_fidelity_0_2"))
        if fid is not None:
            if fid not in (0, 1, 2):
                raise ValueError(f"context_fidelity_0_2 must be 0, 1, or 2; got {fid}")
            ground_scores.append(fid)

        sup = _parse_int(row.get("citation_supported_count"))
        tot = _parse_int(row.get("citation_total_count"))
        if sup is not None and tot is not None and tot >= 0:
            if sup < 0 or sup > tot:
                raise ValueError(f"Invalid citation counts: supported={sup}, total={tot}")
            cit_supported_sum += sup
            cit_total_sum += tot

        req = _parse_bool(row.get("citation_required"))
        pres = _parse_bool(row.get("citation_present"))
        if req is True and pres is not None:
            cit_req_total += 1
            if pres:
                cit_req_present += 1

        mlabel = _normalize_label(row.get("missing_info_label", ""))
        if mlabel and mlabel != "khong_cham":
            abstention_labels[mlabel] += 1

        row_id = str(row.get("id") or "").strip()
        raw_gold = row.get("gold_chunk_ids") or row.get("gold_relevant_doc_ids") or ""
        gold = parse_gold_ids(raw_gold)
        if not gold and gold_by_id and row_id in gold_by_id:
            gold = gold_by_id[row_id]
        if gold:
            ranked_lists.append(_parse_ranked_list(row.get("retrieved_top5_ids") or ""))
            gold_sets.append(gold)

    acc_strict = sum(1 for x in acc_scores if x == 2)
    acc_partial_or_full = sum(1 for x in acc_scores if x >= 1)
    ground_strict = sum(1 for x in ground_scores if x == 2)
    abst_total = sum(abstention_labels.values())
    abst_correct = abstention_labels.get("correct_refusal", 0)

    hit_rate, hit_count, hit_total, mrr = compute_hit_at_k(ranked_lists, gold_sets, k=k)
    hit_lo, hit_hi = wilson_ci(hit_count, hit_total)

    return {
        "rows_total": len(rows),
        "accuracy": {
            "strict_full": _rate_block(acc_strict, len(acc_scores)),
            "partial_or_full": _rate_block(acc_partial_or_full, len(acc_scores)),
            "mean_score_0_2": round(sum(acc_scores) / len(acc_scores), 4) if acc_scores else 0.0,
        },
        "groundedness": {
            "strict_full": _rate_block(ground_strict, len(ground_scores)),
            "mean_score_0_2": round(sum(ground_scores) / len(ground_scores), 4) if ground_scores else 0.0,
        },
        "citation_accuracy": {
            "precision_micro": _rate_block(cit_supported_sum, cit_total_sum),
            "recall_when_required": _rate_block(cit_req_present, cit_req_total),
        },
        "abstention": {
            "correct_refusal": _rate_block(abst_correct, abst_total),
            "label_counts": dict(abstention_labels),
        },
        f"hit@{k}": {
            "rate": round(hit_rate, 4),
            "hits": hit_count,
            "total": hit_total,
            f"mrr@{k}": round(mrr, 4),
            "wilson_95_ci": [round(hit_lo, 4), round(hit_hi, 4)],
        },
    }


def load_csv_rows(path: Path | str) -> list[dict[str, str]]:
    with Path(path).open("r", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def load_gold_map(path: Path | str) -> dict[str, set[str]]:
    gold: dict[str, set[str]] = {}
    for row in load_csv_rows(path):
        rid = (row.get("id") or "").strip()
        ids = parse_gold_ids(row.get("gold_chunk_ids") or row.get("gold_relevant_doc_ids") or "")
        if rid and ids:
            gold[rid] = ids
    return gold


def _scores_by_answer(rows: list[dict[str, Any]], column: str) -> dict[tuple[str, str], str]:
    """Key by (question, blinded config): one question has one answer per configuration."""
    scores: dict[tuple[str, str], str] = {}
    for row in rows:
        rid = str(row.get("id") or "").strip()
        if not rid:
            continue
        key = (rid, str(row.get("blind_config") or "").strip())
        if key in scores:
            raise ValueError(f"Duplicate grading row: {key}")
        scores[key] = str(row.get(column) or "").strip()
    return scores


def split_by_config(rows: list[dict[str, Any]], key_rows: list[dict[str, str]]) -> dict[str, list[dict[str, Any]]]:
    """Group blinded rows by real configuration using the answer key."""
    real = {(k["id"], k["blind_config"]): k["real_config"] for k in key_rows}
    groups: dict[str, list[dict[str, Any]]] = {}
    for row in rows:
        key = (str(row.get("id") or "").strip(), str(row.get("blind_config") or "").strip())
        if key not in real:
            raise ValueError(f"Row not in answer key: {key}")
        groups.setdefault(real[key], []).append(row)
    return dict(sorted(groups.items()))


def compute_inter_rater_kappa(
    rows_a: list[dict[str, Any]],
    rows_b: list[dict[str, Any]],
    column: str = "accuracy_0_2",
) -> dict[str, Any]:
    map_a = _scores_by_answer(rows_a, column)
    map_b = _scores_by_answer(rows_b, column)
    shared = sorted(k for k in (set(map_a) & set(map_b)) if map_a[k] != "" and map_b[k] != "")
    if not shared:
        return {"column": column, "paired": 0, "kappa": None}
    seq_a = [map_a[k] for k in shared]
    seq_b = [map_b[k] for k in shared]
    return {
        "column": column,
        "paired": len(shared),
        "kappa": round(cohen_kappa(seq_a, seq_b), 4),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Compute GocDanSinh evaluation metrics from grading CSV")
    parser.add_argument("grading_csv", help="Path to filled grading_template.csv")
    parser.add_argument("--gold-csv", help="Optional CSV with id and gold_chunk_ids/gold_relevant_doc_ids")
    parser.add_argument("--second-rater-csv", help="Optional second grader CSV for Cohen's kappa")
    parser.add_argument("--kappa-column", default="accuracy_0_2", help="Column for Cohen's kappa (default: accuracy_0_2)")
    parser.add_argument("--khoa", help="Answer key JSON from chay_that.mjs; reports each configuration separately")
    parser.add_argument("--k", type=int, default=5, help="Top-K for Hit@K (default: 5)")
    parser.add_argument("--out", help="Optional path to save JSON report")
    args = parser.parse_args()

    rows = load_csv_rows(args.grading_csv)
    gold_map = load_gold_map(args.gold_csv) if args.gold_csv else None
    if args.khoa:
        key_rows = json.loads(Path(args.khoa).read_text(encoding="utf-8"))
        report = {"by_config": {name: compute_grading_metrics(group, gold_by_id=gold_map, k=args.k)
                                for name, group in split_by_config(rows, key_rows).items()}}
    else:
        if len({row.get("blind_config") for row in rows if row.get("blind_config")}) > 1:
            parser.error("Phiếu có nhiều cấu hình: thêm --khoa <tệp khóa> để tính riêng từng cấu hình.")
        report = compute_grading_metrics(rows, gold_by_id=gold_map, k=args.k)
    if args.second_rater_csv:
        rows_b = load_csv_rows(args.second_rater_csv)
        report["inter_rater"] = compute_inter_rater_kappa(rows, rows_b, column=args.kappa_column)

    output = json.dumps(report, ensure_ascii=False, indent=2)
    print(output)
    if args.out:
        Path(args.out).write_text(output, encoding="utf-8")


if __name__ == "__main__":
    main()
