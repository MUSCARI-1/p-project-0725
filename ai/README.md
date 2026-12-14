# AI 모듈 (LangChain + Chroma + Gemini)

백엔드(Flask)는 이 패키지를 `import ai`로 불러서 아래 함수 6개만 호출한다.
루트 `.env`에 `GEMINI_API_KEY`가 있으면 실제 구현([service.py](service.py))을, 없으면 가짜 구현([stub.py](stub.py))을 쓴다. 그래서 키가 없는 팀원도 백엔드·프론트를 그대로 돌릴 수 있다.

## 실행 방법 (AI 담당)

1. 백엔드와 같은 가상환경에서 설치한다.
   ```bash
   pip install -r ai/requirements.txt
   ```
2. 루트 `.env`에 Gemini 키를 넣는다. 모델 이름은 필요하면 바꾼다.
   ```
   GEMINI_API_KEY=...
   # 아래는 선택. 적지 않으면 괄호 안 기본값을 쓴다.
   # GEMINI_MODEL=gemini-3.5-flash-lite       (테스트 결과 flash보다 빠르고 품질도 비슷함)
   # GEMINI_FALLBACK_MODELS=gemini-3.5-flash  (기본 모델 실패 시 대체, 쉼표로 여러 개)
   # GEMINI_THINKING_LEVEL=low                 (low=빠름, high=신중하지만 느림)
   # GEMINI_TIMEOUT=20                         (이 초를 넘으면 대체 모델로 넘어감)
   # JUDGE_BATCH_SIZE=2                        (자격 판단 때 한 번에 묶어 보낼 정책 수)
   # EMBED_MODEL=models/gemini-embedding-001
   ```
3. 백엔드를 한 번 실행해서 `backend/local.db`가 있는 상태에서 벡터 DB를 만든다. 끊겨도 다시 실행하면 이어서 한다.
   ```bash
   python -m ai.build_index --limit 50   # 테스트
   python -m ai.build_index              # 전체
   ```
4. 백엔드 없이 함수만 확인: `python -m ai.try_it` / 이번 주 추천 정책 시연: `python -m ai.try_today`
5. 정확도 측정. AI 답은 실행마다 달라서 2번 이상 돌려 보고 판단한다.
   ```bash
   python -m ai.eval.run            # 자격 판단·조건 뽑기·정렬
   python -m ai.eval.run --runs 3   # 3번 반복: 회차마다 캐시를 비우고 평균·최저·최고 표시
   python -m ai.eval.chat_eval      # 챗봇
   ```

## 파일 구성

| 파일 | 역할 |
|---|---|
| service.py | 백엔드가 부르는 함수 5개 (정렬, 판단, 챗봇, 조건 뽑기, 챗봇 관심 단어) |
| usage.py | AI 호출마다 시간·토큰 기록 (`ai/logs/calls.jsonl`, git 제외) |
| try_today.py | 이번 주 추천 정책 시연 (백엔드 DB·함수를 읽기만 함) |
| vector_store.py / build_index.py | 정책 임베딩 → Chroma 저장, 의미 순 정렬 |
| judge.py | 글로 된 조건(추가 자격·소득·참여 제한) 판단, 제출 서류 정리 |
| chat.py | 정책 원문 기반 챗봇 (애매한 질문은 되묻기, 근거에 정책 이름·링크) |
| understand.py | 상황 문장에서 학력·취업·결혼·관심 분야·핵심 단어 뽑기 (`understand_message`, 응답의 `understood`용) |
| eval/ | 페르소나 테스트: `python -m ai.eval.run` → 판단·조건 뽑기·정렬 정확도, `python -m ai.eval.chat_eval` → 챗봇 정확도를 `eval/results/`에 저장 |
| texts.py / profile.py | 프롬프트용 문장 만들기 |
| settings.py / llm.py | 설정, Gemini 모델 |

`judge_policies`는 백엔드 `rule_checks`(나이·지역·결혼·취업·학력·소득 코드) 결과를 그대로 믿고, AI가 판단한 글 조건을 합친 뒤 eligibility를 다시 계산한다.

AI 함수에서 예외가 나도 백엔드가 규칙 기반 결과로 대신 응답하기 때문에 서비스는 멈추지 않는다 (`backend/app/services/ai_adapter.py`).

