"""Dependency autentikasi API token untuk GAWI File Uploader."""

from __future__ import annotations

import secrets
from typing import Optional

from fastapi import Depends, Header, HTTPException, Query, status

from app.config import Settings, get_settings


def _extract_token(
    authorization: Optional[str],
    x_api_token: Optional[str],
    query_token: Optional[str],
    allow_query_token: bool,
) -> Optional[str]:
    """Mengambil token dari header Authorization Bearer, X-API-Token, atau query opsional."""
    if authorization:
        parts = authorization.strip().split(" ", 1)
        if len(parts) == 2 and parts[0].lower() == "bearer" and parts[1].strip():
            return parts[1].strip()

    if x_api_token and x_api_token.strip():
        return x_api_token.strip()

    if allow_query_token and query_token and query_token.strip():
        return query_token.strip()

    return None


def verify_api_token(
    authorization: Optional[str] = Header(default=None),
    x_api_token: Optional[str] = Header(default=None, alias="X-API-Token"),
    token: Optional[str] = Query(default=None),
    settings: Settings = Depends(get_settings),
) -> str:
    """Memvalidasi API token secara aman (constant-time) sebelum mengakses endpoint file."""
    if not settings.api_tokens:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Konfigurasi API_TOKENS belum diatur pada server.",
        )

    provided_token = _extract_token(
        authorization=authorization,
        x_api_token=x_api_token,
        query_token=token,
        allow_query_token=settings.allow_query_token,
    )

    if not provided_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token autentikasi diperlukan. Kirim melalui header Authorization: Bearer <token> atau X-API-Token.",
        )

    is_valid = any(
        secrets.compare_digest(provided_token, valid_token)
        for valid_token in settings.api_tokens
    )
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token autentikasi tidak valid.",
        )

    return provided_token
