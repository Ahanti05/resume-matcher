from pydantic import BaseModel, EmailStr, Field


class SkillItem(BaseModel):
    """A canonical skill matched or missing from the job description."""

    keyword: str
    category: str


class TipItem(BaseModel):
    """A rule-based improvement tip tied to real missing skills or coverage."""

    category: str
    title: str
    detail: str


class ScoreBreakdown(BaseModel):
    """Transparent formula components for the final match score."""

    formula: str
    keyword_weight: float
    semantic_weight: float
    matched_keywords_count: int
    total_jd_keywords_count: int


class AnalyzeResponse(BaseModel):
    """Response payload for POST /analyze."""

    score: float = Field(..., ge=0.0, le=100.0)
    keyword_coverage: float = Field(..., ge=0.0, le=100.0)
    semantic_similarity: float = Field(..., ge=0.0, le=100.0)
    matched: list[SkillItem]
    missing: list[SkillItem]
    tips: list[TipItem]
    word_count: int = Field(..., ge=0)
    limits: str
    breakdown: ScoreBreakdown
    saved_to_history: bool = False
    history_id: int | None = None


class RegisterRequest(BaseModel):
    """Payload for POST /auth/register."""

    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    """Payload for POST /auth/login."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserPublic(BaseModel):
    """Public user profile returned to the client (never includes password_hash)."""

    id: int
    email: str
    created_at: str


class AuthTokenResponse(BaseModel):
    """JWT access token response for register/login."""

    access_token: str
    token_type: str = "bearer"
    expires_in_seconds: int
    user: UserPublic


class MessageResponse(BaseModel):
    """Simple status message response."""

    status: str
    message: str


class HistoryItem(BaseModel):
    """Saved analysis summary for an authenticated user (never stores resume or JD)."""

    id: int
    created_at: str
    job_label: str | None = None
    final_score: float = Field(..., ge=0.0, le=100.0)
    keyword_coverage: float = Field(..., ge=0.0, le=100.0)
    semantic_similarity: float = Field(..., ge=0.0, le=100.0)
    matched: list[SkillItem]
    missing: list[SkillItem]


class HistoryResponse(BaseModel):
    """List of saved analyses for the signed-in user."""

    items: list[HistoryItem]


class DeleteResponse(BaseModel):
    """Confirmation after deleting history or account."""

    status: str
    deleted_count: int = Field(..., ge=0)
    message: str


class FeedbackRequest(BaseModel):
    """Anonymous feedback payload for POST /feedback."""

    rating: int = Field(..., ge=1, le=5)
    comment: str | None = Field(default=None, max_length=500)


class FeedbackResponse(BaseModel):
    """Response after recording anonymous feedback."""

    status: str
    message: str


class StatsResponse(BaseModel):
    """Aggregate usage counts read directly from the database."""

    total_analyses: int
    total_feedback: int
    average_rating: float | None
    registered_users: int


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    model_loaded: bool
    model_name: str
