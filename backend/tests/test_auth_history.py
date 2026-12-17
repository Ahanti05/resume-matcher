import sqlite3
from datetime import timedelta
from pathlib import Path

from fastapi.testclient import TestClient

from app.auth import create_access_token
from app.config import Settings

SAMPLE_JD = (
    "We are hiring a Software Engineering Intern skilled in Python, FastAPI, PostgreSQL, "
    "Docker, and Kubernetes to build reliable REST APIs and unit tests."
)


def _register(client: TestClient, email: str, password: str = "StrongPass123!") -> dict:
    res = client.post("/auth/register", json={"email": email, "password": password})
    assert res.status_code == 201
    return res.json()


def test_register_duplicate_email_and_validation(test_client: TestClient):
    # Invalid email and short password rejected
    assert (
        test_client.post(
            "/auth/register", json={"email": "not-an-email", "password": "StrongPass123!"}
        ).status_code
        == 422
    )
    assert (
        test_client.post(
            "/auth/register", json={"email": "student@example.com", "password": "short"}
        ).status_code
        == 422
    )

    body = _register(test_client, "Alice@Example.com")
    assert body["user"]["email"] == "alice@example.com"
    assert "access_token" in body
    assert test_client.get("/stats").json()["registered_users"] == 1

    # Duplicate email (case-insensitive) -> 409
    dup = test_client.post(
        "/auth/register", json={"email": "alice@example.com", "password": "AnotherPassword1"}
    )
    assert dup.status_code == 409
    assert "already exists" in dup.json()["detail"]


def test_login_success_and_generic_failure_messages(test_client: TestClient):
    _register(test_client, "student@example.com", "CorrectPass99")

    # Wrong password
    bad_pw = test_client.post(
        "/auth/login", json={"email": "student@example.com", "password": "WrongPassword"}
    )
    assert bad_pw.status_code == 401
    assert bad_pw.json()["detail"] == "Invalid email or password."

    # Unknown email must return the exact same message (never reveal email existence)
    bad_email = test_client.post(
        "/auth/login", json={"email": "unknown@example.com", "password": "WrongPassword"}
    )
    assert bad_email.status_code == 401
    assert bad_email.json()["detail"] == "Invalid email or password."

    # Correct login
    ok = test_client.post(
        "/auth/login", json={"email": "student@example.com", "password": "CorrectPass99"}
    )
    assert ok.status_code == 200
    assert ok.json()["user"]["email"] == "student@example.com"


def test_login_lockout_after_repeated_failures(test_client: TestClient):
    _register(test_client, "lockme@example.com", "ValidPass123")
    for _ in range(4):
        res = test_client.post(
            "/auth/login", json={"email": "lockme@example.com", "password": "wrong"}
        )
        assert res.status_code == 401

    locked = test_client.post(
        "/auth/login", json={"email": "lockme@example.com", "password": "wrong"}
    )
    assert locked.status_code == 429
    assert "Too many failed login attempts" in locked.json()["detail"]


def test_protected_routes_return_401_without_or_with_invalid_token(test_client: TestClient):
    for method, path in [
        ("GET", "/auth/me"),
        ("DELETE", "/auth/me"),
        ("GET", "/history"),
        ("GET", "/history/1"),
        ("DELETE", "/history/1"),
        ("DELETE", "/history"),
    ]:
        assert test_client.request(method, path).status_code == 401
        assert (
            test_client.request(
                method, path, headers={"Authorization": "Bearer invalid.jwt.token"}
            ).status_code
            == 401
        )


def test_logout_revokes_token_and_expired_token_is_rejected(test_client: TestClient):
    auth = _register(test_client, "logout@example.com")
    headers = {"Authorization": f"Bearer {auth['access_token']}"}

    assert test_client.get("/auth/me", headers=headers).status_code == 200
    assert test_client.post("/auth/logout", headers=headers).status_code == 200
    # Token is now revoked
    assert test_client.get("/auth/me", headers=headers).status_code == 401

    # Expired token -> 401
    expired_token, _ = create_access_token(
        auth["user"]["id"],
        auth["user"]["email"],
        test_client.app.state.settings,
        expires_delta=timedelta(seconds=-10),
    )
    expired_res = test_client.get(
        "/auth/me", headers={"Authorization": f"Bearer {expired_token}"}
    )
    assert expired_res.status_code == 401
    assert "expired" in expired_res.json()["detail"].lower()


