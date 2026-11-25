"""
passenger_wsgi.py — Entrypoint untuk deployment di cPanel (Phusion Passenger).
Mengonversi aplikasi ASGI (FastAPI) menjadi WSGI menggunakan a2wsgi,
sekaligus menangani deteksi HTTPS dan sub-path (/storage).
"""

from __future__ import annotations

import os
import sys

# Tambahkan direktori root proyek ke sys.path agar import 'app.*' selalu ditemukan di cPanel
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from a2wsgi import ASGIMiddleware
    from app.config import get_settings
    from app.main import app

    # Konversi FastAPI (ASGI) menjadi WSGI yang kompatibel dengan Passenger cPanel
    _asgi_app = ASGIMiddleware(app)

    def application(environ, start_response):
        # 1. Deteksi HTTPS di cPanel / Reverse Proxy agar URL yang dihasilkan menggunakan https://
        if (
            environ.get("HTTP_X_FORWARDED_PROTO") == "https"
            or environ.get("HTTPS") == "on"
            or environ.get("SERVER_PORT") == "443"
            or environ.get("HTTP_X_FORWARDED_SSL") == "on"
        ):
            environ["wsgi.url_scheme"] = "https"
            environ["HTTP_X_FORWARDED_PROTO"] = "https"

        # 2. Normalisasi sub-path (/storage) jika Passenger meneruskan prefix di PATH_INFO
        root_path = get_settings().root_path
        if root_path:
            path_info = environ.get("PATH_INFO", "")
            script_name = environ.get("SCRIPT_NAME", "")
            if not script_name and (
                path_info == root_path or path_info.startswith(f"{root_path}/")
            ):
                environ["SCRIPT_NAME"] = root_path
                environ["PATH_INFO"] = path_info[len(root_path):] or "/"

        return _asgi_app(environ, start_response)
except ImportError as exc:
    _error_msg = (
        f"Error: Dependensi belum lengkap ({exc}). "
        "Jalankan: pip install -r requirements.txt"
    ).encode("utf-8")

    def application(environ, start_response):
        start_response(
            "500 Internal Server Error",
            [("Content-Type", "text/plain; charset=utf-8")],
        )
        return [_error_msg]
