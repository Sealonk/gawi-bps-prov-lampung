import React, { useState } from 'react';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import SearchableSelect from '@/components/ui/SearchableSelect';
import AsyncSearchableSelect from '@/components/ui/AsyncSearchableSelect';
import MultiSelect from '@/components/ui/MultiSelect';
import FileUpload from '@/components/ui/FileUpload';
import Button from '@/components/ui/Button';
import { 
  User, 
  Mail, 
  Lock, 
  Calendar, 
  DollarSign, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

/**
 * ============================================================================
 * FORM & INPUT FIELD STANDARDS & TEMPLATE GUIDE - GAWI APP
 * ============================================================================
 * Panduan dan template implementasi seluruh komponen form input di GAWI App.
 * Developer TIDAK PERLU lagi mendesain ulang komponen input dari nol.
 * Gunakan selalu komponen terpusat dari `@/components/ui/`.
 *
 * ATURAN UMUM FORM & INPUT:
 * 1. Setiap input WAJIB memiliki `<label>` yang jelas dengan font-semibold.
 * 2. Field wajib diisi WAJIB ditandai asterisk merah: `<span className="text-red-500">*</span>`.
 * 3. Pesan error validasi WAJIB menggunakan bahasa Indonesia dan tampil di bawah input (`text-xs text-red-500`).
 * 4. Helper text / catatan kecil WAJIB menggunakan `text-xs text-gray-500 dark:text-gray-400`.
 * 5. Gunakan `disabled` dan visual styling yang jelas saat proses submission/loading (`opacity-60 cursor-not-allowed`).
 */
export const FormInputGuide = () => {
  // State contoh untuk masing-masing tipe input
  const [formData, setFormData] = useState({
    nama: '',
    email: '',
    password: '',
    nominal: '',
    tanggal: '',
    satkerId: '',
    pegawaiId: '',
    kategoriList: [],
    fileBukti: null,
  });

  const [errors, setErrors] = useState({
    email: 'Format email tidak valid (harus @bps.go.id)',
  });

  // Opsi statis untuk Select & SearchableSelect
  const satkerOptions = [
    { value: '1800', label: 'BPS Provinsi Lampung' },
    { value: '1801', label: 'BPS Kabupaten Lampung Barat' },
    { value: '1802', label: 'BPS Kabupaten Tanggamus' },
    { value: '1803', label: 'BPS Kabupaten Lampung Selatan' },
    { value: '1871', label: 'BPS Kota Bandar Lampung' },
  ];

  const kategoriOptions = [
    { value: 'kepegawaian', label: 'Kepegawaian' },
    { value: 'keuangan', label: 'Keuangan & Perjadin' },
    { value: 'umum', label: 'Umum & Logistik' },
    { value: 'teknis', label: 'Teknis Statistik' },
  ];

  // Mock function pencarian asynchronous untuk AsyncSearchableSelect
  const loadPegawaiOptions = async (keyword) => {
    // Di aplikasi nyata: panggil service API `getPegawaiLookup({ search: keyword })`
    return [
      { value: '198501012010011001', label: 'Budi Santoso, S.Si - 198501012010011001' },
      { value: '199002022012022002', label: 'Siti Aminah, M.E. - 199002022012022002' },
      { value: '199203032014031003', label: 'Ahmad Fauzi, S.Tr.Stat - 199203032014031003' },
    ].filter(item => item.label.toLowerCase().includes((keyword || '').toLowerCase()));
  };

  return (
    <div className="space-y-8 p-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Panduan Standar Komponen Input Form
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Koleksi template siap pakai untuk text field, select options, searchable select, file upload, dan validasi form.
        </p>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 1. STANDAR TEXT FIELD / INPUT                                      */}
      {/* ------------------------------------------------------------------ */}
      <Card title="1. Standar Text Input & Validasi Error" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Input Standar dengan Prefix Icon */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <Input
              type="text"
              placeholder="Masukkan nama lengkap beserta gelar"
              value={formData.nama}
              onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
              icon={User}
              required
            />
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Isikan sesuai nama yang terdaftar di SK Kepegawaian.
            </p>
          </div>

          {/* Input dengan Error State */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Email Dinas BPS <span className="text-red-500">*</span>
            </label>
            <Input
              type="email"
              placeholder="nama.user@bps.go.id"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              icon={Mail}
              error={errors.email}
            />
            {errors.email && (
              <p className="text-xs text-red-500 flex items-center gap-1 mt-1">
                <AlertCircle size={12} /> {errors.email}
              </p>
            )}
          </div>

          {/* Input Nominal / Angka */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Nominal Anggaran (Rp) <span className="text-red-500">*</span>
            </label>
            <Input
              type="number"
              min="0"
              placeholder="Contoh: 1500000"
              value={formData.nominal}
              onChange={(e) => setFormData({ ...formData, nominal: e.target.value })}
              icon={DollarSign}
            />
          </div>

          {/* Input Tanggal */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Tanggal Pelaksanaan <span className="text-red-500">*</span>
            </label>
            <Input
              type="date"
              value={formData.tanggal}
              onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
              icon={Calendar}
            />
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* 2. STANDAR SELECT OPTIONS & SEARCHABLE SELECT                     */}
      {/* ------------------------------------------------------------------ */}
      <Card title="2. Standar Select Options & Dropdown" className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* A. Native Select: Pilihan sedikit / statis (< 10 opsi) */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Satuan Kerja (Native Select) <span className="text-red-500">*</span>
            </label>
            <Select
              value={formData.satkerId}
              onChange={(e) => setFormData({ ...formData, satkerId: e.target.value })}
            >
              <option value="">-- Pilih Satuan Kerja --</option>
              {satkerOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  [{opt.value}] {opt.label}
                </option>
              ))}
            </Select>
            <p className="text-xs text-gray-500">
              Gunakan Native Select jika opsi statis dan berjumlah kurang dari 10.
            </p>
          </div>

          {/* B. SearchableSelect: Opsi banyak dengan pencarian instan lokal */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Satuan Kerja (Searchable Select) <span className="text-red-500">*</span>
            </label>
            <SearchableSelect
              options={satkerOptions}
              value={formData.satkerId}
              onChange={(val) => setFormData({ ...formData, satkerId: val })}
              placeholder="Ketik untuk mencari satker..."
              isClearable
            />
            <p className="text-xs text-gray-500">
              Mendukung filter instan dengan mengetik kata kunci.
            </p>
          </div>

          {/* C. AsyncSearchableSelect: Opsi ribuan / query API server-side */}
          <div className="space-y-1 md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Pilih Pegawai (Async Server-side Search) <span className="text-red-500">*</span>
            </label>
            <AsyncSearchableSelect
              loadOptions={loadPegawaiOptions}
              value={formData.pegawaiId}
              onChange={(val) => setFormData({ ...formData, pegawaiId: val })}
              placeholder="Ketik nama atau NIP pegawai..."
              debounceTimeout={300}
            />
            <p className="text-xs text-gray-500">
              Gunakan untuk dataset besar (Pegawai, Surat Tugas, Mitra) dengan debounce 300ms.
            </p>
          </div>

          {/* D. MultiSelect: Memilih lebih dari satu tag/opsi */}
          <div className="space-y-1 md:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Kategori Terkait (Multi-Select Tag)
            </label>
            <MultiSelect
              options={kategoriOptions}
              value={formData.kategoriList}
              onChange={(vals) => setFormData({ ...formData, kategoriList: vals })}
              placeholder="Pilih satu atau lebih kategori..."
            />
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* 3. STANDAR FILE UPLOAD                                             */}
      {/* ------------------------------------------------------------------ */}
      <Card title="3. Standar File Upload & Validasi Berkas" className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
            Upload Dokumen Pendukung (PDF / Scan Bukti) <span className="text-red-500">*</span>
          </label>
          <FileUpload
            accept=".pdf,.png,.jpg,.jpeg"
            maxSizeMB={2}
            value={formData.fileBukti}
            onChange={(file) => setFormData({ ...formData, fileBukti: file })}
            hint="Format berkas: PDF, PNG, JPG (Maksimal 2MB)"
          />
        </div>
      </Card>
    </div>
  );
};

export default FormInputGuide;
