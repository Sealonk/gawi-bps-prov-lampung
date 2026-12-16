import { useState, useEffect, useCallback, useMemo } from 'react';
import { showAlert } from '../../../lib/sweetalert';
import useDataTable from '../../../hooks/useDataTable';
import useFilterTahunOptions from '../../../hooks/useFilterTahunOptions';
import { getDokumens, deleteDokumen } from '../../../services/dokumenService';
import { getSatuanKerja } from '../../../services/satuanKerjaService';
import { useAuth } from '../../../contexts/AuthContext';

export const JENIS_LABELS = {
  'surat-masuk': 'Surat Masuk',
  'surat-keluar': 'Surat Keluar',
  sertifikat: 'Sertifikat',
  penghargaan: 'Penghargaan',
  laporan: 'Laporan',
  'nota-dinas': 'Nota Dinas',
  memo: 'Memo',
  sop: 'SOP',
  koperasi: 'Koperasi',
  dwp: 'DWP',
  'fp-bos': 'FP BOS'
};

export const STATUS_STYLES = {
  draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  proses: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  approved: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  final: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400'
};

export const STATUS_LABELS = {
  draft: 'Draft',
  proses: 'Proses',
  approved: 'Approved',
  final: 'Final',
  rejected: 'Rejected'
};

export const MONTHS_OPTIONS = [
  { value: '', label: 'Semua Bulan' },
  { value: '1', label: 'Januari' }, { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' }, { value: '4', label: 'April' },
  { value: '5', label: 'Mei' }, { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' }, { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' }, { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' }, { value: '12', label: 'Desember' }
];

/**
 * Custom Hook untuk mengelola daftar arsip dokumen, filter satker/tahun/bulan, dan aksi hapus.
 */
export const useDokumenPage = (jenis) => {
  const { user } = useAuth();
  const [filterSatkerId, setFilterSatkerId] = useState('');
  const [filterTahun, setFilterTahun] = useState('');
  const [filterBulan, setFilterBulan] = useState('');
  const [satuanKerjaList, setSatuanKerjaList] = useState([]);
  const { yearOptions } = useFilterTahunOptions();

  const tableState = useDataTable({
    fetchService: useCallback((params) => getDokumens({ ...params, jenis }), [jenis]),
    filterParams: useMemo(() => {
      const params = {};
      if (filterSatkerId) params.satuan_kerja_kode = filterSatkerId;
      if (filterTahun) params.tahun = filterTahun;
      if (filterBulan) params.bulan = filterBulan;
      return params;
    }, [filterSatkerId, filterTahun, filterBulan])
  });

  useEffect(() => {
    if (user && !user.roles?.some((r) => r.name?.endsWith('-superadmin'))) {
      setFilterSatkerId(user.satuan_kerja_kode || '');
    }
  }, [user]);

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const satkerRes = await getSatuanKerja({ limit: 10000 });
        const items = Array.isArray(satkerRes?.data)
          ? satkerRes.data
          : Array.isArray(satkerRes)
          ? satkerRes
          : satkerRes?.data?.data || [];
        items.sort((a, b) => (a.kode || '').localeCompare(b.kode || '', undefined, { numeric: true }));
        setSatuanKerjaList(items);
      } catch (error) {
        console.error('Gagal mengambil data satuan kerja:', error);
      }
    };
    fetchDropdowns();
  }, []);

  const handleDelete = async (item) => {
    const result = await showAlert.confirm({
      title: 'Hapus Arsip?',
      text: `Apakah Anda yakin ingin menghapus arsip "${item.judul}"?`
    });
    if (!result.isConfirmed) return;

    try {
      await deleteDokumen(item.id);
      showAlert.success({ title: 'Berhasil', description: 'Arsip berhasil dihapus' });
      tableState.fetchData();
    } catch {
      showAlert.error({ title: 'Gagal', description: 'Gagal menghapus arsip' });
    }
  };

  return {
    user,
    filterSatkerId,
    setFilterSatkerId,
    filterTahun,
    setFilterTahun,
    filterBulan,
    setFilterBulan,
    satuanKerjaList,
    yearOptions,
    handleDelete,
    ...tableState
  };
};

export default useDokumenPage;
