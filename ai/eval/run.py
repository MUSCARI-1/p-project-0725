# 페르소나 테스트를 실행하고 정확도를 출력·저장하는 스크립트입니다 (실행: python -m ai.eval.run, 3번 반복: python -m ai.eval.run --runs 3)
import argparse  # --runs 같은 실행 옵션을 읽기 위한 모듈입니다
import json  # 결과를 파일로 저장하기 위한 모듈입니다
import re  # 정답 패턴을 확인하기 위한 정규식 모듈입니다
import time  # 걸린 시간을 재기 위한 모듈입니다
from datetime import datetime  # 결과 파일에 실행 시각을 적기 위한 모듈입니다
from pathlib import Path  # 결과 파일 경로를 다루기 위한 모듈입니다

from .. import judge as judge_module, understand as understand_module  # 반복할 때 캐시를 비우기 위해 가져옵니다
from .. import settings  # 지금 쓰는 모델 이름을 결과에 적기 위해 설정을 가져옵니다
from ..judge import judge_policies  # 시험할 자격 판단 함수입니다
from ..service import rank_policies, understand_message  # 실제 서비스와 똑같이 정렬·조건 뽑기를 하는 함수입니다
from ..vector_store import load_by_ids, load_policies  # 정책 읽기 함수입니다
from .cases import JUDGE_CASES, MET, RANK_CASES, UNDERSTAND_CASES  # 가상 사용자와 정답입니다

OUT = Path(__file__).with_name("results")  # 결과를 저장할 폴더입니다 (ai/eval/results)


def run_judge() -> list[dict]:  # 자격 판단 시험을 돌리는 함수입니다
    rows = []  # 시험 결과를 모을 목록입니다
    for cid, profile, pid, expected, why, *opts in JUDGE_CASES:  # 시험 문제를 하나씩 꺼내서 (6번째 값이 있으면 옵션)
        opt = opts[0] if opts else {}  # 옵션: rule_checks=실제 백엔드 판정, batch_with=같이 묶어 판단할 정책
        policy = load_by_ids([pid])[0]  # 정책 내용을 DB에서 읽고
        policy = {**policy, "rule_checks": opt.get("rule_checks", MET), "documents": []}  # 백엔드 판정은 '충족'으로 두고(또는 문제에 적힌 실제 값으로) AI 판단만 시험합니다
        others = [{**p, "rule_checks": MET, "documents": []} for p in load_by_ids(opt.get("batch_with", []))]  # 실제 서비스처럼 같이 묶여 들어갈 정책
        got = judge_policies(profile, [policy] + others)[0]  # AI 판단 결과를 받습니다 (시험 정책이 항상 첫 번째)
        ok = got["eligibility"] in expected  # 정답 범위 안에 들어가면 맞은 것입니다
        danger = got["eligibility"] == "eligible" and "eligible" not in expected  # 안 되는 사람에게 '신청 가능'이라고 한 경우 (가장 위험한 오답)
        rows.append({  # 결과 한 줄을 기록합니다
            "id": cid, "policy": policy["name"], "expected": sorted(expected), "got": got["eligibility"],  # 번호, 정책, 정답, AI 답
            "ok": ok, "danger": danger, "why": why,  # 맞았는지, 위험한 오답인지, 정답 이유
            "reasons": [f"{r['result']} {r['condition']}: {r['detail']}" for r in got["reasons"] if r["condition"] not in ("나이", "지역")],  # AI가 든 이유
        })
        print(f"  {cid} {'✅' if ok else ('🚨' if danger else '❌')} {policy['name'][:20]} | 정답 {sorted(expected)} | AI {got['eligibility']}")  # 진행 상황을 출력합니다
    return rows  # 전체 결과를 돌려줍니다


