from typing import Literal

from pydantic import BaseModel, EmailStr, Field

# this file is for authentication request/response schemas

RoleName = Literal["MAIN_MENTOR", "SUB_MENTOR", "PH", "OTHERS"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class SignupRequest(BaseModel):
    """Self-service account creation (POST /auth/signup).

    Password policy (>= 12 characters) matches scripts/create_user.py.
    Role defaults to the least-privileged OTHERS if omitted.
    """

    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    role: RoleName = "OTHERS"


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    is_active: bool
