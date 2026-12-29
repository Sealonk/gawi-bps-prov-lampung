import { nupBerikutnya } from '../../../../services/bmn/barangService';
import { useBmnQuery } from '../../shared/hooks/useBmn';

export const kodeBarangValid = (kode) => /^\d{10}$/.test(kode);

/** NUP kosong berikutnya untuk sebuah kode barang, atau undefined selama kodenya belum lengkap. */
const useNupBerikutnya = (kode, satker) => {
  const { data } = useBmnQuery(
    ['nup-berikutnya', kode, satker],
    async () => ({ data: await nupBerikutnya(kode, satker) }),
    { enabled: kodeBarangValid(kode) && Boolean(satker), placeholderData: undefined }
  );
  return data;
};

export default useNupBerikutnya;
