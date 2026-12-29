"""MODANO FastAPI application entry point."""

from __future__ import annotations

import logging
import time

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import get_settings
from app.errors import AppError
from app.logging_config import configure_logging
from app.routes_account import router as account_router
from app.routes_auth import router as auth_router
from app.routes_cart import cart_router
from app.routes_catalog import catalog_router
from app.routes_designs import designs_router
from app.routes_palette import palette_router
from app.routes_garment_images import garment_media_router, garment_router
from app.routes_orders import orders_router
from app.routes_shop import shop_router
from app.routes_sizing import sizing_router
from app.routes_color_analysis import color_analysis_router
from app.routes_jobs import jobs_router
from app.routes_ai import ai_router
from app.routes_tailor import tailor_router
from app.routes_photos import media_router, photo_router
from app.routes_profile import router as profile_router
from app.routes_seller_products import seller_router
from app.routes_thrift import seller_thrift_router, thrift_router
from app.routes_wallet import wallet_router

logger = logging.getLogger("modano.api")

_STATUS_CODES = {
    400: "bad_request",
    401: "unauthorized",
    403: "forbidden",
    404: "not_found",
    405: "method_not_allowed",
    409: "conflict",
    422: "validation_error",
    429: "rate_limited",
}


def error_response(status_code: int, code: str, message: str) -> JSONResponse:
    content = {"error": {"code": code, "message": message}}
    return JSONResponse(status_code=status_code, content=content)


def create_app() -> FastAPI:
    configure_logging()
    settings = get_settings()
    app = FastAPI(
        title="MODANO Couture AI API",
        version="0.1.0",
        docs_url="/docs",
        openapi_url="/openapi.json",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        started = time.perf_counter()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
            return response
        finally:
            logger.info(
                "request",
                extra={
                    "method": request.method,
                    "path": request.url.path,
                    "status": status,
                    "duration_ms": round((time.perf_counter() - started) * 1000, 2),
                },
            )

    @app.exception_handler(AppError)
    async def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        return error_response(exc.status_code, exc.code, exc.message)

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = _STATUS_CODES.get(exc.status_code, "http_error")
        message = str(exc.detail) if exc.detail else "Request failed."
        return error_response(exc.status_code, code, message)

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        first = exc.errors()[0] if exc.errors() else None
        location = ".".join(str(part) for part in first.get("loc", [])[1:]) if first else ""
        detail = first.get("msg", "Invalid input.") if first else "Invalid input."
        message = f"{location}: {detail}" if location else detail
        return error_response(422, "validation_error", message)

    @app.exception_handler(Exception)
    async def handle_unexpected(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("unhandled_exception", exc_info=exc)
        return error_response(500, "internal_error", "An unexpected error occurred.")

    @app.get("/health", tags=["system"])
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "modano-api", "version": app.version}

    app.include_router(auth_router, prefix=settings.api_prefix)
    app.include_router(profile_router, prefix=settings.api_prefix)
    app.include_router(photo_router, prefix=settings.api_prefix)
    app.include_router(media_router, prefix=settings.api_prefix)
    app.include_router(garment_router, prefix=settings.api_prefix)
    app.include_router(garment_media_router, prefix=settings.api_prefix)
    app.include_router(catalog_router, prefix=settings.api_prefix)
    app.include_router(seller_router, prefix=settings.api_prefix)
    app.include_router(thrift_router, prefix=settings.api_prefix)
    app.include_router(seller_thrift_router, prefix=settings.api_prefix)
    app.include_router(designs_router, prefix=settings.api_prefix)
    app.include_router(palette_router, prefix=settings.api_prefix)
    app.include_router(cart_router, prefix=settings.api_prefix)
    app.include_router(wallet_router, prefix=settings.api_prefix)
    app.include_router(orders_router, prefix=settings.api_prefix)
    app.include_router(shop_router, prefix=settings.api_prefix)
    app.include_router(sizing_router, prefix=settings.api_prefix)
    app.include_router(color_analysis_router, prefix=settings.api_prefix)
    app.include_router(jobs_router, prefix=settings.api_prefix)
    app.include_router(ai_router, prefix=settings.api_prefix)
    app.include_router(tailor_router, prefix=settings.api_prefix)
    app.include_router(account_router, prefix=settings.api_prefix)
    return app


app = create_app()
