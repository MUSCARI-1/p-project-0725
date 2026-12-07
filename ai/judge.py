from __future__ import annotations  # 타입 표시를 최신 문법으로 쓰기 위한 코드입니다

import hashlib  # 캐시 열쇠(같은 질문인지 구분하는 지문)를 만들기 위한 모듈입니다
import logging  # 실패 이유를 화면(로그)에 남기기 위한 모듈입니다
import re  # 조건 단어를 찾기 위한 정규식 모듈입니다
import sqlite3  # 판단 결과를 파일에 저장하기 위한 모듈입니다 (서버를 꺼도 남게)
import threading  # 여러 요청이 동시에 캐시를 건드려도 안전하게 하기 위한 모듈입니다
import time  # 캐시 유효 시간을 재기 위한 모듈입니다
from collections import OrderedDict  # 오래된 캐시부터 지우기 위해 순서를 기억하는 dict입니다
from concurrent.futures import ThreadPoolExecutor  # 여러 정책을 동시에 판단하기 위한 도구입니다
from contextlib import closing  # 파일 연결을 다 쓰면 꼭 닫기 위한 도구입니다
from pathlib import Path  # 파일 경로를 다루기 위한 모듈입니다
from typing import Literal  # 정해진 값만 허용하는 타입을 만들기 위한 도구입니다

from pydantic import BaseModel, Field  # Gemini 답을 정해진 JSON 모양으로 받기 위한 도구입니다

from . import settings  # 묶음 크기 같은 설정값을 가져옵니다
from .documents import get_documents  # 미리 정리해 둔 제출 서류 목록을 읽는 함수를 가져옵니다
from .llm import structured  # 대체 모델까지 포함한 Gemini 실행기를 만드는 함수를 가져옵니다
from .profile import describe  # 사용자 조건을 문장으로 바꾸는 함수를 가져옵니다
from .texts import clean, judge_text  # 빈 글 정리 함수, 판단용 정책 본문 만드는 함수를 가져옵니다

log = logging.getLogger(__name__)  # 이 파일에서 쓸 로그 기록기입니다

Result = Literal["met", "unmet", "unknown"]  # 조건 판단 결과는 이 세 가지만 허용합니다


class Reason(BaseModel):  # 조건 하나에 대한 판단 결과의 모양입니다
    condition: str = Field(description="조건 이름. 예: 추가 자격, 소득, 참여 제한, 거주 기간")  # 조건 이름
    result: Result = Field(description="met=충족, unmet=불충족, unknown=사용자 정보로 알 수 없음")  # 판단 결과
    detail: str = Field(description="판단 근거를 한 문장으로. 사용자에게 그대로 보여준다")  # 판단 이유


class Judgment(BaseModel):  # 정책 하나에 대한 Gemini 답의 모양입니다
    policy_id: str  # 정책 번호
    reasons: list[Reason] = Field(description="글로 적힌 조건에 대한 판단만. 조건이 없으면 빈 목록")  # 조건별 판단 목록
    documents: list[str] = Field(description="제출 서류를 하나씩 나눈 목록. 공고문 참조뿐이면 빈 목록")  # 제출 서류 목록
    source_text: str = Field(description="판단에 가장 중요했던 공고문 원문 일부(200자 이내, 원문 그대로)")  # 근거 원문


class Batch(BaseModel):  # 정책 여러 개(한 페이지)에 대한 Gemini 답 전체의 모양입니다
    results: list[Judgment]  # 정책별 판단 목록


class JudgmentLite(BaseModel):  # 서류가 미리 정리된 정책용: documents 없이 판단만 받는 모양입니다 (출력 토큰 절약)
    policy_id: str  # 정책 번호
    reasons: list[Reason] = Field(description="글로 적힌 조건에 대한 판단만. 조건이 없으면 빈 목록")  # 조건별 판단 목록
    source_text: str = Field(description="판단에 가장 중요했던 공고문 원문 일부(200자 이내, 원문 그대로)")  # 근거 원문


class BatchLite(BaseModel):  # 묶음 안 정책의 서류가 모두 미리 정리돼 있을 때 쓰는 답 전체의 모양입니다
    results: list[JudgmentLite]  # 정책별 판단 목록