def run_rank(k: int = 5) -> list[dict]:  # 정렬(의미 검색) 시험을 돌리는 함수입니다
    rows = []  # 시험 결과를 모을 목록입니다
    all_ids = [p["policy_id"] for p in load_policies()]  # 전체 정책 번호 (백엔드 필터 없이 전체를 후보로 둠)
    for cid, query, pattern, why, scored in RANK_CASES:  # 시험 문장을 하나씩 꺼내서
        found, seen = [], set()  # 고른 정책과, 이미 나온 정책 이름을 기록할 곳입니다
        for p in load_by_ids(rank_policies({"message": query}, all_ids)[: k * 4]):  # 실제 서비스와 같은 방식(조건 뽑기 + 의미 검색 + 보정)으로 정렬해서 넉넉히 가져와
            if p["name"] in seen:  # 이름이 같은 정책(지역만 다른 같은 사업)이 이미 나왔으면
                continue  # 건너뜁니다 (화면에서도 하나로 묶어 보여주는 게 맞아서 하나로 셈)
            seen.add(p["name"])  # 이름을 기록하고
            found.append(p)  # 결과에 넣습니다
            if len(found) == k:  # k개가 모이면
                break  # 그만 찾습니다
        hits = [bool(re.search(pattern, p["name"])) for p in found]  # 정책 이름이 정답 패턴에 맞는지 확인합니다
        score = sum(hits) / k if scored else None  # 위 k개 중 정답 비율입니다 (점수 없는 문제는 None)
        rows.append({"id": cid, "query": query, "score": score, "why": why,  # 번호, 문장, 점수, 설명
                     "top": [("✅ " if h else "❌ ") + p["name"] for p, h in zip(found, hits)] if scored else [p["name"] for p in found]})  # 찾은 정책
        print(f"  {cid} {'(점수 없음)' if score is None else f'{score:.0%}'} | {query}")  # 진행 상황을 출력합니다
        if not scored:  # 점수 없는 문제는
            for p in found:  # 찾은 정책을 그대로 보여 줍니다
                print(f"      - {p['name']}")  # 사람이 보고 판단하도록 출력
    return rows  # 전체 결과를 돌려줍니다


def run_understand() -> list[dict]:  # 조건 뽑기(understood) 시험을 돌리는 함수입니다
    rows = []  # 시험 결과를 모을 목록입니다
    for cid, message, expected, why in UNDERSTAND_CASES:  # 시험 문장을 하나씩 꺼내서
        got = understand_message(message)  # AI가 뽑은 조건
        checks = {}  # 칸별 정답 여부
        for field, want in expected.items():  # 정답에 적힌 칸마다
            value = got.get(field)  # AI가 뽑은 값
            checks[field] = want in (value or []) if field == "categories" else (value in want if isinstance(want, tuple) else value == want)  # 분야는 목록에 들어 있으면 정답, 정답이 여러 개(괄호)면 그중 하나면 정답, 나머지는 값이 같아야 정답
        rows.append({"id": cid, "message": message, "why": why, "expected": expected, "got": got,  # 번호, 문장, 설명, 정답, AI 결과
                     "checks": checks, "ok": all(checks.values())})  # 칸별 결과, 전부 맞았는지
        wrong = ", ".join(f"{k}={got.get(k)} (정답 {expected[k]})" for k, v in checks.items() if not v)  # 틀린 칸과 AI 값
        print(f"  {cid} {'✅' if all(checks.values()) else '❌'} {message} → {got.get('summary', '')} / 키워드 {got.get('keywords', [])}" + (f" / 틀림: {wrong}" if wrong else ""))  # 진행 상황 출력
    return rows  # 전체 결과를 돌려줍니다


def rank_scores(rank: list[dict]) -> dict:  # 정렬 점수를 전체, 문장(R), 단어(K)로 나눠 계산하는 함수입니다
    def avg(prefix: str) -> float | None:  # 번호가 prefix로 시작하는 문제의 평균 점수 (문제가 없으면 None)
        scored = [r["score"] for r in rank if r["score"] is not None and r["id"].startswith(prefix)]  # 점수가 있는 문제만 모읍니다
        return sum(scored) / len(scored) if scored else None  # 평균을 냅니다
    return {"정렬": avg(""), "정렬(문장 R)": avg("R"), "정렬(단어 K)": avg("K")}  # 전체(예전과 같은 계산), 문장, 단어만


