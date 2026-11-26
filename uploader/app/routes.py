"""Router endpoint REST API untuk GAWI File Uploader."""

from __future__ import annotations

import json
import mimetypes
import tempfile
import zipfile
from pathlib import Path
from typing import Optional
from urllib.parse import quote

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse

from app.auth import verify_api_token
from app.config import Settings, get_settings
from app.storage import get_file_metadata, resolve_safe_path, save_upload_file

router = APIRouter()


@router.get("/health", tags=["Sistem"])
async def health_check(settings: Settings = Depends(get_settings)) -> dict:
    """Endpoint pengecekan kesehatan layanan (tanpa autentikasi)."""
    return {
        "status": "success",
        "message": "Layanan GAWI File Uploader aktif.",
        "data": {
            "app_name": settings.app_name,
            "env": settings.app_env,
            "max_image_size_kb": settings.max_image_size_kb,
            "max_pdf_size_kb": settings.max_pdf_size_kb,
            "max_other_size_kb": settings.max_other_size_kb,
            "max_zip_size_kb": settings.max_zip_size_kb,
        },
        "errors": None,
    }


@router.post(
    "/api/v1/files/upload",
    status_code=status.HTTP_201_CREATED,
    tags=["File"],
)
async def upload_file(
    file: UploadFile = File(..., description="File yang akan diunggah"),
    fitur: str = Form(
        ...,
        description="Path fitur, mis. penugasan/surat-tugas atau perjadin/laporan/foto",
    ),
    kode_satker: str = Form(..., description="Kode satuan kerja, mis. 6300"),
    tahun: str = Form(..., description="Tahun 4 digit, mis. 2026"),
    nama_file: Optional[str] = Form(
        default=None,
        description="Nama file tujuan (opsional, otomatis mengambil nama asli jika kosong)",
    ),
    overwrite: bool = Form(
        default=True,
        description="Timpa file jika nama dan path sudah ada (default: true)",
    ),
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Mengunggah file dan otomatis membuat struktur folder jika belum tersedia."""
    result = await save_upload_file(
        upload_file=file,
        fitur=fitur,
        kode_satker=kode_satker,
        tahun=tahun,
        nama_file=nama_file,
        overwrite=overwrite,
        settings=settings,
    )

    encoded_path = quote(result.relative_path, safe="/")
    prefix = settings.root_path
    return {
        "status": "success",
        "message": "File berhasil diunggah.",
        "data": {
            "path": result.relative_path,
            "filename": result.filename,
            "size_bytes": result.size_bytes,
            "mime_type": result.mime_type,
            "folder_created": result.folder_created,
            "overwritten": result.overwritten,
            "read_url": f"{prefix}/api/v1/files/read?path={encoded_path}",
            "download_url": f"{prefix}/api/v1/files/download?path={encoded_path}",
        },
        "errors": None,
    }


@router.get("/api/v1/files/download", tags=["File"])
async def download_file(
    path: str = Query(..., description="Path relatif file di storage"),
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> FileResponse:
    """Mengunduh file sebagai attachment berdasarkan path relatif."""
    target_path = resolve_safe_path(path, settings)
    if not target_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File tidak ditemukan.",
        )

    mime_type = mimetypes.guess_type(target_path.name)[0] or "application/octet-stream"
    return FileResponse(
        path=target_path,
        media_type=mime_type,
        filename=target_path.name,
        content_disposition_type="attachment",
    )


@router.get("/api/v1/files/read", tags=["File"])
async def read_file(
    path: str = Query(..., description="Path relatif file di storage"),
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> FileResponse:
    """Membaca/menampilkan file secara inline (PDF, gambar, dll.) berdasarkan path relatif."""
    target_path = resolve_safe_path(path, settings)
    if not target_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File tidak ditemukan.",
        )

    mime_type = mimetypes.guess_type(target_path.name)[0] or "application/octet-stream"
    return FileResponse(
        path=target_path,
        media_type=mime_type,
        filename=target_path.name,
        content_disposition_type="inline",
        headers={"Cache-Control": "private, max-age=3600"},
    )


@router.get("/api/v1/files/info", tags=["File"])
async def file_info(
    path: str = Query(..., description="Path relatif file di storage"),
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Memeriksa keberadaan dan metadata file berdasarkan path relatif."""
    target_path = resolve_safe_path(path, settings)
    if not target_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File tidak ditemukan.",
        )

    return {
        "status": "success",
        "message": "Metadata file berhasil diambil.",
        "data": get_file_metadata(target_path, path),
        "errors": None,
    }


