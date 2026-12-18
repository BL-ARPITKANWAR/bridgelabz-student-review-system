from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.student_review import StudentReview


class StudentReviewRepository:

    def __init__(self, db: Session):
        self.db = db

    def create(self, review: StudentReview) -> StudentReview:
        self.db.add(review)
        self.db.flush()
        self.db.refresh(review)
        return review

    def get_by_id(self, review_id: int) -> StudentReview | None:
        return self.db.scalar(
            select(StudentReview).where(
                StudentReview.id == review_id
            )
        )

    def get_by_student(
        self,
        student_id: int
    ) -> list[StudentReview]:
        return list(
            self.db.scalars(
                select(StudentReview)
                .where(StudentReview.student_id == student_id)
                .order_by(StudentReview.review_date.desc())
            ).all()
        )

    def get_all(self) -> list[StudentReview]:
        return list(
            self.db.scalars(
                select(StudentReview)
                .order_by(StudentReview.review_date.desc())
            ).all()
        )

    def update(self, review: StudentReview) -> StudentReview:
        self.db.flush()
        self.db.refresh(review)
        return review

    def delete(self, review: StudentReview) -> None:
        self.db.delete(review)
        self.db.flush()
