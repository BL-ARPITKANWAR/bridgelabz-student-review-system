from pydantic import BaseModel, ConfigDict, EmailStr

# this file is for authentication request/response schemas

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    is_active: bool