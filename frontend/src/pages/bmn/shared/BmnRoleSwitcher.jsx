import React from 'react';
import { FlaskConical, RotateCcw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import Button from '../../../components/ui/Button';
import { PROFIL_PERAN } from '../../../constants/bmnDemo';
import { resetData, setPeran } from '../../../services/bmn/bmnDemoStore';
import { showAlert } from '../../../lib/sweetalert';
import { useBmnPeran } from './hooks/useBmn';

/**
 * Pemilih peran simulasi. Berganti peran tidak mengubah hak akses asli dan tidak perlu login ulang.
 */
const BmnRoleSwitcher = () => {
  const { peran, profil } = useBmnPeran();
  const queryClient = useQueryClient();

  const handleReset = async () => {
    const { isConfirmed } = await showAlert.confirm(
      'Kembalikan data contoh?',
      'Semua perubahan selama demo akan hilang dan data kembali seperti awal.',
      'Ya, Kembalikan'
    );
    if (!isConfirmed) return;
    resetData();
    await queryClient.invalidateQueries({ queryKey: ['bmn'] });
    showAlert.success('Data contoh sudah kembali seperti awal.');
  };

  return (
    <section
      aria-label="Peran simulasi"
      className="flex flex-col lg:flex-row lg:items-center gap-3 rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/30 px-4 py-3"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <FlaskConical size={20} className="shrink-0 text-amber-700 dark:text-amber-300" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">Mode simulasi, data contoh</p>
          <p className="text-xs text-amber-800 dark:text-amber-200">
            Anda melihat sebagai <strong>{profil.nama}</strong>. {profil.keterangan}.
          </p>
        </div>
      </div>

      <div role="group" aria-label="Pilih peran" className="flex flex-wrap gap-1.5">
        {Object.entries(PROFIL_PERAN).map(([key, { label }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={peran === key}
            onClick={() => setPeran(key)}
            className={`h-10 px-3.5 rounded-lg text-sm font-medium transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary ${
              peran === key
                ? 'bg-primary text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
        <Button intent="cancel" leftIcon={<RotateCcw size={16} />} onClick={handleReset}>
          Reset Data Demo
        </Button>
      </div>
    </section>
  );
};

export default BmnRoleSwitcher;
