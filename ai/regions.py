# 사용자 지역 코드로 '그 지역 정책'을 고르는 파일입니다 (백엔드 코드는 import하지 않고, 백엔드 데이터 파일과 DB 표만 읽습니다)
from __future__ import annotations  # 타입 표시를 최신 문법으로 쓰기 위한 코드입니다

import json  # 지역 목록 파일(JSON)을 읽기 위한 모듈입니다
import logging  # 읽기 실패 이유를 남기기 위한 모듈입니다
from functools import lru_cache  # 지역 목록을 한 번만 읽고 재사용하기 위한 도구입니다

from sqlalchemy import create_engine, text  # 백엔드 DB의 policy_regions 표를 읽기 위한 도구입니다

from . import settings  # DB 주소와 레포 경로를 가져옵니다

log = logging.getLogger(__name__)  # 이 파일에서 쓸 로그 기록기입니다

REGIONS_FILE = settings.ROOT_DIR / "backend" / "app" / "data" / "regions.json"  # 백엔드 지역 목록 데이터 (상위 시 코드를 알기 위해 읽기만 함)


@lru_cache(maxsize=1)  # 지역 목록은 한 번만 읽습니다
def _parents() -> dict[str, str]:  # {구 코드: 상위 시 코드} (예: 수원시 장안구 41111 → 수원시 41110)
    try:  # 파일이 없어도 멈추지 않게
        data = json.loads(REGIONS_FILE.read_text(encoding="utf-8"))  # 지역 목록을 읽고
        return {s["code"]: s["parent"] for sido in data for s in sido["sigungu"] if s.get("parent")}  # 상위 시가 있는 구만 모읍니다
    except Exception as e:  # 읽지 못하면
        log.warning("지역 목록을 읽지 못해 상위 시 코드는 쓰지 않습니다: %s", type(e).__name__)  # 이유를 남기고
        return {}  # 상위 시 없이 진행합니다


def match_codes(code: str) -> list[str]:  # 이 사용자에게 '내 지역'으로 볼 정책 지역 코드들입니다 (백엔드 regions.match_codes와 같은 규칙)
    codes = [code, code[:2] + "000"]  # 구 코드, 시·도 전체 코드 (예: 11380, 11000)
    parent = _parents().get(code)  # 상위 시 코드 (있으면)
    if parent:  # 있으면
        codes.append(parent)  # 넣습니다
    return codes  # 전국 정책은 DB에 시·군·구 코드를 모두 나열하는 방식이라, 구 코드만으로도 같이 잡힙니다


def local_ids(policy_ids: list[str], region_code: str) -> set[str]:  # 정책 중 사용자 지역(또는 상위 지역·전국)에 해당하는 것의 번호
    if not policy_ids:  # 정책이 없으면
        return set()  # 빈 결과
    codes = match_codes(region_code)  # 내 지역으로 볼 코드들
    ids = {f"p{i}": v for i, v in enumerate(policy_ids)}  # SQL에 안전하게 넣기 위한 정책 번호 자리표시
    regs = {f"r{i}": v for i, v in enumerate(codes)}  # SQL에 안전하게 넣기 위한 지역 코드 자리표시
    sql = text(f"SELECT DISTINCT policy_id FROM policy_regions WHERE policy_id IN ({', '.join(':' + k for k in ids)}) AND region_code IN ({', '.join(':' + k for k in regs)})")  # 지역이 맞는 정책만 고르는 SQL
    with create_engine(settings.DATABASE_URL).connect() as conn:  # DB에 접속해서
        return {r.policy_id for r in conn.execute(sql, {**ids, **regs})}  # 번호만 돌려줍니다
