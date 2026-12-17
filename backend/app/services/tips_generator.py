from collections import defaultdict

from app.models import SkillItem, TipItem

HONESTY_REMINDER = "Add this only if you truly have this skill."


def generate_tips(
    matched: list[SkillItem],
    missing: list[SkillItem],
    keyword_coverage: float,
    semantic_similarity: float,
    word_count: int,
    total_jd_keywords: int,
) -> list[TipItem]:
    """Generate honest, rule-based tips tied directly to missing JD skills and score parts."""
    tips: list[TipItem] = []

    if total_jd_keywords == 0:
        tips.append(
            TipItem(
                category="Job Description",
                title="Few standard tech keywords detected in JD",
                detail=(
                    "This job description did not match items in our curated skills list, so keyword coverage is 0%. "
                    "Review the posting manually for domain-specific tools or coursework requirements. "
                    + HONESTY_REMINDER
                ),
            )
        )
        return tips

    by_category: dict[str, list[str]] = defaultdict(list)
    for item in missing:
        by_category[item.category].append(item.keyword)

    category_advice: dict[str, tuple[str, str]] = {
        "Languages": (
            "Highlight matching programming languages",
            "The JD lists {skills}. If you have used them in class projects, labs, or personal repos, list the exact language name in your Skills section and project bullets.",
        ),
        "Frameworks & Libraries": (
            "Mention frameworks used in your projects",
            "The JD asks for {skills}. Mention which library or framework powered each project and what feature you built with it.",
        ),
        "Databases": (
            "Specify databases or data storage you used",
            "The posting mentions {skills}. If you built schemas, queries, or migrations with any of these, name the database explicitly instead of just saying 'database'.",
        ),
        "Cloud & DevOps": (
            "Include deployment and tooling context",
            "Missing cloud/DevOps terms: {skills}. If you deployed an app, wrote a Dockerfile, or used CI in a student project, add that concrete detail.",
        ),
        "Tools & Practices": (
            "Surface engineering practices you already use",
            "The JD mentions {skills}. Students often use Git, REST APIs, or unit tests without listing them clearly—spell them out in your project descriptions.",
        ),
        "Soft Skills": (
            "Show collaboration and communication with evidence",
            "The JD emphasizes {skills}. Rather than listing buzzwords alone, reference team projects, code reviews, demos, or lab partnerships.",
        ),
    }

    for category, skills in by_category.items():
        preview = ", ".join(skills[:5])
        if len(skills) > 5:
            preview += f" (+{len(skills) - 5} more)"
        title, template = category_advice.get(
            category,
            (
                f"Review missing {category} keywords",
                "The JD references {skills}. Include them in your resume if your coursework or projects involved them.",
            ),
        )
        tips.append(
            TipItem(
                category=category,
                title=title,
                detail=f"{template.format(skills=preview)} {HONESTY_REMINDER}",
            )
        )

    if not missing and matched:
        tips.append(
            TipItem(
                category="Keyword Match",
                title="All detected JD keywords appear in your resume",
                detail=(
                    "Your resume covers every curated skill detected in this job description. "
                    "Focus on making your project impact bullets concise and verifiable."
                ),
            )
        )

    if semantic_similarity < 0.45 and missing:
        tips.append(
            TipItem(
                category="Context & Phrasing",
                title="Connect skills to concrete engineering outcomes",
                detail=(
                    "Meaning similarity is relatively low compared to the job description. "
                    "Describe what you actually built, tested, or debugged using plain engineering language that reflects your real work. "
                    + HONESTY_REMINDER
                ),
            )
        )

    if word_count < 160:
        tips.append(
            TipItem(
                category="Resume Length",
                title="Your extracted resume text is quite short",
                detail=(
                    f"Only {word_count} words were extracted from your PDF. If you actually have relevant coursework, hackathons, "
                    "or side projects, expanding those bullets with concrete details can help reviewers and semantic matching. "
                    + HONESTY_REMINDER
                ),
            )
        )

    return tips