SYSTEM = """너는 청년정책 신청 자격을 판단하는 도우미다.
규칙:
1. 정책 원문에 적힌 내용만 근거로 판단한다. 원문에 없는 조건을 지어내지 않는다.
2. '이미 판단된 조건'(나이, 지역, 결혼, 취업, 학력 등)은 다시 판단하지 않는다.
3. 원문의 '추가 신청 자격', '소득 조건', '참여 제한 대상'에 실제 조건이 있을 때만 reasons에 넣는다.
4. 사용자 정보가 없어서 확인할 수 없으면 반드시 unknown으로 한다. 추측해서 met이나 unmet으로 하지 않는다.
5. 사용자 정보와 원문이 명확히 어긋날 때만 unmet으로 한다.
6. detail은 '~이 필요해요', '~라서 충족해요'처럼 짧고 쉬운 한국어로 쓴다.
7. documents는 제출 서류 원문을 서류 단위로 나눈다. '공고문 참조'처럼 실제 서류가 없으면 빈 목록.
8. 입력받은 모든 정책에 대해 policy_id를 그대로 써서 결과를 하나씩 돌려준다.
9. 사용자가 고른 값과 직접 쓴 상황이 같은 항목에 대해 동시에 참일 수 없을 때만 어긋난 것으로 본다(예: 학력은 '대학 재학'인데 상황에는 '졸업했다'). 이때는 unknown으로 하고 detail에 '입력한 학력(대학 재학)과 쓰신 내용(졸업)이 달라요'처럼 알려 준다. 고른 값에 더해 다른 정보를 쓴 것(예: 대학 재학 + '3학년', '작가로 활동')은 어긋난 것이 아니므로 ...고른 값을 그대로 믿는다.
10. result는 항상 '이 사람이 신청할 수 있는 쪽인가'를 기준으로 쓴다. 참여 제한(제외 대상)에 해당하면 신청할 수 없으므로 unmet, 해당하지 않으면 met이다. detail에 '참여할 수 없어요'라고 쓰면 result는 반드시 unmet이다.
11. 규칙 3의 세 칸 말고도, '설명', '지원 내용', '기타' 칸에 적힌 대상·자격 조건(예: '지원대상: … 연소득 5천만원 이하 무주택 임차인')도 판단한다.
12. '~ 거주자 포함'처럼 '포함'이 붙은 제외 대상 문구는 그 경우도 제외 대상이라는 뜻이다 (예: '본인 명의의 주택 소유자 *부·모 명의의 주택 거주자 포함'이면 부모 명의 집에 사는 사람도 제외 대상)."""  # Gemini에게 주는 규칙(프롬프트)입니다


def _policy_block(p: dict) -> str:  # 정책 하나를 프롬프트에 넣을 글로 만드는 함수입니다
    done = "\n".join(f"  · {r['condition']}: {r['result']} ({r.get('detail', '')})" for r in p.get("rule_checks", []))  # 백엔드가 이미 판단한 조건들을 한 줄씩 적습니다
    body = judge_text(p, with_documents=get_documents(p) is None)  # 판단용 본문 (신청·심사 방법 빼고, 서류가 미리 정리됐으면 제출 서류 원문도 뺌)
    return f"[정책]\n{body}\n- 이미 판단된 조건:\n{done or '  · 없음'}"  # 정책 본문 + 이미 판단된 조건을 합칩니다


CACHE_TTL = 60 * 60  # 판단 결과를 1시간 동안 재사용합니다 (정책은 하루 한 번 바뀌므로 충분히 짧음)
CACHE_MAX = 5000  # 캐시에 최대 5000개까지만 저장하고, 넘으면 가장 오래된 것부터 지웁니다
_cache: OrderedDict[str, tuple[float, Judgment]] = OrderedDict()  # {지문: (저장 시각, 판단 결과)} 형태의 캐시입니다
_lock = threading.Lock()  # 캐시를 한 번에 한 요청만 고치게 하는 자물쇠입니다


