from pydantic import BaseModel, EmailStr, field_validator
from datetime import datetime


class UserRegister(BaseModel):
    email: EmailStr
    username: str
    password: str

    @field_validator("username")
    @classmethod
    def username_valid(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2 or len(v) > 20:
            raise ValueError("닉네임은 2~20자여야 합니다.")
        return v

    @field_validator("password")
    @classmethod
    def password_valid(cls, v: str) -> str:
        if len(v) < 4:
            raise ValueError("비밀번호는 4자 이상이어야 합니다.")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserInfo(BaseModel):
    id: int
    email: str
    username: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ScoreCreate(BaseModel):
    score: int
    level: int
    lines: int


class ScoreResponse(BaseModel):
    id: int
    username: str
    score: int
    level: int
    lines: int
    created_at: datetime

    model_config = {"from_attributes": True}


class MyScoreResponse(BaseModel):
    id: int
    score: int
    level: int
    lines: int
    created_at: datetime

    model_config = {"from_attributes": True}


class TopScore(BaseModel):
    score: int
    username: str
