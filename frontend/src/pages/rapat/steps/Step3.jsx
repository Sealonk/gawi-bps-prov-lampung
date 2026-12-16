import React from 'react';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';

const Step3 = ({ formData, setFormData, prevStep, nextStep, hideNavigation = false }) => {
  const handleChange = e => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const adaKonsumsi = Boolean(formData.snack_corner || formData.snack_box || formData.kopi_teh);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/30 p-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Konsumsi dan Lainnya</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Kebutuhan Konsumsi
            </label>
            <div className="flex flex-wrap items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  name="snack_corner"
                  checked={formData.snack_corner}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm text-gray-600 dark:text-gray-400 group-hover:text-primary transition-colors">
                  Snack Corner
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  name="snack_box"
                  checked={formData.snack_box}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm text-gray-600 dark:text-gray-400 group-hover:text-primary transition-colors">
                  Snack Box
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  name="kopi_teh"
                  checked={formData.kopi_teh}
                  onChange={handleChange}
                  className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                />
                <span className="text-sm text-gray-600 dark:text-gray-400 group-hover:text-primary transition-colors">
                  Kopi / Teh
                </span>
              </label>
            </div>
          </div>

          {adaKonsumsi ? (
            <div className="mt-4 max-w-xs">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Jumlah Konsumsi
              </label>
              <Input
                type="number"
                name="jumlah_konsumsi"
                value={formData.jumlah_konsumsi}
                onChange={handleChange}
                placeholder="Contoh: 30"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Jumlah paket konsumsi (opsional, default: {formData.jumlah_peserta || 0}).
              </p>
            </div>
          ) : null}
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/30 p-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {adaKonsumsi ? 'Catatan' : 'Catatan (Konsumsi tidak ada)'}
          </label>
          <textarea
            name="catatan"
            value={formData.catatan}
            onChange={handleChange}
            rows={4}
            placeholder="Tambahkan catatan, kebutuhan khusus, atau informasi tambahan..."
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-800 dark:text-white text-sm"
          />
        </div>
      </div>

      {!hideNavigation && (
        <div className="flex justify-between pt-6">
          <Button
            onClick={prevStep}
            intent="back"
            leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">arrow_back</span>}
          >
            Sebelumnya
          </Button>
          <Button onClick={nextStep} intent="submit">Berikutnya</Button>
        </div>
      )}
    </div>
  );
};

export default Step3;