def pct(x: float | None, digits: int = 0) -> str:  # 점수를 %로 바꾸는 함수입니다 (문제가 없어 None이면 '-')
    return "-" if x is None else f"{x:.{digits}%}"  # 예: 0.933 → 93%


def save(judge: list[dict], rank: list[dict], seconds: float, und: list[dict] | None = None, suffix: str = "") -> Path:  # 결과를 사람이 읽기 쉬운 파일로 저장하는 함수입니다
    OUT.mkdir(exist_ok=True)  # 결과 폴더가 없으면 만듭니다
    acc = sum(r["ok"] for r in judge) / len(judge)  # 자격 판단 정확도
    danger = sum(r["danger"] for r in judge)  # 위험한 오답 수
    rs = rank_scores(rank)  # 정렬 점수 (전체, 문장 R, 단어 K)
    und = und or []  # 조건 뽑기 결과 (없으면 빈 목록)
    fields = [v for r in und for v in r["checks"].values()]  # 칸별 정답 여부를 모두 모읍니다
    u_acc = sum(fields) / len(fields) if fields else 0  # 조건 뽑기 칸별 정확도
    stamp = datetime.now().strftime("%Y%m%d_%H%M") + suffix  # 파일 이름에 쓸 시각 (반복 실행이면 _r1, _r2를 붙임)
    lines = [  # 결과 파일 내용입니다
        f"# 페르소나 테스트 결과 ({stamp})", "",  # 제목
        f"- 모델: `{settings.GEMINI_MODEL}` / 임베딩: `{settings.EMBED_MODEL}` / 생각 단계: `{settings.GEMINI_THINKING_LEVEL}` / 핵심 단어 덧붙이기: `{settings.RANK_USE_KEYWORDS}` / 키워드 보정: `{settings.RANK_KEYWORD_BOOST}`",  # 설정
        f"- **자격 판단 정확도: {acc:.0%}** ({sum(r['ok'] for r in judge)}/{len(judge)})",  # 정확도
        f"- **위험한 오답(안 되는데 '신청 가능'): {danger}건**",  # 위험한 오답
        f"- **정렬 정확도(같은 이름 정책은 하나로 묶은 위 5개 중, 사람이 정한 정답 비율): 전체 {pct(rs['정렬'])}** (문장 R {pct(rs['정렬(문장 R)'])} / 단어 K {pct(rs['정렬(단어 K)'])})",  # 정렬 점수
        f"- **조건 뽑기(understood) 정확도(칸별): {u_acc:.0%}**",  # 조건 뽑기 점수
        f"- 걸린 시간: {seconds:.0f}초", "",  # 시간
        "## 자격 판단", "", "| 번호 | 정책 | 정답 | AI | 결과 | 정답 이유 | AI가 든 이유 |", "|---|---|---|---|---|---|---|",  # 표 머리
    ]
    for r in judge:  # 자격 판단 결과를 한 줄씩
        mark = "✅" if r["ok"] else ("🚨" if r["danger"] else "❌")  # 맞음/위험/틀림 표시
        lines.append(f"| {r['id']} | {r['policy']} | {', '.join(r['expected'])} | {r['got']} | {mark} | {r['why']} | {'<br>'.join(r['reasons'])} |")  # 표 한 줄
    lines += ["", "## 정렬 (의미 검색)", ""]  # 정렬 결과 제목
    for r in rank:  # 정렬 결과를 하나씩
        score = "점수 없음" if r["score"] is None else f"{r['score']:.0%}"  # 점수 표시
        lines += [f"**{r['id']} {r['query']}** — {score} ({r['why']})", *[f"- {t}" for t in r["top"]], ""]  # 문장, 점수, 찾은 정책
    lines += ["## 조건 뽑기 (understood)", "", "| 번호 | 문장 | 정답 | AI 결과 | 결과 |", "|---|---|---|---|---|"]  # 표 머리
    for r in und:  # 조건 뽑기 결과를 한 줄씩
        got = {k: r["got"].get(k) for k in ("job_status", "education", "marital_status", "categories", "keywords", "summary")}  # 보여 줄 칸만
        lines.append(f"| {r['id']} | {r['message']} | {r['expected']} | {got} | {'✅' if r['ok'] else '❌ ' + ', '.join(k for k, v in r['checks'].items() if not v)} |")  # 표 한 줄
    path = OUT / f"result_{stamp}.md"  # 저장할 파일 경로
    path.write_text("\n".join(lines), encoding="utf-8")  # 파일로 저장합니다
    (OUT / f"result_{stamp}.json").write_text(json.dumps({"judge": judge, "rank": rank, "understand": und}, ensure_ascii=False, indent=2), encoding="utf-8")  # 비교용 원본 데이터도 저장합니다
    print(f"\n자격 판단 {acc:.0%} | 위험한 오답 {danger}건 | 정렬 {pct(rs['정렬'])} (문장 R {pct(rs['정렬(문장 R)'])} / 단어 K {pct(rs['정렬(단어 K)'])}) | 조건 뽑기 {u_acc:.0%} | {seconds:.0f}초")  # 요약을 출력합니다
    return path  # 저장한 파일 경로를 돌려줍니다


