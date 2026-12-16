import { useState, useEffect, useCallback, useMemo } from 'react';
import { getRapatRekap, getRapatRekapAllSatker } from '../../../services/rapatService';
import { useAuth } from '../../../contexts/AuthContext';
import { checkRole } from '../../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../../constants/roles';
import useFilterTahunOptions from '../../../hooks/useFilterTahunOptions';
import { useSatkerLookup } from '../../../hooks/useMasterLookups';

export const months = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

/**
 * Custom Hook useRapatRekapitulasi
 * Mengelola filter tahun/satker/jenis, data matrix rekapitulasi, dan ekspor berkas Excel
 */
export const useRapatRekapitulasi = () => {
  const { user } = useAuth();
  const currentYear = new Date().getFullYear();
  const [activeTab, setActiveTab] = useState('satker');
  const [loading, setLoading] = useState(false);
  const { data: satkerOptions } = useSatkerLookup({ sortByKode: true });
  const { yearOptions } = useFilterTahunOptions();
  const canSeeAllSatker = checkRole(user, SUPERADMIN_ROLES);

  const [filters, setFilters] = useState({
    satuan_kerja_kode: '',
    tahun: currentYear.toString(),
    jenis_rapat: ''
  });

  const [search, setSearch] = useState('');
  const [dataSatker, setDataSatker] = useState([]);
  const [dataAllSatker, setDataAllSatker] = useState([]);

  useEffect(() => {
    if (!Array.isArray(yearOptions) || yearOptions.length === 0) return;
    setFilters((prev) => {
      const p = String(prev?.tahun || '').trim();
      if (!p || yearOptions.includes(p)) return prev;
      return { ...prev, tahun: yearOptions[yearOptions.length - 1] };
    });
  }, [yearOptions]);

  useEffect(() => {
    if (!canSeeAllSatker && activeTab === 'all') {
      setActiveTab('satker');
    }
  }, [canSeeAllSatker, activeTab]);

  useEffect(() => {
    if (!user || checkRole(user, SUPERADMIN_ROLES)) return;
    const userSatkerId = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode;
    if (userSatkerId) {
      setFilters((prev) => ({ ...prev, satuan_kerja_kode: userSatkerId.toString() }));
    }
  }, [user]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'satker') {
        const res = await getRapatRekap(filters);
        setDataSatker(res.data || []);
      } else {
        const res = await getRapatRekapAllSatker({ tahun: filters.tahun, per_page: 1000 });
        const rawData = res.data || res;
        const items = Array.isArray(rawData) ? rawData : (rawData.data || []);
        setDataAllSatker(items);
      }
    } catch (error) {
      console.error('Failed to fetch rekap data:', error);
      if (activeTab === 'satker') setDataSatker([]);
      else setDataAllSatker([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExport = async () => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Rekapitulasi Rapat');

    if (activeTab === 'satker') {
      const satkerName = satkerOptions.find(s => s.kode === filters.satuan_kerja_kode)?.nama || 'Semua Satker';

      worksheet.mergeCells('A1', 'N1');
      worksheet.getCell('A1').value = `REKAPITULASI JUMLAH RAPAT - ${satkerName.toUpperCase()}`;
      worksheet.getCell('A1').font = { bold: true, size: 14 };
      worksheet.getCell('A1').alignment = { horizontal: 'center' };

      worksheet.mergeCells('A2', 'N2');
      worksheet.getCell('A2').value = `TAHUN ${filters.tahun}`;
      worksheet.getCell('A2').font = { bold: true };
      worksheet.getCell('A2').alignment = { horizontal: 'center' };

      const headerRow = ['Jenis Rapat', ...months, 'Total'];
      worksheet.addRow(headerRow);

      const types = ['online', 'offline', 'hybrid'];
      types.forEach(type => {
        if (filters.jenis_rapat && type !== filters.jenis_rapat) return;

        const row = [type.toUpperCase()];
        let rowTotal = 0;
        for (let m = 1; m <= 12; m++) {
          const val = dataSatker.find(d => d.jenis_rapat === type && d.bulan === m)?.jumlah || 0;
          row.push(val);
          rowTotal += val;
        }
        row.push(rowTotal);
        worksheet.addRow(row);
      });

      const footerRow = ['TOTAL'];
      let grandTotal = 0;
      for (let m = 1; m <= 12; m++) {
        const colTotal = dataSatker.filter(d => d.bulan === m && (!filters.jenis_rapat || d.jenis_rapat === filters.jenis_rapat)).reduce((sum, d) => sum + d.jumlah, 0);
        footerRow.push(colTotal);
        grandTotal += colTotal;
      }
      footerRow.push(grandTotal);
      const lastRow = worksheet.addRow(footerRow);
      lastRow.font = { bold: true };

    } else {
      worksheet.mergeCells('A1', 'N1');
      worksheet.getCell('A1').value = `REKAPITULASI JUMLAH RAPAT SEMUA SATUAN KERJA`;
      worksheet.getCell('A1').font = { bold: true, size: 14 };
      worksheet.getCell('A1').alignment = { horizontal: 'center' };

      worksheet.mergeCells('A2', 'N2');
      worksheet.getCell('A2').value = `TAHUN ${filters.tahun}`;
      worksheet.getCell('A2').font = { bold: true };
      worksheet.getCell('A2').alignment = { horizontal: 'center' };

      const headerRow = ['Satuan Kerja', ...months, 'Total'];
      worksheet.addRow(headerRow);

      satkerOptions.forEach(satker => {
        const row = [satker.kode ? `[${satker.kode}] ${satker.nama}` : satker.nama];
        let rowTotal = 0;
        for (let m = 1; m <= 12; m++) {
          const val = dataAllSatker.find(d => d.satuan_kerja_kode === satker.kode && d.bulan === m)?.jumlah || 0;
          row.push(val);
          rowTotal += val;
        }
        row.push(rowTotal);
        worksheet.addRow(row);
      });
    }

    worksheet.columns.forEach(column => {
      column.width = 15;
      column.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    worksheet.getColumn(1).width = 30;
    worksheet.getColumn(1).alignment = { horizontal: 'left' };

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `Rekapitulasi_Rapat_${activeTab}_${filters.tahun}.xlsx`;
    anchor.click();
    window.URL.revokeObjectURL(url);
  };

  const filteredSatker = useMemo(() => {
    return satkerOptions.filter(s => {
      const searchLower = search.toLowerCase();
      const nama = (s.nama || '').toLowerCase();
      const kode = (s.kode || '').toLowerCase();
      return nama.includes(searchLower) || kode.includes(searchLower);
    });
  }, [satkerOptions, search]);

  return {
    user,
    activeTab,
    setActiveTab,
    loading,
    filters,
    setFilters,
    search,
    setSearch,
    yearOptions,
    satkerOptions,
    canSeeAllSatker,
    dataSatker,
    dataAllSatker,
    filteredSatker,
    handleExport
  };
};
