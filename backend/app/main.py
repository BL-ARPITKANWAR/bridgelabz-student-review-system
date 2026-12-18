import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.database.connection import SessionLocal, get_db, init_db
from app.api.v1.student_routes import router as student_router
from app.api.v1.auth_routes import router as auth_router
from app.api.v1.student_review_routes import router as student_review_router

logger = logging.getLogger(__name__)


def bootstrap_initial_admin() -> None:
    """Create the first admin user when INITIAL_ADMIN_* env vars are set.

    On Render there is no interactive shell on the free plan, so
    scripts/create_user.py cannot be used for the very first account.
    This is idempotent: an existing email is left untouched.
    """
    email = (settings.INITIAL_ADMIN_EMAIL or "").strip().lower()
    password = settings.INITIAL_ADMIN_PASSWORD or ""
    if not email or not password:
        return
    if len(password) < 12:
        logger.warning("INITIAL_ADMIN_PASSWORD is shorter than 12 characters; skipping admin bootstrap.")
        return

    from app.models.role import Role
    from app.models.user import User

    db = SessionLocal()
    try:
        existing = db.scalar(select(User).where(User.email == email))
        if existing is not None:
            return

        role_name = (settings.INITIAL_ADMIN_ROLE or "MAIN_MENTOR").strip().upper()
        role = db.scalar(select(Role).where(Role.name == role_name))
        if role is None:
            role = Role(name=role_name, description=f"{role_name} user")
            db.add(role)
            db.flush()

        db.add(
            User(
                name=(settings.INITIAL_ADMIN_NAME or "BridgeLabz Admin").strip(),
                email=email,
                password_hash=hash_password(password),
                role_id=role.id,
                is_active=True,
            )
        )
        db.commit()
        logger.info("Bootstrapped initial admin user %s with role %s", email, role_name)
    except Exception:
        db.rollback()
        logger.exception("Failed to bootstrap initial admin user")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Production (Render) deploys: ensure tables exist, then optionally
    # create the first admin. Local MySQL dev with Alembic is unaffected.
    init_db()
    bootstrap_initial_admin()
    yield


app = FastAPI(
    title="Student Review System",
    version="1.1.0",
    lifespan=lifespan,
)

# CORS is only needed for direct browser->API calls (e.g. Swagger UI or a
# future non-BFF client). The Next.js frontend proxies through its own
# server, so this is defence-in-depth, restricted to FRONTEND_ORIGIN.
_cors_origins = [o.strip() for o in settings.FRONTEND_ORIGIN.split(",") if o.strip()]
if _cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

# Register API routers.
# NOTE (fixed): the reviews router already declares prefix="/api/v1/reviews",
# so it must NOT be given the prefix again here (that produced the old
# doubled path /api/v1/reviews/api/v1/reviews/...).
app.include_router(auth_router)

app.include_router(
    student_router,
    prefix="/api/v1"
)

app.include_router(student_review_router)


@app.get("/")
def home():
    return {
        "message": "Student Review System API is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "UP"
    }


@app.get("/health/db")
def database_health(db: Session = Depends(get_db)):

    try:
        db.execute(text("SELECT 1"))

        return {
            "status": "UP",
            "database": "connected",
            "connection": "Successful"
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        ) from exc
