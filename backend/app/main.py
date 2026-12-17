from contextlib import asynccontextmanager
import logging
import time
from typing import Annotated

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.auth import (
    AuthError,
    LoginLockoutTracker,
    create_access_token,
    decode_access_token,
    extract_bearer_token,
    hash_password,
    normalize_email,
    verify_password,
)
from app.config import Settings, get_settings
from app.database import DatabaseManager
from app.models import (
    AnalyzeResponse,
    AuthTokenResponse,
    DeleteResponse,
    FeedbackRequest,
    FeedbackResponse,
    HealthResponse,
    HistoryItem,
    HistoryResponse,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    StatsResponse,
    UserPublic,
)
from app.rate_limit import SlidingWindowRateLimiter
from app.services.analyzer import analyze_resume_against_jd
from app.services.embedder import EmbedderProtocol, SentenceTransformerEmbedder
from app.services.pdf_parser import PDFExtractionError, clean_text

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("resume_matcher")


def create_app(
    settings: Settings | None = None,
    embedder: EmbedderProtocol | None = None,
    db: DatabaseManager | None = None,
    rate_limiter: SlidingWindowRateLimiter | None = None,
    auth_rate_limiter: SlidingWindowRateLimiter | None = None,
    lockout_tracker: LoginLockoutTracker | None = None,
    preload_model: bool = True,
) -> FastAPI:
    cfg = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app_instance: FastAPI):
        if preload_model and not app_instance.state.embedder.is_loaded:
            logger.info("Loading embedding model %s...", cfg.embedding_model_name)
            app_instance.state.embedder.load()
            logger.info("Embedding model loaded.")
        yield

    application = FastAPI(
        title="Resume Matcher API",
        description=(
            "Honest, memory-only resume-to-JD matching API with optional account history."
        ),
        version="2.0.0",
        lifespan=lifespan,
    )

    application.state.settings = cfg
    application.state.embedder = embedder or SentenceTransformerEmbedder(cfg.embedding_model_name)
    application.state.db = db or DatabaseManager(cfg.database_url)
    application.state.rate_limiter = rate_limiter or SlidingWindowRateLimiter(
        max_requests=cfg.rate_limit_max_requests,
        window_seconds=cfg.rate_limit_window_seconds,
    )
    application.state.auth_rate_limiter = auth_rate_limiter or SlidingWindowRateLimiter(
        max_requests=cfg.auth_rate_limit_max_requests,
        window_seconds=cfg.auth_rate_limit_window_seconds,
    )
    application.state.lockout_tracker = lockout_tracker or LoginLockoutTracker(
        max_failures=cfg.login_lockout_max_failures,
        lockout_seconds=cfg.login_lockout_seconds,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.allowed_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @application.middleware("http")
    async def log_requests(request: Request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - start) * 1000, 1)
        logger.info(
            "%s %s -> %s (%.1fms)",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response

    def _client_ip(request: Request) -> str:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else "unknown"

    def enforce_rate_limit(request: Request) -> None:
        allowed, retry_after = application.state.rate_limiter.check(_client_ip(request))
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Please wait {retry_after} seconds and try again.",
                headers={"Retry-After": str(retry_after)},
            )

    def enforce_auth_rate_limit(request: Request) -> None:
        allowed, retry_after = application.state.auth_rate_limiter.check(_client_ip(request))
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many authentication attempts. Please wait {retry_after} seconds.",
                headers={"Retry-After": str(retry_after)},
            )

    def _verify_user_from_header(authorization: str | None) -> tuple[UserPublic, str] | None:
        token = extract_bearer_token(authorization)
        if token is None:
            return None
        if token == "":
            raise AuthError("Invalid authentication header format.")

        payload = decode_access_token(token, cfg)
        jti = payload.get("jti", "")
        database: DatabaseManager = application.state.db
        if jti and database.is_token_revoked(jti):
            raise AuthError("Your session has been logged out. Please log in again.")

        user = database.get_user_by_id(int(payload["sub"]))
        if user is None:
            raise AuthError("Account no longer exists.")
        return user, jti

    def require_current_user(
        authorization: Annotated[str | None, Header()] = None,
    ) -> UserPublic:
        try:
            verified = _verify_user_from_header(authorization)
        except AuthError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=str(exc),
                headers={"WWW-Authenticate": "Bearer"},
            ) from exc

        if verified is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required. Please log in.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return verified[0]

    def optional_current_user(
        authorization: Annotated[str | None, Header()] = None,
    ) -> UserPublic | None:
        try:
            verified = _verify_user_from_header(authorization)
        except AuthError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=str(exc),
                headers={"WWW-Authenticate": "Bearer"},
            ) from exc
        return verified[0] if verified else None

    @application.get("/health", response_model=HealthResponse)
    def health_check() -> HealthResponse:
        emb: EmbedderProtocol = application.state.embedder
        return HealthResponse(
            status="ok",
            model_loaded=emb.is_loaded,
            model_name=emb.model_name,
        )

    @application.get("/stats", response_model=StatsResponse)
    def get_stats() -> StatsResponse:
        database: DatabaseManager = application.state.db
        return database.get_stats()

    @application.post(
        "/auth/register",
        response_model=AuthTokenResponse,
        status_code=status.HTTP_201_CREATED,
        dependencies=[Depends(enforce_auth_rate_limit)],
    )
    def register(payload: RegisterRequest) -> AuthTokenResponse:
        email = normalize_email(payload.email)
        pw_hash = hash_password(payload.password)
        database: DatabaseManager = application.state.db
        user = database.create_user(email=email, password_hash=pw_hash)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        token, expires_in = create_access_token(user.id, user.email, cfg)
        return AuthTokenResponse(
            access_token=token,
            expires_in_seconds=expires_in,
            user=user,
        )

    @application.post(
        "/auth/login",
        response_model=AuthTokenResponse,
        dependencies=[Depends(enforce_auth_rate_limit)],
    )
    def login(payload: LoginRequest, request: Request) -> AuthTokenResponse:
        email = normalize_email(payload.email)
        lock_key = f"{_client_ip(request)}:{email}"
        tracker: LoginLockoutTracker = application.state.lockout_tracker

        locked, retry_after = tracker.is_locked(lock_key)
        if locked:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many failed login attempts. Try again in {retry_after} seconds.",
                headers={"Retry-After": str(retry_after)},
            )

        database: DatabaseManager = application.state.db
        user_row = database.get_user_by_email(email)
        if user_row is None or not verify_password(payload.password, user_row.password_hash):
            now_locked, lock_secs = tracker.record_failure(lock_key)
            if now_locked:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Too many failed login attempts. Try again in {lock_secs} seconds.",
                    headers={"Retry-After": str(lock_secs)},
                )
            # Never reveal whether an email exists
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        tracker.clear(lock_key)
        user_public = UserPublic(
            id=user_row.id,
            email=user_row.email,
            created_at=user_row.created_at.isoformat(),
        )
        token, expires_in = create_access_token(user_row.id, user_row.email, cfg)
        return AuthTokenResponse(
            access_token=token,
            expires_in_seconds=expires_in,
            user=user_public,
        )

    @application.get("/auth/me", response_model=UserPublic)
    def auth_me(
        current_user: Annotated[UserPublic, Depends(require_current_user)],
    ) -> UserPublic:
        return current_user

    @application.post("/auth/logout", response_model=MessageResponse)
    def logout(authorization: Annotated[str | None, Header()] = None) -> MessageResponse:
        token = extract_bearer_token(authorization)
        if token:
            try:
                payload = decode_access_token(token, cfg)
                jti = payload.get("jti")
                if jti:
                    database: DatabaseManager = application.state.db
                    database.revoke_token(jti)
            except AuthError:
                pass
        return MessageResponse(status="logged_out", message="You have been logged out.")

    @application.delete("/auth/me", response_model=DeleteResponse)
    def delete_me(
        current_user: Annotated[UserPublic, Depends(require_current_user)],
    ) -> DeleteResponse:
        database: DatabaseManager = application.state.db
        deleted_analyses = database.delete_user(current_user.id)
        return DeleteResponse(
            status="deleted",
            deleted_count=deleted_analyses,
            message="Your account and all saved history have been permanently deleted.",
        )

    @application.post(
        "/analyze",
        response_model=AnalyzeResponse,
        dependencies=[Depends(enforce_rate_limit)],
    )
    async def analyze(
        resume: Annotated[UploadFile, File(description="Student resume in PDF format (max 5 MB)")],
        jd: Annotated[str, Form(description="Target internship job description text")],
        job_label: Annotated[
            str | None,
            Form(description="Optional short job label saved to history if signed in"),
        ] = None,
        current_user: Annotated[UserPublic | None, Depends(optional_current_user)] = None,
    ) -> AnalyzeResponse:
        filename = (resume.filename or "").lower()
        if not filename.endswith(".pdf"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only PDF files (.pdf) are supported.",
            )

        allowed_content_types = {
            "application/pdf",
            "application/x-pdf",
            "application/octet-stream",
            "",
        }
        if resume.content_type and resume.content_type.lower() not in allowed_content_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file type. Please upload a PDF file.",
            )

        pdf_bytes = await resume.read(cfg.max_file_size_bytes + 1)
        if len(pdf_bytes) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded PDF file is empty.",
            )
        if len(pdf_bytes) > cfg.max_file_size_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"PDF file exceeds the {cfg.max_file_size_mb} MB limit.",
            )

        cleaned_jd = clean_text(jd)
        if len(cleaned_jd) < cfg.min_jd_length:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Job description is too short (minimum {cfg.min_jd_length} characters). "
                    "Please paste the full role description and requirements."
                ),
            )
        if len(cleaned_jd) > cfg.max_jd_length:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Job description exceeds {cfg.max_jd_length:,} characters.",
            )

        try:
            result = analyze_resume_against_jd(
                pdf_bytes=pdf_bytes,
                raw_jd_text=cleaned_jd,
                embedder=application.state.embedder,
            )
        except PDFExtractionError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(exc),
            ) from exc

        database: DatabaseManager = application.state.db
        database.increment_analyses()

        if current_user is not None:
            cleaned_label = clean_text(job_label)[:120] if job_label else None
            if cleaned_label == "":
                cleaned_label = None
            history_id = database.save_analysis(
                user_id=current_user.id,
                job_label=cleaned_label,
                final_score=result.score,
                keyword_coverage=result.keyword_coverage,
                semantic_similarity=result.semantic_similarity,
                matched=result.matched,
                missing=result.missing,
            )
            result.saved_to_history = True
            result.history_id = history_id

        return result

    @application.get("/history", response_model=HistoryResponse)
    def get_history(
        current_user: Annotated[UserPublic, Depends(require_current_user)],
    ) -> HistoryResponse:
        database: DatabaseManager = application.state.db
        return HistoryResponse(items=database.get_user_history(current_user.id))

    @application.get("/history/{analysis_id}", response_model=HistoryItem)
    def get_history_detail(
        analysis_id: int,
        current_user: Annotated[UserPublic, Depends(require_current_user)],
    ) -> HistoryItem:
        database: DatabaseManager = application.state.db
        item = database.get_history_item(user_id=current_user.id, analysis_id=analysis_id)
        if item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Analysis entry not found.",
            )
        return item

    @application.delete("/history/{analysis_id}", response_model=DeleteResponse)
    def delete_history_item(
        analysis_id: int,
        current_user: Annotated[UserPublic, Depends(require_current_user)],
    ) -> DeleteResponse:
        database: DatabaseManager = application.state.db
        deleted = database.delete_history_item(user_id=current_user.id, analysis_id=analysis_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Analysis entry not found.",
            )
        return DeleteResponse(
            status="deleted",
            deleted_count=1,
            message="Analysis entry deleted.",
        )

    @application.delete("/history", response_model=DeleteResponse)
    def clear_history(
        current_user: Annotated[UserPublic, Depends(require_current_user)],
    ) -> DeleteResponse:
        database: DatabaseManager = application.state.db
        deleted_count = database.clear_user_history(current_user.id)
        return DeleteResponse(
            status="deleted",
            deleted_count=deleted_count,
            message="All saved analyses cleared.",
        )

    @application.post(
        "/feedback",
        response_model=FeedbackResponse,
        status_code=status.HTTP_201_CREATED,
        dependencies=[Depends(enforce_rate_limit)],
    )
    def submit_feedback(payload: FeedbackRequest) -> FeedbackResponse:
        cleaned_comment = clean_text(payload.comment) if payload.comment else None
        if cleaned_comment == "":
            cleaned_comment = None

        database: DatabaseManager = application.state.db
        database.add_feedback(rating=payload.rating, comment=cleaned_comment)
        return FeedbackResponse(
            status="recorded",
            message="Thank you! Your anonymous feedback was recorded.",
        )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected server error occurred. Please try again."},
        )

    return application


app = create_app()
