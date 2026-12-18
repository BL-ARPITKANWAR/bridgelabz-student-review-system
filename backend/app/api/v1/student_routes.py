from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.schemas.student_schema import (
    StudentCreate,
    StudentUpdate,
    StudentStatusUpdate,
    StudentResponse
)
from app.core.dependencies import get_current_active_user
from app.services.student_service import StudentService

# this class works like controller in MVC architecture, it handles the HTTP requests and responses for student-related operations

# Production hardening: student endpoints require a valid, active account
# (previously they were unauthenticated, so anyone who knew the API URL
# could read/modify student records).
router = APIRouter(
    prefix="/students",
    tags=["Students"],
    dependencies=[Depends(get_current_active_user)]
)


@router.post(
    "",
    response_model=StudentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_student(
    student_data: StudentCreate,
    db: Session = Depends(get_db)
):

    return StudentService.create_student(db, student_data)


@router.get(
    "",
    response_model=list[StudentResponse]
)
def get_students(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db)
):

    return StudentService.get_students(
        db=db,
        skip=skip,
        limit=limit,
        search=search
    )


@router.get(
    "/{student_id}",
    response_model=StudentResponse
)
def get_student(
    student_id: int,
    db: Session = Depends(get_db)
):

    return StudentService.get_student(db, student_id)


@router.patch(
    "/{student_id}",
    response_model=StudentResponse
)
def update_student(
    student_id: int,
    update_data: StudentUpdate,
    db: Session = Depends(get_db)
):

    return StudentService.update_student(
        db,
        student_id,
        update_data
    )


@router.delete(
    "/{student_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def delete_student(
    student_id: int,
    db: Session = Depends(get_db)
):
    StudentService.delete_student(db, student_id)
    return None


@router.patch(
    "/{student_id}/status",
    response_model=StudentResponse
)
def update_student_status(
    student_id: int,
    status_data: StudentStatusUpdate,
    db: Session = Depends(get_db)
):

    return StudentService.update_student_status(
        db,
        student_id,
        status_data.is_active
    )