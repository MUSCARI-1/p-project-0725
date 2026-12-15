import os
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(ROOT_DIR / ".env")


def _database_url() -> str:
    # DATABASE_URL이 없으면 SQLite를 쓴다. 배포 때만 MySQL 주소를 넣는다.
    return os.getenv("DATABASE_URL") or f"sqlite:///{(BACKEND_DIR / 'local.db').as_posix()}"


class Config:
    SQLALCHEMY_DATABASE_URI = _database_url()
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True, "pool_recycle": 3600}

    YOUTHCENTER_API_URL = "https://www.youthcenter.go.kr/go/ythip/getPlcy"
    YOUTHCENTER_API_KEY = os.getenv("YOUTHCENTER_API_KEY", "")

    CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]

    # 로그인 토큰 서명에 쓴다. 없으면 회원 API만 막히고 나머지는 그대로 동작한다.
    JWT_SECRET = os.getenv("JWT_SECRET", "")
    JWT_EXPIRE_DAYS = 7

    # 요청 본문 상한. 우리 API의 JSON은 커 봐야 수십 KB다 (챗봇 history 20개)
    MAX_CONTENT_LENGTH = 256 * 1024

    # 요청 횟수 제한. 기본은 서버 프로세스 메모리에 센다. 프로세스를 여러 개 띄우면(gunicorn -w 4 등)
    # 각자 따로 세므로 그때는 RATELIMIT_STORAGE_URI에 redis://... 를 넣는다
    RATELIMIT_ENABLED = os.getenv("RATELIMIT_ENABLED", "1") == "1"
    RATELIMIT_STORAGE_URI = os.getenv("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_HEADERS_ENABLED = True
    # nginx 같은 프록시 뒤에서 돌리면 프록시 수를 넣는다. 안 넣으면 모든 요청이 프록시 IP 하나로 보여서 다 같이 막힌다
    PROXY_COUNT = int(os.getenv("PROXY_COUNT", "0"))

    LIMIT_LOGIN = "20 per minute"  # IP 하나의 로그인 시도 (계정 상관없이)
    LIMIT_LOGIN_FAIL = "5 per minute;30 per hour"  # IP 하나가 한 계정에 비밀번호를 틀린 횟수
    LIMIT_SIGNUP = "5 per minute;30 per hour"
    LIMIT_PASSWORD_FAIL = "5 per minute;20 per hour"  # 탈퇴할 때 비밀번호를 틀린 횟수
    # AI(Gemini)를 부르는 API. 로그인 없이 부를 수 있어서 막지 않으면 요금이 계속 나간다
    LIMIT_AI = "10 per minute;100 per hour"
    LIMIT_CHAT = "20 per minute;200 per hour"

    AI_BATCH_SIZE = 10
    DEFAULT_PAGE_SIZE = 10
    MAX_PAGE_SIZE = 30


class TestConfig(Config):
    TESTING = True
    # 기본은 메모리 SQLite다. TEST_DATABASE_URL을 주면 그 DB(배포와 같은 MySQL)로 같은 테스트를 돌린다.
    # 테스트가 끝날 때마다 모든 테이블을 지우므로 반드시 테스트 전용 DB를 넣는다
    SQLALCHEMY_DATABASE_URI = os.getenv("TEST_DATABASE_URL") or "sqlite://"
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True} if os.getenv("TEST_DATABASE_URL") else {}
    YOUTHCENTER_API_KEY = "test-key"
    JWT_SECRET = "test-secret-" + "0" * 32  # HS256은 32바이트 미만 키를 취약하다고 본다
    # 테스트는 같은 클라이언트로 요청을 많이 보내서 끈다. 횟수 제한 테스트만 켜서 쓴다
    RATELIMIT_ENABLED = False
