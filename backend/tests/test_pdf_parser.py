import pytest

from app.services.pdf_parser import PDFExtractionError, clean_text, extract_text_from_pdf
from tests.conftest import make_pdf_bytes


def test_extract_text_from_valid_pdf(sample_pdf_bytes: bytes):
    text, word_count = extract_text_from_pdf(sample_pdf_bytes)
    assert "Alex Chen" in text
    assert "PostgreSQL" in text
    assert word_count >= 15


def test_rejects_non_pdf_bytes():
    with pytest.raises(PDFExtractionError, match="not a valid PDF"):
        extract_text_from_pdf(b"<html>not a pdf</html>")


def test_rejects_corrupted_pdf_bytes():
    with pytest.raises(PDFExtractionError, match="Could not read PDF"):
        extract_text_from_pdf(b"%PDF-1.4\n%%%corrupted_garbage_content")


def test_rejects_scanned_or_blank_pdf(blank_pdf_bytes: bytes):
    with pytest.raises(PDFExtractionError, match="No readable text"):
        extract_text_from_pdf(blank_pdf_bytes)


def test_rejects_nearly_empty_pdf():
    tiny_pdf = make_pdf_bytes(["Hello world"])
    with pytest.raises(PDFExtractionError, match="No readable text"):
        extract_text_from_pdf(tiny_pdf)


def test_clean_text_strips_control_chars():
    dirty = "Python\x00\x07  \u201cReact\u201d \u2014 Developer\n\n\n\nNext"
    cleaned = clean_text(dirty)
    assert "\x00" not in cleaned
    assert '"React" - Developer' in cleaned
    assert "\n\n\n" not in cleaned
