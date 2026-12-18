from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import settings

# contains database connectivity and SQLAlchemy session management
#
# Production (Render): DATABASE_URL is provided by the managed PostgreSQL
# instance, e.g. postgresql://user:pass@host/db. Render also hands out
# postgres:// URLs, which SQLAlchemy does not accept, so normalise them.
# Local development without DATABASE_URL falls back to MySQL via DB_*.

DATABASE_URL = settings.DATABASE_URL
if DATABASE_URL and DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
elif DATABASE_URL and DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)

if not DATABASE_URL:
    DATABASE_URL = (
        f"mysql+pymysql://{settings.DB_USER}:"
        f"{settings.DB_PASSWORD}@{settings.DB_HOST}:"
        f"{settings.DB_PORT}/{settings.DB_NAME}"
    )

# SQLite (local tests only) uses different pooling than server databases.
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
        echo=False,
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=5,
        pool_recycle=1800,
        echo=False,
    )


SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


# contains sqlalchemy base and all sqlalchemy models will inherit from this base class
class Base(DeclarativeBase):
    pass


def init_db() -> None:
    """Create tables if they do not exist yet (idempotent).

    Used on production deploys (Render PostgreSQL) where Alembic is not run
    automatically. For intentional schema changes, use Alembic migrations
    locally against the target database instead of relying on create_all.
    """
    from app import models  # noqa: F401  (registers all models on Base)

    Base.metadata.create_all(bind=engine)


# provides a database session to the application and ensures that the session is closed after use
# it is used as a dependency in FastAPI routes to get a database session for each request
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