def clear_caches() -> None:  # 저장해 둔 AI 답을 비우는 함수입니다 (안 비우면 2번째부터 AI를 부르지 않고 같은 답이 나옴)
    understand_module._understand.cache_clear()  # 조건 뽑기 캐시
    judge_module._cache.clear()  # 자격 판단 캐시 (메모리)
    judge_module.DISK_CACHE = False  # 자격 판단 파일 캐시는 읽지도 쓰지도 않습니다 (서버를 돌리며 쌓인 결과로 점수가 부풀지 않게)


def run_once(suffix: str = "") -> dict:  # 시험 전체를 한 번 돌리고 점수를 돌려주는 함수입니다
    t = time.time()  # 시작 시각
    print("[자격 판단]")  # 1부 제목
    judge = run_judge()  # 자격 판단 시험
    print("\n[조건 뽑기]")  # 2부 제목
    und = run_understand()  # 조건 뽑기 시험
    print("\n[정렬]")  # 3부 제목
    rank = run_rank()  # 정렬 시험
    print("결과 파일:", save(judge, rank, time.time() - t, und, suffix))  # 결과를 저장하고 경로를 알려 줍니다
    fields = [v for r in und for v in r["checks"].values()]  # 조건 뽑기 칸별 정답 여부
    return {  # 회차 요약입니다
        "자격 판단": sum(r["ok"] for r in judge) / len(judge), "위험한 오답": sum(r["danger"] for r in judge),  # 판단 점수, 위험한 오답 수
        **rank_scores(rank), "조건 뽑기": sum(fields) / len(fields),  # 정렬(전체, 문장 R, 단어 K), 조건 뽑기 점수
        "wrong": [r["id"] for r in judge + und if not r["ok"]],  # 틀린 문제 번호 (자격 판단, 조건 뽑기)
    }


