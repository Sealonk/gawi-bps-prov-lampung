/**
 * Kamus pemetaan nama field teknis ke label bahasa Indonesia yang ramah pengguna.
 */
const FIELD_LABELS = {
    foto_1: 'Foto Dokumentasi 1',
    foto_2: 'Foto Dokumentasi 2',
    foto_3: 'Foto Dokumentasi 3',
    foto_4: 'Foto Dokumentasi 4',
    foto_1_caption: 'Keterangan Foto 1',
    foto_2_caption: 'Keterangan Foto 2',
    foto_3_caption: 'Keterangan Foto 3',
    foto_4_caption: 'Keterangan Foto 4',
    file_laporan: 'Berkas Laporan (PDF)',
    file_kwitansi: 'Berkas Kwitansi (PDF)',
    surat_tugas_id: 'Surat Tugas',
    ketua_tim_nip_baru: 'Ketua Tim',
    pembuat_laporan_nip_baru: 'Pembuat Laporan',
    agenda: 'Uraian Agenda Kegiatan',
    daftar_pejabat: 'Daftar Pejabat yang Ditemui',
    status_laporan: 'Status Laporan',
    rincian_biaya: 'Rincian Biaya',
    bukti_files: 'Berkas Bukti Pengeluaran',
    catatan: 'Catatan Revisi',
};

/**
 * Menerjemahkan pesan error validasi bawaan bahasa Inggris menjadi bahasa Indonesia yang baku.
 *
 * @param {string} fieldName - Nama atribut/field
 * @param {string} rawMsg - Pesan asli dari server
 * @returns {string} Pesan dalam Bahasa Indonesia
 */
const translateValidationRule = (fieldName, rawMsg) => {
    const label = FIELD_LABELS[fieldName] || fieldName.replace(/_/g, ' ');
    const msg = String(rawMsg || '').trim();

    // The field is required
    if (/required/i.test(msg)) {
        return `${label} wajib diisi.`;
    }

    // The field may not be greater than X kilobytes
    const maxKbMatch = msg.match(/greater than (\d+)\s*kilobytes/i);
    if (maxKbMatch) {
        const kb = Number(maxKbMatch[1]);
        const sizeLabel = kb >= 1024 ? `${Math.round(kb / 1024)} MB` : `${kb} KB`;
        return `Ukuran berkas ${label} melebihi batas maksimal (${sizeLabel}).`;
    }

    // The field must not be greater than X characters
    const maxCharMatch = msg.match(/greater than (\d+)\s*characters/i);
    if (maxCharMatch) {
        return `${label} maksimal ${maxCharMatch[1]} karakter.`;
    }

    // The field must be an image
    if (/must be an image/i.test(msg)) {
        return `${label} harus berupa berkas gambar (JPG, JPEG, atau PNG).`;
    }

    // The field must be a file of type: pdf
    if (/must be a file of type/i.test(msg) || /mimes/i.test(msg)) {
        return `Format berkas ${label} tidak didukung. Harap unggah berkas PDF.`;
    }

    // The selected field is invalid
    if (/selected .* is invalid/i.test(msg) || /does not exist/i.test(msg)) {
        return `Pilihan pada ${label} tidak valid atau tidak ditemukan dalam sistem.`;
    }

    // Default fallback jika format pesan belum dipetakan
    return `${label}: ${msg}`;
};

/**
 * Mengekstrak dan menstandarisasi pesan error dari Axios response ke dalam format Bahasa Indonesia yang rapi.
 *
 * @param {any} error - Objek error dari Axios/try-catch
 * @param {string} fallbackMessage - Pesan cadangan jika tidak ada pesan spesifik dari server
 * @returns {{ title: string, description: string }}
 */
export const formatErrorMessage = (error, fallbackMessage = 'Gagal menyimpan laporan') => {
    const response = error?.response;
    const status = response?.status;
    const data = response?.data;

    // 1. Kesalahan otorisasi / autentikasi
    if (status === 401) {
        return {
            title: 'Sesi Telah Berakhir',
            description: 'Sesi login Anda telah berakhir. Silakan login kembali untuk melanjutkan.',
        };
    }
    if (status === 403) {
        return {
            title: 'Akses Ditolak',
            description: data?.message || 'Anda tidak memiliki hak akses untuk melakukan aksi ini.',
        };
    }

    // 2. Data tidak ditemukan
    if (status === 404) {
        return {
            title: 'Data Tidak Ditemukan',
            description: data?.message || 'Data yang Anda tuju tidak ditemukan atau telah dihapus.',
        };
    }

    // 3. Status conflict / Unprocessable entity
    if (status === 422 || data?.errors) {
        const errors = data?.errors;
        if (errors && typeof errors === 'object') {
            const keys = Object.keys(errors);
            if (keys.length > 0) {
                const translatedList = keys.slice(0, 5).map((key) => {
                    const raw = Array.isArray(errors[key]) ? errors[key][0] : errors[key];
                    return translateValidationRule(key, raw);
                });

                if (translatedList.length === 1) {
                    return {
                        title: 'Validasi Data Belum Sesuai',
                        description: translatedList[0],
                    };
                }

                return {
                    title: 'Validasi Data Belum Sesuai',
                    description: 'Mohon periksa kembali isian formulir berikut sebelum mengirim:',
                    details: translatedList,
                };
            }
        }
        if (data?.message) {
            return {
                title: 'Data Tidak Memenuhi Syarat',
                description: data.message,
            };
        }
    }

    // 4. Kesalahan internal server (500)
    if (status >= 500) {
        return {
            title: 'Terjadi Kesalahan Server',
            description: 'Terjadi gangguan pada server saat memproses data. Silakan coba beberapa saat lagi.',
        };
    }

    // 5. Gangguan koneksi / Network Error
    if (error?.message && /network error/i.test(error.message)) {
        return {
            title: 'Gangguan Koneksi',
            description: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
        };
    }

    // 6. Pesan langsung dari server atau fallback
    const directMessage = data?.message || error?.message || fallbackMessage;
    return {
        title: 'Gagal Memproses Data',
        description: directMessage,
    };
};

export default formatErrorMessage;

