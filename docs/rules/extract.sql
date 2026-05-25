-- ============================================================================
-- QUERY SELECT: Extract data dari lampungw_getuk_db untuk import ke db_gawi
-- ============================================================================
-- Logika pembuat_nip_baru:
--   1. Jika ada pegawai berjabatan "Kepala" di daftar pelaksana → Nurjanah (197412041997122001)
--   2. Jika tidak ada Kepala → ambil pelaksana pertama (MIN employee_id)
-- ============================================================================

SET @NURJANAH_NIP = '197412041997122001';
SET @ATAS_PARLINDUNGAN_LUBIS_NIP = '196412141988021001';
SET @AGUNG_ERIANTO_JULIANDONO_NIP = '198007292002121002';
SET @AHMADRISWAN_NASUTION_NIP = '197301251994121001';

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
    CASE
        WHEN ar.status != 6 THEN
            CASE
                WHEN has_kepala.has_kepala = 1 THEN @NURJANAH_NIP
                ELSE first_emp.nip_baru
            END
        ELSE NULL
    END AS submitted_by_nip_baru,
    CASE WHEN ar.status != 6 THEN ar.created_at ELSE NULL END AS submitted_at,
    CASE
        WHEN ar.status != 6 THEN
            CASE
                WHEN DATE(ar.updated_at) <= '2024-12-31' THEN @ATAS_PARLINDUNGAN_LUBIS_NIP
                WHEN DATE(ar.updated_at) <= '2025-03-31' THEN @AGUNG_ERIANTO_JULIANDONO_NIP
                ELSE @AHMADRISWAN_NASUTION_NIP
            END
        ELSE NULL
    END AS approved_by_nip_baru,
    CASE WHEN ar.status != 6 THEN ar.updated_at ELSE NULL END AS approved_at,
    CASE
        WHEN ar.status != 6 THEN
            CASE
                WHEN has_kepala.has_kepala = 1 THEN @NURJANAH_NIP
                ELSE first_emp.nip_baru
            END
        ELSE NULL
    END AS generated_by_nip_baru,
    CASE WHEN ar.status != 6 THEN ar.updated_at ELSE NULL END AS generated_at,
    CASE
        WHEN ar.menimbang IS NULL OR TRIM(ar.menimbang) = '' THEN NULL
        WHEN LOWER(TRIM(ar.menimbang)) LIKE 'bahwa%' THEN TRIM(ar.menimbang)
        WHEN LOWER(TRIM(ar.menimbang)) LIKE 'untuk%' THEN CONCAT('Bahwa ', TRIM(ar.menimbang))
        ELSE TRIM(ar.menimbang)
    END AS menimbang,
    CASE
        WHEN ar.mengingat IS NULL OR TRIM(ar.mengingat) = '' THEN NULL
        WHEN TRIM(ar.mengingat) IN ('-', '["-"]', "['-']") THEN NULL
        WHEN TRIM(ar.mengingat) LIKE '[%' THEN TRIM(ar.mengingat)
        ELSE JSON_ARRAY(TRIM(ar.mengingat))
    END AS mengingat,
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
--   permohonan_id, nip_nik, tipe_pelaksana, jabatan, pangkat_golongan, satuan_kerja_kode, is_ketua_tim,
--   tgl_berangkat, tgl_pulang, lokasi_tujuan, created_at, updated_at
-- ============================================================================
SELECT
    are.assignment_request_id AS permohonan_id,
    emp.nip_baru AS nip_nik,
    'Organik' AS tipe_pelaksana,
    CASE
        WHEN emp.kode_satker_norm = '1800' THEN
            CASE
                WHEN base_jabatan LIKE '%BPS Provinsi%' THEN base_jabatan
                WHEN base_jabatan LIKE '%BPS%' THEN CONCAT(SUBSTRING_INDEX(base_jabatan, 'BPS', 1), 'BPS Provinsi')
                ELSE CONCAT(base_jabatan, ' BPS Provinsi')
            END
        ELSE
            CASE
                WHEN base_jabatan LIKE '%BPS Kabupaten/Kota%' THEN base_jabatan
                WHEN base_jabatan LIKE '%BPS%' THEN CONCAT(SUBSTRING_INDEX(base_jabatan, 'BPS', 1), 'BPS Kabupaten/Kota')
                ELSE CONCAT(base_jabatan, ' BPS Kabupaten/Kota')
            END
    END AS jabatan,
    TRIM(CONCAT(emp.pangkat, IF(emp.golongan != '', CONCAT(' (', emp.golongan, ')'), ''))) AS pangkat_golongan,
    COALESCE(emp.kode_satker, '63000') AS satuan_kerja_kode,
    CASE
        WHEN emp.nip_baru = COALESCE(ketua_letter.ketua_nip, ketua_req.ketua_nip) THEN 1
        ELSE 0
    END AS is_ketua_tim,
    COALESCE(DATE(are.tgl_berangkat), '2024-01-01') AS tgl_berangkat,
    COALESCE(DATE(are.tgl_kembali), '2024-01-01') AS tgl_pulang,
    COALESCE(are.lokasi_tugas, '-') AS lokasi_tujuan,
    COALESCE(are.created_at, NOW()) AS created_at,
    COALESCE(are.updated_at, NOW()) AS updated_at
