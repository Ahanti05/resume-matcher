import io
import re
from pypdf import PdfReader


class PDFExtractionError(ValueError):
    """Raised when a PDF is invalid, encrypted, or has no extractable text."""


def clean_text(text: str) -> str:
    """Normalize whitespace and strip control characters from input text."""
    # Remove null bytes and non-printable control chars except newlines/tabs
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", text)
    # Normalize curly quotes and dashes
    cleaned = (
        cleaned.replace("\u2018", "'")
        .replace("\u2019", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2013", "-")
        .replace("\u2014", "-")
    )
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def extract_text_from_pdf(pdf_bytes: bytes) -> tuple[str, int]:
    """Extract cleaned text and word count from PDF bytes in memory.

    Raises PDFExtractionError for invalid PDFs, encrypted PDFs, or scanned PDFs with no text.
    """
    if not pdf_bytes or not pdf_bytes.lstrip().startswith(b"%PDF-"):
        raise PDFExtractionError("Uploaded file is not a valid PDF document.")

    try:
        reader = PdfReader(io.BytesIO(pdf_bytes))
    except Exception as exc:
        raise PDFExtractionError("Could not read PDF file. It may be corrupted.") from exc

    if reader.is_encrypted:
        raise PDFExtractionError(
            "This PDF is password-protected. Please upload an unencrypted PDF."
        )

    pages_text: list[str] = []
    for page in reader.pages:
        try:
            page_text = page.extract_text() or ""
        except Exception:
            page_text = ""
        if page_text.strip():
            pages_text.append(page_text)

    combined = clean_text("\n".join(pages_text))
    words = re.findall(r"\b\w+\b", combined)
    if len(words) < 15:
        raise PDFExtractionError(
            "No readable text was found in this PDF. It looks like a scanned image or empty file. "
            "Please export a text-based PDF from Word, Google Docs, or LaTeX."
        )

    return combined, len(words)
