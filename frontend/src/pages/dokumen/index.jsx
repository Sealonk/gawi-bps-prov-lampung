import React from 'react';

const DokumenPage = React.lazy(() => import('./DokumenPage'));

const createDokumenPage = (jenis) => {
  const Component = (props) => (
    <React.Suspense fallback={<div className="flex items-center justify-center h-64">Loading...</div>}>
      <DokumenPage {...props} jenis={jenis} />
    </React.Suspense>
  );
  Component.displayName = `DokumenPage(${jenis})`;
  return Component;
};

export const SuratMasuk = createDokumenPage('surat-masuk');
export const SuratKeluar = createDokumenPage('surat-keluar');
export const Sertifikat = createDokumenPage('sertifikat');
export const Penghargaan = createDokumenPage('penghargaan');
export const LaporanDokumen = createDokumenPage('laporan');
export const NotaDinas = createDokumenPage('nota-dinas');
export const Memo = createDokumenPage('memo');
export const SOP = createDokumenPage('sop');
export const Koperasi = createDokumenPage('koperasi');
export const DWP = createDokumenPage('dwp');
export const FPBOS = createDokumenPage('fp-bos');
