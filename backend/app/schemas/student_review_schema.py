
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, model_validator


class StudentReviewCreate(BaseModel):
    student_id: int
    review_date: date | None = None

    ratings: dict[str, Any] | None = None
    comments: dict[str, Any] | None = None

    @model_validator(mode="after")
    def validate_review_content(self):
        if not self.ratings and not self.comments:
            raise ValueError(
                "A review must contain ratings, comments, or both."
            )

        return self


class StudentReviewUpdate(BaseModel):
    review_date: date | None = None
    ratings: dict[str, Any] | None = None
    comments: dict[str, Any] | None = None

    @model_validator(mode="after")
    def validate_review_content(self):
        if not self.model_fields_set.intersection(
            {"review_date", "ratings", "comments"}
        ):
            raise ValueError("Provide at least one field to update.")

        return self


class StudentReviewResponse(BaseModel):
    id: int
    student_id: int
    reviewer_id: int
    review_date: date
    ratings: dict[str, Any] | None
    comments: dict[str, Any] | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
