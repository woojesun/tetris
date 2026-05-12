# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the App

### 1. 백엔드 서버 실행 (필수)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
# → http://localhost:8000 에서 실행
# → http://localhost:8000/docs 에서 Swagger UI 확인 가능
```

### 2. 프론트엔드 열기

`landing.html`을 브라우저에서 더블클릭하거나 `file://` 프로토콜로 열면 바로 실행됩니다.

> **주의:** 백엔드가 실행 중이지 않으면 로그인·랭킹 기능이 동작하지 않습니다 (게임 자체는 플레이 가능).

## Architecture

### 페이지 흐름
```
landing.html  ──[게임 시작 버튼]──▶  index.html
index.html    ──[← 소개 페이지]──▶  landing.html
```

### 파일 역할

#### 프론트엔드
| 파일 | 역할 |
|------|------|
| `landing.html` | 소개·조작법·점수표·리더보드·로그인/회원가입 모달 |
| `index.html` | 게임 페이지 (최고 기록·유저 정보 포함) |
| `css/landing.css` | 머티리얼 디자인 스타일 + 모달 + 리더보드 스타일 |
| `css/game.css` | 게임 레이아웃 스타일 + 반응형 |
| `js/api.js` | API 클라이언트(`api`) + 인증 저장소(`authStore`) — 공통 |
| `js/auth-modal.js` | 로그인/회원가입 모달 + 리더보드 로딩 (랜딩 페이지 전용) |
| `js/landing.js` | 미리보기 캔버스 애니메이션 + 리플 효과 |
| `js/game.js` | 테트리스 게임 로직 + 점수 저장 + 최고 기록 표시 |

#### 백엔드 (`backend/`)
| 파일 | 역할 |
|------|------|
| `main.py` | FastAPI 앱, 라우터 정의 |
| `models.py` | SQLAlchemy ORM 모델 (`User`, `Score`) |
| `schemas.py` | Pydantic 요청/응답 스키마 |
| `auth.py` | bcrypt 비밀번호 해시, JWT 토큰 생성·검증 |
| `database.py` | SQLite 엔진, 세션, `Base` |
| `requirements.txt` | Python 의존성 목록 |
| `tetris.db` | SQLite 파일 (서버 최초 실행 시 자동 생성) |

### API 엔드포인트

| Method | Path | 인증 | 설명 |
|--------|------|------|------|
| `POST` | `/api/auth/register` | ✗ | 이메일·닉네임·비밀번호로 회원가입 |
| `POST` | `/api/auth/login` | ✗ | 이메일·비밀번호로 로그인 → JWT 반환 |
| `GET` | `/api/auth/me` | ✓ | 현재 로그인 사용자 정보 |
| `POST` | `/api/scores` | ✓ | 게임 결과(score, level, lines) 저장 |
| `GET` | `/api/scores/top` | ✗ | 전체 최고 점수 1건 |
| `GET` | `/api/scores/leaderboard?limit=10` | ✗ | 상위 N개 랭킹 |
| `GET` | `/api/scores/me` | ✓ | 내 게임 기록 (최대 20건) |

### DB 스키마

**users:** `id`, `email`(unique), `username`(unique), `password_hash`, `created_at`  
**scores:** `id`, `user_id`(FK), `score`, `level`, `lines`, `created_at`

### 인증 흐름
1. `authStore`(localStorage)에 JWT 토큰과 유저 정보를 저장
2. 게임 오버 시 토큰이 있으면 `/api/scores`에 자동 저장
3. 로그아웃 시 localStorage 항목 삭제

### 게임 로직 (`js/game.js`) 핵심 구조

**상태:** `board`(10×20 배열, `0`=빈칸, 색상 문자열=채워진 칸), `current`/`next`(현재·다음 피스 객체 `{shape, color, x, y}`), `score`, `level`, `lines`, `running`

**주요 함수 흐름:**
```
startGame() → resetInterval() → tick() (setInterval)
  tick() → collides()로 낙하 가능 여부 확인 → lock() 또는 y++
  lock() → board에 피스 고정 → clearLines() → spawnPiece (next→current)
  clearLines() → 점수·레벨 갱신 → 레벨업 시 resetInterval()로 속도 조정
  endGame() [async] → api.saveScore() → loadTopScore()
```

**충돌 감지:** `collides(piece, dx, dy, shape)` — 옵셔널 파라미터로 이동 전 미리 검사 (회전 시 `shape` 오버라이드).

**속도:** `Math.max(100, 800 - (level - 1) * 70)` ms 간격, 레벨 1→100ms(최소).

**점수:** `[0, 100, 300, 500, 800][cleared줄수] × level`.

### 랜딩 미리보기 (`js/landing.js`)
게임 로직과 독립된 별도 캔버스(`#preview-canvas`). 10×15 그리드에서 500ms마다 블록 낙하·고정·줄 제거를 반복하는 데코레이션 애니메이션.

## Git 규칙

- 원격 브랜치와 동기화할 때 **rebase 금지, merge 사용**
  ```bash
  git pull origin main          # rebase 옵션 없이 merge로 동기화
  git push origin main
  ```

## 디자인 시스템

- **랜딩:** Material Design 2 (Primary `#1565C0`, Secondary `#FF8F00`, elevation shadow 변수 `--shadow-1`~`--shadow-8`)
- **반응형 브레이크포인트:** `< 960px` (태블릿), `< 600px` (모바일)
- **게임 캔버스 크기:** 고정 300×600px (BLOCK=30px, 10×20 그리드). CSS로 캔버스를 리사이즈하면 블러가 생기므로 변경 금지.
- **외부 의존성:** Google Fonts(`Roboto`) CDN만 사용. 그 외 라이브러리 없음.