def test_analyze_as_user_saves_summary_only_and_isolates_history(
    test_client: TestClient, sample_pdf_bytes: bytes, tmp_path: Path
):
    alice = _register(test_client, "alice@example.com")
    bob = _register(test_client, "bob@example.com")
    alice_headers = {"Authorization": f"Bearer {alice['access_token']}"}
    bob_headers = {"Authorization": f"Bearer {bob['access_token']}"}

    a_res = test_client.post(
        "/analyze",
        headers=alice_headers,
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={"jd": SAMPLE_JD, "job_label": "Backend Intern"},
    )
    assert a_res.status_code == 200
    a_body = a_res.json()
    assert a_body["saved_to_history"] is True
    a_id = a_body["history_id"]

    b_res = test_client.post(
        "/analyze",
        headers=bob_headers,
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={"jd": SAMPLE_JD, "job_label": "Platform Intern"},
    ).json()

    # History only returns current user's rows
    alice_history = test_client.get("/history", headers=alice_headers).json()["items"]
    bob_history = test_client.get("/history", headers=bob_headers).json()["items"]
    assert [row["job_label"] for row in alice_history] == ["Backend Intern"]
    assert [row["job_label"] for row in bob_history] == ["Platform Intern"]

    # Bob cannot read or delete Alice's row
    assert test_client.get(f"/history/{a_id}", headers=bob_headers).status_code == 404
    assert test_client.delete(f"/history/{a_id}", headers=bob_headers).status_code == 404

    # Alice can read her detail
    detail = test_client.get(f"/history/{a_id}", headers=alice_headers)
    assert detail.status_code == 200
    assert detail.json()["final_score"] == a_body["score"]

    # Verify DB never stores resume text or JD text
    db_file = tmp_path / "test_app.db"
    conn = sqlite3.connect(db_file)
    rows = conn.execute("SELECT * FROM analyses").fetchall()
    conn.close()
    serialized = repr(rows)
    assert "Alex Chen" not in serialized
    assert "student event tracker" not in serialized
    assert "We are hiring a Software Engineering Intern" not in serialized

    # Delete one item for Alice
    assert test_client.delete(f"/history/{a_id}", headers=alice_headers).status_code == 200
    assert test_client.get("/history", headers=alice_headers).json()["items"] == []

    # Clear all for Bob
    assert b_res["history_id"] is not None
    clear_res = test_client.delete("/history", headers=bob_headers)
    assert clear_res.status_code == 200
    assert clear_res.json()["deleted_count"] == 1
    assert test_client.get("/history", headers=bob_headers).json()["items"] == []


def test_delete_account_removes_user_and_all_history(
    test_client: TestClient, sample_pdf_bytes: bytes
):
    user = _register(test_client, "delete_me@example.com")
    headers = {"Authorization": f"Bearer {user['access_token']}"}

    test_client.post(
        "/analyze",
        headers=headers,
        files={"resume": ("resume.pdf", sample_pdf_bytes, "application/pdf")},
        data={"jd": SAMPLE_JD, "job_label": "Cloud Intern"},
    )
    assert test_client.get("/stats").json()["registered_users"] == 1

    del_res = test_client.delete("/auth/me", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["deleted_count"] == 1
    assert test_client.get("/stats").json()["registered_users"] == 0
    assert test_client.get("/auth/me", headers=headers).status_code == 401


def test_cors_allowed_origins_no_wildcard():
    cfg = Settings(
        allowed_origins="http://localhost:5173, http://127.0.0.1:5173, https://app.vercel.app/, *"
    )
    assert cfg.allowed_origin_list == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://app.vercel.app",
    ]
