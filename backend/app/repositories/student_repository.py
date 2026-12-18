from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.student import Student

# contains database queries and CRUD operations for the Student model

class StudentRepository:

    @staticmethod
    def create(db: Session, student_data: dict) -> Student:

        student = Student(**student_data)

        db.add(student)
        db.commit()
        db.refresh(student)

        return student

    @staticmethod
    def get_by_id(db: Session, student_id: int) -> Student | None:

        statement = select(Student).where(
            Student.id == student_id
        )

        return db.scalar(statement)

    @staticmethod
    def get_all(
        db: Session,
        skip: int = 0,
        limit: int = 20,
        search: str | None = None
    ) -> list[Student]:

        statement = select(Student)

        if search:
            statement = statement.where(
                Student.name.ilike(f"%{search}%")
            )

        statement = (
            statement
            .order_by(Student.id.desc())
            .offset(skip)
            .limit(limit)
        )

        return list(db.scalars(statement).all())

    @staticmethod
    def update(
        db: Session,
        student: Student,
        update_data: dict
    ) -> Student:

        for key, value in update_data.items():
            setattr(student, key, value)

        db.commit()
        db.refresh(student)

        return student

    @staticmethod
    def delete(db: Session, student: Student) -> None:

        db.delete(student)
        db.commit()