import { useState, useEffect } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { showAlert } from '../../../lib/sweetalert';
import { getAppSettings, updateAppSettings } from '../../../services/appSettingsService';
import { checkRole } from '../../../utils/roleHelper';
import { ROLES, ADMIN_ROLES } from '../../../constants/roles';

export const DEFAULT_SETTINGS = {
  appName: 'GAWI',
  appDescription: 'Platform digital terintegrasi untuk automasi administrasi dan persuratan di lingkungan BPS Provinsi Lampung',
  appVersion: 'v2.1.0',
  footerText: 'Gerakan Administrasi Wujudkan Integrasi',
  sourceCodeUrl: 'https://github.com/bps1800/gawi-app',
  logo: null,
  logoUrl: null
};

/**
 * Custom Hook usePengaturanAplikasi
 * Mengelola state konfigurasi global aplikasi, upload logo, dan sinkronisasi server
 */
export const usePengaturanAplikasi = () => {
  const { user, hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(DEFAULT_SETTINGS);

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

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await getAppSettings();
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
      setFormData(prev => ({
        ...DEFAULT_SETTINGS,
        ...prev
      }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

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
      showAlert.success('Pengaturan aplikasi berhasil disimpan');
    } catch (error) {
      console.error('Save error', error);
      showAlert.error(error.response?.data?.message || 'Terjadi kesalahan saat menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  };

  return {
    isSuperAdmin,
    loading,
    saving,
    formData,
    fetchSettings,
    handleResetDefaults,
    handleChange,
    handleFileChange,
    handleSubmit
  };
};
