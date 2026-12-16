import React, { useMemo } from 'react';
import Button from '../../../components/ui/Button';
import { formatDateRange } from '../../../lib/dateUtils';

const formatTanggalLong = (val) => {
  if (!val) return '-';
  const d = new Date(val);
  if (isNaN(d)) return String(val);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
};

const formatWaktuWIB = (val) => {
  if (!val) return '-';
  return String(val).slice(0, 5).replace(':', '.') + ' WIB';
};

const resolveKategoriLabel = (k) => {
  const val = String(k || '').toLowerCase();
  if (val === 'bps') return 'Organik';
  if (val === 'stakeholder') return 'Stakeholder';
  return 'Mitra';
};

const Step4 = ({ formData, prevStep, handleSubmit, satuanKerjaList = [], pegawaiList = [], rooms = [] }) => {
  const namaSatuanKerja = useMemo(() => {
    if (!formData.satuan_kerja_kode) return '-';
    const sk = satuanKerjaList.find(s => String(s.kode) === String(formData.satuan_kerja_kode));
    return sk ? (sk.nama_satuan_kerja || sk.nama || sk.kode) : formData.satuan_kerja_kode;
  }, [formData.satuan_kerja_kode, satuanKerjaList]);

  const namaRuangan = useMemo(() => {
    if (!formData.rapat_room_id) return '-';
    const r = rooms.find(x => String(x.id) === String(formData.rapat_room_id));
    return r ? (r.nama_room || r.name || `Ruangan ${r.id}`) : formData.rapat_room_id;
  }, [formData.rapat_room_id, rooms]);

  const getNamaPegawai = (nipBaru) => {
    if (!nipBaru) return '-';
    const p = pegawaiList.find(x => String(x.nip_baru) === String(nipBaru));
    if (p) return p.nama || p.nama_gelar || p.name || nipBaru;
    return nipBaru;
  };

  const pesertaList = Array.isArray(formData.peserta) ? formData.peserta : [];
  const totalPeserta = pesertaList.length;
  const jumlahKonsumsiFallback = Number(formData.jumlah_konsumsi) || totalPeserta;
  const adaKonsumsi = Boolean(formData.snack_corner || formData.snack_box || formData.kopi_teh);

  return (
    <div className="space-y-6">
      <div className="space-y-6 overflow-y-auto max-h-[60vh] pr-2 custom-scrollbar">
        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
          <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-blue-600 rounded-full"></span>
            Informasi Umum
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div className="md:col-span-2">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Satuan Kerja</p>
              <p className="text-gray-900 dark:text-white font-medium">{namaSatuanKerja}</p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nama Kegiatan</p>
              <p className="text-gray-900 dark:text-white font-medium">{formData.nama_kegiatan || '-'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Jenis Rapat</p>
              <p className="text-gray-900 dark:text-white capitalize">{formData.jenis_rapat || '-'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Jumlah Peserta</p>
              <p className="text-gray-900 dark:text-white">{totalPeserta} Orang</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tanggal</p>
              <p className="text-gray-900 dark:text-white">{formatDateRange(formData.tanggal, formData.tanggal_selesai || formData.tanggal)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Waktu</p>
              <p className="text-gray-900 dark:text-white">
                {formatWaktuWIB(formData.waktu_mulai)} – {formatWaktuWIB(formData.waktu_selesai)}
              </p>
            </div>
            {(formData.jenis_rapat === 'offline' || formData.jenis_rapat === 'hybrid') && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Ruangan</p>
                <p className="text-gray-900 dark:text-white">{namaRuangan}</p>
              </div>
            )}
            {(formData.jenis_rapat === 'online' || formData.jenis_rapat === 'hybrid') && (
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Akun Zoom</p>
                <p className="text-gray-600 dark:text-gray-300 italic text-xs">
                  Akan ditentukan oleh Operator TI saat proses approval.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
          <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-blue-600 rounded-full"></span>
            Petugas Rapat
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-4 text-sm">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Penanggung Jawab Rapat</p>
              <p className="text-gray-900 dark:text-white">{getNamaPegawai(formData.penanggung_jawab_nip_baru)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Pemimpin Rapat</p>
              <p className="text-gray-900 dark:text-white">{getNamaPegawai(formData.pemimpin_rapat_nip_baru)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Notulis Rapat</p>
              <p className="text-gray-900 dark:text-white">{getNamaPegawai(formData.notulis_nip_baru)}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-2">
              <span className="w-1.5 h-4 bg-blue-600 rounded-full"></span>
              Daftar Peserta
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">Total {totalPeserta} orang</span>
          </div>
          <div className="overflow-hidden rounded-lg border border-gray-100 dark:border-gray-700">
            <div className="max-h-64 overflow-auto">
              <table className="w-full text-sm">
                <thead className="bg-white dark:bg-gray-900 text-xs uppercase text-gray-500 dark:text-gray-400 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left w-12">No</th>
                    <th className="px-3 py-2 text-left">Nama</th>
                    <th className="px-3 py-2 text-left w-28">Kategori</th>
                    <th className="px-3 py-2 text-left w-40">NIP / NIK</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                  {pesertaList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-xs text-gray-400">
                        Belum ada peserta terdaftar.
                      </td>
                    </tr>
                  ) : pesertaList.map((p, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/40">
                      <td className="px-3 py-2 text-gray-500">{idx + 1}</td>
                      <td className="px-3 py-2 text-gray-900 dark:text-white">
                        <div className="font-medium">{p.nama || '-'}</div>
                        {(p.jabatan || p.satker) && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {[p.jabatan, p.satker].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          String(p.kategori).toLowerCase() === 'bps'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                        }`}>
                          {resolveKategoriLabel(p.kategori)}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-300">{p.nip_baru || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
          <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-blue-600 rounded-full"></span>
            Konsumsi dan Catatan
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Kebutuhan Konsumsi</p>
              <div className="flex flex-wrap gap-2 mt-1">
                {formData.snack_corner && (
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[11px] rounded-md font-medium">
                    Snack Corner
                  </span>
                )}
                {formData.snack_box && (
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[11px] rounded-md font-medium">
                    Snack Box
                  </span>
                )}
                {formData.kopi_teh && (
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[11px] rounded-md font-medium">
                    Kopi & Teh
                  </span>
                )}
                {!adaKonsumsi && <span className="text-gray-400 text-[11px]">Tidak ada</span>}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                {adaKonsumsi ? 'Jumlah Konsumsi' : 'Jumlah Konsumsi (tidak ada)'}
              </p>
              <p className="text-gray-900 dark:text-white">
                {adaKonsumsi ? `${jumlahKonsumsiFallback} paket` : '-'}
              </p>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Catatan Tambahan</p>
              <p className="text-gray-900 dark:text-white whitespace-pre-line italic">{formData.catatan || '-'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-between pt-6">
        <Button
          onClick={prevStep}
          intent="back"
          leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">arrow_back</span>}
        >
          Sebelumnya
        </Button>
        <Button onClick={handleSubmit} leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">arrow_upward</span>} intent="submit">
          Submit
        </Button>
      </div>
    </div>
  );
};

export default Step4;
