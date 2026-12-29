import React from 'react';
import { useQuery } from '@tanstack/react-query';
import SearchableSelect from '../../../components/ui/SearchableSelect';
import { satkerLookupQuery } from '../../../services/satuanKerjaService';
import FormField from './FormField';
import { useBmnPeran } from './hooks/useBmn';

/** Pilihan satuan kerja. Hanya tampil bagi pengguna yang mengelola semua satker; selain itu memakai satkernya sendiri. */
const PilihSatker = ({ value, onChange, disabled, error, hint, className }) => {
  const { lintasSatker } = useBmnPeran();
  const { data, isPending } = useQuery({ ...satkerLookupQuery(), enabled: lintasSatker });
  if (!lintasSatker) return null;

  const satkers = Array.isArray(data?.data) ? data.data : data?.data?.data ?? [];
  return (
    <FormField className={className} label="Satuan kerja" required error={error} hint={hint}>
      <SearchableSelect
        options={satkers.map((s) => ({ value: s.kode, label: `${s.kode} - ${s.nama}` }))}
        value={value}
        onChange={onChange}
        placeholder="Pilih satuan kerja"
        loading={isPending}
        disabled={disabled}
      />
    </FormField>
  );
};

export default PilihSatker;
