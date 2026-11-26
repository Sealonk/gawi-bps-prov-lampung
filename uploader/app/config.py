"""Konfigurasi aplikasi GAWI File Uploader berbasis environment (.env)."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _parse_csv(raw: str, *, lowercase: bool = False) -> tuple[str, ...]:
    """Memecah string dipisahkan koma menjadi tuple yang bersih."""
    items = [item.strip() for item in raw.split(",") if item.strip()]
    if lowercase:
        items = [item.lower().lstrip(".") for item in items]
    return tuple(items)


def _parse_bool(raw: str, default: bool = False) -> bool:
    """Mengonversi string environment menjadi boolean."""
    if not raw:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    """Kumpulan konfigurasi runtime aplikasi uploader."""

    app_name: str = "GAWI File Uploader"
    app_env: str = "development"
    app_host: str = "0.0.0.0"
    app_port: int = 8001
    root_path: str = ""
    storage_root: Path = field(default_factory=lambda: (BASE_DIR / "storage").resolve())
    api_tokens: tuple[str, ...] = ("gawi-dev-secret-token-ubah-di-production",)
    allow_query_token: bool = False
    max_image_size_kb: int = 500
    max_pdf_size_kb: int = 1024
    max_other_size_kb: int = 1024
    max_zip_size_kb: int = 32768
    allowed_extensions: tuple[str, ...] = (
        "pdf",
        "jpg",
        "jpeg",
        "png",
        "webp",
        "doc",
        "docx",
        "xls",
        "xlsx",
        "ppt",
        "pptx",
        "zip",
    )
    cors_origins: tuple[str, ...] = ("*",)

    def max_size_kb_for_ext(self, ext: str) -> int:
        """Mengembalikan batas ukuran maksimum (KB) sesuai jenis file."""
        clean_ext = ext.lower().lstrip(".")
        if clean_ext in {"jpg", "jpeg", "png", "webp"}:
            return self.max_image_size_kb
        if clean_ext == "pdf":
            return self.max_pdf_size_kb
        if clean_ext == "zip":
            return self.max_zip_size_kb
        return self.max_other_size_kb

    def max_size_bytes_for_ext(self, ext: str) -> int:
        """Mengembalikan batas ukuran maksimum (byte) sesuai jenis file."""
        return self.max_size_kb_for_ext(ext) * 1024


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Membaca konfigurasi dari environment dan menyimpannya dalam cache."""
    raw_storage = os.getenv("STORAGE_ROOT", "./storage").strip()
    storage_path = Path(raw_storage)
    if not storage_path.is_absolute():
        storage_path = (BASE_DIR / storage_path).resolve()
    else:
        storage_path = storage_path.resolve()

    api_tokens = _parse_csv(
        os.getenv("API_TOKENS", "gawi-dev-secret-token-ubah-di-production")
    )
    allowed_extensions = _parse_csv(
        os.getenv(
            "ALLOWED_EXTENSIONS",
            "pdf,jpg,jpeg,png,webp,doc,docx,xls,xlsx,ppt,pptx,zip",
        ),
        lowercase=True,
    )
    cors_origins = _parse_csv(os.getenv("CORS_ORIGINS", "*"))

    raw_root_path = os.getenv("APP_ROOT_PATH", "").strip().rstrip("/")
    if raw_root_path and not raw_root_path.startswith("/"):
        raw_root_path = f"/{raw_root_path}"

    return Settings(
        app_name=os.getenv("APP_NAME", "GAWI File Uploader").strip(),
        app_env=os.getenv("APP_ENV", "development").strip(),
        app_host=os.getenv("APP_HOST", "0.0.0.0").strip(),
        app_port=int(os.getenv("APP_PORT", "8001")),
        root_path=raw_root_path,
        storage_root=storage_path,
        api_tokens=api_tokens,
        allow_query_token=_parse_bool(os.getenv("ALLOW_QUERY_TOKEN", "false")),
        max_image_size_kb=int(os.getenv("MAX_IMAGE_SIZE_KB", "500")),
        max_pdf_size_kb=int(os.getenv("MAX_PDF_SIZE_KB", "1024")),
        max_other_size_kb=int(os.getenv("MAX_OTHER_SIZE_KB", "1024")),
        max_zip_size_kb=int(os.getenv("MAX_ZIP_SIZE_KB", "32768")),
        allowed_extensions=allowed_extensions,
        cors_origins=cors_origins or ("*",),
    )
