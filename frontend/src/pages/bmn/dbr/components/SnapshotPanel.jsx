import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { formatTanggalIndo } from '../../../../lib/dateUtils';
import BerkasLink from '../../shared/BerkasLink';
import { labelPeriode } from '../periode';

/** Daftar snapshot per periode, terbaru di atas. `keAlamat` menentukan tujuan tautannya. */
const SnapshotPanel = ({ snapshots, keAlamat }) => {
  if (snapshots.length === 0) return <p className="text-sm text-gray-500 dark:text-gray-400">Belum ada snapshot.</p>;
  return (
    <ul className="divide-y divide-gray-100 dark:divide-gray-700">
      {snapshots.map((s) => (
        <li key={s.id} className="py-3 first:pt-0 last:pb-0">
          <Link to={keAlamat(s)} className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            <Lock size={14} className="shrink-0" /> {labelPeriode(s.periode)}
          </Link>
          <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">{s.total} barang, dikunci {formatTanggalIndo(s.dibuat_pada)}</p>
          {s.pdf ? <BerkasLink berkas={s.pdf} label="PDF bertanda tangan" /> : <span className="text-xs text-gray-500 dark:text-gray-400">PDF bertanda tangan belum ada</span>}
        </li>
      ))}
    </ul>
  );
};

export default SnapshotPanel;