## 1. `rank_policies(profile, candidate_ids) -> list[str]`

DB 필터와 규칙 체크를 통과한 후보 `policy_id` 목록을 사용자 상황(`profile["message"]`)과 의미가 비슷한 순서로 정렬해서 돌려준다.
후보는 수백 개일 수 있다. 목록에 없는 id는 무시하고, 빠뜨린 id는 뒤에 붙인다.

## 2. `judge_policies(profile, policies) -> list[dict]`

현재 페이지 정책만 **최대 10개씩** 들어온다.

`profile` 예시:
```python
{"birth_date": "1999-05-12", "age": 27, "region_code": "11380", "region_name": "서울특별시 은평구",
 "marital_status": "single", "job_status": "unemployed", "education": "university_enrolled",
 "annual_income": None, "household_size": None, "categories": ["주거"], "message": "...", "page": 1, "size": 10}
```

`policies[i]` 예시. 백엔드가 코드값으로 미리 판단한 `rule_checks`가 같이 들어간다.
```python
{"policy_id": "...", "name": "...", "category": "주거", "sub_category": "...", "summary": "...", "support": "...",
 "min_age": 19, "max_age": 39, "income_text": "청년 5천만원 이하", "extra_qualification": "...",
 "excluded_targets": "...", "documents_text": "원문", "documents": ["백엔드가 단순 분리한 목록"],
 "apply_method": "...", "screening_method": "...", "etc": "...", "ref_url": "...",
 "rule_checks": [{"condition": "나이", "result": "met", "detail": "만 27세, 대상 19세~39세"}, ...]}
```

반환값 (정책마다 1개):
```python
{"policy_id": "...", "eligibility": "eligible" | "check_needed" | "ineligible",
 "reasons": [{"condition": "소득", "result": "met" | "unmet" | "unknown", "detail": "..."}],
 "documents": ["신청서", "주민등록등본"],   # '공고문 참조'만 있으면 []
 "source_text": "판단에 사용한 원문"}
```

## 3. `answer_question(question, policy, history, region_code=None) -> dict`

`policy`는 위 `policies[i]`와 같은 형식이고(`rule_checks` 제외), 정책을 고르지 않았으면 `None`이 들어온다.

`history`는 이전 대화 목록이다(오래된 것 → 최근). 백엔드가 최대 20개까지 받는다.
```python
[{"role": "user", "content": "곡성군 월세 지원 알려줘"}, {"role": "assistant", "content": "..."}]   # role은 "user" 또는 "assistant"
```

정책을 고르지 않았으면 챗봇이 직접 정책을 찾는다 ([chat.py](chat.py)의 `_find`).
- 질문만으로 3개를 찾고, `history`에서 사용자가 최근에 한 말 2개를 질문 앞에 붙여 3개를 더 찾는다. 질문만으로는 주제를 바꾼 질문("그건 됐고, 학원비 지원 있어?")을, 이전 말을 붙이면 이어서 묻는 질문("그거 소득 기준은?")을 찾기 위해서다.
- 두 결과를 1등끼리, 2등끼리 번갈아 섞고, 겹치는 정책을 뺀 뒤 **최대 4개**를 근거 후보로 쓴다.
- `history`에 사용자 말이 없으면 질문만으로 찾은 3개를 쓴다.

`region_code`(선택)는 사용자 시·군·구 코드다. 추천 요청과 같은 5자리 숫자 문자열이다(예: `"11380"` 은평구).
- 정책을 고르지 않았을 때(`policy`가 `None`)만 쓴다. 검색마다 후보를 30개씩 넉넉히 찾는다.
- `policy_regions` 표에서 그 지역 정책과 상위 지역 정책을 앞에 두고, 다른 지역 정책은 뒤로 보낸 뒤 최대 4개를 쓴다. 상위 지역은 시·도 전체(`11000`)와 상위 시(예: 장안구 `41111` → 수원시 `41110`)다.
  - 규칙은 백엔드 `regions.match_codes`와 같다. 상위 시 정보는 `backend/app/data/regions.json`을 읽는다.
