# Backend (Flask)

실행 방법은 [루트 README](../README.md)를 참고한다.

- DB: 개발할 때는 SQLite(`backend/local.db`, 자동 생성)를 쓰고, 배포할 때는 `.env`의 `DATABASE_URL`로 MySQL을 쓴다. 코드는 그대로다.
- 정책 데이터 최신화: `flask --app run sync-policies --prune`
  - Gemini 키가 있으면 AI 검색 색인(`chroma_db/`)에도 새 정책·바뀐 정책을 같이 반영한다. 안 바뀐 정책은 건너뛰어서 비용이 거의 들지 않는다. 색인에 없는 정책은 추천 순위 맨 뒤로 밀리고 챗봇 검색에도 안 잡히기 때문이다. 건너뛰려면 `--no-index`
  - 서버 첫 실행 때 자동 수집은 색인을 만들지 않는다. 처음 색인은 `python -m ai.build_index`로 만든다 ([ai/README.md](../ai/README.md))
- DB 초기화: `local.db` 파일을 지우고 `python run.py`를 실행하면 다시 받아온다.
- 지역 목록 갱신: 공공데이터포털에서 「국토교통부_전국 법정동」 CSV를 받아 `flask --app run import-regions <CSV 경로>`를 실행한다.
- 테스트: `python -m pytest`

## 구조

```
app/
  __init__.py        create_app()
  config.py          환경변수 (.env는 레포 루트에 둔다)
  models.py          policies / policy_regions / policy_categories / users / user_favorites / daily_recommendations
  cli.py             첫 실행 자동 준비, flask sync-policies, import-regions
  data/regions.json  시도·시군구 코드 목록 (2026-06-30 법정동 기준)
  errors.py          에러 응답 형식
  limits.py          API별 요청 횟수 제한 (로그인 대입, AI 요금 남용 막기)
  api/               라우트 (meta, policies, recommend, chat)
  services/
    youthcenter.py   온통청년 API 클라이언트
    transform.py     원본 → DB 컬럼 변환 (날짜, 나이, 서류 목록 분리 등)
    sync.py          DB 저장 (upsert)
    codes.py         프론트 입력값 ↔ 온통청년 코드 매핑
    regions.py       지역 목록 읽기, 지역 코드 검증, 상위 지역까지 포함한 검색 코드 계산
    rules.py         코드값 기반 자격 체크 (나이/지역/결혼/취업/학력/소득)
    recommend.py     추천 흐름 (후보 거르기 → 정렬 → 자격 판단)
    today.py         오늘의 추천 (GET /api/me/today), 추천 때 AI 관심 단어 저장
    ai_adapter.py    ai/ 패키지 호출. AI 오류가 나면 규칙 기반 결과로 대신 응답한다
tests/
```

## API

모든 에러는 `{ "error": "<코드>", "message": "..." }` 형식으로 응답한다.

| 코드 | 상태 | 언제 |
|---|---|---|
| `INVALID_REQUEST` | 400 | 필수값 누락, 형식·범위 오류 (415도 이 코드로 응답한다) |
| `UNAUTHORIZED` | 401 | 토큰이 없거나, 만료됐거나, 비밀번호가 틀림 |
| `NOT_FOUND` | 404 | 없는 정책 id 등 |
| `METHOD_NOT_ALLOWED` | 405 | 허용되지 않은 메서드 |
| `EMAIL_TAKEN` | 409 | 이미 가입된 이메일로 가입 시도 |
| `PAYLOAD_TOO_LARGE` | 413 | 요청 본문이 256KB를 넘음 |
| `TOO_MANY_REQUESTS` | 429 | 요청 횟수 제한을 넘음. `Retry-After` 헤더에 몇 초 뒤에 다시 되는지 온다 |
| `INTERNAL_ERROR` | 500 | 처리되지 않은 서버 오류 |
| `HTTP_ERROR` | 그 외 | 위에 없는 HTTP 오류 |

### 요청 횟수 제한

IP별로 센다. 넘으면 429를 준다. 값은 `app/config.py`의 `LIMIT_*`에서 바꾼다.

| API | 제한 |
|---|---|
| `POST /api/auth/login` | 1분 20번. 그리고 **같은 IP에서 같은 계정에 비밀번호를 틀린 횟수**가 1분 5번, 1시간 30번 (맞게 로그인한 건 세지 않는다) |
| `POST /api/auth/signup` | 1분 5번, 1시간 30번 |
| `DELETE /api/me` | 비밀번호를 틀린 횟수가 1분 5번, 1시간 20번 |
| `POST /api/recommend`, `GET /api/me/today` | 1분 10번, 1시간 100번 (AI 요금) |
| `POST /api/chat` | 1분 20번, 1시간 200번 (AI 요금) |

