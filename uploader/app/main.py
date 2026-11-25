"""Entry point utama aplikasi FastAPI GAWI File Uploader."""

from __future__ import annotations

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routes import router


def create_app() -> FastAPI:
    """Membangun dan mengonfigurasi instance FastAPI."""
    settings = get_settings()
    settings.storage_root.mkdir(parents=True, exist_ok=True)

    application = FastAPI(
        title=settings.app_name,
        description=(
            "Layanan microservice penyimpanan file terpusat GAWI App "
            "dengan struktur direktori berbasis fitur, satuan kerja, dan tahun."
        ),
        version="1.0.0",
        root_path=settings.root_path,
        docs_url="/docs" if settings.app_env != "production" else None,
        redoc_url="/redoc" if settings.app_env != "production" else None,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    @application.exception_handler(HTTPException)
    async def http_exception_handler(_: Request, exc: HTTPException) -> JSONResponse:
        """Menyeragamkan format error HTTP sesuai standar API GAWI."""
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "status": "error",
                "message": str(exc.detail),
                "data": None,
                "errors": None,
            },
        )

    @application.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _: Request, exc: RequestValidationError
    ) -> JSONResponse:
        """Menyeragamkan format error validasi payload request."""
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={
                "status": "error",
                "message": "Data request tidak valid.",
                "data": None,
                "errors": exc.errors(),
            },
        )

    application.include_router(router)
    return application


app = create_app()
