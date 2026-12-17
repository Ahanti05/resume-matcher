from app.services.analyzer import analyze_resume_against_jd, compute_final_score
from app.services.tips_generator import HONESTY_REMINDER
from tests.conftest import FakeEmbedder


def test_score_formula_exact_weights():
    # 0.6 * 0.5 + 0.4 * 0.75 = 0.30 + 0.30 = 0.60 -> 60.0
    assert compute_final_score(0.5, 0.75) == 60.0
    # Clipping out-of-range similarity
    assert compute_final_score(1.0, -0.25) == 60.0
    assert compute_final_score(1.0, 1.5) == 100.0


def test_analyze_combines_coverage_and_similarity(sample_pdf_bytes: bytes):
    jd = (
        "Software Intern role requiring Python, React, PostgreSQL, and AWS. "
        "You will build APIs and deploy cloud services with our team."
    )
    # Sample PDF has Python, React, PostgreSQL (3/4 = 0.75)
    # FakeEmbedder returns 0.80 -> 0.6*0.75 + 0.4*0.80 = 0.45 + 0.32 = 77.0
    result = analyze_resume_against_jd(
        pdf_bytes=sample_pdf_bytes,
        raw_jd_text=jd,
        embedder=FakeEmbedder(similarity=0.80),
    )

    assert result.keyword_coverage == 75.0
    assert result.semantic_similarity == 80.0
    assert result.score == 77.0
    assert [m.keyword for m in result.missing] == ["AWS"]
    assert result.missing[0].category == "Cloud & DevOps"
    assert any(HONESTY_REMINDER in tip.detail for tip in result.tips)


def test_analyze_handles_jd_with_zero_curated_keywords(sample_pdf_bytes: bytes):
    jd = (
        "Join our company for an exciting summer opportunity learning business operations "
        "and helping coordinate weekly office events and spreadsheets."
    )
    result = analyze_resume_against_jd(
        pdf_bytes=sample_pdf_bytes,
        raw_jd_text=jd,
        embedder=FakeEmbedder(similarity=0.35),
    )
    assert result.keyword_coverage == 0.0
    assert result.breakdown.total_jd_keywords_count == 0
    assert result.score == 14.0  # 0.6 * 0 + 0.4 * 35
    assert len(result.tips) >= 1