def _cache_key(text: str) -> str:  # AI에게 보낼 글로 캐시 열쇠를 만드는 함수입니다
    return hashlib.sha1(text.encode("utf-8")).hexdigest()  # 사용자 조건·정책 내용·백엔드 판정이 하나라도 다르면 열쇠도 달라집니다


DISK_FILE = Path(__file__).with_name("prepared") / "judge_cache.sqlite"  # 서버를 꺼도 남는 판단 결과 파일입니다 (ai/prepared/, git에는 안 올라감)
DISK_TTL = 7 * 24 * 60 * 60  # 파일에 저장한 판단 결과는 7일 동안 재사용합니다
DISK_CACHE = True  # 파일 캐시를 쓸지입니다 (eval은 시험 점수가 캐시로 부풀지 않게 False로 끔)


def _disk() -> sqlite3.Connection:  # 판단 결과 파일을 엽니다 (없으면 만듦)
    DISK_FILE.parent.mkdir(exist_ok=True)  # ai/prepared/ 폴더가 없으면 만들고
    conn = sqlite3.connect(DISK_FILE, timeout=5)  # 파일을 엽니다 (다른 요청이 쓰는 중이면 5초까지 기다림)
    conn.execute("CREATE TABLE IF NOT EXISTS judgments (key TEXT PRIMARY KEY, saved_at REAL NOT NULL, data TEXT NOT NULL)")  # {열쇠, 저장 시각, 판단 결과 JSON} 표
    return conn  # 연결을 돌려줍니다


def _disk_get(key: str) -> Judgment | None:  # 파일에서 판단 결과를 찾습니다 (없거나 7일이 지났거나 읽기 실패면 None)
    if not DISK_CACHE:  # 파일 캐시를 껐으면
        return None  # 찾지 않습니다
    try:  # 파일 문제로 판단 전체가 멈추지 않게 감쌉니다
        with closing(_disk()) as conn:  # 파일을 열고
            row = conn.execute("SELECT data FROM judgments WHERE key = ? AND saved_at >= ?", (key, time.time() - DISK_TTL)).fetchone()  # 7일 안에 저장된 결과만 찾습니다
        return Judgment.model_validate_json(row[0]) if row else None  # 있으면 판단 결과로 되돌립니다
    except Exception as e:  # 실패하면
        log.warning("판단 캐시 파일 읽기 실패: %s: %s", type(e).__name__, e)  # 이유를 남기고
        return None  # 없는 것으로 보고 AI에게 물어봅니다


def _disk_put(key: str, judgment: Judgment) -> None:  # 판단 결과를 파일에도 저장합니다
    if not DISK_CACHE:  # 파일 캐시를 껐으면
        return  # 저장하지 않습니다
    try:  # 파일 문제로 판단 결과가 안 나가는 일이 없게 감쌉니다
        with closing(_disk()) as conn, conn:  # 파일을 열고 한 번에 저장합니다
            now = time.time()  # 지금 시각
            conn.execute("INSERT OR REPLACE INTO judgments VALUES (?, ?, ?)", (key, now, judgment.model_dump_json()))  # 같은 열쇠면 새 결과로 바꿉니다
            conn.execute("DELETE FROM judgments WHERE saved_at < ?", (now - DISK_TTL,))  # 7일이 지난 결과는 지웁니다 (파일이 계속 커지지 않게)
    except Exception as e:  # 실패하면
        log.warning("판단 캐시 파일 저장 실패: %s: %s", type(e).__name__, e)  # 이유만 남깁니다 (메모리 캐시는 그대로 동작)


