import logging

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from sqlalchemy.exc import TimeoutError as SATimeoutError

log = logging.getLogger("app.errors")


class AppError(Exception):
    """Raise from services; rendered as {"error": {"code", "message"}}."""

    def __init__(self, status_code: int, code: str, message: str):
        self.status_code = status_code
        self.code = code
        self.message = message


def not_found(what: str = "Resource") -> AppError:
    return AppError(status.HTTP_404_NOT_FOUND, "not_found", f"{what} not found")


def forbidden(message: str = "You don't have permission to do that") -> AppError:
    return AppError(status.HTTP_403_FORBIDDEN, "forbidden", message)


def conflict(code: str, message: str) -> AppError:
    return AppError(status.HTTP_409_CONFLICT, code, message)


def bad_request(code: str, message: str) -> AppError:
    return AppError(status.HTTP_400_BAD_REQUEST, code, message)


def _body(code: str, message: str, details: object | None = None) -> dict:
    err: dict = {"code": code, "message": message}
    if details is not None:
        err["details"] = details
    return {"error": err}


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app_error(_: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content=_body(exc.code, exc.message))

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        details = [
            {"field": ".".join(str(p) for p in e["loc"][1:]) or None, "message": e["msg"]} for e in exc.errors()
        ]
        return JSONResponse(status_code=422, content=_body("validation_error", "Some fields are invalid", details))

    @app.exception_handler(IntegrityError)
    async def _integrity(_: Request, exc: IntegrityError) -> JSONResponse:
        log.warning("integrity error: %s", exc.orig)
        return JSONResponse(status_code=409, content=_body("conflict", "That conflicts with existing data"))

    @app.exception_handler(SATimeoutError)
    async def _busy(_: Request, exc: SATimeoutError) -> JSONResponse:
        # Every DB connection is busy: tell the client to retry instead of a generic 500.
        log.warning("database pool exhausted: %s", exc)
        return JSONResponse(status_code=503, headers={"Retry-After": "3"}, content=_body("busy", "The site is very busy right now — please try again in a moment."))

    @app.exception_handler(Exception)
    async def _unhandled(_: Request, exc: Exception) -> JSONResponse:
        log.exception("unhandled error", exc_info=exc)
        return JSONResponse(status_code=500, content=_body("server_error", "Something went wrong"))