- 로그인 실패를 계정만으로 세지 않고 IP와 묶어서 세는 건, 남이 일부러 틀려서 진짜 주인을 못 들어오게 잠글 수 없게 하려는 것이다.
- 기본은 서버 메모리에 센다. 서버 프로세스를 여러 개 띄우면 각자 따로 세므로, 그때는 `.env`의 `RATELIMIT_STORAGE_URI`에 Redis 주소를 넣는다.
- nginx 같은 프록시 뒤에서 돌리면 `.env`에 `PROXY_COUNT=1`을 넣는다. 안 넣으면 모든 요청이 프록시 IP 하나로 보여서 다 같이 막힌다.
- 개발 중에 거슬리면 `.env`에 `RATELIMIT_ENABLED=0`을 넣어 끈다. 테스트에서는 꺼져 있다.

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/health` | 서버와 DB 상태 |
| GET | `/api/meta` | 입력 화면용 선택지(enum, 분야), 정책 수, 분야별 건수, 마지막 수집 시각 |
| GET | `/api/regions` | 지역 선택용 시도·시군구 코드 목록 |
| POST | `/api/recommend` | 맞춤 정책 추천 (기능 1) |
| GET | `/api/policies` | 정책 목록과 검색 |
| GET | `/api/policies/<policy_id>` | 정책 상세 가이드 (기능 2) |
| POST | `/api/chat` | 정책 상담 챗봇 (기능 3) |
| POST | `/api/auth/signup` | 회원가입 |
| POST | `/api/auth/login` | 로그인 |
| GET·PATCH·DELETE | `/api/me` | 내 정보·프로필 조회/수정, 회원 탈퇴 |
| GET | `/api/me/favorites` | 관심 정책 목록 |
| PUT·DELETE | `/api/me/favorites/<policy_id>` | 관심 정책 추가/해제 |
| GET | `/api/me/today` | 오늘의 추천 정책 + 나에게 맞는 새 정책 (기능 4) |

### POST /api/recommend

```json
{
  "birth_date": "1999-05-12",          // birth_date 또는 age 중 하나는 필수
  "age": 27,                           // 생년월일 대신 나이만 보내도 된다 (0~120). 둘 다 오면 생년월일을 쓴다
  "region_code": "11380",              // GET /api/regions의 시군구 코드, 없으면 지역 필터를 하지 않음
  "region_name": "서울특별시 은평구",   // 보내도 쓰지 않는다. 서버가 region_code로 찾는다
  "marital_status": "single",          // single | married | null
  "job_status": "unemployed",          // employed | unemployed | self_employed | startup | etc | null
  "education": "university_enrolled",  // high_school | university_enrolled | university_graduated | etc | null
  "annual_income": null,               // 연소득, 만 원 (0~1,000,000)
  "income_is_estimated": false,        // 월 소득을 12배 한 값이면 true (기본 false)
  "household_size": null,              // 1~20
  "categories": ["주거", "일자리"],     // 일자리, 주거, 교육, 금융·복지·문화, 참여·기반 (빈 배열이면 전체)
  "message": "휴학 중이고 알바하는데 월세가 부담돼요",
  "page": 1,
  "size": 10                           // 최대 30
}
```

응답의 `results[]` 필드는 `policy_id, name, category, sub_category, summary, support, operating_org, eligibility, reasons, documents, apply_method, apply_status, apply_period, days_left, apply_url, ref_url, source_text`다.

- 나이는 `birth_date`가 있으면 그걸로 계산하고, 없으면 `age`를 그대로 쓴다. **회원 프로필에는 생년월일을 받는다.** 나이를 저장해 두면 생일이 지났을 때 틀어져서, "19세 이상" 같은 조건에서 조용히 오판이 난다.
- `income_is_estimated`가 `true`면 판단 근거를 **"추정 연소득 3,600만원 (월 300만원 기준)"** 으로 적는다. 화면에만 '추정' 배지를 달면 상세 화면의 근거에는 따라가지 않아서, 사용자가 확정으로 읽고 신청했다가 떨어질 수 있다.
- `days_left`는 신청 종료일까지 남은 일수다. 상시 모집이거나 종료일이 없으면 `null`, 이미 지났으면 음수다(사흘 전 마감이면 `-3`). 화면의 "마감 D-12" 표시는 이 값으로 그린다.
- `eligibility`는 `eligible`(신청 가능) / `check_needed`(확인 필요) / `ineligible`(불가)다. 불가 정책도 이유(`reasons`)와 함께 응답에 포함하고, 결과 배열의 맨 뒤에 둔다. 화면에서는 추천 목록과 분리해 "조건이 안 맞는 정책"으로 접어서 보여준다.
- `total`은 AI 판단 **전** 후보 수다.
- **이름과 주관 기관이 모두 같은 정책은 하나만 넣는다.** 같은 정책을 번호만 바꿔 다시 등록한 경우가 많아서, 순위가 높은 쪽만 남긴다. 주관 기관이 다르면(시군마다 있는 "청년월세 지원" 등) 다른 정책으로 보고 둘 다 넣는다. `total`도 합친 뒤의 수다.
- 마감 정책(`aplyPrdSeCd=0057003`이거나 신청 종료일이 지난 정책)은 DB 조회 단계에서 제외한다.

#### 응답의 `understood` — AI가 문장에서 읽어낸 조건

```json
"understood": {
  "job_status": "unemployed",
  "education": "university_enrolled",
  "marital_status": null,
  "categories": ["주거"],
  "keywords": ["월세", "주거비"],
  "summary": "졸업 후 구직 중, 알바, 월세 부담"
}
```

화면의 **"AI가 이해한 내 조건"** 칩에 쓴다. `message`를 안 보냈거나 AI가 실패하면 `null`이다.

- **판정에는 쓰지 않는다.** 판정은 사용자가 직접 고르거나 입력한 값으로만 한다. AI 추측이 사용자 선택을 덮어쓰면, 골라 둔 조건이 멋대로 바뀐 것처럼 보인다.
- 그래서 AI가 읽은 값이 입력값과 달라도 서버는 아무것도 바꾸지 않는다. 화면에서 사용자가 칩을 보고 직접 고치게 한다.
- 정해진 값이 아니면 버리고 `null`이나 빈 배열로 준다(enum 3개는 `GET /api/meta`의 값, `categories`는 분야 5개). `keywords`는 공백·중복을 빼고 최대 5개다.
- AI를 한 번 더 부르므로 추천 응답이 그만큼 느려진다. 같은 문장은 AI 쪽에서 캐시한다.
- **로그인한 상태로 요청하면**(`Authorization: Bearer <토큰>`) `keywords`를 `users.ai_keywords`에 저장해 「오늘의 추천」에 쓴다. 토큰이 없거나 만료돼도 에러 없이 저장만 건너뛰고, 응답은 게스트와 똑같다. AI가 단어를 못 뽑으면 예전 단어를 지우지 않는다. 자세한 건 아래 「관심 분야와 AI 키워드는 다르다」를 본다.

### GET /api/regions

```json
{
  "regions": [
    { "code": "11", "name": "서울특별시", "sigungu": [{ "code": "11380", "name": "은평구" }] },
    { "code": "41", "name": "경기도", "sigungu": [{ "code": "41597", "name": "화성시 동탄구", "parent": "41590" }] }
  ]
}
```

- 구가 있는 시(수원시, 화성시 등)는 선택지에서 빼고 구만 넣었다. `parent`는 상위 시 코드다.
- 목록에 없는 `region_code`를 보내면 `INVALID_REQUEST`로 응답한다.

### GET /api/meta

```json
{
  "enums": { "marital_status": ["single", "married"], "job_status": ["..."], "education": ["..."], "categories": ["..."] },
  "policy_count": 3997,
  "category_counts": { "일자리": 812, "주거": 433, "교육": 512, "금융·복지·문화": 701, "참여·기반": 198 },
  "last_synced_at": "2026-12-01T17:09:47.624855"
}
```

- `category_counts`는 홈 화면의 "분야별로 찾기" 건수용이다. 분야를 눌렀을 때 보게 될 목록과 숫자가 맞아야 하므로 `GET /api/policies` 기본값대로 **마감 정책을 뺀 수**다.
- 그래서 `policy_count`(전체)와 `category_counts`의 합은 일치하지 않는다. 한 정책이 분야를 둘 이상 가질 수도 있다.

### GET /api/policies

쿼리: `page`, `size`(최대 100), `category`, `region_code`, `q`(정책명·키워드 검색), `include_closed=true`, `sort`, `days`

| 쿼리 | 값 | 설명 |
|---|---|---|
| `sort` | `updated`(기본) / `registered` / `deadline` | 최근 수정순 / 최근 등록순 / 마감 임박순. `deadline`은 마감일이 없는 상시 모집을 맨 뒤에 둔다 |
| `days` | 1~365 | 최근 N일 안에 **등록된** 정책만. 등록일을 모르는 정책은 새 정책으로 보지 않아 빠진다 |

`days`를 보내지 않으면 기간을 거르지 않는다. **며칠로 볼지는 서버가 정하지 않고 화면이 정한다.**
"새로 올라온 정책" 목록은 `?sort=registered&days=<기간>`, "오늘의 추천"의 마감 임박 목록은 `?sort=deadline&size=5`로 받는다.

목록·상세 응답에는 `operating_org`(운영 기관), `days_left`, `registered_at`(최초 등록일)이 들어 있다.

> `days`와 `sort=registered`는 온통청년의 `frstRegDt`(**최초 등록일**)를 쓴다. `sort=updated`가 쓰는 `lastMdfcnDt`(최종 수정일)는 오타 하나만 고쳐도 올라가서 "새로 올라온 정책"에는 맞지 않는다.
> 실제 데이터로 재 본 건수다. 화면에서 기간을 정할 때 참고한다.
>
> | 기간 | 신청 가능 | 마감 포함 |
> |---|---|---|
> | 7일 | 1건 | 2건 |
> | 14일 | 10건 | 18건 |
> | 30일 | 58건 | 113건 |
> | 90일 | 764건 | 1,304건 |
>
> **`days=7`로 좁히면 1건이라 화면이 비어 보인다.** 제목을 "이번 주"로 쓰려면 기간도 7일이어야 하는데 그러면 거의 안 나오므로, 기간을 넓히고 제목을 "최근 등록된 정책"으로 맞추는 편이 낫다.

### GET /api/policies/<policy_id>

목록 필드에 더해 `documents`(체크리스트), `documents_text`(원문), `apply_method`, `screening_method`, `conditions{min_age, max_age, region_codes, marital, job, education, income_*, extra_qualification, excluded_targets}`, 기관 정보를 돌려준다.

### POST /api/chat

```json
{
  "question": "알바 소득도 포함돼요?",
  "policy_id": "20261123005400214892",
  "region_code": "11380",
  "session_id": 12,
  "history": [{ "role": "user", "content": "..." }, { "role": "assistant", "content": "..." }]
}
```

`session_id`는 선택이다. 이어서 하는 대화면 앞 응답에서 받은 번호를 그대로 돌려보내고, 없으면 새 대화로 저장한다. 응답에도 `session_id`가 같이 나가는데, 저장하지 않은 경우(게스트·미동의)에는 `null`이다. 자세한 것은 아래 「챗봇 대화 기록」 절을 보라.

응답은 `{ "answer": "...", "sources": [{ "policy_id": "...", "text": "참고한 원문", "name": "정책 이름", "url": "공고 링크" }], "conditions": [...], "quick_replies": [...] }` 형식이다. `url`이 없으면 빈 문자열이다. `policy_id`는 선택이고, `history`는 최대 20개까지 받는다. `history`의 `content`는 1000자가 넘으면 앞 1000자만 AI에 넘긴다(에러는 아니다).

정책을 안 고른 상담에서 AI가 정책 찾기와 같은 방식으로 정책을 찾았을 때만 아래 두 칸이 채워진다. 그 외에는 빈 배열이다.

- `conditions`: 찾을 때 실제로 쓴 조건. `[{ "key": "region", "label": "사는 곳", "value": "성남시 분당구" }, { "key": "age", "label": "나이", "value": "23살" }, ...]`. key는 `region, age, job_status, education, marital_status, annual_income, household_size, categories` 중 하나다. 화면에서 칩으로 보여 주고, 칩을 누르면 입력창에 `"{label}은(는) "`을 채워서 사용자가 고쳐 보내게 하면 된다. AI가 그 말을 읽고 다시 찾는다.
- `quick_replies`: 대답 버튼 글 (최대 6개). 예: `["집 없어요", "집 있어요", "더 보여줘"]`. 누르면 그 글을 그대로 질문으로 보내면 된다.

`region_code`도 선택이다. 정책을 안 고른 상담에서 "월세 지원 뭐 있어요?"처럼 **나한테 맞는 정책을 찾는 대화면 쓰지 않는다.** 이때는 대화에서 사용자가 직접 말한 지역만 쓰고, 모르면 되묻는다 (사용자가 말하지 않은 정보로 찾지 않기 위해). 그 밖의 일반 질문(정책 이름을 콕 집어 묻기 등)에서는 주면 **그 지역과 전국 정책을 먼저 찾는다.** 안 주면 전과 똑같이 동작한다.
회원이어도 서버가 프로필에서 꺼내지 않는다. **프론트가 요청에 담아 보낸다.** 그래야 게스트와 회원의 처리 경로가 갈리지 않는다.

## 회원 API

제안서 기능 4번(관심 정책 저장, 마감일 알림)은 "누구의" 관심인지 알아야 만들 수 있어서 로그인을 넣는다.

### 전제

- **추천·상세·챗봇은 로그인 없이 지금 그대로 쓴다.** 기존 요청·응답 형식은 하나도 바뀌지 않는다. 로그인은 "하면 편해지는" 것이지 "해야 쓸 수 있는" 것이 아니다.
- 로그인해서 좋아지는 건 세 가지다. ① 프로필을 저장해 두고 매번 8개 입력하는 걸 생략 ② 관심 정책 저장 ③ 관심 정책의 마감 임박 표시
- 소셜 로그인은 넣지 않는다. 리디렉트 주소가 배포 도메인에 묶여서 4주 일정에 위험하다. 이메일·비밀번호만 받는다.

### 인증 방식

가입·로그인에 성공하면 **JWT 토큰**을 돌려준다. 유효기간은 7일이다.
프론트는 토큰을 `localStorage`에 두고, 로그인이 필요한 요청에 헤더를 붙인다.

```
Authorization: Bearer <token>
```

로그아웃은 프론트에서 토큰을 지우면 끝이라 API가 없다.
에러 코드 `UNAUTHORIZED`(401)와 `EMAIL_TAKEN`(409)이 늘어난다. 위 에러 표에 같이 적어 뒀다.
토큰에 서명할 `JWT_SECRET`은 루트 `.env`에 넣는다. **32자 이상의 무작위 문자열**이어야 한다. HS256은 그보다 짧은 키를 취약하다고 본다.

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

`JWT_SECRET`이 없으면 회원 API만 막히고 추천·상세·챗봇은 그대로 동작한다.

### POST /api/auth/signup

```json
{ "email": "user@example.com", "password": "8자 이상 128자 이하", "nickname": "진서" }
```

응답은 로그인과 같다. 가입하면 바로 로그인된 상태가 되므로 프론트가 로그인 화면으로 다시 보내지 않아도 된다.

- 이메일은 소문자로 맞춰 저장한다. 대소문자만 다른 계정이 따로 생기지 않게 한다. 이미 있으면 `EMAIL_TAKEN`이다.
- **비밀번호에 특수문자나 대문자를 강제하지 않는다.** 그런 규칙은 `Password1!` 같은 뻔한 패턴으로 수렴해서 실제 추측 난이도를 올리지 못한다는 것이 요즘 권고(NIST SP 800-63B)다. 길이가 더 중요하다.
- 대신 **128자 상한**을 둔다. 비밀번호는 해시를 계산하므로, 아주 긴 값을 반복해서 보내면 서버 CPU를 갈아 넣을 수 있다. 로그인도 대조할 때 해시를 계산하므로 같은 상한이 걸린다.

### POST /api/auth/login

```json
{ "email": "user@example.com", "password": "..." }
```

```json
{
  "token": "eyJhbGciOi...",
  "user": { "id": 1, "email": "user@example.com", "nickname": "진서" }
}
```

이메일이 없거나 비밀번호가 틀리면 `UNAUTHORIZED`다. 둘을 구분해서 알려주지 않는다(가입 여부가 새어 나가지 않게).

### GET /api/me

토큰이 필요하다.

```json
{
  "id": 1,
  "email": "user@example.com",
  "nickname": "진서",
  "profile": {
    "birth_date": "1999-05-12",
    "region_code": "11380",
    "region_name": "서울특별시 은평구",
    "marital_status": "single",
    "job_status": "unemployed",
    "education": "university_enrolled",
    "annual_income": null,
    "income_is_estimated": false,
    "household_size": null,
    "categories": ["주거"]
  },
  "ai_keywords": ["월세", "주거비"],
  "ai_keywords_updated_at": "2026-12-02T10:30:00",
  "chat_consent": true,
  "chat_consent_at": "2026-12-11T14:05:00"
}
```

- **`profile`은 `POST /api/recommend` 요청 바디와 같은 모양이다.** 그대로 펼친 뒤 `message`, `page`, `size`만 붙이면 추천 요청이 된다.
- **`ai_keywords`는 `profile` 바깥에 있다.** 사용자가 고친 값이 아니라 AI가 상황 문장에서 뽑은 것이라, 추천 요청 바디에 넣어 보내지 않는다. `profile`은 요청 바디와 1:1로 유지한다.
- 프로필을 한 번도 안 채웠으면 값이 모두 `null`이다(`categories`는 `[]`). `birth_date`가 `null`이면 아직 안 채운 것으로 보면 된다.
- `region_name`은 DB에 저장하지 않고 `region_code`로 서버가 채워서 준다.
- **`chat_consent`도 `profile` 바깥이다.** 대화 내용 저장·활용 동의이고, 세 가지 상태를 나타낸다. 아래 「대화 내용 저장·활용 동의」 절을 보라.

### PATCH /api/me

바꿀 항목만 보낸다. 토큰이 필요하다.

```json
{ "region_code": "11290", "annual_income": 2400 }
```

값 검증 규칙은 추천 요청과 같다(정해진 enum 값만, `region_code`는 `GET /api/regions` 목록에 있는 것만). 응답은 `GET /api/me`와 같다.
`ai_keywords`는 여기서 바꿀 수 없다. 사용자가 고치는 값이 아니라서, 보내도 무시한다.

### DELETE /api/me — 회원 탈퇴

토큰과 **비밀번호**가 필요하다. 토큰만으로 지워지면 잘못 누르거나 토큰이 새어 나갔을 때 되돌릴 수 없어서다.

```json
{ "password": "..." }
```

```json
{ "deleted": true }
```

- 회원 정보, 프로필, 관심 정책, 저장된 오늘의 추천을 **모두 지운다.** 되돌릴 수 없다. 같은 이메일로 다시 가입할 수 있다.
- 지운 뒤 그 회원의 토큰은 모두 401이 된다. 프론트는 성공 응답을 받으면 토큰을 지우고 첫 화면으로 보낸다.
- 비밀번호가 틀리면 **401이 아니라 400 `INVALID_REQUEST`** 다. 프론트는 401을 받으면 로그아웃시키는데, 비밀번호를 잘못 친 것만으로 로그아웃되면 안 되기 때문이다. `message`를 그대로 보여 주면 된다.
- 토큰에는 회원 번호와 함께 계정 확인 값(`acc`)이 들어 있다. 회원 번호, 이메일, 비밀번호 해시로 만든 HMAC이다. 탈퇴한 회원 번호를 DB가 다음 가입자에게 다시 줄 수 있어서(SQLite는 마지막 번호를 재사용한다), 회원 번호만 보면 탈퇴한 사람의 옛 토큰이 새 계정으로 통하기 때문이다. 비밀번호 해시는 가입할 때마다 달라지므로 **같은 이메일로 다시 가입해도** 옛 토큰은 401이고, 비밀번호를 바꾸면 그 전 토큰도 모두 끊긴다.

### 관심 분야(`categories`)와 AI 키워드(`ai_keywords`)는 다르다

이름이 비슷해서 헷갈리기 쉬운데 출처가 다르고, **서로 덮어쓰지 않는다.**

| | 출처 | 언제 바뀌나 | 쓰는 곳 |
|---|---|---|---|
| `categories` | 사용자가 화면에서 직접 선택 | 사용자가 바꿀 때만 | 추천 요청의 분야 필터 |
| `ai_keywords` | AI가 상황 문장에서 추출 (`ai.understand_message`의 `keywords`) | 로그인한 상태로 추천 요청을 보낼 때마다 | 「오늘의 추천」 정렬과 추천 사유 문구 (`GET /api/me/today`) |

사용자가 "주거"만 골라 뒀는데 "취업 준비 중이에요"라고 한 번 썼다고 `categories`를 `["일자리"]`로 바꿔 버리면, 다음에 들어왔을 때 자기가 고른 값이 멋대로 바뀌어 있게 된다. 그래서 칸을 나눴다.

- 저장하는 건 `keywords`뿐이다. `understand_message`가 같이 돌려주는 `job_status`·`education`·`marital_status`는 **저장하지 않는다.** 사용자가 직접 고른 프로필 값을 AI 추측으로 덮어쓰게 되기 때문이다.
- 상황 문장(`message`) 원문도 저장하지 않는다. `keywords`는 정책 용어로 바꾼 짧은 단어 2~5개뿐이고, 프롬프트에 개인 식별 정보를 넣지 말라는 규칙이 있어서 원문보다 안전하다.
- `ai_keywords_updated_at`이 필요한 이유는, 한 달 전에 뽑은 키워드로 "최근 '월세' 질문 기준 추천"이라고 쓰면 안 되기 때문이다. 오늘의 추천은 **14일** 안에 저장된 것만 쓴다.
- **비회원은 저장하지 않는다.** 추천 요청마다 문장을 같이 보내므로 저장할 필요가 없다.
- **동의한 회원에게만 저장한다.** 아래 `chat_consent`를 보라.

### 대화 내용 저장·활용 동의 (`chat_consent`)

멘토링에서 "대화 기반 추천은 동의를 받고 해야 한다"는 지적이 나와서 넣었다. `GET /api/me` 응답의
`profile` **바깥에** 두 칸으로 나간다. 추천 요청 바디에 넣어 보내는 값이 아니기 때문이다.

| `chat_consent` | `chat_consent_at` | 뜻 | 화면 |
|---|---|---|---|
| `false` | `null` | 아직 물어본 적 없음 | 동의를 묻는다 |
| `false` | 시각 | 거절했음 | **다시 묻지 않는다** |
| `true` | 시각 | 동의했음 | 저장·활용한다 |

`false` 하나로는 "거절했다"와 "아직 안 물어봤다"를 구분할 수 없어서 시각을 같이 둔다. 구분이 없으면
거절한 사람에게 동의 팝업을 계속 띄우게 된다.

**경계선: 그 자리에서 쓰고 버리면 동의가 필요 없고, 남겨 두면 동의가 필요하다.**

| | 동의 없이도 | 동의해야 |
|---|---|---|
| 챗봇 대화 (`POST /api/chat`) | O | |
| 그 대화 안에서 바로 추천 (`conditions`·`quick_replies`) | O | |
| **대화 내용을 저장** (화면 왼쪽 기록 목록) | | O |
| 추천 요청의 상황 문장에서 뽑은 단어를 `ai_keywords`에 저장 | | O |
| **대화에서 뽑은 단어**를 `ai_keywords`에 저장 | | O |
| 저장해 둔 단어로 다음에 맞춤 추천 (`GET /api/me/today`) | | O |

사용자가 방금 입력한 말을 그 요청 안에서 처리하는 것은 추천 입력 폼과 다르지 않다. 게스트도 똑같이
받으므로 로그인 여부로 기능이 갈리지도 않는다.

바꾸는 법은 `PATCH /api/me`에 `{"chat_consent": true}`다. 전용 엔드포인트를 따로 두지 않았다.

- **시각은 서버가 찍는다.** 클라이언트가 `chat_consent_at`을 보내도 무시한다. 동의 기록은 나중에
  "언제 동의받았는지"를 따질 근거라서 고쳐 쓸 수 있으면 안 된다.
- **같은 답을 다시 보내면 시각이 밀리지 않는다.** 프로필을 저장할 때마다 동의 값을 함께 보내도
  "마지막으로 답한 시각"이 유지된다.
- **철회하면 모아 둔 것을 지운다.** `ai_keywords`와 `ai_keywords_updated_at`을 비우고, 저장해 둔
  대화도 모두 지운다. 남겨 두면 철회한 뒤에도 추천에 쓰이고, 동의 없이 남은 기록이 된다. 「오늘의 추천」 캐시는 `input_hash`에 키워드가 들어가서 저절로
  다시 계산된다.
- 동의는 프로필 값이 아니라서 `profile_updated_at`을 건드리지 않는다.

### 챗봇 대화 기록 (`GET·DELETE /api/me/chats`)

화면 왼쪽 목록에서 지난 대화를 골라 이어 보기 위한 것이다. **동의(`chat_consent`)한 회원의 대화만 쌓인다.** 게스트와 미동의 회원은 저장하지 않고, 그 상태로도 챗봇은 그대로 동작한다.

저장은 덤이라서, 저장에 실패해도 챗봇 답변은 그대로 나간다.

**저장하기 전에 전화번호·이메일·주민번호를 가린다**(`ai.mask_personal_info`). Gemini로 보낼 때만 가리고 저장할 때 안 가리면, 외부로는 안 나가도 우리 DB에 평문으로 남는다. 목록 제목도 가린 글에서 만든다. 지역·나이·금액은 정책을 찾는 데 필요해서 가리지 않는다.

#### `GET /api/me/chats` — 목록

```json
{
  "total": 2,
  "results": [
    { "session_id": 12, "title": "월세가 너무 부담돼요", "message_count": 6,
      "created_at": "2026-12-11T18:40:00", "updated_at": "2026-12-11T18:52:00" }
  ]
}
```

`updated_at` 내림차순(최근 대화 먼저)이다. `title`은 첫 질문 앞 100자를 잘라서 쓴다. 한 회원이 가질 수 있는 대화는 **30개**까지고, 넘으면 오래된 것부터 지운다.

#### `GET /api/me/chats/<session_id>` — 한 대화 열기

```json
{
  "session_id": 12,
  "title": "월세가 너무 부담돼요",
  "messages": [{ "role": "user", "content": "...", "created_at": "..." }]
}
```

`messages`는 **오래된 것부터**이고 최근 20개까지다. `role`·`content`만 뽑으면 `POST /api/chat`의 `history`와 같은 모양이라, 변환 없이 그대로 다시 보낼 수 있다.

#### `DELETE /api/me/chats/<session_id>` — 한 대화 지우기

`{ "deleted": true }`를 준다.

- **남의 대화 번호를 넣으면 404다.** 403이 아닌 이유는, 403을 주면 "그 번호의 대화가 있긴 하다"는 사실이 새기 때문이다. 남의 번호를 `POST /api/chat`에 넣어도 그 대화에 끼어들 수 없다.
- **동의를 철회하면 쌓였던 대화도 함께 지운다.** 동의 없이 남은 기록이 있으면 철회한 의미가 없다.
- 탈퇴하면 대화와 그 안의 말까지 지운다.

### 대화에서 뽑는 관심 단어

`ai_keywords`를 모으는 자리가 하나 늘었다. 원래는 추천 요청의 상황 문장(`understand_message`)뿐이었는데, 챗봇 대화에서도 뽑는다(`ai.keywords_from_chat`). 둘 다 같은 칸에 저장되고 「오늘의 추천」 정렬에 쓰인다.

**사용자 말이 3개 쌓일 때마다 한 번만 뽑는다.** 대화가 언제 끝나는지 알 수 없어서 정한 기준이다. 말할 때마다 뽑으면 그만큼 AI 호출이 늘어 챗봇 응답이 느려지고 요금도 더 나간다.

- 동의하지 않았으면 뽑지 않는다.
- 못 뽑았으면(빈 결과·AI 실패) 예전 단어를 지우지 않는다.

### GET /api/me/favorites

토큰이 필요하다. 쿼리는 `page`, `size`(최대 100)로 `GET /api/policies`와 같다.

```json
{
  "total": 2,
  "page": 1,
  "size": 10,
  "results": [
    {
      "policy_id": "20261123005400214892",
      "name": "청년월세 한시 특별지원",
      "category": "주거",
      "sub_category": "전월세 및 주거급여 지원",
      "summary": "...",
      "support": "월 20만원 지원",
      "apply_status": "open",
      "apply_period": "2026-02-01 ~ 2026-12-31",
      "apply_url": "https://...",
      "ref_url": "https://...",
      "days_left": 12,
      "favorited_at": "2026-12-01T18:00:00"
    }
  ]
}
```

- 정책 쪽 10개 필드는 `GET /api/policies` 목록과 **완전히 같다.** 거기에 `days_left`와 `favorited_at`만 더 붙는다. 목록 카드 컴포넌트를 그대로 재사용할 수 있다.
- `days_left`는 신청 종료일까지 남은 일수다. **마감 임박 표시는 이 값으로 그린다.**
  - 상시 모집이거나 종료일이 없으면 `null`
  - 이미 마감됐으면 음수다. 사흘 전에 끝났으면 `-3`
- 마감이 지난 정책도 목록에서 빼지 않는다. 저장해 둔 게 조용히 사라지면 혼란스럽기 때문이고, 이때 `apply_status`가 `closed`로 온다.

### PUT·DELETE /api/me/favorites/\<policy_id\>

토큰이 필요하다. 본문은 없다.

```json
{ "policy_id": "20261123005400214892", "favorited": true }
```

`DELETE`면 `favorited`가 `false`다. 둘 다 여러 번 호출해도 결과가 같아서, 이미 저장된 걸 또 `PUT`해도 에러가 아니다. 없는 `policy_id`면 `NOT_FOUND`다.

### GET /api/me/today

토큰이 필요하다. 홈 화면의 "오늘의 추천 정책"과 "나에게 맞는 새 정책"에 쓴다. 페이지로 띄울지 모달이나 홈 한 칸으로 넣을지는 화면이 정한다.

```json
{
  "status": "ok",
  "message": "",
  "date": "2026-12-03",
  "basis": {
    "type": "keywords",
    "keywords": ["월세", "주거비"],
    "keywords_updated_at": "2026-12-03T10:30:00",
    "text": "최근 관심 '월세·주거비' 기준"
  },
  "picks": [ { "policy_id": "...", "name": "...", "eligibility": "eligible", "reasons": [], "days_left": 12, "...": "POST /api/recommend의 results[]와 같은 모양" } ],
  "new_for_me": { "days": 30, "total": 2, "results": [ { "...": "GET /api/policies 목록과 같은 모양" } ] },
  "cached": false
}
```

만드는 방법은 `POST /api/recommend`와 같다. 새 AI 기능은 없다.

1. 저장된 프로필로 자격이 되는 정책만 남긴다 (규칙 판정)
2. 최근 14일 안에 저장된 `ai_keywords`를 상황 문장 자리에 넣어 정렬한다 (`ai.rank_policies`). 없으면 마감 임박 순이다
3. 상위 10개를 AI로 판단하고(`ai.judge_policies`), 불가를 뺀 앞 5개가 `picks`다
4. `new_for_me`는 1번을 통과한 정책 중 최근 30일 안에 **최초 등록**된 것이다 (`GET /api/policies?days=30`과 같은 기준). AI 판단은 하지 않는다

- `basis.text`는 추천 이유 문구로 섹션 제목 옆에 그대로 쓴다. 관심 단어가 없거나 14일보다 오래됐으면 `type`이 `profile`이고 `"내 조건 기준"`이다.
- `status`가 `profile_needed`면 프로필에 생년월일이 없는 것이다. `message`를 보여 주고 프로필 입력으로 보낸다. 이때 `picks`는 빈 배열이다.
- 결과는 **회원마다 하루 동안 저장해 두고**(`daily_recommendations` 테이블) 같은 날 다시 부르면 바로 준다(`cached: true`). 날짜가 바뀌거나, 프로필·관심 단어가 바뀌거나, 정책을 새로 받으면(`sync-policies`) 다시 계산한다. AI가 실패해서 규칙 기반 결과로 대신한 경우는 저장하지 않는다.
- 비회원에게는 이 API 대신 `GET /api/policies?sort=registered&days=30`, `?sort=deadline&size=5`를 보여 준다.

### 프론트에서 알아야 할 것

1. **하트 채우기** — 로그인하면 `GET /api/me/favorites`를 한 번 불러 `policy_id` 집합을 만들어 두고 화면에서 대조한다. 추천·목록 응답에는 저장 여부를 넣지 않는다. 게스트와 회원이 같은 응답을 받아야 경로가 갈리지 않기 때문이다.
2. **입력 폼 미리 채우기** — 로그인 상태면 `GET /api/me`의 `profile`로 추천 입력 폼을 채워 준다. 이게 로그인의 가장 큰 효용이다.
3. **401 처리** — 토큰을 지우고 로그인 화면으로 보낸다. 7일이 지나면 그렇게 된다.

### 넣지 않기로 한 것

- **마감일 알림의 이메일·푸시 발송** (2026-12-11 결정). 제안서 기능 4번의 "마감일 알림"은 응답의 `days_left`로 화면에 남은 일수를 보여 주는 데까지만 한다. 실제로 발송하려면 SMTP 계정과 스케줄러, 24시간 떠 있는 프로세스가 필요한데 4주차 배포와 겹쳐서 위험하다.
- 비밀번호 재설정과 이메일 인증.

## 데이터 메모 (온통청년 실제 데이터 확인 결과)

- `zipCd`에는 시군구 코드가 1개에서 최대 256개까지 들어 있어서 `policy_regions` 테이블로 분리했다. 전체 약 21만 행이다.
- 정책이 상위 시(예: 화성시 41590)나 시도 전체(예: 대전 30000)로 등록된 경우가 있어서, 지역으로 찾을 때는 선택한 시군구와 상위 시, 시도 코드를 같이 찾는다. 화성시 동탄구는 정확히 일치하는 정책만 찾으면 471건이고, 상위 시까지 포함하면 816건이다.
- 2026년 행정구역 개편(전남광주통합특별시, 인천 제물포·영종·서해·검단구, 화성시 4개 구)이 코드에 반영돼 있다. 개편 전 인천 코드(28110, 28140, 28260)로만 등록된 정책 5건은 지역 검색에 잡히지 않는다.
- `lclsfNm`은 옛 분류명(복지문화, 참여권리, 교육)과 새 분류명이 섞여 있고, 가운뎃점도 `･`(U+FF65)라서 5개 분류로 통일했다.
- `sprtTrgtAgeLmtYn`은 값의 의미가 일관되지 않아서 무시하고, 최소·최대 나이 숫자만 사용한다. 0은 제한 없음으로 본다.
- 제출 서류는 약 70%가 비어 있거나 "공고문 참조" 같은 문구다. 이런 경우 `documents: []`로 보낸다.
- `plcyMajorCd`(전공)는 **3,997건 중 3,814건(95%)이 같은 값**이라, 전공으로 걸러도 빠지는 정책이 거의 없다. 와이어프레임의 "선택 조건 더 입력하기"에 전공이 있지만 추천 요청에는 넣지 않았다. 나머지 코드도 24~91건씩이라 의미 있는 차이를 만들지 못한다.