@router.delete("/api/v1/files", tags=["File"])
async def delete_file(
    path: str = Query(..., description="Path relatif file di storage"),
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Menghapus file dari storage berdasarkan path relatif."""
    target_path = resolve_safe_path(path, settings)
    if not target_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File tidak ditemukan.",
        )

    target_path.unlink()
    return {
        "status": "success",
        "message": "File berhasil dihapus.",
        "data": {"path": path.replace("\\", "/").lstrip("/")},
        "errors": None,
    }


@router.get("/api/v1/files/list", tags=["File"])
async def list_files(
    prefix: str = Query(default="", description="Prefix direktori relatif di storage, mis. pengaturan/backup"),
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Menampilkan daftar file di dalam prefix direktori tertentu (terurut dari terbaru)."""
    storage_root = settings.storage_root.resolve()
    clean_prefix = prefix.strip().replace("\\", "/").strip("/")
    base_dir = resolve_safe_path(clean_prefix, settings) if clean_prefix else storage_root

    items: list[dict] = []
    if base_dir.is_dir():
        for file_path in base_dir.rglob("*"):
            if not file_path.is_file() or file_path.name in {".gitkeep", ".gitignore"}:
                continue
            rel = file_path.relative_to(storage_root).as_posix()
            meta = get_file_metadata(file_path, rel)
            if file_path.suffix.lower() == ".zip":
                try:
                    with zipfile.ZipFile(file_path, mode="r") as zf:
                        if "manifest.json" in zf.namelist():
                            meta["manifest"] = json.loads(zf.read("manifest.json").decode("utf-8"))
                except Exception:
                    pass
            items.append(meta)

    items.sort(key=lambda item: item.get("modified_at", ""), reverse=True)
    return {
        "status": "success",
        "message": "Daftar file berhasil diambil.",
        "data": items,
        "errors": None,
    }


@router.get("/api/v1/files/backup", tags=["Backup"])
async def backup_storage_zip(
    background_tasks: BackgroundTasks,
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> FileResponse:
    """Mengemas seluruh berkas pada STORAGE_ROOT ke dalam arsip ZIP untuk keperluan backup."""
    storage_root = settings.storage_root.resolve()
    storage_root.mkdir(parents=True, exist_ok=True)

    tmp = tempfile.NamedTemporaryFile(prefix="gawi-storage-backup-", suffix=".zip", delete=False)
    tmp_path = Path(tmp.name)
    tmp.close()

    with zipfile.ZipFile(tmp_path, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in storage_root.rglob("*"):
            if not file_path.is_file() or file_path.name in {".gitkeep", ".gitignore"}:
                continue
            rel = file_path.relative_to(storage_root).as_posix()
            # Hindari memasukkan arsip backup sebelumnya agar ukuran ZIP tidak menggembung rekursif
            if rel.startswith("pengaturan/backup/"):
                continue
            zf.write(file_path, arcname=rel)

    background_tasks.add_task(tmp_path.unlink, True)
    return FileResponse(
        path=tmp_path,
        media_type="application/zip",
        filename="gawi-uploader-backup.zip",
        content_disposition_type="attachment",
    )


@router.post("/api/v1/files/restore", tags=["Backup"])
async def restore_storage_zip(
    file: UploadFile = File(..., description="Arsip ZIP backup storage"),
    _: str = Depends(verify_api_token),
    settings: Settings = Depends(get_settings),
) -> dict:
    """Memulihkan berkas dari arsip ZIP backup ke STORAGE_ROOT secara aman (anti zip-slip)."""
    storage_root = settings.storage_root.resolve()
    storage_root.mkdir(parents=True, exist_ok=True)

    tmp = tempfile.NamedTemporaryFile(prefix="gawi-storage-restore-", suffix=".zip", delete=False)
    tmp_path = Path(tmp.name)
    try:
        content = await file.read()
        tmp.write(content)
        tmp.close()

        if not zipfile.is_zipfile(tmp_path):
            raise HTTPException(status_code=422, detail="File restore bukan arsip ZIP yang valid.")

        restored_count = 0
        with zipfile.ZipFile(tmp_path, mode="r") as zf:
            for info in zf.infolist():
                if info.is_dir():
                    continue
                rel = info.filename.replace("\\", "/").lstrip("/")
                if not rel or ".." in Path(rel).parts:
                    continue
                target = (storage_root / rel).resolve()
                if not target.is_relative_to(storage_root):
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(info, "r") as src, open(target, "wb") as dst:
                    dst.write(src.read())
                restored_count += 1

        return {
            "status": "success",
            "message": f"Berhasil memulihkan {restored_count} berkas ke storage uploader.",
            "data": {"restored_files": restored_count},
            "errors": None,
        }
    finally:
        await file.close()
        tmp_path.unlink(missing_ok=True)
