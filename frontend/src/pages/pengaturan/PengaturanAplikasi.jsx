import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Save, Upload, Code, Info, Shield, Layers, RotateCcw, RefreshCw, CheckCircle2, Sliders, Settings } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import ActionDropdown from '../../components/ui/ActionDropdown';
import { showAlert } from '../../lib/sweetalert';
import { useQueryClient } from '@tanstack/react-query';
import { appSettingsQuery, updateAppSettings } from '../../services/appSettingsService';
import { checkRole } from '../../utils/roleHelper';
import { ROLES, ADMIN_ROLES } from '../../constants/roles';

const DEFAULT_SETTINGS = {
  appName: 'GAWI',
  appDescription: 'Platform digital terintegrasi untuk automasi administrasi dan persuratan di lingkungan BPS Provinsi Lampung',
  appVersion: 'v2.1.0',
  footerText: 'Gerakan Administrasi Wujudkan Integrasi',
  sourceCodeUrl: 'https://github.com/bps1800/gawi-app',
  logo: null,
  logoUrl: null
};

const PengaturanAplikasi = () => {
  const queryClient = useQueryClient();
  const { user, hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState(DEFAULT_SETTINGS);

  // Proteksi Halaman: Super Admin & Admin
  const roleNames = Array.isArray(user?.roles)
    ? user.roles.map(r => (typeof r === 'string' ? r : r.name))
    : [];
  const isSuperAdmin =
    checkRole(user, ADMIN_ROLES) ||
    roleNames.some(r => typeof r === 'string' && (r.endsWith(ROLES.SUPERADMIN) || r.endsWith(`-${ROLES.ADMIN}`))) ||
    roleNames.includes(ROLES.SUPER_ADMIN_LABEL) ||
    roleNames.includes(ROLES.ADMIN_LABEL) ||
    hasRole(ROLES.SUPERADMIN) ||
    hasRole(ROLES.GENERAL_SUPERADMIN);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await queryClient.fetchQuery(appSettingsQuery);
      setFormData({
        appName: data?.appName || DEFAULT_SETTINGS.appName,
        appDescription: data?.appDescription || DEFAULT_SETTINGS.appDescription,
        appVersion: data?.appVersion || DEFAULT_SETTINGS.appVersion,
        footerText: data?.footerText || DEFAULT_SETTINGS.footerText,
        sourceCodeUrl: data?.sourceCodeUrl || DEFAULT_SETTINGS.sourceCodeUrl,
        logoUrl: data?.logoUrl || null,
        logo: null
      });
    } catch (error) {
      console.warn('Failed to load remote settings, using system defaults', error);
      // Fallback gracefully so the form is never blank or inaccessible
      setFormData(prev => ({
        ...DEFAULT_SETTINGS,
        ...prev
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleResetDefaults = () => {
    showAlert.confirm(
      'Reset Pengaturan?',
      'Kembalikan parameter aplikasi ke konfigurasi bawaan GAWI?',
      'Ya, Reset'
    ).then((result) => {
      if (result.isConfirmed) {
        setFormData(DEFAULT_SETTINGS);
        showAlert.success('Pengaturan berhasil direset ke nilai default');
      }
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        logo: file,
        logoUrl: URL.createObjectURL(file)
      }));
    }
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSaving(true);
    
    try {
      await updateAppSettings(formData);
      void queryClient.invalidateQueries({ queryKey: appSettingsQuery.queryKey });
      
      showAlert.success({
        title: 'Berhasil',
        description: 'Pengaturan aplikasi telah berhasil diperbarui.'
      });
    } catch (error) {
      console.error('Save error', error);
      showAlert.error({
        title: 'Gagal Menyimpan',
        description: error.response?.data?.message || 'Terjadi kesalahan saat menyimpan pengaturan.'
      });
    } finally {
      setSaving(false);
    }
  };

  const actionDropdownItems = [
    {
      label: 'Simpan Perubahan',
      icon: <Save size={16} />,
      onClick: handleSubmit,
    },
    {
      label: 'Muat Ulang Pengaturan',
      icon: <RefreshCw size={16} />,
      onClick: fetchSettings,
    },
    { divider: true },
    {
      label: 'Kembalikan Nilai Default',
      icon: <RotateCcw size={16} />,
      onClick: handleResetDefaults,
    },
  ];

  if (!isSuperAdmin) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
          <Shield className="w-16 h-16 text-red-500 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Akses Ditolak</h2>
          <p className="text-gray-600 dark:text-gray-400 max-w-md">
            Halaman ini hanya dapat diakses oleh Administrator / Super Admin untuk konfigurasi sistem.
          </p>
        </div>
      </Layout>
    );
  }

  if (loading) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat pengaturan aplikasi..." />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <PageHeader
          icon={<Settings size={22} />}
          title="Pengaturan Aplikasi"
          subtitle="Konfigurasi identitas visual, versi sistem, dan parameter global aplikasi."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Konfigurasi', to: '#' },
            { label: 'Aplikasi', to: '#' }
          ]}
        />

        {/* Toolbar Container */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Sistem Aktif
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Versi Terpasang: <strong className="text-primary font-bold">{formData.appVersion}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="flex items-center gap-2"
            >
              <Save size={16} />
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
            <ActionDropdown items={actionDropdownItems} label="Aksi" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xs border border-gray-200 dark:border-gray-700 overflow-hidden">
          <form onSubmit={handleSubmit} className="p-6 space-y-8">
            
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
                  onChange={handleFileChange} 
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
                    <p className="text-xs text-gray-400 mt-1">PNG, JPG (Max 2MB)</p>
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
                  onChange={handleChange}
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
                  onChange={handleChange}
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
                      onChange={handleChange}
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
                      onChange={handleChange}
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
                  onChange={handleChange}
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
    </div>
    </Layout>
  );
};

export default PengaturanAplikasi;
