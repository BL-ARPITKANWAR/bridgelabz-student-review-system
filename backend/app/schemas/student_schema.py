from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

# defines the structure of incoming requests and outgoing responses, including data validation.

class StudentCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    batch: str | None = Field(default=None, max_length=50)
    technology: str | None = Field(default=None, max_length=100)


class StudentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    batch: str | None = Field(default=None, max_length=50)
    technology: str | None = Field(default=None, max_length=100)


class StudentStatusUpdate(BaseModel):
    is_active: bool


class StudentResponse(BaseModel):
    id: int
    name: str
    batch: str | None
    technology: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True) 