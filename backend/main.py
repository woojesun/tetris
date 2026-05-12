from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import JWTError

import models
import schemas
import auth
from database import engine, get_db, Base

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Tetris API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_bearer = HTTPBearer(auto_error=False)


def _get_user(
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
    db: Session = Depends(get_db),
) -> models.User:
    if not creds:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "인증이 필요합니다.")
    try:
        payload = auth.decode_token(creds.credentials)
        user = db.get(models.User, int(payload["sub"]))
    except (JWTError, KeyError, ValueError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "유효하지 않은 토큰입니다.")
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "사용자를 찾을 수 없습니다.")
    return user


# ── Auth ──────────────────────────────────────────────────────────────────────

@app.post("/api/auth/register", response_model=schemas.Token, status_code=201)
def register(data: schemas.UserRegister, db: Session = Depends(get_db)):
    if db.query(models.User).filter_by(email=data.email).first():
        raise HTTPException(400, "이미 사용 중인 이메일입니다.")
    if db.query(models.User).filter_by(username=data.username).first():
        raise HTTPException(400, "이미 사용 중인 닉네임입니다.")
    user = models.User(
        email=data.email,
        username=data.username,
        password_hash=auth.hash_password(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return schemas.Token(access_token=auth.create_access_token(user.id, user.username))


@app.post("/api/auth/login", response_model=schemas.Token)
def login(data: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter_by(email=data.email).first()
    if not user or not auth.verify_password(data.password, user.password_hash):
        raise HTTPException(401, "이메일 또는 비밀번호가 틀렸습니다.")
    return schemas.Token(access_token=auth.create_access_token(user.id, user.username))


@app.get("/api/auth/me", response_model=schemas.UserInfo)
def me(current_user: models.User = Depends(_get_user)):
    return current_user


# ── Scores ────────────────────────────────────────────────────────────────────

@app.post("/api/scores", response_model=schemas.MyScoreResponse, status_code=201)
def save_score(
    data: schemas.ScoreCreate,
    current_user: models.User = Depends(_get_user),
    db: Session = Depends(get_db),
):
    row = models.Score(
        user_id=current_user.id,
        score=data.score,
        level=data.level,
        lines=data.lines,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@app.get("/api/scores/top", response_model=schemas.TopScore | None)
def top_score(db: Session = Depends(get_db)):
    row = (
        db.query(models.Score, models.User.username)
        .join(models.User, models.Score.user_id == models.User.id)
        .order_by(models.Score.score.desc())
        .first()
    )
    if not row:
        return None
    s, username = row
    return schemas.TopScore(score=s.score, username=username)


@app.get("/api/scores/leaderboard", response_model=list[schemas.ScoreResponse])
def leaderboard(limit: int = Query(10, ge=1, le=50), db: Session = Depends(get_db)):
    rows = (
        db.query(models.Score, models.User.username)
        .join(models.User, models.Score.user_id == models.User.id)
        .order_by(models.Score.score.desc())
        .limit(limit)
        .all()
    )
    return [
        schemas.ScoreResponse(
            id=s.id,
            username=username,
            score=s.score,
            level=s.level,
            lines=s.lines,
            created_at=s.created_at,
        )
        for s, username in rows
    ]


@app.get("/api/scores/me", response_model=list[schemas.MyScoreResponse])
def my_scores(
    current_user: models.User = Depends(_get_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(models.Score)
        .filter_by(user_id=current_user.id)
        .order_by(models.Score.score.desc())
        .limit(20)
        .all()
    )