- DB에는 "전국" 코드가 따로 없다. 전국 정책은 시·군·구 코드 약 250개가 모두 붙어 있어서 구 코드만으로 함께 잡힌다.
- 내 지역 정책이 4개보다 적으면 다른 지역 정책이 남은 자리를 채운다.
- 없거나 5자리 숫자가 아니면 지역 없이 예전과 똑같이 동작한다. 인자 3개로 부르는 기존 호출도 그대로 된다.
- **백엔드는 `/api/chat`에서 사용자 지역을 받아 넘기면 된다(백엔드 작업 필요).** 지금 백엔드는 인자 3개로 부르므로 지역이 쓰이지 않는다.

```python
{"answer": "...", "sources": [{"policy_id": "...", "text": "참고한 원문", "name": "정책 이름", "url": "공고 링크 (없으면 \"\")"}]}
```

Gemini 호출이 실패하면 `{"answer": "지금은 답변을 만들 수 없어요. 잠시 후 다시 질문해 주세요.", "sources": []}`를 돌려준다.

## 4. `understand_message(message) -> dict`

사용자가 쓴 상황 문장(앞 1000자까지)에서 조건을 뽑는다. 화면의 "이렇게 이해했어요"(응답의 `understood`)에 쓴다.

```python
ai.understand_message("휴학 중이고 알바하는데 월세가 부담돼요")
# 실제 실행 예시 (AI 답이라 실행마다 조금 다를 수 있다)
{"job_status": "etc", "education": "university_enrolled", "marital_status": None,
 "categories": ["주거"], "keywords": ["월세", "주거비"], "summary": "휴학 중인 대학생, 알바, 월세 부담"}
```

| 칸 | 값 | 모를 때 |
|---|---|---|
| `job_status` | `employed`(재직), `unemployed`(미취업·구직), `self_employed`(자영업), `startup`((예비)창업), `etc`(아르바이트 등 기타) | `None` |
| `education` | `high_school`(고졸), `university_enrolled`(대학 재학·휴학), `university_graduated`(대학 졸업), `etc`(기타) | `None` |
| `marital_status` | `single`(미혼, 결혼 예정 포함), `married`(기혼) | `None` |
| `categories` | `일자리`, `주거`, `교육`, `금융·복지·문화`, `참여·기반` 중 여러 개 | `[]` |
| `keywords` | 정책 용어로 바꾼 핵심 단어, 최대 5개 (예: 집세→월세) | `[]` |
| `summary` | 상황 요약 한 줄 (20자 안팎, 화면 표시용) | `""` |

- `None`은 JSON에서 `null`이 된다. `job_status`, `education`, `marital_status`의 값은 백엔드 `profile`에서 쓰는 값과 같다.
- 문장에 분명히 적힌 것만 채우고, 애매하면 비우도록 AI에게 지시한다. 예를 들어 "요즘 쉬고 있어요"는 `job_status`와 `education`이 모두 `None`이어야 한다.
- 대학이나 고등학교를 나타내는 단어가 문장에 없으면 AI가 채운 대학·고졸 학력은 코드가 지운다.
- **빈 dict `{}`가 올 수 있다.** 문장이 비었거나, Gemini 호출이 실패했거나, `GEMINI_API_KEY`가 없을 때다. 칸은 `.get()`으로 읽고, `{}`면 "이렇게 이해했어요"를 보여 주지 않는다.

### 백엔드에서 쓰는 법

1. **체크박스 값이 우선이다.** 사용자가 고른 값은 덮어쓰지 않고 빈 칸만 채운다.
2. **사용자가 확인하기 전 값은 자격 판단에 넣지 않는다.** 확인 전에는 화면 표시에만 쓴다. `rule_checks`와 `judge_policies`에 쓰는 `profile`에는 사용자가 확인한 값만 넣는다.
3. **`keywords`는 회원 정보에 저장해서 이번 주 추천 정책 정렬(`rank_policies`)에 쓴다.** `rank_policies`는 `profile["message"]`만 읽고 `profile["keywords"]`는 읽지 않는다. 그래서 저장한 단어를 `message`에 넣어 부른다.

