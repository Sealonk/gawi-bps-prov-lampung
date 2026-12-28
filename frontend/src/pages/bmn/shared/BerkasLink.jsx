import React from 'react';
import { FileText, ImageIcon } from 'lucide-react';
import { showAlert } from '../../../lib/sweetalert';
import useBerkas from './hooks/useBerkas';

const KELAS = 'inline-flex max-w-full items-center gap-1.5 text-left text-sm font-medium text-primary hover:underline cursor-pointer';

/** Tautan untuk membuka foto atau dokumen di tab baru. */
const BerkasLink = ({ berkas, label }) => {
  const { url, kosong } = useBerkas(berkas);
  if (!berkas) return null;

  const isi = (
    <>
      {berkas.tipe?.startsWith('image/') ? <ImageIcon size={16} className="shrink-0" /> : <FileText size={16} className="shrink-0" />}
      <span className={label ? 'whitespace-nowrap' : 'break-all'}>{label ?? berkas.nama}</span>
    </>
  );
  if (url) return <a href={url} target="_blank" rel="noreferrer" className={KELAS}>{isi}</a>;

  const jelaskan = () =>
    showAlert.info(
      berkas.contoh ? 'Ini berkas contoh, hanya namanya yang tersedia.' : 'Isi berkas tidak ada di perangkat ini.',
      berkas.contoh ? null : 'Pada demo, berkas hanya tersimpan di browser yang mengunggahnya.'
    );
  return <button type="button" className={KELAS} disabled={!kosong} onClick={jelaskan}>{isi}</button>;
};

export default BerkasLink;
