import React from 'react';
import Button from '../../../components/ui/Button';
import { Save, X, ArrowLeft, Trash2, Edit3, Eye, CheckCircle, LogOut } from 'lucide-react';

/**
 * ButtonGuide Component
 * 
 * Panduan Penggunaan Standar Komponen Button di GAWI App.
 * Komponen Button GAWI menggunakan sistem `intent` yang otomatis menyesuaikan styling
 * dan semantic peran tombol di seluruh aplikasi.
 * 
 * Standar baris kode file ini: 80 - 150 baris.
 */
const ButtonGuide = () => {
  return (
    <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Panduan Standar Tombol (Button Intent) GAWI
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Gunakan properti <code className="font-mono text-primary font-semibold">intent</code> yang sesuai pada setiap aksi.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 1. Submit / Primary Action */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="submit" (Default)</span>
          <div>
            <Button intent="submit" leftIcon={<Save size={16} />}>
              Simpan Data
            </Button>
          </div>
          <p className="text-xs text-gray-400">Digunakan untuk submit form atau aksi simpan utama.</p>
        </div>

        {/* 2. Cancel / Batal */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="cancel"</span>
          <div>
            <Button intent="cancel" leftIcon={<X size={16} />}>
              Batal
            </Button>
          </div>
          <p className="text-xs text-gray-400">Digunakan untuk menutup form atau membatalkan operasi.</p>
        </div>

        {/* 3. Back / Kembali */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="back"</span>
          <div>
            <Button intent="back" leftIcon={<ArrowLeft size={16} />}>
              Kembali
            </Button>
          </div>
          <p className="text-xs text-gray-400">Digunakan untuk navigasi mundur ke halaman sebelumnya.</p>
        </div>

        {/* 4. Edit / Ubah */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="edit"</span>
          <div>
            <Button intent="edit" leftIcon={<Edit3 size={16} />}>
              Ubah Data
            </Button>
          </div>
          <p className="text-xs text-gray-400">Digunakan pada tombol edit tabel atau halaman ubah.</p>
        </div>

        {/* 5. Delete / Hapus */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="delete"</span>
          <div>
            <Button intent="delete" leftIcon={<Trash2 size={16} />}>
              Hapus Data
            </Button>
          </div>
          <p className="text-xs text-gray-400">Digunakan untuk aksi destruktif atau hapus data.</p>
        </div>

        {/* 6. Verify / Approve */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="verify"</span>
          <div>
            <Button intent="verify" leftIcon={<CheckCircle size={16} />}>
              Verifikasi
            </Button>
          </div>
          <p className="text-xs text-gray-400">Digunakan untuk persetujuan (approval) atau verifikasi dokumen.</p>
        </div>

        {/* 7. View / Detail */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="view"</span>
          <div>
            <Button intent="view" leftIcon={<Eye size={16} />}>
              Lihat Detail
            </Button>
          </div>
          <p className="text-xs text-gray-400">Digunakan untuk pratinjau atau membuka detail rincian data.</p>
        </div>

        {/* 8. Neutral / Transparent */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="neutral"</span>
          <div>
            <Button intent="neutral">
              Tutup
            </Button>
          </div>
          <p className="text-xs text-gray-400">Tombol sekunder transparan tanpa background tegas.</p>
        </div>

        {/* 9. Logout */}
        <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700 space-y-2">
          <span className="text-xs font-semibold text-gray-500">intent="logout"</span>
          <div>
            <Button intent="logout" leftIcon={<LogOut size={16} />}>
              Keluar
            </Button>
          </div>
          <p className="text-xs text-gray-400">Khusus tombol keluar aplikasi.</p>
        </div>
      </div>
    </div>
  );
};

export default ButtonGuide;
