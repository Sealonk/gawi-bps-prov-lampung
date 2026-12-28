import { useEffect, useState } from 'react';
import { alamatStatis, ambilBerkas } from '../../../../services/bmn/berkasService';

/**
 * Alamat berkas yang siap ditampilkan atau dibuka.
 *
 * @param {{id?: string, url?: string, contoh?: boolean}|null} berkas
 * @returns {{url: string|null, kosong: boolean}} `kosong` berarti isinya tidak ada di perangkat ini
 */
const useBerkas = (berkas) => {
  const id = berkas?.id ?? null;
  const [hasil, setHasil] = useState({ id: null, url: null, kosong: false });

  useEffect(() => {
    if (!id) return undefined;
    let batal = false;
    let url = null;
    ambilBerkas(id)
      .then((blob) => {
        if (batal) return;
        url = blob ? URL.createObjectURL(blob) : null;
        setHasil({ id, url, kosong: !blob });
      })
      .catch((error) => {
        console.error('Berkas BMN gagal dibaca:', error);
        if (!batal) setHasil({ id, url: null, kosong: true });
      });
    return () => {
      batal = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);

  if (berkas?.url) return { url: alamatStatis(berkas.url), kosong: false };
  if (!id) return { url: null, kosong: true };
  return hasil.id === id ? hasil : { url: null, kosong: false };
};

export default useBerkas;
