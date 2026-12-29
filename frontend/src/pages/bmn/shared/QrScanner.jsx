import React, { useState } from 'react';
import { Camera, CameraOff, Search } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import FormField from './FormField';
import useKameraQr from './hooks/useKameraQr';

/**
 * Pembaca QR: kamera atau input manual.
 *
 * @param {(kode: string) => void} onKode - Dipanggil saat kode terbaca atau diketik
 */
const QrScanner = ({ onKode, proses }) => {
  const [manual, setManual] = useState('');
  const { videoRef, aktif, pesan, nyalakan, matikan } = useKameraQr(onKode);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Event React menembus portal, jadi tanpa ini formulir pengajuan di belakangnya ikut terkirim
    e.stopPropagation();
    if (manual.trim()) onKode(manual.trim());
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-square sm:aspect-video w-full rounded-2xl bg-gray-900 overflow-hidden flex items-center justify-center">
        <video ref={videoRef} muted playsInline className={`size-full object-cover ${aktif ? '' : 'hidden'}`} />
        {!aktif && (
          <div className="px-6 text-center text-gray-300">
            <Camera size={40} className="mx-auto mb-3" />
            <p className="text-sm">{pesan || 'Arahkan kamera ke stiker barang atau QR ruangan.'}</p>
          </div>
        )}
        {aktif && <div className="absolute inset-0 m-auto size-48 rounded-2xl border-4 border-white/80 pointer-events-none" />}
      </div>

      {aktif ? (
        <Button intent="cancel" className="h-12 w-full" leftIcon={<CameraOff size={18} />} onClick={matikan}>Matikan Kamera</Button>
      ) : (
        <Button intent="submit" className="h-12 w-full" leftIcon={<Camera size={18} />} onClick={nyalakan}>Buka Kamera</Button>
      )}

      <form onSubmit={handleSubmit}>
        <FormField label="Atau ketik kode" htmlFor="kode-manual" hint="Contoh: 3100102002.14, NUP saja, atau kode BMN-...">
          <div className="flex gap-2">
            <Input id="kode-manual" className="h-12" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Kode barang dan NUP" autoComplete="off" />
            <Button type="submit" intent="view" className="h-12" leftIcon={<Search size={18} />} disabled={proses || !manual.trim()}>Cari</Button>
          </div>
        </FormField>
      </form>
    </div>
  );
};

export default QrScanner;
