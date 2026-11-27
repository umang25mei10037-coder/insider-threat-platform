from pydantic import BaseModel
from typing import Optional

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_type: Optional[str] = None
    username: Optional[str] = None

class TokenPayload(BaseModel):
    id: int
    username: str
    email: str
    user_type: str
    department: Optional[str] = None
    role: Optional[str] = None
    is_active: bool = True
