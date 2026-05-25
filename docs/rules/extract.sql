-- ============================================================================
-- QUERY SELECT: Extract data dari lampungw_getuk_db untuk import ke db_gawi
-- ============================================================================
-- Logika pembuat_nip_baru:
--   1. Jika ada pegawai berjabatan "Kepala" di daftar pelaksana → Nurjanah (197412041997122001)
--   2. Jika tidak ada Kepala → ambil pelaksana pertama (MIN employee_id)
-- ============================================================================

SET @NURJANAH_NIP = '197412041997122001';

-- ============================================================================
-- 1. PERMOHONAN (assignment_requests → perjadin_permohonans)
-- ============================================================================
-- Kolom output sesuai struktur perjadin_permohonans:
--   id, satuan_kerja_kode, slug, judul, tujuan_kegiatan, output_kegiatan,
--   sumber_anggaran, kode_anggaran, pembuat_nip_baru, status,
--   submitted_by_nip_baru, approved_by_nip_baru, generated_by_nip_baru,
--   submitted_at, approved_at, generated_at, menimbang, mengingat,
--   created_at, updated_at
-- ============================================================================
SELECT
    ar.id,
    COALESCE(first_emp.kode_satker, LEFT(u_creator.kode_satker, 5)) AS satuan_kerja_kode,
    '' AS slug,
    ar.judul,
    ar.tujuan_penugasan AS tujuan_kegiatan,
    ar.tanggungjawab_kinerja AS output_kegiatan,
    CASE
        WHEN ar.is_pembebanan = 1 AND ar.pembebanan IS NOT NULL
             AND ar.pembebanan != '' AND ar.pembebanan != '["-"]' AND ar.pembebanan != '["Tidak"]'
        THEN JSON_UNQUOTE(JSON_EXTRACT(ar.pembebanan, '$[0]'))
        ELSE NULL
    END AS sumber_anggaran,
    CASE
        WHEN ar.is_pembebanan = 1 AND ar.pembebanan IS NOT NULL
             AND ar.pembebanan != '' AND ar.pembebanan != '["-"]' AND ar.pembebanan != '["Tidak"]'
        THEN JSON_UNQUOTE(JSON_EXTRACT(ar.pembebanan, '$[0]'))
        ELSE NULL
    END AS kode_anggaran,
    CASE
        WHEN has_kepala.has_kepala = 1 THEN @NURJANAH_NIP
        ELSE first_emp.nip_baru
    END AS pembuat_nip_baru,
    CASE
        WHEN ar.status = 6 THEN 'draft'
        WHEN ar.status = 7 THEN 'submit'
        WHEN ar.status = 8 THEN 'approve'
        WHEN ar.status = 9 THEN 'created'
        ELSE 'draft'
    END AS status,
    NULL AS submitted_by_nip_baru,
    NULL AS approved_by_nip_baru,
    NULL AS generated_by_nip_baru,
    CASE WHEN ar.status >= 7 THEN ar.updated_at ELSE NULL END AS submitted_at,
    CASE WHEN ar.status >= 8 THEN ar.updated_at ELSE NULL END AS approved_at,
    CASE WHEN ar.status = 9 THEN ar.updated_at ELSE NULL END AS generated_at,
    NULL AS menimbang,
    NULL AS mengingat,
    ar.created_at,
    ar.updated_at
FROM assignment_requests ar
LEFT JOIN users u_creator ON ar.user_created = u_creator.id
LEFT JOIN (
    SELECT are.assignment_request_id, 1 AS has_kepala
    FROM assignment_request_employees are
    JOIN employees e ON are.executor_id = e.id
    WHERE e.jabatan_struktural LIKE '%Kepala%'
    GROUP BY are.assignment_request_id
) has_kepala ON ar.id = has_kepala.assignment_request_id
LEFT JOIN (
    SELECT are.assignment_request_id, e.nip_baru, e.kode_satker
    FROM assignment_request_employees are
    JOIN employees e ON are.executor_id = e.id
    WHERE (are.assignment_request_id, are.executor_id) IN (
        SELECT assignment_request_id, MIN(executor_id)
        FROM assignment_request_employees
        GROUP BY assignment_request_id
    )
) first_emp ON ar.id = first_emp.assignment_request_id
ORDER BY ar.created_at ASC;

-- ============================================================================
-- 2. PERMOHONAN PELAKSANA (assignment_request_employees → perjadin_permohonan_pelaksanas)
-- ============================================================================
-- Kolom output sesuai struktur perjadin_permohonan_pelaksanas:
--   permohonan_id, pegawai_nip_baru, is_ketua_tim,
--   tgl_berangkat, tgl_pulang, lokasi_tujuan, created_at, updated_at
-- ============================================================================
SELECT
    are.assignment_request_id AS permohonan_id,
    emp.nip_baru AS pegawai_nip_baru,
    0 AS is_ketua_tim,
    COALESCE(are.tgl_berangkat, '2024-01-01') AS tgl_berangkat,
    COALESCE(are.tgl_kembali, '2024-01-01') AS tgl_pulang,
    COALESCE(are.lokasi_tugas, '-') AS lokasi_tujuan,
    COALESCE(are.created_at, NOW()) AS created_at,
    COALESCE(are.updated_at, NOW()) AS updated_at
