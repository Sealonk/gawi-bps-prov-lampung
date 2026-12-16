import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { appSettingsQuery } from '../../services/appSettingsService';
import {
  Palette,
  Sun,
  Moon,
  Monitor,
  Check,
  RotateCcw,
  Sparkles,
  Sliders,
  CheckCircle2,
  Clock,
  Send,
  Calendar,
  Layers,
  FileText,
  LoaderCircle
} from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import ActionDropdown from '../../components/ui/ActionDropdown';
import {
  useTheme,
  THEME_COLOR_OPTIONS,
  THEME_MODE_OPTIONS,
  SIDEBAR_STYLE_OPTIONS
} from '../../contexts/ThemeContext';
import { updateGlobalTheme, resetGlobalTheme } from '../../services/themeService';
import {
  LOADING_STYLE_OPTIONS,
  getLoadingStyle,
  saveLoadingStyle,
  LoadingAnimation
} from '../../components/ui/PageLoading';
import { showAlert } from '../../lib/sweetalert';
import AlertTransitionSection from './theme/AlertTransitionSection';

const Theme = () => {
  const queryClient = useQueryClient();
  const invalidateAppSettings = () => queryClient.invalidateQueries({ queryKey: appSettingsQuery.queryKey });
  const {
    colorTheme,
    setColorTheme,
    mode,
    setMode,
    sidebarStyle,
    setSidebarStyle,
    resetToDefault,
    refreshGlobalTheme,
    currentColorConfig,
    currentModeConfig,
    currentSidebarConfig
  } = useTheme();

  const [notification, setNotification] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadingStyle, setLoadingStyle] = useState(getLoadingStyle);

  const handleSelectLoadingStyle = (id, name) => {
    setLoadingStyle(id);
    saveLoadingStyle(id);
  };

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 2800);
  };

  const handleSelectLoading = (id, name) => {
    handleSelectLoadingStyle(id, name);
    showNotification(`Animasi loading "${name}" diterapkan`);
  };

  const handleSelectColor = async (id, name) => {
    setColorTheme(id);
    try {
      await updateGlobalTheme({ color_theme: id });
      void invalidateAppSettings();
      showNotification(`Tema warna "${name}" berhasil disimpan untuk semua pengguna`);
    } catch (err) {
      console.error(err);
      showNotification(`Tema warna "${name}" diterapkan secara lokal`);
    }
  };

  const handleSelectMode = async (id, name) => {
    setMode(id);
    try {
      await updateGlobalTheme({ mode: id });
      void invalidateAppSettings();
      showNotification(`${name} berhasil disimpan untuk semua pengguna`);
    } catch (err) {
      console.error(err);
      showNotification(`${name} diterapkan secara lokal`);
    }
  };

  const handleSelectSidebar = async (id, name) => {
    setSidebarStyle(id);
    try {
      await updateGlobalTheme({ sidebar_style: id });
      void invalidateAppSettings();
      showNotification(`Gaya sidebar "${name}" berhasil disimpan untuk semua pengguna`);
    } catch (err) {
      console.error(err);
      showNotification(`Gaya sidebar "${name}" diterapkan secara lokal`);
    }
  };

  const handleSaveGlobal = async () => {
    setSaving(true);
    try {
      await updateGlobalTheme({
        color_theme: colorTheme,
        mode: mode,
        sidebar_style: sidebarStyle,
      });
      void invalidateAppSettings();
      await refreshGlobalTheme();
      showAlert.success('Tema Global Berhasil Disimpan', 'Konfigurasi tema telah disimpan ke server dan otomatis berlaku untuk seluruh pengguna GAWI.');
    } catch (err) {
      console.error(err);
      showAlert.error('Gagal Menyimpan', err?.response?.data?.message || 'Gagal menyimpan tema global');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    showAlert.confirm(
      'Reset Tema Global',
      'Kembalikan pengaturan tema, mode, dan sidebar ke konfigurasi awal bawaan GAWI untuk semua pengguna?',
      'Ya, Reset!'
    ).then(async (res) => {
      if (res.isConfirmed) {
        try {
          await resetGlobalTheme();
          void invalidateAppSettings();
          resetToDefault();
          showAlert.success('Pengaturan tema global berhasil dikembalikan ke default untuk semua pengguna');
        } catch (err) {
          console.error(err);
          resetToDefault();
          showAlert.info('Pengaturan tema direset secara lokal');
        }
      }
    });
  };

  const actionDropdownItems = [
    {
      label: 'Simpan Tema untuk Semua Pengguna',
      icon: <Check size={16} />,
      onClick: handleSaveGlobal,
    },
    { divider: true },
    {
      label: 'Mode Terang (Light)',
      icon: <Sun size={16} />,
      onClick: () => handleSelectMode('light', 'Mode Terang'),
    },
    {
      label: 'Mode Gelap (Dark)',
      icon: <Moon size={16} />,
      onClick: () => handleSelectMode('dark', 'Mode Gelap'),
    },
    {
      label: 'Ikuti Sistem (Auto)',
      icon: <Monitor size={16} />,
      onClick: () => handleSelectMode('system', 'Mode Sistem'),
    },
    { divider: true },
    {
      label: 'Reset ke Tema Bawaan',
      icon: <RotateCcw size={16} />,
      onClick: handleReset,
    },
  ];

  return (
    <Layout>
      <div className="w-full space-y-6 pb-8 animate-fadeIn">
        {/* Floating Notification */}
        {notification && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 bg-gray-900/95 dark:bg-gray-100/95 text-white dark:text-gray-900 text-sm font-medium rounded-xl shadow-2xl backdrop-blur-md border border-white/10 dark:border-gray-800 transition-all transform animate-bounce">
            <CheckCircle2 size={18} className="text-emerald-400 dark:text-emerald-600" />
            <span>{notification}</span>
          </div>
        )}

        {/* Page Header */}
        <PageHeader
          icon={<Palette size={24} />}
          title="Pengaturan Tema & Tampilan"
          subtitle="Sesuaikan palet warna, mode pencahayaan, dan gaya sidebar aplikasi GAWI. Perubahan yang disimpan oleh admin akan berlaku untuk seluruh pengguna sistem."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Konfigurasi', to: '#' },
            { label: 'Tema', to: '#' }
          ]}
        />

        {/* Toolbar Container */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-gray-600 dark:text-gray-300">Konfigurasi Aktif:</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-primary/10 text-primary border border-primary/20">
              <span className="size-2 rounded-full bg-primary"></span>
              {currentColorConfig.name}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
              {currentModeConfig.name}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
              {currentSidebarConfig.name}
            </span>
            <span className="text-[11px] text-gray-400 dark:text-gray-500 hidden md:inline">
              (Berlaku untuk semua pengguna)
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={saving}
              onClick={handleSaveGlobal}
              className="flex items-center gap-1.5 text-xs font-semibold shadow-xs"
              title="Simpan tema ke server agar otomatis diterapkan ke semua pengguna"
            >
              <Check size={14} />
              <span>Simpan Tema Global</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-primary border-gray-300 dark:border-gray-700 hover:border-primary cursor-pointer shrink-0"
              title="Reset ke pengaturan default untuk semua pengguna"
            >
              <RotateCcw size={14} />
              <span>Reset Default</span>
            </Button>
            <ActionDropdown items={actionDropdownItems} label="Aksi Tampilan" />
          </div>
        </div>

        {/* Section 1: Color Themes */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-primary" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Pilihan Kombinasi Warna
              </h2>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Tema aktif: <strong className="text-primary font-semibold">{currentColorConfig.name}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {THEME_COLOR_OPTIONS.map((theme) => {
              const isSelected = colorTheme === theme.id;

              return (
                <div
                  key={theme.id}
                  onClick={() => handleSelectColor(theme.id, theme.name)}
                  className={`group relative p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer bg-white dark:bg-gray-800/90 hover:shadow-lg ${
                    isSelected
                      ? 'border-primary ring-2 ring-primary/20 shadow-md transform -translate-y-0.5'
                      : 'border-gray-200 dark:border-gray-700/80 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  {/* Swatch Header Preview */}
                  <div
                    className="h-20 rounded-xl p-3 flex flex-col justify-between mb-3 shadow-inner relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.hoverColor} 60%, ${theme.accentColor} 100%)`
                    }}
                  >
                    <div className="flex items-center justify-between text-white">
                      <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/25 backdrop-blur-sm">
                        {theme.badge}
                      </span>
                      {isSelected ? (
                        <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-gray-900 shadow">
                          <Check size={12} className="stroke-[3]" />
                          Aktif
                        </span>
                      ) : (
                        <div className="size-5 rounded-full bg-white/20 group-hover:bg-white/40 flex items-center justify-center transition-colors">
                          <Check size={12} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      )}
                    </div>

                    {/* Color Dots */}
                    <div className="flex items-center gap-1.5 self-end">
                      {theme.swatches.map((color, idx) => (
                        <span
                          key={idx}
                          className="size-3.5 rounded-full border border-white/40 shadow-sm"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-gray-900 dark:text-white text-base group-hover:text-primary transition-colors">
                        {theme.name}
                      </h3>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 leading-relaxed">
                      {theme.description}
                    </p>
                  </div>

                  {/* Action button */}
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-gray-400">
                      {theme.primaryColor}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-colors ${
                        isSelected
                          ? 'bg-primary text-white'
                          : 'text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 group-hover:bg-primary/10 group-hover:text-primary'
                      }`}
                    >
                      {isSelected ? 'Terpilih' : 'Gunakan'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 2 & 3: Mode Tampilan & Gaya Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section 2: Mode Tampilan */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
              <Sun size={20} className="text-amber-500" />
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Mode Pencahayaan
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Pilih mode pencahayaan untuk area konten utama aplikasi.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {THEME_MODE_OPTIONS.map((item) => {
                const isSelected = mode === item.id;
                const IconComponent =
                  item.id === 'light' ? Sun : item.id === 'dark' ? Moon : Monitor;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelectMode(item.id, item.name)}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 dark:bg-primary/10 shadow-sm'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`p-2 rounded-lg ${
                            isSelected
                              ? 'bg-primary text-white'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                          }`}
                        >
                          <IconComponent size={18} />
                        </div>
                        {isSelected && (
                          <div className="size-5 rounded-full bg-primary text-white flex items-center justify-center">
                            <Check size={12} className="stroke-[3]" />
                          </div>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Section 3: Gaya Sidebar Gelap */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
              <Layers size={20} className="text-primary" />
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Gaya Sidebar Gelap
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Sidebar GAWI dibuat gelap secara default. Anda dapat memilih nuansa gelap favorit.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {SIDEBAR_STYLE_OPTIONS.map((style) => {
                const isSelected = sidebarStyle === style.id;

                return (
                  <div
                    key={style.id}
                    onClick={() => handleSelectSidebar(style.id, style.name)}
                    className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 dark:bg-primary/10 shadow-sm'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className="size-8 rounded-lg shadow-inner border border-white/20 flex items-center justify-center"
                          style={{ backgroundColor: style.bg }}
                        >
                          <span
                            className="size-2.5 rounded-full"
                            style={{ backgroundColor: currentColorConfig.primaryColor }}
                          />
                        </div>
                        {isSelected && (
                          <div className="size-5 rounded-full bg-primary text-white flex items-center justify-center">
                            <Check size={12} className="stroke-[3]" />
                          </div>
                        )}
                      </div>
                      <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                        {style.name}
                      </h3>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-snug">
                        {style.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Section 3b: Animasi Loading Halaman */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-gray-700">
            <LoaderCircle size={20} className="text-primary" />
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Animasi Loading Halaman
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Pilih animasi yang tampil saat halaman memuat data. Pengaturan disimpan di perangkat ini.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LOADING_STYLE_OPTIONS.map((option) => {
              const isSelected = loadingStyle === option.id;

              return (
                <div
                  key={option.id}
                  onClick={() => handleSelectLoading(option.id, option.name)}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-primary ring-2 ring-primary/20 bg-primary/5 dark:bg-primary/10 shadow-sm'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="size-12 rounded-lg bg-gray-50 dark:bg-gray-900/40 flex items-center justify-center">
                        <LoadingAnimation style={option.id} />
                      </div>
                      {isSelected && (
                        <div className="size-5 rounded-full bg-primary text-white flex items-center justify-center">
                          <Check size={12} className="stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white">
                      {option.name}
                    </h3>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Section 3c: Animasi Transisi Pesan & Dialog */}
        <AlertTransitionSection />

        {/* Section 4: Live Interactive Preview */}
        <Card className="p-6 space-y-6 overflow-hidden">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <Sliders size={20} className="text-primary" />
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Pratinjau Komponen Langsung (Live Preview)
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Berikut adalah gambaran bagaimana tombol, badge status, form, dan kartu statistik tampil dengan tema aktif.
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
              Live Interactive
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Component 1: Action Buttons */}
            <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700/60 bg-gray-50/50 dark:bg-gray-900/40 space-y-3">
              <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                Tombol Aksi (Buttons)
              </span>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="primary" className="text-xs">
                  Simpan Perubahan
                </Button>
                <Button type="button" variant="outline" className="text-xs">
                  Batal
                </Button>
                <Button type="button" variant="secondary" className="text-xs">
                  Kembali
                </Button>
              </div>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                Tombol utama otomatis mengikuti warna tema <strong className="text-primary">{currentColorConfig.name}</strong>.
              </p>
            </div>

            {/* Component 2: Status Badges */}
            <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700/60 bg-gray-50/50 dark:bg-gray-900/40 space-y-3">
              <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                Badge Status & Tag
              </span>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/15 text-primary border border-primary/30">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Aktif / Diproses
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
                  <Check size={12} />
                  Selesai
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                  <Clock size={12} />
                  Menunggu
                </span>
              </div>
              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                Badge status aktif terkoordinasi rapi dengan palet warna pilihan.
              </p>
            </div>

            {/* Component 3: Stat Card */}
            <div className="p-4 rounded-xl border border-gray-100 dark:border-gray-700/60 bg-gray-50/50 dark:bg-gray-900/40 space-y-3">
              <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                Statistik & Metrik
              </span>
              <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-between shadow-sm">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Rapat Bulan Ini</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">42 Rapat</p>
                </div>
                <div className="p-2.5 rounded-xl bg-primary/15 text-primary">
                  <Calendar size={20} />
                </div>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 h-2 rounded-full overflow-hidden">
                <div className="bg-primary h-full rounded-full w-3/4 transition-all duration-500" />
              </div>
            </div>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default Theme;
