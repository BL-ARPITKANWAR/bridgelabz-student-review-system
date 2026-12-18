
from datetime import date

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.student import Student
from app.models.user import User
from app.models.student_review import StudentReview

from app.repositories.student_review_repository import (
    StudentReviewRepository
)

from app.schemas.student_review_schema import (
    StudentReviewCreate,
    StudentReviewUpdate
)


class StudentReviewService:

    SCORE_ALLOWED_ROLES = {"MAIN_MENTOR", "SUB_MENTOR"}

    def __init__(self, db: Session):
        self.db = db
        self.repository = StudentReviewRepository(db)

    def _validate_rating_permission(
        self,
        user: User,
        ratings: dict | None
    ):
        if ratings and user.role.name not in self.SCORE_ALLOWED_ROLES:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your role is not allowed to submit ratings."
            )

    def _validate_review_content(
        self,
        ratings: dict | None,
        comments: dict | None
    ):
        if not ratings and not comments:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="A review must contain ratings, comments, or both."
            )

    def create_review(
        self,
        payload: StudentReviewCreate,
        current_user: User
    ) -> StudentReview:

        student = self.db.get(Student, payload.student_id)

        if student is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Student not found."
            )

        self._validate_rating_permission(
            current_user,
            payload.ratings
        )

        self._validate_review_content(
            payload.ratings,
            payload.comments
        )

        review = StudentReview(
            student_id=payload.student_id,
            reviewer_id=current_user.id,
            review_date=payload.review_date or date.today(),
            ratings=payload.ratings,
            comments=payload.comments
        )

        try:
            self.repository.create(review)
            self.db.commit()
            self.db.refresh(review)
            return review

        except Exception:
            self.db.rollback()
            raise

    def get_review_by_id(
        self,
        review_id: int
    ) -> StudentReview:

        review = self.repository.get_by_id(review_id)

        if review is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Review not found."
            )

        return review

    def get_reviews_by_student(
        self,
        student_id: int
    ) -> list[StudentReview]:

        student = self.db.get(Student, student_id)

        if student is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Student not found."
            )

        return self.repository.get_by_student(student_id)

    def get_all_reviews(self) -> list[StudentReview]:
        return self.repository.get_all()

    def update_review(
        self,
        review_id: int,
        payload: StudentReviewUpdate,
        current_user: User
    ) -> StudentReview:

        review = self.get_review_by_id(review_id)

        # Only the original reviewer can update this review.
        if review.reviewer_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update reviews submitted by you."
            )

        fields = payload.model_fields_set

        new_ratings = review.ratings
        new_comments = review.comments

        if "ratings" in fields:
            new_ratings = payload.ratings

        if "comments" in fields:
            new_comments = payload.comments

        # Validate the final review after applying the PATCH.
        self._validate_review_content(
            new_ratings,
            new_comments
        )

        # Validate permission if ratings are being submitted or changed.
        if "ratings" in fields:
            self._validate_rating_permission(
                current_user,
                new_ratings
            )

        if "review_date" in fields:
            if payload.review_date is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Review date cannot be null."
                )

            review.review_date = payload.review_date

        if "ratings" in fields:
            review.ratings = new_ratings

        if "comments" in fields:
            review.comments = new_comments

        try:
            self.repository.update(review)
            self.db.commit()
            self.db.refresh(review)
            return review

        except Exception:
            self.db.rollback()
            raise

    def delete_review(
        self,
        review_id: int,
        current_user: User
    ) -> None:

        review = self.get_review_by_id(review_id)

        # Only the original reviewer can delete this review.
        if review.reviewer_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete reviews submitted by you."
            )

        try:
            self.repository.delete(review)
            self.db.commit()

        except Exception:
            self.db.rollback()
            raise
