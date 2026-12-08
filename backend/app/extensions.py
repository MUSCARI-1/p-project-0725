from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
# 요청 횟수 제한. 저장소와 켜고 끄기는 config의 RATELIMIT_* 값으로 정한다
limiter = Limiter(get_remote_address)
