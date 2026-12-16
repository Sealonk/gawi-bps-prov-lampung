import { useMemo } from 'react';
import { usePokLookup } from '../../../../hooks/useMasterLookups';

/**
 * Helper DRY untuk membangun daftar opsi unik terurut dari data POK
 * sesuai filter hierarki level di atasnya.
 */
const buildPokLevelOptions = (pokData, conditions, codeKey, nameKey) => {
  const hasMissingParent = Object.values(conditions).some((val) => !val);
  if (hasMissingParent) return [];

  const unique = new Map();
  pokData.forEach((item) => {
    const matches = Object.entries(conditions).every(([key, val]) => item[key] === val);
    if (!matches) return;
    const code = item[codeKey];
    if (code && !unique.has(code)) {
      unique.set(code, {
        value: code,
        label: `${code} - ${item[nameKey] || ''}`.trim()
      });
    }
  });

  return Array.from(unique.values()).sort((a, b) => a.value.localeCompare(b.value));
};

/**
 * Custom Sub-Hook untuk memuat data POK dan menyusun opsi dropdown berjenjang
 * (Program -> Kegiatan -> Output -> Sub Output -> Komponen -> Sub Komponen -> Akun).
 */
export const useRekapAkunPokOptions = (isAdvancedOpen, tempFilters) => {
  const { data: pokData } = usePokLookup({
    tahun: tempFilters.tahun,
    satkerId: tempFilters.satuan_kerja_kode,
    enabled: isAdvancedOpen
  });

  const programOptions = useMemo(
    () => buildPokLevelOptions(pokData, {}, 'kode_program', 'nama_program'),
    [pokData]
  );

  const kegiatanOptions = useMemo(
    () => buildPokLevelOptions(pokData, { kode_program: tempFilters.program }, 'kode_kegiatan', 'nama_kegiatan'),
    [pokData, tempFilters.program]
  );

  const outputOptions = useMemo(
    () => buildPokLevelOptions(
      pokData,
      { kode_program: tempFilters.program, kode_kegiatan: tempFilters.kegiatan },
      'kode_output',
      'nama_output'
    ),
    [pokData, tempFilters.program, tempFilters.kegiatan]
  );

  const subOutputOptions = useMemo(
    () => buildPokLevelOptions(
      pokData,
      {
        kode_program: tempFilters.program,
        kode_kegiatan: tempFilters.kegiatan,
        kode_output: tempFilters.output
      },
      'kode_sub_output',
      'nama_sub_output'
    ),
    [pokData, tempFilters.program, tempFilters.kegiatan, tempFilters.output]
  );

  const komponenOptions = useMemo(
    () => buildPokLevelOptions(
      pokData,
      {
        kode_program: tempFilters.program,
        kode_kegiatan: tempFilters.kegiatan,
        kode_output: tempFilters.output,
        kode_sub_output: tempFilters.sub_output
      },
      'kode_komponen',
      'nama_komponen'
    ),
    [pokData, tempFilters.program, tempFilters.kegiatan, tempFilters.output, tempFilters.sub_output]
  );

  const subKomponenOptions = useMemo(
    () => buildPokLevelOptions(
      pokData,
      {
        kode_program: tempFilters.program,
        kode_kegiatan: tempFilters.kegiatan,
        kode_output: tempFilters.output,
        kode_sub_output: tempFilters.sub_output,
        kode_komponen: tempFilters.komponen
      },
      'kode_sub_komponen',
      'nama_sub_komponen'
    ),
    [pokData, tempFilters.program, tempFilters.kegiatan, tempFilters.output, tempFilters.sub_output, tempFilters.komponen]
  );

  const akunOptions = useMemo(
    () => buildPokLevelOptions(
      pokData,
      {
        kode_program: tempFilters.program,
        kode_kegiatan: tempFilters.kegiatan,
        kode_output: tempFilters.output,
        kode_sub_output: tempFilters.sub_output,
        kode_komponen: tempFilters.komponen,
        kode_sub_komponen: tempFilters.sub_komponen
      },
      'kode_akun',
      'nama_akun'
    ),
    [
      pokData,
      tempFilters.program,
      tempFilters.kegiatan,
      tempFilters.output,
      tempFilters.sub_output,
      tempFilters.komponen,
      tempFilters.sub_komponen
    ]
  );

  return {
    pokData,
    programOptions,
    kegiatanOptions,
    outputOptions,
    subOutputOptions,
    komponenOptions,
    subKomponenOptions,
    akunOptions
  };
};

export default useRekapAkunPokOptions;
