import React from 'react';
import PropTypes from 'prop-types';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';

/**
 * Step 1: Informasi Umum Permohonan
 */
const Step1InformasiUmum = ({
  formData,
  setFormData,
  satuanKerjaOptions,
  isReadOnly,
  canChooseSatker
}) => {
  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Satuan Kerja *
        </label>
        <Select
          name="satuan_kerja_kode"
          value={formData.satuan_kerja_kode}
          onChange={(e) => setFormData((prev) => ({ ...prev, satuan_kerja_kode: e.target.value }))}
          disabled={isReadOnly || !canChooseSatker}
          required
        >
          <option value="">Pilih Satuan Kerja</option>
          {satuanKerjaOptions.map((satker) => (
            <option key={satker.id || satker.kode} value={satker.kode}>
              {`[${satker.kode}] ${satker.nama}`}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Judul Permohonan *
        </label>
        <Input
          type="text"
          name="judul"
          value={formData.judul}
          onChange={(e) => setFormData((prev) => ({ ...prev, judul: e.target.value }))}
          placeholder="Contoh: Pengawasan Lapangan SAKERNAS Agustus 2026"
          disabled={isReadOnly}
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Tujuan Kegiatan *
        </label>
        <textarea
          name="tujuan_kegiatan"
          value={formData.tujuan_kegiatan}
          onChange={(e) => setFormData((prev) => ({ ...prev, tujuan_kegiatan: e.target.value }))}
          placeholder="Uraikan tujuan dan urgensi kegiatan..."
          disabled={isReadOnly}
          rows={3}
          className="w-full text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Output Kegiatan
        </label>
        <Input
          type="text"
          name="output_kegiatan"
          value={formData.output_kegiatan}
          onChange={(e) => setFormData((prev) => ({ ...prev, output_kegiatan: e.target.value }))}
          placeholder="Contoh: Laporan Pengawasan Lapangan Selesai"
          disabled={isReadOnly}
        />
      </div>
    </div>
  );
};

Step1InformasiUmum.propTypes = {
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  satuanKerjaOptions: PropTypes.array.isRequired,
  isReadOnly: PropTypes.bool.isRequired,
  canChooseSatker: PropTypes.bool.isRequired
};

export default Step1InformasiUmum;
