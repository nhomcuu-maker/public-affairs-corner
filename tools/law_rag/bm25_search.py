"""BM25 lexical search over data/law_rag/processed/chunks.jsonl.

Supports comparing whitespace tokenization vs Vietnamese word segmentation
via `underthesea`. Strictly read-only with respect to data/.

Answer-mode safety: `--only-verified` is enabled by default (`--no-only-verified`
to inspect unverified chunks). On the current repository dataset where 100% of
chunks have `verified=false`, default answer mode returns an empty result set —
this is intentional to prevent unverified text from being served as legal advice.
"""
from __future__ import annotations

import argparse
from datetime import date
import json
import re
import unicodedata
from pathlib import Path
from typing import Any, Callable, Iterable

from rank_bm25 import BM25Okapi

ROOT = Path(__file__).resolve().parents[2]
CHUNKS_PATH = ROOT / "data" / "law_rag" / "processed" / "chunks.jsonl"

# Keep Vietnamese letters, digits, underscores (for underthesea compounds),
# and slash/hyphen inside legal codes like 117/2026/tt-btc or 374/2025/nd-cp.
_PUNCT_RE = re.compile(r"[^\w\s/\-]", flags=re.UNICODE)
_EDGE_PUNCT_RE = re.compile(r"^[/\-_]+|[/\-_]+$")

_UNDERTHESEA_TOKENIZE: Callable[[str], str] | None = None


def _get_underthesea_tokenizer() -> Callable[[str], str]:
    global _UNDERTHESEA_TOKENIZE
    if _UNDERTHESEA_TOKENIZE is None:
        from underthesea import word_tokenize as uts_word_tokenize

        _UNDERTHESEA_TOKENIZE = lambda text: uts_word_tokenize(text, format="text")
    return _UNDERTHESEA_TOKENIZE


def normalize_text(text: str) -> str:
    return unicodedata.normalize("NFC", str(text or "")).strip()


def tokenize(text: str, method: str = "whitespace") -> list[str]:
    """Tokenize Vietnamese legal text using `whitespace` or `underthesea`."""
    cleaned = normalize_text(text)
    if not cleaned:
        return []

    if method == "underthesea":
        segmented = _get_underthesea_tokenizer()(cleaned)
        raw_tokens = _PUNCT_RE.sub(" ", segmented.lower()).split()
    elif method == "whitespace":
        raw_tokens = _PUNCT_RE.sub(" ", cleaned.lower()).split()
    else:
        raise ValueError(f"Unsupported tokenizer method: {method!r}")

    tokens: list[str] = []
    for tok in raw_tokens:
        tok = _EDGE_PUNCT_RE.sub("", tok)
        if tok:
            tokens.append(tok)
    return tokens


def is_chunk_published_and_effective(chunk: dict[str, Any], as_of: date | None = None) -> bool:
    """Only verified, published, and currently effective documents belong in the AI index."""
    if not bool(chunk.get("verified", False)):
        return False
    editorial = str(chunk.get("editorial_status") or "").strip().lower()
    if editorial and editorial != "published":
        return False
    validity = str(chunk.get("validity_status") or "").strip().lower()
    if validity in {"het_hieu_luc", "ngung_hieu_luc", "chua_hieu_luc"}:
        return False
    eff_to = str(chunk.get("effective_to") or "").strip()[:10]
    if eff_to:
        try:
            ref_date = as_of or date.today()
            if date.fromisoformat(eff_to) <= ref_date:
                return False
        except ValueError:
            pass
    return True


def load_chunks(
    chunks_path: Path | str = CHUNKS_PATH,
    domain: str | None = None,
    topic: str | None = None,
    only_verified: bool = False,
) -> list[dict[str, Any]]:
    path = Path(chunks_path)
    if not path.is_file():
        raise FileNotFoundError(f"Chunks file not found: {path}")

    items: list[dict[str, Any]] = []
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            if domain and str(obj.get("domain", "")).upper() != domain.upper():
                continue
            if topic and str(obj.get("topic", "")) != topic:
                continue
            if only_verified and not bool(obj.get("verified", False)):
                continue
            items.append(obj)
    return items


