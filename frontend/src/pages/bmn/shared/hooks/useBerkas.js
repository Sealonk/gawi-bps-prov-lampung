import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ambilBerkas } from '../../../../services/bmn/berkasService';

/**
 * Alamat berkas yang siap ditampilkan atau dibuka. Isi berkas tidak pernah berubah untuk ID yang sama,
 * jadi cukup diunduh sekali selama masih di cache. Kuncinya di luar `['bmn']` agar tidak ikut
 * diunduh ulang setiap kali data BMN disegarkan.
 *
 * @param {{id?: string, url?: string}|null} berkas - `url` hanya untuk PDF DBR publik
 * @returns {{url: string|null, gagal: boolean}}
 */
const useBerkas = (berkas) => {
  const id = berkas?.url ? null : berkas?.id ?? null;
  const { data: blob, isError } = useQuery({
    queryKey: ['bmn-berkas', id],
    queryFn: () => ambilBerkas(id),
    enabled: Boolean(id),
    staleTime: Infinity,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });
  const [objek, setObjek] = useState({ blob: null, url: null });
  useEffect(() => {
    if (!blob) return undefined;
    const url = URL.createObjectURL(blob);
    setObjek({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  const url = blob && objek.blob === blob ? objek.url : null;
  return { url: berkas?.url ?? url, gagal: isError };
};

export default useBerkas;
