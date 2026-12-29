import React, { useMemo } from 'react';
import AsyncSearchableSelect from '../../../components/ui/AsyncSearchableSelect';
import { lookupPegawai } from '../../../services/pegawaiService';
import { useBmnQuery } from './hooks/useBmn';

const JUMLAH_TAMPIL = 20;

const cariPegawai = async (params) => {
  const { data } = await lookupPegawai({ ...params, per_page: JUMLAH_TAMPIL });
  // Pegawai tanpa NIP tidak dapat ditautkan ke barang
  return (data?.data ?? []).filter((p) => p.nip_baru).map((p) => ({ value: p.nip_baru, label: `${p.nama} (${p.nip_baru})`, nama: p.nama }));
};

/**
 * Pilihan pegawai aktif dengan pencarian ke server.
 *
 * @param {string|null} value - NIP pegawai
 * @param {string} [nama] - Nama pegawai yang sudah terpilih saat form dibuka
 * @param {(nip: string, nama: string) => void} onChange
 * @param {string} [satker] - Batasi pada satu satuan kerja
 * @param {string} [teksKosong] - Diisi bila boleh kosong; menjadi pilihan pertama
 */
const PilihPegawai = ({ value, nama, onChange, satker, teksKosong, disabled }) => {
  const filter = { satuan_kerja_kode: satker || undefined };
  const { data: awal, isPending, isError } = useBmnQuery(['pilihan-pegawai', satker ?? null], async () => ({ data: await cariPegawai(filter) }));
  const pilihan = useMemo(() => [...(teksKosong ? [{ value: '', label: teksKosong, nama: '' }] : []), ...(awal ?? [])], [awal, teksKosong]);
  const tidakAda = !isPending && !awal?.length;

  return (
    <>
      <AsyncSearchableSelect
        loadOptions={(search) => cariPegawai({ ...filter, search })}
        value={value}
        onChange={(nip, pegawai) => onChange(nip, pegawai.nama)}
        placeholder={teksKosong ?? 'Cari nama atau NIP'}
        defaultOptions={pilihan}
        initialLabel={nama}
        disabled={disabled}
      />
      {tidakAda && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {isError ? 'Data pegawai gagal dimuat. Coba muat ulang halaman.' : 'Data pegawai belum tersedia.'}
        </p>
      )}
    </>
  );
};

export default PilihPegawai;