class BM25Index:
    """In-memory BM25Okapi index built from chunks.jsonl (read-only)."""

    def __init__(
        self,
        chunks: list[dict[str, Any]],
        tokenizer: str = "whitespace",
        include_title: bool = True,
    ) -> None:
        self.chunks = chunks
        self.tokenizer = tokenizer
        self.include_title = include_title
        self.corpus_tokens: list[list[str]] = [
            tokenize(self._doc_text(chunk), method=tokenizer) for chunk in chunks
        ]
        self.bm25 = BM25Okapi(self.corpus_tokens) if chunks else None

    def _doc_text(self, chunk: dict[str, Any]) -> str:
        text = str(chunk.get("text") or "")
        if self.include_title and chunk.get("title"):
            return f"{chunk['title']}\n{text}"
        return text

    def search(
        self,
        query: str,
        limit: int = 5,
        only_verified: bool = True,
    ) -> list[dict[str, Any]]:
        if not self.chunks or self.bm25 is None:
            return []
        q_tokens = tokenize(query, method=self.tokenizer)
        if not q_tokens:
            return []

        scores = self.bm25.get_scores(q_tokens)
        ranked_indices = sorted(
            range(len(scores)),
            key=lambda idx: (-float(scores[idx]), idx),
        )

        results: list[dict[str, Any]] = []
        top_n = max(1, min(len(ranked_indices), limit))
        for idx in ranked_indices:
            if len(results) >= top_n:
                break
            score = float(scores[idx])
            if score <= 0.0:
                break
            chunk = self.chunks[idx]
            is_verified = bool(chunk.get("verified", False))
            if only_verified and not is_chunk_published_and_effective(chunk):
                continue
            results.append(
                {
                    "id": chunk["id"],
                    "document_id": chunk.get("document_id", ""),
                    "title": chunk.get("title", ""),
                    "domain": chunk.get("domain", ""),
                    "topic": chunk.get("topic", ""),
                    "source_url": chunk.get("url", ""),
                    "score": round(score, 6),
                    "rank": len(results) + 1,
                    "tokenizer": self.tokenizer,
                    "verified": is_verified,
                    "excerpt": str(chunk.get("text", ""))[:700],
                }
            )
        return results


def compare_tokenizers(
    queries: Iterable[str],
    chunks_path: Path | str = CHUNKS_PATH,
    domain: str | None = None,
    topic: str | None = None,
    limit: int = 5,
    only_verified: bool = True,
) -> list[dict[str, Any]]:
    chunks = load_chunks(chunks_path, domain=domain, topic=topic, only_verified=only_verified)
    ws_index = BM25Index(chunks, tokenizer="whitespace")
    uts_index = BM25Index(chunks, tokenizer="underthesea")

    report: list[dict[str, Any]] = []
    for q in queries:
        ws_tokens = tokenize(q, method="whitespace")
        uts_tokens = tokenize(q, method="underthesea")
        ws_res = ws_index.search(q, limit=limit, only_verified=only_verified)
        uts_res = uts_index.search(q, limit=limit, only_verified=only_verified)
        ws_ids = [r["id"] for r in ws_res]
        uts_ids = [r["id"] for r in uts_res]
        overlap = len(set(ws_ids) & set(uts_ids))
        report.append(
            {
                "question": q,
                "only_verified": only_verified,
                "whitespace_tokens": ws_tokens,
                "underthesea_tokens": uts_tokens,
                "whitespace_top_ids": ws_ids,
                "underthesea_top_ids": uts_ids,
                "overlap_at_k": overlap,
                "whitespace_results": ws_res,
                "underthesea_results": uts_res,
            }
        )
    return report


def main() -> None:
    parser = argparse.ArgumentParser(
        description=(
            "BM25 search over chunks.jsonl. By default --only-verified is enabled "
            "(returns empty on current dataset where all chunks have verified=false; "
            "pass --no-only-verified to inspect unverified chunks)."
        )
    )
    parser.add_argument("question", help="Search query in Vietnamese")
    parser.add_argument(
        "--tokenizer",
        choices=["whitespace", "underthesea"],
        default="whitespace",
        help="Tokenization method (default: whitespace)",
    )
    parser.add_argument(
        "--compare",
        action="store_true",
        help="Compare whitespace vs underthesea on the given query",
    )
    parser.add_argument(
        "--only-verified",
        action=argparse.BooleanOptionalAction,
        default=True,
        help=(
            "Return only chunks with verified=true (default: enabled for answer mode; "
            "with current 100%% verified=false data results will be empty unless --no-only-verified is passed)."
        ),
    )
    parser.add_argument("--domain", choices=["LEGAL", "ADMIN", "SCAM"])
    parser.add_argument("--topic")
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--chunks", default=str(CHUNKS_PATH))
    args = parser.parse_args()

    if args.compare:
        report = compare_tokenizers(
            [args.question],
            chunks_path=args.chunks,
            domain=args.domain,
            topic=args.topic,
            limit=args.limit,
            only_verified=args.only_verified,
        )[0]
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return

    chunks = load_chunks(
        args.chunks,
        domain=args.domain,
        topic=args.topic,
        only_verified=args.only_verified,
    )
    index = BM25Index(chunks, tokenizer=args.tokenizer)
    for item in index.search(args.question, limit=args.limit, only_verified=args.only_verified):
        print(json.dumps(item, ensure_ascii=False))


if __name__ == "__main__":
    main()
