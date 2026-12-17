import sqlite3
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import Settings
from app.database import DatabaseManager
from app.main import create_app
from app.rate_limit import SlidingWindowRateLimiter
from tests.conftest import FakeEmbedder


def test_health_endpoint(test_client: TestClient):
    res = test_client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True
    assert body["model_name"] == "all-MiniLM-L6-v2"


def test_analyze_as_guest_and_stats_without_storing_user_text(
    test_client: TestClient, sample_pdf_bytes: bytes, tmp_path: Path
):
    initial_stats = test_client.get("/stats").json()
    assert initial_stats == {
        "total_analyses": 0,
        "total_feedback": 0,
        "average_rating": None,
        "registered_users": 0,
    }

    jd_text = (
        "We need a Backend Software Intern proficient in Python, FastAPI, PostgreSQL, "
        "Docker, and Kubernetes to build reliable REST APIs and unit tests."
    )
    res = test_client.post(
        "/analyze",
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={"jd": jd_text},
    )
    assert res.status_code == 200
    data = res.json()
    assert 0 <= data["score"] <= 100
    assert data["saved_to_history"] is False
    assert data["history_id"] is None
    assert "limits" in data and len(data["limits"]) > 10
    assert data["word_count"] >= 15
    assert any(item["keyword"] == "Kubernetes" for item in data["missing"])

    updated_stats = test_client.get("/stats").json()
    assert updated_stats["total_analyses"] == 1

    # Verify SQLite does not contain any resume or JD text
    db_file = tmp_path / "test_app.db"
    conn = sqlite3.connect(db_file)
    analyses_count = conn.execute("SELECT COUNT(*) FROM analyses").fetchone()[0]
    conn.close()
    assert analyses_count == 0


def test_rejects_non_pdf_upload(test_client: TestClient):
    res = test_client.post(
        "/analyze",
        files={"resume": ("resume.txt", b"hello world", "text/plain")},
        data={"jd": "Looking for Python and React intern with experience in SQL and Git."},
    )
    assert res.status_code == 400
    assert "Only PDF files" in res.json()["detail"]


def test_rejects_blank_pdf(test_client: TestClient, blank_pdf_bytes: bytes):
    res = test_client.post(
        "/analyze",
        files={"resume": ("scanned.pdf", blank_pdf_bytes, "application/pdf")},
        data={"jd": "Looking for Python and React intern with experience in SQL and Git."},
    )
    assert res.status_code == 400
    assert "No readable text" in res.json()["detail"]


def test_rejects_empty_or_short_jd(test_client: TestClient, sample_pdf_bytes: bytes):
    res = test_client.post(
        "/analyze",
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={"jd": "too short"},
    )
    assert res.status_code == 400
    assert "too short" in res.json()["detail"]


def test_rejects_oversized_pdf(test_client: TestClient):
    oversized = b"%PDF-1.4\n" + b"0" * (5 * 1024 * 1024 + 100)
    res = test_client.post(
        "/analyze",
        files={"resume": ("big.pdf", oversized, "application/pdf")},
        data={"jd": "Looking for Python and React intern with experience in SQL and Git."},
    )
    assert res.status_code == 413
    assert "5 MB" in res.json()["detail"]


def test_feedback_endpoint_updates_stats(test_client: TestClient):
    res1 = test_client.post("/feedback", json={"rating": 5, "comment": "Very clear breakdown"})
    res2 = test_client.post("/feedback", json={"rating": 4, "comment": ""})
    assert res1.status_code == 201
    assert res2.status_code == 201

    stats = test_client.get("/stats").json()
    assert stats["total_feedback"] == 2
    assert stats["average_rating"] == 4.5


def test_rate_limiting_returns_429(tmp_path: Path):
    db_path = tmp_path / "rl.db"
    settings = Settings(
        database_url=f"sqlite:///{db_path}",
        rate_limit_max_requests=2,
        rate_limit_window_seconds=60,
    )
    app = create_app(
        settings=settings,
        embedder=FakeEmbedder(),
        db=DatabaseManager(f"sqlite:///{db_path}"),
        rate_limiter=SlidingWindowRateLimiter(max_requests=2, window_seconds=60),
        preload_model=False,
    )
    client = TestClient(app)

    assert client.post("/feedback", json={"rating": 5}).status_code == 201
    assert client.post("/feedback", json={"rating": 4}).status_code == 201
    third = client.post("/feedback", json={"rating": 3})
    assert third.status_code == 429
    assert "Rate limit exceeded" in third.json()["detail"]
