from flask import jsonify
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    def __init__(self, error: str, message: str, status: int = 400):
        super().__init__(message)
        self.error = error
        self.message = message
        self.status = status


def invalid(message: str) -> ApiError:
    return ApiError("INVALID_REQUEST", message, 400)


def not_found(message: str) -> ApiError:
    return ApiError("NOT_FOUND", message, 404)


def unauthorized(message: str) -> ApiError:
    return ApiError("UNAUTHORIZED", message, 401)


def email_taken(message: str) -> ApiError:
    return ApiError("EMAIL_TAKEN", message, 409)


_HTTP_CODES = {
    400: "INVALID_REQUEST",
    401: "UNAUTHORIZED",
    404: "NOT_FOUND",
    405: "METHOD_NOT_ALLOWED",
    413: "PAYLOAD_TOO_LARGE",
    415: "INVALID_REQUEST",
    429: "TOO_MANY_REQUESTS",
}

# werkzeug 기본 문구 대신 쓴다. 429 기본 문구는 '5 per 1 minute' 같은 영어다
_HTTP_MESSAGES = {
    413: "요청 본문이 너무 큽니다.",
    429: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
}


def register_error_handlers(app):
    @app.errorhandler(ApiError)
    def _api_error(e: ApiError):
        return jsonify(error=e.error, message=e.message), e.status

    @app.errorhandler(HTTPException)
    def _http_error(e: HTTPException):
        code = _HTTP_CODES.get(e.code, "HTTP_ERROR")
        return jsonify(error=code, message=_HTTP_MESSAGES.get(e.code, e.description)), e.code

    @app.errorhandler(Exception)
    def _unexpected(e: Exception):
        app.logger.exception("처리되지 않은 오류")
        return jsonify(error="INTERNAL_ERROR", message="서버 내부 오류가 발생했습니다."), 500