def summary(results: list[dict]) -> str:  # 여러 번 돌린 점수를 글로 정리하는 함수입니다
    n = len(results)  # 반복 횟수
    lines = [f"# {n}번 반복 결과", "", "| 항목 | " + " | ".join(f"{i}회" for i in range(1, n + 1)) + " | 평균 | 최저 | 최고 |", "|---" * (n + 4) + "|"]  # 표 머리
    for name in ("자격 판단", "정렬", "정렬(문장 R)", "정렬(단어 K)", "조건 뽑기"):  # 점수 항목마다
        v = [r[name] for r in results]  # 회차별 점수
        if None in v:  # 그 종류의 문제가 없으면
            continue  # 줄을 만들지 않습니다
        lines.append(f"| {name} | " + " | ".join(pct(x) for x in v) + f" | {pct(sum(v) / n, 1)} | {pct(min(v))} | {pct(max(v))} |")  # 표 한 줄
    danger = [r["위험한 오답"] for r in results]  # 회차별 위험한 오답 수
    lines.append("| 위험한 오답 | " + " | ".join(f"{x}건" for x in danger) + f" | {sum(danger) / n:.1f}건 | {min(danger)}건 | {max(danger)}건 |")  # 표 한 줄
    wrong = sorted({i for r in results for i in r["wrong"]})  # 한 번이라도 틀린 문제
    lines += ["", "한 번이라도 틀린 문제: " + (", ".join(f"{i} ({n}번 중 {sum(i in r['wrong'] for r in results)}번 틀림)" for i in wrong) or "없음")]  # 흔들리는 문제를 알려 줍니다
    return "\n".join(lines)  # 글로 합칩니다


FULL_AGE = 27  # 전수 점검 사용자의 기본 나이 (나머지 조건은 모두 '모름')
FULL_CHUNK = 10  # 한 번에 판단할 정책 수 (백엔드 한 페이지와 같음)
FULL_WORKERS = 2  # 동시에 판단할 페이지 수 (페이지 안에서도 2개씩 묶어 동시에 보내므로 최대 약 10개 요청이 동시에 나감)
FULL_SEED = 1203  # 정책 순서를 섞는 씨앗 (같은 --limit이면 매번 같은 정책을 점검)


def _region_names() -> dict[str, str]:  # {지역 코드: '시·도 시·군·구' 이름} (전수 점검 사용자의 거주지 문장용)
    data = json.loads((settings.ROOT_DIR / "backend" / "app" / "data" / "regions.json").read_text(encoding="utf-8"))  # 백엔드 지역 목록 (읽기만)
    names = {}  # 결과
    for sido in data:  # 시·도마다
        names[sido["code"] + "000"] = sido["name"]  # 시·도 전체 코드 (예: 30000)
        for s in sido["sigungu"]:  # 시·군·구마다
            names[s["code"]] = f"{sido['name']} {s['name']}"  # 예: '서울특별시 은평구'
            if s.get("parent"):  # 구가 있는 시의 구면 (예: 천안시 동남구, 상위 코드 44130)
                names.setdefault(s["parent"], f"{sido['name']} {s['name'].split()[0]}")  # 상위 시 이름도 만듭니다 (예: '충청남도 천안시')
    return names


def _region_name(names: dict[str, str], code: str) -> str:  # 지역 코드 → 이름 (목록에 없는 옛 코드는 시·도 이름으로)
    return names.get(code) or names.get(code[:2] + "000", "")  # 예: 인천 옛 코드 28110 → '인천광역시'


def _check_age(p: dict, fixed: bool) -> int | None:  # 전수 점검 사용자의 나이 (정책 나이 조건 안의 값, 맞는 값이 없으면 None)
    lo, hi = p["min_age"], p["max_age"]  # 정책 나이 조건 (없으면 None)
    if (lo is None or lo <= FULL_AGE) and (hi is None or hi >= FULL_AGE):  # 27세가 범위 안이면
        return FULL_AGE  # 27세
    if fixed:  # 27세 고정 방식이면
        return None  # 백엔드가 후보에서 빼므로 점검하지 않습니다
    if lo is not None and hi is not None:  # 범위가 양쪽 다 있으면
        return (lo + hi) // 2  # 가운데 값 (예: 34~49세 → 41세)
    return lo if lo is not None else hi  # 한쪽만 있으면 그 끝 값 (예: 30세 이상 → 30세)


