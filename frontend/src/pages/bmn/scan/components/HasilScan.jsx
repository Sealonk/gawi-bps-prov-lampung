import React from 'react';
import { ArrowLeftRight, HandHelping, History, MapPin, ScanLine, User, Wrench } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Card from '../../../../components/ui/Card';
import { JENIS } from '../../../../constants/bmnDemo';
import { KondisiBadge, PosisiBadge, SlaBadge, TerkunciBadge } from '../../shared/BmnStatusBadge';

const TombolAksi = ({ ikon, label, alasan, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={Boolean(alasan)}
    className="min-h-28 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 flex flex-col items-center justify-center gap-2 text-center transition-colors hover:border-primary hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary disabled:bg-gray-50 dark:disabled:bg-gray-900/40 disabled:hover:border-gray-200 dark:disabled:hover:border-gray-700 disabled:cursor-not-allowed cursor-pointer"
  >
    <span className={alasan ? 'text-gray-400' : 'text-primary'}>{ikon}</span>
    <span className={`text-sm font-semibold ${alasan ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>{label}</span>
    {alasan && <span className="text-xs text-gray-600 dark:text-gray-400">{alasan}</span>}
  </button>
);

/** Ringkasan barang hasil scan dengan empat aksi cepat. Dirancang untuk layar HP. */
const HasilScan = ({ barang: b, onScanLagi, onAjukan, onPindah, onHistori }) => (
  <>
    <Card className="p-5">
      <div className="flex flex-wrap gap-2 mb-3">
        {b.terkunci ? <TerkunciBadge /> : <KondisiBadge kondisi={b.kondisi} />}
        {b.tiket_aktif && <PosisiBadge posisi={b.tiket_aktif.posisi} />}
        {b.tiket_aktif?.sla.lewat && <SlaBadge sla={b.tiket_aktif.sla} />}
      </div>
      <h2 className="text-xl font-bold text-gray-900 dark:text-white">{b.nama_barang}</h2>
      <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-300">{b.kode_barang}, NUP {b.nup}</p>
      <ul className="mt-4 space-y-2 text-sm text-gray-800 dark:text-gray-200">
        <li className="flex items-center gap-2.5"><User size={18} className="shrink-0 text-gray-400" /> {b.nama_pengguna ?? 'Belum Ditetapkan'}</li>
        <li className="flex items-center gap-2.5"><MapPin size={18} className="shrink-0 text-gray-400" /> {b.lokasi_ruangan ?? 'Lokasi belum diisi'}</li>
      </ul>
    </Card>

    <div className="grid grid-cols-2 gap-3">
      <TombolAksi ikon={<Wrench size={26} />} label="Lapor Perbaikan" alasan={b.larangan[JENIS.PEMELIHARAAN]} onClick={() => onAjukan(JENIS.PEMELIHARAAN)} />
      <TombolAksi ikon={<ArrowLeftRight size={26} />} label="Barang Berpindah" alasan={b.larangan.perpindahan} onClick={onPindah} />
      <TombolAksi ikon={<HandHelping size={26} />} label="Pinjam Barang" alasan={b.larangan[JENIS.PEMINJAMAN]} onClick={() => onAjukan(JENIS.PEMINJAMAN)} />
      <TombolAksi ikon={<History size={26} />} label="Lihat Histori" onClick={onHistori} />
    </div>

    <Button intent="cancel" className="w-full h-12" leftIcon={<ScanLine size={18} />} onClick={onScanLagi}>Scan Barang Lain</Button>
  </>
);

export default HasilScan;
