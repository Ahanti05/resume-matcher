from app.models import AnalyzeResponse, ScoreBreakdown
from app.services.embedder import EmbedderProtocol
from app.services.keyword_extractor import compare_jd_and_resume_skills
from app.services.pdf_parser import clean_text, extract_text_from_pdf
from app.services.tips_generator import generate_tips

KEYWORD_WEIGHT = 0.6
SEMANTIC_WEIGHT = 0.4

LIMITS_NOTE = (
    "This score combines curated skill keyword matching (60%) and text-embedding similarity (40%). "
    "It cannot judge code quality, project depth, GPA, or non-standard skill names outside the curated dictionary."
)


def compute_final_score(keyword_coverage_ratio: float, semantic_similarity_ratio: float) -> float:
    """Compute final_score = 0.6 * keyword_coverage + 0.4 * semantic_similarity on a 0-100 scale."""
    cov = min(max(keyword_coverage_ratio, 0.0), 1.0)
    sim = min(max(semantic_similarity_ratio, 0.0), 1.0)
    return round((KEYWORD_WEIGHT * cov + SEMANTIC_WEIGHT * sim) * 100.0, 1)


def analyze_resume_against_jd(
    pdf_bytes: bytes,
    raw_jd_text: str,
    embedder: EmbedderProtocol,
) -> AnalyzeResponse:
    """Run full in-memory resume vs JD analysis without persisting user text."""
    resume_text, word_count = extract_text_from_pdf(pdf_bytes)
    jd_text = clean_text(raw_jd_text)

    matched, missing, coverage_ratio = compare_jd_and_resume_skills(jd_text, resume_text)
    similarity_ratio = embedder.cosine_similarity(resume_text, jd_text)

    total_jd_keywords = len(matched) + len(missing)
    final_score = compute_final_score(coverage_ratio, similarity_ratio)

    tips = generate_tips(
        matched=matched,
        missing=missing,
        keyword_coverage=coverage_ratio,
        semantic_similarity=similarity_ratio,
        word_count=word_count,
        total_jd_keywords=total_jd_keywords,
    )

    return AnalyzeResponse(
        score=final_score,
        keyword_coverage=round(coverage_ratio * 100.0, 1),
        semantic_similarity=round(similarity_ratio * 100.0, 1),
        matched=matched,
        missing=missing,
        tips=tips,
        word_count=word_count,
        limits=LIMITS_NOTE,
        breakdown=ScoreBreakdown(
            formula="final_score = 0.6 * keyword_coverage + 0.4 * semantic_similarity",
            keyword_weight=KEYWORD_WEIGHT,
            semantic_weight=SEMANTIC_WEIGHT,
            matched_keywords_count=len(matched),
            total_jd_keywords_count=total_jd_keywords,
        ),
    )
