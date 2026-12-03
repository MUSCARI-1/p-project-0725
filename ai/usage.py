# AI(Gemini) 호출마다 걸린 시간·토큰 수·성공 여부를 기록하는 파일입니다 (사용자 문장과 답변 내용은 기록하지 않습니다)
from __future__ import annotations  # 타입 표시를 최신 문법으로 쓰기 위한 코드입니다

import json  # 기록을 한 줄 JSON으로 저장하기 위한 모듈입니다
import logging  # 기록 실패 이유를 남기기 위한 모듈입니다
import sys  # 터미널에 한 줄 출력하기 위한 모듈입니다
import threading  # 여러 호출이 동시에 기록해도 줄이 섞이지 않게 하기 위한 모듈입니다
import time  # 걸린 시간을 재기 위한 모듈입니다
from collections import Counter  # 용도별 호출 수를 세기 위한 도구입니다
from datetime import datetime  # 호출한 시각을 적기 위한 모듈입니다
from pathlib import Path  # 파일 경로를 다루기 위한 모듈입니다

from langchain_core.callbacks import BaseCallbackHandler  # LangChain이 호출 시작·끝·실패를 알려 주는 도구입니다

log = logging.getLogger(__name__)  # 이 파일에서 쓸 로그 기록기입니다

LOG_FILE = Path(__file__).with_name("logs") / "calls.jsonl"  # 기록 파일입니다 (ai/logs/calls.jsonl, git에는 안 올라감)
_lock = threading.Lock()  # 한 번에 한 호출만 파일에 쓰게 하는 자물쇠입니다
COUNTS: Counter = Counter()  # 이 프로그램이 켜진 뒤 용도별 호출 수입니다 (시연·테스트에서 단계별 호출 수를 셀 때 씀)


def record(kind: str, model: str, seconds: float, ok: bool, tokens: dict | None = None, error: str = "") -> None:  # 호출 하나를 기록하는 함수입니다
    COUNTS[kind] += 1  # 용도별 호출 수를 하나 늘립니다 (실패한 호출도 셈)
    tokens = tokens or {}  # 토큰 정보가 없으면 빈 값으로 둡니다
    row = {  # 기록 한 줄입니다
        "time": datetime.now().isoformat(timespec="seconds"), "kind": kind, "model": model,  # 시각, 용도, 모델
        "seconds": round(seconds, 2), "ok": ok, "error": error,  # 걸린 시간, 성공 여부, 오류 종류 이름
        "input_tokens": tokens.get("input_tokens"), "output_tokens": tokens.get("output_tokens"), "total_tokens": tokens.get("total_tokens"),  # 토큰 수 (모르면 null)
        "reasoning_tokens": (tokens.get("output_token_details") or {}).get("reasoning"),  # 생각에 쓴 토큰 (output_tokens에 포함, 모르면 null)
    }
    try:  # 기록이 실패해도 서비스는 멈추지 않게 감쌉니다
        result = f"입력 {row['input_tokens']} / 출력 {row['output_tokens']} 토큰" if ok and tokens else ("성공 (토큰 정보 없음)" if ok else f"실패 {error}")  # 결과를 글로 만듭니다
        print(f"[AI 호출] {kind} | {model} | {seconds:.1f}초 | {result}", file=sys.stderr, flush=True)  # 터미널에 한 줄 출력합니다
        with _lock:  # 다른 호출과 겹치지 않게 잠그고
            LOG_FILE.parent.mkdir(exist_ok=True)  # 폴더가 없으면 만들고
            with LOG_FILE.open("a", encoding="utf-8") as f:  # 파일 끝에
                f.write(json.dumps(row, ensure_ascii=False) + "\n")  # 한 줄을 덧붙입니다
    except Exception as e:  # 디스크 문제 등으로 기록하지 못하면
        log.warning("AI 호출 기록 실패: %s", type(e).__name__)  # 이유만 남기고 넘어갑니다


class CallLogger(BaseCallbackHandler):  # 대화 모델 호출의 시작·끝·실패를 받아 기록하는 클래스입니다
    def __init__(self, kind: str, model: str) -> None:  # 용도와 모델 이름을 받아 둡니다
        self.kind, self.model = kind, model  # 기록할 때 씁니다
        self._started: dict = {}  # {호출 번호: 시작 시각} (여러 호출이 동시에 올 수 있음)

    def on_chat_model_start(self, serialized, messages, *, run_id, **kwargs) -> None:  # 호출이 시작되면
        self._started[run_id] = time.time()  # 시작 시각을 적어 둡니다

    def _seconds(self, run_id) -> float:  # 걸린 시간을 계산하는 함수입니다
        now = time.time()  # 지금 시각
        return now - self._started.pop(run_id, now)  # 시작 시각을 꺼내 빼고, 메모리에서 지웁니다

    def on_llm_end(self, response, *, run_id, **kwargs) -> None:  # 호출이 성공하면
        seconds = self._seconds(run_id)  # 걸린 시간
        try:  # 답의 모양이 예상과 달라도 멈추지 않게
            tokens = response.generations[0][0].message.usage_metadata  # Gemini가 알려 준 토큰 수를 꺼냅니다
        except (AttributeError, IndexError):  # 토큰 정보가 없으면
            tokens = None  # 없음으로 둡니다
        record(self.kind, self.model, seconds, True, tokens)  # 성공으로 기록합니다

    def on_llm_error(self, error, *, run_id, **kwargs) -> None:  # 호출이 실패하면
        record(self.kind, self.model, self._seconds(run_id), False, error=type(error).__name__)  # 오류 종류 이름만 기록합니다
