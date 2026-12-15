"""Command-line semantic search with grounded citations from the ingested documents.
Does not assert legal validity, and does not generate model answers.

Answer-mode safety: `--only-verified` is enabled by default (`--no-only-verified`
to inspect unverified chunks). On the current repository dataset where 100% of
chunks have `verified=false`, default answer mode returns an empty result set
(exit 0 + INFO line on stderr) — this is intentional. Retrieval/ChromaDB errors
raise RetrievalError (exit 2 + RETRIEVAL_ERROR on stderr).
"""
import argparse, json, sys
from pathlib import Path

_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from hybrid_search import CHROMA_PATH, DenseChromaRetriever, RetrievalError

ROOT = Path(__file__).resolve().parents[2]


def run_semantic_search(
    question: str,
    domain: str | None = None,
    topic: str | None = None,
    limit: int = 5,
    only_verified: bool = True,
    chroma_path: Path | str = CHROMA_PATH,
    retriever: DenseChromaRetriever | None = None,
) -> tuple[list[dict], int]:
    """Execute semantic search; raises RetrievalError on backend failure."""
    dense = retriever or DenseChromaRetriever(chroma_path=chroma_path)
    results = dense.search(
        question,
        limit=max(1, min(20, limit)),
        domain=domain,
        topic=topic,
        only_verified=only_verified,
    )
    return results, int(getattr(dense, "count", 0))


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
    args = p.parse_args()

    try:
        results, corpus_count = run_semantic_search(
            question=args.question,
            domain=args.domain,
            topic=args.topic,
            limit=args.limit,
            only_verified=args.only_verified,
            chroma_path=args.chroma,
        )
    except RetrievalError as exc:
        print(f"RETRIEVAL_ERROR: {type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(2)

    if not results:
        unverified_est = corpus_count if args.only_verified else 0
        print(
            f"INFO: 0 kết quả; corpus={corpus_count} đoạn, loại vì chưa duyệt={unverified_est}",
            file=sys.stderr,
        )
        return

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
