#!/usr/bin/env python3
"""Extract text from a PDF using PyMuPDF (fitz), falling back to Tesseract OCR for scanned PDFs."""
import json
import os
import subprocess
import sys
import tempfile

import pymupdf


def ocr_page(page) -> str:
    pix = page.get_pixmap(dpi=200)
    fd, tmp_png = tempfile.mkstemp(suffix=".png")
    os.close(fd)
    try:
        pix.save(tmp_png)
        proc = subprocess.run(
            ["tesseract", tmp_png, "stdout", "-l", "vie+eng"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=45,
        )
        return (proc.stdout or "").strip()
    finally:
        if os.path.exists(tmp_png):
            os.remove(tmp_png)


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "error": "Missing PDF path"}))
        return 1
    pdf_path = sys.argv[1]
    try:
        doc = pymupdf.open(pdf_path)
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)}))
        return 1

    pages = len(doc)
    texts = []
    for i in range(min(pages, 15)):
        texts.append((doc[i].get_text("text") or "").strip())
    combined = "\n\n".join(t for t in texts if t).strip()
    used_ocr = False

    if len(combined) < 350:
        ocr_texts = []
        for i in range(min(pages, 5)):
            try:
                t = ocr_page(doc[i])
                if t:
                    ocr_texts.append(t)
            except Exception:
                pass
        if ocr_texts:
            combined = "\n\n".join(ocr_texts).strip()
            used_ocr = True

    print(
        json.dumps(
            {
                "ok": True,
                "pages": pages,
                "used_ocr": used_ocr,
                "text": combined[:18000],
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
