# GAWI File Uploader Service (Python / FastAPI)

Microservice penyimpanan file terpusat untuk **GAWI App** dengan struktur folder otomatis berbasis `<fitur>/<kode_satker>/<tahun>/<nama_file>.<ext>`.

## Struktur Direktori Penyimpanan

```text
storage/
├── penugasan/surat-tugas/<kode_satker>/<tahun>/<nama_file>.pdf
├── perjadin/laporan/foto/<kode_satker>/<tahun>/<nama_file>.jpg|png|jpeg|webp
├── perjadin/laporan/bukti/<kode_satker>/<tahun>/<nama_file>.pdf
├── perjadin/laporan/<kode_satker>/<tahun>/<nama_file>.pdf
├── rapat/undangan/<kode_satker>/<tahun>/<nama_file>.pdf
├── rapat/daftar-hadir/<kode_satker>/<tahun>/<nama_file>.pdf
├── rapat/notulen/<kode_satker>/<tahun>/<nama_file>.pdf
├── rapat/dokumentasi/<kode_satker>/<tahun>/<nama_file>.pdf
└── pengaturan/backup/<kode_satker>/<tahun>/<nama_file>.zip   # maks. 32 MB
```

Formula bersifat dinamis: fitur baru apa pun (selama menggunakan huruf kecil, angka, tanda hubung `-`, dan garis miring `/`) akan otomatis dibuatkan foldernya saat pertama kali upload.

## Menjalankan Secara Lokal

```bash
cd uploader
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

Swagger UI (saat `APP_ENV=development`): `http://localhost:8001/docs`

## Daftar Endpoint API

Semua endpoint `/api/v1/*` wajib menyertakan header:
- `Authorization: Bearer <API_TOKEN>` **atau**
- `X-API-Token: <API_TOKEN>`

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/health` | Cek status layanan (publik) |
| `POST` | `/api/v1/files/upload` | Upload file (`multipart/form-data`: `file`, `fitur`, `kode_satker`, `tahun`, `nama_file`, `overwrite`) |
| `GET` | `/api/v1/files/read?path=...` | Baca / preview file secara `inline` |
| `GET` | `/api/v1/files/download?path=...` | Unduh file sebagai `attachment` |
| `GET` | `/api/v1/files/info?path=...` | Cek keberadaan & metadata file |
| `GET` | `/api/v1/files/list?fitur=...&kode_satker=...` | Daftar file pada fitur/satker tertentu (beserta metadata `manifest.json` untuk `.zip`) |
| `DELETE` | `/api/v1/files?path=...` | Hapus file berdasarkan path |

### Contoh Penggunaan (`curl`)

```bash
# 1. Upload
curl -X POST http://localhost:8001/api/v1/files/upload \
  -H "Authorization: Bearer gawi-dev-secret-token-ubah-di-production" \
  -F "fitur=penugasan/surat-tugas" \
  -F "kode_satker=6300" \
  -F "tahun=2026" \
  -F "nama_file=st-001.pdf" \
  -F "file=@./contoh.pdf"

# 2. Read (Inline)
curl -H "X-API-Token: gawi-dev-secret-token-ubah-di-production" \
  "http://localhost:8001/api/v1/files/read?path=penugasan/surat-tugas/6300/2026/st-001.pdf"

# 3. Download (Attachment)
curl -OJ -H "X-API-Token: gawi-dev-secret-token-ubah-di-production" \
  "http://localhost:8001/api/v1/files/download?path=penugasan/surat-tugas/6300/2026/st-001.pdf"
```

## Deploy di Server cPanel (`gawi.web.bps.go.id/storage`)

1. Buka **cPanel → Setup Python App → Create Application**:
   - **Python version:** `3.13.18`
   - **Application root:** `uploader` (di luar `public_html`, mis. `/home/gawiwebb/uploader`)
   - **Application URL:** `gawi.web.bps.go.id` / `storage`
   - **Application startup file:** `passenger_wsgi.py`
   - **Application Entry point:** `application`
2. Upload isi folder `uploader/` ke Application root.
3. Buat file `.env` di `/home/gawiwebb/uploader/.env`:
   ```env
   APP_ENV=production
   APP_ROOT_PATH=/storage
   STORAGE_ROOT=/home/gawiwebb/gawi-storage
   API_TOKENS=<generate-token-acak-panjang>
   ALLOW_QUERY_TOKEN=false
   MAX_IMAGE_SIZE_KB=500
   MAX_PDF_SIZE_KB=1024
   MAX_OTHER_SIZE_KB=1024
   CORS_ORIGINS=https://gawi.web.bps.go.id
   ```
4. Klik **Run Pip Install** pada `requirements.txt` (atau masuk virtualenv via Terminal cPanel lalu `pip install -r requirements.txt`), lalu klik **Restart**.
5. **Konfigurasi `public_html/.htaccess`** (agar `/storage` dan `/api` tidak tertangkap oleh SPA fallback React):
   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /

     # 1. Kecualikan /api (Laravel) dan /storage (Python Uploader) dari React SPA
     RewriteCond %{REQUEST_URI} ^/(api|storage)(/|$) [NC]
     RewriteRule ^ - [L]

     # 2. Jika file di /assets/ memang tidak ada, kembalikan 404 (jangan ke index.html)
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_URI} ^/assets/ [NC]
     RewriteRule ^ - [R=404,L]

     # 3. SPA fallback untuk React
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule ^ /index.html [L]
   </IfModule>

   # Jangan cache index.html agar selalu ambil hash JS terbaru setelah deploy
   <IfModule mod_headers.c>
     <FilesMatch "^index\.html$">
       Header set Cache-Control "no-cache, no-store, must-revalidate"
       Header set Pragma "no-cache"
       Header set Expires "0"
     </FilesMatch>
   </IfModule>

   # php -- BEGIN cPanel-generated handler, do not edit
   <IfModule mime_module>
     AddHandler application/x-httpd-alt-php83 .php .php8 .phtml
   </IfModule>
   # php -- END cPanel-generated handler, do not edit
   ```
6. Uji endpoint kesehatan di browser: `https://gawi.web.bps.go.id/storage/health`.
7. **Aktifkan di Backend Laravel (`backend/.env`):**
   ```env
   UPLOADER_ENABLED=true
   UPLOADER_BASE_URL=https://gawi.web.bps.go.id/storage
   UPLOADER_API_TOKEN=<token-sama-dengan-API_TOKENS-di-uploader>
   UPLOADER_TIMEOUT=30
   ```
   Lalu jalankan `php artisan config:clear` di backend.

## Menjalankan Pengujian

```bash
pytest -v
```
