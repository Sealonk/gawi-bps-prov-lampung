"""Layanan manajemen penyimpanan file, validasi path, dan keamanan upload."""

from __future__ import annotations

import mimetypes
import re
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import aiofiles
from fastapi import HTTPException, UploadFile, status

from app.config import Settings

CHUNK_SIZE_BYTES = 1024 * 1024  # 1 MB per chunk agar hemat RAM

# Pola validasi segmen path agar aman dari path traversal
FITUR_SEGMENT_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
SATKER_PATTERN = re.compile(r"^[A-Za-z0-9_-]{2,20}$")
TAHUN_PATTERN = re.compile(r"^\d{4}$")
FILENAME_CLEAN_PATTERN = re.compile(r"[^A-Za-z0-9._-]+")

# Daftar magic bytes dasar untuk memverifikasi keaslian konten file
MAGIC_SIGNATURES: dict[str, tuple[bytes, ...]] = {
    "pdf": (b"%PDF-",),
    "jpg": (b"\xff\xd8\xff",),
    "jpeg": (b"\xff\xd8\xff",),
    "png": (b"\x89PNG\r\n\x1a\n",),
    "webp": (b"RIFF",),
    "docx": (b"PK\x03\x04", b"PK\x05\x06"),
    "xlsx": (b"PK\x03\x04", b"PK\x05\x06"),
    "pptx": (b"PK\x03\x04", b"PK\x05\x06"),
    "zip": (b"PK\x03\x04", b"PK\x05\x06"),
}


@dataclass(frozen=True)
class SavedFileResult:
    """Metadata hasil penyimpanan file ke storage."""

    relative_path: str
    filename: str
    size_bytes: int
    mime_type: str
    folder_created: bool
    overwritten: bool


def sanitize_fitur(raw_fitur: str) -> str:
    """Memvalidasi dan menormalkan path fitur (mis. 'penugasan/surat-tugas')."""
    cleaned = raw_fitur.strip().replace("\\", "/").strip("/").lower()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Parameter 'fitur' wajib diisi (contoh: penugasan/surat-tugas).",
        )

    segments = [seg for seg in cleaned.split("/") if seg]
    if not segments or len(segments) > 6:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Parameter 'fitur' tidak valid (maksimal 6 tingkat folder).",
        )

    for seg in segments:
        if seg in {".", ".."} or not FITUR_SEGMENT_PATTERN.match(seg):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Segmen fitur '{seg}' tidak valid. "
                    "Gunakan huruf kecil, angka, dan tanda hubung (-) saja."
                ),
            )

    return "/".join(segments)


def sanitize_kode_satker(raw_satker: str) -> str:
    """Memvalidasi kode satuan kerja (contoh: '6300', '6301')."""
    cleaned = raw_satker.strip()
    if not SATKER_PATTERN.match(cleaned):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Parameter 'kode_satker' wajib alfanumerik (2-20 karakter, contoh: 6300).",
        )
    return cleaned


def sanitize_tahun(raw_tahun: str) -> str:
    """Memvalidasi parameter tahun 4 digit (2000-2100)."""
    cleaned = str(raw_tahun).strip()
    if not TAHUN_PATTERN.match(cleaned) or not (2000 <= int(cleaned) <= 2100):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Parameter 'tahun' wajib berupa 4 digit angka antara 2000 hingga 2100.",
        )
    return cleaned


def sanitize_filename(
    nama_file: Optional[str],
    original_filename: Optional[str],
    allowed_extensions: tuple[str, ...],
) -> tuple[str, str]:
    """Menyusun nama file yang aman beserta ekstensi tervalidasi."""
    orig_path = Path(original_filename or "")
    orig_ext = orig_path.suffix.lower().lstrip(".")

    if nama_file and nama_file.strip():
        candidate = Path(nama_file.strip()).name
        candidate_stem = Path(candidate).stem
        candidate_ext = Path(candidate).suffix.lower().lstrip(".")
        ext = candidate_ext or orig_ext
    else:
        candidate_stem = orig_path.stem or f"file-{uuid.uuid4().hex[:12]}"
        ext = orig_ext

    if not ext or ext not in allowed_extensions:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Ekstensi file '.{ext or 'kosong'}' tidak diizinkan. "
                f"Ekstensi yang didukung: {', '.join(allowed_extensions)}."
            ),
        )

    safe_stem = FILENAME_CLEAN_PATTERN.sub("-", candidate_stem).strip(".-_")
    if not safe_stem:
        safe_stem = f"file-{uuid.uuid4().hex[:12]}"
    safe_stem = safe_stem[:150]

    return f"{safe_stem}.{ext}", ext