def _cache_get(key: str) -> Judgment | None:  # 캐시에서 판단 결과를 꺼내는 함수입니다 (메모리 → 파일 순서로 찾음)
    with _lock:  # 다른 요청과 겹치지 않게 잠그고
        hit = _cache.get(key)  # 열쇠로 찾아봅니다
        if hit:  # 메모리에 있으면
            saved_at, judgment = hit  # 저장 시각과 결과를 꺼냅니다
            if time.time() - saved_at <= CACHE_TTL:  # 1시간이 안 지났으면
                _cache.move_to_end(key)  # 최근에 쓴 것으로 표시해서 늦게 지워지게 합니다
                return judgment  # 저장해 둔 판단 결과를 돌려줍니다
            del _cache[key]  # 오래된 결과라서 지웁니다 (파일에서 다시 찾아봄)
    judgment = _disk_get(key)  # 메모리에 없으면 파일에서 찾습니다 (서버를 껐다 켜도 남아 있음)
    if judgment:  # 파일에 있으면
        _cache_put(key, judgment, disk=False)  # 다음엔 더 빨리 찾게 메모리에도 넣습니다 (파일엔 이미 있음)
    return judgment  # 결과 (없으면 None → AI에게 물어봄)


def _cache_put(key: str, judgment: Judgment, disk: bool = True) -> None:  # 판단 결과를 캐시에 넣는 함수입니다 (성공한 판단만 불림)
    with _lock:  # 다른 요청과 겹치지 않게 잠그고
        _cache[key] = (time.time(), judgment)  # 지금 시각과 함께 저장합니다
        _cache.move_to_end(key)  # 가장 최근 것으로 표시합니다
        while len(_cache) > CACHE_MAX:  # 최대 개수를 넘으면
            _cache.popitem(last=False)  # 가장 오래된 것부터 지웁니다
    if disk:  # 새로 판단한 결과면
        _disk_put(key, judgment)  # 파일에도 저장합니다


NARRATIVE = ("income_text", "extra_qualification", "excluded_targets")  # AI가 읽어야 하는 '글로 적힌 조건' 칸들입니다 (소득 설명, 추가 자격, 참여 제한)


CONDITION_WORDS = re.compile(  # 정책 설명·지원 내용 안에 자격 조건이 숨어 있는지 찾는 단어 목록입니다
    r"소득|중위|무주택|주택\s*소유|세대주|별도\s*거주|거주\s*(하는|중인|자)|전입|제외|불가|미취업|구직|재학|휴학|졸업"
    r"|기혼|미혼|신혼|가구원|자산|재산|사업자"
)  # 예: 지원 내용에 '부모님과 별도 거주 무주택 청년, 중위소득 60% 이하'처럼 조건이 적힌 정책이 많아서 함께 확인합니다


def needs_ai(p: dict) -> bool:  # 이 정책에 AI 판단이 필요한지 확인하는 함수입니다
    if any(clean(p.get(k)) for k in NARRATIVE):  # 소득 설명·추가 자격·참여 제한 칸에 글이 있으면
        return True  # AI가 읽어야 합니다
    body = " ".join(clean(p.get(k)) for k in ("summary", "support", "etc"))  # 정책 설명·지원 내용·기타 안내를 합쳐서
    return bool(CONDITION_WORDS.search(body))  # 조건으로 보이는 단어가 있으면 AI가 읽고, 없으면 백엔드 규칙 판정만으로 충분합니다


