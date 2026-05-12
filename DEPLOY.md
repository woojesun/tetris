# GitHub Pages 배포 가이드

이 앱은 빌드 과정 없이 정적 HTML/CSS/JS로 구성되어 있어 GitHub Pages에 바로 배포할 수 있습니다.

---

## 배포 후 URL 구조

GitHub Pages 활성화 후 접속 주소:

```
https://weable-kosa.github.io/kosa-vibecoding-2026-1st/src/exercise/woojesun/day02/tetris/landing.html
```

> `landing.html` → `index.html` 간 링크는 상대 경로로 작성되어 있으므로 추가 수정 없이 동작합니다.

---

## 방법 1: GitHub 설정에서 Pages 활성화 (가장 간단)

리포지토리 전체를 서빙하는 방식입니다. 별도 파일 추가 없이 설정만으로 배포됩니다.

### 절차

1. GitHub 리포지토리 페이지(`https://github.com/weable-kosa/kosa-vibecoding-2026-1st`)로 이동
2. **Settings** 탭 클릭
3. 왼쪽 메뉴에서 **Pages** 클릭
4. **Source** 섹션에서 아래와 같이 설정:
   - Branch: `main`
   - Folder: `/ (root)`
5. **Save** 클릭
6. 약 1~2분 후 위 URL로 접속 확인

### 장단점

| | |
|--|--|
| 장점 | 설정만으로 즉시 배포, 추가 파일 불필요 |
| 단점 | 리포지토리 루트 전체가 공개됨, URL이 긴 경로를 포함 |

---

## 방법 2: GitHub Actions로 특정 폴더만 배포 (권장)

이 앱의 폴더만 추출해 `gh-pages` 브랜치에 배포합니다. URL이 짧아지고 앱 루트가 `landing.html`이 됩니다.

### 배포 후 URL

```
https://weable-kosa.github.io/kosa-vibecoding-2026-1st/
```

### 절차

#### 1. GitHub Actions 워크플로 파일 생성

리포지토리 루트에 아래 경로로 파일을 생성합니다:

```
.github/workflows/deploy-tetris.yml
```

파일 내용:

```yaml
name: Deploy Tetris to GitHub Pages

on:
  push:
    branches: [main]
    paths:
      - 'src/exercise/woojesun/day02/tetris/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4

      - name: Deploy to gh-pages
        uses: peaceiris/actions-gh-pages@v4
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./src/exercise/woojesun/day02/tetris
          publish_branch: gh-pages
```

#### 2. GitHub Pages 소스를 gh-pages 브랜치로 설정

1. **Settings > Pages**로 이동
2. Source: `Deploy from a branch`
3. Branch: `gh-pages`, Folder: `/ (root)`
4. **Save**

#### 3. 배포 트리거

`main` 브랜치에 push하면 자동으로 배포됩니다.

```bash
git add .
git commit -m "deploy: update tetris app"
git push origin main
```

### 장단점

| | |
|--|--|
| 장점 | 앱 폴더만 배포되어 URL 깔끔, push 시 자동 배포 |
| 단점 | 워크플로 파일 추가 필요, Actions 첫 실행 시 약 1~2분 소요 |

---

## 배포 확인

배포 진행 상황은 GitHub 리포지토리의 **Actions** 탭에서 확인할 수 있습니다.

배포 완료 후 브라우저에서 접속했을 때:
- `landing.html` — 소개·조작법 페이지
- `index.html` — 실제 테트리스 게임

두 페이지 간 이동이 정상 동작하는지 확인하세요.

---

## 주의 사항

- `landing.html`이 진입점이지만, GitHub Pages는 기본적으로 `index.html`을 서빙합니다.  
  방법 2(Actions)를 사용할 경우 루트 URL은 `index.html`(게임 페이지)로 연결됩니다.  
  `landing.html`을 기본 진입점으로 만들려면 `index.html`을 `game.html`로 이름을 바꾸고 `landing.html`을 `index.html`로 변경하는 것을 고려하세요.
- 외부 의존성은 Google Fonts CDN뿐이므로 네트워크 차단 환경 외에는 추가 설정이 필요 없습니다.