FROM assignment_request_employees are
JOIN employees emp ON are.executor_id = emp.id
WHERE emp.nip_baru IS NOT NULL
ORDER BY are.assignment_request_id, are.created_at ASC;

-- ============================================================================
-- 3. SURAT TUGAS (assignment_letters → perjadin_surat_tugas)
-- ============================================================================
-- Kolom output sesuai struktur perjadin_surat_tugas:
--   id, satuan_kerja_kode, permohonan_id, slug, no_surat, tgl_surat, judul,
--   tujuan_kegiatan, output_kegiatan, deskripsi, lokasi_tujuan,
--   tgl_berangkat, tgl_pulang, sumber_anggaran, kode_anggaran,
--   file_path, pembuat_nip_baru, status, created_at, updated_at
-- ============================================================================
SELECT
    al.id,
    COALESCE(first_emp.kode_satker, LEFT(u_creator.kode_satker, 5)) AS satuan_kerja_kode,
    al.assignment_request_id AS permohonan_id,
    '' AS slug,
    al.no_surat_full AS no_surat,
    al.tgl_surat,
    al.judul,
    al.tujuan_tugas AS tujuan_kegiatan,
    NULL AS output_kegiatan,
    NULL AS deskripsi,
    al.lokasi_tugas AS lokasi_tujuan,
    al.tgl_berangkat,
    al.tgl_kembali AS tgl_pulang,
    CASE
        WHEN al.is_pembebanan = 1 AND al.pembebanan IS NOT NULL
             AND al.pembebanan != '' AND al.pembebanan != '["-"]' AND al.pembebanan != '["Tidak"]'
        THEN JSON_UNQUOTE(JSON_EXTRACT(al.pembebanan, '$[0]'))
        ELSE NULL
    END AS sumber_anggaran,
    CASE
        WHEN al.is_pembebanan = 1 AND al.pembebanan IS NOT NULL
             AND al.pembebanan != '' AND al.pembebanan != '["-"]' AND al.pembebanan != '["Tidak"]'
        THEN JSON_UNQUOTE(JSON_EXTRACT(al.pembebanan, '$[0]'))
        ELSE NULL
    END AS kode_anggaran,
    CASE
        WHEN al.is_ettd = 1 AND al.ettd_id IS NOT NULL
        THEN CONCAT('perjadin/surat-tugas/Surat Tugas_', REPLACE(al.no_surat_full, '/', '-'), '.pdf')
        ELSE NULL
    END AS file_path,
    CASE
        WHEN has_kepala.has_kepala = 1 THEN @NURJANAH_NIP
        ELSE first_emp.nip_baru
    END AS pembuat_nip_baru,
    1 AS status,
    al.created_at,
    al.updated_at
FROM assignment_letters al
LEFT JOIN users u_creator ON al.user_created = u_creator.id
LEFT JOIN (
    SELECT ae.assignment_letter_id, 1 AS has_kepala
    FROM assignment_employees ae
    JOIN employees e ON ae.employee_id = e.id
    WHERE e.jabatan_struktural LIKE '%Kepala%'
    GROUP BY ae.assignment_letter_id
) has_kepala ON al.id = has_kepala.assignment_letter_id
LEFT JOIN (
    SELECT ae.assignment_letter_id, e.nip_baru, e.kode_satker
    FROM assignment_employees ae
    JOIN employees e ON ae.employee_id = e.id
    WHERE (ae.assignment_letter_id, ae.employee_id) IN (
        SELECT assignment_letter_id, MIN(employee_id)
        FROM assignment_employees
        GROUP BY assignment_letter_id
    )
) first_emp ON al.id = first_emp.assignment_letter_id
ORDER BY al.created_at ASC;

-- ============================================================================
-- 4. SURAT TUGAS PELAKSANA (assignment_employees → perjadin_surat_tugas_pelaksanas)
-- ============================================================================
-- Kolom output sesuai struktur perjadin_surat_tugas_pelaksanas:
--   surat_tugas_id, pegawai_nip_baru, is_ketua_tim,
--   status_kehadiran, created_at, updated_at
-- ============================================================================
SELECT
    ae.assignment_letter_id AS surat_tugas_id,
    emp.nip_baru AS pegawai_nip_baru,
    0 AS is_ketua_tim,
    1 AS status_kehadiran,
    COALESCE(ae.created_at, NOW()) AS created_at,
    COALESCE(ae.updated_at, NOW()) AS updated_at
FROM assignment_employees ae
JOIN employees emp ON ae.employee_id = emp.id
WHERE emp.nip_baru IS NOT NULL
ORDER BY ae.assignment_letter_id, ae.created_at ASC;
