import React, { useState } from 'react';
import {
  MessageSquare,
  Check,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ArrowLeft,
  Maximize2,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import {
  ALERT_TRANSITION_OPTIONS,
  getAlertTransition,
  saveAlertTransition,
} from '../../../lib/alertTransition';
import { showAlert } from '../../../lib/sweetalert';

const TRANSITION_ICONS = {
  'bottom-up': ArrowUp,
  'top-down': ArrowDown,
  fade: Sparkles,
  'slide-right': ArrowLeft,
  zoom: Maximize2,
};

/**
 * Bagian pengaturan animasi transisi dialog pesan (Alert/Konfirmasi) pada halaman Pengaturan Tema.
 */
const AlertTransitionSection = () => {
  const [transition, setTransition] = useState(getAlertTransition);

  const handleSelectTransition = (option) => {
    const saved = saveAlertTransition(option.id);
    setTransition(saved);
    showAlert.info({
      title: `Transisi ${option.name} Aktif`,
      description: `Dialog pesan dan notifikasi sekarang menggunakan animasi ${option.name}.`,
      confirmButtonText: 'OK',
    });
  };

  const handlePreviewError = () => {
    showAlert.error({
      title: 'Validasi Data Belum Sesuai',
      description: 'Mohon periksa kembali isian formulir berikut sebelum mengirim:',
      details: [
        'Agenda Kegiatan wajib diisi.',
        'Ukuran berkas Foto Dokumentasi 1 melebihi batas maksimal (500 KB).',
      ],
      confirmButtonText: 'Tutup',
    });
  };

  const handlePreviewSuccess = () => {
    showAlert.success({
      title: 'Data Berhasil Disimpan',
      description: 'Perubahan yang Anda kirim telah berhasil tersimpan ke dalam sistem GAWI.',
      confirmButtonText: 'OK',
    });
  };

  const handlePreviewConfirm = async () => {
    await showAlert.confirm({
      title: 'Konfirmasi Pengiriman',
      description: 'Apakah Anda yakin ingin mengirim pengajuan ini untuk proses persetujuan?',
      confirmButtonText: 'Submit',
      cancelButtonText: 'Batal',
    });
  };

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2.5">
          <MessageSquare size={20} className="text-primary shrink-0" />
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Animasi Transisi Pesan &amp; Dialog
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Pilih arah animasi saat dialog pesan (error, sukses, konfirmasi) muncul. Disimpan di perangkat ini.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<AlertCircle size={14} className="text-rose-500" />}
            onClick={handlePreviewError}
          >
            Tes Error
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<CheckCircle2 size={14} className="text-emerald-600" />}
            onClick={handlePreviewSuccess}
          >
            Tes Sukses
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<HelpCircle size={14} className="text-primary" />}
            onClick={handlePreviewConfirm}
          >
            Tes Konfirmasi
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {ALERT_TRANSITION_OPTIONS.map((option) => {
          const isSelected = transition === option.id;
          const IconComponent = TRANSITION_ICONS[option.id] || Sparkles;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleSelectTransition(option)}
              className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/20 bg-primary/5 dark:bg-primary/10 shadow-sm'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="size-10 rounded-lg bg-gray-100 dark:bg-gray-900/60 text-primary flex items-center justify-center">
                    <IconComponent size={18} />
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
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                  {option.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
};

export default AlertTransitionSection;
