import React from 'react';
import { Lock } from 'lucide-react';
import Card from '../../../components/ui/Card';
import { useBmnPeran } from './hooks/useBmn';

/** Menahan halaman bila pengguna tidak memiliki izinnya. Server tetap memeriksa setiap permintaan. */
const BmnRoleGate = ({ izin, children }) => {
  const { bisa } = useBmnPeran();
  if (bisa(izin)) return children;

  return (
    <Card className="py-14 text-center">
      <Lock size={32} className="mx-auto text-gray-400" />
      <h2 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">Anda tidak memiliki akses</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
        Halaman ini khusus pengelola BMN. Hubungi Admin BMN bila Anda memerlukannya.
      </p>
    </Card>
  );
};

export default BmnRoleGate;
