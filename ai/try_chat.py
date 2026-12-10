# AI 상담 응답을 직접 보는 스크립트입니다 (백엔드를 켠 상태에서 실행: python -m ai.try_chat)
# 화면에는 아직 안 보이는 conditions(찾은 조건)와 quick_replies(대답 버튼)까지 출력합니다
import json  # 요청·응답을 JSON으로 다루기 위한 모듈입니다
import sys  # 명령줄에서 질문을 받기 위한 모듈입니다
import urllib.request  # 서버에 요청을 보내기 위한 모듈입니다 (추가 설치 없음)

URL = "http://127.0.0.1:5000/api/chat"  # 백엔드 챗봇 주소
QUESTIONS = sys.argv[1:] or ["월세 지원 뭐 있어?", "성남시 분당구, 23살", "집 없어요"]  # 보낼 말 (명령줄에 쓰면 그걸 씀)


def ask(question: str, history: list[dict]) -> dict:  # 질문 하나를 보내고 응답을 받습니다
    body = json.dumps({"question": question, "history": history}).encode("utf-8")
    req = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    history: list[dict] = []
    for q in QUESTIONS:
        res = ask(q, history)
        print("=" * 70)
        print("나:", q)
        print("-" * 70)
        print(res.get("answer", ""))
        print("-" * 70)
        print("conditions (찾은 조건, 화면에서 칩으로):")
        for c in res.get("conditions") or []:
            print(f"   [{c['label']}: {c['value']}]   (key={c['key']})")
        if not res.get("conditions"):
            print("   (없음)")
        print("quick_replies (대답 버튼):", res.get("quick_replies") or "(없음)")
        print("sources (근거 정책):", [s.get("name") for s in res.get("sources") or []])
        history += [{"role": "user", "content": q}, {"role": "assistant", "content": res.get("answer", "")}]


if __name__ == "__main__":
    main()
