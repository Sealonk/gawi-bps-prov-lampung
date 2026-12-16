import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { lookupPOK } from '../services/pokService';

const buildCascadingOptions = (pokData, conditions, codeKey, nameKey) => {
  const missingParent = Object.values(conditions).some((v) => !v);
  if (missingParent) return [];

  const map = new Map();
  const normalizedConditions = Object.entries(conditions).map(([k, v]) => [k, String(v).trim()]);

  pokData.forEach((item) => {
    const matches = normalizedConditions.every(([k, expected]) => String(item[k] || '').trim() === expected);
    if (!matches) return;
    const code = String(item[codeKey] || '').trim();
    if (code && !map.has(code)) {
      map.set(code, { value: code, label: `${code} - ${item[nameKey] || ''}` });
    }
  });

  return Array.from(map.values()).sort((a, b) => a.value.localeCompare(b.value));
};

/**
 * Custom Hook untuk mengelola data POK berjenjang dengan caching TanStack Query.
 * @param {string|number} tahunAnggaran - Tahun anggaran aktif.
 * @param {string|number} satkerId - Kode satuan kerja aktif.
 * @param {Object} formData - State form saat ini (program, kegiatan, output, dst.).
 * @param {Function} setFormData - Setter state form.
 */
export const useBudgetData = (tahunAnggaran, satkerId, formData, setFormData) => {
  const enabled = Boolean(tahunAnggaran && satkerId);

  const { data: pokData = [], isLoading: loading } = useQuery({
    queryKey: ['lookup-pok', String(tahunAnggaran || ''), String(satkerId || '')],
    queryFn: async () => {
      const response = await lookupPOK({
        tahun_anggaran: tahunAnggaran,
        satuan_kerja_kode: satkerId,
        per_page: 10000
      });
      const raw = response?.data?.data || response?.data || response || [];
      return Array.isArray(raw) ? raw : [];
    },
    enabled,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000
  });

  // Parsing kode_anggaran 9 bagian (054.01.GG.2900.BMA.005.052.A.524111) ke field individu
  useEffect(() => {
    const { kode_anggaran: kodeAnggaran, program, kegiatan } = formData;
    if (!kodeAnggaran) return;

    const parts = String(kodeAnggaran).split('.');
    if (parts.length === 9 && (!program || !kegiatan)) {
      setFormData((prev) => ({
        ...prev,
        program: prev.program || `${parts[0]}.${parts[1]}.${parts[2]}`,
        kegiatan: prev.kegiatan || parts[3],
        output: prev.output || `${parts[3]}.${parts[4]}`,
        sub_output: prev.sub_output || `${parts[3]}.${parts[4]}.${parts[5]}`,
        komponen: prev.komponen || parts[6],
        sub_komponen: prev.sub_komponen || parts[7],
        akun: prev.akun || parts[8]
      }));
    }
  }, [formData.kode_anggaran, formData.program, formData.kegiatan, setFormData]);

  // Sinkronkan kembali field individu ke kode_anggaran
  useEffect(() => {
    const { program, kegiatan, output, sub_output, komponen, sub_komponen, akun, kode_anggaran } = formData;
    if (program && kegiatan && output && sub_output && komponen && sub_komponen && akun) {
      const outputCode = output.includes('.') ? output.split('.')[1] : output;
      const subOutputCode = sub_output.includes('.') ? sub_output.split('.').pop() : sub_output;
      const newKode = `${program}.${kegiatan}.${outputCode}.${subOutputCode}.${komponen}.${sub_komponen}.${akun}`;

      if (kode_anggaran !== newKode) {
        setFormData((prev) => ({ ...prev, kode_anggaran: newKode }));
      }
    }
  }, [
    formData.program, formData.kegiatan, formData.output, formData.sub_output,
    formData.komponen, formData.sub_komponen, formData.akun, formData.kode_anggaran, setFormData
  ]);

  const programOptions = useMemo(
    () => buildCascadingOptions(pokData, {}, 'kode_program', 'nama_program'),
    [pokData]
  );

  const kegiatanOptions = useMemo(
    () => buildCascadingOptions(pokData, { kode_program: formData.program }, 'kode_kegiatan', 'nama_kegiatan'),
    [pokData, formData.program]
  );

  const outputOptions = useMemo(
    () => buildCascadingOptions(pokData, { kode_program: formData.program, kode_kegiatan: formData.kegiatan }, 'kode_output', 'nama_output'),
    [pokData, formData.program, formData.kegiatan]
  );

  const subOutputOptions = useMemo(
    () => buildCascadingOptions(
      pokData,
      { kode_program: formData.program, kode_kegiatan: formData.kegiatan, kode_output: formData.output },
      'kode_sub_output',
      'nama_sub_output'
    ),
    [pokData, formData.program, formData.kegiatan, formData.output]
  );

  const komponenOptions = useMemo(
    () => buildCascadingOptions(
      pokData,
      { kode_program: formData.program, kode_kegiatan: formData.kegiatan, kode_output: formData.output, kode_sub_output: formData.sub_output },
      'kode_komponen',
      'nama_komponen'
    ),
    [pokData, formData.program, formData.kegiatan, formData.output, formData.sub_output]
  );

  const subKomponenOptions = useMemo(
    () => buildCascadingOptions(
      pokData,
      {
        kode_program: formData.program, kode_kegiatan: formData.kegiatan, kode_output: formData.output,
        kode_sub_output: formData.sub_output, kode_komponen: formData.komponen
      },
      'kode_sub_komponen',
      'nama_sub_komponen'
    ),
    [pokData, formData.program, formData.kegiatan, formData.output, formData.sub_output, formData.komponen]
  );

  const akunOptions = useMemo(
    () => buildCascadingOptions(
      pokData,
      {
        kode_program: formData.program, kode_kegiatan: formData.kegiatan, kode_output: formData.output,
        kode_sub_output: formData.sub_output, kode_komponen: formData.komponen, kode_sub_komponen: formData.sub_komponen
      },
      'kode_akun',
      'nama_akun'
    ),
    [pokData, formData.program, formData.kegiatan, formData.output, formData.sub_output, formData.komponen, formData.sub_komponen]
  );

  return {
    pokData,
    loading,
    programOptions,
    kegiatanOptions,
    outputOptions,
    subOutputOptions,
    komponenOptions,
    subKomponenOptions,
    akunOptions
  };
};
