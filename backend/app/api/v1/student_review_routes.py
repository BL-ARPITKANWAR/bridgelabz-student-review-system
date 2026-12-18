
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_active_user

from app.models.user import User

from app.schemas.student_review_schema import (
    StudentReviewCreate,
    StudentReviewUpdate,
    StudentReviewResponse
)

from app.services.student_review_service import StudentReviewService


router = APIRouter(
    prefix="/api/v1/reviews",
    tags=["Student Reviews"],
    dependencies=[Depends(get_current_active_user)]
)


@router.post(
    "",
    response_model=StudentReviewResponse,
    status_code=status.HTTP_201_CREATED
)
def create_review(
    payload: StudentReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    service = StudentReviewService(db)

    return service.create_review(payload, current_user)


@router.get(
    "",
    response_model=list[StudentReviewResponse]
)
def get_all_reviews(
    db: Session = Depends(get_db)
):
    service = StudentReviewService(db)

    return service.get_all_reviews()


@router.get(
    "/student/{student_id}",
    response_model=list[StudentReviewResponse]
)
def get_reviews_by_student(
    student_id: int,
    db: Session = Depends(get_db)
):
    service = StudentReviewService(db)

    return service.get_reviews_by_student(student_id)


@router.get(
    "/{review_id}",
    response_model=StudentReviewResponse
)
def get_review_by_id(
    review_id: int,
    db: Session = Depends(get_db)
):
    service = StudentReviewService(db)

    return service.get_review_by_id(review_id)


@router.patch(
    "/{review_id}",
    response_model=StudentReviewResponse
)
def update_review(
    review_id: int,
    payload: StudentReviewUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    service = StudentReviewService(db)

    return service.update_review(
        review_id,
        payload,
        current_user
    )


@router.delete(
    "/{review_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    service = StudentReviewService(db)

    service.delete_review(review_id, current_user)

    return None