TARGET_WORDS = [  # 정책 글에 이 단어가 있으면 '그런 사람이 대상'이라는 뜻일 수 있습니다 (조건 이름, 사용자 정보 칸, 화면에 보일 이름, 찾을 패턴)
    ("취업 상태", "job_status", "미취업자", r"미취업|취업\s*준비\s*생|구직\s*단념|실업자|실직"),
    ("취업 상태", "job_status", "구직자", r"구직자(?!\s*\d)|구직\s*청년|청년\s*구직|구직\s*활동"),  # '구직자 400여 명 참여'처럼 숫자가 붙으면 인원 설명이라 뺍니다
    ("취업 상태", "job_status", "재직자", r"재직\s*(자|중|청년)|근속\s*장려금|장기\s*근속|청년\s*근로자"),  # 근속장려금처럼 '일하고 있는 청년'이 대상인 정책 ('3개월 근속 시 인센티브'는 뺌)
    ("취업 상태", "job_status", "경력단절자", r"경력\s*단절"),
    ("학력", "education", "재학생", r"재학\s*(생|중)|휴학생"),
    ("학력", "education", "대학생", r"대학\s*\(?\s*원?\s*\)?\s*생"),  # 대학생, 대학(원)생, 대학원생
    ("학력", "education", "고등학생", r"고등학생|고교생"),
    ("학력", "education", "졸업 예정자", r"졸업\s*\(?\s*예정"),
    ("학력", "education", "직업계고 졸업자", r"(직업계|특성화|마이스터)\s*고\s*(졸업|재학|학생|출신)"),  # '대학·특성화고 간 협약'처럼 학교 이름만 나오면 뺌
    ("소득", "annual_income", "저소득층", r"저소득|기초\s*생활\s*수급|차상위|중위\s*소득"),
    ("결혼", "marital_status", "신혼부부", r"신혼\s*부부|예비\s*부부|난임\s*부부"),
    ("결혼", "marital_status", "미혼", r"미혼\s*(남녀|청년|자)"),
    ("가구원 수", "household_size", "1인 가구", r"1\s*인\s*가구"),
    ("대상", None, "임신·출산·영아 가정", r"임산부|산모|난임|출산\s*가정|출생아|영아|영유아"),  # 아래는 사용자 정보에 칸이 없어 늘 '모름'인 대상입니다
    ("대상", None, "자립준비청년", r"자립\s*준비\s*청년|보호\s*종료"),
    ("대상", None, "장애인", r"장애인"),
    ("대상", None, "농어업인", r"(?<!비)농업인|어업인"),
    ("대상", None, "창업 기업", r"창업\s*기업|초기\s*(청년\s*)?창업|창업\s*\d+\s*년\s*(이내|미만)"),
    ("대상", None, "무주택자", r"무주택"),
    ("대상", None, "가족돌봄·돌봄 필요 청년", r"가족\s*돌봄|돌봄이?\s*필요"),
    ("대상", None, "입영 청년", r"입영|군\s*복무\s*중"),
    ("대상", None, "학자금 장기연체자", r"장기\s*연체"),
    ("대상", None, "귀농인", r"귀농"),
]
NOT_TARGET = [re.compile(x) for x in (  # 대상 조건이 아닌데 위 단어가 들어가는 문장들 (찾기 전에 지웁니다)
    r"구인[^가-힣]{0,12}구직(자)?|구직[^가-힣]{0,3}구인",  # '구인·구직 상담', '구직-구인 매칭'은 기관이 하는 일
    r"(거주|주소)[가-힣]{0,4}\s*(또는|하거나|이거나|및|[·/,ㆍ‧？])\s*[^.\n]{0,30}(재학|재직|휴학|학교|직장|사업장|생활|활동)[가-힣]*",  # '거주·재학·재직 청년'은 지역 조건을 넓히는 말
    r"소재\s*(학교|직장|사업장)[^.\n]{0,20}?(재학|재직)[가-힣]*",  # '소재 학교 또는 직장에 재학 또는 재직하는 자'도 지역 조건
    r"[^.\n]{0,30}모두\s*(포함|이용|가능|참여)",  # '재학·휴학·졸업생 모두 포함'은 누구나 된다는 말
    r"[가-힣]+\s*(유무|여부)?\s*(관계\s*없이|상관\s*없이|무관)",  # '결혼 유무 관계없이'
    r"우대\s*(사항|조건)?\s*[:：][^\n]*|[^\n.,]{0,40}우대",  # 우대 조건은 신청 자격이 아님
    r"청년\s*\([^)]{0,40}등\s*\)",  # '청년(자립준비 청년, 취업소외 청년 등)'은 예시
    r"(신혼\s*부부|대학생|고령자|주거\s*약자)\s*\d+\s*(호|세대)",  # '행복주택 102세대(신혼부부 70호 청년 32호)'는 공급 물량
    r"[➊-➓①-⑳][^\n]*-\s*\d+\s*분",  # '➎ 신혼부부의 경제생활 적응 … - 10분'은 강의 목록
    r"등\s*\*\s*\n\s*\*[^\n]*",  # '구직단념청년 등*' 아래 '* 구직단념청년, 자립준비청년, …' 각주도 예시
    r"[^\n.]{0,60}(해당\s*시|도)\s*(신청|참여)\s*가능",  # '자립준비청년 … 해당 시 신청 가능', '타지역 거주자도 신청가능'은 범위를 넓히는 말
    r"(?:[가-힣]+\s*[,·ㆍ‧]\s*)*(?<![가-힣])(?:청년층?|사회\s*초년생)(?![가-힣])(?:\s*[,·ㆍ‧]\s*[가-힣]+)+(?:\s*등)?"  # '청년·신혼부부', '대학생·청년·신혼부부 등'은 청년도 되는 나열
    r"|(?:[가-힣]+\s*[,·ㆍ‧]\s*)+(?:청년층?|사회\s*초년생)(?![가-힣])(?:\s*등)?",
)]
GUARD_FIELDS = (("name summary support etc", "정책 설명에 {} 대상이라고 적혀 있어 확인이 필요해요"),  # 찾아볼 칸과 화면 문구
                ("extra_qualification", "추가 자격에 {} 조건이 있어 확인이 필요해요"),
                ("excluded_targets", "참여 제한에 {} 조건이 있어 확인이 필요해요"))


