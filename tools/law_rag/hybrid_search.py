"""Hybrid retrieval combining BM25 (chunks.jsonl) and ChromaDB vector search
using Reciprocal Rank Fusion (RRF, default k=60).

Strictly read-only: does not modify data/law_rag/processed/chunks.jsonl or
data/law_rag/chroma/.

Answer-mode safety: `--only-verified` is enabled by default (`--no-only-verified`
to inspect unverified chunks). On the current repository dataset where 100% of
chunks have `verified=false`, default answer mode returns an empty result set —
this is intentional to prevent unverified text from being served as legal advice.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

# Allow running either as `python tools/law_rag/hybrid_search.py` or as a module.
_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from bm25_search import BM25Index, CHUNKS_PATH, is_chunk_published_and_effective, load_chunks
from embedding_models import DEFAULT_EMBEDDING, MODELS, encode_query, get_spec, load_model

ROOT = Path(__file__).resolve().parents[2]
CHROMA_PATH = ROOT / "data" / "law_rag" / "chroma"


class RetrievalError(RuntimeError):
    """Raised when a retrieval backend (e.g. ChromaDB) is unavailable or fails."""


class DenseChromaRetriever:
    """Read-only wrapper over the existing ChromaDB collection."""

    def __init__(
        self,
        chroma_path: Path | str = CHROMA_PATH,
        embedding: str = DEFAULT_EMBEDDING,
    ) -> None:
        self.chroma_path = Path(chroma_path)
        self.spec = get_spec(embedding)
        self.collection_name = self.spec.collection
        self._collection = None
        self._model = None
        self.available = False
        self.count = 0
        self.status_note = ""
        self._init_collection()

    def _init_collection(self) -> None:
        import sqlite3

        if not self.chroma_path.exists():
            self.status_note = f"Chroma directory missing: {self.chroma_path}"
            return

        sqlite_file = self.chroma_path / "chroma.sqlite3"
        if sqlite_file.is_file():
            try:
                uri = f"file:{sqlite_file.as_posix()}?mode=ro"
                with sqlite3.connect(uri, uri=True) as conn:
                    cur = conn.execute("SELECT name FROM collections")
                    existing_ro = [r[0] for r in cur.fetchall()]
                if self.collection_name not in existing_ro:
                    self.status_note = (
                        f"Collection '{self.collection_name}' not found in {self.chroma_path} "
                        f"(found: {existing_ro}; read-only check)"
                    )
                    return
            except sqlite3.Error:
                pass

        import chromadb

        client = chromadb.PersistentClient(path=str(self.chroma_path))
        existing = [c.name for c in client.list_collections()]
        if self.collection_name not in existing:
            self.status_note = (
                f"Collection '{self.collection_name}' not found in {self.chroma_path} "
                f"(found: {existing})"
            )
            return

        col = client.get_collection(self.collection_name)
        self._collection = col
        self.count = int(col.count())
        if self.count == 0:
            self.status_note = f"Collection '{self.collection_name}' is empty (0 chunks)"
            return
        self.available = True
        self.status_note = f"Ready ({self.count} chunks)"

    def _ensure_model(self):
        if self._model is None:
            try:
                self._model = load_model(self.spec)
            except Exception as exc:
                raise RetrievalError(f"Embedding model unavailable: {exc}") from exc
        return self._model

    def search(
        self,
        query: str,
        limit: int = 20,
        domain: str | None = None,
        topic: str | None = None,
        only_verified: bool = True,
    ) -> list[dict[str, Any]]:
        if not self.available or self._collection is None or self.count == 0:
            raise RetrievalError(
                f"Dense Chroma retriever unavailable: {self.status_note or 'collection not ready'}"
            )

        model = self._ensure_model()
        where: dict[str, Any] = {}
        if domain:
            where["domain"] = domain
        if topic:
            where["topic"] = topic
        if only_verified:
            where["verified"] = True
        if len(where) > 1:
            where = {"$and": [{k: v} for k, v in where.items()]}

        n_results = max(1, min(self.count, limit))
        query_kwargs: dict[str, Any] = {
            "query_embeddings": [encode_query(model, self.spec, query)],
            "n_results": n_results,
            "include": ["metadatas", "documents", "distances"],
        }
        if where:
            query_kwargs["where"] = where

        try:
            res = self._collection.query(**query_kwargs)
        except Exception as exc:
            raise RetrievalError(
                f"ChromaDB query failed: {type(exc).__name__}: {exc}"
            ) from exc
        ids = (res.get("ids") or [[]])[0]
        metadatas = (res.get("metadatas") or [[]])[0]
        documents = (res.get("documents") or [[]])[0]
        distances = (res.get("distances") or [[]])[0]

        results: list[dict[str, Any]] = []
        for chunk_id, meta, doc, dist in zip(ids, metadatas, documents, distances):
            meta = meta or {}
            is_verified = bool(meta.get("verified", False))
            if only_verified and not is_chunk_published_and_effective(meta):
                continue
            results.append(
                {
                    "id": chunk_id,
                    "title": meta.get("title", ""),
                    "domain": meta.get("domain", ""),
                    "topic": meta.get("topic", ""),
                    "source_url": meta.get("url", ""),
                    "score_distance": round(float(dist), 6),
                    "rank": len(results) + 1,
                    "verified": is_verified,
                    "excerpt": str(doc or "")[:700],
                }
            )
        return results


def rrf_fuse(
    bm25_results: list[dict[str, Any]],
    dense_results: list[dict[str, Any]],
    k: int = 60,
    limit: int = 5,
    chunk_lookup: dict[str, dict[str, Any]] | None = None,
    only_verified: bool = False,
) -> list[dict[str, Any]]:
    """Reciprocal Rank Fusion (RRF): score(d) = sum(1 / (k + rank_i(d)))."""
    if k <= 0:
        raise ValueError("RRF k must be positive")

    fused: dict[str, dict[str, Any]] = {}

    def _is_verified(item: dict[str, Any]) -> bool:
        base = (chunk_lookup or {}).get(item["id"], {})
        merged = {**item, **base}
        return is_chunk_published_and_effective(merged)

    def _ensure_entry(item: dict[str, Any]) -> dict[str, Any]:
        cid = item["id"]
        if cid not in fused:
            base = (chunk_lookup or {}).get(cid, {})
            fused[cid] = {
                "id": cid,
                "document_id": base.get("document_id", item.get("document_id", "")),
                "title": item.get("title") or base.get("title", ""),
                "domain": item.get("domain") or base.get("domain", ""),
                "topic": item.get("topic") or base.get("topic", ""),
                "source_url": item.get("source_url") or base.get("url", ""),
                "rrf_score": 0.0,
                "bm25_rank": None,
                "bm25_score": None,
                "dense_rank": None,
                "dense_distance": None,
                "verified": _is_verified(item),
                "excerpt": item.get("excerpt") or str(base.get("text", ""))[:700],
            }
        return fused[cid]

    b_rank = 0
    for item in bm25_results:
        if only_verified and not _is_verified(item):
            continue
        b_rank += 1
        entry = _ensure_entry(item)
        entry["rrf_score"] += 1.0 / (k + b_rank)
        entry["bm25_rank"] = b_rank
        entry["bm25_score"] = item.get("score")

    d_rank = 0
    for item in dense_results:
        if only_verified and not _is_verified(item):
            continue
        d_rank += 1
        entry = _ensure_entry(item)
        entry["rrf_score"] += 1.0 / (k + d_rank)
        entry["dense_rank"] = d_rank
        entry["dense_distance"] = item.get("score_distance")

    ranked = sorted(
        fused.values(),
        key=lambda x: (
            -x["rrf_score"],
            x["bm25_rank"] if x["bm25_rank"] is not None else 10**9,
            x["dense_rank"] if x["dense_rank"] is not None else 10**9,
            x["id"],
        ),
    )

    out: list[dict[str, Any]] = []
    for idx, entry in enumerate(ranked[: max(1, limit)], start=1):
        entry["rank"] = idx
        entry["rrf_score"] = round(entry["rrf_score"], 8)
        out.append(entry)
    return out


class HybridRetriever:
    """Combines BM25Index and DenseChromaRetriever via RRF (k=60)."""

    def __init__(
        self,
        chunks_path: Path | str = CHUNKS_PATH,
        chroma_path: Path | str = CHROMA_PATH,
        tokenizer: str = "underthesea",
        rrf_k: int = 60,
        domain: str | None = None,
        topic: str | None = None,
        only_verified: bool = True,
        dense_retriever: DenseChromaRetriever | None = None,
        embedding: str = DEFAULT_EMBEDDING,
    ) -> None:
        self.chunks = load_chunks(
            chunks_path,
            domain=domain,
            topic=topic,
            only_verified=only_verified,
        )
        self.chunk_lookup = {c["id"]: c for c in self.chunks}
        self.bm25 = BM25Index(self.chunks, tokenizer=tokenizer)
        self.dense = dense_retriever or DenseChromaRetriever(
            chroma_path=chroma_path, embedding=embedding
        )
        self.tokenizer = tokenizer
        self.rrf_k = rrf_k
        self.domain = domain
        self.topic = topic
        self.only_verified = only_verified

    def search(
        self,
        query: str,
        limit: int = 5,
        candidate_k: int = 20,
    ) -> list[dict[str, Any]]:
        pool_k = max(limit, candidate_k)
        bm25_res = self.bm25.search(query, limit=pool_k, only_verified=self.only_verified)
        dense_res = self.dense.search(
            query,
            limit=pool_k,
            domain=self.domain,
            topic=self.topic,
            only_verified=self.only_verified,
        )
        return rrf_fuse(
            bm25_res,
            dense_res,
            k=self.rrf_k,
            limit=limit,
            chunk_lookup=self.chunk_lookup,
            only_verified=self.only_verified,
        )


def main() -> None:
    parser = argparse.ArgumentParser(
        description=(
            "Hybrid search (BM25 + ChromaDB) using RRF (k=60). By default "
            "--only-verified is enabled (returns empty on current 100%% verified=false "
            "data; pass --no-only-verified to inspect unverified chunks)."
        )
    )
    parser.add_argument("question", help="Search query in Vietnamese")
    parser.add_argument(
        "--tokenizer",
        choices=["whitespace", "underthesea"],
        default="underthesea",
        help="BM25 tokenizer (default: underthesea)",
    )
    parser.add_argument("--rrf-k", type=int, default=60, help="RRF constant k (default: 60)")
    parser.add_argument(
        "--only-verified",
        action=argparse.BooleanOptionalAction,
        default=True,
        help=(
            "Return only verified=true chunks (default: enabled for answer mode; "
            "returns empty on current 100%% verified=false dataset unless --no-only-verified is passed)."
        ),
    )
    parser.add_argument("--domain", choices=["LEGAL", "ADMIN", "SCAM"])
    parser.add_argument("--topic")
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--candidate-k", type=int, default=20)
    parser.add_argument("--chunks", default=str(CHUNKS_PATH))
    parser.add_argument("--chroma", default=str(CHROMA_PATH))
    parser.add_argument(
        "--embedding",
        choices=sorted(MODELS),
        default=DEFAULT_EMBEDDING,
        help="Embedding model / Chroma collection (default: minilm).",
    )
    args = parser.parse_args()

    retriever = HybridRetriever(
        chunks_path=args.chunks,
        chroma_path=args.chroma,
        tokenizer=args.tokenizer,
        rrf_k=args.rrf_k,
        domain=args.domain,
        topic=args.topic,
        only_verified=args.only_verified,
        embedding=args.embedding,
    )
    try:
        results = retriever.search(
            args.question,
            limit=args.limit,
            candidate_k=args.candidate_k,
        )
    except RetrievalError as exc:
        print(f"RETRIEVAL_ERROR: {type(exc).__name__}: {exc}", file=sys.stderr)
        sys.exit(2)

    if not results:
        all_chunks = load_chunks(
            args.chunks,
            domain=args.domain,
            topic=args.topic,
            only_verified=False,
        )
        unverified_count = (
            sum(1 for c in all_chunks if not bool(c.get("verified", False)))
            if args.only_verified
            else 0
        )
        print(
            f"INFO: 0 kết quả; corpus={len(all_chunks)} đoạn, loại vì chưa duyệt={unverified_count}",
            file=sys.stderr,
        )
        return

    for item in results:
        print(json.dumps(item, ensure_ascii=False))


if __name__ == "__main__":
    main()
