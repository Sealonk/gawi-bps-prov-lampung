import React from 'react';
import { Lock } from 'lucide-react';
import Card from '../../../components/ui/Card';
import { PROFIL_PERAN, punyaIzin } from '../../../constants/bmnDemo';
import { useBmnPeran } from './hooks/useBmn';

/** Menahan halaman bila peran simulasi tidak memiliki izinnya. */
const BmnRoleGate = ({ izin, children }) => {
  const { peran } = useBmnPeran();
  if (punyaIzin(peran, izin)) return children;

  const label = Object.values(PROFIL_PERAN).filter((p) => p.izin.includes(izin)).map((p) => p.label).join(' dan ');
  return (
    <Card className="py-14 text-center">
      <Lock size={32} className="mx-auto text-gray-400" />
      <h2 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">Akses khusus {label}</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
        Ganti peran di atas untuk membuka halaman ini.
      </p>
    </Card>
  );
};

export default BmnRoleGate;