def _unknown(profile: dict, key: str | None) -> bool:  # 사용자 정보에서 그 칸이 '모름'인지 확인합니다 (칸이 없는 대상은 늘 모름)
    return key is None or profile.get(key) in (None, "", [])  # 값이 없거나 빈 목록이면 모름


def _guard_text(p: dict, keys: str) -> str:  # 안전장치가 읽을 글 (대상 조건이 아닌 문장은 지움)
    if keys.startswith("name") and "센터" in (p.get("name") or ""):  # '○○일자리센터 운영'처럼 기관 소개 정책은
        return ""  # 설명에 구직자·저소득층 같은 이용자 예시가 많아 설명 칸은 보지 않습니다 (추가 자격·참여 제한은 봄)
    body = "\n".join(clean(p.get(k)) for k in keys.split())  # 칸 글을 합치고 (정책 이름도 설명으로 봄: '구직자 취업역량 강화 프로그램')
    for rx in NOT_TARGET:  # 대상 조건이 아닌 문장을
        body = rx.sub(" ", body)  # 지웁니다
    return body


def _target_guard(p: dict, profile: dict) -> list[dict]:  # 글로만 적힌 대상 조건을 사용자가 모르면 '확인 필요' 이유를 만듭니다 (AI 호출 없음)
    out, seen = [], set()  # 만든 이유, 이미 만든 조건
    for keys, message in GUARD_FIELDS:  # 칸마다
        body = _guard_text(p, keys)  # 읽을 글
        for condition, key, label, pattern in TARGET_WORDS:  # 단어마다
            if condition in seen or not _unknown(profile, key):  # 같은 조건은 한 번만, 사용자가 이미 알려 준 칸은 AI 판단을 믿습니다
                continue
            m = re.search(pattern, body)  # 찾아보고
            if m:  # 있으면
                seen.add(condition)  # 기록하고
                out.append({"condition": condition, "result": "unknown", "detail": message.format(label),  # 확인 필요 이유
                            "source": body[max(0, m.start() - 40) : m.end() + 40].strip()})  # 근거 문장 (앞뒤 40자)
    return out


