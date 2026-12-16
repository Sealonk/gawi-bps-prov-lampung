import React from 'react';
import { ArrowLeft, CalendarRange, Users, Coffee, Save } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Step1 from '../steps/Step1';
import Step2 from '../steps/Step2';
import Step3 from '../steps/Step3';

/**
 * Formulir satu halaman (single-page) standar untuk Tambah & Edit Booking Rapat.
 */
const BookingFormSinglePage = ({
  formData,
  setFormData,
  bookingPeserta = [],
  submitting = false,
  submitLabel = 'Simpan Booking Rapat',
  onCancel,
  onSubmit,
}) => {
  return (
    <div className="space-y-6">
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5 border-b border-gray-100 pb-3 dark:border-gray-700/70">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
            <CalendarRange size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              1. Informasi Umum & Jadwal Rapat
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Pilih satuan kerja, cek ketersediaan jadwal, dan tentukan waktu rapat.
            </p>
          </div>
        </div>
        <Step1 formData={formData} setFormData={setFormData} hideNavigation />
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5 border-b border-gray-100 pb-3 dark:border-gray-700/70">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
            <Users size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              2. Petugas & Daftar Peserta Rapat
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tentukan penanggung jawab, pemimpin rapat, notulis, serta daftar peserta (Organik, Stakeholder, Mitra).
            </p>
          </div>
        </div>
        <Step2
          formData={formData}
          setFormData={setFormData}
          bookingPeserta={bookingPeserta}
          hideNavigation
        />
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5 border-b border-gray-100 pb-3 dark:border-gray-700/70">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
            <Coffee size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              3. Konsumsi & Catatan Tambahan
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Atur kebutuhan konsumsi rapat dan catatan khusus bila diperlukan.
            </p>
          </div>
        </div>
        <Step3 formData={formData} setFormData={setFormData} hideNavigation />
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-700 dark:bg-gray-800">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={submitting}
          leftIcon={<ArrowLeft size={16} />}
        >
          Kembali
        </Button>
        <Button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          intent="submit"
          leftIcon={<Save size={16} />}
        >
          {submitting ? 'Menyimpan...' : submitLabel}
        </Button>
      </div>
    </div>
  );
};

export default BookingFormSinglePage;
