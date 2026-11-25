"""Automated test untuk endpoint GAWI File Uploader."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import create_app


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    """Membuat TestClient terisolasi dengan storage sementara."""
    monkeypatch.setenv("STORAGE_ROOT", str(tmp_path))
    monkeypatch.setenv("API_TOKENS", "secret-test-token")
    monkeypatch.setenv("MAX_IMAGE_SIZE_KB", "500")
    monkeypatch.setenv("MAX_PDF_SIZE_KB", "1024")
    monkeypatch.setenv("ALLOW_QUERY_TOKEN", "false")
    get_settings.cache_clear()

    application = create_app()
    with TestClient(application) as test_client:
        yield test_client

    get_settings.cache_clear()


AUTH_HEADERS = {"Authorization": "Bearer secret-test-token"}
SAMPLE_PDF = b"%PDF-1.4\n%GAWI test pdf content\n%%EOF"
SAMPLE_JPG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00"


def test_health_endpoint(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "success"


def test_requires_valid_token(client: TestClient) -> None:
    resp_missing = client.get("/api/v1/files/read", params={"path": "a.pdf"})
    assert resp_missing.status_code == 401

    resp_wrong = client.get(
        "/api/v1/files/read",
        params={"path": "a.pdf"},
        headers={"X-API-Token": "token-salah"},
    )
    assert resp_wrong.status_code == 401


def test_upload_read_download_and_delete_pdf(client: TestClient) -> None:
    # 1. Upload file surat tugas (otomatis buat folder)
    upload_resp = client.post(
        "/api/v1/files/upload",
        headers=AUTH_HEADERS,
        data={
            "fitur": "penugasan/surat-tugas",
            "kode_satker": "6300",
            "tahun": "2026",
            "nama_file": "st-001.pdf",
        },
        files={"file": ("dokumen.pdf", SAMPLE_PDF, "application/pdf")},
    )
    assert upload_resp.status_code == 201
    payload = upload_resp.json()
    assert payload["status"] == "success"
    assert payload["data"]["path"] == "penugasan/surat-tugas/6300/2026/st-001.pdf"
    assert payload["data"]["folder_created"] is True

    saved_path = payload["data"]["path"]

    # 2. Read file (inline)
    read_resp = client.get(
        "/api/v1/files/read",
        headers={"X-API-Token": "secret-test-token"},
        params={"path": saved_path},
    )
    assert read_resp.status_code == 200
    assert "inline" in read_resp.headers["content-disposition"]
    assert read_resp.content == SAMPLE_PDF

    # 3. Download file (attachment)
    dl_resp = client.get(
        "/api/v1/files/download",
        headers=AUTH_HEADERS,
        params={"path": saved_path},
    )
    assert dl_resp.status_code == 200
    assert "attachment" in dl_resp.headers["content-disposition"]
    assert dl_resp.content == SAMPLE_PDF

    # 4. Info file
    info_resp = client.get(
        "/api/v1/files/info",
        headers=AUTH_HEADERS,
        params={"path": saved_path},
    )
    assert info_resp.status_code == 200
    assert info_resp.json()["data"]["size_bytes"] == len(SAMPLE_PDF)

    # 5. Delete file
    del_resp = client.delete(
        "/api/v1/files",
        headers=AUTH_HEADERS,
        params={"path": saved_path},
    )
    assert del_resp.status_code == 200

    # Setelah dihapus, read harus 404
    not_found = client.get(
        "/api/v1/files/read",
        headers=AUTH_HEADERS,
        params={"path": saved_path},
    )
    assert not_found.status_code == 404


def test_upload_image_and_dynamic_feature(client: TestClient) -> None:
    resp_foto = client.post(
        "/api/v1/files/upload",
        headers=AUTH_HEADERS,
        data={
            "fitur": "perjadin/laporan/foto",
            "kode_satker": "6301",
            "tahun": "2026",
            "nama_file": "kegiatan lapangan 01",
        },
        files={"file": ("IMG_001.jpg", SAMPLE_JPG, "image/jpeg")},
    )
    assert resp_foto.status_code == 201
    assert (
        resp_foto.json()["data"]["path"]
        == "perjadin/laporan/foto/6301/2026/kegiatan-lapangan-01.jpg"
    )


def test_rejects_path_traversal_and_invalid_files(client: TestClient) -> None:
    # Path traversal pada read
    resp_traversal = client.get(
        "/api/v1/files/read",
        headers=AUTH_HEADERS,
        params={"path": "../../.env"},
    )
    assert resp_traversal.status_code == 400

    # Ekstensi terlarang
    resp_php = client.post(
        "/api/v1/files/upload",
        headers=AUTH_HEADERS,
        data={
            "fitur": "rapat/notulen",
            "kode_satker": "6300",
            "tahun": "2026",
            "nama_file": "shell.php",
        },
        files={"file": ("shell.php", b"<?php echo 1;", "application/x-php")},
    )
    assert resp_php.status_code == 422

    # File palsu (ekstensi .pdf tapi isi bukan PDF)
    resp_fake_pdf = client.post(
        "/api/v1/files/upload",
        headers=AUTH_HEADERS,
        data={
            "fitur": "rapat/undangan",
            "kode_satker": "6300",
            "tahun": "2026",
            "nama_file": "palsu.pdf",
        },
        files={"file": ("palsu.pdf", b"bukan-file-pdf", "application/pdf")},
    )
    assert resp_fake_pdf.status_code == 422

    # Gambar melebihi batas 500 KB
    oversized_img = SAMPLE_JPG + (b"0" * (500 * 1024 + 100))
    resp_big_img = client.post(
        "/api/v1/files/upload",
        headers=AUTH_HEADERS,
        data={
            "fitur": "perjadin/laporan/foto",
            "kode_satker": "6300",
            "tahun": "2026",
            "nama_file": "foto-besar.jpg",
        },
        files={"file": ("foto-besar.jpg", oversized_img, "image/jpeg")},
    )
    assert resp_big_img.status_code == 413

    # PDF melebihi batas 1 MB (1024 KB)
    oversized_pdf = SAMPLE_PDF + (b"0" * (1024 * 1024 + 100))
    resp_big_pdf = client.post(
        "/api/v1/files/upload",
        headers=AUTH_HEADERS,
        data={
            "fitur": "rapat/dokumentasi",
            "kode_satker": "6300",
            "tahun": "2026",
            "nama_file": "besar.pdf",
        },
        files={"file": ("besar.pdf", oversized_pdf, "application/pdf")},
    )
    assert resp_big_pdf.status_code == 413


def test_subpath_root_path_urls(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    """Memastikan URL respons mendukung sub-path deployment (/storage)."""
    monkeypatch.setenv("STORAGE_ROOT", str(tmp_path))
    monkeypatch.setenv("API_TOKENS", "secret-test-token")
    monkeypatch.setenv("APP_ROOT_PATH", "/storage")
    get_settings.cache_clear()

    with TestClient(create_app()) as subpath_client:
        resp = subpath_client.post(
            "/api/v1/files/upload",
            headers=AUTH_HEADERS,
            data={
                "fitur": "penugasan/surat-tugas",
                "kode_satker": "6300",
                "tahun": "2026",
                "nama_file": "st-subpath.pdf",
            },
            files={"file": ("st.pdf", SAMPLE_PDF, "application/pdf")},
        )
        assert resp.status_code == 201
        data = resp.json()["data"]
        assert data["read_url"].startswith("/storage/api/v1/files/read?path=")
        assert data["download_url"].startswith("/storage/api/v1/files/download?path=")

    get_settings.cache_clear()


def test_backup_and_restore_zip(client: TestClient) -> None:
    """Memastikan endpoint backup ZIP dan restore ZIP bekerja utuh."""
    # Upload 1 file PDF
    up = client.post(
        "/api/v1/files/upload",
        headers=AUTH_HEADERS,
        data={
            "fitur": "penugasan/surat-tugas",
            "kode_satker": "6300",
            "tahun": "2026",
            "nama_file": "backup-test.pdf",
        },
        files={"file": ("backup-test.pdf", SAMPLE_PDF, "application/pdf")},
    )
    assert up.status_code == 201
    saved_path = up.json()["data"]["path"]

    # Backup ZIP
    backup_resp = client.get("/api/v1/files/backup", headers=AUTH_HEADERS)
    assert backup_resp.status_code == 200
    zip_bytes = backup_resp.content
    assert len(zip_bytes) > 0

    # Hapus file asli
    del_resp = client.delete("/api/v1/files", headers=AUTH_HEADERS, params={"path": saved_path})
    assert del_resp.status_code == 200
    assert client.get("/api/v1/files/read", headers=AUTH_HEADERS, params={"path": saved_path}).status_code == 404

    # Restore dari ZIP backup
    restore_resp = client.post(
        "/api/v1/files/restore",
        headers=AUTH_HEADERS,
        files={"file": ("backup.zip", zip_bytes, "application/zip")},
    )
    assert restore_resp.status_code == 200
    assert restore_resp.json()["data"]["restored_files"] == 1

    # Pastikan file bisa dibaca lagi setelah restore
    read_after = client.get("/api/v1/files/read", headers=AUTH_HEADERS, params={"path": saved_path})
    assert read_after.status_code == 200
    assert read_after.content == SAMPLE_PDF
