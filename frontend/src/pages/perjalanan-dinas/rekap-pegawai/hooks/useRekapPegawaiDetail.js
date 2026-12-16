import { useState, useEffect } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import { getRekapitulasiByPegawaiDetail } from '../../../../services/perjalananDinasService';

const EMPTY_DETAIL_SUMMARY = {
  total_biaya: 0,
  surat_tugas: [],
  rincian_biaya: []
};

/**
 * Custom Sub-Hook untuk mengelola modal detail nominal per pegawai & bulan
 * pada halaman Rekapitulasi Perjalanan Dinas per Pegawai.
 */
export const useRekapPegawaiDetail = (filters) => {
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailItems, setDetailItems] = useState([]);
  const [detailSummary, setDetailSummary] = useState(EMPTY_DETAIL_SUMMARY);
  const [detailContext, setDetailContext] = useState(null);
  const [detailSearch, setDetailSearch] = useState('');

  const handleCellClick = (row, monthKey) => {
    const bulanObj = row.bulan && typeof row.bulan === 'object' ? row.bulan : {};
    const value = Number(bulanObj[monthKey] || 0);
    if (!value || value <= 0) return;

    setDetailContext({
      pegawai_id: row.pegawai_id,
      pegawai_nama: row.pegawai_nama,
      pegawai_nip: row.pegawai_nip,
      bulan: monthKey,
      tahun: filters.tahun || ''
    });
    setDetailSearch('');
    setDetailOpen(true);
  };

  useEffect(() => {
    const loadDetail = async () => {
      if (!detailOpen || !detailContext) return;
      setDetailLoading(true);
      try {
        const response = await getRekapitulasiByPegawaiDetail({
          pegawai_id: detailContext.pegawai_id,
          bulan: detailContext.bulan,
          tahun: detailContext.tahun || undefined,
          satuan_kerja_kode: filters.satuan_kerja_kode || undefined,
          search: detailSearch || undefined
        });

        const payload = response?.data || response || {};
        const core = Array.isArray(payload.items) ? payload : (payload.data || {});
        const nextItems = Array.isArray(core.items) ? core.items : [];
        const rawSummary = core.summary && typeof core.summary === 'object' ? core.summary : null;

        let nextSummary = rawSummary
          ? {
              total_biaya: Number(rawSummary.total_biaya) || 0,
              surat_tugas: Array.isArray(rawSummary.surat_tugas) ? rawSummary.surat_tugas : [],
              rincian_biaya: Array.isArray(rawSummary.rincian_biaya) ? rawSummary.rincian_biaya : []
            }
          : { ...EMPTY_DETAIL_SUMMARY };

        if (typeof nextSummary.total_biaya !== 'number' || Number.isNaN(nextSummary.total_biaya)) {
          nextSummary.total_biaya = nextItems.reduce((sum, item) => sum + Number(item.biaya || 0), 0);
        }

        setDetailItems(nextItems);
        setDetailSummary(nextSummary);
      } catch (error) {
        console.error('Gagal memuat detail rekap pegawai:', error);
        setDetailItems([]);
        setDetailSummary(EMPTY_DETAIL_SUMMARY);
        if (error.response?.status !== 404) {
          showAlert.error({
            title: 'Gagal memuat detail',
            description: 'Terjadi kesalahan saat mengambil data sumber nominal.'
          });
        }
      } finally {
        setDetailLoading(false);
      }
    };

    loadDetail();
  }, [detailOpen, detailContext, detailSearch, filters.satuan_kerja_kode]);

  return {
    detailOpen,
    setDetailOpen,
    detailLoading,
    detailItems,
    detailSummary,
    detailContext,
    detailSearch,
    setDetailSearch,
    handleCellClick
  };
};

export default useRekapPegawaiDetail;
