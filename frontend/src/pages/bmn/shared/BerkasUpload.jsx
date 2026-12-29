import React, { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import Button from '../../../components/ui/Button';
import FileUpload from '../../../components/ui/FileUpload';
import { pesanGalat } from '../../../services/bmn/bmnApi';
import { keteranganBerkas, simpanBerkas, terimaBerkas } from '../../../services/bmn/berkasService';
import BerkasLink from './BerkasLink';
import { FotoPerbesar } from './FotoLightbox';
import { adalahFoto } from './utils/galeri';

/**
 * Unggah satu berkas ke server, dengan pratinjau foto.
 *
 * @param {'foto'|'pdf'|'dokumen'} jenis
 * @param {Object|null} value - Keterangan berkas dari `simpanBerkas`
 */
const BerkasUpload = ({ label, required, jenis = 'dokumen', value, onChange, error, hint }) => {
  const [masalah, setMasalah] = useState('');
  const [proses, setProses] = useState(false);
  // Unggahan berjalan sebentar, jadi hasilnya harus memakai onChange terbaru
  const onChangeTerbaru = useRef(onChange);
  useEffect(() => { onChangeTerbaru.current = onChange; });

  const judul = <>{label} {required && <span className="text-red-500">*</span>}</>;

  const handleFile = async (file) => {
    if (!file || proses) return;
    setMasalah('');
    setProses(true);
    try {
      onChangeTerbaru.current(await simpanBerkas(file, jenis));
    } catch (err) {
      // Galat dari pemeriksaan di browser tidak punya `response`; sisanya berasal dari server atau jaringan
      const dariBrowser = !err.response && !err.request;
      setMasalah(dariBrowser ? err.message : pesanGalat(err, 'File gagal diunggah. Periksa koneksi lalu coba lagi.'));
    } finally {
      setProses(false);
    }
  };

  if (value) {
    return (
      <div>
        <p className="mb-1 text-sm font-semibold text-gray-700 dark:text-gray-300">{judul}</p>
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
          {adalahFoto(value) && <FotoPerbesar berkas={value} label={value.nama} className="size-20" />}
          <div className="min-w-0 flex-1"><BerkasLink berkas={value} /></div>
          <Button type="button" intent="delete" className="text-action-delete" title="Hapus file" aria-label={`Hapus ${value.nama}`} leftIcon={<Trash2 size={18} />} onClick={() => onChange(null)} />
        </div>
      </div>
    );
  }

  const pesan = masalah || (Array.isArray(error) ? error[0] : error);
  return (
    <FileUpload
      label={judul}
      accept={terimaBerkas(jenis)}
      helperText={proses ? 'Mengunggah file...' : [hint, keteranganBerkas(jenis)].filter(Boolean).join('. ')}
      value={null}
      onChange={handleFile}
      error={pesan}
    />
  );
};

export default BerkasUpload;
