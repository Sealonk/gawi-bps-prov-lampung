import React, { useState } from 'react';
import { FileSpreadsheet, Printer, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import { formatTanggalIndo, toIsoDate } from '../../../../lib/dateUtils';
import { showAlert } from '../../../../lib/sweetalert';
import { getRekapPemeliharaan, KOLOM_REKAP } from '../../../../services/bmn/rekapService';
import FormField from '../../shared/FormField';
import PrintArea from '../../shared/PrintArea';
import { useBmnQuery } from '../../shared/hooks/useBmn';
import { unduhExcel } from '../../shared/utils/excel';

const SEL = { border: '1px solid #333', padding: '3px 4px', textAlign: 'left', verticalAlign: 'top', whiteSpace: 'pre-line', overflowWrap: 'anywhere' };
const TOTAL_LEBAR = KOLOM_REKAP.reduce((n, k) => n + k.lebar, 0);

// Dokumen memakai gaya inline agar hasil cetak tidak terpengaruh tema gelap aplikasi
const DokumenRekap = ({ baris, periode }) => (
  <article style={{ background: '#fff', color: '#111', fontFamily: 'Arial, sans-serif', fontSize: 8.5, lineHeight: 1.35 }}>
    <h1 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>Rekap Pemeliharaan BMN</h1>
    <p style={{ margin: '2px 0 10px', fontSize: 10 }}>Tanggal pengajuan {periode}.</p>
    <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
      <thead>
        <tr>{KOLOM_REKAP.map((k) => <th key={k.key} style={{ ...SEL, width: `${(k.lebar / TOTAL_LEBAR) * 100}%`, background: '#eee' }}>{k.label}</th>)}</tr>
      </thead>
      <tbody>
        {baris.map((b) => <tr key={b.id} style={{ breakInside: 'avoid' }}>{KOLOM_REKAP.map((k) => <td key={k.key} style={SEL}>{b[k.key]}</td>)}</tr>)}
      </tbody>
    </table>
  </article>
);

const Pratinjau = ({ baris, kosong }) => (
  <div className="max-h-96 overflow-auto rounded-xl border border-gray-200 dark:border-gray-700">
    <table className="text-sm text-left">
      <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900 text-xs text-gray-600 dark:text-gray-300">
        <tr>{KOLOM_REKAP.map((k) => <th key={k.key} className="px-3 py-2 whitespace-nowrap">{k.label}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-gray-800 dark:text-gray-200">
        {baris.map((b) => (
          <tr key={b.id}>
            {KOLOM_REKAP.map((k) => <td key={k.key} className="px-3 py-2 align-top whitespace-pre-line" style={{ minWidth: `${k.lebar * 6}px` }}>{b[k.key]}</td>)}
          </tr>
        ))}
        {baris.length === 0 && <tr><td colSpan={KOLOM_REKAP.length} className="px-3 py-10 text-center text-gray-500">{kosong}</td></tr>}
      </tbody>
    </table>
  </div>
);

/** Rekap pemeliharaan untuk SPIP: pilih rentang tanggal, unduh Excel, atau cetak. */
const RekapPemeliharaanModal = ({ onClose }) => {
  const [dari, setDari] = useState(() => `${toIsoDate().slice(0, 4)}-01-01`);
  const [sampai, setSampai] = useState(() => toIsoDate());
  const { data: baris = [], isPending, isError } = useBmnQuery(['rekap-pemeliharaan', dari, sampai], () => getRekapPemeliharaan({ dari, sampai }));
  const periode = `${dari ? formatTanggalIndo(dari) : 'awal'} sampai ${sampai ? formatTanggalIndo(sampai) : 'sekarang'}`;

  const ringkasan = isError ? 'Rekap gagal dimuat. Periksa rentang tanggalnya.' : `${baris.length} perbaikan`;

  const handleExcel = async () => {
    try {
      await unduhExcel({ namaFile: `Rekap_Pemeliharaan_BMN_${dari || 'awal'}_${sampai || 'sekarang'}.xlsx`, sheet: 'Rekap Pemeliharaan', kolom: KOLOM_REKAP, baris });
    } catch (error) {
      console.error('Rekap pemeliharaan gagal dibuat:', error);
      showAlert.error('File Excel gagal dibuat. Silakan coba lagi.');
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Rekap Pemeliharaan" size="full">
      <div className="grid grid-cols-2 gap-3 max-w-md mb-4">
        <FormField label="Diajukan dari" htmlFor="rekap-dari">
          <Input id="rekap-dari" type="date" value={dari} max={sampai || undefined} onChange={(e) => setDari(e.target.value)} />
        </FormField>
        <FormField label="Sampai" htmlFor="rekap-sampai">
          <Input id="rekap-sampai" type="date" value={sampai} min={dari || undefined} onChange={(e) => setSampai(e.target.value)} />
        </FormField>
      </div>
      <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">{isPending ? 'Memuat data...' : ringkasan}</p>
      <Pratinjau baris={baris} kosong={isPending ? 'Memuat data...' : 'Tidak ada perbaikan pada rentang tanggal ini.'} />
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Tutup</Button>
        <Button intent="edit" leftIcon={<Printer size={16} />} disabled={baris.length === 0} onClick={() => window.print()}>Cetak</Button>
        <Button intent="submit" leftIcon={<FileSpreadsheet size={16} />} disabled={baris.length === 0} onClick={handleExcel}>Unduh Excel</Button>
      </div>
      <PrintArea lanskap><DokumenRekap baris={baris} periode={periode} /></PrintArea>
    </Modal>
  );
};

export default RekapPemeliharaanModal;
