from __future__ import annotations  # 타입 표시를 최신 문법으로 쓰기 위한 코드입니다

import os  # 환경변수(.env 값)를 읽기 위한 모듈입니다
from functools import lru_cache  # DB 엔진을 한 번만 만들고 재사용하기 위한 도구입니다
from pathlib import Path  # 폴더·파일 경로를 다루기 위한 모듈입니다

from dotenv import load_dotenv  # .env 파일을 읽어 주는 함수입니다
from sqlalchemy import Engine, create_engine  # 백엔드 DB에 접속하기 위한 도구입니다

ROOT_DIR = Path(__file__).resolve().parent.parent  # 레포 맨 위 폴더(p-project-0725) 경로입니다
load_dotenv(ROOT_DIR / ".env")  # 맨 위 폴더의 .env 파일을 읽어 오는 코드입니다

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()  # Gemini 키를 가져오는 코드입니다 (없으면 빈 문자열)

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")  # 답변·판단에 쓸 Gemini 모델 이름입니다 (테스트해 보니 lite가 빠르고 품질도 비슷함, .env에서 바꿀 수 있음)
GEMINI_FALLBACK_MODELS = [m.strip() for m in os.getenv("GEMINI_FALLBACK_MODELS", "gemini-3.5-flash").split(",") if m.strip()]  # 기본 모델이 바쁠 때(503) 대신 쓸 모델들입니다 (쉼표로 여러 개)
GEMINI_THINKING_LEVEL = os.getenv("GEMINI_THINKING_LEVEL", "low")  # 답하기 전에 얼마나 오래 생각할지입니다 (low=빠름, high=느리지만 신중)
GEMINI_TIMEOUT = float(os.getenv("GEMINI_TIMEOUT", "20"))  # Gemini 응답을 최대 몇 초까지 기다릴지입니다 (넘으면 대체 모델로 넘어감)
RANK_USE_KEYWORDS = os.getenv("RANK_USE_KEYWORDS", "0") == "1"  # 정렬 때 조건 뽑기의 핵심 단어를 검색 문장에 덧붙일지입니다 (테스트해 보니 AI가 뽑는 단어가 매번 달라 점수가 들쭉날쭉해서 기본은 끔)
RANK_KEYWORD_BOOST = os.getenv("RANK_KEYWORD_BOOST", "0") == "1"  # 정렬 때 정책 이름에 핵심 단어가 있으면 앞으로 올릴지입니다 (페르소나 테스트에서 오히려 떨어져서 기본은 끔)
JUDGE_BATCH_SIZE = int(os.getenv("JUDGE_BATCH_SIZE", "2"))  # 자격 판단 때 정책 몇 개를 한 번에 묶어 물어볼지입니다 (작을수록 빠르지만 요청 수가 늘어 무료 한도를 빨리 씀)
EMBED_MODEL = os.getenv("EMBED_MODEL", "models/gemini-embedding-001")  # 문장을 숫자(벡터)로 바꿀 임베딩 모델 이름입니다

CHROMA_DIR = str(ROOT_DIR / "chroma_db")  # 벡터 DB 파일을 저장할 폴더입니다 (깃허브에는 안 올라감)
COLLECTION = "policies"  # 벡터 DB 안에서 정책을 모아 둘 이름(테이블 같은 것)입니다

DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{(ROOT_DIR / 'backend' / 'local.db').as_posix()}"  # 백엔드 DB 주소입니다 (없으면 backend/local.db)


@lru_cache(maxsize=1)  # 프로그램 전체에서 하나만 만들어 같이 씁니다
def engine() -> Engine:  # 백엔드 DB 접속 엔진입니다 (부를 때마다 새로 만들면 MySQL에서 매번 새 연결을 맺고, 다 쓴 연결이 쌓여 DB 연결 한도에 걸립니다)
    return create_engine(DATABASE_URL, pool_pre_ping=True, pool_recycle=3600)  # 끊긴 연결은 쓰기 전에 확인해서 버리고, 1시간 지난 연결은 새로 맺습니다 (백엔드 config와 같은 값)
CHAT_USE_ENGINE = os.getenv("CHAT_USE_ENGINE", "1") == "1"  # [시험] AI 상담이 나이·지역을 알면 정책 찾기와 같은 추천 엔진(DB 필터·규칙·정렬·자격 판단)으로 찾을지입니다 (끄면 비슷한 정책 검색만 씀)
