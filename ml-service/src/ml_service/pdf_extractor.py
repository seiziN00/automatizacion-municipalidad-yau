"""Extracción de texto nativo y OCR selectivo con PyMuPDF."""

import os
import pymupdf as fitz

MAX_PAGES = 30
OCR_DPI = 150


class OcrUnavailableError(RuntimeError):
    """El entorno del servicio no puede ejecutar OCR."""


def _extract_page(page):
    text = page.get_text("text").strip()
    if text or not page.get_image_info():
        return text, False

    try:
        textpage = page.get_textpage_ocr(
            language=os.getenv("ML_OCR_LANGUAGE", "spa"),
            dpi=OCR_DPI,
            full=True,
            tessdata=os.getenv("TESSDATA_PREFIX") or None,
        )
    except (RuntimeError, OSError) as exc:
        raise OcrUnavailableError("OCR no disponible en el servicio ML") from exc
    return page.get_text("text", textpage=textpage).strip(), True


def extract_text(pdf_bytes: bytes) -> dict:
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except (RuntimeError, ValueError) as exc:
        raise ValueError("PDF inválido o dañado") from exc

    with doc:
        if doc.needs_pass:
            raise ValueError("El PDF está protegido con contraseña")
        pages = doc.page_count
        if pages > MAX_PAGES:
            raise ValueError(f"El PDF excede el límite de {MAX_PAGES} páginas")
        fragments = []
        ocr_pages = 0
        for page in doc:
            text, used_ocr = _extract_page(page)
            fragments.append(text)
            ocr_pages += used_ocr

    text = "\n".join(filter(None, fragments))
    if not text:
        raise ValueError("El PDF no contiene texto legible")
    return {"text": text, "pages": pages, "ocr_pages": ocr_pages}
