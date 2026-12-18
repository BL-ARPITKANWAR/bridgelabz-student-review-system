from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.role import Role
from app.models.user import User
from app.core.security import hash_password, verify_password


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

    @staticmethod
    def register_user(db: Session, name: str, email: str, password: str, role_name: str) -> User:
        normalized_email = email.strip().lower()
        normalized_name = name.strip()

        existing = db.scalar(select(User).where(User.email == normalized_email))
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="User with this email already exists."
            )

        role = db.scalar(select(Role).where(Role.name == role_name))
        if role is None:
            role = Role(name=role_name, description=f"{role_name} user")
            db.add(role)
            db.flush()

        user = User(
            name=normalized_name,
            email=normalized_email,
            password_hash=hash_password(password),
            role_id=role.id,
            is_active=True,
        )
        db.add(user)
        try:
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            raise
        return user

    @staticmethod
    def delete_user(db: Session, current_user: User, target_user_id: int) -> None:
        """Delete an account and the reviews it authored.

        Users may delete their own account; only a MAIN_MENTOR may delete
        someone else's account.
        """
        if target_user_id != current_user.id and current_user.role.name != "MAIN_MENTOR":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only a Main Mentor can delete another user's account."
            )

        target = db.get(User, target_user_id)
        if target is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found."
            )

        from app.models.student_review import StudentReview

        reviews = (
            db.query(StudentReview)
            .filter(StudentReview.reviewer_id == target_user_id)
            .all()
        )
        for review in reviews:
            db.delete(review)
        db.flush()

        db.delete(target)
        try:
            db.commit()
        except Exception:
            db.rollback()
            raise