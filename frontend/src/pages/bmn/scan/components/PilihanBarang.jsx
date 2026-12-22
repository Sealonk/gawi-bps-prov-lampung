import React from 'react';
import { ChevronRight, ScanLine } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Card from '../../../../components/ui/Card';

/** NUP yang sama dapat dimiliki beberapa jenis barang, jadi pengguna memilih barangnya. */
const PilihanBarang = ({ barangs, onPilih, onBatal }) => (
  <Card className="p-5">
    <h2 className="text-base font-semibold text-gray-900 dark:text-white">Ada {barangs.length} barang dengan NUP ini</h2>
    <ul className="my-4 divide-y divide-gray-100 dark:divide-gray-700">
      {barangs.map((b) => (
        <li key={b.id}>
          <button type="button" onClick={() => onPilih(b.id)} className="w-full py-3 flex items-center justify-between gap-3 text-left text-sm cursor-pointer hover:text-primary">
            <span>
              <span className="font-medium text-gray-900 dark:text-white">{b.nama_barang}</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400">{b.kode_barang}, NUP {b.nup}</span>
            </span>
            <ChevronRight size={18} className="shrink-0" />
          </button>
        </li>
      ))}
    </ul>
    <Button intent="cancel" className="w-full" leftIcon={<ScanLine size={18} />} onClick={onBatal}>Scan Barang Lain</Button>
  </Card>
);

export default PilihanBarang;
