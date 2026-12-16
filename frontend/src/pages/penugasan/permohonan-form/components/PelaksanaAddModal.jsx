import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { X, Check } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';
import SearchableSelect from '../../../../components/ui/SearchableSelect';
import MultiSelect from '../../../../components/ui/MultiSelect';
import { showAlert } from '../../../../lib/sweetalert';

/**
 * Modal Tambah / Edit Blok Pelaksana Tugas
 */
const PelaksanaAddModal = ({
  open,
  onClose,
  onSave,
  satuanKerjaOptions,
  pelaksanaOptions,
  onSearchPelaksana
}) => {
  const [type, setType] = useState('pegawai');
  const [selectedIds, setSelectedIds] = useState([]);
  const [ketuaId, setKetuaId] = useState('');
  const [tglBerangkat, setTglBerangkat] = useState('');
  const [tglPulang, setTglPulang] = useState('');
  const [tujuanSatker, setTujuanSatker] = useState('');
  const [tujuanLainnya, setTujuanLainnya] = useState('');

  const handleSubmit = () => {
    if (selectedIds.length === 0) {
      showAlert.error('Pilih minimal satu orang pelaksana');
      return;
    }
    if (!tglBerangkat || !tglPulang) {
      showAlert.error('Tentukan tanggal berangkat dan tanggal pulang');
      return;
    }
    const lokasi = tujuanLainnya || tujuanSatker;
    if (!lokasi) {
      showAlert.error('Tentukan lokasi tujuan perjalanan dinas');
      return;
    }

    const displayNames = selectedIds.map((id) => {
      const opt = pelaksanaOptions.find((o) => String(o.value) === String(id));
      return opt ? opt.displayName || opt.label : String(id);
    });

    onSave({
      type,
      tipe_pelaksana: type === 'mitra' ? 'Mitra' : 'Organik',
      pegawai_ids: type === 'pegawai' ? selectedIds : [],
      mitra_ids: type === 'mitra' ? selectedIds : [],
      ketua_pelaksana_id: ketuaId || null,
      tgl_berangkat: tglBerangkat,
      tgl_pulang: tglPulang,
      lokasi_tujuan: lokasi,
      display_names: displayNames,
      pelaksana_label: displayNames.join(', ')
    });

    onClose();
  };

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="Tambah Pelaksana Tugas"
      size="xl"
      className="animate-modal-slide-up"
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            Kategori Pelaksana *
          </label>
          <div className="flex gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm">
              <input
                type="radio"
                name="pelaksana_type"
                value="pegawai"
                checked={type === 'pegawai'}
                onChange={() => {
                  setType('pegawai');
                  setSelectedIds([]);
                  onSearchPelaksana('', 'pegawai');
                }}
              />
              <span>Pegawai Organik</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm">
              <input
                type="radio"
                name="pelaksana_type"
                value="mitra"
                checked={type === 'mitra'}
                onChange={() => {
                  setType('mitra');
                  setSelectedIds([]);
                  onSearchPelaksana('', 'mitra');
                }}
              />
              <span>Mitra Statistik</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
            Pilih Nama Pelaksana (Bisa Lebih Dari Satu) *
          </label>
          <MultiSelect
            options={pelaksanaOptions}
            value={selectedIds}
            onChange={setSelectedIds}
            onSearch={(q) => onSearchPelaksana(q, type)}
            placeholder="Cari nama pegawai / mitra..."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Tanggal Berangkat *
            </label>
            <Input
              type="date"
              value={tglBerangkat}
              onChange={(e) => setTglBerangkat(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Tanggal Pulang *
            </label>
            <Input
              type="date"
              value={tglPulang}
              onChange={(e) => setTglPulang(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Tujuan Satker
            </label>
            <Select
              value={tujuanSatker}
              onChange={(e) => setTujuanSatker(e.target.value)}
            >
              <option value="">Pilih Kantor BPS Tujuan</option>
              {satuanKerjaOptions.map((s) => (
                <option key={s.id || s.kode} value={s.nama}>
                  {s.nama}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Atau Lokasi Lainnya
            </label>
            <Input
              value={tujuanLainnya}
              onChange={(e) => setTujuanLainnya(e.target.value)}
              placeholder="Contoh: Hotel Novotel Lampung"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-700">
          <Button variant="outline" size="sm" leftIcon={<X size={14} />} onClick={onClose}>
            Batal
          </Button>
          <Button size="sm" leftIcon={<Check size={14} />} onClick={handleSubmit}>
            Tambahkan
          </Button>
        </div>
      </div>
    </Modal>
  );
};

PelaksanaAddModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  satuanKerjaOptions: PropTypes.array.isRequired,
  pelaksanaOptions: PropTypes.array.isRequired,
  onSearchPelaksana: PropTypes.func.isRequired
};

export default PelaksanaAddModal;