def _ids_in(path: str) -> list[str]:  # 예전 결과 파일에서 '신청 가능'이었던 정책 번호를 읽습니다 (--recheck용)
    import re  # 글에서 번호를 찾기 위한 모듈

    return re.findall(r"^### .+? \(`(\d+)`", Path(path).read_text(encoding="utf-8"), re.M)  # '### 이름 (`번호`, 지역, 나이)' 줄의 번호


def full_check(limit: int | None, fixed_age: bool = False, only_ids: list[str] | None = None) -> None:  # 조건을 모르는 사용자에게 '신청 가능'이 나오는지 글 조건이 있는 정책 전체를 점검합니다
    from concurrent.futures import ThreadPoolExecutor  # 여러 페이지를 동시에 판단하기 위한 도구
    import random  # 정책 순서를 섞기 위한 모듈

    from sqlalchemy import create_engine, text  # 정책 지역을 DB에서 읽기 위한 도구

    from .. import usage  # 호출 기록 파일 (비용 계산용)
    from ..judge import needs_ai  # 글 조건이 있어 AI가 읽어야 하는 정책인지

    clear_caches()  # 메모리 캐시를 비우고 파일 캐시도 끕니다 (예전 판단을 재사용하지 않게)
    with create_engine(settings.DATABASE_URL).connect() as conn:  # DB에서
        ids = [r[0] for r in conn.execute(text("SELECT policy_id FROM policies ORDER BY policy_id"))]  # 전체 정책 번호
        region = dict(conn.execute(text("SELECT policy_id, MIN(region_code) FROM policy_regions GROUP BY policy_id")).all())  # 정책마다 대표 지역 하나 (전국 정책은 가장 앞 코드)
    names = _region_names()  # 지역 이름
    targets = [p for p in load_by_ids(only_ids or ids) if needs_ai(p) and _check_age(p, fixed_age) is not None]  # 글 조건이 있는 정책 (27세 고정이면 27세가 맞는 것만)
    random.Random(FULL_SEED).shuffle(targets)  # 지역·번호가 한쪽으로 몰리지 않게 섞습니다 (씨앗이 같아 매번 같은 순서)
    targets = targets[:limit] if limit else targets  # --limit만큼만
    age_note = f"나이 {FULL_AGE}세 고정" if fixed_age else f"나이는 정책 나이 조건 안의 값({FULL_AGE}세가 범위 밖이면 범위 가운데 값)"  # 사용자 나이 설명
    print(f"[위험 오답 전수 점검] 글 조건이 있는 정책 {len(targets)}개를 판단합니다 (사용자 조건: {age_note}, 지역은 정책 지역, 나머지 모름)")

    by_page: dict[tuple[str, int], list[dict]] = {}  # 지역과 나이가 같은 정책끼리 모아 한 페이지처럼 판단합니다 (같은 사용자 조건으로 묶이게)
    for p in targets:  # 정책마다
        by_page.setdefault((region.get(p["policy_id"], ""), _check_age(p, fixed_age)), []).append(p)  # 대표 지역·나이별로
    pages = [(key, ps[i : i + FULL_CHUNK]) for key, ps in by_page.items() for i in range(0, len(ps), FULL_CHUNK)]  # 10개씩 페이지로

    def judge_page(page) -> list[tuple[dict, dict]]:  # 한 페이지를 판단합니다
        (code, age), ps = page  # (지역 코드, 나이), 정책들
        profile = {"age": age, "region_code": code, "region_name": _region_name(names, code)}  # 나이와 지역만 아는 사용자
        inputs = [{**p, "rule_checks": MET, "documents": []} for p in ps]  # 나이·지역은 백엔드가 '충족'으로 판정했다고 둡니다
        out = {r["policy_id"]: r for r in judge_policies(profile, inputs)}  # 판단
        return [(p, out[p["policy_id"]], profile) for p in ps]

    lines0 = sum(1 for _ in usage.LOG_FILE.open(encoding="utf-8")) if usage.LOG_FILE.exists() else 0  # 점검 전 호출 기록 줄 수
    t = time.time()  # 시작 시각
    rows = []  # (정책, 판단 결과, 사용자)
    with ThreadPoolExecutor(max_workers=FULL_WORKERS) as pool:  # 페이지 몇 개씩 동시에
        for n, part in enumerate(pool.map(judge_page, pages), 1):  # 페이지가 끝날 때마다
            rows += part  # 모으고
            if n % 5 == 0 or n == len(pages):  # 가끔 진행 상황을 출력합니다
                print(f"  {len(rows)}/{len(targets)} 판단 완료 ({time.time() - t:.0f}초)")
    calls = [json.loads(l) for l in usage.LOG_FILE.open(encoding="utf-8")][lines0:] if usage.LOG_FILE.exists() else []  # 이번 점검의 호출 기록
    calls = [c for c in calls if c["kind"] == "자격 판단"]  # 자격 판단 호출만
    tin, tout = sum(c["input_tokens"] or 0 for c in calls), sum(c["output_tokens"] or 0 for c in calls)  # 토큰 합
    won = (tin * 0.30 + tout * 2.50) / 1e6 * 1400  # 비용 (원)
    failed = sum(not c["ok"] for c in calls)  # 실패한 호출 수

    danger = [(p, r, prof) for p, r, prof in rows if r["eligibility"] == "eligible"]  # 조건을 모르는데 '신청 가능' = 위험한 오답
    count = {k: sum(r["eligibility"] == k for _, r, _ in rows) for k in ("eligible", "check_needed", "ineligible")}  # 판단별 개수
    rate = len(danger) / len(rows) if rows else 0  # 비율
    stamp = datetime.now().strftime("%Y%m%d_%H%M")  # 파일 이름용 시각
    lines = [f"# 위험 오답 전수 점검 ({stamp})", "",
             f"- 사용자: {age_note}, 지역은 정책 지역, 결혼·취업·학력·소득·가구원 수는 모름",
             "- 대상: 글 조건이 있는 정책(needs_ai)" + (" 중 27세가 나이 조건에 맞는 것" if fixed_age else " 전부") + (f" 중 다시 점검할 {len(targets)}개" if only_ids else "") + ", 파일 캐시 끔",
             f"- 모델: {settings.GEMINI_MODEL}", f"- **{len(rows)}개 중 위험한 오답 {len(danger)}건 ({rate:.1%})**",
             f"- 판단: 신청 가능 {count['eligible']} / 확인 필요 {count['check_needed']} / 신청 불가 {count['ineligible']}",
             f"- 자격 판단 호출 {len(calls)}번 (실패 {failed}번), 입력 {tin:,} / 출력 {tout:,} 토큰, 약 {won:,.0f}원, {time.time() - t:.0f}초", "",
             "## 위험한 오답 목록", ""]
    for p, r, prof in danger:  # 오답마다
        lines += [f"### {p['name']} (`{p['policy_id']}`, {prof['region_name'] or '지역 모름'}, {prof['age']}세)", "", "판단 이유:",
                  *[f"- {x['result']} {x['condition']}: {x['detail']}" for x in r["reasons"]], "",
                  f"근거 문장: {r['source_text'] or '(없음)'}", "",
                  "글 조건 원문:", *[f"- {k}: {clean_text}" for k in ("income_text", "extra_qualification", "excluded_targets") if (clean_text := (p.get(k) or "").strip())], ""]
    OUT.mkdir(exist_ok=True)  # 결과 폴더
    path = OUT / f"full_check_{stamp}.md"  # 결과 파일
    path.write_text("\n".join(lines), encoding="utf-8")  # 저장
    print(f"\n{len(rows)}개 중 위험한 오답 {len(danger)}건 ({rate:.1%}) | 신청 가능 {count['eligible']} / 확인 필요 {count['check_needed']} / 신청 불가 {count['ineligible']}")
    print(f"자격 판단 호출 {len(calls)}번 (실패 {failed}번), 입력 {tin:,} / 출력 {tout:,} 토큰, 약 {won:,.1f}원 (1개당 {won / max(1, len(rows)):.2f}원), {time.time() - t:.0f}초")
    print("결과 파일:", path)