def _merge(p: dict, j: Judgment | None, skipped: bool = False, profile: dict | None = None) -> dict:  # 백엔드 판단과 Gemini 판단을 합쳐 최종 결과를 만드는 함수입니다 (skipped=AI에 물어볼 게 없어서 건너뜀)
    rule = [dict(r) for r in p.get("rule_checks", [])]  # 백엔드가 판단한 조건들을 복사합니다
    reasons = list(rule)  # 최종 판단 목록은 백엔드 판단으로 시작합니다
    if j:  # Gemini 판단 결과가 있으면
        for r in j.reasons:  # Gemini가 판단한 조건을 하나씩 보면서
            ai = r.model_dump()  # 수정할 수 있게 dict로 바꿉니다
            if "소득" in ai["condition"]:  # Gemini가 '소득 조건', '소득 기준'처럼 이름을 다르게 붙여도
                ai["condition"] = "소득"  # 백엔드와 같은 '소득'으로 맞춥니다 (같은 조건이 두 줄로 나오지 않게)
            same = next((x for x in reasons if x["condition"] == ai["condition"]), None)  # 같은 이름의 조건이 이미 있는지 찾습니다
            if same is None:  # 처음 나온 조건이면 (예: 추가 자격)
                reasons.append(ai)  # 그대로 추가합니다
            elif same["result"] == "unknown" and ai["result"] != "unknown":  # 백엔드는 '모름'이었는데 Gemini가 판단했으면
                same.update(ai)  # Gemini 판단으로 바꿉니다 (백엔드가 확실히 판단한 건 안 바꿈)
            elif same["condition"] == "소득" and same["detail"] == "소득 조건 없음" and ai["result"] != "met":  # 데이터엔 '소득 무관'인데 공고문 본문에 소득 기준이 적혀 있으면
                same.update(ai)  # 본문을 읽은 Gemini 판단을 씁니다 (예: 지원 내용에 '중위소득 60% 이하')
    elif not skipped:  # 물어봤는데 Gemini 판단이 실패해서 없으면
        reasons.append({"condition": "추가 조건", "result": "unknown", "detail": "추가 조건을 자동으로 확인하지 못했어요. 공고문을 확인해 주세요."})  # '신청 가능'으로 잘못 나가지 않게 '확인 필요' 사유를 넣습니다
    source_text = j.source_text if j else ""  # 근거 원문
    if profile is not None and all(r["result"] == "met" for r in reasons):  # 이대로면 '신청 가능'인데 (안전장치)
        for g in _target_guard(p, profile):  # 설명에만 적힌 대상 조건을 사용자가 모르면
            source_text = source_text or g.pop("source")  # 근거 원문이 없으면 그 문장을 쓰고
            g.pop("source", None)  # 이유에는 근거 문장을 넣지 않습니다 (백엔드가 기대하는 모양 유지)
            same = next((x for x in reasons if x["condition"] == g["condition"]), None)  # 같은 조건이 이미 있으면 (예: 소득 '소득 조건 없음')
            if same:  # 그 줄을
                same.update(g)  # '확인 필요'로 바꾸고
            else:  # 없으면
                reasons.append(g)  # 새로 넣습니다
    if any(r["result"] == "unmet" for r in reasons):  # 하나라도 불충족이 있으면
        eligibility = "ineligible"  # 신청 불가
    elif any(r["result"] == "unknown" for r in reasons):  # 불충족은 없지만 모르는 조건이 있으면
        eligibility = "check_needed"  # 확인 필요
    else:  # 전부 충족이면
        eligibility = "eligible"  # 신청 가능

    documents = j.documents if j and j.documents else p.get("documents", [])  # 서류 목록은 Gemini가 정리한 걸 쓰고, 없으면 백엔드가 나눠 둔 목록을 씁니다
    if not clean(p.get("documents_text")):  # 원문이 '공고문 참조'처럼 실제 서류가 없으면
        documents = []  # 빈 목록으로 합니다
    return {  # 백엔드가 기대하는 모양으로 결과를 돌려줍니다
        "policy_id": p["policy_id"],  # 정책 번호
        "eligibility": eligibility,  # 최종 판단
        "reasons": reasons,  # 조건별 판단
        "documents": [d.strip() for d in documents if d and d.strip()],  # 빈 칸을 뺀 서류 목록
        "source_text": source_text[:300],  # 근거 원문 (300자까지)
    }


RULE7 = "7. documents는 제출 서류 원문을 서류 단위로 나눈다. '공고문 참조'처럼 실제 서류가 없으면 빈 목록."  # 서류 규칙 (서류가 미리 정리됐으면 뺌)
assert RULE7 in SYSTEM  # 규칙 문장이 바뀌면 바로 알 수 있게 확인합니다
SYSTEM_LITE = SYSTEM.replace(RULE7, "7. 제출 서류는 따로 정리돼 있으므로 답하지 않는다.")  # 서류가 미리 정리된 묶음에 쓰는 규칙