FROM assignment_request_employees are
JOIN (
    SELECT
        e.*,
        CASE
            WHEN LENGTH(TRIM(e.kode_satker)) = 5 AND RIGHT(TRIM(e.kode_satker), 1) = '0' THEN LEFT(TRIM(e.kode_satker), 4)
            ELSE TRIM(e.kode_satker)
        END AS kode_satker_norm,
        CASE
            WHEN (e.jabatan_struktural IS NOT NULL AND TRIM(e.jabatan_struktural) != '' AND LOWER(TRIM(e.jabatan_struktural)) != 'tidak ada') THEN TRIM(e.jabatan_struktural)
            WHEN (e.jabatan_fungsional IS NOT NULL AND TRIM(e.jabatan_fungsional) != '' AND LOWER(TRIM(e.jabatan_fungsional)) != 'tidak ada') THEN TRIM(e.jabatan_fungsional)
            ELSE TRIM(e.jabatan)
        END AS base_jabatan
    FROM employees e
) emp ON are.executor_id = emp.id
LEFT JOIN (
    SELECT
        are2.assignment_request_id,
        MIN(e2.nip_baru) AS ketua_nip
    FROM assignment_request_employees are2
    JOIN employees e2 ON are2.executor_id = e2.id
    WHERE e2.nip_baru IS NOT NULL AND e2.nip_baru != ''
    GROUP BY are2.assignment_request_id
) ketua_req ON ketua_req.assignment_request_id = are.assignment_request_id
LEFT JOIN (
    SELECT
        al2.assignment_request_id,
        MIN(e3.nip_baru) AS ketua_nip
    FROM assignment_letters al2
    JOIN assignment_employees ae2 ON ae2.assignment_letter_id = al2.id
    JOIN employees e3 ON ae2.employee_id = e3.id
    WHERE e3.nip_baru IS NOT NULL AND e3.nip_baru != ''
    GROUP BY al2.assignment_request_id
) ketua_letter ON ketua_letter.assignment_request_id = are.assignment_request_id
WHERE emp.nip_baru IS NOT NULL AND emp.nip_baru != ''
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
--   surat_tugas_id, nip_nik, tipe_pelaksana, jabatan, pangkat_golongan, satuan_kerja_kode, is_ketua_tim,
--   status_kehadiran, created_at, updated_at
-- ============================================================================
SELECT
    ae.assignment_letter_id AS surat_tugas_id,
    emp.nip_baru AS nip_nik,
    'Organik' AS tipe_pelaksana,
    CASE
        WHEN emp.kode_satker_norm = '1800' THEN
            CASE
                WHEN base_jabatan LIKE '%BPS Provinsi%' THEN base_jabatan
                WHEN base_jabatan LIKE '%BPS%' THEN CONCAT(SUBSTRING_INDEX(base_jabatan, 'BPS', 1), 'BPS Provinsi')
                ELSE CONCAT(base_jabatan, ' BPS Provinsi')
            END
        ELSE
            CASE
                WHEN base_jabatan LIKE '%BPS Kabupaten/Kota%' THEN base_jabatan
                WHEN base_jabatan LIKE '%BPS%' THEN CONCAT(SUBSTRING_INDEX(base_jabatan, 'BPS', 1), 'BPS Kabupaten/Kota')
                ELSE CONCAT(base_jabatan, ' BPS Kabupaten/Kota')
            END
    END AS jabatan,
    TRIM(CONCAT(emp.pangkat, IF(emp.golongan != '', CONCAT(' (', emp.golongan, ')'), ''))) AS pangkat_golongan,
    COALESCE(emp.kode_satker, '63000') AS satuan_kerja_kode,
    CASE
        WHEN emp.nip_baru = ketua_surat.ketua_nip THEN 1
        ELSE 0
    END AS is_ketua_tim,
    1 AS status_kehadiran,
    COALESCE(ae.created_at, NOW()) AS created_at,
    COALESCE(ae.updated_at, NOW()) AS updated_at
