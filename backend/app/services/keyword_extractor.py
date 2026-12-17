import re
from functools import lru_cache

from app.models import SkillItem
from app.skills_dict import SKILLS_DICTIONARY, SkillEntry


def _compile_alias_pattern(alias: str, case_sensitive: bool = False) -> re.Pattern[str]:
    """Compile a boundary-aware regex for a skill alias.

    Handles symbols like C++, C#, .NET, Node.js, CI/CD while preventing
    false positives (e.g. 'java' inside 'javascript', 'c' inside 'css',
    or 'react' inside 'react.js' when 'react.js' is its own alias).
    Allows sentence-ending punctuation like 'React.' or 'Python.'
    """
    escaped = re.escape(alias)
    prefix = r"(?<![a-zA-Z0-9_+#])(?<![a-zA-Z0-9]\.)"
    suffix = r"(?![a-zA-Z0-9_+#])(?!\.[a-zA-Z0-9])"
    flags = 0 if case_sensitive else re.IGNORECASE
    return re.compile(f"{prefix}{escaped}{suffix}", flags)


@lru_cache(maxsize=1)
def _compiled_skills() -> tuple[tuple[SkillEntry, tuple[re.Pattern[str], ...]], ...]:
    compiled: list[tuple[SkillEntry, tuple[re.Pattern[str], ...]]] = []
    for entry in SKILLS_DICTIONARY:
        patterns = [_compile_alias_pattern(a, case_sensitive=False) for a in entry.aliases]
        patterns.extend(
            _compile_alias_pattern(a, case_sensitive=True)
            for a in entry.case_sensitive_aliases
        )
        compiled.append((entry, tuple(patterns)))
    return tuple(compiled)


def extract_skills(text: str) -> list[SkillItem]:
    """Extract canonical skills found in text, preserving dictionary order without duplicates."""
    if not text or not text.strip():
        return []

    found: list[SkillItem] = []
    seen: set[str] = set()
    for entry, patterns in _compiled_skills():
        if entry.canonical in seen:
            continue
        if any(pattern.search(text) for pattern in patterns):
            seen.add(entry.canonical)
            found.append(SkillItem(keyword=entry.canonical, category=entry.category))
    return found


def compare_jd_and_resume_skills(
    jd_text: str, resume_text: str
) -> tuple[list[SkillItem], list[SkillItem], float]:
    """Compare skills extracted from the JD against skills present in the resume.

    Missing keywords come strictly from the JD text.
    Returns (matched, missing, keyword_coverage_ratio_0_to_1).
    """
    jd_skills = extract_skills(jd_text)
    if not jd_skills:
        return [], [], 0.0

    resume_skills = extract_skills(resume_text)
    resume_set = {s.keyword for s in resume_skills}

    matched: list[SkillItem] = []
    missing: list[SkillItem] = []
    for skill in jd_skills:
        if skill.keyword in resume_set:
            matched.append(skill)
        else:
            missing.append(skill)

    coverage = len(matched) / len(jd_skills)
    return matched, missing, coverage
