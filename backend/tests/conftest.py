import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from app.auth import LoginLockoutTracker
from app.config import Settings
from app.database import DatabaseManager
from app.main import create_app
from app.rate_limit import SlidingWindowRateLimiter


class FakeEmbedder:
    """Deterministic lightweight embedder for fast unit and API tests."""

    model_name = "all-MiniLM-L6-v2"
    is_loaded = True

    def __init__(self, similarity: float = 0.75) -> None:
        self._similarity = similarity

    def load(self) -> None:
        self.is_loaded = True

    def cosine_similarity(self, text_a: str, text_b: str) -> float:
        return self._similarity


def make_pdf_bytes(text_lines: list[str]) -> bytes:
    """Create a real in-memory text PDF using ReportLab."""
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    y = 750
    for line in text_lines:
        c.drawString(72, y, line)
        y -= 18
    c.showPage()
    c.save()
    return buffer.getvalue()


@pytest.fixture
def sample_pdf_bytes() -> bytes:
    return make_pdf_bytes(
        [
            "Alex Chen - Computer Science Student",
            "Skills: Python, JavaScript, React.js, Node, PostgreSQL, Git, Docker, REST APIs",
            "Project: Built a student event tracker using React, FastAPI, and PostgreSQL.",
            "Wrote unit tests with pytest and collaborated in an Agile student team.",
        ]
    )


@pytest.fixture
def blank_pdf_bytes() -> bytes:
    return make_pdf_bytes([])


@pytest.fixture
def test_client(tmp_path: Path) -> TestClient:
    db_path = tmp_path / "test_app.db"
    settings = Settings(
        database_url=f"sqlite:///{db_path}",
        jwt_secret="test-secret-key-at-least-32-characters-long",
        rate_limit_max_requests=50,
        rate_limit_window_seconds=60,
        auth_rate_limit_max_requests=50,
        auth_rate_limit_window_seconds=60,
        login_lockout_max_failures=5,
        login_lockout_seconds=60,
        max_file_size_mb=5,
        min_jd_length=50,
    )
    app = create_app(
        settings=settings,
        embedder=FakeEmbedder(similarity=0.75),
        db=DatabaseManager(f"sqlite:///{db_path}"),
        rate_limiter=SlidingWindowRateLimiter(max_requests=50, window_seconds=60),
        auth_rate_limiter=SlidingWindowRateLimiter(max_requests=50, window_seconds=60),
        lockout_tracker=LoginLockoutTracker(max_failures=5, lockout_seconds=60),
        preload_model=False,
    )
    return TestClient(app)