FROM assignment_employees ae
JOIN (
    SELECT
        e.*,
        CASE
            WHEN LENGTH(TRIM(e.kode_satker)) = 5 AND RIGHT(TRIM(e.kode_satker), 1) = '0' THEN LEFT(TRIM(e.kode_satker), 4)
            ELSE TRIM(e.kode_satker)
        END AS kode_satker_norm,
        CASE
            WHEN (e.jabatan_struktural IS NOT NULL AND TRIM(e.jabatan_struktural) != '' AND LOWER(TRIM(e.jabatan_struktural)) != 'tidak ada') THEN TRIM(e.jabatan_struktural)
            WHEN (e.jabatan_fungsional IS NOT NULL AND TRIM(e.jabatan_fungsional) != '' AND LOWER(TRIM(e.jabatan_fungsional)) != 'tidak ada') THEN TRIM(e.jabatan_fungsional)
            ELSE TRIM(e.jabatan)
        END AS base_jabatan
    FROM employees e
) emp ON ae.employee_id = emp.id
LEFT JOIN (
    SELECT
        ae3.assignment_letter_id,
        MIN(e4.nip_baru) AS ketua_nip
    FROM assignment_employees ae3
    JOIN employees e4 ON ae3.employee_id = e4.id
    WHERE e4.nip_baru IS NOT NULL AND e4.nip_baru != ''
    GROUP BY ae3.assignment_letter_id
) ketua_surat ON ketua_surat.assignment_letter_id = ae.assignment_letter_id
WHERE emp.nip_baru IS NOT NULL AND emp.nip_baru != ''
ORDER BY ae.assignment_letter_id, ae.created_at ASC;

-- ============================================================================
-- 5. SURAT TUGAS ADDITIONS (perjadin_surat_tugas_additions)
-- ============================================================================
-- Kolom output sesuai struktur perjadin_surat_tugas_additions:
--   surat_tugas_id, menimbang, mengingat, created_at, updated_at
-- ============================================================================
SELECT
    al.id AS surat_tugas_id,
    CASE
        WHEN al.menimbang IS NULL OR TRIM(al.menimbang) = '' THEN NULL
        WHEN LOWER(TRIM(al.menimbang)) LIKE 'bahwa%' THEN TRIM(al.menimbang)
        WHEN LOWER(TRIM(al.menimbang)) LIKE 'untuk%' THEN CONCAT('Bahwa ', TRIM(al.menimbang))
        ELSE TRIM(al.menimbang)
    END AS menimbang,
    CASE
        WHEN al.mengingat IS NULL OR TRIM(al.mengingat) = '' THEN NULL
        WHEN TRIM(al.mengingat) IN ('-', '["-"]', "['-']") THEN NULL
        WHEN TRIM(al.mengingat) LIKE '[%' THEN TRIM(al.mengingat)
        ELSE JSON_ARRAY(TRIM(al.mengingat))
    END AS mengingat,
    al.created_at,
    al.updated_at
FROM assignment_letters al
WHERE
    (al.assignment_request_id IS NULL OR TRIM(al.assignment_request_id) = '')
    AND (
        (al.menimbang IS NOT NULL AND TRIM(al.menimbang) != '')
        OR (al.mengingat IS NOT NULL AND TRIM(al.mengingat) != '' AND TRIM(al.mengingat) != '-' AND TRIM(al.mengingat) != '["-"]' AND TRIM(al.mengingat) != "['-']")
    )
ORDER BY al.created_at ASC;
