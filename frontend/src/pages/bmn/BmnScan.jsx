import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Card from '../../components/ui/Card';
import { pesanGalat } from '../../services/bmn/bmnApi';
import { scanBarang } from '../../services/bmn/barangService';
import BmnPage from './shared/BmnPage';
import { parseBmnQr, parseQrRuangan } from './shared/utils/parseBmnQr';
import BarangBerpindahModal from './shared/BarangBerpindahModal';
import BarangDetailModal from './shared/BarangDetailModal';
import KeteranganQr from './shared/KeteranganQr';
import QrScanner from './shared/QrScanner';
import { useBmnQuery } from './shared/hooks/useBmn';
import HasilScan from './scan/components/HasilScan';
import PilihanBarang from './scan/components/PilihanBarang';

/** Scan QR BMN. Kode disimpan di alamat halaman, sehingga stiker QR dapat langsung membuka barangnya. */
const BmnScan = () => {
  const { qrToken } = useParams();
  const navigate = useNavigate();
  const [dipilih, setDipilih] = useState(null);
  const [modal, setModal] = useState(null);
  const { data: cocok, isFetching, error } = useBmnQuery(['scan', qrToken], () => scanBarang(qrToken), {
    enabled: Boolean(qrToken),
    placeholderData: undefined,
    retry: false,
  });

  const bukaKode = (kode) => {
    const tokenRuangan = parseQrRuangan(kode);
    if (tokenRuangan) {
      navigate(`/bmn/dbr/${tokenRuangan}`);
      return;
    }
    setDipilih(null);
    // QR baru berisi alamat lengkap; cukup tokennya yang dipakai
    navigate(`/bmn/scan/${encodeURIComponent(parseBmnQr(kode)?.qr_token ?? kode)}`);
  };
  const scanLagi = () => {
    setDipilih(null);
    navigate('/bmn/scan');
  };

  const barang = qrToken && !error ? cocok?.find((b) => b.id === dipilih) ?? (cocok?.length === 1 ? cocok[0] : null) : null;

  return (
    <BmnPage title="Scan QR BMN" subtitle="Scan stiker barang, QR ruangan, atau ketik kode barang." icon="qr_code_scanner">
      <div className="mx-auto w-full max-w-xl space-y-5">
        {barang && (
          <HasilScan
            barang={barang}
            onScanLagi={scanLagi}
            onAjukan={(jenis) => navigate(`/bmn/pengajuan/formulir?jenis=${jenis}&barang=${barang.id}`)}
            onPindah={() => setModal('pindah')}
            onHistori={() => setModal('histori')}
          />
        )}
        {!barang && cocok?.length > 1 && qrToken && <PilihanBarang barangs={cocok} onPilih={setDipilih} onBatal={scanLagi} />}
        {!barang && !(cocok?.length > 1 && qrToken) && (
          <Card className="p-4 sm:p-6">
            {error && (
              <p role="alert" className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-900 dark:text-red-100">
                {pesanGalat(error, 'Kode gagal diperiksa. Silakan coba lagi.')} Kode yang dibaca: <strong className="break-all">{qrToken}</strong>
              </p>
            )}
            <QrScanner onKode={bukaKode} proses={isFetching} />
            <KeteranganQr className="mt-5" />
          </Card>
        )}
      </div>

      {modal === 'pindah' && barang && <BarangBerpindahModal barang={barang} metode="qr_scan" onClose={() => setModal(null)} />}
      {modal === 'histori' && barang && <BarangDetailModal barangId={barang.id} tabAwal="histori" onClose={() => setModal(null)} />}
    </BmnPage>
  );
};

export default BmnScan;