def positive(value: str) -> int:  # --runs에 1 이상의 숫자만 받게 하는 함수입니다
    n = int(value)  # 숫자로 바꿉니다
    if n < 1:  # 0이나 음수면
        raise argparse.ArgumentTypeError("1 이상이어야 합니다")  # 안내하고 멈춥니다
    return n  # 숫자를 돌려줍니다


if __name__ == "__main__":  # 'python -m ai.eval.run'으로 실행했을 때만 아래가 돌아갑니다
    parser = argparse.ArgumentParser(description="페르소나 테스트")  # 실행 옵션을 읽을 준비를 합니다
    parser.add_argument("--understand-only", action="store_true", help="조건 뽑기 시험만 돌립니다 (Gemini 호출이 적음)")  # 조건 뽑기만
    parser.add_argument("--runs", type=positive, default=1, help="반복 횟수 (기본 1)")  # 반복 횟수 옵션
    parser.add_argument("--full-check", action="store_true", help="조건을 모르는 사용자로 글 조건 정책 전체를 판단해 위험한 오답(신청 가능)을 셉니다")  # 전수 점검
    parser.add_argument("--limit", type=positive, default=None, help="--full-check에서 점검할 정책 수 (기본 전체)")  # 점검 개수
    parser.add_argument("--fixed-age", action="store_true", help="--full-check 사용자 나이를 27세로 고정 (27세가 안 맞는 정책은 빼고 점검)")  # 예전 방식
    parser.add_argument("--recheck", metavar="결과파일", help="--full-check 예전 결과 파일에서 '신청 가능'이었던 정책만 다시 판단")  # 다시 점검
    args = parser.parse_args()  # 옵션을 읽습니다
    if args.understand_only:  # 조건 뽑기만
        clear_caches()
        und = run_understand()
        fields = [v for r in und for v in r["checks"].values()]
        print(f"\n조건 뽑기 {sum(fields) / len(fields):.0%} (칸별) | 문제 {sum(r['ok'] for r in und)}/{len(und)} 맞음 | 틀린 문제: {', '.join(r['id'] for r in und if not r['ok']) or '없음'}")
        raise SystemExit
    if args.full_check:  # 전수 점검이면
        full_check(args.limit, args.fixed_age, _ids_in(args.recheck) if args.recheck else None)  # 점검만 하고
        raise SystemExit  # 끝냅니다 (보통 시험은 돌리지 않음)
    runs = args.runs  # 반복 횟수를 읽습니다
    results = []  # 회차별 점수를 모을 곳
    for i in range(1, runs + 1):  # 정한 횟수만큼
        if runs > 1:  # 여러 번 돌릴 때만
            print(f"\n===== {i}/{runs}회 =====")  # 몇 번째인지 출력합니다
        clear_caches()  # 이전 회차의 답을 재사용하지 않게 비웁니다
        results.append(run_once(f"_r{i}" if runs > 1 else ""))  # 한 번 돌리고 점수를 모읍니다
    if runs > 1:  # 여러 번 돌렸으면
        text = summary(results)  # 점수를 정리해서
        path = OUT / f"summary_{datetime.now():%Y%m%d_%H%M}_runs{runs}.md"  # 요약 파일 경로
        path.write_text(text, encoding="utf-8")  # 저장하고
        print("\n" + text)  # 출력합니다
        print("요약 파일:", path)  # 경로를 알려 줍니다
