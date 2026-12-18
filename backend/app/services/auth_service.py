from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from app.core.security import verify_password


class AuthService:

    @staticmethod
    def authenticate_user(
        db: Session,
        email: str,
        password: str
    ) -> User:

        user = db.scalar(
            select(User).where(User.email == email)
        )

        # Invalid email or password
        if user is None or not verify_password(
            password,
            user.password_hash
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        # account exists but is inactive
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive"
            )

        return user