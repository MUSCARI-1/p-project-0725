# 1934 · 청년 지원금·복지 혜택 AI 가이드

온통청년 Open API로 청년정책 약 4,000개를 모으고, 사용자가 조건을 입력하거나 대화로 상황을 말하면 받을 수 있는 정책과 자격 판단 근거, 제출 서류를 알려 주는 반응형 웹 서비스입니다. 서비스 이름 '1934'는 청년 나이로 흔히 알려진 19~34세에서 따왔습니다.

가천대학교 P-실무프로젝트 093분반 2조(공칠이오)

## 주요 기능

- 정책 찾기: 나이·지역·상황 문장을 넣으면 맞는 정책을 추천하고, 정책마다 신청 가능 / 확인 필요 / 신청 불가와 그 근거를 보여 줍니다.
- 정책 상세: 지원 내용, 신청 방법, 제출 서류, 공고 원문 링크
- AI 상담: 정책 하나를 골라 질문하거나, "분당 사는 23살인데 월세 지원 있어?"처럼 말하면 대화로 조건을 모아 정책을 찾아 줍니다.
- 회원: 관심 정책 저장, 프로필, 오늘의 추천, 동의한 회원의 대화 기록 저장

## 폴더 구조

```
backend/      Flask API 서버, DB, 온통청년 정책 수집
ai/           AI 모듈: 정렬, 자격 판단, AI 상담, 조건 뽑기 (Gemini 키가 없으면 임시 응답)
frontend/     React(Vite) 화면
deploy/       배포 설정 (AWS EC2 + RDS, nginx, gunicorn, 정책 자동 갱신)과 배포 방법
.env.example  환경변수 양식 (.env는 커밋하지 않습니다)
```

## 실행 방법

준비물: Python 3.11 이상, Node.js 18 이상

### 처음 한 번만

1. 저장소 최상위 폴더에서 가상환경을 만들고 켭니다.
   ```bash
   python -m venv .venv
   # Windows (PowerShell)
   .venv\Scripts\Activate.ps1
   # macOS / Linux
   source .venv/bin/activate
   ```
