"""Command-line semantic search with grounded citations from the ingested documents.
Does not assert legal validity, and does not generate model answers.

Answer-mode safety: `--only-verified` is enabled by default. On a dataset where
matching chunks are unverified (`verified` is not boolean True), default answer
mode returns an empty result set (exit 0 + INFO line on stderr) — this is
intentional. When the ChromaDB collection is empty (`count == 0`) or unavailable,
or when a query/count operation fails, RetrievalError is raised (exit 2 +
RETRIEVAL_ERROR on stderr).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from embedding_models import DEFAULT_EMBEDDING, MODELS
from hybrid_search import CHROMA_PATH, DenseChromaRetriever, RetrievalError

ROOT = Path(__file__).resolve().parents[2]


def _build_domain_topic_where(domain: str | None = None, topic: str | None = None) -> dict[str, Any] | None:
    """Build Chroma `where` filter matching DenseChromaRetriever.search syntax."""
    where: dict[str, Any] = {}
    if domain:
        where["domain"] = domain
    if topic:
        where["topic"] = topic
    if not where:
        return None
    if len(where) > 1:
        return {"$and": [{k: v} for k, v in where.items()]}
    return where


def count_filtered_corpus(
    collection: Any,
    domain: str | None = None,
    topic: str | None = None,
) -> tuple[int, int]:
    """Trả về (N, M).

    N = số id duy nhất trong collection khớp domain/topic (trước bộ lọc verified).
    M = số đoạn CHƯA DUYỆT trong corpus sau bộ lọc domain/topic: trong N, số id
        có metadata 'verified' không phải boolean True (thiếu khóa / False /
        giá trị khác đều tính). M KHÔNG phải số đoạn thực tế bị loại khỏi
        kết quả top-k của câu truy vấn hiện tại.
    """
    where = _build_domain_topic_where(domain=domain, topic=topic)
    kwargs: dict[str, Any] = {"include": ["metadatas"]}
    if where is not None:
        kwargs["where"] = where

    try:
        res = collection.get(**kwargs)
    except Exception as exc:
        raise RetrievalError(f"ChromaDB get failed while counting corpus: {type(exc).__name__}: {exc}") from exc

    ids = res.get("ids") or []
    metadatas = res.get("metadatas") or []

    seen: dict[str, bool] = {}
    for idx, cid in enumerate(ids):
        key = str(cid)
        if key in seen:
            continue
        meta = metadatas[idx] if idx < len(metadatas) and isinstance(metadatas[idx], dict) else {}
        seen[key] = meta.get("verified") is True

    n = len(seen)
    m = sum(1 for is_ver in seen.values() if not is_ver)
    return (n, m)


def format_empty_info(n: int, m: int, only_verified: bool) -> str:
    """Format diagnostic INFO line for a valid empty search result."""
    shown_m = m if only_verified else 0
    return f"INFO: 0 kết quả; corpus={n} đoạn, loại vì chưa duyệt={shown_m}"


def run_semantic_search(
    question: str,
    domain: str | None = None,
    topic: str | None = None,
    limit: int = 5,
    only_verified: bool = True,
    chroma_path: Path | str = CHROMA_PATH,
    retriever: DenseChromaRetriever | None = None,
    embedding: str = DEFAULT_EMBEDDING,
) -> tuple[list[dict[str, Any]], DenseChromaRetriever]:
    """Execute semantic search; raises RetrievalError when collection is empty/unavailable or fails."""
    dense = retriever or DenseChromaRetriever(chroma_path=chroma_path, embedding=embedding)
    results = dense.search(
        question,
        limit=max(1, min(20, limit)),
        domain=domain,
        topic=topic,
        only_verified=only_verified,
    )
    return results, dense


def main() -> None:
    p = argparse.ArgumentParser(
        description=(
            "Semantic search over ChromaDB. --only-verified is enabled by default "
            "(exit 0 + INFO on valid empty results; exit 2 + RETRIEVAL_ERROR on failure)."
        )
    )
    p.add_argument("question")
    p.add_argument("--domain", choices=["LEGAL", "ADMIN"])
    p.add_argument("--topic")
    p.add_argument("--limit", type=int, default=5)
    p.add_argument("--chroma", default=str(CHROMA_PATH))
    p.add_argument(
        "--only-verified",
        action=argparse.BooleanOptionalAction,
        default=True,
        help="Return only chunks with verified=true (default: enabled for answer mode).",
    )
    p.add_argument(
        "--embedding",
        choices=sorted(MODELS),
        default=DEFAULT_EMBEDDING,
        help="Embedding model / Chroma collection (default: minilm).",
    )
    args = p.parse_args()

    try:
        results, dense = run_semantic_search(
            question=args.question,
            domain=args.domain,
            topic=args.topic,
            limit=args.limit,
            only_verified=args.only_verified,
            chroma_path=args.chroma,
            embedding=args.embedding,
        )
        if not results:
            # Access internal _collection because hybrid_search.py is outside Q-FIX-01b edit scope.
            n, m = count_filtered_corpus(
                dense._collection,
                domain=args.domain,
                topic=args.topic,
            )
            print(format_empty_info(n, m, only_verified=args.only_verified), file=sys.stderr)
            return
    except RetrievalError as exc:
        print(f"RETRIEVAL_ERROR: {type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(2)

    for item in results:
        print(
            json.dumps(
                {
                    "title": item["title"],
                    "topic": item["topic"],
                    "source_url": item["source_url"],
                    "score_distance": item["score_distance"],
                    "verified": item["verified"],
                    "excerpt": item["excerpt"],
                },
                ensure_ascii=False,
            )
        )


if __name__ == "__main__":
    main()
