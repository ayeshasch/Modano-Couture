"""Typed application errors mapped to the standard API error envelope."""

from __future__ import annotations


class AppError(Exception):
    def __init__(self, status_code: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def not_found(message: str = "Resource not found.") -> AppError:
    return AppError(404, "not_found", message)


def forbidden(message: str = "You do not have access to this resource.") -> AppError:
    return AppError(403, "forbidden", message)


def unauthorized(message: str = "Sign in required.") -> AppError:
    return AppError(401, "unauthorized", message)


def bad_request(code: str, message: str) -> AppError:
    return AppError(400, code, message)


def conflict(code: str, message: str) -> AppError:
    return AppError(409, code, message)


def unprocessable(code: str, message: str) -> AppError:
    return AppError(422, code, message)
