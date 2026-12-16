import React from 'react';
import { Save, Upload, Code, Info } from 'lucide-react';
import Button from '../../../components/ui/Button';

/**
 * Komponen Form Konfigurasi Aplikasi
 * Menangani upload logo dan input data identitas sistem aplikasi
 */
const PengaturanAplikasiForm = ({
  formData,
  saving,
  onChange,
  onFileChange,
  onSubmit,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xs border border-gray-200 dark:border-gray-700 overflow-hidden">
      <form onSubmit={onSubmit} className="p-6 space-y-8">
        {/* Section: Identitas Aplikasi */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Identitas Visual</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Logo dan nama yang akan tampil di header, login page, dan sidebar.
            </p>

            <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors cursor-pointer relative group">
              <input
                type="file"
                accept="image/*"
                onChange={onFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />

              {formData.logoUrl ? (
                <div className="relative w-32 h-32">
                  <img
                    src={formData.logoUrl}
                    alt="App Logo"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                    <Upload className="text-white w-8 h-8" />
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Upload className="text-gray-400 w-8 h-8" />
                  </div>
                  <span className="text-sm font-medium text-primary">Upload Logo Baru</span>
                  <p className="text-xs text-gray-400 mt-1">PNG, JPG (Maks. 2MB)</p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Nama Aplikasi
              </label>
              <input
                type="text"
                name="appName"
                value={formData.appName}
                onChange={onChange}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="Contoh: GAWI"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Deskripsi Aplikasi
              </label>
              <textarea
                name="appDescription"
                rows="3"
                value={formData.appDescription}
                onChange={onChange}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="Deskripsi singkat tentang aplikasi ini..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Versi Aplikasi
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Info className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    name="appVersion"
                    value={formData.appVersion}
                    onChange={onChange}
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    placeholder="v1.0.0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  URL Source Code
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Code className="h-4 w-4 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    name="sourceCodeUrl"
                    value={formData.sourceCodeUrl}
                    onChange={onChange}
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                    placeholder="https://github.com/..."
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Teks Footer
              </label>
              <input
                type="text"
                name="footerText"
                value={formData.footerText}
                onChange={onChange}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
                placeholder="Copyright © 2024..."
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <Button
            type="submit"
            disabled={saving}
            intent="submit"
            leftIcon={
              saving ? (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              ) : (
                <Save className="w-4 h-4" />
              )
            }
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default PengaturanAplikasiForm;
