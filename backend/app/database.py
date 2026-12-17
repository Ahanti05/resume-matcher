from datetime import datetime, timezone
import json
from pathlib import Path

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
    delete,
    event,
    func,
    select,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker

from app.models import HistoryItem, SkillItem, StatsResponse, UserPublic


class Base(DeclarativeBase):
    pass


class UserRow(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(512), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    analyses: Mapped[list["AnalysisRow"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )


class AnalysisRow(Base):
    __tablename__ = "analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    job_label: Mapped[str | None] = mapped_column(String(120), nullable=True)
    final_score: Mapped[float] = mapped_column(Float, nullable=False)
    keyword_coverage: Mapped[float] = mapped_column(Float, nullable=False)
    semantic_similarity: Mapped[float] = mapped_column(Float, nullable=False)
    matched_json: Mapped[str] = mapped_column(Text, nullable=False)
    missing_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user: Mapped[UserRow] = relationship(back_populates="analyses")


class FeedbackRow(Base):
    __tablename__ = "feedback"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class UsageCounterRow(Base):
    __tablename__ = "usage_counters"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    total_analyses: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class RevokedTokenRow(Base):
    __tablename__ = "revoked_tokens"

    jti: Mapped[str] = mapped_column(String(64), primary_key=True)
    revoked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


def _normalize_database_url(raw_url: str) -> str:
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    return url


def _iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


class DatabaseManager:
    """SQLAlchemy database manager supporting SQLite locally and Postgres in production.

    Never stores resume files, resume text, or job description text.
    """

    def __init__(self, database_url: str) -> None:
        normalized = _normalize_database_url(database_url)
        connect_args: dict = {}
        if normalized.startswith("sqlite"):
            connect_args["check_same_thread"] = False
            if normalized.startswith("sqlite:///") and normalized != "sqlite:///:memory:":
                db_file = normalized[len("sqlite:///") :]
                Path(db_file).parent.mkdir(parents=True, exist_ok=True)

        self.engine = create_engine(
            normalized,
            connect_args=connect_args,
            pool_pre_ping=True,
        )

        if normalized.startswith("sqlite"):

            @event.listens_for(self.engine, "connect")
            def _enable_sqlite_fk(dbapi_connection, _connection_record):
                cursor = dbapi_connection.cursor()
                cursor.execute("PRAGMA foreign_keys=ON")
                cursor.close()

        self.SessionLocal = sessionmaker(bind=self.engine, expire_on_commit=False)
        Base.metadata.create_all(self.engine)
        self._ensure_counter_row()

    def _ensure_counter_row(self) -> None:
        with self.SessionLocal() as session:
            existing = session.get(UsageCounterRow, 1)
            if existing is None:
                session.add(UsageCounterRow(id=1, total_analyses=0))
                session.commit()

    def create_user(self, email: str, password_hash: str) -> UserPublic | None:
        """Create a user, returning None if email already exists."""
        with self.SessionLocal() as session:
            existing = session.scalar(select(UserRow).where(UserRow.email == email))
            if existing is not None:
                return None
            user = UserRow(email=email, password_hash=password_hash)
            session.add(user)
            session.commit()
            session.refresh(user)
            return UserPublic(
                id=user.id,
                email=user.email,
                created_at=_iso(user.created_at),
            )

    def get_user_by_email(self, email: str) -> UserRow | None:
        with self.SessionLocal() as session:
            return session.scalar(select(UserRow).where(UserRow.email == email))

    def get_user_by_id(self, user_id: int) -> UserPublic | None:
        with self.SessionLocal() as session:
            user = session.get(UserRow, user_id)
            if user is None:
                return None
            return UserPublic(
                id=user.id,
                email=user.email,
                created_at=_iso(user.created_at),
            )

    def delete_user(self, user_id: int) -> int:
        """Delete user and all cascading analyses. Returns count of deleted analyses."""
        with self.SessionLocal() as session:
            user = session.get(UserRow, user_id)
            if user is None:
                return 0
            count = session.scalar(
                select(func.count()).select_from(AnalysisRow).where(AnalysisRow.user_id == user_id)
            )
            session.delete(user)
            session.commit()
            return int(count or 0)

    def revoke_token(self, jti: str) -> None:
        with self.SessionLocal() as session:
            if session.get(RevokedTokenRow, jti) is None:
                session.add(RevokedTokenRow(jti=jti))
                session.commit()

    def is_token_revoked(self, jti: str) -> bool:
        with self.SessionLocal() as session:
            return session.get(RevokedTokenRow, jti) is not None

    def increment_analyses(self) -> None:
        with self.SessionLocal() as session:
            counter = session.get(UsageCounterRow, 1)
            if counter is None:
                session.add(UsageCounterRow(id=1, total_analyses=1))
            else:
                counter.total_analyses += 1
            session.commit()

    def save_analysis(
        self,
        user_id: int,
        job_label: str | None,
        final_score: float,
        keyword_coverage: float,
        semantic_similarity: float,
        matched: list[SkillItem],
        missing: list[SkillItem],
    ) -> int:
        with self.SessionLocal() as session:
            row = AnalysisRow(
                user_id=user_id,
                job_label=job_label,
                final_score=final_score,
                keyword_coverage=keyword_coverage,
                semantic_similarity=semantic_similarity,
                matched_json=json.dumps([item.model_dump() for item in matched]),
                missing_json=json.dumps([item.model_dump() for item in missing]),
            )
            session.add(row)
            session.commit()
            session.refresh(row)
            return row.id

    def _to_history_item(self, row: AnalysisRow) -> HistoryItem:
        matched_data = json.loads(row.matched_json)
        missing_data = json.loads(row.missing_json)
        return HistoryItem(
            id=row.id,
            created_at=_iso(row.created_at),
            job_label=row.job_label,
            final_score=float(row.final_score),
            keyword_coverage=float(row.keyword_coverage),
            semantic_similarity=float(row.semantic_similarity),
            matched=[SkillItem(**item) for item in matched_data],
            missing=[SkillItem(**item) for item in missing_data],
        )

    def get_user_history(self, user_id: int) -> list[HistoryItem]:
        with self.SessionLocal() as session:
            rows = session.scalars(
                select(AnalysisRow)
                .where(AnalysisRow.user_id == user_id)
                .order_by(AnalysisRow.id.desc())
            ).all()
            return [self._to_history_item(r) for r in rows]

    def get_history_item(self, user_id: int, analysis_id: int) -> HistoryItem | None:
        with self.SessionLocal() as session:
            row = session.scalar(
                select(AnalysisRow).where(
                    AnalysisRow.id == analysis_id,
                    AnalysisRow.user_id == user_id,
                )
            )
            return self._to_history_item(row) if row is not None else None

    def delete_history_item(self, user_id: int, analysis_id: int) -> bool:
        with self.SessionLocal() as session:
            result = session.execute(
                delete(AnalysisRow).where(
                    AnalysisRow.id == analysis_id,
                    AnalysisRow.user_id == user_id,
                )
            )
            session.commit()
            return (result.rowcount or 0) > 0

    def clear_user_history(self, user_id: int) -> int:
        with self.SessionLocal() as session:
            result = session.execute(
                delete(AnalysisRow).where(AnalysisRow.user_id == user_id)
            )
            session.commit()
            return int(result.rowcount or 0)

    def add_feedback(self, rating: int, comment: str | None) -> None:
        with self.SessionLocal() as session:
            session.add(FeedbackRow(rating=rating, comment=comment))
            session.commit()

    def get_stats(self) -> StatsResponse:
        with self.SessionLocal() as session:
            counter = session.get(UsageCounterRow, 1)
            total_analyses = int(counter.total_analyses) if counter else 0
            total_feedback = int(
                session.scalar(select(func.count()).select_from(FeedbackRow)) or 0
            )
            avg_raw = session.scalar(select(func.avg(FeedbackRow.rating)))
            average_rating = round(float(avg_raw), 2) if avg_raw is not None else None
            registered_users = int(
                session.scalar(select(func.count()).select_from(UserRow)) or 0
            )

        return StatsResponse(
            total_analyses=total_analyses,
            total_feedback=total_feedback,
            average_rating=average_rating,
            registered_users=registered_users,
        )
