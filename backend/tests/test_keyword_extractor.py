from app.services.keyword_extractor import compare_jd_and_resume_skills, extract_skills


def test_alias_matching_maps_to_canonical_skills():
    text = "Experience with js, node, react.js, postgres, k8s, ts, and py."
    skills = [s.keyword for s in extract_skills(text)]
    assert "JavaScript" in skills
    assert "Node.js" in skills
    assert "React" in skills
    assert "PostgreSQL" in skills
    assert "Kubernetes" in skills
    assert "TypeScript" in skills
    assert "Python" in skills


def test_boundary_matching_avoids_false_positives():
    text = "We are going to Google to learn JavaScript, CSS3, and C++."
    skills = [s.keyword for s in extract_skills(text)]
    assert "JavaScript" in skills
    assert "CSS" in skills
    assert "C++" in skills
    # Must NOT falsely match Java from JavaScript, Go from going/Google, or C from CSS3/C++
    assert "Java" not in skills
    assert "Go" not in skills
    assert "C" not in skills


def test_case_sensitive_go_and_c_languages():
    text = "Backend services written in Go, C, and Rust."
    skills = [s.keyword for s in extract_skills(text)]
    assert "Go" in skills
    assert "C" in skills
    assert "Rust" in skills


def test_missing_keywords_come_only_from_jd():
    jd = "Looking for a software intern with Python, FastAPI, Docker, and Kubernetes."
    resume = "CS student skilled in Python, React, MongoDB, and Tailwind CSS."
    matched, missing, coverage = compare_jd_and_resume_skills(jd, resume)

    matched_names = [s.keyword for s in matched]
    missing_names = [s.keyword for s in missing]

    assert matched_names == ["Python"]
    assert set(missing_names) == {"FastAPI", "Docker", "Kubernetes"}
    # Resume-only skills must NEVER leak into matched or missing
    assert "React" not in matched_names + missing_names
    assert "MongoDB" not in matched_names + missing_names
    assert coverage == 1 / 4