```python
# 1. 화면에 보여 줄 값: 체크박스가 비어 있는 칸만 채운 제안
understood = ai.understand_message(profile["message"])
suggested = {}
for key in ("job_status", "education", "marital_status", "categories"):
    if not profile.get(key) and understood.get(key):
        suggested[key] = understood[key]

# 2. 사용자가 화면에서 확인한 값(confirmed)만 profile에 넣은 뒤 자격 판단
profile.update(confirmed)

# 3. 이번 주 추천 정책: 회원 정보에 저장해 둔 keywords로 정렬
ranked = ai.rank_policies({"message": " ".join(member_keywords)}, candidate_ids)
```

`confirmed`와 `member_keywords`는 설명용 이름이다. 저장한 단어가 없어 `message`가 비면 `rank_policies`는 `candidate_ids`를 받은 순서 그대로 돌려준다.

## 5. `keywords_from_chat(messages) -> list[str]`

사용자가 챗봇에 한 말(`history`에서 `role`이 `user`인 `content`, 오래된 것 → 최근 순서)을 받아 관심 단어를 돌려준다.

```python
ai.keywords_from_chat(["월세가 너무 부담돼요", "보증금 대출도 있나요?", "은평구 살아요"])
# 실제 실행 예시: ["보증금", "대출", "월세"]
```

- 최근 말부터 이어 붙여(1000자까지) `understand_message`로 단어를 뽑는다. AI 호출은 1번이다.
- "지원", "정책", "혜택", "청년"처럼 거의 모든 정책에 붙는 넓은 단어는 뺀다. 이런 단어는 정렬을 흐린다(eval K09: "생활비 지원" 80% → "생활비" 100%).
- 최대 5개다. 말이 없거나, 실패하거나, `GEMINI_API_KEY`가 없으면 `[]`를 돌려준다.
- 돌려주는 값은 단어 목록이라 `users.ai_keywords`(JSON)에 그대로 저장할 수 있다.

## 6. `mask_personal_info(text) -> str`

글 속 전화번호·이메일·주민번호를 `[전화번호]`, `[이메일]`, `[주민번호]`로 바꾼 글을 돌려준다. Gemini 키가 없어도 동작한다.

```python
ai.mask_personal_info("연락처는 010-1234-5678이에요")  # → "연락처는 [전화번호]이에요"
```

- AI 함수들은 Gemini로 보내기 전에 이미 이 함수로 가린다. 백엔드는 **대화를 DB에 저장하기 전에** 쓰면 된다.
- 이름·주소는 가리지 않는다.

## 이번 주 추천 정책 흐름

1. 단어를 뽑는다. 추천 요청의 상황 문장에서는 `understand_message(message)["keywords"]`, 챗봇 대화에서는 `keywords_from_chat(사용자 말 목록)`을 쓴다.
2. 뽑은 단어를 `users.ai_keywords`에 저장한다. 실패해도 `[]`가 오므로, 빈 목록일 때는 이전 값을 덮어쓰지 않는 것을 권한다.
3. 이번 주 추천 정책 때 저장한 단어를 공백으로 이어 `message`에 넣고 `/api/recommend`를 부른다. 예: `{"birth_date": ..., "region_code": ..., "message": "보증금 대출 월세"}`.
   - 단어만으로 정렬해도 문장으로 정렬할 때와 점수가 비슷했다(eval: 문장 R 93%, 단어 K 96%).

**이번 주 새 정책:** `policies.first_registered_at`(최초 등록일, 온통청년 `frstRegDt`를 백엔드가 저장한 칸)으로 오늘 포함 최근 7일 안에 등록된 정책을 고른다. 그중 사용자 후보(나이·지역·마감 통과)에 드는 정책이 5개보다 적으면 14일, 그래도 적으면 30일로 넓히고, 30일에도 적으면 있는 만큼만 보여 준다. 백엔드 `/api/policies?days=7&sort=registered`도 같은 칸을 쓴다. 데이터를 오래 받지 않으면 새 정책이 거의 없을 수 있다.

## 참고

- Gemini 키는 루트 `.env`의 `GEMINI_API_KEY`를 사용한다.
- 벡터 DB 파일(`chroma_db/`)은 `.gitignore`에 들어 있다.
- Python 3.11 이상이 필요하다 (SQLAlchemy 2.1, LangChain 1.x 기준).
- 정책 원문은 DB `policies` 테이블에 있다 (개발 중에는 `backend/local.db`, SQLite). 원본 응답 전체는 `raw` 컬럼(JSON)에 있다.
