import os

from app import create_app
from app.cli import prepare_database

app = create_app()

LOCAL_HOSTS = ("127.0.0.1", "localhost", "::1")

if __name__ == "__main__":
    # 기본은 이 PC에서만 접속된다. 프론트(vite)도 127.0.0.1:5000으로 넘겨서 개발에는 이걸로 충분하다.
    # 다른 기기에서 접속해야 하면 .env에 HOST=0.0.0.0 을 넣는다
    host = os.getenv("HOST", "127.0.0.1")
    debug = os.getenv("FLASK_DEBUG", "1") == "1"
    if debug and host not in LOCAL_HOSTS:
        # debug 모드는 코드 자동 재시작과 함께 디버거도 켠다. 밖에서 접속되는 주소로 열면 안 되므로 끈다
        print(f"[주의] HOST={host} 로 열어서 debug 모드를 끔 (코드를 고치면 서버를 직접 다시 켜야 함)")
        debug = False
    # debug 모드에서는 이 파일이 두 번 실행되므로 첫 프로세스에서만 DB를 준비한다
    if os.environ.get("WERKZEUG_RUN_MAIN") != "true":
        with app.app_context():
            prepare_database()
    app.run(host=host, port=int(os.getenv("PORT", "5000")), debug=debug)
