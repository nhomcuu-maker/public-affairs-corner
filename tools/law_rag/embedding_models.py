"""Các mô hình nhúng dùng được cho chỉ mục ChromaDB của tools/law_rag.

Mỗi mô hình có collection riêng vì vector khác số chiều, không trộn được.
`minilm` là mặc định. `nemotron` là lựa chọn thử nghiệm, chưa nối vào web.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class EmbeddingSpec:
    key: str
    model_name: str
    collection: str
    revision: str | None = None
    # Nemotron được huấn luyện với hai tiền tố này; thiếu chúng thì kết quả kém đi.
    query_prompt: str | None = None
    document_prompt: str | None = None
    max_seq_length: int | None = None
    batch_size: int = 32
    model_kwargs: dict[str, Any] = field(default_factory=dict)
    # Mô hình lớn không được tự tải ngầm khi tìm kiếm.
    auto_download: bool = True
    download_note: str = ""


MODELS: dict[str, EmbeddingSpec] = {
    "minilm": EmbeddingSpec(
        key="minilm",
        model_name="sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
        collection="gds_legal_v1",
    ),
    "nemotron": EmbeddingSpec(
        key="nemotron",
        model_name="nvidia/Nemotron-3.5-Embed-1B-BF16",
        collection="gds_legal_nemotron_v1",
        revision="ab4d88adee8bd90a9435da5cc3c44088d9e9faa1",
        query_prompt="query: ",
        document_prompt="passage: ",
        max_seq_length=1024,
        batch_size=1,
        # CPU không hỗ trợ bfloat16 chạy chậm hơn khoảng 6 lần (đo trên i5-12500H).
        model_kwargs={"dtype": "float32"},
        auto_download=False,
        download_note="khoảng 3,1 GB",
    ),
}
DEFAULT_EMBEDDING = "minilm"


def get_spec(key: str) -> EmbeddingSpec:
    try:
        return MODELS[key]
    except KeyError:
        raise ValueError(f"Mô hình nhúng không hợp lệ: {key!r}; chọn một trong {sorted(MODELS)}") from None


def load_model(spec: EmbeddingSpec, allow_download: bool = False):
    """Nạp từ máy trước; chỉ tải về khi mô hình cho phép hoặc người dùng yêu cầu."""
    from sentence_transformers import SentenceTransformer

    kwargs: dict[str, Any] = {}
    if spec.revision:
        kwargs["revision"] = spec.revision
    if spec.model_kwargs:
        kwargs["model_kwargs"] = dict(spec.model_kwargs)
    try:
        model = SentenceTransformer(spec.model_name, local_files_only=True, **kwargs)
    except Exception as exc:
        if not (allow_download or spec.auto_download):
            raise RuntimeError(
                f"Không nạp được {spec.model_name} từ máy ({type(exc).__name__}: {exc}). "
                f"Nếu chưa tải ({spec.download_note}), chạy: "
                f"pipeline.py index --embedding {spec.key} --download"
            ) from exc
        model = SentenceTransformer(spec.model_name, **kwargs)
    if spec.max_seq_length:
        model.max_seq_length = spec.max_seq_length
    return model


def _encode(model, value, prompt: str | None, **kwargs):
    if prompt:
        kwargs["prompt"] = prompt
    return model.encode(value, normalize_embeddings=True, **kwargs).tolist()


def encode_query(model, spec: EmbeddingSpec, text: str) -> list[float]:
    return _encode(model, text, spec.query_prompt)


def encode_documents(model, spec: EmbeddingSpec, texts: list[str]) -> list[list[float]]:
    return _encode(model, texts, spec.document_prompt, batch_size=spec.batch_size)
