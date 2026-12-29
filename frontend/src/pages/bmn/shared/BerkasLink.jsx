import React from 'react';
import { FileText, ImageIcon } from 'lucide-react';
import { showAlert } from '../../../lib/sweetalert';
import useBerkas from './hooks/useBerkas';

const KELAS = 'inline-flex max-w-full items-center gap-1.5 text-left text-sm font-medium text-primary hover:underline cursor-pointer';

/** Tautan untuk membuka foto atau dokumen di tab baru. */
const BerkasLink = ({ berkas, label }) => {
  const { url, gagal } = useBerkas(berkas);
  if (!berkas) return null;

  const isi = (
    <>
      {berkas.tipe?.startsWith('image/') ? <ImageIcon size={16} className="shrink-0" /> : <FileText size={16} className="shrink-0" />}
      <span className={label ? 'whitespace-nowrap' : 'break-all'}>{label ?? berkas.nama}</span>
    </>
  );
  if (url) return <a href={url} target="_blank" rel="noreferrer" className={KELAS}>{isi}</a>;

  const jelaskan = () => showAlert.info('Berkas tidak dapat dibuka.', 'Berkas sudah tidak tersedia atau Anda tidak memiliki akses.');
  return <button type="button" className={KELAS} disabled={!gagal} onClick={jelaskan}>{isi}</button>;
};

export default BerkasLink;
