import React, { useState, useEffect } from 'react';
import { ArrowRightLeft, Check, X, AlertTriangle } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';

const TINGKAT_OPTIONS = [
  { value: 'pemprov', label: 'Pemerintah Provinsi' },
  { value: 'pemkab_pemkot', label: 'Pemerintah Kab/Kota' },
  { value: 'instansi_vertikal_lain', label: 'Instansi Vertikal Lain' },
  { value: 'akademisi', label: 'Akademisi / Perguruan Tinggi' },
  { value: 'lainnya', label: 'Lainnya' },
];

/**
 * Modal konfirmasi pemindahan data Mitra ke tabel Stakeholder.
 */
const MoveToStakeholderModal = ({ isOpen, onClose, mitra, submitting = false, onSubmit }) => {
  const [namaInstansi, setNamaInstansi] = useState('');
  const [tingkatDaerah, setTingkatDaerah] = useState('pemprov');
  const [keterangan, setKeterangan] = useState('');

  useEffect(() => {
    if (isOpen && mitra) {
      setNamaInstansi(mitra.jabatan || '');
      setTingkatDaerah('pemprov');
      setKeterangan(`Dipindahkan dari Master Mitra (${mitra.satuan_kerja?.nama || mitra.satuan_kerja_kode || '-'})`);
    }
  }, [isOpen, mitra]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      nama_instansi: namaInstansi.trim(),
      tingkat_daerah: tingkatDaerah,
      keterangan: keterangan.trim() || null,
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Pindahkan Mitra ke Stakeholder" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
          <div className="flex items-start gap-2">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Pindahkan: {mitra?.nama} ({mitra?.nik_nip || 'Tanpa NIK/NIP'})</p>
              <p className="mt-0.5">
                Jika mitra ini masih terhubung pada riwayat Surat Tugas, Permohonan, atau Rekening, data mitra lama akan
                <strong> dinonaktifkan</strong> agar riwayat lama tetap utuh. Jika belum pernah dipakai, data mitra lama akan dihapus.
              </p>
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Nama Instansi / Dinas <span className="text-red-500">*</span>
          </label>
          <Input
            required
            value={namaInstansi}
            onChange={(e) => setNamaInstansi(e.target.value)}
            placeholder="Contoh: Bappeda Provinsi Lampung / Diskominfotik"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Tingkat Daerah <span className="text-red-500">*</span>
          </label>
          <Select value={tingkatDaerah} onChange={(e) => setTingkatDaerah(e.target.value)}>
            {TINGKAT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Keterangan
          </label>
          <Input
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Catatan tambahan (opsional)"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
          <Button type="button" variant="secondary" leftIcon={<X size={16} />} onClick={onClose}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={submitting || !namaInstansi.trim()}
            leftIcon={<ArrowRightLeft size={16} />}
          >
            {submitting ? 'Memindahkan...' : 'Pindahkan ke Stakeholder'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default MoveToStakeholderModal;
