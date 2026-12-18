
from sqlalchemy import (
    Column,
    Integer,
    Date,
    DateTime,
    ForeignKey,
    JSON,
    func,
)
from sqlalchemy.orm import relationship
from datetime import date
from app.database.connection import Base


class StudentReview(Base):
    __tablename__ = "student_reviews"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.id"),
        nullable=False,
        index=True
    )

    reviewer_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    review_date = Column(
        Date,
        nullable=False,
        default=date.today
    )

    # Stores selected ratings for individual evaluation parameters
    ratings = Column(JSON, nullable=True)

    # Stores comment sections such as technical feedback,
    # areas for improvement, soft skills feedback, etc.
    comments = Column(JSON, nullable=True)

    created_at = Column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp()
    )

    updated_at = Column(
        DateTime,
        nullable=False,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp()
    )

    student = relationship("Student")
    reviewer = relationship("User")
