<?php

/**
 * Konfigurasi terpusat seluruh nama role dan grup hak akses (RBAC) GAWI App.
 *
 * Untuk menambah atau mengubah role yang diizinkan mengakses suatu fitur,
 * cukup perbarui array pada kunci `groups` di file ini tanpa mengubah controller.
 *
 * Pola wildcard yang didukung oleh App\Support\RoleGroups:
 * - Suffix wildcard: `*-admin`, `*-superadmin`, `*admin`, `*superadmin`
 * - Prefix wildcard: `informasi-*`, `perjadin-*`, `rapat-*`
 * - Exact match: `perjadin-operator`, `perjadin-ppk`, dll.
 */
return [
    'groups' => [
        // Role lintas modul
        'superadmin' => ['*superadmin', 'superadmin', 'Super Admin'],
        'admin' => ['*superadmin', '*admin', 'superadmin', 'admin', 'Super Admin'],
        'master_data_operator_keuangan' => ['perjadin-operator-keuangan', 'general-operator-keuangan'],

        // Modul Aktivitas Pegawai
        'aktivitas_superadmin' => ['aktivitas-superadmin', '*superadmin', 'superadmin', 'Super Admin'],
        'aktivitas_admin' => ['aktivitas-superadmin', 'aktivitas-admin', '*superadmin', '*admin', 'superadmin', 'admin', 'Super Admin'],
        'aktivitas_viewer' => [
            'aktivitas-superadmin',
            'aktivitas-admin',
            'aktivitas-kepala',
            '*superadmin',
            '*admin',
            'superadmin',
            'admin',
            'Super Admin',
        ],
        'aktivitas_access' => [
            'aktivitas-superadmin',
            'aktivitas-admin',
            'aktivitas-kepala',
            'aktivitas-operator',
            '*superadmin',
            '*admin',
            'superadmin',
            'admin',
            'Super Admin',
        ],

        // Modul Penugasan & Perjalanan Dinas
        'permohonan_penugasan' => [
            'perjadin-operator',
            'perjadin-operator-keuangan',
            'perjadin-ppk',
        ],
        'perjadin_admin' => [
            '*superadmin',
            '*admin',
            'superadmin',
            'Super Admin',
            'admin',
            'Admin',
            'perjadin-superadmin',
            'perjadin-admin',
            'general-superadmin',
        ],
        'perjadin_manager' => [
            'perjadin-admin',
            'perjadin-superadmin',
            'general-superadmin',
        ],
        'perjadin_destroy_admin' => [
            'perjadin-admin',
            'perjadin-superadmin',
        ],
        'rincian_biaya_bypass' => [
            'perjadin-admin',
            'perjadin-superadmin',
            'general-superadmin',
            'perjadin-operator-keuangan',
        ],
        'perjadin_keuangan' => [
            'perjadin-admin',
            'perjadin-superadmin',
            'general-superadmin',
            'perjadin-ppk',
            'perjadin-operator-keuangan',
        ],
        'perjadin_finance_verifier' => [
            'perjadin-ppk',
            'perjadin-operator-keuangan',
        ],
        'perjadin_attendance_manager' => [
            'perjadin-superadmin',
            'perjadin-admin',
            'perjadin-ppk',
        ],
        'perjadin_ppk' => ['perjadin-ppk'],
        'perjadin_sdm' => ['perjadin-sdm'],
        'perjadin_operator_keuangan' => ['perjadin-operator-keuangan'],

        // Modul Rapat & Ruangan
        'rapat_admin' => ['*superadmin', 'rapat-superadmin', 'rapat-admin', 'superadmin', 'admin'],
        'rapat_operator_ti' => ['*superadmin', '*admin', 'superadmin', 'admin', 'Super Admin', 'rapat-superadmin', 'rapat-admin', 'rapat-operator-ti'],
        'rapat_operator_umum' => ['*superadmin', '*admin', 'superadmin', 'admin', 'Super Admin', 'rapat-superadmin', 'rapat-admin', 'rapat-operator-umum'],
        'rapat_user' => ['rapat-*'],

        // Modul Informasi
        'informasi_admin' => ['*superadmin', 'informasi-superadmin', 'informasi-admin'],
        'informasi_operator' => ['informasi-operator'],

        // Modul Keuangan & BMN
        'keuangan_notifikasi' => [
            '*superadmin',
            '*admin',
            'admin',
            'keuangan-superadmin',
            'keuangan-admin',
            'keuangan-operator-notifikasi',
            'keuangan-supervisor',
            'perjadin-operator-keuangan',
        ],
        'keuangan_notifikasi_editor' => [
            '*superadmin',
            'Super Admin',
            '*-admin',
            'admin',
            'keuangan-operator-notifikasi',
            'keuangan-superadmin',
            'keuangan-admin',
            'general-admin',
            'perjadin-operator-keuangan',
        ],
        'keuangan_supervisor' => [
            'keuangan-supervisor',
            '*-supervisor',
        ],

        // Modul BMN: sengaja tanpa '*admin' agar admin modul lain tidak ikut mengelola aset
        'bmn_admin' => ['bmn-superadmin', 'bmn-admin', '*superadmin', 'superadmin', 'Super Admin'],
        'bmn_ti' => ['bmn-superadmin', 'bmn-operator-ti', '*superadmin', 'superadmin', 'Super Admin'],
    ],
];
