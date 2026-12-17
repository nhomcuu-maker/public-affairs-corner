"""Structured Vietnamese legal/administrative text chunker.

Splits documents by Chương / Mục / Điều / Khoản / Điểm and marks attached forms
(Mẫu, Biểu mẫu, Phụ lục, Tờ khai, Đơn đề nghị).
"""
from __future__ import annotations

import re

RE_CHAPTER = re.compile(r"^\s*(Chương\s+(?:[IVXLCDM]+|\d+))\b(.*)$", re.IGNORECASE)
RE_SECTION = re.compile(r"^\s*(Mục\s+\d+)\b(.*)$", re.IGNORECASE)
RE_ARTICLE = re.compile(r"^\s*(Điều\s+\d+)\s*[.:]?(.*)$", re.IGNORECASE)
RE_CLAUSE = re.compile(r"^\s*(\d{1,3})\.\s+(.+)$")
RE_POINT = re.compile(r"^\s*([a-zđ])\)\s+(.+)$", re.IGNORECASE)
RE_FORM = re.compile(
    r"(?:^|\b)(Mẫu(?:\s+số)?\s+[A-Z0-9-]+(?:/[A-Z0-9-]+)?|Biểu\s+mẫu\s+(?:số\s+)?[A-Z0-9-]+|Phụ\s+lục\s+(?:[IVXLCDM]+|\d+)|Tờ\s+khai\s+[^\n.;]{3,60}|Đơn\s+đề\s+nghị\s+[^\n.;]{3,60})",
    re.IGNORECASE,
)


def detect_form_marker(text: str) -> tuple[bool, str]:
    """Return (is_form, form_code) if text represents or introduces an official form."""
    head = "\n".join(text.splitlines()[:4])
    m = RE_FORM.search(head)
    if not m:
        return False, ""
    code = re.sub(r"\s+", " ", m.group(1)).strip()
    return True, code


def _split_oversized(text: str, maxlen: int) -> list[str]:
    out: list[str] = []
    rest = text.strip()
    while len(rest) > maxlen:
        cut = rest.rfind(". ", 0, maxlen)
        if cut < maxlen // 2:
            cut = rest.rfind("\n", 0, maxlen)
        if cut < maxlen // 2:
            cut = maxlen
        else:
            cut += 1
        out.append(rest[:cut].strip())
        rest = rest[cut:].strip()
    if rest:
        out.append(rest)
    return out


def chunk_legal_document(text: str, maxlen: int = 1250) -> list[dict]:
    """Split Vietnamese legal text into structured chunks with hierarchy & form tags."""
    chapter = ""
    section = ""
    article = ""
    clause = ""
    point = ""
    in_form_block = False
    current_form_code = ""

    segments: list[dict] = []
    buf_lines: list[str] = []

    def flush():
        nonlocal buf_lines
        content = "\n".join(buf_lines).strip()
        buf_lines = []
        if not content:
            return
        is_form, detected_code = detect_form_marker(content)
        if in_form_block and not is_form:
            is_form = True
            detected_code = current_form_code
        parts = [p for p in (chapter, section, article, clause, point) if p]
        for piece in _split_oversized(content, maxlen):
            segments.append(
                {
                    "text": piece,
                    "chapter": chapter,
                    "section": section,
                    "article": article,
                    "clause": clause,
                    "point": point,
                    "structure_path": " > ".join(parts),
                    "is_form": is_form,
                    "form_code": detected_code if is_form else "",
                    "chunk_kind": "form" if is_form else "provision",
                }
            )

    for raw_line in text.splitlines():
        line = raw_line.rstrip()
        stripped = line.strip()
        if not stripped:
            if buf_lines:
                buf_lines.append("")
            continue

        m_form = RE_FORM.match(stripped)
        if m_form and not RE_ARTICLE.match(stripped) and not RE_CLAUSE.match(stripped) and not RE_POINT.match(stripped):
            flush()
            in_form_block = True
            current_form_code = re.sub(r"\s+", " ", m_form.group(1)).strip()
            clause = ""
            point = ""
            buf_lines.append(stripped)
            continue

        m_ch = RE_CHAPTER.match(stripped)
        if m_ch:
            flush()
            in_form_block = False
            current_form_code = ""
            chapter = re.sub(r"\s+", " ", m_ch.group(1)).strip()
            section = ""
            article = ""
            clause = ""
            point = ""
            buf_lines.append(stripped)
            continue

        m_sec = RE_SECTION.match(stripped)
        if m_sec:
            flush()
            in_form_block = False
            current_form_code = ""
            section = re.sub(r"\s+", " ", m_sec.group(1)).strip()
            article = ""
            clause = ""
            point = ""
            buf_lines.append(stripped)
            continue

        m_art = RE_ARTICLE.match(stripped)
        if m_art:
            flush()
            in_form_block = False
            current_form_code = ""
            article = re.sub(r"\s+", " ", m_art.group(1)).strip()
            clause = ""
            point = ""
            buf_lines.append(stripped)
            continue

        m_cl = RE_CLAUSE.match(stripped)
        if m_cl and article:
            current_len = sum(len(x) + 1 for x in buf_lines)
            if current_len + len(stripped) > maxlen or clause:
                flush()
            clause = f"Khoản {m_cl.group(1)}"
            point = ""
            buf_lines.append(stripped)
            continue

        m_pt = RE_POINT.match(stripped)
        if m_pt and article:
            current_len = sum(len(x) + 1 for x in buf_lines)
            if current_len + len(stripped) > maxlen or point:
                flush()
            point = f"Điểm {m_pt.group(1).lower()}"
            buf_lines.append(stripped)
            continue

        buf_lines.append(stripped)
        if sum(len(x) + 1 for x in buf_lines) >= maxlen:
            flush()

    flush()
    return segments