def judge_policies(profile: dict, policies: list[dict]) -> list[dict]:  # 한 페이지(최대 10개) 정책의 자격을 판단하는 함수입니다
    if not policies:  # 정책이 없으면
        return []  # 빈 목록을 돌려줍니다
    head = f"{SYSTEM}\n\n[사용자]\n{describe(profile)}\n\n"  # 모든 정책에 공통으로 붙는 규칙 + 사용자 정보입니다
    runner = structured(Batch)  # 정해진 JSON 모양(Batch)으로 답을 받는 Gemini 실행기를 한 번만 만듭니다 (바쁘면 대체 모델 사용)

    by_id: dict[str, Judgment] = {}  # 정책 번호별 판단 결과를 모아 둘 곳입니다
    keys = {p["policy_id"]: _cache_key(head + _policy_block(p)) for p in policies if needs_ai(p)}  # AI가 필요한 정책마다 캐시 열쇠를 만듭니다
    for pid, key in keys.items():  # 정책마다
        cached = _cache_get(key)  # 예전에 같은 조건으로 판단한 결과가 있는지 보고
        if cached:  # 있으면
            by_id[pid] = cached  # AI에게 다시 묻지 않고 그 결과를 씁니다 (페이지를 다시 열 때 빨라짐)
    asked = [p for p in policies if p["policy_id"] in keys and p["policy_id"] not in by_id]  # 캐시에 없는 정책만 AI에게 물어봅니다
    size = max(1, settings.JUDGE_BATCH_SIZE)  # 한 번에 묶어 물어볼 정책 수입니다
    groups = [asked[i : i + size] for i in range(0, len(asked), size)]  # 물어볼 정책을 묶음 단위로 나눕니다

    def ask(group: list[dict]) -> dict[str, Judgment]:  # 정책 한 묶음을 Gemini에게 한 번에 물어보는 함수입니다
        try:  # 실패해도 전체가 멈추지 않게 감쌉니다
            docs = {p["policy_id"]: get_documents(p) for p in group}  # 미리 정리된 서류 목록 (없으면 None)
            body = "\n\n".join(_policy_block(p) for p in group)  # 정책 묶음 글
            if all(d is not None for d in docs.values()):  # 묶음 안 정책의 서류가 모두 정리돼 있으면
                lite: BatchLite = structured(BatchLite).invoke(head.replace(SYSTEM, SYSTEM_LITE, 1) + body)  # 서류 없이 판단만 받습니다
                return {j.policy_id: Judgment(**j.model_dump(), documents=docs.get(j.policy_id) or []) for j in lite.results}  # 저장된 서류를 붙여 지금과 같은 모양으로
            batch: Batch = runner.invoke(head + body)  # 아니면 지금처럼 서류까지 같이 받습니다
            return {j.policy_id: (j.model_copy(update={"documents": docs[j.policy_id]}) if docs.get(j.policy_id) is not None else j) for j in batch.results}  # 서류가 정리된 정책은 저장된 목록을 씁니다 (본문에서 서류 원문을 뺐으므로)
        except Exception as e:  # Gemini가 끝내 실패하면 (시간 초과, 무료 한도 초과 등)
            log.warning("judge 실패 %s: %s: %s", [p["policy_id"] for p in group], type(e).__name__, e)  # 어떤 정책들이 왜 실패했는지 화면에 남깁니다
            return {}  # 판단 없음으로 두고, 백엔드 판단만으로 결과를 만듭니다

    if groups:  # 물어볼 정책이 하나라도 있으면
        with ThreadPoolExecutor(max_workers=len(groups)) as pool:  # 묶음 수만큼 동시에 요청을 보낼 준비를 합니다
            for part in pool.map(ask, groups):  # 묶음마다 동시에 판단한 결과를
                for pid, judgment in part.items():  # 정책별로
                    if pid in keys:  # 우리가 물어본 정책이면 (AI가 지어낸 번호는 무시)
                        by_id[pid] = judgment  # 결과에 넣고
                        _cache_put(keys[pid], judgment)  # 다음을 위해 캐시에도 저장합니다 (실패한 건 저장 안 함)
    return [_merge(p, by_id.get(p["policy_id"]), skipped=not needs_ai(p), profile=profile) for p in policies]  # 정책마다 백엔드 판단과 합쳐서 돌려줍니다
