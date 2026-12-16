import { useState } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import { updateGlobalTheme, resetGlobalTheme } from '../../../services/themeService';
import { showAlert } from '../../../lib/sweetalert';

/**
 * Custom Hook useThemeSettings
 * Mengelola interaksi pemilihan tema warna, mode pencahayaan, gaya sidebar, dan simpan/reset global
 */
export const useThemeSettings = () => {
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

    const showNotification = (msg) => {
        setNotification(msg);
        setTimeout(() => {
            setNotification(null);
        }, 2800);
    };

    const handleSelectColor = async (id, name) => {
        setColorTheme(id);
        try {
            await updateGlobalTheme({ color_theme: id });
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

    return {
        colorTheme,
        mode,
        sidebarStyle,
        notification,
        saving,
        currentColorConfig,
        currentModeConfig,
        currentSidebarConfig,
        handleSelectColor,
        handleSelectMode,
        handleSelectSidebar,
        handleSaveGlobal,
        handleReset
    };
};
