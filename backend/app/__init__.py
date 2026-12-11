from flask import Flask
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix

from .config import Config


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)
    app.json.ensure_ascii = False
    app.json.sort_keys = False
    if app.config["PROXY_COUNT"]:
        # 프록시가 X-Forwarded-For에 적어 준 실제 접속 IP를 쓴다. 횟수 제한이 IP별로 세기 때문이다
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=app.config["PROXY_COUNT"])

    from .extensions import db, limiter

    db.init_app(app)
    limiter.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})

    from . import models  # noqa: F401
    from .api import bp as api_bp
    from .cli import register_cli
    from .errors import register_error_handlers

    app.register_blueprint(api_bp)
    register_error_handlers(app)
    register_cli(app)
    return app
