from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.student_repository import StudentRepository
from app.schemas.student_schema import StudentCreate, StudentUpdate

# contains actual buisness logic

class StudentService:

    @staticmethod
    def create_student(
        db: Session,
        student_data: StudentCreate
    ):

        data = student_data.model_dump()

        return StudentRepository.create(db, data)

    @staticmethod
    def get_student(db: Session, student_id: int):

        student = StudentRepository.get_by_id(db, student_id)

        if student is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Student not found"
            )

        return student

    @staticmethod
    def get_students(
        db: Session,
        skip: int = 0,
        limit: int = 20,
        search: str | None = None
    ):

        return StudentRepository.get_all(
            db=db,
            skip=skip,
            limit=limit,
            search=search
        )

    @staticmethod
    def update_student(
        db: Session,
        student_id: int,
        update_data: StudentUpdate
    ):

        student = StudentService.get_student(db, student_id)

        data = update_data.model_dump(exclude_unset=True)

        if not data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Provide at least one field to update"
            )

        if "name" in data and data["name"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Student name cannot be null"
            )

        return StudentRepository.update(db, student, data)

    @staticmethod
    def delete_student(db: Session, student_id: int):
        """Permanently remove a student and all of their reviews."""
        student = StudentService.get_student(db, student_id)

        from app.models.student_review import StudentReview

        reviews = (
            db.query(StudentReview)
            .filter(StudentReview.student_id == student_id)
            .all()
        )
        for review in reviews:
            db.delete(review)
        db.flush()

        return StudentRepository.delete(db, student)

    @staticmethod
    def update_student_status(
        db: Session,
        student_id: int,
        is_active: bool
    ):

        student = StudentService.get_student(db, student_id)

        return StudentRepository.update(
            db,
            student,
            {"is_active": is_active}
        )