def _validate_magic_bytes(ext: str, header: bytes) -> None:
    """Memastikan header byte file sesuai dengan ekstensi yang diklaim."""
    signatures = MAGIC_SIGNATURES.get(ext)
    if not signatures:
        return

    if ext == "webp":
        if not (header.startswith(b"RIFF") and b"WEBP" in header[:16]):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Isi file tidak cocok dengan format WEBP yang valid.",
            )
        return

    if not any(header.startswith(sig) for sig in signatures):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Isi file tidak cocok dengan format .{ext.upper()} yang valid.",
        )


def resolve_safe_path(relative_path: str, settings: Settings) -> Path:
    """Menyelesaikan path relatif dan memastikan tetap berada di dalam STORAGE_ROOT."""
    if not relative_path or "\x00" in relative_path:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Parameter 'path' wajib diisi dan valid.",
        )

    normalized = relative_path.strip().replace("\\", "/").lstrip("/")
    if not normalized or ".." in Path(normalized).parts:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Path tidak diizinkan (terdeteksi karakter traversal).",
        )

    storage_root = settings.storage_root.resolve()
    target = (storage_root / normalized).resolve()

    if not target.is_relative_to(storage_root):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Akses path di luar direktori penyimpanan ditolak.",
        )

    return target


async def save_upload_file(
    upload_file: UploadFile,
    fitur: str,
    kode_satker: str,
    tahun: str,
    nama_file: Optional[str],
    overwrite: bool,
    settings: Settings,
) -> SavedFileResult:
    """Menyimpan file secara streaming sesuai pola <fitur>/<kode_satker>/<tahun>/<nama_file>."""
    safe_fitur = sanitize_fitur(fitur)
    safe_satker = sanitize_kode_satker(kode_satker)
    safe_tahun = sanitize_tahun(tahun)
    safe_filename, ext = sanitize_filename(
        nama_file=nama_file,
        original_filename=upload_file.filename,
        allowed_extensions=settings.allowed_extensions,
    )

    relative_dir = f"{safe_fitur}/{safe_satker}/{safe_tahun}"
    relative_path = f"{relative_dir}/{safe_filename}"
    target_path = resolve_safe_path(relative_path, settings)

    existed_before = target_path.exists()
    if existed_before and not overwrite:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"File '{relative_path}' sudah ada dan overwrite dinonaktifkan.",
        )

    # Buat direktori otomatis jika belum ada (untuk tahun/satker/fitur baru)
    folder_created = not target_path.parent.exists()
    target_path.parent.mkdir(parents=True, exist_ok=True)

    # Tulis ke file sementara terlebih dahulu agar atomic dan aman jika gagal di tengah jalan
    temp_path = target_path.parent / f".{target_path.name}.{uuid.uuid4().hex}.tmp"
    max_size_kb = settings.max_size_kb_for_ext(ext)
    max_size_bytes = settings.max_size_bytes_for_ext(ext)
    total_bytes = 0
    first_chunk_checked = False

    try:
        async with aiofiles.open(temp_path, "wb") as out_file:
            while True:
                chunk = await upload_file.read(CHUNK_SIZE_BYTES)
                if not chunk:
                    break

                if not first_chunk_checked:
                    _validate_magic_bytes(ext, chunk[:32])
                    first_chunk_checked = True

                total_bytes += len(chunk)
                if total_bytes > max_size_bytes:
                    limit_label = (
                        f"{max_size_kb // 1024} MB"
                        if max_size_kb >= 1024 and max_size_kb % 1024 == 0
                        else f"{max_size_kb} KB"
                    )
                    raise HTTPException(
                        status_code=413,
                        detail=(
                            f"Ukuran file .{ext.upper()} melebihi batas maksimum "
                            f"{limit_label}."
                        ),
                    )

                await out_file.write(chunk)

        if total_bytes == 0:
            raise HTTPException(
                status_code=422,
                detail="File kosong tidak dapat diunggah.",
            )

        temp_path.replace(target_path)
    except Exception:
        if temp_path.exists():
            temp_path.unlink(missing_ok=True)
        raise
    finally:
        await upload_file.close()

    mime_type = (
        mimetypes.guess_type(target_path.name)[0]
        or upload_file.content_type
        or "application/octet-stream"
    )

    return SavedFileResult(
        relative_path=relative_path,
        filename=safe_filename,
        size_bytes=total_bytes,
        mime_type=mime_type,
        folder_created=folder_created,
        overwritten=existed_before,
    )


def get_file_metadata(target_path: Path, relative_path: str) -> dict:
    """Mengambil metadata dasar sebuah file yang tersimpan."""
    stat = target_path.stat()
    mime_type = mimetypes.guess_type(target_path.name)[0] or "application/octet-stream"
    return {
        "path": relative_path.replace("\\", "/").lstrip("/"),
        "filename": target_path.name,
        "size_bytes": stat.st_size,
        "mime_type": mime_type,
        "modified_at": datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat(),
    }
