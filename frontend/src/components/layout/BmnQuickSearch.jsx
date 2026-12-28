import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { punyaIzin } from '../../constants/bmnDemo';
import { getPeran, subscribe } from '../../services/bmn/bmnDemoStore';

const DAFTAR = [
  { path: '/bmn/scan', icon: 'qr_code_scanner', title: 'Scan QR BMN', description: 'Scan stiker barang atau QR ruangan', kata: 'kamera barcode nup siman' },
  { path: '/bmn/monitoring', icon: 'monitoring', title: 'Monitoring BMN', description: 'Kondisi, pemegang, dan lokasi barang', kata: 'aset barang ruangan dbr' },
  { path: '/bmn/pengajuan', icon: 'assignment_add', title: 'Pengajuan BMN', description: 'Daftar pengajuan dan statusnya', kata: 'tiket draft' },
  { path: '/bmn/pengajuan/formulir', icon: 'add_circle', title: 'Buat Pengajuan BMN', description: 'Perbaikan, peminjaman, pengembalian, atau usulan', kata: 'formulir rusak pinjam servis' },
  { path: '/bmn/tindak-lanjut', icon: 'fact_check', title: 'Tindak Lanjut BMN', description: 'Proses pengajuan yang masuk', kata: 'rekanan rekomendasi', izin: 'tindak_lanjut' },
  { path: '/bmn/penghapusan/usulan', icon: 'inventory', title: 'Penampungan / Usulan Penghapusan', description: 'Barang Rusak Berat', kata: 'hapus gudang', izin: 'penghapusan' },
  { path: '/bmn/penghapusan/sk', icon: 'task', title: 'SK Penghapusan', description: 'SK kolektif dan arsipnya', kata: 'hapus surat keputusan', izin: 'penghapusan' },
  { path: '/bmn/data-master/barang', icon: 'inventory_2', title: 'Master Barang BMN', description: 'Data master barang', kata: 'import excel nup', izin: 'data_master' },
  { path: '/bmn/data-master/rekanan', icon: 'handyman', title: 'Master Rekanan', description: 'Tempat servis dan kontaknya', kata: 'vendor servis', izin: 'data_master' },
];

/** Pencarian cepat pada demo BMN: hanya halaman yang aktif di demo, sesuai peran simulasi. */
const BmnQuickSearch = ({ onClose }) => {
  const peran = useSyncExternalStore(subscribe, getPeran);
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [cari, setCari] = useState('');
  const [sorot, setSorot] = useState(0);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const kata = cari.trim().toLowerCase();
  const hasil = DAFTAR.filter(
    (m) => punyaIzin(peran, m.izin) && `${m.title} ${m.description} ${m.kata}`.toLowerCase().includes(kata)
  );

  const buka = (menu) => {
    if (!menu) return;
    onClose();
    navigate(menu.path);
  };
  const geser = (langkah) => setSorot((lama) => (lama + langkah + hasil.length) % (hasil.length || 1));
  const handleKeyDown = (e) => {
    const aksi = { ArrowDown: () => geser(1), ArrowUp: () => geser(-1), Enter: () => buka(hasil[sorot]), Escape: onClose }[e.key];
    if (!aksi) return;
    e.preventDefault();
    aksi();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-xs animate-fadeIn" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Pencarian cepat BMN"
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-200 dark:border-slate-800">
          <span className="material-symbols-outlined text-2xl text-primary shrink-0" aria-hidden="true">search</span>
          <input
            ref={inputRef}
            type="text"
            aria-label="Cari menu BMN"
            value={cari}
            onChange={(e) => { setCari(e.target.value); setSorot(0); }}
            placeholder="Cari menu BMN, misalnya Scan QR"
            className="w-full bg-transparent border-none text-base text-gray-800 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-0"
          />
        </div>
        <ul className="overflow-y-auto p-2">
          {hasil.map((m, i) => (
            <li key={m.path}>
              <button
                type="button"
                onClick={() => buka(m)}
                onMouseEnter={() => setSorot(i)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left cursor-pointer ${
                  i === sorot ? 'bg-primary text-white' : 'text-gray-800 dark:text-gray-100'
                }`}
              >
                <span className="material-symbols-outlined shrink-0" aria-hidden="true">{m.icon}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{m.title}</span>
                  <span className={`block text-xs ${i === sorot ? 'text-white/90' : 'text-gray-600 dark:text-gray-400'}`}>{m.description}</span>
                </span>
              </button>
            </li>
          ))}
          {hasil.length === 0 && <li className="py-10 text-center text-sm text-gray-600 dark:text-gray-400">Menu tidak ditemukan. Modul lain nonaktif pada demo BMN.</li>}
        </ul>
      </div>
    </div>
  );
};

export default BmnQuickSearch;