2. `.env.example`을 복사해 `.env`로 이름을 바꾸고 아래 값을 채웁니다.
   - `YOUTHCENTER_API_KEY`: [온통청년](https://www.youthcenter.go.kr) Open API에서 발급
   - `JWT_SECRET`: 32자 이상 임의 문자열 (회원 기능에 필요). 아래 명령으로 만들 수 있습니다.
     ```bash
     python -c "import secrets; print(secrets.token_urlsafe(32))"
     ```
   - `GEMINI_API_KEY`: AI 기능을 실제로 쓸 때만 필요합니다. 없으면 AI는 임시 응답을 돌려줘서, 화면과 서버는 그대로 실행됩니다.
3. 패키지를 설치합니다. (저장소 최상위 폴더에서)
   ```bash
   pip install -r backend/requirements.txt
   pip install -r ai/requirements.txt      # AI 기능을 쓸 때
   cd frontend
   npm install
   cd ..
   ```
4. Gemini 키를 넣었다면 백엔드를 한 번 실행해 정책을 받은 뒤 AI 검색 색인을 만듭니다. 몇 분 걸리고, 중간에 끊겨도 다시 실행하면 이어서 합니다.
   ```bash
   python -m ai.build_index
   ```

### 실행할 때마다

터미널 두 개를 열어 각각 실행합니다. (가상환경은 켜 둔 상태)

```bash
# 터미널 1: 백엔드  → http://localhost:5000/api/health
cd backend
python run.py

# 터미널 2: 화면  → http://localhost:5173
cd frontend
npm run dev
```

처음 `python run.py`를 실행하면 DB 파일(`backend/local.db`)을 만들고 정책 데이터를 자동으로 받아옵니다. 30초에서 1분 정도 걸리고, 그다음부터는 바로 켜집니다.
개발 중에는 SQLite를 써서 따로 설치할 것이 없습니다. 배포 서버는 MySQL을 씁니다 (아래 '배포').

### 테스트

```bash
cd backend
python -m pytest -q
```

테스트는 97개입니다. PR을 올리거나 `main`에 push하면 GitHub Actions가 Python 3.11~3.14와 MySQL 8.4에서 자동으로 돌립니다. MySQL에서는 SQLite에서만 생기는 경우를 보는 테스트 2개를 건너뜁니다.

내 PC에서 MySQL로 돌려 보려면 테스트 전용 DB를 만들고 주소를 넘깁니다. 테스트가 끝날 때마다 모든 테이블을 지우므로 실제 DB 주소는 넣지 않습니다.

```bash
cd backend
TEST_DATABASE_URL="mysql+pymysql://root:비밀번호@127.0.0.1:3306/youth_policy_test?charset=utf8mb4" python -m pytest -q
```

## 처리 흐름

```
[React] ──POST /api/recommend──▶ [Flask]
                                   ├─ 1) DB 필터: 나이 · 지역 · 관심 분야 · 마감 제외
                                   ├─ 2) 조건 비교: 결혼/취업/학력/소득이 맞지 않으면 제외
                                   ├─ 3) ai.rank_policies(): 사용자 상황과 의미가 가까운 순서로 정렬
                                   └─ 4) ai.judge_policies(): 현재 페이지 중 글 조건이 있는 정책만 자격 판단
```

- API 명세: [backend/README.md](backend/README.md)
- AI 모듈 입출력: [ai/README.md](ai/README.md)

## 배포

AWS EC2 서버 한 대와 RDS(MySQL 8.4)로 배포했습니다. 자세한 방법은 [deploy/README.md](deploy/README.md)에 있습니다.

```
브라우저 ──http──▶ [EC2: nginx] ─┬─ /        → 프론트 빌드 결과
                                └─ /api/... → gunicorn (Flask + AI 모듈) ──▶ [RDS: MySQL 8.4]
```

- DB는 EC2에서만 접속할 수 있게 막아 두었습니다.
- 매일 새벽 4시에 정책을 다시 받고 AI 검색 색인을 갱신합니다.
- 발표 기간에만 운영합니다. 도메인과 HTTPS는 붙이지 않았습니다.

`main`에 머지해도 서버에는 자동으로 반영되지 않습니다. 서버에 접속해서 아래를 실행하면 코드를 받아 다시 빌드하고 재시작합니다.

```bash
cd ~/p-project && bash deploy/update.sh
```

## 업데이트를 받은 뒤 오류가 날 때

`git pull` 뒤에 서버가 안 켜지거나 전에 없던 오류가 나면 아래를 순서대로 해 봅니다.

1. 패키지 다시 설치: `pip install -r backend/requirements.txt` (AI를 쓰면 `ai/requirements.txt`도). `No module named ...` 오류는 대부분 이것으로 해결됩니다.
2. `.env`에 `JWT_SECRET`이 있는지 확인합니다. 없으면 회원 기능만 동작하지 않습니다.
3. DB 다시 만들기: 테이블 구조가 바뀐 PR을 받았다면 필요합니다. `db.create_all()`은 없는 테이블만 만들고 기존 테이블에 컬럼을 추가하지 않기 때문입니다.
   ```bash
   cd backend
   # Windows (PowerShell): Remove-Item local.db
   rm local.db
   python run.py
   ```
   배포 서버의 DB는 지우면 회원 데이터가 사라지므로, [deploy/README.md](deploy/README.md)의 '테이블이 바뀌었을 때'를 보고 컬럼을 직접 추가합니다.

## 협업 규칙

- `main`에 직접 push하지 않고 브랜치를 만든 뒤 PR로 합칩니다. 예: `feat/recommend-ui`
- API 키는 `.env`에만 넣고, 코드나 커밋에 넣지 않습니다.
- API의 JSON 입출력 형식을 바꿀 때는 먼저 팀에 공유합니다.

## 외부 코드·라이브러리 출처

이 프로젝트는 아래 데이터와 오픈소스 라이브러리를 사용했습니다. 라이브러리는 pip와 npm으로 설치하며, 버전은 `backend/requirements.txt`, `ai/requirements.txt`, `frontend/package.json`에 적혀 있습니다.

| 구분 | 이름 | 용도 |
|---|---|---|
| 데이터 | 온통청년 청년정책 Open API (youthcenter.go.kr) | 청년정책 데이터 수집 |
| AI | Google Gemini API | 자격 판단, AI 상담, 임베딩 |
| AI | LangChain (langchain-core, langchain-google-genai, langchain-chroma) | Gemini 호출과 벡터 DB 연결 |
| AI | Chroma | 정책 임베딩을 저장하는 벡터 DB |
| AI | Pydantic | AI 응답 형식 검증 |
| 백엔드 | Flask, Flask-SQLAlchemy, SQLAlchemy | API 서버, DB 연결 |
| 백엔드 | Flask-Cors, Flask-Limiter | 화면과의 통신 허용, 요청 횟수 제한 |
| 백엔드 | PyJWT, cryptography | 로그인 토큰 |
| 백엔드 | PyMySQL | 배포용 MySQL 연결 |
| 백엔드 | requests, python-dotenv | 온통청년 API 호출, 환경변수 읽기 |
| 백엔드 | pytest | 자동 테스트 |
| 배포 | gunicorn | 서버에서 Flask 실행 |
| 배포 | nginx | 화면 파일 전달, API 요청 중계 |
| 배포 | AWS EC2, AWS RDS (MySQL 8.4) | 서버, 데이터베이스 |
| 프론트엔드 | React, React DOM, React Router | 화면 구성과 페이지 이동 |
| 프론트엔드 | Vite, @vitejs/plugin-react | 개발 서버와 빌드 |
| 프론트엔드 | lucide-react | 아이콘 |
| 테스트 도구 | Playwright | 화면 흐름 점검 (프로젝트 의존성에는 포함하지 않고 별도로 사용) |
